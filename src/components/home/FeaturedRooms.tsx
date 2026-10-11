"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ROOMS } from "@/data/rooms";
import RoomCard from "@/components/rooms/RoomCard";

export default function FeaturedRooms() {
  return (
    <section className="bg-[#F7F5F0] py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1200px] mx-auto space-y-10 sm:space-y-12">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D6]">
          <div className="space-y-2">
            <span className="text-[11px] font-sans uppercase tracking-wider text-[#80642F] font-semibold">
              Accommodations
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#24231F] leading-tight">
              Rooms &amp; Suites
            </h2>
            <p className="text-[#5C5850] text-sm sm:text-base font-normal max-w-xl leading-relaxed">
              Air-conditioned rooms in Paltan Bazaar featuring high-pressure hot water, fast Wi-Fi, workspace desks, and daily housekeeping.
            </p>
          </div>

          <div>
            <Link
              href="/rooms"
              className="inline-flex items-center space-x-1.5 text-xs font-semibold uppercase tracking-wider text-[#24231F] hover:text-[#80642F] transition-colors"
            >
              <span>View all room details</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* 3-Column Responsive Grid covering Deluxe, Executive & Suite */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {ROOMS.map((room) => (
            <div key={room.id} className="h-full">
              <RoomCard room={room} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
