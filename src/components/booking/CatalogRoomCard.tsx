"use client";

import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import { bookingMoney, bookingPanel } from "./booking-styles";
import type { AvailableWebsiteRoom } from "@/lib/website-room-catalog";

export default function CatalogRoomCard({ name, rooms, photo, quantities, roomLimitReached, onQuantity }: {
  name: string; rooms: AvailableWebsiteRoom[]; photo?: string;
  quantities: Record<string, number>; roomLimitReached: boolean;
  onQuantity: (id: string, quantity: number) => void;
}) {
  return (
    <article className={bookingPanel + " grid overflow-hidden sm:grid-cols-[minmax(9rem,30%)_minmax(0,1fr)]"}>
      <div className="relative aspect-[16/8] bg-[#F4EFE6] sm:aspect-auto">
        {photo && <Image src={photo} alt={name} fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover" />}
      </div>
      <div className="min-w-0 px-4 pb-1 pt-4 sm:px-5 sm:pt-5">
        <h2 className="font-serif text-xl font-medium sm:text-2xl">{name}</h2>
        <ul className="mt-3 divide-y divide-[#E7E2D9] border-t border-[#E7E2D9]">
          {rooms.map((room) => {
            const quantity = quantities[room.id] ?? 0;
            return (
              <li key={room.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 sm:gap-4">
                <div>
                  {rooms.length > 1 && <p className="text-sm font-semibold leading-snug">{room.name}</p>}
                  <p className="text-sm text-[#73541E]"><strong>{bookingMoney.format(room.nightlyRatePaise / 100)}</strong> <span className="text-xs">/ room per night</span></p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {room.available ? `${room.available} available · Up to ${room.maxGuests} guests per room` : "Unavailable for these dates"}
                  </p>
                </div>
                {(room.available > 0 || quantity > 0) && (
                  <div className="grid grid-cols-[2.5rem_2rem_2.5rem] items-center overflow-hidden rounded-lg border border-[#DFD5C0] bg-[#FAF8F5]" role="group" aria-label={room.name + " quantity"}>
                    <button type="button" aria-label={"Remove one " + room.name} disabled={quantity === 0}
                      className="grid h-11 place-items-center hover:bg-[#F4EFE6] focus-visible:outline focus-visible:outline-[#80642F] disabled:opacity-35"
                      onClick={() => onQuantity(room.id, quantity - 1)}><Minus aria-hidden="true" size={16} /></button>
                    <span aria-label={room.name + " rooms selected"} className="text-center text-sm font-semibold tabular-nums">{quantity}</span>
                    <button type="button" aria-label={"Add one " + room.name} disabled={quantity >= room.available || roomLimitReached}
                      className="grid h-11 place-items-center hover:bg-[#F4EFE6] focus-visible:outline focus-visible:outline-[#80642F] disabled:opacity-35"
                      onClick={() => onQuantity(room.id, quantity + 1)}><Plus aria-hidden="true" size={16} /></button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
