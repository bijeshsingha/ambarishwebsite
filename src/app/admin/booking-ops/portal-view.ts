import { formatCurrencyINR } from "@/lib/formatters";
import { catalogBookingMode } from "@/lib/catalog-booking-mode";
import { safeInstamojoLink } from "@/lib/instamojo";
import { categories, h, htmlResponse } from "@/lib/standalone-booking";
import type { AllocationDraft, InventoryAllocation, RoomSettingsDraft, WebsiteRoom } from "@/lib/website-room-catalog";
import { portalStyles } from "./portal-styles";

const portalPath = "/admin/booking-ops";
const isPreview = () => catalogBookingMode("127.0.0.1") === "preview";
// Keep the browser's Origin on same-origin form posts for the portal's CSRF check.
const portalHeaders = { "Referrer-Policy": "same-origin" };
const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
});

type BookingRow = Record<string, unknown>;
export type PortalTab = "inventory" | "rooms" | "reservations";

type Dashboard = {
  today: string;
  tab: PortalTab;
  inventory: InventoryAllocation[];
  legacyInventory: InventoryAllocation[];
  roomTypes: WebsiteRoom[];
  webReservations: BookingRow[];
  requests: BookingRow[];
  draft?: AllocationDraft;
  roomDraft?: RoomSettingsDraft;
  mapDinnerRatePaise: number | null;
  mapDinnerDraft?: string;
  message?: string;
  status: number;
  advanceEnabled: boolean;
};

export const roomName = (id: unknown) => categories.find((room) => room.id === id)?.name ?? String(id ?? "");

function dateLabel(value: unknown, formatter = shortDate) {
  const isoDate = String(value ?? "");
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.valueOf()) ? isoDate : formatter.format(date);
}

function money(value: unknown) {
  return value === undefined || value === null || !Number.isFinite(Number(value)) ? "—" : formatCurrencyINR(Number(value));
}

function readJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}

function masthead(navigation = "") {
  return `<header class="masthead">
    <div class="masthead-inner">
      <div class="brand">
        <img class="brand-mark" src="/images/ambarish-emblem.jpg" alt="" width="885" height="620">
        <div><div class="brand-name">Ambarish</div><div class="brand-property">Grand Residency</div></div>
      </div>
      ${navigation}
    </div>
  </header>`;
}

export function portalMessage(title: string, message: string, status: number, headers: Record<string, string> = {}) {
  return htmlResponse(title, portalStyles, `${masthead()}
    <main class="page-shell"><section class="panel message-shell">
      <h1>${h(title)}</h1>${message ? `<p>${h(message)}</p>` : ""}
    </section></main>`, status, { headers: { ...portalHeaders, ...headers }, allowLocalImages: true });
}

function statusPill(status: unknown) {
  const value = String(status ?? "").toUpperCase();
  if (value === "PENDING_CONFIRMATION" || value === "PENDING") return '<span class="pill pill-attention">Awaiting confirmation</span>';
  if (value === "PAYMENT_REVIEW") return '<span class="pill pill-attention">Payment needs review</span>';
  if (value === "CONFIRMED") return '<span class="pill pill-positive">Confirmed</span>';
  if (value === "CANCELLED") return '<span class="pill pill-closed">Cancelled</span>';
  if (value === "DECLINED") return '<span class="pill pill-closed">Declined</span>';
  return `<span class="pill">${h(value.replaceAll("_", " ") || "Unknown")}</span>`;
}

function contactDetails(booking: BookingRow) {
  return [booking.guest_phone, booking.guest_email].filter(Boolean).map(h).join("<br>") || "—";
}

function webReservation(booking: BookingRow, advanceEnabled: boolean, today: string) {
  const financial = readJson<{ totalAmount?: number; advancePaidPaise?: number }>(booking.financial_snapshot_json, {});
  const bookedRooms = readJson<BookingRow[]>(booking.booked_rooms_json, []);
  const rooms = Array.isArray(bookedRooms) ? bookedRooms.filter(Boolean).map((room) =>
    `${room.quantity || 1} × ${room.roomName || roomName(room.roomTypeId)} (${room.ratePlanCode || "EP"}${room.ratePlanName ? " · " + room.ratePlanName : ""})`).join(", ") : "";
  const payment = String(booking.payment_method ?? "");
  const paymentLabels: Record<string, string> = { INSTAMOJO: "Instamojo", RAZORPAY: "Razorpay", PAY_AT_HOTEL: "Pay at hotel" };
  const advanceExpiresAt = Number(booking.advance_expires_at);
  const advanceOpen = booking.advance_status === "OPEN" && advanceExpiresAt > Date.now();
  const advanceCreating = booking.advance_status === "CREATING" && advanceExpiresAt > Date.now();
  const advanceUrl = advanceOpen && safeInstamojoLink(String(booking.advance_url));
  const isPending = booking.status === "PENDING_CONFIRMATION";
  const canConfirm = isPending && !advanceOpen && !advanceCreating;
  const canCancel = canConfirm || (booking.status === "CONFIRMED" && booking.payment_method !== "INSTAMOJO");
  const actions = canCancel ? `<form class="reservation-actions" method="post">
    <input type="hidden" name="kind" value="web_status">
    <input type="hidden" name="ref" value="${h(booking.booking_reference)}">
    ${canConfirm ? `<button class="button" name="next" value="CONFIRMED">${isPreview() ? "Confirm test booking" : "Confirm &amp; email voucher"}</button>` : ""}
    <button class="button button-danger" name="next" value="CANCELLED">Cancel booking</button>
  </form>` : "";
  const canSendAdvance = advanceEnabled && isPending && payment === "PAY_AT_HOTEL" && Boolean(booking.guest_email) &&
    String(booking.check_in) >= today && Number(financial.totalAmount) >= 10 && !advanceCreating;
  const advanceDeadline = advanceOpen ? new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short", timeZone: "Asia/Kolkata",
  }).format(advanceExpiresAt) + " IST" : "";
  const advance = canSendAdvance ? `<form class="reservation-actions advance-actions" method="post">
    <input type="hidden" name="kind" value="advance">
    <input type="hidden" name="ref" value="${h(booking.booking_reference)}">
    ${advanceUrl ? `<p class="advance-note">Awaiting ${h(money(Number(booking.advance_paise) / 100))} until ${h(advanceDeadline)}.</p>
      <button class="button button-subtle" type="submit">Resend payment link</button>
      <a class="button button-subtle" href="${h(advanceUrl)}" target="_blank" rel="noopener noreferrer">Open payment link</a>` :
      `<label class="field"><span>Advance amount (₹)</span>
        <input name="amount" type="number" inputmode="decimal" min="10" max="${h(financial.totalAmount)}" step="0.01" required>
      </label><button class="button" type="submit">Email Instamojo link</button>`}
  </form>` : advanceCreating ? '<p class="advance-note">Creating the Instamojo payment link. Refresh to see its status.</p>' : "";
  const retryEmail = booking.advance_email_pending && !isPreview() ? `<form class="reservation-actions" method="post">
    <input type="hidden" name="kind" value="advance_email">
    <input type="hidden" name="ref" value="${h(booking.booking_reference)}">
    <button class="button button-subtle" type="submit">Retry advance email</button>
  </form>` : "";
  const advancePaid = Number(financial.advancePaidPaise || 0);
  const balance = Math.max(0, Math.round(Number(financial.totalAmount || 0) * 100) - advancePaid);

  return `<article class="panel reservation-card">
    <header class="reservation-header">
      <div><h3>${h(booking.guest_name || "Guest")}</h3><p class="reference">${h(booking.booking_reference)}</p></div>
      ${statusPill(booking.status)}
    </header>
    <dl class="reservation-detail">
      <div><dt>Stay</dt><dd>${h(dateLabel(booking.check_in))} – ${h(dateLabel(booking.check_out))}</dd></div>
      <div><dt>Total</dt><dd>${h(money(financial.totalAmount))}</dd></div>
      <div><dt>Contact</dt><dd>${contactDetails(booking)}</dd></div>
      <div><dt>Payment</dt><dd>${h(paymentLabels[payment] || payment.replaceAll("_", " ") || "—")}
        ${booking.payment_id ? `<span class="payment-reference">${h(booking.payment_id)}</span>` : ""}</dd></div>
      ${advancePaid > 0 ? `<div><dt>Advance paid</dt><dd>${h(money(advancePaid / 100))}</dd></div>
        <div><dt>Balance at check-in</dt><dd>${h(money(balance / 100))}</dd></div>` : ""}
      ${rooms ? `<div class="wide"><dt>Rooms</dt><dd>${h(rooms)}</dd></div>` : ""}
    </dl>
    ${actions}
    ${advance}
    ${retryEmail}
  </article>`;
}

function standaloneRequest(booking: BookingRow) {
  const canConfirm = booking.status === "pending";
  const actions = canConfirm || booking.status === "confirmed" ? `<form class="reservation-actions" method="post">
    <input type="hidden" name="kind" value="status">
    <input type="hidden" name="ref" value="${h(booking.reference)}">
    ${canConfirm ? '<button class="button" name="next" value="confirmed">Confirm</button><button class="button button-danger" name="next" value="declined">Decline</button>' : '<button class="button button-danger" name="next" value="cancelled">Cancel request</button>'}
  </form>` : "";

  return `<article class="panel reservation-card">
    <header class="reservation-header">
      <div><h3>${h(booking.guest_name || "Guest")}</h3><p class="reference">${h(booking.reference)}</p></div>
      ${statusPill(booking.status)}
    </header>
    <dl class="reservation-detail">
      <div><dt>Stay</dt><dd>${h(dateLabel(booking.check_in))} – ${h(dateLabel(booking.check_out))}</dd></div>
      <div><dt>Room rate before tax</dt><dd>${h(money(booking.nightly_rate))} per night</dd></div>
      <div><dt>Contact</dt><dd>${contactDetails(booking)}</dd></div>
      <div><dt>Rooms</dt><dd>${h(booking.room_count)} × ${h(roomName(booking.room_type))}</dd></div>
    </dl>
    ${actions}
  </article>`;
}

function allocationForm(today: string, roomTypes: WebsiteRoom[], draft?: AllocationDraft) {
  const options = roomTypes.map((room) => `<option value="${h(room.id)}"${room.id === draft?.room ? " selected" : ""}>${h(room.name)} · ${room.physicalRooms} rooms</option>`).join("");
  return `<section id="allocation" class="panel" aria-labelledby="allocation-title">
    <div class="panel-heading"><h2 id="allocation-title">Set allocation</h2><p>Choose a room category and one or more nights.</p></div>
    <form class="allocation-form" method="post" action="${portalPath}">
      <input type="hidden" name="kind" value="room_allocation">
      <div class="field">
        <label for="room">Room category</label>
        <select id="room" name="room" required><option value="" disabled${draft?.room ? "" : " selected"}>Choose a room type</option>${options}</select>
      </div>
      <div class="form-grid">
        <div class="field"><label for="day">First night</label><input id="day" name="day" type="date" min="${h(today)}" value="${h(draft?.day || today)}" required></div>
        <div class="field"><label for="last">Last night <span>(optional)</span></label><input id="last" name="last" type="date" min="${h(today)}" value="${h(draft?.last)}"></div>
      </div>
      <div class="field">
        <label for="capacity">Rooms allocated per night</label>
        <input id="capacity" name="capacity" type="number" min="0" step="1" inputmode="numeric" value="${h(draft?.capacity)}" aria-describedby="allocation-help" required>
      </div>
      <p id="allocation-help" class="hint allocation-hint">Enter the total for the website, including confirmed and pending rooms. Account for walk-ins, other channels, and earlier grouped bookings.</p>
      <button class="button" type="submit">Save allocation</button>
    </form>
  </section>`;
}

function inventoryTable(inventory: InventoryAllocation[]) {
  const rows = inventory.map((allocation) => {
    const pendingOrHeld = allocation.pendingOrHeld ?? 0;
    const open = Math.max(0, allocation.capacity - allocation.confirmed - pendingOrHeld);
    const room = allocation.roomName;
    const editQuery = new URLSearchParams({ room: allocation.room, day: allocation.date });
    return `<tr>
      <td class="inventory-date"><time datetime="${h(allocation.date)}">${h(dateLabel(allocation.date))}</time></td>
      <td class="inventory-room">${h(room)}</td>
      <td class="numeric" data-label="Allocated">${allocation.capacity}</td>
      <td class="numeric" data-label="Confirmed">${allocation.confirmed}</td>
      <td class="numeric" data-label="Pending / held">${pendingOrHeld}</td>
      <td class="numeric" data-label="Open"><span class="pill${open > 0 ? " pill-positive" : ""}">${open}</span></td>
      <td class="inventory-edit"><a class="edit-link" href="${portalPath}?${h(editQuery.toString())}#allocation" aria-label="Edit ${h(room)} on ${h(dateLabel(allocation.date))}">Edit</a></td>
    </tr>`;
  }).join("");

  return `<section id="inventory" class="panel" aria-labelledby="inventory-title">
    <div class="panel-heading"><h2 id="inventory-title">Upcoming inventory</h2>
      <p>${inventory.length ? `${inventory.length} allocation${inventory.length === 1 ? "" : "s"} · Website capacity by room category and night` : "Website capacity by room category and night"}</p></div>
    ${rows ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Upcoming room allocations">
      <table class="inventory-table">
        <caption class="sr-only">Upcoming website allocations</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Room category</th><th scope="col" class="numeric">Allocated</th><th scope="col" class="numeric">Confirmed</th><th scope="col" class="numeric">Pending / held</th><th scope="col" class="numeric">Open</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>` : '<p class="empty-state">No allocations by room type yet. Select a room type and dates to set the number of rooms for the website.</p>'}
  </section>`;
}

function legacyAllocations(inventory: InventoryAllocation[]) {
  if (!inventory.length) return "";
  const rows = inventory.map((allocation) => `<tr>
    <td>${h(dateLabel(allocation.date))}</td><td>${h(allocation.roomName)}</td><td class="numeric">${allocation.capacity}</td>
  </tr>`).join("");
  return `<details class="panel legacy-panel">
    <summary>Previous group allocations (${inventory.length})</summary>
    <p class="hint legacy-help">Use these totals as a reference when choosing allocations for individual room types.</p>
    <div class="table-scroll legacy-scroll" role="region" tabindex="0" aria-label="Previous group allocations"><table class="legacy-table">
      <thead><tr><th scope="col">Date</th><th scope="col">Previous group</th><th scope="col" class="numeric">Allocated</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </details>`;
}

function roomSettings(rooms: WebsiteRoom[], draft: RoomSettingsDraft | undefined, mapDinnerRatePaise: number | null, mapDinnerDraft?: string) {
  const blocks = rooms.map((room) => {
    const values = draft?.room === room.id ? draft : {
      price: (room.nightlyRatePaise / 100).toFixed(2),
      extraPax: (room.extraPaxPaise / 100).toFixed(2),
      maxGuests: String(room.maxGuests),
    };
    const id = h(room.id);
    return `<section class="panel settings-card" aria-labelledby="title-${id}">
      <header class="panel-heading"><h2 id="title-${id}">${h(room.name)}</h2>
        <p>${room.physicalRooms} physical room${room.physicalRooms === 1 ? "" : "s"} · ${room.includedGuests} guests included</p></header>
      <form action="${portalPath}?tab=rooms" method="post" class="settings-form">
        <input type="hidden" name="kind" value="room_settings">
        <input type="hidden" name="room" value="${id}">
        <div class="settings-fields">
          <div class="field"><label for="price-${id}">Nightly price (₹)</label>
            <input id="price-${id}" name="price" type="number" min="0.01" step="0.01" inputmode="decimal" value="${h(values.price)}" required></div>
          <div class="field"><label for="extra-${id}">Extra guest (₹)</label>
            <input id="extra-${id}" name="extraPax" type="number" min="0" step="0.01" inputmode="decimal" value="${h(values.extraPax)}" required></div>
          <div class="field"><label for="guests-${id}">Max guests per room</label>
            <input id="guests-${id}" name="maxGuests" type="number" min="1" step="1" inputmode="numeric" value="${h(values.maxGuests)}" required></div>
        </div>
        <button class="button" type="submit">Save room settings</button>
      </form>
    </section>`;
  }).join("");
  const mapRate = mapDinnerDraft ?? (mapDinnerRatePaise === null ? "" : (mapDinnerRatePaise / 100).toFixed(2));
  return `<p class="settings-help">Rates are per night, before tax. The extra guest charge applies to each person above the included occupancy, up to the room’s guest limit.</p>
    <div class="settings-grid">
      <section class="panel settings-card meal-settings" aria-labelledby="website-meals-title">
        <header class="panel-heading">
          <h2 id="website-meals-title">Website meal plans</h2>
          <p>EP is room only. CP includes complimentary breakfast on all website room types.</p>
        </header>
        <form action="${portalPath}?tab=rooms" method="post" class="settings-form">
          <input type="hidden" name="kind" value="meal_settings">
          <div class="field">
            <label for="map-dinner-rate">MAP dinner supplement (₹ per guest per night)</label>
            <input id="map-dinner-rate" name="mapDinnerRate" type="number" min="0" step="0.01" inputmode="decimal"
              value="${h(mapRate)}" aria-describedby="map-dinner-help">
            <p id="map-dinner-help" class="hint">MAP includes complimentary breakfast and dinner. Leave the rate blank to pause MAP on the website.</p>
          </div>
          <button class="button" type="submit">Save meal plan settings</button>
        </form>
      </section>
      ${blocks}
    </div>`;
}

export function bookingDashboard({ today, tab, inventory, legacyInventory, roomTypes, webReservations, requests, draft, roomDraft, mapDinnerRatePaise, mapDinnerDraft, message, status, advanceEnabled }: Dashboard) {
  const error = status >= 400;
  const labels = { inventory: "Website allocations", rooms: "Room settings", reservations: "Reservations" };
  const navigation = `<nav class="portal-nav" aria-label="Booking operations">${Object.entries(labels).map(([value, label]) =>
    `<a href="${portalPath}?tab=${value}"${tab === value ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>`;
  const inventorySection = `<div class="workspace-grid">${allocationForm(today, roomTypes, draft)}${inventoryTable(inventory)}</div>${legacyAllocations(legacyInventory)}`;
  const reservations = `<section id="reservations" aria-labelledby="reservations-title">
    <header class="section-heading"><h2 id="reservations-title">Website reservations</h2></header>
    ${webReservations.length ? `<div class="reservation-grid">${webReservations.map((booking) => webReservation(booking, advanceEnabled, today)).join("")}</div>` : '<p class="panel empty-state">No website reservations yet.</p>'}
  </section>
  ${requests.length ? `<section id="requests" class="booking-section" aria-labelledby="requests-title">
    <header class="section-heading"><h2 id="requests-title">Reservation requests</h2></header>
    <div class="reservation-grid">${requests.map(standaloneRequest).join("")}</div>
  </section>` : ""}`;

  return htmlResponse("Booking Operations", portalStyles, `
    <a class="skip-link" href="#main">Skip to booking operations</a>
    ${masthead(navigation)}
    <main id="main" class="page-shell">
      <header class="page-heading">
        <div><h1>${labels[tab]}</h1><p>${tab === "inventory" ? "Set how many rooms the website can offer each night." : tab === "rooms" ? "Set website rates and guest limits by room type." : "Review and manage direct website reservations."}</p></div>
        <div class="hotel-date">Hotel date <time datetime="${h(today)}">${h(dateLabel(today, fullDate))}</time></div>
      </header>
      ${isPreview() ? '<p class="notice" role="status">Local booking test · This portal uses the test database.</p>' : ""}
      ${message ? `<p class="notice${error ? " notice-error" : ""}" role="${error ? "alert" : "status"}">${h(message)}</p>` : ""}
      ${tab === "inventory" ? inventorySection : tab === "rooms" ? roomSettings(roomTypes, roomDraft, mapDinnerRatePaise, mapDinnerDraft) : reservations}
    </main>`, status, { headers: portalHeaders, allowLocalImages: true });
}
