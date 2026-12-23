import CatalogRoomSelection from "@/components/booking/CatalogRoomSelection";
import { Calendar } from "lucide-react";
import { DEFAULT_WEBSITE_MEAL_PLAN, WEBSITE_BREAKFAST_OFFER, type MealPlan } from "@/data/website-meals";
import {
  bookingButton, bookingInput, bookingLabel, bookingPanel,
  GuestBookingError, GuestBookingLayout, guestBookingQuery, guestRoomPhotos,
  type GuestBookingSearchParams,
} from "@/components/booking/GuestBookingLayout";
import { getCatalogStayOffers, readCatalogSelection, readCatalogStay } from "@/lib/catalog-booking";
import { indiaToday, nightsBetween } from "@/lib/standalone-booking-core";
import type { AvailableWebsiteRoom } from "@/lib/website-room-catalog";

export const dynamic = "force-dynamic";

const roomGroups = [
  { name: "Double Deluxe Room", slug: "deluxe-room", ids: ["rt_deluxe_king", "rt_deluxe_twin"] },
  { name: "Executive Room", slug: "executive-room", ids: ["rt_exec_king", "rt_exec_twin"] },
  { name: "Presidential Suite", slug: "suite-room", ids: ["rt_suite"] },
];

export default async function BookingPage({ searchParams }: { searchParams: GuestBookingSearchParams }) {
  const query = await guestBookingQuery(searchParams);
  const today = indiaToday();
  const promo = (query.get("promo") ?? "").trim().slice(0, 32);
  const requestedRoom = query.get("room") ?? "";
  let stay = readCatalogStay(query);
  let offers: AvailableWebsiteRoom[] = [];
  let mapDinnerRatePaise: number | null = null;
  let searchError: unknown;
  try {
    ({ stay, offers, mapDinnerRatePaise } = await getCatalogStayOffers(stay, true));
  } catch (error) {
    searchError = error;
  }
  const groups = roomGroups.map((group) => ({
    ...group,
    rooms: offers.filter((room) => group.ids.includes(room.id)),
    preferred: group.slug === requestedRoom || group.ids.includes(requestedRoom),
  })).filter((group) => group.rooms.length)
    .sort((left, right) =>
      Number(right.rooms.some((room) => room.available > 0)) - Number(left.rooms.some((room) => room.available > 0)) ||
      Number(right.preferred) - Number(left.preferred),
    );
  const nights = stay.checkIn && stay.checkOut ? nightsBetween(stay.checkIn, stay.checkOut) : 0;
  const planParam = query.get("plan");
  const initialPlan: MealPlan = planParam === "EP" || (planParam === "MAP" && mapDinnerRatePaise !== null) ? planParam : DEFAULT_WEBSITE_MEAL_PLAN;
  const initialQuantities: Record<string, number> = {};
  if (query.has("selection")) {
    try {
      const selection = readCatalogSelection(query, stay.quantity);
      if (selection.reduce((sum, room) => sum + room.quantity, 0) <= 10) {
        for (const entry of selection) initialQuantities[entry.roomId] = entry.quantity;
      }
    } catch {
      // A saved selection can be edited with the current room catalog.
    }
  } else if (requestedRoom) {
    const preferred = groups.find((group) => group.preferred);
    const room = preferred?.rooms.find((offer) => offer.id === requestedRoom && offer.available > 0) ??
      preferred?.rooms.find((offer) => offer.available > 0);
    if (room) initialQuantities[room.id] = Math.min(stay.quantity, room.available);
  }

  return (
    <GuestBookingLayout step={1}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#73541E]">Hotel Ambarish Grand Residency by Divine View</p>
          <h1 className="mt-1 font-serif text-2xl font-medium sm:text-3xl">Choose your rooms</h1>
        </div>
        {nights > 0 && (
          <p className="inline-flex items-center gap-2 rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm shadow-sm">
            <Calendar aria-hidden="true" size={16} className="text-[#73541E]" />
            {stay.checkIn} to {stay.checkOut} · {nights} {nights === 1 ? "night" : "nights"}
          </p>
        )}
      </div>
      <p className="mt-4 rounded-lg border border-[#DFD5C0] bg-white px-4 py-3 text-sm font-semibold text-[#73541E]">{WEBSITE_BREAKFAST_OFFER}</p>

      <form id="search-stay" action="/booking" method="get" className={bookingPanel + " mb-6 mt-4 p-4 sm:p-5"}>
        {requestedRoom && <input type="hidden" name="room" value={requestedRoom} />}
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(2,minmax(0,1fr))_minmax(0,.65fr)_minmax(0,.65fr)_minmax(0,1fr)_auto]">
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Check-in</span><input className={bookingInput} type="date" name="checkIn" min={today} defaultValue={stay.checkIn || today} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Check-out</span><input className={bookingInput} type="date" name="checkOut" min={today} defaultValue={stay.checkOut} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Adults</span><input className={bookingInput} type="number" name="adults" min={1} defaultValue={Number.isSafeInteger(stay.adults) ? stay.adults : 2} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Children</span><input className={bookingInput} type="number" name="children" min={0} defaultValue={Number.isSafeInteger(stay.children) ? stay.children : 0} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Promo code</span><input className={bookingInput} name="promo" defaultValue={promo} maxLength={32} /></label>
          <button type="submit" className={bookingButton + " min-w-0"}>Check availability</button>
        </div>
      </form>

      {searchError != null ? <GuestBookingError error={searchError} /> : groups.length === 0 ?
        <p className={bookingPanel + " p-5"}>No room types are available to search.</p> :
        <CatalogRoomSelection groups={groups} photos={guestRoomPhotos} stay={stay} promo={promo}
          initialQuantities={initialQuantities} initialPlan={initialPlan} mapDinnerRatePaise={mapDinnerRatePaise} />}
    </GuestBookingLayout>
  );
}
