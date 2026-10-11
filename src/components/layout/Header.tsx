"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Phone,
  Menu,
  X,
  ArrowUpRight,
  Calendar,
  ShieldCheck,
  Tag,
  Clock,
} from "lucide-react";
import { HOTEL_INFO } from "@/data/hotel-info";
import { getTodayDate, getTomorrowDate, formatCurrencyINR } from "@/lib/formatters";
import { ROOMS } from "@/data/rooms";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const isBookingOrCheckout =
    pathname?.startsWith("/booking") ||
    pathname?.startsWith("/checkout");

  const [isScrolled, setIsScrolled] = useState(false);
  const [showScrollDock, setShowScrollDock] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showQuickBookModal, setShowQuickBookModal] = useState(false);

  // Quick Book State
  const [checkIn, setCheckIn] = useState(getTodayDate());
  const [checkOut, setCheckOut] = useState(getTomorrowDate());
  const [adults, setAdults] = useState("2");
  const [roomsCount, setRoomsCount] = useState("1");
  const [selectedRoomSlug, setSelectedRoomSlug] = useState("deluxe-room");
  const [customPromo, setCustomPromo] = useState("");

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          setIsScrolled(scrollY > 30);
          setShowScrollDock(scrollY > 260);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen || showQuickBookModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen, showQuickBookModal]);

  const navLinks = [
    { label: "Rooms & Suites", href: "/rooms" },
    { label: "Dining & Bar", href: "/dining" },
    { label: "Banquets & Meetings", href: "/meetings-events" },
    { label: "Location & Directions", href: "/location" },
    { label: "Gallery", href: "/gallery" },
    { label: "Policies & FAQs", href: "/policies" },
  ];

  const handleModalAdultsChange = (val: string) => {
    setAdults(val);
    const a = parseInt(val, 10) || 2;
    const r = parseInt(roomsCount, 10) || 1;
    const minRooms = Math.ceil(a / 3);
    if (r < minRooms) {
      setRoomsCount(String(Math.min(4, minRooms)));
    }
  };

  const handleModalRoomsChange = (val: string) => {
    setRoomsCount(val);
    const r = parseInt(val, 10) || 1;
    const a = parseInt(adults, 10) || 2;
    if (a > r * 3) {
      setAdults(String(r * 3));
    }
  };

  const handleQuickBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowQuickBookModal(false);
    const query = new URLSearchParams({
      room: selectedRoomSlug,
      plan: "EP",
      checkIn,
      checkOut,
      adults,
      rooms: roomsCount,
      ...(customPromo.trim() ? { promo: customPromo.trim().toUpperCase() } : {}),
    });
    router.push(`/checkout?${query.toString()}`);
  };

  const isHomePage = pathname === "/";
  const isTransparent = isHomePage && !isScrolled;

  return (
    <>
      {/* Navigation Header Wrapper */}
      <div
        className={`${
          isHomePage
            ? "fixed top-0 left-0 right-0 z-50 transition-all duration-300"
            : "sticky top-0 z-50 transition-all duration-300"
        }`}
      >
        {/* Top Announcement Strip: Concise, Single Direct Benefit */}
        <div
          className={`py-2 px-4 text-center text-xs transition-colors duration-300 flex items-center justify-center gap-2 sm:gap-3 flex-wrap ${
            isTransparent
              ? "bg-black/40 backdrop-blur-md border-b border-white/10 text-white/90"
              : "bg-[#24231F] border-b border-[#38352F] text-[#FAF8F5]"
          }`}
        >
          <span className="font-medium">
            Direct booking benefit: Early check-in from 5:00 AM (subject to availability). Standard check-in: 12:00 PM.
          </span>
        </div>

        {/* Main Navigation Bar */}
        <header
          className={`w-full transition-all duration-300 ${
            isTransparent
              ? "bg-gradient-to-b from-black/60 via-black/20 to-transparent border-b border-transparent py-3 sm:py-4"
              : isScrolled
              ? "bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E5E0D6] shadow-sm py-2.5 sm:py-3"
              : "bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E5E0D6] py-3 sm:py-4"
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
            {/* 1. Left: Brand Logo */}
            <Link href="/" className="flex items-center group shrink-0" aria-label="Hotel Ambarish Grand Residency Home">
              <div
                className={`relative h-10 w-44 sm:h-11 sm:w-48 lg:h-12 lg:w-52 transition-all duration-200 group-hover:scale-[1.01] ${
                  isTransparent ? "filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]" : ""
                }`}
              >
                <Image
                  src="/images/logo.png"
                  alt="Hotel Ambarish Grand Residency by Divine View"
                  fill
                  className="object-contain object-left"
                  priority
                />
              </div>
            </Link>

            {/* 2. Center: Navigation Links */}
            <nav className="hidden lg:flex items-center justify-center space-x-6 xl:space-x-8 flex-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    className={`text-[13px] font-sans font-medium transition-colors duration-150 relative py-1.5 whitespace-nowrap ${
                      isTransparent
                        ? isActive
                          ? "text-[#FFDF80] font-semibold drop-shadow-sm"
                          : "text-white/90 hover:text-white drop-shadow-sm"
                        : isActive
                        ? "text-[#80642F] font-semibold"
                        : "text-[#24231F] hover:text-[#80642F]"
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <span
                        className={`absolute -bottom-1 left-0 w-full h-[2px] rounded-full ${
                          isTransparent ? "bg-[#FFDF80]" : "bg-[#80642F]"
                        }`}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* 3. Right: Contact & Primary Action */}
            <div className="hidden sm:flex items-center space-x-3 shrink-0">
              {/* Phone Hotline */}
              <a
                href={`tel:${HOTEL_INFO.phoneRaw}`}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center whitespace-nowrap ${
                  isTransparent
                    ? "text-white hover:text-white bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-sm"
                    : "text-[#24231F] hover:text-[#80642F] hover:bg-[#FFFFFF] border border-[#E5E0D6]"
                }`}
                aria-label="Call front desk"
              >
                <Phone className={`w-3.5 h-3.5 mr-2 ${isTransparent ? "text-[#FFDF80]" : "text-[#80642F]"}`} />
                <span>{HOTEL_INFO.phone}</span>
              </a>

              {/* Primary Book Direct Button */}
              <Link
                href="/booking"
                className="btn-heritage-primary px-5 py-2 rounded-lg text-xs font-semibold tracking-wider whitespace-nowrap shadow-sm"
              >
                <span>Book Direct</span>
                <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>

            {/* Mobile Menu Trigger & Book CTA */}
            <div className="flex lg:hidden items-center space-x-2.5">
              {!isBookingOrCheckout && (
                <button
                  onClick={() => setShowQuickBookModal(true)}
                  className="btn-heritage-primary px-3.5 py-1.5 text-xs font-semibold tracking-wider rounded-lg sm:hidden shadow-sm"
                >
                  Book
                </button>
              )}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className={`p-2 transition-colors rounded-lg border ${
                  isTransparent
                    ? "text-white bg-white/15 hover:bg-white/25 border-white/25 backdrop-blur-sm"
                    : "text-[#1C1917] hover:text-[#8F6B2A] bg-[#FAF5EB] border-[#E7E2D9]"
                }`}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className={`w-5 h-5 ${isTransparent ? "text-white" : "text-[#8F6B2A]"}`} />
                )}
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* FLOATING ACTION DOCK (Desktop & Tablet) - Hidden on Booking & Checkout pages */}
      {!isBookingOrCheckout && (
        <div
          className={`hidden sm:block fixed bottom-6 right-6 lg:bottom-8 lg:right-8 z-40 transition-all duration-300 ease-out transform ${
            showScrollDock
              ? "translate-y-0 opacity-100 scale-100 pointer-events-auto"
              : "translate-y-8 opacity-0 scale-95 pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#FFFFFF] border border-[#E7E2D9] shadow-xl text-[#1C1917]">
            <button
              onClick={() => setShowQuickBookModal(true)}
              className="btn-heritage-primary px-4 py-2.5 rounded-lg text-xs font-semibold tracking-wider flex items-center space-x-2"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Check Rates &amp; Book</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>

            <a
              href={`tel:${HOTEL_INFO.phoneRaw}`}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#FAF5EB] hover:bg-[#F4EFE6] text-[#8F6B2A] border border-[#E7E2D9] transition-all"
              title="Call Front Desk 24/7"
              aria-label="Call Front Desk"
            >
              <Phone className="w-3.5 h-3.5 text-[#8F6B2A]" />
            </a>
          </div>
        </div>
      )}

      {/* QUICK RESERVATION MODAL */}
      {showQuickBookModal && !isBookingOrCheckout && (
        <div className="fixed inset-0 z-[110] bg-[#1C1917]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FFFFFF] text-[#1C1917] rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-5 shadow-2xl border border-[#E7E2D9] relative animate-fade-in">
            {/* Mobile Sheet Grab Handle */}
            <div className="w-10 h-1 rounded-full bg-[#1C1917]/15 mx-auto -mt-1 mb-2 sm:hidden" />

            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-[#E7E2D9] pb-3.5">
              <div>
                <span className="text-[11px] font-sans font-semibold tracking-widest text-[#8F6B2A] uppercase block">
                  Best Direct Rate Guarantee
                </span>
                <h3 className="font-serif text-2xl font-medium text-[#1C1917] mt-0.5">
                  Quick Reservation
                </h3>
              </div>
              <button
                onClick={() => setShowQuickBookModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF5EB] text-[#78716C] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Booking Form */}
            <form onSubmit={handleQuickBookSubmit} className="space-y-4 text-xs">
              {/* Hotel Check-in Policy Banner */}
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#8F6B2A] bg-[#FAF5EB] border border-[#DFD5C0] px-3.5 py-2.5 rounded-lg">
                <span>Check-in: <strong>12:00 PM</strong></span>
                <span>•</span>
                <span>Check-out: <strong>12:00 PM</strong></span>
                <span>•</span>
                <span className="text-emerald-800 font-semibold">Free 5 AM Early Check-in</span>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-[#78716C]">Check-In</label>
                  <input
                    type="date"
                    min={getTodayDate()}
                    value={checkIn}
                    onChange={(e) => {
                      setCheckIn(e.target.value);
                      if (new Date(e.target.value) >= new Date(checkOut)) {
                        const next = new Date(e.target.value);
                        next.setDate(next.getDate() + 1);
                        setCheckOut(next.toISOString().split("T")[0]);
                      }
                    }}
                    required
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-[#78716C]">Check-Out</label>
                  <input
                    type="date"
                    min={checkIn || getTodayDate()}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    required
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A]"
                  />
                </div>
              </div>

              {/* Room Choice */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-[#78716C]">Select Room Category</label>
                <select
                  value={selectedRoomSlug}
                  onChange={(e) => setSelectedRoomSlug(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A] cursor-pointer"
                >
                  {ROOMS.map((r) => (
                    <option key={r.id} value={r.slug}>
                      {r.name} • {r.bedType} (From {formatCurrencyINR(r.basePrice)}/night)
                    </option>
                  ))}
                </select>
              </div>

              {/* Rooms & Guests */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-[#78716C]">Rooms Count</label>
                  <select
                    value={roomsCount}
                    onChange={(e) => handleModalRoomsChange(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A] cursor-pointer"
                  >
                    <option value="1">1 Room</option>
                    <option value="2">2 Rooms</option>
                    <option value="3">3 Rooms</option>
                    <option value="4">4 Rooms</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-[#78716C]">Adults</label>
                  <select
                    value={adults}
                    onChange={(e) => handleModalAdultsChange(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A] cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6, 8].map((c) => (
                      <option key={c} value={String(c)}>
                        {c} {c === 1 ? "Adult" : "Adults"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Capacity Prompt Notice */}
              {parseInt(adults, 10) > parseInt(roomsCount, 10) * 2 && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/70 text-[11px] text-amber-900 flex items-start gap-2">
                  <span className="shrink-0 font-bold">ℹ️</span>
                  <div className="space-y-1">
                    <p>
                      <strong>{adults} Adults</strong> in <strong>{roomsCount} Room(s)</strong>: Standard rooms fit 2 adults comfortably. {parseInt(adults, 10) - parseInt(roomsCount, 10) * 2} extra mattress(es) @ ₹500/night will be arranged (max 3 pax/room, 4 for Suite).
                    </p>
                    {parseInt(roomsCount, 10) < Math.ceil(parseInt(adults, 10) / 3) && (
                      <button
                        type="button"
                        onClick={() => setRoomsCount(String(Math.min(4, Math.ceil(parseInt(adults, 10) / 3))))}
                        className="text-[11px] font-semibold text-[#8F6B2A] underline hover:text-[#684E1E]"
                      >
                        Adjust to {Math.ceil(parseInt(adults, 10) / 3)} Rooms &rarr;
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Promo Code Option */}
              <div className="pt-1 border-t border-[#E7E2D9] space-y-1">
                <label className="text-[10px] uppercase font-semibold text-[#8F6B2A]">
                  Promo Code (Optional)
                </label>
                <div className="relative">
                  <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#8F6B2A]" />
                  <input
                    type="text"
                    placeholder="e.g. DIRECT10"
                    value={customPromo}
                    onChange={(e) => setCustomPromo(e.target.value.toUpperCase())}
                    className="w-full pl-8 pr-3 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-bold uppercase text-[#1C1917] placeholder:font-normal placeholder:text-[#78716C]/60 focus:outline-none focus:border-[#8F6B2A]"
                  />
                </div>
              </div>

              {/* Instant Action Button */}
              <button
                type="submit"
                className="w-full py-3.5 rounded-lg btn-heritage-primary text-xs font-semibold tracking-wider flex items-center justify-center space-x-2"
              >
                <span>Proceed to Reservation</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center space-x-4 text-[11px] text-[#78716C] pt-1">
                <span className="flex items-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#8F6B2A] mr-1" />
                  Free Cancellation
                </span>
                <span>•</span>
                <span>Pay at Hotel Available</span>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] bg-[#F7F5F0] flex flex-col justify-between p-6 lg:hidden animate-fade-in text-[#24231F]">
          <div>
            <div className="flex justify-between items-center pb-5 border-b border-[#E5E0D6]">
              <div className="relative h-11 w-44">
                <Image
                  src="/images/logo.png"
                  alt="Hotel Ambarish Grand Residency by Divine View"
                  fill
                  className="object-contain object-left"
                />
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#24231F] hover:text-[#80642F] transition-colors rounded-lg bg-[#FFFFFF] border border-[#E5E0D6]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="mt-8 flex flex-col space-y-4">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-lg font-serif tracking-wide py-2 transition-colors flex items-center justify-between border-b border-[#E5E0D6]/60 ${
                      isActive
                        ? "text-[#80642F] font-semibold"
                        : "text-[#24231F] hover:text-[#80642F]"
                    }`}
                  >
                    <span>{link.label}</span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[#80642F]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 pt-6 border-t border-[#E5E0D6]">
            <a
              href={`tel:${HOTEL_INFO.phoneRaw}`}
              className="w-full flex items-center justify-center py-3 text-xs font-semibold uppercase tracking-wider text-[#24231F] bg-[#FFFFFF] rounded-lg border border-[#E5E0D6]"
            >
              <Phone className="w-3.5 h-3.5 mr-2 text-[#80642F]" />
              Call Desk: {HOTEL_INFO.phone}
            </a>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setShowQuickBookModal(true);
              }}
              className="w-full flex items-center justify-center py-3.5 text-xs font-semibold tracking-wider btn-heritage-primary rounded-lg"
            >
              <span>Check Rates &amp; Book Direct</span>
              <ArrowUpRight className="w-4 h-4 ml-1.5" />
            </button>

            {/* Social Media Links */}
            <div className="flex items-center justify-center gap-3 pt-2 text-xs text-[#78716C]">
              <span className="text-[11px]">Follow Us:</span>
              <a
                href={HOTEL_INFO.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8F6B2A] hover:text-[#1C1917] font-medium flex items-center gap-1 transition-colors"
                aria-label="Hotel Ambarish on Instagram"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
                <span>Instagram</span>
              </a>
              <span className="text-[#D6CEBE]">•</span>
              <a
                href={HOTEL_INFO.socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8F6B2A] hover:text-[#1C1917] font-medium flex items-center gap-1 transition-colors"
                aria-label="Hotel Ambarish on Facebook"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                <span>Facebook</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
