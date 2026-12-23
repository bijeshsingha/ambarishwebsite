import { BookingProblem, indiaToday, lockInventory, nightsBetween, type Queryable } from "@/lib/standalone-booking-core";

export const RETIRED_WEBSITE_ROOM_TYPE_ID = "rt_deluxe";

export type WebsiteRoom = {
  id: string;
  name: string;
  physicalRooms: number;
  includedGuests: number;
  maxGuests: number;
  nightlyRatePaise: number;
  extraPaxPaise: number;
};

export type RoomSettingsDraft = { room: string; price: string; extraPax: string; maxGuests: string };
export type AllocationDraft = { room: string; day: string; last: string; capacity: string };
export type InventoryAllocation = { date: string; room: string; roomName: string; capacity: number; confirmed: number; pendingOrHeld?: number };
export type AvailableWebsiteRoom = WebsiteRoom & { available: number };

export async function getWebsiteRooms(client: Queryable): Promise<WebsiteRoom[]> {
  const { rows } = await client.query(`
    SELECT room_type_id, name, physical_rooms, included_guests, max_guests, nightly_rate_paise, extra_pax_paise
    FROM amb_web_room_catalog WHERE room_type_id <> $1 ORDER BY sort_order, name
  `, [RETIRED_WEBSITE_ROOM_TYPE_ID]);
  return rows.map((row) => ({
    id: String(row.room_type_id),
    name: String(row.name),
    physicalRooms: Number(row.physical_rooms),
    includedGuests: Number(row.included_guests),
    maxGuests: Number(row.max_guests),
    nightlyRatePaise: Number(row.nightly_rate_paise),
    extraPaxPaise: Number(row.extra_pax_paise),
  }));
}

function parsePaise(value: string) {
  const parts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!parts) return null;
  const paise = Number(parts[1]) * 100 + Number((parts[2] ?? "").padEnd(2, "0"));
  return Number.isInteger(paise) && paise <= 2_147_483_647 ? paise : null;
}

export async function getMapDinnerRate(client: Queryable) {
  const { rows } = await client.query("SELECT map_dinner_rate_paise FROM amb_web_meal_settings WHERE singleton");
  const rate = rows[0]?.map_dinner_rate_paise;
  return rate == null ? null : Number(rate);
}

export async function saveMapDinnerRate(client: Queryable, rateInput: string) {
  const rate = rateInput ? parsePaise(rateInput) : null;
  if (rateInput && rate === null) throw new BookingProblem("Enter a valid dinner rate in rupees, or leave it blank to pause MAP.");

  await lockInventory(client);
  await client.query(`
    INSERT INTO amb_web_meal_settings (singleton, map_dinner_rate_paise) VALUES (true, $1)
    ON CONFLICT (singleton) DO UPDATE SET map_dinner_rate_paise = excluded.map_dinner_rate_paise
  `, [rate]);
}

export async function saveRoomSettings(client: Queryable, draft: RoomSettingsDraft) {
  const price = parsePaise(draft.price);
  const extraPax = parsePaise(draft.extraPax);
  const maxGuests = Number(draft.maxGuests);
  if (price === null || price < 1 || extraPax === null || !/^\d+$/.test(draft.maxGuests) || maxGuests < 1 || maxGuests > 32_767) {
    throw new BookingProblem("Enter a positive nightly rate, a valid extra guest charge, and a whole-number guest limit.");
  }

  const result = await client.query(`
    UPDATE amb_web_room_catalog
    SET nightly_rate_paise = $2, extra_pax_paise = $3, max_guests = $4, updated_at = now()
    WHERE room_type_id = $1 AND room_type_id <> $5 RETURNING room_type_id
  `, [draft.room, price, extraPax, maxGuests, RETIRED_WEBSITE_ROOM_TYPE_ID]);
  if (result.rows.length === 0) throw new BookingProblem("This room type is no longer in the website catalog.");
}

const exactRoomTypeIds: Record<string, string> = {
  rt_deluxe: "rt_deluxe", deluxe: "rt_deluxe",
  rt_deluxe_king: "rt_deluxe_king", deluxe_king: "rt_deluxe_king",
  rt_deluxe_twin: "rt_deluxe_twin", deluxe_twin: "rt_deluxe_twin",
  rt_exec_king: "rt_exec_king", exec_king: "rt_exec_king", executive_king: "rt_exec_king",
  rt_exec_twin: "rt_exec_twin", exec_twin: "rt_exec_twin", executive_twin: "rt_exec_twin",
  rt_suite: "rt_suite", suite: "rt_suite", suite_room: "rt_suite",
};

export function bookedRoomTypeId(room: Record<string, unknown>) {
  const normalize = (input: unknown) => String(input ?? "").trim().toLowerCase().replaceAll("-", "_");
  for (const candidate of [room.roomTypeId, room.roomTypeCode, room.roomSlug]) {
    const key = normalize(candidate);
    if (Object.hasOwn(exactRoomTypeIds, key)) return exactRoomTypeIds[key];
  }

  const bed = normalize(room.bedType);
  const slug = normalize(room.roomSlug);
  if (bed !== "king" && bed !== "twin") return null;
  if (slug === "deluxe_room") return `rt_deluxe_${bed}`;
  if (slug === "executive_room") return `rt_exec_${bed}`;
  return null;
}

type ConfirmedReservation = { check_in: string; check_out: string; booked_rooms_json: string };

export function confirmedRoomsByType(reservations: ConfirmedReservation[], roomTypeId: string, night: string) {
  let confirmed = 0;
  for (const booking of reservations) {
    if (booking.check_in > night || booking.check_out <= night) continue;
    let rooms: unknown;
    try { rooms = JSON.parse(booking.booked_rooms_json || "[]"); } catch { continue; }
    if (!Array.isArray(rooms)) continue;
    for (const room of rooms) {
      if (!room || typeof room !== "object" || bookedRoomTypeId(room) !== roomTypeId) continue;
      const quantity = Number(room.quantity ?? 1);
      if (Number.isSafeInteger(quantity) && quantity > 0) confirmed += quantity;
    }
  }
  return confirmed;
}

async function websiteInventoryUse(client: Queryable, firstNight: string, lastNight: string, excludeReservation?: string) {
  const { rows: reservations } = await client.query(`
    SELECT check_in::text AS check_in, check_out::text AS check_out, booked_rooms_json, status
    FROM amb_reservations WHERE status IN ('CONFIRMED', 'PENDING_CONFIRMATION')
      AND check_out > $1::date AND check_in <= $2::date AND ($3::text IS NULL OR id <> $3)
  `, [firstNight, lastNight, excludeReservation ?? null]);
  const { rows: holds } = await client.query(`
    SELECT room_type_id, stay_date::text, SUM(quantity)::integer AS rooms
    FROM amb_inventory_holds WHERE status = 'ACTIVE' AND expires_at > $3
      AND stay_date BETWEEN $1::date AND $2::date AND ($4::text IS NULL OR checkout_id <> $4)
    GROUP BY room_type_id, stay_date
  `, [firstNight, lastNight, Date.now(), excludeReservation ?? null]);
  const activeHolds = new Map(holds.map((row) => [`${row.room_type_id}/${row.stay_date}`, Number(row.rooms)]));
  const confirmed = reservations.filter((row) => row.status === "CONFIRMED") as ConfirmedReservation[];
  const pending = reservations.filter((row) => row.status === "PENDING_CONFIRMATION") as ConfirmedReservation[];
  return (room: string, date: string) => ({
    confirmed: confirmedRoomsByType(confirmed, room, date),
    pendingOrHeld: confirmedRoomsByType(pending, room, date) + (activeHolds.get(`${room}/${date}`) ?? 0),
  });
}

export async function getCatalogRoomAvailability(client: Queryable, checkIn: string, checkOut: string, excludeReservation?: string): Promise<AvailableWebsiteRoom[]> {
  const length = nightsBetween(checkIn, checkOut);
  if (length < 1 || length > 30) throw new BookingProblem("Choose a stay from 1 to 30 nights.");
  const nights = Array.from({ length }, (_, index) => new Date(Date.parse(checkIn) + index * 86_400_000).toISOString().slice(0, 10));
  const lastNight = nights[nights.length - 1];
  const catalog = await getWebsiteRooms(client);
  const { rows: allocations } = await client.query(`
    SELECT room_type_id, stay_date::text, rooms FROM amb_web_room_allocations WHERE stay_date BETWEEN $1::date AND $2::date
  `, [checkIn, lastNight]);
  const capacity = new Map(allocations.map((row) => [`${row.room_type_id}/${row.stay_date}`, Number(row.rooms)]));
  const usage = await websiteInventoryUse(client, checkIn, lastNight, excludeReservation);
  return catalog.map((room) => ({
    ...room,
    available: Math.min(...nights.map((date) => {
      const { confirmed, pendingOrHeld } = usage(room.id, date);
      return Math.max(0, Math.min(capacity.get(`${room.id}/${date}`) ?? 0, room.physicalRooms) - confirmed - pendingOrHeld);
    })),
  }));
}

export async function getRoomAllocations(client: Queryable, today: string): Promise<InventoryAllocation[]> {
  const { rows } = await client.query(`
    SELECT a.stay_date::text, a.room_type_id, a.rooms, r.name
    FROM amb_web_room_allocations a JOIN amb_web_room_catalog r USING (room_type_id)
    WHERE a.stay_date >= $1::date AND a.room_type_id <> $2
    ORDER BY a.stay_date, r.sort_order LIMIT 180
  `, [today, RETIRED_WEBSITE_ROOM_TYPE_ID]);
  if (!rows.length) return [];
  const usage = await websiteInventoryUse(client, today, String(rows.at(-1)?.stay_date));
  return rows.map((row) => {
    const date = String(row.stay_date);
    const room = String(row.room_type_id);
    return { date, room, roomName: String(row.name), capacity: Number(row.rooms), ...usage(room, date) };
  });
}

export async function saveRoomAllocation(client: Queryable, draft: AllocationDraft) {
  const { room, day } = draft;
  const today = indiaToday();
  const last = draft.last || day;
  const capacity = Number(draft.capacity);
  const span = nightsBetween(day, last);
  if (!/^\d{1,4}$/.test(draft.capacity) || nightsBetween(day, "2999-01-01") < 1 || day < today ||
      (last !== day && span < 1) || span > 30 || nightsBetween(today, last) > 365) {
    throw new BookingProblem("Check the room quantity and choose a valid date range of up to 31 nights.");
  }

  await lockInventory(client);
  const { rows } = await client.query("SELECT name, physical_rooms FROM amb_web_room_catalog WHERE room_type_id = $1 AND room_type_id <> $2 FOR SHARE", [room, RETIRED_WEBSITE_ROOM_TYPE_ID]);
  const entry = rows[0];
  if (!entry) throw new BookingProblem("Choose a room type from the website catalog.");
  if (capacity > Number(entry.physical_rooms)) {
    throw new BookingProblem(`${entry.name} has ${entry.physical_rooms} physical rooms. Enter that number or fewer.`);
  }

  const usage = await websiteInventoryUse(client, day, last);
  for (let offset = 0; offset <= span; offset++) {
    const night = new Date(Date.parse(day) + offset * 86_400_000).toISOString().slice(0, 10);
    const { confirmed, pendingOrHeld } = usage(room, night);
    const reserved = confirmed + pendingOrHeld;
    if (capacity < reserved) throw new BookingProblem(`${reserved} rooms are reserved or held on ${night}. Choose a higher allocation.`);
  }

  await client.query(`
    INSERT INTO amb_web_room_allocations (room_type_id, stay_date, rooms)
    SELECT $1, $2::date + n, $4 FROM generate_series(0, $3::integer) AS nights(n)
    ON CONFLICT (room_type_id, stay_date) DO UPDATE SET rooms = excluded.rooms
  `, [room, day, span, capacity]);
}
