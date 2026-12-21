"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Users, Maximize2, BedDouble } from "lucide-react";
import CardTilt3D from "@/components/3d/CardTilt3D";
import { RoomCategory } from "@/data/rooms";
import { formatCurrencyINR } from "@/lib/formatters";

interface RoomCardProps {
  room: RoomCategory;
}

export default function RoomCard({ room }: RoomCardProps) {
  const [currentImgIndex, setCurrentImgIndex] = useState(0);

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImgIndex((prev) => (prev + 1) % room.images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImgIndex((prev) => (prev - 1 + room.images.length) % room.images.length);
  };

  return (
    <CardTilt3D
      className="h-full"
      maxTilt={2.5}
      surfaceClassName="room-card group flex flex-col justify-between space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-4 sm:p-5"
    >
      {/* Consistent 16:10 Photo Ratio */}
      <div className="relative w-full aspect-[16/10] overflow-hidden rounded-lg bg-[#F7F5F0]">
        <Link href={`/rooms/${room.slug}`} className="block w-full h-full relative" aria-label={`View details for ${room.name}`}>
          <Image
            src={room.images[currentImgIndex] || room.coverImage}
            alt={`${room.name} at Hotel Ambarish Grand Residency Paltan Bazaar`}
            fill
            className="room-card-photo object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        </Link>

        {/* Category Code Label */}
        <div className="absolute top-3 left-3 pointer-events-none">
          <span className="text-[10px] font-sans tracking-wider uppercase text-[#24231F] bg-[#FFFFFF]/95 backdrop-blur-sm px-2.5 py-1 rounded border border-[#E5E0D6] font-semibold">
            {room.categoryCode}
          </span>
        </div>

        {/* Carousel Arrows */}
        {room.images.length > 1 && (
          <div className="room-card-photo-controls absolute bottom-3 right-3 flex space-x-1.5">
            <button
              onClick={prevImage}
              aria-label="Previous photo"
              className="rounded bg-white/90 p-2 text-[#24231F] shadow-sm transition-colors hover:bg-white"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={nextImage}
              aria-label="Next photo"
              className="rounded bg-white/90 p-2 text-[#24231F] shadow-sm transition-colors hover:bg-white"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Indicator dots */}
        {room.images.length > 1 && (
          <div className="absolute bottom-3 left-3 flex space-x-1 pointer-events-none">
            {room.images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full motion-safe:transition-[width,background-color] motion-safe:duration-300 ${
                  i === currentImgIndex ? "bg-[#80642F] w-4" : "bg-white/70 w-1.5"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Room Information & Essential Specs */}
      <div className="space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#24231F] group-hover:text-[#80642F] transition-colors">
                <Link href={`/rooms/${room.slug}`}>{room.name}</Link>
              </h3>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] font-sans uppercase tracking-wider text-[#5C5850] block">
                From
              </span>
              <span className="font-serif text-lg sm:text-xl font-semibold text-[#80642F]">
                {formatCurrencyINR(room.basePrice)}
              </span>
              <span className="text-[10px] text-[#5C5850] block font-sans">+ 5% GST</span>
            </div>
          </div>

          {/* Essential Room Specs */}
          <div className="grid grid-cols-3 gap-2 py-2 border-t border-b border-[#E5E0D6] text-xs text-[#5C5850]">
            <div className="flex items-center space-x-1.5">
              <Users className="w-3.5 h-3.5 text-[#80642F] shrink-0" />
              <span>Max {room.capacity.maxGuests}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-[#80642F] shrink-0" />
              <span>{room.sizeSqFt} sq.ft</span>
            </div>
            <div className="flex items-center space-x-1.5 truncate">
              <BedDouble className="w-3.5 h-3.5 text-[#80642F] shrink-0" />
              <span className="truncate">{room.bedType.split(" or ")[0]}</span>
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[#5C5850] font-normal leading-relaxed line-clamp-2">
            {room.shortDescription}
          </p>
        </div>

        {/* Clear Action Buttons */}
        <div className="pt-3 border-t border-[#E5E0D6] flex items-center justify-between gap-2">
          <Link
            href={`/rooms/${room.slug}`}
            className="text-xs uppercase tracking-wider text-[#24231F] hover:text-[#80642F] font-semibold transition-colors flex items-center group/link min-h-[40px]"
          >
            <span>View room</span>
            <ArrowUpRight className="ml-1 h-3.5 w-3.5 motion-safe:transition-transform motion-safe:group-hover/link:-translate-y-0.5 motion-safe:group-hover/link:translate-x-0.5" />
          </Link>

          <Link
            href={`/booking?room=${room.slug}`}
            className="btn-heritage-primary px-4 py-2 text-xs font-semibold tracking-wider rounded-lg whitespace-nowrap min-h-[40px]"
          >
            Check availability
          </Link>
        </div>
      </div>
    </CardTilt3D>
  );
}
