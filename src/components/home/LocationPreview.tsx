"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Train, Bus, Plane, Navigation, Phone, ArrowRight, Footprints } from "lucide-react";
import { HOTEL_INFO } from "@/data/hotel-info";

const landmarks = [
  { icon: Train, name: "Guwahati Railway Station", distance: "250 meters", time: "3 min walk", detail: "Direct walk from Paltan Bazaar Exit (PF 1 side)" },
  { icon: Bus, name: "ASTC Paltan Bazaar Bus Stand", distance: "400 meters", time: "5 min walk", detail: "Regional buses and city connectivity" },
  { icon: Navigation, name: "Maa Kamakhya Temple", distance: "7.2 km", time: "20 min drive", detail: "Direct route via MG Road & Nilachal Hill" },
  { icon: Plane, name: "LGBI Airport (GAU)", distance: "21.5 km", time: "40 min drive", detail: "Airport pick up and dropping service upon request" },
];

export default function LocationPreview() {
  return (
    <section className="bg-[#FFFFFF] py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#E5E0D6] text-[#24231F]">
      <div className="max-w-[1200px] mx-auto space-y-12">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D6]">
          <div className="space-y-2">
            <span className="text-[11px] font-sans uppercase tracking-wider text-[#80642F] font-semibold flex items-center">
              <MapPin className="w-3.5 h-3.5 mr-1.5 text-[#80642F]" />
              Location &amp; Transit
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#24231F] leading-tight">
              In the Heart of Paltan Bazaar
            </h2>
            <p className="text-[#5C5850] text-sm sm:text-base font-normal max-w-xl leading-relaxed">
              Situated on Md Shah Road, just 250 meters from Guwahati Railway Station with immediate access to regional transport and city commerce.
            </p>
          </div>

          <div>
            <a
              href="https://maps.google.com/?q=Hotel+Ambarish+Grand+Residency+Paltan+Bazaar+Guwahati"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 text-xs font-semibold uppercase tracking-wider text-[#24231F] hover:text-[#80642F] transition-colors"
            >
              <span>Open in Google Maps</span>
              <Navigation className="w-4 h-4 text-[#80642F]" />
            </a>
          </div>
        </div>

        {/* Transit Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {landmarks.map((l) => {
            const Icon = l.icon;
            return (
              <div
                key={l.name}
                className="p-5 rounded-xl bg-[#F7F5F0] border border-[#E5E0D6] space-y-3.5 flex flex-col justify-between"
              >
                <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-[#80642F] border border-[#E5E0D6]">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif text-lg text-[#24231F] font-medium leading-snug">{l.name}</h3>
                  <p className="text-xs text-[#5C5850] font-normal leading-relaxed">{l.detail}</p>
                </div>
                <div className="flex items-center space-x-2 text-xs text-[#24231F] pt-2 border-t border-[#E5E0D6]">
                  <span className="font-semibold text-[#80642F]">{l.distance}</span>
                  <span>•</span>
                  <span className="text-[#5C5850]">{l.time}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Walking Directions from Platform */}
        <div className="p-6 sm:p-8 rounded-xl bg-[#F7F5F0] border border-[#E5E0D6]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-5 space-y-2">
              <span className="inline-flex items-center space-x-1.5 text-[11px] font-sans font-semibold uppercase tracking-wider text-[#80642F]">
                <Footprints className="w-3.5 h-3.5" />
                <span>Walking Directions</span>
              </span>
              <h3 className="font-serif text-2xl font-medium text-[#24231F]">
                3-Minute Walk from Guwahati Station
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5850] font-normal leading-relaxed">
                Take the Paltan Bazaar exit (Platform 1 side). Walk straight along Md. Shah Road for 250 meters. The hotel entrance and parking portico will be on your right.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-white border border-[#E5E0D6] space-y-1">
                <span className="text-[10px] uppercase font-sans tracking-wider text-[#80642F] font-semibold">Step 01</span>
                <p className="text-sm text-[#24231F] font-medium">Station Exit</p>
                <p className="text-xs text-[#5C5850]">Paltan Bazaar exit (PF 1 side)</p>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-[#E5E0D6] space-y-1">
                <span className="text-[10px] uppercase font-sans tracking-wider text-[#80642F] font-semibold">Step 02</span>
                <p className="text-sm text-[#24231F] font-medium">Md. Shah Road</p>
                <p className="text-xs text-[#5C5850]">Walk straight for 250 meters</p>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-[#E5E0D6] space-y-1">
                <span className="text-[10px] uppercase font-sans tracking-wider text-[#80642F] font-semibold">Step 03</span>
                <p className="text-sm text-[#24231F] font-medium">Hotel Arrival</p>
                <p className="text-xs text-[#5C5850]">Portico entrance with 24/7 reception</p>
              </div>
            </div>
          </div>
        </div>

        {/* Address & Assistance Bar */}
        <div className="p-5 sm:p-6 rounded-xl bg-white text-[#24231F] flex flex-col md:flex-row items-center justify-between gap-4 border border-[#E5E0D6]">
          <div className="space-y-1 text-center md:text-left">
            <h4 className="font-serif text-lg font-medium text-[#24231F]">
              {HOTEL_INFO.address.street}, {HOTEL_INFO.address.city}, {HOTEL_INFO.address.state} {HOTEL_INFO.address.pincode}
            </h4>
            <p className="text-xs text-[#5C5850]">
              Need walking guidance or arrival assistance? Ring our front desk 24 hours a day.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={`tel:${HOTEL_INFO.phoneRaw}`}
              className="px-4 py-2.5 rounded-lg bg-[#F7F5F0] hover:bg-[#EFEAE1] text-xs font-semibold text-[#24231F] border border-[#E5E0D6] transition-colors flex items-center"
            >
              <Phone className="w-3.5 h-3.5 mr-2 text-[#80642F]" />
              <span>{HOTEL_INFO.phone}</span>
            </a>
            <Link
              href="/location"
              className="btn-heritage-primary px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wider flex items-center space-x-1.5"
            >
              <span>Full Transit Guide</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
