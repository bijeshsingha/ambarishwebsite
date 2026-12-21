import { formatCurrencyINR } from "@/lib/formatters";
import { categories, h, htmlResponse } from "@/lib/standalone-booking";
import { portalStyles } from "./portal-styles";

const portalPath = "/admin/booking-ops";
const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
});

type BookingRow = Record<string, unknown>;
export type InventoryAllocation = { date: string; room: string; capacity: number; confirmed: number };
export type AllocationDraft = { room: string; day: string; last: string; capacity: string };

type Dashboard = {
  today: string;
  inventory: InventoryAllocation[];
  webReservations: BookingRow[];
  requests: BookingRow[];
  draft?: AllocationDraft;
  message?: string;
  status: number;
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
    </section></main>`, status, { headers, allowLocalImages: true });
}

function statusPill(status: unknown) {
  const value = String(status ?? "").toUpperCase();
  if (value === "PENDING_CONFIRMATION" || value === "PENDING") return '<span class="pill pill-attention">Awaiting confirmation</span>';
  if (value === "CONFIRMED") return '<span class="pill pill-positive">Confirmed</span>';
  if (value === "CANCELLED") return '<span class="pill pill-closed">Cancelled</span>';
  if (value === "DECLINED") return '<span class="pill pill-closed">Declined</span>';
  return `<span class="pill">${h(value.replaceAll("_", " ") || "Unknown")}</span>`;
}

function contactDetails(booking: BookingRow) {
  return [booking.guest_phone, booking.guest_email].filter(Boolean).map(h).join("<br>") || "—";
}

function webReservation(booking: BookingRow) {
  const financial = readJson<{ totalAmount?: number }>(booking.financial_snapshot_json, {});
  const bookedRooms = readJson<BookingRow[]>(booking.booked_rooms_json, []);
  const rooms = Array.isArray(bookedRooms) ? bookedRooms.filter(Boolean).map((room) =>
    `${room.quantity || 1} × ${room.roomName || roomName(room.roomTypeId)} (${room.ratePlanCode || "EP"})`).join(", ") : "";
  const payment = String(booking.payment_method ?? "");
  const paymentLabels: Record<string, string> = { INSTAMOJO: "Instamojo", RAZORPAY: "Razorpay", PAY_AT_HOTEL: "Pay at hotel" };
  const canConfirm = booking.status === "PENDING_CONFIRMATION";
  const canCancel = canConfirm || booking.status === "CONFIRMED";
  const actions = canCancel ? `<form class="reservation-actions" method="post">
    <input type="hidden" name="kind" value="web_status">
    <input type="hidden" name="ref" value="${h(booking.booking_reference)}">
    ${canConfirm ? '<button class="button" name="next" value="CONFIRMED">Confirm &amp; email voucher</button>' : ""}
    <button class="button button-danger" name="next" value="CANCELLED">Cancel booking</button>
  </form>` : "";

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
      ${rooms ? `<div class="wide"><dt>Rooms</dt><dd>${h(rooms)}</dd></div>` : ""}
    </dl>
    ${actions}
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

function allocationForm(today: string, draft?: AllocationDraft) {
  const options = categories.map((room) => `<option value="${h(room.id)}"${room.id === draft?.room ? " selected" : ""}>${h(room.name)}</option>`).join("");
  return `<section id="allocation" class="panel" aria-labelledby="allocation-title">
    <div class="panel-heading"><h2 id="allocation-title">Set allocation</h2><p>Choose a room category and one or more nights.</p></div>
    <form class="allocation-form" method="post" action="${portalPath}">
      <input type="hidden" name="kind" value="capacity">
      <div class="field">
        <label for="room">Room category</label>
        <select id="room" name="room" required>${options}</select>
      </div>
      <div class="form-grid">
        <div class="field"><label for="day">First night</label><input id="day" name="day" type="date" min="${h(today)}" value="${h(draft?.day || today)}" required></div>
        <div class="field"><label for="last">Last night <span>(optional)</span></label><input id="last" name="last" type="date" min="${h(today)}" value="${h(draft?.last)}"></div>
      </div>
      <div class="field">
        <label for="capacity">Rooms allocated per night</label>
        <input id="capacity" name="capacity" type="number" min="0" max="35" step="1" inputmode="numeric" value="${h(draft?.capacity)}" aria-describedby="allocation-help" required>
      </div>
      <p id="allocation-help" class="hint allocation-hint">Include rooms already confirmed through the website. Account for walk-ins and other booking channels before setting the total.</p>
      <button class="button" type="submit">Save allocation</button>
    </form>
  </section>`;
}

function inventoryTable(inventory: InventoryAllocation[]) {
  const rows = inventory.map((allocation) => {
    const open = Math.max(0, allocation.capacity - allocation.confirmed);
    const room = roomName(allocation.room);
    const editQuery = new URLSearchParams({ room: allocation.room, day: allocation.date });
    return `<tr>
      <td class="inventory-date"><time datetime="${h(allocation.date)}">${h(dateLabel(allocation.date))}</time></td>
      <td class="inventory-room">${h(room)}</td>
      <td class="numeric" data-label="Allocated">${allocation.capacity}</td>
      <td class="numeric" data-label="Confirmed">${allocation.confirmed}</td>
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
        <thead><tr><th scope="col">Date</th><th scope="col">Room category</th><th scope="col" class="numeric">Allocated</th><th scope="col" class="numeric">Confirmed</th><th scope="col" class="numeric">Open</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>` : '<p class="empty-state">No upcoming allocations. Add a room category and night using the allocation form.</p>'}
  </section>`;
}

export function bookingDashboard({ today, inventory, webReservations, requests, draft, message, status }: Dashboard) {
  const error = status >= 400;
  const navigation = `<nav class="portal-nav" aria-label="Booking operations">
    <a href="#allocation">Set allocation</a><a href="#inventory">Inventory</a><a href="#reservations">Reservations</a>
    ${requests.length ? '<a href="#requests">Requests</a>' : ""}
  </nav>`;

  return htmlResponse("Booking Operations", portalStyles, `
    <a class="skip-link" href="#main">Skip to booking operations</a>
    ${masthead(navigation)}
    <main id="main" class="page-shell">
      <header class="page-heading">
        <div><h1>Booking Operations</h1><p>Manage website room allocations and review guest reservations.</p></div>
        <div class="hotel-date">Hotel date <time datetime="${h(today)}">${h(dateLabel(today, fullDate))}</time></div>
      </header>
      ${message ? `<p class="notice${error ? " notice-error" : ""}" role="${error ? "alert" : "status"}">${h(message)}</p>` : ""}
      <div class="workspace-grid">${allocationForm(today, draft)}${inventoryTable(inventory)}</div>
      <section id="reservations" class="booking-section" aria-labelledby="reservations-title">
        <header class="section-heading"><h2 id="reservations-title">Website reservations</h2></header>
        ${webReservations.length ? `<div class="reservation-grid">${webReservations.map(webReservation).join("")}</div>` : '<p class="panel empty-state">No website reservations yet.</p>'}
      </section>
      ${requests.length ? `<section id="requests" class="booking-section" aria-labelledby="requests-title">
        <header class="section-heading"><h2 id="requests-title">Reservation requests</h2></header>
        <div class="reservation-grid">${requests.map(standaloneRequest).join("")}</div>
      </section>` : ""}
    </main>`, status, { allowLocalImages: true });
}
