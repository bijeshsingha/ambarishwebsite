import crypto from "crypto";
import { transaction } from "@/lib/standalone-booking";
import { lockInventory, type Queryable } from "@/lib/standalone-booking-core";
import { verifyCheckoutToken } from "@/lib/session-token";

let schemaPromise: Promise<void> | null = null;

export function isPostgresConfigured(): boolean {
  return Boolean((process.env.AMBARISH_BOOKING_DATABASE_URL || "").trim());
}

export function roomSlugFromTypeId(input: string): "deluxe-room" | "executive-room" | "suite-room" {
  const norm = String(input || "").toLowerCase().replace(/_/g, "-");
  if (norm.includes("suite")) return "suite-room";
  if (norm.includes("exec")) return "executive-room";
  return "deluxe-room";
}

export function canonicalRoomTypeId(input: string): string {
  const norm = String(input || "").toLowerCase().replace(/-/g, "_");
  if (norm.includes("suite")) return "rt_suite";
  if (norm.includes("exec") && norm.includes("twin")) return "rt_exec_twin";
  if (norm.includes("exec")) return "rt_exec_king";
  if (norm.includes("deluxe") && norm.includes("twin")) return "rt_deluxe_twin";
  return "rt_deluxe_king";
}

export function getStayDatesArray(checkIn: string, checkOut: string): string[] {
  const dates: string[] = [];
  const curr = new Date(checkIn);
  const end = new Date(checkOut);
  while (curr < end) {
    dates.push(curr.toISOString().slice(0, 10));
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
}

async function initSchema(c: Queryable): Promise<void> {
  await lockInventory(c);
  await c.query(`
    CREATE TABLE IF NOT EXISTS amb_web_inventory (
      room_type text NOT NULL CHECK (room_type IN ('deluxe-room','executive-room','suite-room')),
      stay_date date NOT NULL,
      web_capacity integer NOT NULL CHECK (web_capacity BETWEEN 0 AND 50),
      PRIMARY KEY (room_type, stay_date)
    );

    CREATE TABLE IF NOT EXISTS amb_web_requests (
      request_id uuid PRIMARY KEY,
      reference text NOT NULL UNIQUE,
      guest_name text NOT NULL,
      phone text NOT NULL,
      room_type text NOT NULL,
      check_in date NOT NULL,
      check_out date NOT NULL CHECK (check_out > check_in),
      room_count int NOT NULL CHECK (room_count BETWEEN 1 AND 10),
      nightly_rate int NOT NULL CHECK (nightly_rate >= 0),
      status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','declined','cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS amb_web_requests_stay ON amb_web_requests (room_type,status,check_in,check_out);
    CREATE INDEX IF NOT EXISTS amb_web_requests_phone ON amb_web_requests (phone,created_at);

    CREATE TABLE IF NOT EXISTS amb_web_meal_settings (
      singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
      map_dinner_rate_paise integer CHECK (map_dinner_rate_paise >= 0)
    );

    CREATE TABLE IF NOT EXISTS amb_checkout_sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL,
      check_in DATE NOT NULL,
      check_out DATE NOT NULL,
      adults INTEGER NOT NULL,
      children INTEGER NOT NULL DEFAULT 0,
      rooms INTEGER NOT NULL,
      booking_type TEXT NOT NULL DEFAULT 'INDIVIDUAL',
      status TEXT NOT NULL,
      subtotal_paise INTEGER NOT NULL,
      discount_paise INTEGER NOT NULL DEFAULT 0,
      tax_paise INTEGER NOT NULL,
      total_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      promo_code TEXT,
      expires_at BIGINT NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS amb_checkout_items (
      id SERIAL PRIMARY KEY,
      checkout_id TEXT NOT NULL REFERENCES amb_checkout_sessions(id) ON DELETE CASCADE,
      room_type_id TEXT NOT NULL,
      rate_plan_code TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price_paise INTEGER NOT NULL,
      tax_rate_bps INTEGER NOT NULL DEFAULT 500
    );

    CREATE TABLE IF NOT EXISTS amb_inventory_holds (
      id SERIAL PRIMARY KEY,
      checkout_id TEXT NOT NULL REFERENCES amb_checkout_sessions(id) ON DELETE CASCADE,
      room_type_id TEXT NOT NULL,
      room_slug TEXT NOT NULL,
      stay_date DATE NOT NULL,
      quantity INTEGER NOT NULL,
      status TEXT NOT NULL,
      expires_at BIGINT NOT NULL,
      created_at BIGINT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_amb_holds_date_slug ON amb_inventory_holds (stay_date, room_slug, status);
    CREATE INDEX IF NOT EXISTS idx_amb_holds_checkout ON amb_inventory_holds (checkout_id);

    CREATE TABLE IF NOT EXISTS amb_payments (
      id SERIAL PRIMARY KEY,
      checkout_id TEXT NOT NULL UNIQUE REFERENCES amb_checkout_sessions(id) ON DELETE CASCADE,
      provider TEXT NOT NULL DEFAULT 'INSTAMOJO',
      provider_order_id TEXT UNIQUE,
      provider_payment_id TEXT UNIQUE,
      amount_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS amb_reservations (
      id TEXT PRIMARY KEY,
      booking_reference TEXT UNIQUE NOT NULL,
      checkout_id TEXT UNIQUE NOT NULL,
      lookup_token_hash TEXT NOT NULL,
      status TEXT NOT NULL,
      check_in DATE NOT NULL,
      check_out DATE NOT NULL,
      guest_name TEXT NOT NULL,
      guest_email TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      guest_city TEXT,
      guest_state TEXT,
      guest_gstin TEXT,
      company_name TEXT,
      special_requests TEXT,
      booking_type TEXT NOT NULL DEFAULT 'INDIVIDUAL',
      payment_method TEXT NOT NULL,
      payment_id TEXT,
      financial_snapshot_json TEXT NOT NULL,
      booked_rooms_json TEXT NOT NULL,
      pms_confirmation_no TEXT,
      pms_status TEXT NOT NULL DEFAULT 'PENDING',
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_amb_res_ref ON amb_reservations (booking_reference);
    CREATE INDEX IF NOT EXISTS idx_amb_res_dates ON amb_reservations (status, check_in, check_out);

    CREATE TABLE IF NOT EXISTS amb_booking_advances (
      id SERIAL PRIMARY KEY,
      reservation_id TEXT NOT NULL REFERENCES amb_reservations(id),
      amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
      status TEXT NOT NULL,
      expires_at BIGINT NOT NULL,
      provider_order_id TEXT UNIQUE,
      provider_payment_id TEXT UNIQUE,
      payment_url TEXT,
      email_sent_at BIGINT,
      email_claim_until BIGINT
    );

    CREATE INDEX IF NOT EXISTS idx_amb_booking_advances_reservation ON amb_booking_advances (reservation_id, id DESC);

    CREATE TABLE IF NOT EXISTS amb_webhook_events (
      id SERIAL PRIMARY KEY,
      provider_event_id TEXT UNIQUE NOT NULL,
      event_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      processed_at BIGINT,
      created_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS amb_sequence_counters (
      name TEXT PRIMARY KEY,
      current_value INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS amb_outbox (
      id SERIAL PRIMARY KEY,
      reservation_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      next_attempt_at BIGINT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      last_error TEXT,
      created_at BIGINT NOT NULL,
      processed_at BIGINT
    );
  `);

  const initialSeq = Math.max(10, Number(process.env.INITIAL_RESERVATION_NUMBER || 10));
  await c.query(
    `INSERT INTO amb_sequence_counters (name, current_value) VALUES ('reservation_sequence', $1)
     ON CONFLICT (name) DO NOTHING`,
    [initialSeq]
  );
}

export async function ensureNeonSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = transaction(async (c) => {
      await initSchema(c);
    }).catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
}

export async function withNeonTx<T>(work: (c: Queryable) => Promise<T>): Promise<T> {
  await ensureNeonSchema();
  return transaction(work);
}

export async function getCategoryNeonAvailability(
  c: Queryable,
  roomSlug: "deluxe-room" | "executive-room" | "suite-room",
  stayDates: string[],
  now: number
): Promise<{ availableCount: number; maxOccupiedOrBlocked: number; configuredNights: number }> {
  if (stayDates.length === 0) {
    return { availableCount: 0, maxOccupiedOrBlocked: 0, configuredNights: 0 };
  }

  let minAvailable = Number.POSITIVE_INFINITY;
  let maxOccupied = 0;
  let configuredNights = 0;

  for (const stayDate of stayDates) {
    const invRow = (
      await c.query(
        "SELECT web_capacity FROM amb_web_inventory WHERE room_type = $1 AND stay_date = $2::date",
        [roomSlug, stayDate]
      )
    ).rows[0] as { web_capacity: number } | undefined;

    const webCapacity = invRow ? Number(invRow.web_capacity) : 0;
    if (invRow) configuredNights++;

    const heldRow = (
      await c.query(
        `SELECT COALESCE(SUM(quantity), 0)::int AS held
         FROM amb_inventory_holds
         WHERE room_slug = $1 AND stay_date = $2::date AND status = 'ACTIVE' AND expires_at > $3`,
        [roomSlug, stayDate, now]
      )
    ).rows[0] as { held: number } | undefined;

    const standaloneRow = (
      await c.query(
        `SELECT COALESCE(SUM(room_count), 0)::int AS n
         FROM amb_web_requests
         WHERE room_type = $1 AND status = 'confirmed' AND check_in <= $2::date AND check_out > $2::date`,
        [roomSlug, stayDate]
      )
    ).rows[0] as { n: number } | undefined;

    const webResRows = (
      await c.query(
        `SELECT booked_rooms_json
         FROM amb_reservations
         WHERE status = 'CONFIRMED' AND check_in <= $1::date AND check_out > $1::date`,
        [stayDate]
      )
    ).rows as Array<{ booked_rooms_json: string }>;

    let confirmedWebCount = 0;
    for (const row of webResRows) {
      try {
        const items = JSON.parse(row.booked_rooms_json || "[]");
        for (const itm of items) {
          if (roomSlugFromTypeId(itm.roomTypeId || itm.roomSlug) === roomSlug) {
            confirmedWebCount += Number(itm.quantity || 1);
          }
        }
      } catch {}
    }

    const occupied =
      Number(heldRow?.held || 0) + Number(standaloneRow?.n || 0) + confirmedWebCount;
    if (occupied > maxOccupied) maxOccupied = occupied;

    const avail = Math.max(0, webCapacity - occupied);
    if (avail < minAvailable) minAvailable = avail;
  }

  return {
    availableCount: Number.isFinite(minAvailable) ? minAvailable : 0,
    maxOccupiedOrBlocked: maxOccupied,
    configuredNights,
  };
}

export async function ensureNeonCheckoutSession(
  c: Queryable,
  checkoutId: string,
  accessToken: string
): Promise<any | null> {
  const tokenHash = crypto.createHash("sha256").update(accessToken).digest("hex");

  const existing = (
    await c.query(
      `SELECT id, token_hash, check_in::text AS check_in, check_out::text AS check_out,
              adults, children, rooms, booking_type, status,
              subtotal_paise, discount_paise, tax_paise, total_paise, currency,
              promo_code, expires_at, created_at, updated_at
       FROM amb_checkout_sessions
       WHERE id = $1 AND token_hash = $2`,
      [checkoutId, tokenHash]
    )
  ).rows[0];

  if (existing) {
    return {
      ...existing,
      expires_at: Number(existing.expires_at),
      created_at: Number(existing.created_at),
      updated_at: Number(existing.updated_at),
    };
  }

  const restored = verifyCheckoutToken(accessToken);
  if (!restored || restored.checkoutId !== checkoutId) {
    return null;
  }

  const now = Date.now();
  await c.query(
    `INSERT INTO amb_checkout_sessions (
      id, token_hash, check_in, check_out, adults, children, rooms, booking_type,
      status, subtotal_paise, discount_paise, tax_paise, total_paise, currency,
      promo_code, expires_at, created_at, updated_at
    ) VALUES ($1,$2,$3::date,$4::date,$5,$6,$7,$8,$9,$10,$11,$12,$13,'INR',$14,$15,$16,$17)
    ON CONFLICT (id) DO UPDATE SET updated_at = EXCLUDED.updated_at`,
    [
      restored.checkoutId,
      tokenHash,
      restored.checkIn,
      restored.checkOut,
      restored.occupancy?.adults || 2,
      restored.occupancy?.children || 0,
      restored.occupancy?.rooms || 1,
      restored.bookingType || "INDIVIDUAL",
      "HELD",
      restored.pricing.subtotalPaise,
      restored.pricing.discountPaise || 0,
      restored.pricing.taxPaise,
      restored.pricing.totalPaise,
      restored.promoCode || null,
      restored.expiresAt,
      restored.createdAt,
      now,
    ]
  );

  for (const itm of restored.items || []) {
    await c.query(
      `INSERT INTO amb_checkout_items (
        checkout_id, room_type_id, rate_plan_code, quantity, unit_price_paise, tax_rate_bps
      ) VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        restored.checkoutId,
        itm.roomTypeId,
        itm.ratePlanCode || "EP",
        itm.quantity,
        itm.unitPricePaise,
        itm.taxRateBps || 500,
      ]
    );
  }

  const created = (
    await c.query(
      `SELECT id, token_hash, check_in::text AS check_in, check_out::text AS check_out,
              adults, children, rooms, booking_type, status,
              subtotal_paise, discount_paise, tax_paise, total_paise, currency,
              promo_code, expires_at, created_at, updated_at
       FROM amb_checkout_sessions
       WHERE id = $1 AND token_hash = $2`,
      [checkoutId, tokenHash]
    )
  ).rows[0];

  if (!created) return null;
  return {
    ...created,
    expires_at: Number(created.expires_at),
    created_at: Number(created.created_at),
    updated_at: Number(created.updated_at),
  };
}

export async function nextNeonReservationReference(c: Queryable): Promise<string> {
  await lockInventory(c);
  const seqRow = (
    await c.query("SELECT current_value FROM amb_sequence_counters WHERE name = 'reservation_sequence'")
  ).rows[0] as { current_value: number } | undefined;

  let current = seqRow ? Number(seqRow.current_value) : 10;

  const maxRow = (
    await c.query(
      "SELECT booking_reference FROM amb_reservations WHERE booking_reference LIKE 'HAGR-%' ORDER BY booking_reference DESC LIMIT 1"
    )
  ).rows[0] as { booking_reference: string } | undefined;

  if (maxRow?.booking_reference) {
    const parsed = parseInt(maxRow.booking_reference.replace("HAGR-", ""), 10);
    if (!Number.isNaN(parsed) && parsed >= current) {
      current = parsed + 1;
    }
  }

  const nextValue = current + 1;
  await c.query(
    `INSERT INTO amb_sequence_counters (name, current_value) VALUES ('reservation_sequence', $1)
     ON CONFLICT (name) DO UPDATE SET current_value = EXCLUDED.current_value`,
    [nextValue]
  );

  return `HAGR-${String(current).padStart(4, "0")}`;
}
