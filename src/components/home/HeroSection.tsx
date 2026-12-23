"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Pause, Play } from "lucide-react";
import BookingBar from "@/components/booking/BookingBar";
import { WEBSITE_BREAKFAST_OFFER } from "@/data/website-meals";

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
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsPlaying(!preference.matches);

    const stopForReducedMotion = (event: MediaQueryListEvent) => {
      if (event.matches) setIsPlaying(false);
    };
    preference.addEventListener("change", stopForReducedMotion);
    return () => preference.removeEventListener("change", stopForReducedMotion);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8000);

    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const handleSelectSlide = (idx: number) => {
    setIsPlaying(false);
    setActiveSlide(idx);
  };

  const scrollToBooking = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById("booking-bar");
    if (el) {
      el.scrollIntoView({ block: "start" });
    }
  };

  return (
    <section className="relative w-full min-h-screen lg:min-h-[100dvh] flex flex-col justify-between bg-[#1A1816] text-[#F7F5F0] overflow-clip">
      {/* 1. Full-Height Crossfading Photographic Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="hero-photography absolute inset-0">
          {HERO_SLIDES.map((slide, idx) => (
            <div key={slide.src} className="hero-photo absolute inset-0" aria-hidden={idx !== activeSlide}>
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
        </div>

        {/* Directional Overlay: Preserves High Text Contrast without washing out the photo */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#15120E]/95 via-[#15120E]/70 to-[#15120E]/10 sm:block hidden z-10" />
        <div className="absolute inset-0 bg-[#15120E]/75 sm:hidden block z-10" />

        {/* Top Scrim: Ensures Transparent Nav Links & Logo Contrast on Any Slide */}
        <div className="absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none z-10" />

        {/* Bottom Scrim: Enhances Booking Bar Integration */}
        <div className="absolute bottom-0 inset-x-0 h-56 bg-gradient-to-t from-[#1A1816]/90 via-[#1A1816]/40 to-transparent pointer-events-none z-10" />
      </div>

      {/* 2. Center Content Block: Left-Aligned Editorial Hierarchy */}
      <div className="relative z-20 max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 lg:pt-36 pb-6 sm:pb-8 flex-1 flex flex-col justify-center">
        <div className="hero-copy max-w-2xl text-left space-y-4 sm:space-y-5">
          {/* Verified Location & Transit Label */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#24231F]/80 backdrop-blur-sm border border-white/20 text-xs text-[#E5E0D6] font-medium tracking-wide">
            <MapPin className="w-3.5 h-3.5 text-[#C49B45] shrink-0" />
            <span>Paltan Bazaar, Guwahati • 250m to Railway Station</span>
          </div>

          {/* Main Heading & Supporting Line */}
          <h1 className="font-serif text-[2.375rem] sm:text-[3.25rem] lg:text-[4.125rem] font-semibold text-white leading-[1.08] tracking-tight drop-shadow-sm">
            <span className="block text-balance">Hotel Ambarish Grand Residency</span>{" "}
            <span className="mt-3 inline-flex items-center gap-2.5 font-serif text-[1.5rem] font-semibold leading-tight tracking-normal text-[#FFE2A6] before:h-px before:w-6 before:bg-[#E4B96B] sm:text-[2rem] sm:before:w-9">
              by Divine View
            </span>
          </h1>

          {/* Concise Description */}
          <p className="max-w-lg text-base font-medium leading-relaxed text-[#FFF9EE] sm:text-lg">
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
              className="group inline-flex items-center px-5 py-3 rounded-lg text-xs font-semibold tracking-wider text-white bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-sm transition-colors"
            >
              <span>Explore rooms</span>
              <ArrowRight className="ml-1.5 h-3.5 w-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Bottom Hero Area: Photo Caption Indicator & Integrated Booking Bar */}
      <div id="booking-bar" className="relative z-20 max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pb-8 sm:pb-12 pt-2">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-white" aria-live={isPlaying ? "off" : "polite"}>
            {HERO_SLIDES[activeSlide].label}
          </p>

          <div className="flex shrink-0 items-center rounded-md border border-white/20 bg-black/60 px-1 text-white" role="group" aria-label="Hotel photos">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => handleSelectSlide(idx)}
                aria-label={`View ${slide.label}`}
                aria-current={idx === activeSlide ? "true" : undefined}
                className="hero-photo-control grid h-8 w-6 place-items-center focus-visible:outline-white focus-visible:outline-offset-[-2px]"
              />
            ))}
            <button
              type="button"
              onClick={() => setIsPlaying((playing) => !playing)}
              aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
              title={isPlaying ? "Pause slideshow" : "Play slideshow"}
              className="grid h-8 w-8 place-items-center rounded-r border-l border-white/20 hover:bg-white/10 focus-visible:outline-white focus-visible:outline-offset-[-2px]"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <p className="mb-3 rounded-lg bg-black/70 px-3 py-2.5 text-sm font-semibold text-white">{WEBSITE_BREAKFAST_OFFER}</p>
        <BookingBar />
      </div>
    </section>
  );
}
