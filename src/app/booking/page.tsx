import Image from "next/image";
import { ArrowUpRight, BedDouble, Calendar, Users } from "lucide-react";
import {
  bookingButton, bookingInput, bookingLabel, bookingMoney, bookingPanel,
  GuestBookingError, GuestBookingLayout, guestBookingQuery, guestRoomPhotos,
  type GuestBookingSearchParams,
} from "@/components/booking/GuestBookingLayout";
import { catalogStayLink, getCatalogStayOffers, readCatalogStay } from "@/lib/catalog-booking";
import { indiaToday, nightsBetween } from "@/lib/standalone-booking-core";
import type { AvailableWebsiteRoom } from "@/lib/website-room-catalog";

export const dynamic = "force-dynamic";

const roomGroups = new Map([
  ["deluxe-room", ["rt_deluxe", "rt_deluxe_king", "rt_deluxe_twin"]],
  ["executive-room", ["rt_exec_king", "rt_exec_twin"]],
  ["suite-room", ["rt_suite"]],
]);

export default async function BookingPage({ searchParams }: { searchParams: GuestBookingSearchParams }) {
  const query = await guestBookingQuery(searchParams);
  const today = indiaToday();
  const promo = (query.get("promo") ?? "").trim().slice(0, 32);
  const requestedRoom = query.get("room") ?? "";
  const requestedRoomIds = roomGroups.get(requestedRoom) ?? [requestedRoom];
  let stay = readCatalogStay(query);
  let offers: AvailableWebsiteRoom[] = [];
  let searchError: unknown;
  try {
    ({ stay, offers } = await getCatalogStayOffers(stay, true));
  } catch (error) {
    searchError = error;
  }
  const fitsStay = (room: AvailableWebsiteRoom) =>
    room.available >= stay.quantity && room.maxGuests * stay.quantity >= stay.adults + stay.children;
  const rooms = [...offers].sort((a, b) =>
    Number(fitsStay(b)) - Number(fitsStay(a)) || Number(requestedRoomIds.includes(b.id)) - Number(requestedRoomIds.includes(a.id)),
  );
  const nights = stay.checkIn && stay.checkOut ? nightsBetween(stay.checkIn, stay.checkOut) : 0;

  return (
    <GuestBookingLayout step={1}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#73541E]">Hotel Ambarish Grand Residency by Divine View</p>
          <h1 className="mt-1 font-serif text-2xl font-medium sm:text-3xl">Available Rooms &amp; Direct Tariffs</h1>
        </div>
        {nights > 0 && (
          <p className="inline-flex items-center gap-2 rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm shadow-sm">
            <Calendar aria-hidden="true" size={16} className="text-[#73541E]" />
            {stay.checkIn} to {stay.checkOut} · {nights} {nights === 1 ? "night" : "nights"}
          </p>
        )}
      </div>

      <form action="/booking" method="get" className={bookingPanel + " mb-6 mt-4 p-4 sm:p-5"}>
        {requestedRoom && <input type="hidden" name="room" value={requestedRoom} />}
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Check-in</span><input className={bookingInput} type="date" name="checkIn" min={today} defaultValue={stay.checkIn || today} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Check-out</span><input className={bookingInput} type="date" name="checkOut" min={today} defaultValue={stay.checkOut} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Adults</span><input className={bookingInput} type="number" name="adults" min={1} defaultValue={Number.isSafeInteger(stay.adults) ? stay.adults : 2} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Children</span><input className={bookingInput} type="number" name="children" min={0} defaultValue={Number.isSafeInteger(stay.children) ? stay.children : 0} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Rooms</span><input className={bookingInput} type="number" name="rooms" min={1} max={10} defaultValue={Number.isSafeInteger(stay.quantity) ? stay.quantity : 1} required /></label>
          <label className="min-w-0 space-y-1"><span className={bookingLabel}>Promo code</span><input className={bookingInput} name="promo" defaultValue={promo} maxLength={32} /></label>
        </div>
        <button type="submit" className={bookingButton + " mt-3"}>Check availability</button>
      </form>

      {searchError != null ? <GuestBookingError error={searchError} /> : (
        <div className="space-y-5">
          {rooms.length === 0 && <p className={bookingPanel + " p-5"}>No room types are available to search.</p>}
          {rooms.map((room) => {
            const photo = guestRoomPhotos[room.id];
            const enoughRooms = room.available >= stay.quantity;
            const fits = room.maxGuests * stay.quantity >= stay.adults + stay.children;
            return (
              <article key={room.id} className={bookingPanel + " overflow-hidden"}>
                <div className={"grid " + (photo ? "lg:grid-cols-12" : "")}>
                  {photo && (
                    <div className="relative min-h-48 bg-[#F4EFE6] sm:min-h-60 lg:col-span-5">
                      <Image src={photo} alt={room.name} fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
                    </div>
                  )}
                  <div className="space-y-4 p-5 sm:p-6 lg:col-span-7">
                    <div>
                      <h2 className="font-serif text-2xl font-medium">{room.name}</h2>
                      <p className="mt-1 text-sm text-[#57534E]">
                        <strong className="text-lg font-semibold text-[#73541E]">{bookingMoney.format(room.nightlyRatePaise / 100)}</strong> per room per night
                      </p>
                    </div>
                    <ul className="flex flex-wrap gap-x-4 gap-y-2 border-y border-[#E7E2D9] py-2.5 text-sm text-[#57534E]">
                      <li className="flex items-center gap-1.5"><Users aria-hidden="true" size={16} /> Up to {room.maxGuests} guests per room</li>
                      <li className="flex items-center gap-1.5"><BedDouble aria-hidden="true" size={16} /> {room.available} available for this stay</li>
                    </ul>
                    {enoughRooms && fits ? (
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <p className="text-sm text-[#57534E]">Room only or with breakfast</p>
                        <a className={bookingButton} href={catalogStayLink("/checkout", stay, { room: room.id, promo })}>Choose {room.name} <ArrowUpRight aria-hidden="true" size={16} /></a>
                      </div>
                    ) : (
                      <p className="text-sm font-semibold text-[#57534E]">
                        {room.available === 0 ? "Unavailable for these dates" : !enoughRooms ? "Fewer rooms available than requested" : "Add rooms or reduce the guest count"}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </GuestBookingLayout>
  );
}
