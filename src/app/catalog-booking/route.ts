import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { portalStyles } from "@/app/admin/booking-ops/portal-styles";
import { HOTEL_INFO, PAY_AT_HOTEL_REQUEST_NOTICE } from "@/data/hotel-info";
import { DEFAULT_WEBSITE_MEAL_PLAN, WEBSITE_BREAKFAST_OFFER, WEBSITE_MEAL_PLAN_CODES, WEBSITE_MEAL_PLANS, type MealPlan } from "@/data/website-meals";
import { catalogBookingMode } from "@/lib/catalog-booking-mode";
import { catalogPrice, catalogStayLink as stayLink, createCatalogReservation, getCatalogReceipt, getCatalogStayOffers,
  getCatalogPlan as getPlan, readCatalogSelection, readCatalogStay as readStay, type CatalogBookedRoom, type CatalogStay } from "@/lib/catalog-booking";
import { catalogPaymentOrigin, openCatalogPayment, resumeCatalogPayment } from "@/lib/catalog-payment";
import { sendPayAtHotelRequestEmails } from "@/lib/email";
import { instamojoEnabled } from "@/lib/instamojo";
import { boundedForm, h, htmlResponse, sameOrigin } from "@/lib/standalone-booking";
import { BookingProblem, indiaToday } from "@/lib/standalone-booking-core";
import type { AvailableWebsiteRoom } from "@/lib/website-room-catalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const styles = `${portalStyles}
  .guest-width { max-width: 1000px; }
  .guest-mode { color: #ffe2ad; font-weight: 650; }
  .guest-form { display: grid; gap: 14px; padding: 18px 22px 22px; }
  .stay-fields { display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 12px; }
  .guest-details { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
  .guest-cards { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; }
  .guest-card { display: grid; gap: 9px; align-content: start; padding: 16px; }
  .guest-card h3 { font-size: 17px; }
  .guest-card p, .guest-meta { color: var(--muted); font-size: 13px; }
  .guest-card a { justify-self: start; }
  .guest-step { margin-top: 24px; }
  .guest-summary { display: grid; gap: 8px; padding: 16px 22px; }
  .guest-summary div { display: flex; justify-content: space-between; gap: 10px; }
  .guest-summary dd { text-align: right; font-weight: 650; }
  .guest-total { border-top: 1px solid var(--line); padding-top: 9px; font-size: 17px; }
  .guest-form textarea { width: 100%; min-height: 68px; border: 1px solid #bdcbd5; border-radius: 8px; padding: 8px; font: inherit; }
  .guest-terms { display: flex; align-items: start; gap: 8px; }
  .guest-terms input { margin-top: 5px; }
  .request-notice { display: grid; gap: 3px; padding: 13px 16px; border: 1px solid #ebd4af; border-radius: 9px; background: var(--amber-light); color: var(--amber); }
  .request-notice strong { font-weight: 700; }
  .request-notice span { font-size: 13px; }
  @media (max-width: 740px) { .guest-cards,.stay-fields { grid-template-columns: repeat(2,minmax(0,1fr)); } }
  @media (max-width: 430px) { .guest-cards,.guest-details { grid-template-columns: 1fr; } .guest-form,.guest-summary { padding-inline: 16px; } }
`;

const websiteReceiptStyles = `${styles}
  :root { --ink: #1c1917; --muted: #57534e; --wash: #faf8f5; --line: #e7e2d9; --accent: #80642f; --navy: #80642f; }
  .masthead { background: #fff; border-bottom: 1px solid var(--line); color: var(--ink); }
  .brand-property, .portal-nav a { color: #73541e; }
  .portal-nav a:hover, .portal-nav a:focus-visible { color: #73541e; background: #faf5eb; }
  .page-heading h1, .panel-heading h2 { font-family: Georgia, serif; letter-spacing: -.02em; }
`;

function page(preview: boolean, title: string, detail: string, body: string, status = 200) {
  return htmlResponse(title, preview ? styles : websiteReceiptStyles, `<header class="masthead"><div class="masthead-inner guest-width">
    <a class="brand" href="/" style="text-decoration:none"><img class="brand-mark" src="/images/ambarish-emblem.jpg" alt="" width="885" height="620">
      <div><div class="brand-name">Ambarish</div><div class="brand-property">Grand Residency by Divine View</div></div></a>
    ${preview ? '<p class="guest-mode">Booking preview · Test database</p>' : '<nav class="portal-nav" aria-label="Hotel"><a href="/rooms">Rooms &amp; Suites</a></nav>'}
  </div></header><main class="page-shell guest-width"><header class="page-heading"><div><h1>${h(title)}</h1><p>${h(detail)}</p></div></header>${body}</main>`, status,
  { headers: { "Referrer-Policy": "same-origin" }, allowLocalImages: true });
}

function errorPage(preview: boolean, error: unknown, back = "/booking") {
  const expected = error instanceof BookingProblem;
  if (!expected) console.error("[Catalog booking]", error instanceof Error ? error.message : error);
  return page(preview, "Check your booking", expected ? error.message : "Room availability could not be loaded. Try again in a moment.",
    `<a class="button" href="${h(back)}">Review booking</a>`, expected ? 409 : 503);
}

function hidden(values: Record<string, string | number>) {
  return Object.entries(values).map(([name, value]) => `<input type="hidden" name="${h(name)}" value="${h(value)}">`).join("");
}

function searchForm(stay: CatalogStay, promo: string) {
  return `<section class="panel" aria-labelledby="stay-title"><header class="panel-heading"><h2 id="stay-title">1. Choose your stay</h2></header>
    <form method="get" action="/booking" class="guest-form">
      ${promo ? hidden({ promo }) : ""}<div class="stay-fields">
        <div class="field"><label for="checkIn">Check-in</label><input id="checkIn" name="checkIn" type="date" min="${indiaToday()}" value="${h(stay.checkIn)}" required></div>
        <div class="field"><label for="checkOut">Check-out</label><input id="checkOut" name="checkOut" type="date" min="${indiaToday()}" value="${h(stay.checkOut)}" required></div>
        <div class="field"><label for="adults">Adults</label><input id="adults" name="adults" type="number" min="1" value="${h(stay.adults)}" required></div>
        <div class="field"><label for="children">Children</label><input id="children" name="children" type="number" min="0" value="${h(stay.children)}" required></div>
        <div class="field"><label for="rooms">Rooms</label><input id="rooms" name="rooms" type="number" min="1" max="10" value="${h(stay.quantity)}" required></div>
      </div><div><button class="button" type="submit">Check availability</button></div>
    </form></section>`;
}

function roomCards(rooms: AvailableWebsiteRoom[], stay: CatalogStay, promo: string) {
  const guests = stay.adults + stay.children;
  return `<section class="guest-step"><header class="section-heading"><h2>Room types</h2></header><div class="guest-cards">${rooms.map((room) => {
    const occupancyFits = room.maxGuests * stay.quantity >= guests;
    const canChoose = room.available >= stay.quantity && occupancyFits;
    return `<article class="panel guest-card"><h3>${h(room.name)}</h3>
      <p>${room.available} available for this stay · up to ${room.maxGuests} guests per room</p>
      <strong>${money.format(room.nightlyRatePaise / 100)} / room per night</strong>
      ${canChoose ? `<a class="button" href="${h(stayLink("/checkout", stay, { room: room.id, promo }))}">Choose ${h(room.name)}</a>` :
        `<span class="pill">${occupancyFits ? "Unavailable for this stay" : "Add rooms for this guest count"}</span>`}
    </article>`;
  }).join("")}</div></section>`;
}

function checkoutPage(preview: boolean, price: ReturnType<typeof catalogPrice>, stay: CatalogStay, plan: MealPlan, promo: string, mapDinnerRatePaise: number | null) {
  const selection = price.lines.map(({ room, quantity }) => `${room.id}:${quantity}`).join(",");
  return page(preview, "Review your booking", "Check the total, then send a Pay at Hotel request to the front desk.", `
    <section class="panel" aria-labelledby="summary-title"><header class="panel-heading"><h2 id="summary-title">Selected rooms</h2>
      <p>${h(stay.checkIn)} to ${h(stay.checkOut)} · ${price.nights} night(s) · ${price.quantity} room(s) · ${stay.adults + stay.children} guest(s)</p></header>
      <dl class="guest-summary">
        ${price.lines.map(({ room, quantity, roomPaise }) => `<div><dt>${quantity} × ${h(room.name)}</dt><dd>${money.format(roomPaise / 100)}</dd></div>`).join("")}
        ${price.extraGuests > 0 ? `<div><dt>Extra guests (${price.extraGuests})</dt><dd>${money.format(price.extraPaise / 100)}</dd></div>` : ""}
        ${plan !== "EP" ? "<div><dt>Breakfast</dt><dd>Complimentary</dd></div>" : ""}
        ${plan === "MAP" ? `<div><dt>Dinner</dt><dd>${money.format(price.dinnerPaise / 100)}</dd></div>` : ""}
        ${price.discountPaise > 0 ? `<div><dt>Promotion</dt><dd>−${money.format(price.discountPaise / 100)}</dd></div>` : ""}
        <div><dt>Estimated tax</dt><dd>${money.format(price.taxPaise / 100)}</dd></div>
        <div class="guest-total"><dt>Total</dt><dd>${money.format(price.totalPaise / 100)}</dd></div>
      </dl>
      <form action="/checkout" method="get" class="guest-form">
        ${hidden({ ...stay, quantity: price.quantity, selection })}<div class="guest-details">
        <div class="field"><label for="plan">Meal plan</label><select id="plan" name="plan">${WEBSITE_MEAL_PLAN_CODES.map((code) =>
          `<option value="${code}"${plan === code ? " selected" : ""}${code === "MAP" && mapDinnerRatePaise === null ? " disabled" : ""}>${code} · ${h(WEBSITE_MEAL_PLANS[code])}</option>`
        ).join("")}</select></div>
        <div class="field"><label for="promo">Promotion code</label><input id="promo" name="promo" value="${h(promo)}" maxlength="32"></div>
        </div><div><button class="button button-subtle" type="submit">Update total</button></div>
      </form>
    </section>
    <section class="panel guest-step" aria-labelledby="details-title"><header class="panel-heading"><h2 id="details-title">2. Guest details</h2>
      <p>${preview ? "The sample details are for the local test." : "The front desk will use these details to confirm your request."}</p></header>
      <form action="/checkout" method="post" class="guest-form">
        ${hidden({ ...stay, quantity: price.quantity, selection, plan, promo, total: price.totalPaise, token: randomUUID() })}
        <div class="guest-details">
          <div class="field"><label for="name">Guest name</label><input id="name" name="name" autocomplete="name" maxlength="120" value="${preview ? "Test Guest" : ""}" required></div>
          <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" maxlength="200" value="${preview ? "guest@example.invalid" : ""}" required></div>
          <div class="field"><label for="phone">Phone</label><input id="phone" name="phone" type="tel" autocomplete="tel" maxlength="20" value="${preview ? "0000000000" : ""}" required></div>
        </div>
        <div class="field"><label for="notes">Special requests (optional)</label><textarea id="notes" name="notes" maxlength="500"></textarea></div>
        <p class="request-notice"><strong>Pay at Hotel booking request</strong><span>${h(PAY_AT_HOTEL_REQUEST_NOTICE)} Payment is made at the hotel after approval.</span></p>
        <p class="guest-meta">Check-in ${h(HOTEL_INFO.checkInTime)} · Check-out ${h(HOTEL_INFO.checkOutTime)}</p>
        <label class="guest-terms"><input type="checkbox" name="agreed" value="yes"${preview ? " checked" : ""} required><span>I agree to the <a href="/policies">hotel booking policies</a>.</span></label>
        <div><button class="button" type="submit">${preview ? "Submit test booking" : "Send Pay at Hotel request"}</button>
          <a class="button button-subtle" href="${h(stayLink("/booking", stay, { selection, plan, promo }))}">Edit rooms</a></div>
      </form>
    </section>`);
}

async function receiptPage(preview: boolean, reference: string, token: string) {
  const booking = await getCatalogReceipt(reference, token);
  if (!booking) return page(preview, "Booking receipt not found", "Open the receipt link provided when you submitted your request.", '<a class="button" href="/booking">Room search</a>', 404);
  const bookedRooms: CatalogBookedRoom[] = JSON.parse(String(booking.booked_rooms_json));
  const financial = JSON.parse(String(booking.financial_snapshot_json));
  const pending = booking.status === "PENDING_CONFIRMATION";
  const online = booking.payment_method === "INSTAMOJO";
  const title = booking.status === "CONFIRMED" ? "Booking confirmed" : booking.status === "CANCELLED" ? "Booking cancelled" :
    online ? "Payment status" : "Booking request received";
  return page(preview, title, pending ? "We received your Pay at Hotel request." : "Your reservation details are below.", `
    ${pending ? `<p class="request-notice" role="status" style="margin-bottom: 16px;"><strong>Awaiting hotel confirmation</strong><span>${h(PAY_AT_HOTEL_REQUEST_NOTICE)}</span></p>` : ""}
    <section class="panel"><header class="panel-heading"><h2>${h(reference)}</h2><p>${h(booking.check_in)} to ${h(booking.check_out)}</p></header>
    <dl class="guest-summary">${bookedRooms.map((room) => `<div><dt>${h(room.quantity)} × ${h(room.roomName)}</dt><dd>${h(room.ratePlanName ?? room.ratePlanCode)}</dd></div>`).join("")}
      <div><dt>Guests</dt><dd>${Number(booking.adults) + Number(booking.children)}</dd></div>
      <div><dt>Payment method</dt><dd>${online ? "Instamojo" : "Pay at Hotel"}</dd></div>
      <div class="guest-total"><dt>Total</dt><dd>${money.format(financial.totalAmount)}</dd></div>
      ${preview ? '<div><a class="button" href="/admin/booking-ops?tab=reservations">Open test staff portal</a><a class="button button-subtle" href="/booking">Start another test</a></div>' : ""}
    </dl></section>`);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = catalogBookingMode(url.hostname);
  if (!mode) return new Response("Online bookings are temporarily paused.", { status: 503, headers: { "Cache-Control": "no-store" } });
  const preview = mode === "preview";
  const query = url.searchParams;
  const checkout = query.get("step") === "checkout";
  const requestedStay = readStay(query);
  const promo = (query.get("promo") ?? "").trim().slice(0, 32);
  const selectionQuery: Record<string, string> = query.has("selection") ? { selection: query.get("selection") ?? "" } : { room: query.get("room") ?? "" };
  try {
    if (checkout && query.has("reference")) return await receiptPage(preview, query.get("reference") ?? "", query.get("token") ?? "");
    const { stay, offers, mapDinnerRatePaise } = await getCatalogStayOffers(requestedStay, !checkout);
    if (!checkout) return page(preview, "Book a room", WEBSITE_BREAKFAST_OFFER, searchForm(stay, promo) + roomCards(offers, stay, promo));
    const plan = getPlan(query.get("plan"));
    const price = catalogPrice(offers, readCatalogSelection(query, stay.quantity), stay, plan, promo, mapDinnerRatePaise);
    return checkoutPage(preview, price, stay, plan, promo, mapDinnerRatePaise);
  } catch (error) {
    return errorPage(preview, error, stayLink(checkout && promo ? "/checkout" : "/booking", requestedStay,
      { ...selectionQuery, plan: query.get("plan") ?? DEFAULT_WEBSITE_MEAL_PLAN }));
  }
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const mode = catalogBookingMode(url.hostname);
  if (!mode || url.searchParams.get("step") !== "checkout") return new Response("Online bookings are temporarily paused.", { status: 503 });
  const preview = mode === "preview";
  if (!sameOrigin(request)) return page(preview, "Request not accepted", "Open the booking page again before submitting.", '<a class="button" href="/booking">Open booking</a>', 403);
  let form: URLSearchParams;
  try { form = await boundedForm(request); }
  catch { return page(preview, "Invalid form", "Open checkout again and submit the guest details.", '<a class="button" href="/booking">Open booking</a>', 400); }
  const stay = readStay(form);
  const val = (key: string) => form.get(key)?.trim() ?? "";
  try {
    const token = val("token");
    const guestName = val("name");
    const guestEmail = val("email");
    const online = val("payment") === "INSTAMOJO";
    const paymentOrigin = online ? catalogPaymentOrigin(request) : null;
    if (online && (!instamojoEnabled() || !paymentOrigin)) throw new BookingProblem("Online payment is currently unavailable. Choose Pay at Hotel.");
    const totalPaise = /^\d+$/.test(val("total")) ? Number(val("total")) : -1;
    const plan = getPlan(form.get("plan"));
    const { reference, bookedRooms, expiresAt } = await createCatalogReservation({ ...stay, token, selection: readCatalogSelection(form, stay.quantity), plan, promoCode: val("promo"),
      expectedTotalPaise: totalPaise, name: guestName, email: guestEmail,
      phone: val("phone").replace(/[\s-]/g, ""), notes: val("notes"), agreed: val("agreed") === "yes",
      city: val("city"), state: val("state"), company: val("company"), gstin: val("gstin").toUpperCase(), corporate: val("corporate") === "yes",
    }, preview, online ? "INSTAMOJO" : "PAY_AT_HOTEL");
    const location = `/booking/confirmation/${reference}`;
    const secure = url.protocol === "https:" ? "; Secure" : "";
    const receiptCookie = `amb_guest_receipt=${token}; Path=${location}; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`;

    if (online && paymentOrigin) {
      const paymentUrl = bookedRooms
        ? await openCatalogPayment({ token, reference, totalPaise, guestName, guestEmail, expiresAt, origin: paymentOrigin })
        : await resumeCatalogPayment(reference, token);
      const response = paymentUrl
        ? page(preview, "Continue to Instamojo", "Your room is held while you complete payment. Your booking is confirmed once Instamojo verifies the payment.", `
          <a class="button" href="${h(paymentUrl)}" rel="noopener noreferrer">Continue to Instamojo</a>
          <a class="button button-subtle" href="${h(location)}">Check booking status</a>`)
        : new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store" } });
      response.headers.append("Set-Cookie", receiptCookie);
      response.headers.append("Set-Cookie", `amb_checkout_token=${token}; Path=/booking/instamojo/return/${reference}; HttpOnly; SameSite=Lax; Max-Age=86400${secure}`);
      return response;
    }

    if (mode === "live" && bookedRooms) {
      after(async () => {
        try {
          await sendPayAtHotelRequestEmails({ reference, guestName, guestEmail, checkIn: stay.checkIn,
            checkOut: stay.checkOut, bookedRooms, mealPlan: WEBSITE_MEAL_PLANS[plan], origin: url.origin });
        } catch (error) {
          const code = error instanceof Error && "code" in error ? String(error.code) : "SMTP unavailable";
          console.warn("[Catalog booking] Pending request email failed:", reference, code);
        }
      });
    }
    if (val("voucher") === "full") return new Response(null, { status: 303, headers: {
      Location: location, "Cache-Control": "no-store", "Set-Cookie": receiptCookie,
    } });
    return new Response(null, { status: 303, headers: { Location: `/checkout?${new URLSearchParams({ reference, token })}`, "Cache-Control": "no-store" } });
  } catch (error) {
    const selectionQuery: Record<string, string> = form.has("selection") ? { selection: val("selection") } : { room: val("room") };
    return errorPage(preview, error, stayLink("/checkout", stay, { ...selectionQuery, plan: val("plan"), promo: val("promo") }));
  }
}
