import { getCategoryNeonAvailability, getStayDatesArray, roomSlugFromTypeId, withNeonTx } from "@/lib/booking-store";
import { CATALOG_INVENTORY_SOURCE } from "@/lib/catalog-booking";
import { sendGuestConfirmedVoucherEmail, sendInstamojoStaffAlert, type ReservationEmailPayload } from "@/lib/email";
import {
  createInstamojoRequest, disableInstamojoRequest, fetchInstamojoRequest, instamojoAmountPaise,
  INSTAMOJO_LINK_TTL_MS, safeInstamojoLink,
} from "@/lib/instamojo";
import { BookingProblem, indiaToday, lockInventory, nightsBetween, type Queryable } from "@/lib/standalone-booking-core";
import { bookedRoomTypeId, getCatalogRoomAvailability } from "@/lib/website-room-catalog";

type BookedRoom = NonNullable<ReservationEmailPayload["bookedRooms"]>[number] & {
  roomTypeId?: string;
  roomSlug?: string;
  inventorySource?: string;
};

export async function assertWebsiteBookingAvailability(
  client: Queryable, booking: { id: string; check_in: string; check_out: string }, rooms: BookedRoom[],
) {
  if (!rooms.length) throw new BookingProblem("Review the rooms on this reservation before confirming.");
  const usesCatalog = rooms.some((room) => room.inventorySource === CATALOG_INVENTORY_SOURCE);
  const needed = new Map<string, number>();
  for (const room of rooms) {
    const id = usesCatalog ? bookedRoomTypeId(room) : roomSlugFromTypeId(room.roomTypeId || room.roomSlug || "");
    const quantity = Number(room.quantity ?? (usesCatalog ? 0 : 1));
    if (!id || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new BookingProblem("Review the booked room types and quantities before confirming.");
    }
    needed.set(id, (needed.get(id) ?? 0) + quantity);
  }
  if (usesCatalog) {
    const offers = await getCatalogRoomAvailability(client, booking.check_in, booking.check_out, booking.id);
    if ([...needed].some(([id, quantity]) => !offers.some((offer) => offer.id === id && offer.available >= quantity))) {
      throw new BookingProblem("There is no longer enough website room allocation for this booking.");
    }
    return;
  }
  const days = getStayDatesArray(booking.check_in, booking.check_out);
  for (const [id, quantity] of needed) {
    if ((await getCategoryNeonAvailability(client, roomSlugFromTypeId(id), days, Date.now())).availableCount < quantity) {
      throw new BookingProblem("There is no longer enough website room allocation for this booking.");
    }
  }
}

type AdvanceBooking = {
  id: string; checkout_id: string; booking_reference: string; status: string; payment_method: string;
  check_in: string; check_out: string; guest_name: string; guest_email: string; guest_phone: string;
  adults: number; children: number; rooms: number; total_paise: number;
  booked_rooms_json: string;
};

type Advance = AdvanceBooking & {
  advance_id: number; amount_paise: number; advance_status: string;
  expires_at: string; provider_order_id: string; provider_payment_id: string | null;
};

const bookingColumns = "r.id, r.checkout_id, r.booking_reference, r.status, r.payment_method, r.check_in::text, r.check_out::text, " +
  "r.guest_name, r.guest_email, r.guest_phone, r.booked_rooms_json, c.adults, c.children, c.rooms, c.total_paise";

async function findAdvance(client: Queryable, requestId: string, reference?: string) {
  return (await client.query(
    "SELECT " + bookingColumns + ", a.id AS advance_id, a.amount_paise, a.status AS advance_status, " +
    "a.expires_at, a.provider_order_id, a.provider_payment_id " +
    "FROM amb_booking_advances a JOIN amb_reservations r ON r.id=a.reservation_id " +
    "JOIN amb_checkout_sessions c ON c.id=r.checkout_id " +
    "WHERE a.provider_order_id=$1 AND ($2::text IS NULL OR r.booking_reference=$2)",
    [requestId, reference ?? null],
  )).rows[0] as Advance | undefined;
}

function canRequestAdvance(booking: AdvanceBooking) {
  return booking.status === "PENDING_CONFIRMATION" && booking.payment_method === "PAY_AT_HOTEL" && booking.check_in >= indiaToday();
}

function voucherPayload(booking: Advance, state: "CONFIRMED" | "PAYMENT_REVIEW"): ReservationEmailPayload {
  return {
    confirmationNo: booking.booking_reference, status: state,
    checkIn: booking.check_in, checkOut: booking.check_out,
    nights: nightsBetween(booking.check_in, booking.check_out), rooms: booking.rooms,
    adults: booking.adults, children: booking.children, bookedRooms: JSON.parse(booking.booked_rooms_json),
    guestName: booking.guest_name, guestEmail: booking.guest_email, guestPhone: booking.guest_phone,
    totalAmount: booking.total_paise / 100, paymentMethod: "INSTAMOJO",
    advancePaidPaise: state === "CONFIRMED" ? booking.amount_paise : undefined,
    paymentId: booking.provider_payment_id ?? undefined,
  };
}

export async function settleExpiredAdvance(reference: string, origin: string) {
  const orderId = await withNeonTx(async (client) => (await client.query(
    "SELECT a.provider_order_id FROM amb_booking_advances a JOIN amb_reservations r ON r.id=a.reservation_id " +
    "WHERE r.booking_reference=$1 AND a.status='OPEN' AND a.expires_at<=$2 ORDER BY a.id DESC LIMIT 1",
    [reference, Date.now()],
  )).rows[0]?.provider_order_id as string | undefined);
  if (!orderId) return;
  const order = await fetchInstamojoRequest(orderId);
  if (!order) throw new Error("The expired link could not be checked");
  const paid = order.payments?.find((payment) => payment.status === "Credit");
  if (paid) {
    const result = await reconcileBookingAdvance(orderId, paid.payment_id, reference);
    if (result && result !== "PENDING" && process.env.NODE_ENV === "production") {
      await deliverAdvanceOutcome(orderId, origin);
    }
    throw new BookingProblem("Instamojo shows a payment on this request. Refresh Reservations to see its status.");
  }
  await withNeonTx((client) => client.query(
    "UPDATE amb_booking_advances SET status='EXPIRED' WHERE provider_order_id=$1 AND status='OPEN'",
    [orderId],
  ));
}

export async function assertNoActiveAdvance(client: Queryable, reservationId: string) {
  const pending = await client.query(
    "SELECT status FROM amb_booking_advances WHERE reservation_id=$1 AND " +
    "((status='CREATING' AND expires_at>$2) OR status IN ('OPEN','REVIEW')) LIMIT 1",
    [reservationId, Date.now()],
  );
  if (pending.rows[0]?.status === "REVIEW") throw new BookingProblem("The hotel’s payment team needs to review this advance.");
  if (pending.rows.length) throw new BookingProblem("Wait for the advance payment or its link to expire before changing this booking.");
}

export async function openBookingAdvance(reference: string, amount: string, origin: string) {
  await settleExpiredAdvance(reference, origin);
  const attempt = await withNeonTx(async (client) => {
    await lockInventory(client);
    const booking = (await client.query(
      "SELECT " + bookingColumns + " FROM amb_reservations r JOIN amb_checkout_sessions c ON c.id=r.checkout_id WHERE r.booking_reference=$1",
      [reference],
    )).rows[0] as AdvanceBooking | undefined;
    if (!booking || !canRequestAdvance(booking)) throw new BookingProblem("Only a pending Pay at Hotel request can take an advance.");
    if (booking.guest_email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.guest_email)) {
      throw new BookingProblem("This booking needs a valid guest email before you can send a payment link.");
    }
    const now = Date.now();
    const active = (await client.query(
      "SELECT amount_paise, payment_url, expires_at, status FROM amb_booking_advances " +
      "WHERE reservation_id=$1 AND status IN ('CREATING','OPEN') AND expires_at>$2 ORDER BY id DESC LIMIT 1",
      [booking.id, now],
    )).rows[0];
    const amountPaise = instamojoAmountPaise(amount);
    const email = {
      reference, guestName: booking.guest_name, guestEmail: booking.guest_email, checkIn: booking.check_in,
      checkOut: booking.check_out, totalPaise: booking.total_paise,
    };
    if (active) {
      const url = active.status === "OPEN" && safeInstamojoLink(String(active.payment_url));
      if (!url || (amount && amountPaise !== Number(active.amount_paise))) {
        throw new BookingProblem("There is already an advance in progress. Use the current link or wait for it to expire.");
      }
      return { kind: "existing" as const, ...email, amountPaise: Number(active.amount_paise), expiresAt: Number(active.expires_at), url };
    }
    await assertNoActiveAdvance(client, booking.id);
    if (amountPaise < 1000 || amountPaise > booking.total_paise) {
      throw new BookingProblem("Enter an advance of at least ₹10 and no more than the booking total.");
    }
    await assertWebsiteBookingAvailability(client, booking, JSON.parse(booking.booked_rooms_json));
    const expiresAt = now + INSTAMOJO_LINK_TTL_MS;
    const inserted = await client.query(
      "INSERT INTO amb_booking_advances (reservation_id,amount_paise,status,expires_at) VALUES ($1,$2,'CREATING',$3) RETURNING id",
      [booking.id, amountPaise, expiresAt],
    );
    return { kind: "new" as const, ...email, amountPaise, expiresAt, id: inserted.rows[0].id as number };
  });
  if (attempt.kind === "existing") return attempt;

  let orderId: string | undefined;
  try {
    const order = await createInstamojoRequest({
      ...attempt, totalPaise: attempt.amountPaise,
      redirectUrl: origin + "/booking/instamojo/return/" + reference + "-advance",
      webhookUrl: origin + "/booking/instamojo/webhook",
    });
    orderId = order?.id;
    const url = order && safeInstamojoLink(order.longurl);
    const expiresAt = Date.parse(order?.expires_at ?? "");
    if (!orderId || !url || instamojoAmountPaise(order?.amount) !== attempt.amountPaise ||
        !Number.isFinite(expiresAt) || expiresAt <= Date.now() || expiresAt > attempt.expiresAt + 60_000) {
      throw new Error("Instamojo returned an unusable advance request");
    }
    const updated = await withNeonTx(async (client) => {
      await lockInventory(client);
      return client.query(
        "UPDATE amb_booking_advances a SET status='OPEN',provider_order_id=$2,payment_url=$3,expires_at=$4 " +
        "FROM amb_reservations r WHERE a.id=$1 AND a.reservation_id=r.id AND a.status='CREATING' AND a.expires_at>$5 " +
        "AND r.status='PENDING_CONFIRMATION' AND r.payment_method='PAY_AT_HOTEL' RETURNING a.id",
        [attempt.id, orderId, url, expiresAt, Date.now()],
      );
    });
    if (!updated.rows.length) throw new Error("The booking changed before the advance link was ready");
    return { ...attempt, url, expiresAt };
  } catch (error) {
    const failed = await withNeonTx((client) => client.query(
      "UPDATE amb_booking_advances SET status='FAILED' WHERE id=$1 AND status='CREATING' RETURNING id",
      [attempt.id],
    ));
    if (orderId && failed.rows.length) {
      await disableInstamojoRequest(orderId).catch(() => console.warn("[Instamojo] Could not disable an undisclosed advance link"));
    }
    throw error;
  }
}

type AdvanceOutcome = "PENDING" | "CAPTURED" | "REVIEW";

export async function reconcileBookingAdvance(requestId: string, paymentId: string, reference?: string): Promise<AdvanceOutcome | null> {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(requestId) || !/^[A-Za-z0-9-]{8,80}$/.test(paymentId)) return null;
  const known = await withNeonTx((client) => findAdvance(client, requestId, reference));
  if (!known) return null;
  if (known.advance_status === "CAPTURED" || known.advance_status === "REVIEW") {
    return known.provider_payment_id === paymentId ? known.advance_status : null;
  }
  const order = await fetchInstamojoRequest(requestId);
  const payment = order?.payments?.find((item) => item.payment_id === paymentId && item.status === "Credit");
  if (!order || !payment) return "PENDING";

  const linksToDisable: string[] = [];
  const outcome = await withNeonTx<AdvanceOutcome | null>(async (client) => {
    await lockInventory(client);
    const advance = await findAdvance(client, requestId, reference);
    if (!advance) return null;
    if (advance.advance_status === "CAPTURED" || advance.advance_status === "REVIEW") {
      return advance.provider_payment_id === paymentId ? advance.advance_status : null;
    }
    const competing = await client.query(
      "SELECT 1 FROM amb_booking_advances WHERE reservation_id=$1 AND id<>$2 AND " +
      "((status IN ('CREATING','OPEN') AND expires_at>$3) OR status IN ('CAPTURED','REVIEW')) LIMIT 1",
      [advance.id, advance.advance_id, Date.now()],
    );
    const expected = advance.amount_paise;
    let confirm = canRequestAdvance(advance) && !competing.rows.length && expected <= advance.total_paise &&
      instamojoAmountPaise(order.amount) === expected && instamojoAmountPaise(payment.amount) === expected &&
      (!payment.currency || payment.currency.toUpperCase() === "INR");
    if (confirm) {
      try { await assertWebsiteBookingAvailability(client, advance, JSON.parse(advance.booked_rooms_json)); }
      catch (error) {
        if (!(error instanceof BookingProblem)) throw error;
        confirm = false;
      }
    }
    const outcome = confirm ? "CAPTURED" : "REVIEW";
    const now = Date.now();
    await client.query("UPDATE amb_booking_advances SET status=$1,provider_payment_id=$2 WHERE id=$3",
      [outcome, paymentId, advance.advance_id]);
    if (confirm) {
      await client.query(
        "UPDATE amb_reservations SET status='CONFIRMED',payment_method='INSTAMOJO',payment_id=$2,updated_at=$3, " +
        "financial_snapshot_json=jsonb_set(financial_snapshot_json::jsonb,'{advancePaidPaise}',to_jsonb($4::integer))::text WHERE id=$1",
        [advance.id, paymentId, now, expected],
      );
      await client.query("UPDATE amb_checkout_sessions SET status='CONFIRMED',updated_at=$2 WHERE id=$1", [advance.checkout_id, now]);
    } else if (advance.status === "PENDING_CONFIRMATION") {
      await client.query("UPDATE amb_reservations SET status='PAYMENT_REVIEW',updated_at=$2 WHERE id=$1", [advance.id, now]);
      const revoked = await client.query(
        "UPDATE amb_booking_advances SET status='INVALIDATED' WHERE reservation_id=$1 AND status='OPEN' " +
        "AND expires_at>$2 RETURNING provider_order_id",
        [advance.id, now],
      );
      linksToDisable.push(...revoked.rows.map((row) => String(row.provider_order_id)));
    }
    return outcome;
  });
  const attempts = await Promise.allSettled(linksToDisable.map(disableInstamojoRequest));
  if (attempts.some((attempt) => attempt.status === "rejected")) {
    console.warn("[Instamojo] Could not disable an advance link under review");
  }
  return outcome;
}

export async function deliverAdvanceOutcome(requestId: string, origin: string) {
  const now = Date.now();
  const claimUntil = now + 2 * 60_000;
  const claimed = await withNeonTx(async (client) => {
    const result = await client.query(
      "UPDATE amb_booking_advances SET email_claim_until=$2 WHERE provider_order_id=$1 AND status IN ('CAPTURED','REVIEW') " +
      "AND email_sent_at IS NULL AND COALESCE(email_claim_until,0)<=$3 RETURNING id",
      [requestId, claimUntil, now],
    );
    return result.rows.length ? findAdvance(client, requestId) : null;
  });
  if (!claimed) return;
  let delivered = false;
  try {
    if (claimed.advance_status === "CAPTURED") {
      delivered = (await sendGuestConfirmedVoucherEmail(voucherPayload(claimed, "CONFIRMED"))).delivered;
    } else {
      await sendInstamojoStaffAlert(voucherPayload(claimed, "PAYMENT_REVIEW"), origin);
      delivered = true;
    }
  } finally {
    await withNeonTx((client) => client.query(
      "UPDATE amb_booking_advances SET email_sent_at=$3,email_claim_until=NULL WHERE id=$1 AND email_claim_until=$2",
      [claimed.advance_id, claimUntil, delivered ? Date.now() : null],
    ));
  }
  if (!delivered) throw new Error("Booking advance email could not be delivered");
}

export async function retryAdvanceEmail(reference: string, origin: string) {
  const order = await withNeonTx(async (client) => (await client.query(
    "SELECT a.provider_order_id FROM amb_booking_advances a JOIN amb_reservations r ON r.id=a.reservation_id " +
    "WHERE r.booking_reference=$1 AND a.status IN ('CAPTURED','REVIEW') AND a.email_sent_at IS NULL ORDER BY a.id DESC LIMIT 1",
    [reference],
  )).rows[0]?.provider_order_id as string | undefined);
  if (order) await deliverAdvanceOutcome(order, origin);
}
