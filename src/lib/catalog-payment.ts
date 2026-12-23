import { withNeonTx } from "@/lib/booking-store";
import { catalogTokenPattern, hashCatalogToken, type CatalogBookedRoom } from "@/lib/catalog-booking";
import { createInstamojoRequest, disableInstamojoRequest, fetchInstamojoRequest, instamojoAmountPaise, safeInstamojoLink } from "@/lib/instamojo";
import { lockInventory, nightsBetween } from "@/lib/standalone-booking-core";
import { getCatalogRoomAvailability } from "@/lib/website-room-catalog";
import type { ReservationEmailPayload } from "@/lib/email";

type SetupInput = {
  token: string; reference: string; totalPaise: number; guestName: string; guestEmail: string;
  expiresAt: number; origin: string;
};

export function catalogPaymentOrigin(request: Request) {
  try {
    const configured = new URL(process.env.AMBARISH_BOOKING_ORIGIN ?? "");
    const actual = new URL(request.url);
    if (actual.origin === configured.origin) return configured.origin;
    if (process.env.NODE_ENV === "development" && configured.hostname === "127.0.0.1" &&
        actual.hostname === "localhost" && actual.protocol === configured.protocol && actual.port === configured.port) return configured.origin;
  } catch {}
  return null;
}

export async function openCatalogPayment(input: SetupInput) {
  let requestId: string | undefined;
  try {
    const order = await createInstamojoRequest({
      ...input,
      redirectUrl: `${input.origin}/booking/instamojo/return/${input.reference}`,
      webhookUrl: `${input.origin}/booking/instamojo/webhook`,
    });
    requestId = order?.id;
    const url = order && safeInstamojoLink(order.longurl);
    const expiry = Date.parse(order?.expires_at || "");
    if (!requestId || !url || instamojoAmountPaise(order?.amount) !== input.totalPaise ||
        !Number.isFinite(expiry) || expiry <= Date.now() || expiry > input.expiresAt + 60_000) {
      throw new Error("Instamojo returned an unusable payment request");
    }
    await withNeonTx(async (client) => {
      const updated = await client.query(`
        UPDATE amb_payments SET provider_order_id=$2, status='PAYMENT_PENDING', updated_at=$3
        WHERE checkout_id=$1 AND provider='INSTAMOJO' AND status='CREATING' RETURNING checkout_id
      `, [input.token, requestId, Date.now()]);
      if (!updated.rows.length) throw new Error("Payment session was no longer available");
    });
    return url;
  } catch (error) {
    if (requestId) await disableInstamojoRequest(requestId).catch(() => console.warn("[Instamojo] Could not disable an undisclosed payment link"));
    await withNeonTx(async (client) => {
      const now = Date.now();
      await lockInventory(client);
      await client.query("UPDATE amb_payments SET status='FAILED', updated_at=$2 WHERE checkout_id=$1 AND status='CREATING'", [input.token, now]);
      await client.query("UPDATE amb_checkout_sessions SET status='PAYMENT_FAILED', updated_at=$2 WHERE id=$1 AND status='AWAITING_PAYMENT'", [input.token, now]);
      await client.query("UPDATE amb_reservations SET status='PAYMENT_FAILED', updated_at=$2 WHERE checkout_id=$1 AND status='AWAITING_PAYMENT'", [input.token, now]);
      await client.query("UPDATE amb_inventory_holds SET status='RELEASED' WHERE checkout_id=$1", [input.token]);
    });
    throw error;
  }
}

export async function getCatalogPayment(reference: string, token: string) {
  if (!/^HAGR-[0-9A-Z]+$/.test(reference) || !catalogTokenPattern.test(token)) return null;
  const { rows } = await withNeonTx((client) => client.query(`
    SELECT r.status, p.provider_order_id, c.expires_at
    FROM amb_reservations r JOIN amb_payments p ON p.checkout_id=r.checkout_id
    JOIN amb_checkout_sessions c ON c.id=r.checkout_id
    WHERE r.booking_reference=$1 AND r.lookup_token_hash=$2 AND p.provider='INSTAMOJO'
  `, [reference, hashCatalogToken(token)]));
  const row = rows[0];
  return row ? {
    status: String(row.status), requestId: typeof row.provider_order_id === "string" ? row.provider_order_id : null,
    expiresAt: Number(row.expires_at),
  } : null;
}

export async function resumeCatalogPayment(reference: string, token: string) {
  const payment = await getCatalogPayment(reference, token);
  if (payment?.status !== "AWAITING_PAYMENT" || !payment.requestId || payment.expiresAt <= Date.now()) return null;
  const order = await fetchInstamojoRequest(payment.requestId);
  if (!order || order.payments?.some(({ status }) => status === "Credit")) return null;
  return safeInstamojoLink(order.longurl);
}

export async function reconcileCatalogPayment(requestId: string, reportedPaymentId: string) {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(reportedPaymentId)) return null;
  const linked = await withNeonTx((client) => client.query(`
    SELECT amount_paise, status FROM amb_payments WHERE provider='INSTAMOJO' AND provider_order_id=$1
  `, [requestId]));
  const known = linked.rows[0];
  if (!known || known.status !== "PAYMENT_PENDING") return null;
  const order = await fetchInstamojoRequest(requestId);
  const paid = order?.payments?.find((item) => item.payment_id === reportedPaymentId && item.status === "Credit");
  if (!order || !paid) return null;

  return withNeonTx(async (client): Promise<{ state: "CONFIRMED" | "PAYMENT_REVIEW"; email: ReservationEmailPayload } | null> => {
    await lockInventory(client);
    const now = Date.now();
    const { rows } = await client.query(`
      SELECT p.checkout_id, p.amount_paise, p.status AS payment_status,
             r.booking_reference, r.status AS reservation_status, r.check_in::text, r.check_out::text,
             r.guest_name, r.guest_phone, r.guest_email, r.booked_rooms_json, r.financial_snapshot_json,
             c.adults, c.children, c.rooms
      FROM amb_payments p JOIN amb_reservations r ON r.checkout_id=p.checkout_id
      JOIN amb_checkout_sessions c ON c.id=p.checkout_id
      WHERE p.provider='INSTAMOJO' AND p.provider_order_id=$1
    `, [requestId]);
    const row = rows[0];
    if (row?.payment_status !== "PAYMENT_PENDING" || row.reservation_status !== "AWAITING_PAYMENT") return null;

    const bookedRooms: CatalogBookedRoom[] = JSON.parse(String(row.booked_rooms_json));
    const financial = JSON.parse(String(row.financial_snapshot_json));
    const checkIn = String(row.check_in);
    const checkOut = String(row.check_out);
    const nights = nightsBetween(checkIn, checkOut);
    const holds = await client.query(`
      SELECT room_type_id, COUNT(DISTINCT stay_date)::integer AS nights, MIN(quantity) AS quantity FROM amb_inventory_holds
      WHERE checkout_id=$1 AND status='ACTIVE' AND expires_at>$2
        AND stay_date >= $3::date AND stay_date < $4::date
      GROUP BY room_type_id
    `, [row.checkout_id, now, checkIn, checkOut]);
    const canConfirm = nights > 0 && bookedRooms.length > 0 &&
      bookedRooms.reduce((sum, room) => sum + room.quantity, 0) === Number(row.rooms);
    let available = canConfirm && bookedRooms.every((room) =>
      holds.rows.some((hold) => hold.room_type_id === room.roomTypeId && Number(hold.nights) === nights && Number(hold.quantity) >= room.quantity)
    );
    if (!available && canConfirm) {
      const offers = await getCatalogRoomAvailability(client, checkIn, checkOut, String(row.checkout_id));
      available = bookedRooms.every((room) =>
        offers.some((offer) => offer.id === room.roomTypeId && offer.available >= room.quantity)
      );
    }
    const expected = Number(row.amount_paise);
    const exactPayment = instamojoAmountPaise(order.amount) === expected && instamojoAmountPaise(paid.amount) === expected &&
      (!paid.currency || paid.currency.toUpperCase() === "INR");
    const state = available && exactPayment ? "CONFIRMED" : "PAYMENT_REVIEW";
    await client.query(`UPDATE amb_payments SET status=$1, provider_payment_id=$2, updated_at=$3 WHERE checkout_id=$4`,
      [state === "CONFIRMED" ? "CAPTURED" : "REVIEW", paid.payment_id, now, row.checkout_id]);
    await client.query(`UPDATE amb_reservations SET status=$1, payment_id=$2, updated_at=$3 WHERE checkout_id=$4`,
      [state, paid.payment_id, now, row.checkout_id]);
    await client.query("UPDATE amb_checkout_sessions SET status=$1, updated_at=$2 WHERE id=$3", [state, now, row.checkout_id]);
    await client.query("UPDATE amb_inventory_holds SET status=$1 WHERE checkout_id=$2 AND status='ACTIVE'",
      [state === "CONFIRMED" ? "CONSUMED" : "RELEASED", row.checkout_id]);
    return { state, email: {
      confirmationNo: String(row.booking_reference), status: state, checkIn, checkOut, nights,
      rooms: Number(row.rooms), adults: Number(row.adults), children: Number(row.children), bookedRooms,
      guestName: String(row.guest_name), guestEmail: String(row.guest_email), guestPhone: String(row.guest_phone),
      baseAmount: financial.baseAmount, taxAmount: financial.taxAmount, discountAmount: financial.discountAmount,
      totalAmount: financial.totalAmount, paymentMethod: "INSTAMOJO", paymentId: paid.payment_id,
    } };
  });
}
