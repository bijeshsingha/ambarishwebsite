"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, UtensilsCrossed } from "lucide-react";
import { DINING_INFO } from "@/data/dining";

export default function DiningPreview() {
  return (
    <section className="bg-[#FFFFFF] py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 border-t border-b border-[#E5E0D6] text-[#24231F]">
      <div className="max-w-[1200px] mx-auto space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Story & Timings (6 Cols) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2.5">
              <span className="text-[11px] uppercase tracking-wider text-[#80642F] font-semibold flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                In-House Restaurant &amp; Bar
              </span>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#24231F] leading-tight">
                {DINING_INFO.name}
              </h2>

              <p className="text-[#5C5850] text-sm sm:text-base font-normal leading-relaxed">
                Wholesome North Indian gravies, Chinese wok dishes, authentic Assamese traditional meals, and freshly cooked breakfasts prepared to order with fresh ingredients.
              </p>
            </div>

            {/* Service Hours */}
            <div className="space-y-3">
              {DINING_INFO.timings.map((t) => (
                <div
                  key={t.meal}
                  className="p-3.5 sm:p-4 rounded-xl bg-[#F7F5F0] border border-[#E5E0D6] flex items-start space-x-3.5"
                >
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-[#80642F] shrink-0 mt-0.5 border border-[#E5E0D6]">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-base text-[#24231F] font-medium">{t.meal}</h3>
                      <span className="font-sans text-xs font-semibold text-[#80642F]">
                        {t.hours}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5850] font-normal leading-relaxed">
                      {t.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Action */}
            <div className="pt-2">
              <Link
                href="/dining"
                className="btn-heritage-primary px-6 py-3 rounded-lg text-xs font-semibold tracking-wider inline-flex items-center"
              >
                <span>View restaurant &amp; bar menu</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </div>
          </div>

          {/* Right Column: Genuine Dining Photography Showcase (6 Cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E0D6] shadow-sm bg-[#F7F5F0]">
              <Image
                src="/images/polished/restaurant-dining.webp"
                alt="The Ambarish Restaurant Dining Hall in Paltan Bazaar Guwahati"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-[#E5E0D6] bg-[#F7F5F0]">
                <Image
                  src="/images/polished/chicken-biryani.webp"
                  alt="Freshly prepared multi-cuisine delicacies at Hotel Ambarish"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-[#E5E0D6] bg-[#F7F5F0]">
                <Image
                  src="/images/bar/bar1-lounge-seating.webp"
                  alt="Pavillion Bar Lounge at Hotel Ambarish Grand Residency"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
