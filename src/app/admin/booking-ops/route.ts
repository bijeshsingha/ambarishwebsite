import { createHash, timingSafeEqual } from "node:crypto";
import { categories, sameOrigin, boundedForm } from "@/lib/standalone-booking";
import {
  BookingProblem,
  indiaToday,
  lockInventory,
  nightsBetween,
  setStatus,
  setCapacity,
} from "@/lib/standalone-booking-core";
import {
  getCategoryNeonAvailability,
  getStayDatesArray,
  isPostgresConfigured,
  roomSlugFromTypeId,
  withNeonTx,
} from "@/lib/booking-store";
import { sendGuestCancelledBookingEmail, sendGuestConfirmedVoucherEmail } from "@/lib/email";
import { calculateNights } from "@/lib/formatters";
import { bookingDashboard, portalMessage, roomName, type AllocationDraft, type InventoryAllocation } from "./portal-view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
  message?: string;
  status?: number;
  selection?: { room: string; day: string };
  draft?: AllocationDraft;
};

async function view({ message, status = 200, selection, draft }: ViewOptions = {}) {
  try {
    const today = indiaToday();
    const [bookings, webReservations, inventory] = await withNeonTx(async (c) => {
      const standaloneRows = (
        await c.query(
          "SELECT reference,guest_name,phone,room_type,check_in::text,check_out::text,room_count,nightly_rate,status FROM amb_web_requests ORDER BY (status='pending') DESC, created_at DESC LIMIT 100"
        )
      ).rows;

      const resRows = (
        await c.query(
          `SELECT r.id, r.booking_reference, r.status, r.check_in::text AS check_in, r.check_out::text AS check_out,
                  r.guest_name, r.guest_email, r.guest_phone, r.payment_method, r.payment_id,
                  r.financial_snapshot_json, r.booked_rooms_json, r.created_at
           FROM amb_reservations r
           ORDER BY (r.status='PENDING_CONFIRMATION') DESC, r.created_at DESC
           LIMIT 100`
        )
      ).rows;

      const invRows = (
        await c.query(
          `SELECT i.stay_date::text, i.room_type, i.web_capacity,
                  coalesce((SELECT sum(b.room_count) FROM amb_web_requests b
                    WHERE b.status='confirmed' AND b.room_type=i.room_type
                      AND b.check_in<=i.stay_date AND b.check_out>i.stay_date),0)::int AS standalone_confirmed
           FROM amb_web_inventory i
           WHERE i.stay_date >= $1::date
           ORDER BY i.stay_date, i.room_type
           LIMIT 180`,
          [today]
        )
      ).rows;

      const confirmedResRows = (
        await c.query(
          `SELECT check_in::text AS check_in, check_out::text AS check_out, booked_rooms_json
           FROM amb_reservations
           WHERE status = 'CONFIRMED' AND check_out > $1::date`,
          [today]
        )
      ).rows as Array<{ check_in: string; check_out: string; booked_rooms_json: string }>;

      const invWithOpen: InventoryAllocation[] = invRows.map((inv) => {
        const day = String(inv.stay_date);
        let webConfirmed = 0;
        for (const cr of confirmedResRows) {
          if (cr.check_in <= day && cr.check_out > day) {
            try {
              const items = JSON.parse(cr.booked_rooms_json || "[]");
              for (const itm of items) {
                if (roomSlugFromTypeId(itm.roomTypeId || itm.roomSlug) === inv.room_type) {
                  webConfirmed += Number(itm.quantity || 1);
                }
              }
            } catch {}
          }
        }
        return {
          date: day,
          room: String(inv.room_type),
          capacity: Number(inv.web_capacity),
          confirmed: Number(inv.standalone_confirmed || 0) + webConfirmed,
        };
      });

      return [standaloneRows, resRows, invWithOpen];
    });

    const selected = selection && inventory.find((row) => row.room === selection.room && row.date === selection.day);
    const selectedDraft = selected && {
      room: selected.room,
      day: selected.date,
      last: "",
      capacity: String(selected.capacity),
    };
    return bookingDashboard({ today, inventory, webReservations, requests: bookings, draft: draft ?? selectedDraft, message, status });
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
  return view({
    message: query.get("saved") === "allocation" ? "Room allocation saved." : undefined,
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
  const draft = kind === "capacity" ? { room: val("room"), day: val("day"), last: val("last"), capacity: val("capacity") } : undefined;

  try {
    if (draft) {
      const { day, room, capacity: raw } = draft;
      const last = draft.last || day;
      const cap = Number(raw);
      const span = day === last ? 0 : nightsBetween(day, last);
      if (
        !categories.some((x) => x.id === room) ||
        !/^[0-9]{1,2}$/.test(raw) ||
        cap > 35 ||
        nightsBetween(day, "2999-01-01") < 1 ||
        day < indiaToday() ||
        (last !== day && span < 1) ||
        span > 30 ||
        nightsBetween(indiaToday(), last) > 365
      ) {
        return view({ message: "Check the room allocation and dates.", status: 422, draft });
      }

      await withNeonTx(async (c) => {
        await lockInventory(c);
        const ms = +new Date(day);
        for (let i = 0; i <= span; i++) {
          const targetDay = new Date(ms + i * 86400000).toISOString().slice(0, 10);
          // Account for confirmed web reservations as well as standalone requests
          const webRows = (
            await c.query(
              `SELECT booked_rooms_json FROM amb_reservations
               WHERE status = 'CONFIRMED' AND check_in <= $1::date AND check_out > $1::date`,
              [targetDay]
            )
          ).rows as Array<{ booked_rooms_json: string }>;
          let webUsed = 0;
          for (const row of webRows) {
            try {
              for (const itm of JSON.parse(row.booked_rooms_json || "[]")) {
                if (roomSlugFromTypeId(itm.roomTypeId || itm.roomSlug) === room) {
                  webUsed += Number(itm.quantity || 1);
                }
              }
            } catch {}
          }
          const standaloneUsed = Number(
            (
              await c.query(
                `SELECT coalesce(sum(room_count),0)::int AS n FROM amb_web_requests
                 WHERE room_type=$1 AND status='confirmed' AND check_in<=$2::date AND check_out>$2::date`,
                [room, targetDay]
              )
            ).rows[0]?.n || 0
          );
          if (webUsed + standaloneUsed > cap) {
            throw new BookingProblem(`Capacity (${cap}) cannot be less than ${webUsed + standaloneUsed} rooms already confirmed on ${targetDay}.`);
          }
          await setCapacity(c, room, targetDay, cap);
        }
      });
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
      const ref = val("ref");
      const nextStatus = val("next");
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

        const bookedRooms = JSON.parse(resRow.booked_rooms_json || "[]");
        const financial = JSON.parse(resRow.financial_snapshot_json || "{}");

        if (nextStatus === "CONFIRMED") {
          const stayDates = getStayDatesArray(resRow.check_in, resRow.check_out);
          const now = Date.now();
          const needed = new Map<"deluxe-room" | "executive-room" | "suite-room", number>();
          for (const itm of bookedRooms) {
            const slug = roomSlugFromTypeId(itm.roomTypeId || itm.roomSlug);
            needed.set(slug, (needed.get(slug) || 0) + Number(itm.quantity || 1));
          }
          for (const [slug, qty] of needed.entries()) {
            const avail = await getCategoryNeonAvailability(c, slug, stayDates, now);
            if (qty > avail.availableCount) {
              throw new BookingProblem(`Not enough ${roomName(slug)} inventory allocated to confirm ${ref}.`);
            }
          }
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

      if (emailJob) {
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
      return view({ message: "No valid action was selected.", status: 422 });
    }

    return new Response(null, {
      status: 303,
      headers: {
        Location: draft ? "/admin/booking-ops?saved=allocation#main" : "/admin/booking-ops",
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return view({
      message: e instanceof BookingProblem ? e.message : "Couldn’t save the change. Try again.",
      status: e instanceof BookingProblem ? 409 : 503,
      draft,
    });
  }
}
