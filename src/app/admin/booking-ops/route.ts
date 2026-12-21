import { createHash, timingSafeEqual } from "node:crypto";
import { categories, h, page, sameOrigin, boundedForm } from "@/lib/standalone-booking";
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

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const digest = (s: string) => createHash("sha256").update(s).digest();

function gate(r: Request) {
  if (!isPostgresConfigured()) return page("Not found", "", 404);
  const user = process.env.AMBARISH_BOOKING_ADMIN_USER;
  const password = process.env.AMBARISH_BOOKING_ADMIN_PASSWORD;
  const u = new URL(r.url);
  const minLen =
    process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1"].includes(u.hostname) ? 8 : 24;
  if (!user || !password || password.length < minLen) return page("Admin not configured", "", 503);
  if (
    u.protocol !== "https:" &&
    !(process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(u.hostname))
  ) {
    return page("HTTPS required", "", 403);
  }
  const auth = r.headers.get("authorization") ?? "";
  if (
    !auth.startsWith("Basic ") ||
    auth.length > 1024 ||
    !timingSafeEqual(digest(Buffer.from(auth.slice(6), "base64").toString("utf8")), digest(user + ":" + password))
  ) {
    return page(
      "Staff sign-in",
      "<p>Use the booking operations credentials issued to staff.</p>",
      401,
      { "WWW-Authenticate": 'Basic realm="Ambarish Booking Operations", charset="UTF-8"' }
    );
  }
}

const roomName = (id: unknown) => categories.find((r) => r.id === id)?.name ?? String(id);

async function view(message = "", status = 200) {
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

      const invWithOpen = invRows.map((inv) => {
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
          ...inv,
          confirmed: Number(inv.standalone_confirmed || 0) + webConfirmed,
        };
      });

      return [standaloneRows, resRows, invWithOpen];
    });

    const opts = categories.map((i) => `<option value="${h(i.id)}">${h(i.name)}</option>`).join("");

    const webResHtml = webReservations
      .map((x: any) => {
        const fin = (() => {
          try {
            return JSON.parse(x.financial_snapshot_json || "{}");
          } catch {
            return {};
          }
        })();
        const rooms = (() => {
          try {
            return JSON.parse(x.booked_rooms_json || "[]")
              .map((r: any) => `${r.quantity || 1} × ${r.roomName || roomName(r.roomTypeId)} (${r.ratePlanCode || "EP"})`)
              .join(", ");
          } catch {
            return "";
          }
        })();

        const actionButtons =
          x.status === "PENDING_CONFIRMATION"
            ? `<form method="post"><input type="hidden" name="kind" value="web_status"><input type="hidden" name="ref" value="${h(x.booking_reference)}"><button name="next" value="CONFIRMED">Confirm &amp; Email Voucher</button> <button name="next" value="CANCELLED">Cancel</button></form>`
            : x.status === "CONFIRMED"
            ? `<form method="post"><input type="hidden" name="kind" value="web_status"><input type="hidden" name="ref" value="${h(x.booking_reference)}"><button name="next" value="CANCELLED">Cancel Booking</button></form>`
            : "";

        return `<article class="panel record">
          <strong>${h(x.booking_reference)} · ${h(x.status)}</strong> · <small>${h(x.payment_method)}${x.payment_id ? ` (${h(x.payment_id)})` : ""}</small>
          <p>${h(x.guest_name)} · ${h(x.guest_phone)} · ${h(x.guest_email)}<br>
          ${h(rooms)}<br>
          ${h(x.check_in)} to ${h(x.check_out)} · Total ₹${h(fin.totalAmount ?? 0)}</p>
          ${actionButtons}
        </article>`;
      })
      .join("");

    const standaloneHtml = bookings
      .map((x: any) => {
        const actions = (x.status === "pending" ? ["confirmed", "declined"] : x.status === "confirmed" ? ["cancelled"] : [])
          .map(
            (y) =>
              `<button name="next" value="${y}">${({ confirmed: "Confirm", declined: "Decline", cancelled: "Cancel" })[y]}</button>`
          )
          .join(" ");
        return `<article class="panel record"><strong>${h(x.reference)} · ${h(x.status)}</strong><p>${h(x.guest_name)} · ${h(x.phone)}<br>${h(roomName(x.room_type))} × ${h(x.room_count)} · ${h(x.check_in)} to ${h(x.check_out)}<br>₹${h(x.nightly_rate)} per room per night, before tax</p>${actions ? `<form method="post"><input type="hidden" name="kind" value="status"><input type="hidden" name="ref" value="${h(x.reference)}">${actions}</form>` : ""}</article>`;
      })
      .join("");

    return page(
      "Booking operations",
      `${message ? `<p class="notice" role="status">${h(message)}</p>` : ""}
      <p>Set website room allocations per category and date below. Unset dates show as unavailable on the booking engine. Confirmed Instamojo &amp; Pay-at-Hotel reservations deduct directly from these totals.</p>
      <h2>Website inventory</h2>
      <p>Set the total rooms allocated to this website per category and date (inclusive of rooms already confirmed here). Reduce allocation to account for walk-ins or OTAs.</p>
      <form method="post">
        <input type="hidden" name="kind" value="capacity">
        <div class="row">
          <label>Room category<br><select name="room">${opts}</select></label>
          <label>First date<br><input name="day" type="date" min="${today}" value="${today}" required></label>
          <label>Last date, inclusive (optional)<br><input name="last" type="date" min="${today}"></label>
          <label>Rooms allocated per day<br><input name="capacity" type="number" min="0" max="35" required></label>
          <button>Save allocation</button>
        </div>
      </form>
      <details open>
        <summary>Upcoming website allocations (${inventory.length})</summary>
        <ul>${
          inventory
            .map(
              (x: any) =>
                `<li>${h(x.stay_date)} · ${h(roomName(x.room_type))}: <strong>${Math.max(0, Number(x.web_capacity) - Number(x.confirmed))} open</strong> of ${h(x.web_capacity)} allocated</li>`
            )
            .join("") || "<li>No upcoming allocations set — add dates above so rooms appear available on /booking.</li>"
        }</ul>
      </details>
      <h2>Website Reservations (Instamojo &amp; Pay at Hotel)</h2>
      ${webResHtml || "<p>No website reservations recorded in Neon yet.</p>"}
      ${bookings.length > 0 ? `<h2>Standalone Requests</h2>${standaloneHtml}` : ""}`,
      status
    );
  } catch (err: any) {
    console.error("[Ambarish admin] Could not read booking operations:", err?.message);
    return page(
      "Booking operations unavailable",
      "<p>Please check the Neon database connection until the booking portal is available.</p>",
      503
    );
  }
}

export async function GET(r: Request) {
  return gate(r) ?? (await view());
}

export async function POST(r: Request) {
  const denied = gate(r);
  if (denied) return denied;
  if (!sameOrigin(r)) return page("Request not accepted", "", 403);
  let f: URLSearchParams;
  try {
    f = await boundedForm(r);
  } catch {
    return page("Invalid form", "", 400);
  }
  const val = (k: string) => f.get(k)?.trim() ?? "";

  try {
    if (val("kind") === "capacity") {
      const day = val("day");
      const last = val("last") || day;
      const raw = val("capacity");
      const cap = Number(raw);
      const room = val("room");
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
        return view("Check the room allocation and dates.", 422);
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
      val("kind") === "status" &&
      /^HAGR-W-[0-9A-F]{18}$/.test(val("ref")) &&
      ["confirmed", "declined", "cancelled"].includes(val("next"))
    ) {
      await withNeonTx((c) => setStatus(c, val("ref"), val("next")));
    } else if (
      val("kind") === "web_status" &&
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
      return view("No valid action was selected.", 422);
    }

    return new Response(null, {
      status: 303,
      headers: { Location: "/admin/booking-ops", "Cache-Control": "no-store" },
    });
  } catch (e) {
    return view(
      e instanceof BookingProblem ? e.message : "Couldn’t save the change. Try again.",
      e instanceof BookingProblem ? 409 : 503
    );
  }
}
