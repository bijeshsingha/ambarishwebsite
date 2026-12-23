import { createHash, randomBytes } from "node:crypto";
import { validateAndApplyPromo } from "@/data/promos";
import { DEFAULT_WEBSITE_MEAL_PLAN, WEBSITE_MEAL_PLANS, type MealPlan } from "@/data/website-meals";
import { nextNeonReservationReference, withNeonTx } from "@/lib/booking-store";
import { calculateRoomGST } from "@/lib/gst";
import { INSTAMOJO_HOLD_TTL_MS, INSTAMOJO_LINK_TTL_MS } from "@/lib/instamojo";
import { BookingProblem, indiaToday, lockInventory, nightsBetween, validRequestStay } from "@/lib/standalone-booking-core";
import { getCatalogRoomAvailability, getMapDinnerRate, RETIRED_WEBSITE_ROOM_TYPE_ID, type WebsiteRoom } from "@/lib/website-room-catalog";

export type CatalogStay = { checkIn: string; checkOut: string; adults: number; children: number; quantity: number };
export const CATALOG_INVENTORY_SOURCE = "WEBSITE_CATALOG";

export function readCatalogStay(params: URLSearchParams): CatalogStay {
  return {
    checkIn: params.get("checkIn") ?? "",
    checkOut: params.get("checkOut") ?? "",
    adults: Number(params.get("adults") ?? params.get("guests") ?? 2),
    children: Number(params.get("children") ?? 0),
    quantity: Number(params.get("quantity") ?? params.get("rooms") ?? 1),
  };
}

export function getCatalogPlan(value: string | null): MealPlan {
  if (!value) return DEFAULT_WEBSITE_MEAL_PLAN;
  if (value === "EP" || value === "CP" || value === "MAP") return value;
  throw new BookingProblem("Choose a valid rate plan.");
}

export function catalogStayLink(path: "/booking" | "/checkout", stay: CatalogStay, extras: Record<string, string> = {}) {
  const params = new URLSearchParams({
    checkIn: stay.checkIn, checkOut: stay.checkOut, adults: String(stay.adults),
    children: String(stay.children), rooms: String(stay.quantity), ...extras,
  });
  return `${path}?${params}`;
}

export async function getCatalogStayOffers(stay: CatalogStay, useNextAvailableDate = false) {
  const today = indiaToday();
  return withNeonTx(async (client) => {
    const dates = { ...stay };
    if (useNextAvailableDate && (!dates.checkIn || dates.checkIn < today)) {
      const { rows } = await client.query(`
        SELECT min(stay_date)::text AS day FROM amb_web_room_allocations
        WHERE stay_date >= $1::date AND rooms > 0 AND room_type_id <> $2
      `, [today, RETIRED_WEBSITE_ROOM_TYPE_ID]);
      dates.checkIn = String(rows[0]?.day ?? today);
      dates.checkOut = new Date(Date.parse(dates.checkIn) + 86_400_000).toISOString().slice(0, 10);
    }
    validateCatalogStay(dates);
    const offers = await getCatalogRoomAvailability(client, dates.checkIn, dates.checkOut);
    return { stay: dates, offers, mapDinnerRatePaise: await getMapDinnerRate(client) };
  });
}

export function validateCatalogStay(stay: CatalogStay) {
  if (!validRequestStay(stay.checkIn, stay.checkOut)) throw new BookingProblem("Choose 1–30 nights with arrival today or later.");
  if (!Number.isSafeInteger(stay.quantity) || stay.quantity < 1 || stay.quantity > 10 ||
      !Number.isSafeInteger(stay.adults) || stay.adults < 1 || !Number.isSafeInteger(stay.children) || stay.children < 0) {
    throw new BookingProblem("Enter a valid number of adults and children and book between 1 and 10 rooms.");
  }
}

export function catalogPrice(room: WebsiteRoom, stay: CatalogStay, plan: MealPlan, promoCode: string, mapDinnerRatePaise: number | null) {
  if (plan === "MAP" && mapDinnerRatePaise === null) throw new BookingProblem("MAP is currently unavailable. Choose EP or CP.");
  const nights = nightsBetween(stay.checkIn, stay.checkOut);
  const guests = stay.adults + stay.children;
  const roomPaise = room.nightlyRatePaise * stay.quantity * nights;
  const extraGuests = Math.max(0, guests - room.includedGuests * stay.quantity);
  const extraPaise = extraGuests * room.extraPaxPaise * nights;
  const dinnerPaise = plan === "MAP" ? (mapDinnerRatePaise ?? 0) * guests * nights : 0;
  const subtotalPaise = roomPaise + extraPaise + dinnerPaise;
  const promo = validateAndApplyPromo(promoCode, subtotalPaise / 100);
  if (promoCode && !promo.isValid) throw new BookingProblem(promo.errorMessage ?? "Check the promotion code.");
  const discountPaise = Math.min(subtotalPaise, Math.round(promo.discountAmount * 100));
  const taxablePaise = subtotalPaise - discountPaise;
  const taxRate = calculateRoomGST(taxablePaise / 100 / (nights * stay.quantity)).taxRate;
  const taxPaise = Math.round(taxablePaise * taxRate);
  const totalPaise = taxablePaise + taxPaise;
  if (!Number.isSafeInteger(totalPaise) || totalPaise > 2_147_483_647 || subtotalPaise > 2_147_483_647) {
    throw new BookingProblem("This total is too large for a single checkout. Contact the front desk.");
  }
  return { nights, roomPaise, extraGuests, extraPaise, dinnerPaise, subtotalPaise, discountPaise, taxPaise, totalPaise, taxRate, promoCode: promo.promo?.code ?? null };
}

export function findBookableRoom(rooms: (WebsiteRoom & { available: number })[], id: string, stay: CatalogStay) {
  const room = rooms.find((entry) => entry.id === id);
  if (!room || room.available < stay.quantity) throw new BookingProblem("The selected room type is unavailable for the whole stay.");
  if (stay.adults + stay.children > room.maxGuests * stay.quantity) {
    throw new BookingProblem(`${room.name} allows up to ${room.maxGuests} guests per room. Add a room or reduce the guest count.`);
  }
  return room;
}

export const catalogTokenPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const hashCatalogToken = (value: string) => createHash("sha256").update(value).digest("hex");

export type CatalogReservationInput = CatalogStay & {
  roomId: string; token: string; plan: MealPlan; promoCode: string; expectedTotalPaise: number;
  name: string; email: string; phone: string; notes: string; agreed: boolean;
  city?: string; state?: string; company?: string; gstin?: string; corporate?: boolean;
};

export async function createCatalogReservation(booking: CatalogReservationInput, preview: boolean, paymentMethod: "PAY_AT_HOTEL" | "INSTAMOJO" = "PAY_AT_HOTEL") {
  validateCatalogStay(booking);
  if (!booking.agreed || !catalogTokenPattern.test(booking.token) || !booking.name || booking.name.length > 120 ||
      booking.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.email) ||
      !/^\+?\d{10,15}$/.test(booking.phone) || booking.notes.length > 500 ||
      (booking.city?.length ?? 0) > 80 || (booking.state?.length ?? 0) > 80 ||
      (booking.company?.length ?? 0) > 120 || (booking.corporate && !booking.company) ||
      (booking.gstin && !/^[0-9A-Z]{15}$/.test(booking.gstin))) {
    throw new BookingProblem("Check the guest details and accept the booking terms.");
  }

  return withNeonTx(async (client) => {
    await lockInventory(client);
    const tokenHash = hashCatalogToken(booking.token);
    const previous = (await client.query(
      "SELECT booking_reference, payment_method FROM amb_reservations WHERE checkout_id = $1 AND lookup_token_hash = $2",
      [booking.token, tokenHash]
    )).rows[0];
    if (previous) {
      if (previous.payment_method !== paymentMethod) throw new BookingProblem("Open a fresh checkout to change the payment method.");
      return { reference: String(previous.booking_reference), requestedRoomName: null, expiresAt: 0 };
    }

    const offers = await getCatalogRoomAvailability(client, booking.checkIn, booking.checkOut);
    const room = findBookableRoom(offers, booking.roomId, booking);
    const mapDinnerRatePaise = booking.plan === "MAP" ? await getMapDinnerRate(client) : null;
    const price = catalogPrice(room, booking, booking.plan, booking.promoCode, mapDinnerRatePaise);
    if (booking.expectedTotalPaise !== price.totalPaise) throw new BookingProblem("The rate changed while you were booking. Review the updated total before submitting again.");
    const online = paymentMethod === "INSTAMOJO";
    if (online && price.totalPaise < 1000) throw new BookingProblem("This total is below the online payment minimum. Choose Pay at Hotel.");
    const now = Date.now();
    const expiresAt = online ? now + INSTAMOJO_LINK_TTL_MS : now;
    const bookingType = booking.corporate ? "CORPORATE" : "INDIVIDUAL";
    const reference = preview ? `HAGR-T${randomBytes(8).toString("hex").toUpperCase()}` : await nextNeonReservationReference(client);
    const bookedRooms = [{ roomTypeId: room.id, roomName: room.name, ratePlanCode: booking.plan, ratePlanName: WEBSITE_MEAL_PLANS[booking.plan], quantity: booking.quantity,
      pricePerNight: room.nightlyRatePaise / 100, inventorySource: CATALOG_INVENTORY_SOURCE }];
    const financial = { baseAmount: price.subtotalPaise / 100, discountAmount: price.discountPaise / 100, taxAmount: price.taxPaise / 100,
      totalAmount: price.totalPaise / 100, roomAmount: price.roomPaise / 100,
      breakfastAmount: 0, dinnerAmount: price.dinnerPaise / 100, extraPaxAmount: price.extraPaise / 100, currency: "INR", promoCode: price.promoCode };
    await client.query(`
      INSERT INTO amb_checkout_sessions (id, token_hash, check_in, check_out, adults, children, rooms, status,
        subtotal_paise, discount_paise, tax_paise, total_paise, promo_code, expires_at, created_at, updated_at, booking_type)
      VALUES ($1,$2,$3::date,$4::date,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15,$16)
    `, [booking.token, tokenHash, booking.checkIn, booking.checkOut, booking.adults, booking.children, booking.quantity,
      online ? "AWAITING_PAYMENT" : "CONFIRMED", price.subtotalPaise, price.discountPaise, price.taxPaise,
      price.totalPaise, price.promoCode, expiresAt, now, bookingType]);
    await client.query(`
      INSERT INTO amb_checkout_items (checkout_id, room_type_id, rate_plan_code, quantity, unit_price_paise, tax_rate_bps)
      VALUES ($1,$2,$3,$4,$5,$6)
    `, [booking.token, room.id, booking.plan, booking.quantity, room.nightlyRatePaise, Math.round(price.taxRate * 10_000)]);
    await client.query(`
      INSERT INTO amb_reservations (id, booking_reference, checkout_id, lookup_token_hash, status, check_in, check_out,
        guest_name, guest_email, guest_phone, special_requests, payment_method, financial_snapshot_json, booked_rooms_json,
        pms_status, created_at, updated_at, guest_city, guest_state, company_name, guest_gstin, booking_type)
      VALUES ($1,$2,$1,$3,$4,$5::date,$6::date,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15,$16,$17,$18,$19,$20)
    `, [booking.token, reference, tokenHash, online ? "AWAITING_PAYMENT" : "PENDING_CONFIRMATION",
      booking.checkIn, booking.checkOut, booking.name, booking.email, booking.phone, booking.notes || null, paymentMethod,
      JSON.stringify(financial), JSON.stringify(bookedRooms), preview ? "PREVIEW" : "PENDING", now,
      booking.city || null, booking.state || null, booking.company || null, booking.gstin || null, bookingType]);

    if (online) {
      await client.query(`
        INSERT INTO amb_payments (checkout_id, provider, amount_paise, status, created_at, updated_at)
        VALUES ($1,'INSTAMOJO',$2,'CREATING',$3,$3)
      `, [booking.token, price.totalPaise, now]);
      await client.query(`
        INSERT INTO amb_inventory_holds (checkout_id, room_type_id, room_slug, stay_date, quantity, status, expires_at, created_at)
        SELECT $1,$2,$2,$3::date + n,$4,'ACTIVE',$5,$6 FROM generate_series(0,$7::integer) AS night(n)
      `, [booking.token, room.id, booking.checkIn, booking.quantity, now + INSTAMOJO_HOLD_TTL_MS, now, price.nights - 1]);
    }
    return { reference, requestedRoomName: room.name, expiresAt };
  });
}

type CatalogReceipt = {
  status: string; check_in: string; check_out: string; booked_rooms_json: string; financial_snapshot_json: string;
  guest_name: string; guest_phone: string; guest_email: string; company_name: string | null;
  guest_gstin: string | null; special_requests: string | null; booking_type: string;
  payment_method: string; payment_id: string | null; adults: number; children: number; rooms: number; promo_code: string | null;
};

export async function getCatalogReceipt(reference: string, token: string) {
  if (!/^HAGR-[0-9A-Z]+$/.test(reference) || !catalogTokenPattern.test(token)) return null;
  const result = await withNeonTx((client) => client.query(`
    SELECT r.status, r.check_in::text, r.check_out::text, r.booked_rooms_json, r.financial_snapshot_json,
           r.guest_name, r.guest_phone, r.guest_email, r.company_name, r.guest_gstin, r.special_requests, r.booking_type,
           r.payment_method, r.payment_id, c.adults, c.children, c.rooms, c.promo_code
    FROM amb_reservations r JOIN amb_checkout_sessions c ON c.id = r.checkout_id
    WHERE r.booking_reference = $1 AND r.lookup_token_hash = $2
  `, [reference, hashCatalogToken(token)]));
  return (result.rows[0] as CatalogReceipt | undefined) ?? null;
}
