"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Users, Projector, Building, Utensils } from "lucide-react";

export default function BusinessPreview() {
  const specs = [
    { icon: Users, label: "Up to 150 Guests", desc: "Spacious air-conditioned venue for seminars and social events" },
    { icon: Building, label: "Flexible Seating", desc: "Theatre, classroom, boardroom, and banquet configurations" },
    { icon: Projector, label: "Audio-Visual Support", desc: "Screen, projector, and microphones available on request" },
    { icon: Utensils, label: "Custom Catering", desc: "In-house buffet catering and tea service tailored to your event" },
  ];

  return (
    <section className="bg-[#F7F5F0] text-[#24231F] py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#E5E0D6]">
      <div className="max-w-[1200px] mx-auto space-y-12">
        {/* Top Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-4 border-b border-[#E5E0D6]">
          <div className="lg:col-span-8 space-y-2.5">
            <span className="text-[11px] uppercase tracking-wider text-[#80642F] font-semibold block">
              Meetings &amp; Events
            </span>

            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium leading-tight text-[#24231F]">
              Banquet Halls &amp; Meeting Spaces
            </h2>

            <p className="text-[#5C5850] text-sm sm:text-base font-normal max-w-2xl leading-relaxed">
              Air-conditioned conference halls and executive meeting rooms in Paltan Bazaar, suitable for corporate training sessions, board meetings, and celebratory gatherings.
            </p>
          </div>

          <div className="lg:col-span-4 lg:text-right">
            <Link
              href="/meetings-events"
              className="btn-heritage-primary px-5 py-3 text-xs font-semibold tracking-wider rounded-lg inline-flex items-center"
            >
              <span>Explore venues &amp; request quote</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </div>
        </div>

        {/* Photo & Specs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Main Banquet Image (7 Cols) */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] sm:aspect-[16/9] rounded-xl overflow-hidden border border-[#E5E0D6] shadow-sm bg-white">
              <Image
                src="/images/polished/banquet-meeting-in-use.webp"
                alt="Corporate conference in session at Hotel Ambarish banquet hall Guwahati"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
              />
              <div className="absolute bottom-3 left-3">
                <span className="text-[10px] font-sans uppercase tracking-wider text-[#24231F] bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded border border-[#E5E0D6] font-semibold">
                  Air-Conditioned Conference Venue
                </span>
              </div>
            </div>
          </div>

          {/* 4 Feature Cards (5 Cols) */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {specs.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.label}
                  className="p-4 rounded-xl bg-white border border-[#E5E0D6] shadow-xs space-y-1.5"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#F7F5F0] border border-[#E5E0D6] flex items-center justify-center text-[#80642F]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif text-base text-[#24231F] font-medium leading-snug pt-1">
                    {s.label}
                  </h3>
                  <p className="text-xs text-[#5C5850] font-normal leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
