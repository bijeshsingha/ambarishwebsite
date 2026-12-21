"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ROOMS } from "@/data/rooms";
import { formatCurrencyINR } from "@/lib/formatters";
import styles from "./SuiteSpotlight.module.css";

const suite = ROOMS.find((room) => room.slug === "suite-room");

interface SuiteScene {
  id: string;
  index: string;
  label: string;
  src: string;
  alt: string;
  title: string;
  description: string;
  contain?: boolean;
}

const scenes: SuiteScene[] = [
  {
    id: "living",
    index: "01",
    label: "Living Salon",
    src: "/images/polished/suite-living-wide.webp",
    alt: "Presidential Luxury Suite living salon with sofa, armchairs, and coffee table",
    title: "Dedicated living salon and dining nook",
    description:
      "Receive guests, take a call, or share an in-room meal in an independent front salon separated from the sleeping quarters by an interconnecting door.",
  },
  {
    id: "bedroom",
    index: "02",
    label: "Master Bedroom",
    src: "/images/polished/suite-bedroom-full.webp",
    alt: "Presidential Luxury Suite master bedroom with Grand King bed and wood paneling",
    title: "Quiet master bedroom with Grand King bed",
    description:
      "Tucked behind its own door with a 55-inch 4K Smart TV, dedicated split AC unit, and warm wood paneling for uninterrupted rest.",
  },
  {
    id: "bathroom",
    index: "03",
    label: "Ensuite Bath",
    src: "/images/polished/suite-bathroom.webp",
    alt: "Presidential Luxury Suite ensuite bathroom with tiled shower area and vanity",
    title: "Ensuite bathroom with hot water on demand",
    description:
      "Equipped with a glass-partitioned shower zone, fresh linen towels, and complimentary bath amenities.",
  },
  {
    id: "floorplan",
    index: "04",
    label: "Floor Plan",
    src: "/images/floorplan-suite.jpg",
    alt: "Architectural layout floor plan of the 460 sq ft Presidential Luxury Suite",
    title: "Two-room architectural layout (460 sq ft)",
    description:
      "Clear spatial separation between the front guest salon, dining nook, master bedroom, and ensuite bath.",
    contain: true,
  },
];

export default function SuiteSpotlight() {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!suite) return null;

  const activeScene = scenes[activeIndex];
  const cpPlan = suite.ratePlans.find((plan) => plan.code === "CP");

  const goPrev = () => {
    setActiveIndex((prev) => (prev === 0 ? scenes.length - 1 : prev - 1));
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev === scenes.length - 1 ? 0 : prev + 1));
  };

  return (
    <section
      id="suite-tour"
      aria-labelledby="suite-tour-title"
      className="scroll-mt-20 bg-[#1D1814] px-4 py-16 text-[#F8F2E8] sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-[1200px]">
        {/* Section Header */}
        <div className="mb-10 grid items-end gap-6 border-b border-white/15 pb-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
          <div className="space-y-3">
            <span className="block text-[11px] font-sans font-semibold uppercase tracking-[0.18em] text-[#E5C384]">
              Signature Two-Room Suite
            </span>
            <h2
              id="suite-tour-title"
              className="text-balance font-serif text-3xl font-medium leading-[1.08] tracking-tight text-[#F8F2E8] sm:text-5xl"
            >
              Inside the {suite.name}
            </h2>
          </div>

          <div className="space-y-3 lg:justify-self-end lg:max-w-md">
            <p className="text-sm leading-relaxed text-[#DCD2C6] sm:text-base">
              {suite.shortDescription}
            </p>
            <p className="text-xs font-medium text-[#E5C384]">
              Direct rate from {formatCurrencyINR(suite.basePrice)}/night (Room Only)
              {cpPlan ? ` or ${formatCurrencyINR(cpPlan.pricePerNight)}/night with breakfast` : ""}
            </p>
          </div>
        </div>

        {/* Main Interactive Showcase */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Interactive Visual Stage */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#2A231D]">
              {scenes.map((scene, index) => {
                const isActive = index === activeIndex;
                return (
                  <div
                    key={scene.id}
                    aria-hidden={!isActive}
                    className={`${styles.stageFrame} ${
                      isActive ? styles.stageFrameActive : styles.stageFrameInactive
                    } ${scene.contain ? "bg-[#FAF8F5] p-3 sm:p-5" : ""}`}
                  >
                    <Image
                      src={scene.src}
                      alt={scene.alt}
                      fill
                      sizes="(min-width: 1024px) 680px, 94vw"
                      className={
                        scene.contain
                          ? "object-contain p-3 sm:p-5"
                          : `object-cover ${
                              scene.id === "bathroom" ? "object-[center_53%]" : "object-center"
                            }`
                      }
                      priority={index === 0}
                    />
                  </div>
                );
              })}

              {/* Bottom Caption & Stepper Bar */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 bg-gradient-to-t from-[#14100D]/90 via-[#14100D]/45 to-transparent px-4 pb-3.5 pt-12 sm:px-5 sm:pb-4">
                <div className="min-w-0">
                  <span className="block text-[10px] font-sans font-semibold uppercase tracking-[0.18em] text-[#E5C384]">
                    {activeScene.index} / 0{scenes.length} · {activeScene.label}
                  </span>
                  <p className="truncate font-serif text-base font-medium text-[#FAF8F5] sm:text-lg">
                    {activeScene.title}
                  </p>
                </div>

                <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous suite view"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-[#1D1814]/85 text-[#FAF8F5] transition-colors hover:border-[#E5C384] hover:text-[#E5C384] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C384]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next suite view"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-[#1D1814]/85 text-[#FAF8F5] transition-colors hover:border-[#E5C384] hover:text-[#E5C384] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C384]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnail Strip for Direct Visual Switching */}
            <div
              role="group"
              aria-label="Suite room gallery views"
              className="grid grid-cols-4 gap-2 sm:gap-3"
            >
              {scenes.map((scene, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveIndex(index)}
                    className={`group relative overflow-hidden rounded-lg border text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C384] ${
                      isActive
                        ? "border-[#E5C384] bg-[#2D251E]"
                        : "border-white/10 bg-[#251E18] hover:border-white/30"
                    }`}
                  >
                    <div
                      className={`relative aspect-[16/10] w-full overflow-hidden ${
                        scene.contain ? "bg-[#FAF8F5]" : ""
                      }`}
                    >
                      <Image
                        src={scene.src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 160px, 24vw"
                        className={`${
                          scene.contain ? "object-contain p-1" : "object-cover"
                        } transition-transform duration-300 group-hover:scale-[1.03]`}
                      />
                    </div>
                    <div className="px-2 py-1.5 sm:px-2.5 sm:py-2">
                      <span
                        className={`block truncate text-[11px] font-medium ${
                          isActive ? "text-[#F1D59D]" : "text-[#D6CBBE]"
                        }`}
                      >
                        {scene.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive Chapter Notes, Verified Specs & Direct Booking */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-7">
            {/* Chapter Selector List */}
            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              {scenes.map((scene, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveIndex(index)}
                    className={`w-full text-left py-4 pl-4 pr-2 border-l-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C384] ${
                      isActive
                        ? "border-l-[#E5C384] bg-white/[0.04]"
                        : "border-l-transparent hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        className={`font-serif text-lg sm:text-xl font-medium ${
                          isActive ? "text-[#FAF8F5]" : "text-[#D6CBBE]"
                        }`}
                      >
                        {scene.label}
                      </span>
                      <span
                        className={`text-xs font-sans font-semibold tabular-nums ${
                          isActive ? "text-[#E5C384]" : "text-[#A79B8E]"
                        }`}
                      >
                        {scene.index}
                      </span>
                    </div>
                    {isActive && (
                      <p className="mt-2 text-sm leading-relaxed text-[#DCD2C6]">
                        {scene.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Verified Specification Ledger */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#A79B8E]">
                  Floor Area
                </dt>
                <dd className="mt-1 font-serif text-lg text-[#FAF8F5]">
                  {suite.sizeSqFt} sq ft
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#A79B8E]">
                  Climate Control
                </dt>
                <dd className="mt-1 font-serif text-lg text-[#FAF8F5]">
                  {suite.acType}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#A79B8E]">
                  Occupancy
                </dt>
                <dd className="mt-1 font-serif text-lg text-[#FAF8F5]">
                  Up to {suite.capacity.maxGuests} guests
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#A79B8E]">
                  View
                </dt>
                <dd className="mt-1 font-serif text-lg text-[#FAF8F5]">
                  {suite.view}
                </dd>
              </div>
            </dl>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/booking?room=${suite.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E5C384] px-6 py-3 text-xs font-sans font-bold uppercase tracking-[0.14em] text-[#1D1814] transition-colors hover:bg-[#F1D59D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C384]"
              >
                <span>Reserve Presidential Suite</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href={`/rooms/${suite.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/20 px-5 py-3 text-xs font-sans font-semibold uppercase tracking-[0.12em] text-[#F8F2E8] transition-colors hover:border-[#E5C384] hover:text-[#E5C384] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C384]"
              >
                <span>Full Specifications</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
