"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Tag, Users, Calendar, BedDouble, ChevronDown, Baby, Clock } from "lucide-react";
import { getTodayDate, getTomorrowDate } from "@/lib/formatters";
import { saveStaySession, getStaySession } from "@/lib/session";

interface BookingBarProps {
  initialRoomId?: string;
  initialPromo?: string;
  className?: string;
}

export default function BookingBar({
  initialRoomId,
  initialPromo = "",
  className = "",
}: BookingBarProps) {
  const router = useRouter();

  // Load saved stay from session cookie on mount if available
  const [checkIn, setCheckIn] = useState(getTodayDate());
  const [checkOut, setCheckOut] = useState(getTomorrowDate());
  const [roomsCount, setRoomsCount] = useState("1");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [promoCode, setPromoCode] = useState(initialPromo);

  useEffect(() => {
    const saved = getStaySession();
    if (saved) {
      if (saved.checkIn) setCheckIn(saved.checkIn);
      if (saved.checkOut) setCheckOut(saved.checkOut);
      if (saved.rooms) setRoomsCount(String(saved.rooms));
      if (saved.adults) setAdults(String(saved.adults));
      if (saved.children !== undefined) setChildren(String(saved.children));
      if (saved.promoCode && !initialPromo) setPromoCode(saved.promoCode);
    }
  }, [initialPromo]);

  const handleAdultsChange = (newAdults: string) => {
    setAdults(newAdults);
    const a = parseInt(newAdults, 10) || 2;
    const currentRooms = parseInt(roomsCount, 10) || 1;
    // Standard room capacity is max 3 pax per room, Suite is 4 pax. 2 rooms fit 5-6 guests.
    const minRoomsNeeded = Math.ceil(a / 3);
    if (currentRooms < minRoomsNeeded) {
      setRoomsCount(String(Math.min(4, minRoomsNeeded)));
    }
  };

  const handleRoomsChange = (newRooms: string) => {
    setRoomsCount(newRooms);
    const r = Math.max(1, parseInt(newRooms, 10) || 1);
    const currentAdults = parseInt(adults, 10) || 2;
    const maxAdultsForRooms = r * 3;
    if (currentAdults > maxAdultsForRooms) {
      setAdults(String(r * 3));
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPromo = promoCode.trim().toUpperCase();

    // Persist stay search parameters into session cookies
    saveStaySession({
      checkIn,
      checkOut,
      rooms: parseInt(roomsCount, 10) || 1,
      adults: parseInt(adults, 10) || 2,
      children: parseInt(children, 10) || 0,
      promoCode: cleanPromo || undefined,
    });

    const query = new URLSearchParams({
      checkIn,
      checkOut,
      rooms: roomsCount,
      adults,
      children,
      type: "individual",
      ...(initialRoomId && initialRoomId !== "all" ? { room: initialRoomId } : {}),
      ...(cleanPromo ? { promo: cleanPromo } : {}),
    });

    router.push(`/booking?${query.toString()}`);
  };

  return (
    <div className={`w-full max-w-6xl mx-auto ${className}`}>
      <div className="bg-[#FFFFFF] border border-[#E5E0D6] rounded-xl p-3 sm:p-4 lg:p-3 shadow-md text-[#24231F]">
        <form onSubmit={handleSearch}>
          {/* Desktop View (>= lg): Single Fluid Strip */}
          <div className="hidden lg:flex items-center divide-x divide-[#E5E0D6]">
            {/* 1. Check-In */}
            <div className="flex-1 min-w-[125px] px-3.5 py-1.5 flex flex-col justify-center">
              <label className="flex items-center text-[10px] font-sans font-semibold tracking-wider uppercase text-[#80642F] mb-0.5">
                <Calendar className="w-3 h-3 mr-1 text-[#80642F] shrink-0" />
                Check-In
              </label>
              <input
                type="date"
                min={getTodayDate()}
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  if (new Date(e.target.value) >= new Date(checkOut)) {
                    const nextDay = new Date(e.target.value);
                    nextDay.setDate(nextDay.getDate() + 1);
                    setCheckOut(nextDay.toISOString().split("T")[0]);
                  }
                }}
                required
                className="w-full bg-transparent text-xs xl:text-sm text-[#24231F] font-semibold focus:outline-none cursor-pointer"
              />
            </div>

            {/* 2. Check-Out */}
            <div className="flex-1 min-w-[125px] px-3.5 py-1.5 flex flex-col justify-center">
              <label className="flex items-center text-[10px] font-sans font-semibold tracking-wider uppercase text-[#80642F] mb-0.5">
                <Calendar className="w-3 h-3 mr-1 text-[#80642F] shrink-0" />
                Check-Out
              </label>
              <input
                type="date"
                min={checkIn || getTodayDate()}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="w-full bg-transparent text-xs xl:text-sm text-[#24231F] font-semibold focus:outline-none cursor-pointer"
              />
            </div>

            {/* 3. Rooms */}
            <div className="flex-1 min-w-[95px] px-3 py-1.5 flex flex-col justify-center">
              <label className="flex items-center text-[10px] font-sans font-semibold tracking-wider uppercase text-[#80642F] mb-0.5">
                <BedDouble className="w-3 h-3 mr-1 text-[#80642F] shrink-0" />
                Rooms
              </label>
              <div className="relative flex items-center">
                <select
                  value={roomsCount}
                  onChange={(e) => handleRoomsChange(e.target.value)}
                  className="w-full bg-transparent text-xs xl:text-sm text-[#24231F] font-semibold focus:outline-none cursor-pointer pr-4 appearance-none"
                >
                  <option value="1">1 Room</option>
                  <option value="2">2 Rooms</option>
                  <option value="3">3 Rooms</option>
                  <option value="4">4 Rooms</option>
                </select>
                <ChevronDown className="w-3 h-3 text-[#5C5850] pointer-events-none absolute right-0" />
              </div>
            </div>

            {/* 4. Adults */}
            <div className="flex-1 min-w-[95px] px-3 py-1.5 flex flex-col justify-center">
              <label className="flex items-center text-[10px] font-sans font-semibold tracking-wider uppercase text-[#80642F] mb-0.5">
                <Users className="w-3 h-3 mr-1 text-[#80642F] shrink-0" />
                Adults
              </label>
              <div className="relative flex items-center">
                <select
                  value={adults}
                  onChange={(e) => handleAdultsChange(e.target.value)}
                  className="w-full bg-transparent text-xs xl:text-sm text-[#24231F] font-semibold focus:outline-none cursor-pointer pr-4 appearance-none"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                    <option key={count} value={String(count)}>
                      {count} {count === 1 ? "Adult" : "Adults"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-[#5C5850] pointer-events-none absolute right-0" />
              </div>
            </div>

            {/* 5. Children */}
            <div className="flex-1 min-w-[95px] px-3 py-1.5 flex flex-col justify-center">
              <label className="flex items-center text-[10px] font-sans font-semibold tracking-wider uppercase text-[#80642F] mb-0.5">
                <Baby className="w-3 h-3 mr-1 text-[#80642F] shrink-0" />
                Kids (0-12)
              </label>
              <div className="relative flex items-center">
                <select
                  value={children}
                  onChange={(e) => setChildren(e.target.value)}
                  className="w-full bg-transparent text-xs xl:text-sm text-[#24231F] font-semibold focus:outline-none cursor-pointer pr-4 appearance-none"
                >
                  {[0, 1, 2, 3, 4].map((count) => (
                    <option key={count} value={String(count)}>
                      {count} {count === 1 ? "Child" : "Children"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-[#5C5850] pointer-events-none absolute right-0" />
              </div>
            </div>

            {/* 6. Promo Code */}
            <div className="flex-1 min-w-[120px] px-3.5 py-1.5 flex flex-col justify-center">
              <label className="flex items-center text-[10px] font-sans font-semibold tracking-wider uppercase text-[#80642F] mb-0.5">
                <Tag className="w-3 h-3 mr-1 text-[#80642F] shrink-0" />
                Promo Code
              </label>
              <input
                type="text"
                placeholder="Optional"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="w-full bg-transparent text-xs xl:text-sm text-[#24231F] font-bold uppercase placeholder:font-normal placeholder:text-[#5C5850]/60 focus:outline-none"
              />
            </div>

            {/* 7. CTA Search Button */}
            <div className="pl-3 py-1 flex items-center shrink-0">
              <button
                type="submit"
                className="btn-heritage-primary py-3 px-5 xl:px-6 rounded-lg text-xs font-semibold tracking-wider flex items-center space-x-2 min-h-[44px]"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">Check Rates</span>
              </button>
            </div>
          </div>

          {/* Mobile & Tablet View (< lg): Responsive Form Grid */}
          <div className="flex lg:hidden flex-col space-y-3">
            {/* Row 1: Check-In & Check-Out */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[#F7F5F0] p-2.5 rounded-lg border border-[#E5E0D6] flex flex-col min-h-[48px]">
                <label className="text-[10px] uppercase font-semibold text-[#80642F] mb-0.5 flex items-center">
                  <Calendar className="w-3 h-3 mr-1 text-[#80642F]" />
                  Check-In
                </label>
                <input
                  type="date"
                  min={getTodayDate()}
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (new Date(e.target.value) >= new Date(checkOut)) {
                      const nextDay = new Date(e.target.value);
                      nextDay.setDate(nextDay.getDate() + 1);
                      setCheckOut(nextDay.toISOString().split("T")[0]);
                    }
                  }}
                  className="bg-transparent text-xs text-[#24231F] font-semibold focus:outline-none min-h-[28px]"
                />
              </div>

              <div className="bg-[#F7F5F0] p-2.5 rounded-lg border border-[#E5E0D6] flex flex-col min-h-[48px]">
                <label className="text-[10px] uppercase font-semibold text-[#80642F] mb-0.5 flex items-center">
                  <Calendar className="w-3 h-3 mr-1 text-[#80642F]" />
                  Check-Out
                </label>
                <input
                  type="date"
                  min={checkIn || getTodayDate()}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="bg-transparent text-xs text-[#24231F] font-semibold focus:outline-none min-h-[28px]"
                />
              </div>
            </div>

            {/* Row 2: Occupancy & Promo (Accessible 2-column grid on mobile) */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[#F7F5F0] p-2.5 rounded-lg border border-[#E5E0D6] flex flex-col min-h-[48px]">
                <label className="text-[10px] uppercase font-semibold text-[#80642F] mb-0.5">Rooms</label>
                <select
                  value={roomsCount}
                  onChange={(e) => handleRoomsChange(e.target.value)}
                  className="bg-transparent text-xs text-[#24231F] font-semibold focus:outline-none cursor-pointer min-h-[28px]"
                >
                  <option value="1">1 Room</option>
                  <option value="2">2 Rooms</option>
                  <option value="3">3 Rooms</option>
                  <option value="4">4 Rooms</option>
                </select>
              </div>

              <div className="bg-[#F7F5F0] p-2.5 rounded-lg border border-[#E5E0D6] flex flex-col min-h-[48px]">
                <label className="text-[10px] uppercase font-semibold text-[#80642F] mb-0.5">Adults</label>
                <select
                  value={adults}
                  onChange={(e) => handleAdultsChange(e.target.value)}
                  className="bg-transparent text-xs text-[#24231F] font-semibold focus:outline-none cursor-pointer min-h-[28px]"
                >
                  {[1, 2, 3, 4, 6, 8].map((c) => (
                    <option key={c} value={String(c)}>
                      {c} {c === 1 ? "Adult" : "Adults"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#F7F5F0] p-2.5 rounded-lg border border-[#E5E0D6] flex flex-col min-h-[48px]">
                <label className="text-[10px] uppercase font-semibold text-[#80642F] mb-0.5">Kids (0-12)</label>
                <select
                  value={children}
                  onChange={(e) => setChildren(e.target.value)}
                  className="bg-transparent text-xs text-[#24231F] font-semibold focus:outline-none cursor-pointer min-h-[28px]"
                >
                  {[0, 1, 2, 3, 4].map((count) => (
                    <option key={count} value={String(count)}>
                      {count} {count === 1 ? "Child" : "Children"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#F7F5F0] p-2.5 rounded-lg border border-[#E5E0D6] flex flex-col min-h-[48px]">
                <label className="text-[10px] uppercase font-semibold text-[#80642F] mb-0.5">Promo Code</label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="w-full bg-transparent text-xs text-[#24231F] font-bold uppercase placeholder:font-normal placeholder:text-[#5C5850]/60 focus:outline-none min-h-[28px]"
                />
              </div>
            </div>

            {/* Row 3: Action Button */}
            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-lg btn-heritage-primary text-xs font-semibold tracking-wider flex items-center justify-center space-x-2 min-h-[44px]"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>Check Rates &amp; Availability</span>
            </button>
          </div>
        </form>
      </div>

      {/* Direct Booking Note */}
      <div className="mt-3 flex items-center justify-center">
        <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFFFF]/90 border border-[#E5E0D6] shadow-xs text-xs text-[#24231F] flex-wrap font-medium text-center">
          <Clock className="w-3.5 h-3.5 text-[#80642F] shrink-0" />
          <span>Early check-in from 5:00 AM available on direct booking (subject to availability). Standard check-in: 12:00 PM.</span>
        </div>
      </div>
    </div>
  );
}
