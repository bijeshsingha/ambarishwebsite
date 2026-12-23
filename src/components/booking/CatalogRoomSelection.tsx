"use client";

import { useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { WEBSITE_MEAL_PLAN_CODES, WEBSITE_MEAL_PLANS, type MealPlan } from "@/data/website-meals";
import type { CatalogStay } from "@/lib/catalog-booking";
import type { AvailableWebsiteRoom } from "@/lib/website-room-catalog";
import CatalogRoomCard from "./CatalogRoomCard";
import { bookingButton, bookingLabel, bookingMoney, bookingPanel } from "./booking-styles";

export default function CatalogRoomSelection({ groups, photos, stay, promo, initialQuantities, initialPlan, mapDinnerRatePaise }: {
  groups: { slug: string; name: string; rooms: AvailableWebsiteRoom[] }[];
  photos: Record<string, string>; stay: CatalogStay; promo: string; initialQuantities: Record<string, number>;
  initialPlan: MealPlan; mapDinnerRatePaise: number | null;
}) {
  const [quantities, setQuantities] = useState(initialQuantities);
  const [plan, setPlan] = useState(initialPlan);
  const selected = groups.flatMap((group) => group.rooms)
    .filter((room) => (quantities[room.id] ?? 0) > 0)
    .map((room) => ({ ...room, quantity: quantities[room.id] }));
  const quantity = selected.reduce((sum, room) => sum + room.quantity, 0);
  const capacity = selected.reduce((sum, room) => sum + room.maxGuests * room.quantity, 0);
  const guests = stay.adults + stay.children;
  const fits = quantity > 0 && quantity <= 10 && guests <= capacity &&
    selected.every((room) => room.quantity <= room.available);
  const selection = selected.map((room) => `${room.id}:${room.quantity}`).join(",");
  const fields = { checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults, children: stay.children, rooms: quantity, promo, selection };

  return (
    <>
      <input type="hidden" name="selection" value={selection} form="search-stay" />
      <input type="hidden" name="plan" value={plan} form="search-stay" />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#57534E]">Choose quantities across room types for one booking.</p>
        <a href="#selected-rooms" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#73541E] lg:hidden">
          Review selection ({quantity}) <ArrowDown size={15} aria-hidden="true" />
        </a>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)] lg:gap-7">
        <div className="min-w-0 space-y-4">
          {groups.map((group) => {
            const photoRoom = group.rooms.find((room) => quantities[room.id] > 0) ??
              group.rooms.find((room) => room.available > 0) ?? group.rooms[0];
            return <CatalogRoomCard key={group.slug} name={group.name} rooms={group.rooms}
              photo={photos[photoRoom.id]} quantities={quantities} roomLimitReached={quantity >= 10}
              onQuantity={(id, count) => setQuantities((current) => ({ ...current, [id]: count }))} />;
          })}
        </div>
        <section id="selected-rooms" className={bookingPanel + " min-w-0 scroll-mt-24 p-5 sm:p-6 lg:sticky lg:top-24"} aria-labelledby="selected-rooms-heading">
          <h2 id="selected-rooms-heading" className="font-serif text-xl font-medium">Your room selection</h2>
          <p className="mt-1 text-sm text-[#57534E]" role="status">
            {quantity === 0 ? "No rooms selected yet." : `${quantity} ${quantity === 1 ? "room" : "rooms"} · ${guests} ${guests === 1 ? "guest" : "guests"}`}
          </p>
          {selected.length > 0 && (
            <ul className="my-4 divide-y divide-[#E7E2D9] border-y border-[#E7E2D9] text-sm">
              {selected.map((room) => (
                <li key={room.id} className="flex items-baseline justify-between gap-3 py-2.5">
                  <span>{room.quantity} × {room.name}</span>
                  <span className="shrink-0 font-semibold">{bookingMoney.format(room.nightlyRatePaise * room.quantity / 100)}/night</span>
                </li>
              ))}
            </ul>
          )}
          <form method="get" action="/checkout" className="mt-4 space-y-4">
            {Object.entries(fields).map(([name, value]) => <input key={name} name={name} type="hidden" value={value} />)}
            <fieldset className="space-y-2">
              <legend className={bookingLabel}>Meal plan for all rooms</legend>
              {WEBSITE_MEAL_PLAN_CODES.map((code) => (
                <label key={code} className={"flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm has-[:disabled]:opacity-60 " +
                  (plan === code ? "border-[#8F6B2A] bg-[#FAF5EB]" : "border-[#E7E2D9]")}>
                  <input name="plan" type="radio" value={code} checked={plan === code}
                    disabled={code === "MAP" && mapDinnerRatePaise === null} onChange={() => setPlan(code)} className="mt-1 shrink-0 accent-[#80642F]" />
                  <span><strong>{code}</strong> · {WEBSITE_MEAL_PLANS[code]}
                    {code === "MAP" && <span className="block text-xs text-[#57534E]">{mapDinnerRatePaise === null ? "Currently unavailable" :
                      `Dinner +${bookingMoney.format(mapDinnerRatePaise / 100)} per guest per night`}</span>}
                  </span>
                </label>
              ))}
            </fieldset>
            {quantity > 0 && !fits && <p className="text-sm text-[#73541E]" role="status">
              {capacity < guests ? `These rooms fit up to ${capacity} guests. Add rooms or update the guest count.` :
                "One or more room quantities exceed availability. Adjust your selection."}
            </p>}
            {quantity >= 10 && <p className="text-xs text-[#57534E]">Maximum 10 rooms per online booking.</p>}
            <button className={bookingButton + " w-full disabled:cursor-not-allowed disabled:opacity-50"} type="submit" disabled={!fits}>
              Continue to guest details <ArrowRight aria-hidden="true" size={16} />
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
