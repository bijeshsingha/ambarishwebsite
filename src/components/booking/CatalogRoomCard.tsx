"use client";

import { ArrowUpRight, Bed, Minus, Plus, Users } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { WEBSITE_MEAL_PLANS, WEBSITE_MEAL_PLAN_CODES, type MealPlan } from "@/data/website-meals";
import type { CatalogStay } from "@/lib/catalog-booking";
import type { AvailableWebsiteRoom } from "@/lib/website-room-catalog";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });

export default function CatalogRoomCard({ name, rooms, photos, stay, promo, preferred, initialPlan, mapDinnerRatePaise }: {
  name: string; rooms: AvailableWebsiteRoom[]; photos: Record<string, string>;
  stay: CatalogStay; promo: string; preferred: string;
  initialPlan: MealPlan; mapDinnerRatePaise: number | null;
}) {
  const [roomId, setRoomId] = useState(() => (
    rooms.find((room) => room.id === preferred && room.available > 0) ?? rooms.find((room) => room.available > 0) ?? rooms[0]
  ).id);
  const [plan, setPlan] = useState(initialPlan);
  const [quantity, setQuantity] = useState(stay.quantity);
  const room = rooms.find((candidate) => candidate.id === roomId) ?? rooms[0];
  const maximum = Math.min(10, room.available);
  const soldOut = maximum === 0;
  const fits = quantity <= maximum && stay.adults + stay.children <= room.maxGuests * quantity;
  const photo = photos[room.id];
  const stayFields = { checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults, children: stay.children, room: room.id, promo };

  return <article className="overflow-hidden rounded-2xl border-2 border-[#E7E2D9] bg-white shadow-sm">
    <div className={"grid grid-cols-1 " + (photo ? "lg:grid-cols-12" : "")}>
      {photo && <div className="relative aspect-[16/10] min-h-[220px] bg-[#F4EFE6] lg:col-span-5 lg:aspect-auto">
        <Image src={photo} alt={room.name} fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
      </div>}
      <div className={"min-w-0 space-y-4 p-5 sm:p-6 " + (photo ? "lg:col-span-7" : "")}>
        <div>
          <h2 className="font-serif text-2xl font-medium">{name}</h2>
          <p className="mt-1 text-sm text-[#57534E]"><strong className="text-[#73541E]">{currency.format(room.nightlyRatePaise / 100)}</strong> per room per night</p>
        </div>
        <div className="flex flex-wrap gap-3 border-y border-[#E7E2D9] py-2 text-sm text-[#44403C]">
          <span className="flex items-center gap-1.5"><Users aria-hidden="true" size={15} /> Up to {room.maxGuests} guests per room</span>
          <span>{room.available} available for this stay</span>
        </div>
        <form className="space-y-4" method="get" action="/checkout">
          {Object.entries(stayFields).map(([field, value]) => <input key={field} name={field} value={value} type="hidden" />)}
          {rooms.length > 1 && <fieldset className="space-y-2">
            <legend className="text-[10px] font-semibold uppercase tracking-wider text-[#73541E]">Select bed type</legend>
            <div className="grid grid-cols-2 gap-2">
              {rooms.map((variant) => <label key={variant.id} className={
                "flex min-w-0 items-center gap-2 rounded-lg border-2 p-2.5 text-sm " +
                (variant.id === room.id ? "border-[#8F6B2A] bg-[#FAF5EB]" : "border-[#E7E2D9] bg-[#FAF8F5]") +
                (variant.available === 0 ? " text-[#78716C]" : " cursor-pointer")
              }>
                <input type="radio" name="bed-choice" className="shrink-0 accent-[#80642F]" value={variant.id} checked={variant.id === room.id}
                  disabled={variant.available === 0} onChange={() => { setRoomId(variant.id); setQuantity((current) => Math.min(current, variant.available)); }} />
                <Bed aria-hidden="true" className="hidden shrink-0 sm:block" size={16} />
                <span>{variant.name}<span className="block text-xs text-[#57534E]">{variant.available} available</span></span>
              </label>)}
            </div>
          </fieldset>}
          {!soldOut && <fieldset className="space-y-2">
            <legend className="text-[10px] font-semibold uppercase tracking-wider text-[#73541E]">Select meal plan</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {WEBSITE_MEAL_PLAN_CODES.map((option) => <label key={option} className={
                "flex items-start gap-2 rounded-lg border-2 p-2.5 text-sm has-[:disabled]:opacity-60 " +
                (plan === option ? "border-[#8F6B2A] bg-[#FAF5EB]" : "border-[#E7E2D9] bg-[#FAF8F5]")
              }>
                <input type="radio" name="plan" value={option} className="mt-1 shrink-0 accent-[#80642F]}" checked={plan === option}
                  disabled={option === "MAP" && mapDinnerRatePaise === null} onChange={() => setPlan(option)} />
                <span>
                  <strong className="block">{option}</strong>
                  <span className="block text-xs">{WEBSITE_MEAL_PLANS[option]}</span>
                  {option === "MAP" && <span className="mt-1 block text-xs text-[#57534E]">{mapDinnerRatePaise === null
                    ? "Currently unavailable" : `Dinner +${currency.format(mapDinnerRatePaise / 100)} per guest per night`}</span>}
                </span>
              </label>)}
            </div>
          </fieldset>}
          {!soldOut && <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <label htmlFor={"quantity-" + room.id} className="text-[10px] font-semibold uppercase tracking-wider text-[#73541E]">Rooms</label>
              <div className="flex items-center overflow-hidden rounded-lg border border-[#E7E2D9]">
                <button type="button" aria-label={"Remove one " + room.name} className="px-3 py-2.5 disabled:opacity-40" disabled={quantity <= 1} onClick={() => setQuantity((count) => count - 1)}><Minus size={15} aria-hidden="true" /></button>
                <input type="number" id={"quantity-" + room.id} name="rooms" readOnly value={quantity} className="w-10 bg-[#FAF8F5] py-1.5 text-center" />
                <button type="button" aria-label={"Add one " + room.name} className="px-3 py-2.5 disabled:opacity-40" disabled={quantity >= maximum} onClick={() => setQuantity((count) => count + 1)}><Plus size={15} aria-hidden="true" /></button>
              </div>
            </div>
            <button className="btn-heritage-primary inline-flex min-h-11 items-center gap-2 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50" type="submit" disabled={!fits}>Continue to guest details <ArrowUpRight aria-hidden="true" size={16} /></button>
          </div>}
          {soldOut ? <p className="text-sm font-semibold text-[#57534E]">Unavailable for these dates</p> : !fits &&
            <p className="text-sm text-[#73541E]">{quantity > maximum ? "Fewer rooms are available than requested." : "Add rooms or reduce the guest count."}</p>}
        </form>
      </div>
    </div>
  </article>;
}
