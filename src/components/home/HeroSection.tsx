"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import BookingBar from "@/components/booking/BookingBar";

const HERO_SLIDES = [
  {
    src: "/images/polished/executive-king-wide.webp",
    alt: "Hotel Ambarish Grand Residency Executive King Room in Paltan Bazaar Guwahati",
    label: "Executive King Room",
  },
  {
    src: "/images/polished/suite-bedroom-wide.webp",
    alt: "Hotel Ambarish Grand Residency Presidential Luxury Suite Bedroom",
    label: "Presidential Luxury Suite",
  },
  {
    src: "/images/polished/reception-desk.webp",
    alt: "Hotel Ambarish Grand Residency 24/7 Front Desk and Arrival Lobby",
    label: "24/7 Front Desk & Reception",
  },
  {
    src: "/images/polished/restaurant-empty-angle-1.webp",
    alt: "The Ambarish Restaurant In-House Multi-Cuisine Dining Hall",
    label: "The Ambarish Restaurant",
  },
  {
    src: "/images/polished/hotel-exterior.webp",
    alt: "Hotel Ambarish Grand Residency Portico and Exterior Entrance in Paltan Bazaar",
    label: "Property Exterior • Paltan Bazaar",
  },
];

export default function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Respect user's motion preferences
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    timerRef.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSelectSlide = (idx: number) => {
    setActiveSlide(idx);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
      }, 6000);
    }
  };

  const scrollToBooking = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById("booking-bar");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="relative w-full min-h-screen lg:min-h-[100dvh] flex flex-col justify-between bg-[#1A1816] text-[#F7F5F0] overflow-hidden">
      {/* 1. Full-Height Crossfading Photographic Background */}
      <div className="absolute inset-0 z-0">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.src}
            className={`absolute inset-0 transition-opacity duration-1200 ease-in-out ${
              idx === activeSlide ? "opacity-100 z-0" : "opacity-0 pointer-events-none"
            }`}
            aria-hidden={idx !== activeSlide}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={idx === 0}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        ))}

        {/* Directional Overlay: Preserves High Text Contrast without washing out the photo */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1A1816]/90 via-[#1A1816]/60 to-transparent sm:block hidden z-10" />
        <div className="absolute inset-0 bg-[#1A1816]/65 sm:hidden block z-10" />

        {/* Top Scrim: Ensures Transparent Nav Links & Logo Contrast on Any Slide */}
        <div className="absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none z-10" />

        {/* Bottom Scrim: Enhances Booking Bar Integration */}
        <div className="absolute bottom-0 inset-x-0 h-56 bg-gradient-to-t from-[#1A1816]/90 via-[#1A1816]/40 to-transparent pointer-events-none z-10" />
      </div>

      {/* 2. Center Content Block: Left-Aligned Editorial Hierarchy */}
      <div className="relative z-20 max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 lg:pt-36 pb-6 sm:pb-8 flex-1 flex flex-col justify-center">
        <div className="max-w-xl text-left space-y-4">
          {/* Verified Location & Transit Label */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#24231F]/80 backdrop-blur-sm border border-white/20 text-xs text-[#E5E0D6] font-medium tracking-wide">
            <MapPin className="w-3.5 h-3.5 text-[#C49B45] shrink-0" />
            <span>Paltan Bazaar, Guwahati • 250m to Railway Station</span>
          </div>

          {/* Main Heading & Supporting Line */}
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-white leading-[1.15] tracking-tight drop-shadow-sm">
            Hotel Ambarish Grand Residency
            <span className="block font-serif text-xl sm:text-2xl lg:text-3xl text-[#E5E0D6] font-normal italic mt-1.5">
              by Divine View
            </span>
          </h1>

          {/* Concise Description */}
          <p className="text-sm sm:text-base text-[#F7F5F0]/90 font-normal leading-relaxed max-w-lg">
            Comfortable rooms, in-house dining, and a convenient stay near Guwahati Railway Station.
          </p>

          {/* Primary & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#booking-bar"
              onClick={scrollToBooking}
              className="btn-heritage-primary px-6 py-3 rounded-lg text-xs font-semibold tracking-wider shadow-md"
            >
              Check availability
            </a>
            <Link
              href="/rooms"
              className="inline-flex items-center px-5 py-3 rounded-lg text-xs font-semibold tracking-wider text-white bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-sm transition-colors"
            >
              <span>Explore rooms</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Bottom Hero Area: Photo Caption Indicator & Integrated Booking Bar */}
      <div id="booking-bar" className="relative z-20 max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pb-8 sm:pb-12 pt-2">
        {/* Subtle Slide Label & Manual Nav Dots */}
        <div className="flex items-center justify-between gap-4 mb-3 text-xs">
          <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 text-white/90">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C49B45] animate-pulse" />
            <span className="text-[11px] font-medium tracking-wide">
              {HERO_SLIDES[activeSlide].label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-black/45 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/15">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                onClick={() => handleSelectSlide(idx)}
                aria-label={`View ${slide.label}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeSlide
                    ? "w-5 bg-[#C49B45]"
                    : "w-1.5 bg-white/40 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>

        {/* 100% Workflow-Preserved Booking Form */}
        <BookingBar />
      </div>
    </section>
  );
}
