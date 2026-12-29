import { createHash, timingSafeEqual } from "node:crypto";
import { sameOrigin, boundedForm } from "@/lib/standalone-booking";
import {
  BookingProblem,
  indiaToday,
  lockInventory,
  setStatus,
} from "@/lib/standalone-booking-core";
import { isPostgresConfigured, withNeonTx } from "@/lib/booking-store";
import {
  assertNoActiveAdvance, assertWebsiteBookingAvailability, openBookingAdvance, retryAdvanceEmail, settleExpiredAdvance,
} from "@/lib/catalog-advance";
import { catalogPaymentOrigin } from "@/lib/catalog-payment";
import { sendGuestAdvancePaymentEmail, sendGuestCancelledBookingEmail, sendGuestConfirmedVoucherEmail } from "@/lib/email";
import { instamojoEnabled } from "@/lib/instamojo";
import { calculateNights } from "@/lib/formatters";
import { catalogBookingMode } from "@/lib/catalog-booking-mode";
import {
  getMapDinnerRate, getRoomAllocations, getWebsiteRooms,
  saveMapDinnerRate, saveRoomAllocation, saveRoomSettings,
  type AllocationDraft, type InventoryAllocation, type RoomSettingsDraft,
} from "@/lib/website-room-catalog";
import { bookingDashboard, portalMessage, roomName, type PortalTab } from "./portal-view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

function gate(r: Request) {
  if (!isPostgresConfigured()) return portalMessage("Not found", "", 404);
  const user = process.env.AMBARISH_BOOKING_ADMIN_USER;
  const password = process.env.AMBARISH_BOOKING_ADMIN_PASSWORD;
  const u = new URL(r.url);
  const minLen =
    process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1"].includes(u.hostname) ? 8 : 24;
  if (!user || !password || password.length < minLen) {
    return portalMessage("Admin not configured", "The portal administrator needs to configure staff sign-in for this deployment.", 503);
  }
  if (
    u.protocol !== "https:" &&
    !(process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(u.hostname))
  ) {
    return portalMessage("HTTPS required", "Open the portal using its secure website address.", 403);
  }
  const auth = r.headers.get("authorization") ?? "";
  if (
    !auth.startsWith("Basic ") ||
    auth.length > 1024 ||
    !timingSafeEqual(digest(Buffer.from(auth.slice(6), "base64").toString("utf8")), digest(user + ":" + password))
  ) {
    return portalMessage(
      "Staff sign-in",
      "Use the booking operations credentials issued to staff.",
      401,
      { "WWW-Authenticate": 'Basic realm="Ambarish Booking Operations", charset="UTF-8"' }
    );
  }
}

type ViewOptions = {
  tab?: PortalTab;
  message?: string;
  status?: number;
  selection?: { room: string; day: string };
  draft?: AllocationDraft;
  roomDraft?: RoomSettingsDraft;
  mapDinnerDraft?: string;
};

async function view({ tab = "inventory", message, status = 200, selection, draft, roomDraft, mapDinnerDraft }: ViewOptions = {}) {
  try {
    const today = indiaToday();
    return await withNeonTx(async (c) => {
      const dashboard = {
        today, tab, message, status, draft, roomDraft, mapDinnerDraft,
        advanceEnabled: instamojoEnabled(),
        mapDinnerRatePaise: null as number | null,
        roomTypes: [] as Awaited<ReturnType<typeof getWebsiteRooms>>,
        inventory: [] as InventoryAllocation[],
        legacyInventory: [] as InventoryAllocation[],
        webReservations: [] as Record<string, unknown>[],
        requests: [] as Record<string, unknown>[],
      };

      if (tab === "reservations") {
        dashboard.requests = (await c.query(
          "SELECT reference,guest_name,phone,room_type,check_in::text,check_out::text,room_count,nightly_rate,status FROM amb_web_requests ORDER BY (status='pending') DESC, created_at DESC LIMIT 100"
        )).rows;
        dashboard.webReservations = (await c.query(`
          SELECT r.booking_reference, r.status, r.check_in::text, r.check_out::text, r.guest_name, r.guest_email, r.guest_phone,
                 r.payment_method, r.payment_id, r.financial_snapshot_json, r.booked_rooms_json,
                 a.status AS advance_status, a.amount_paise AS advance_paise, a.expires_at AS advance_expires_at,
                 a.payment_url AS advance_url,
                 EXISTS (SELECT 1 FROM amb_booking_advances v WHERE v.reservation_id=r.id
                   AND v.status IN ('CAPTURED','REVIEW') AND v.email_sent_at IS NULL) AS advance_email_pending
          FROM amb_reservations r
          LEFT JOIN LATERAL (
            SELECT status,amount_paise,expires_at,payment_url FROM amb_booking_advances
            WHERE reservation_id=r.id ORDER BY id DESC LIMIT 1
          ) a ON true
          WHERE r.status NOT IN ('AWAITING_PAYMENT','PAYMENT_FAILED')
          ORDER BY (r.status IN ('PENDING_CONFIRMATION','PAYMENT_REVIEW')) DESC, r.created_at DESC LIMIT 100
        `)).rows;
      } else {
        dashboard.roomTypes = await getWebsiteRooms(c);
        if (tab === "rooms") dashboard.mapDinnerRatePaise = await getMapDinnerRate(c);
        if (tab === "inventory") {
          dashboard.inventory = await getRoomAllocations(c, today);
          const previous = (await c.query(`
            SELECT stay_date::text, room_type, web_capacity FROM amb_web_inventory
            WHERE stay_date >= $1::date ORDER BY stay_date, room_type LIMIT 180
          `, [today])).rows;
          dashboard.legacyInventory = previous.map((row) => ({
            date: String(row.stay_date), room: String(row.room_type), roomName: roomName(row.room_type),
            capacity: Number(row.web_capacity), confirmed: 0,
          }));
          const selected = selection && dashboard.inventory.find((row) => row.room === selection.room && row.date === selection.day);
          if (selected && !draft) dashboard.draft = { room: selected.room, day: selected.date, last: "", capacity: String(selected.capacity) };
        }
      }
      return bookingDashboard(dashboard);
    });
  } catch (err) {
    console.error("[Ambarish admin] Could not read booking operations:", err instanceof Error ? err.message : err);
    return portalMessage("Booking operations unavailable", "The portal could not load the booking database. Try again in a moment.", 503);
  }
}

export async function GET(r: Request) {
  const denied = gate(r);
  if (denied) return denied;
  const query = new URL(r.url).searchParams;
  const room = query.get("room");
  const day = query.get("day");
  const requestedTab = query.get("tab");
  const tab = requestedTab === "rooms" || requestedTab === "reservations" ? requestedTab : "inventory";
  const saved = query.get("saved");
  return view({
    tab,
    message: saved === "allocation" ? "Room allocation saved." : saved === "room" ? "Room settings saved." :
      saved === "meal" ? "MAP dinner rate updated." : saved === "advance" ? "Advance payment link emailed." :
      saved === "advance-preview" ? "Test advance link created." : undefined,
    selection: room && day ? { room, day } : undefined,
  });
}

export async function POST(r: Request) {
  const denied = gate(r);
  if (denied) return denied;
  if (!sameOrigin(r)) return portalMessage("Request not accepted", "Reload the portal and submit the form again.", 403);
  let f: URLSearchParams;
  try {
    f = await boundedForm(r);
  } catch {
    return portalMessage("Invalid form", "Reload the portal and submit the form again.", 400);
  }
  const val = (k: string) => f.get(k)?.trim() ?? "";
  const kind = val("kind");
  const reference = val("ref");
  const draft = kind === "room_allocation" ? { room: val("room"), day: val("day"), last: val("last"), capacity: val("capacity") } : undefined;
  const roomDraft = kind === "room_settings" ? { room: val("room"), price: val("price"), extraPax: val("extraPax"), maxGuests: val("maxGuests") } : undefined;
  const mapDinnerDraft = kind === "meal_settings" ? val("mapDinnerRate") : undefined;
  const tab = roomDraft || mapDinnerDraft !== undefined ? "rooms" : draft ? "inventory" : "reservations";

  try {
    if (kind === "advance" || kind === "advance_email") {
      const origin = catalogPaymentOrigin(r);
      if (!origin || !/^HAGR-[0-9A-Z]+$/.test(reference) || (kind === "advance" && !instamojoEnabled())) {
        throw new BookingProblem("Advance payments are unavailable for this request.");
      }
      const preview = catalogBookingMode(new URL(r.url).hostname) === "preview";
      if (kind === "advance_email") {
        if (!preview) await retryAdvanceEmail(reference, origin);
        return view({ tab, message: preview ? "Test notification checked." : "Advance notification checked." });
      }
      const advance = await openBookingAdvance(reference, val("amount"), origin);
      if (!preview) {
        try { await sendGuestAdvancePaymentEmail(advance); }
        catch {
          return view({ tab, status: 503, message: "Payment link created. Email could not be sent. Use the link on the reservation or retry sending it." });
        }
      }
      return new Response(null, { status: 303, headers: {
        Location: "/admin/booking-ops?tab=reservations&saved=" + (preview ? "advance-preview" : "advance"),
        "Cache-Control": "no-store",
      } });
    } else if (draft) {
      await withNeonTx((c) => saveRoomAllocation(c, draft));
    } else if (roomDraft) {
      await withNeonTx((c) => saveRoomSettings(c, roomDraft));
    } else if (mapDinnerDraft !== undefined) {
      await withNeonTx((c) => saveMapDinnerRate(c, mapDinnerDraft));
    } else if (
      kind === "status" &&
      /^HAGR-W-[0-9A-F]{18}$/.test(val("ref")) &&
      ["confirmed", "declined", "cancelled"].includes(val("next"))
    ) {
      await withNeonTx((c) => setStatus(c, val("ref"), val("next")));
    } else if (
      kind === "web_status" &&
      /^HAGR-[0-9A-Z]+$/.test(val("ref")) &&
      ["CONFIRMED", "CANCELLED"].includes(val("next"))
    ) {
      const ref = reference;
      const nextStatus = val("next");
      const mode = catalogBookingMode(new URL(r.url).hostname);
      await settleExpiredAdvance(ref, catalogPaymentOrigin(r) ?? new URL(r.url).origin);
      const emailJob = await withNeonTx(async (c) => {
        await lockInventory(c);
        const resRow = (
          await c.query(
            `SELECT r.*, r.check_in::text AS check_in, r.check_out::text AS check_out,
                    co.adults, co.children, co.rooms, co.promo_code
             FROM amb_reservations r
             LEFT JOIN amb_checkout_sessions co ON co.id = r.checkout_id
             WHERE r.booking_reference = $1`,
            [ref]
          )
        ).rows[0] as any;
        if (!resRow) throw new BookingProblem("Reservation not found.");
        if (resRow.status === nextStatus) return null;
        if (resRow.payment_method === "INSTAMOJO") {
          throw new BookingProblem("Manage paid Instamojo bookings with the hotel’s payment team.");
        }
        if (resRow.status !== "PENDING_CONFIRMATION" && !(resRow.status === "CONFIRMED" && nextStatus === "CANCELLED")) {
          throw new BookingProblem("That status change is not available for this reservation.");
        }
        await assertNoActiveAdvance(c, resRow.id);

        const bookedRooms = JSON.parse(resRow.booked_rooms_json || "[]");
        const financial = JSON.parse(resRow.financial_snapshot_json || "{}");
        if (nextStatus === "CONFIRMED") {
          await assertWebsiteBookingAvailability(c, resRow, bookedRooms);
        }

        await c.query("UPDATE amb_reservations SET status = $1, updated_at = $2 WHERE id = $3", [
          nextStatus,
          Date.now(),
          resRow.id,
        ]);

        return {
          nextStatus,
          payload: {
            confirmationNo: resRow.booking_reference,
            status: nextStatus,
            bookingType: resRow.booking_type,
            checkIn: resRow.check_in,
            checkOut: resRow.check_out,
            nights: calculateNights(resRow.check_in, resRow.check_out),
            rooms: Number(resRow.rooms || 1),
            adults: Number(resRow.adults || 2),
            children: Number(resRow.children || 0),
            bookedRooms,
            guestName: resRow.guest_name,
            guestPhone: resRow.guest_phone,
            guestEmail: resRow.guest_email,
            guestCity: resRow.guest_city,
            guestState: resRow.guest_state,
            guestGstin: resRow.guest_gstin,
            companyName: resRow.company_name,
            specialRequests: resRow.special_requests,
            promoCode: resRow.promo_code,
            discountAmount: financial.discountAmount,
            baseAmount: financial.baseAmount,
            taxAmount: financial.taxAmount,
            totalAmount: financial.totalAmount,
            paymentMethod: resRow.payment_method,
            paymentId: resRow.payment_id,
          },
        };
      });

      if (emailJob && mode !== "preview") {
        try {
          if (emailJob.nextStatus === "CONFIRMED") {
            await sendGuestConfirmedVoucherEmail(emailJob.payload);
          } else {
            await sendGuestCancelledBookingEmail(emailJob.payload, "Updated by Front Desk Operations.");
          }
        } catch (emailErr: any) {
          console.warn("[Admin Booking Ops] Email notification warning:", emailErr?.message);
        }
      }
    } else {
      return view({ tab, message: "That form has changed. Open Website allocations and select a room type.", status: 422 });
    }

    return new Response(null, {
      status: 303,
      headers: {
        Location: draft ? "/admin/booking-ops?saved=allocation#main" :
          roomDraft ? "/admin/booking-ops?tab=rooms&saved=room" :
          mapDinnerDraft !== undefined ? "/admin/booking-ops?tab=rooms&saved=meal" : "/admin/booking-ops?tab=reservations",
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return view({
      tab,
      message: e instanceof BookingProblem ? e.message : "Couldn’t save the change. Try again.",
      status: e instanceof BookingProblem ? 409 : 503,
      draft,
      roomDraft,
      mapDinnerDraft,
    });
  }
}
