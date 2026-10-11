"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { HOTEL_INFO } from "@/data/hotel-info";

export default function ClosingCTA() {
  return (
    <section className="bg-[#FFFFFF] text-[#24231F] py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#E5E0D6]">
      <div className="max-w-[800px] mx-auto text-center space-y-5">
        <p className="text-[11px] uppercase tracking-wider text-[#80642F] font-semibold">
          Direct Reservations
        </p>

        <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium leading-tight text-[#24231F]">
          Plan Your Stay in Paltan Bazaar
        </h2>

        <p className="text-[#5C5850] text-sm sm:text-base font-normal max-w-xl mx-auto leading-relaxed">
          Book directly on our official website for guaranteed rates, early check-in assistance from 5:00 AM (subject to availability), and instant booking confirmation.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-3">
          <Link
            href="/booking"
            className="btn-heritage-primary px-7 py-3.5 text-xs font-semibold tracking-wider rounded-lg inline-flex items-center min-h-[44px]"
          >
            <span>Check availability &amp; rates</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Link>

          <a
            href={`tel:${HOTEL_INFO.phoneRaw}`}
            className="inline-flex items-center justify-center px-6 py-3.5 text-xs font-semibold tracking-wider text-[#24231F] bg-[#F7F5F0] hover:bg-[#EFEAE1] border border-[#E5E0D6] rounded-lg transition-colors min-h-[44px]"
          >
            <Phone className="w-3.5 h-3.5 mr-2 text-[#80642F]" />
            <span>Call front desk</span>
          </a>
        </div>
      </div>
    </section>
  );
}
