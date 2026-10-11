"use client";

import React from "react";
import { Train, ShieldCheck, Utensils, Building2 } from "lucide-react";

const verifiedBenefits = [
  {
    icon: Train,
    subtitle: "250m to Railway Station",
    title: "Prime Transit Location",
    description:
      "A 3-minute walk from Guwahati Railway Station's Paltan Bazaar entrance, with direct access to taxis and city transit.",
  },
  {
    icon: ShieldCheck,
    subtitle: "24/7 Front Desk",
    title: "Round-the-Clock Service",
    description:
      "Early check-in from 5:00 AM on direct bookings (subject to availability), 24-hour generator backup, and secure parking.",
  },
  {
    icon: Utensils,
    subtitle: "In-House Dining",
    title: "The Ambarish Restaurant",
    description:
      "Fresh breakfast, wholesome North Indian gravies, Chinese wok dishes, and authentic Assamese traditional meals.",
  },
  {
    icon: Building2,
    subtitle: "Events & Banquets",
    title: "Up to 150 Attendees",
    description:
      "Air-conditioned banquet venue and executive boardroom with sound facilities, Wi-Fi, and custom catering.",
  },
];

export default function TrustStrip() {
  return (
    <section className="bg-[#FFFFFF] border-b border-[#E5E0D6] py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-[#E5E0D6]">
          {verifiedBenefits.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="lg:px-6 first:pl-0 last:pr-0 space-y-2.5"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F7F5F0] border border-[#E5E0D6] flex items-center justify-center text-[#80642F] mb-3 shadow-xs">
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#80642F]">
                  {b.subtitle}
                </p>
                <h3 className="font-serif text-xl text-[#24231F] font-medium">
                  {b.title}
                </h3>
                <p className="text-sm text-[#5C5850] font-normal leading-relaxed">
                  {b.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
