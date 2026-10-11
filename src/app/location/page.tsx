import React from "react";
import type { Metadata } from "next";
import {
  Train,
  Plane,
  Bus,
  Compass,
  Car,
  ExternalLink,
} from "lucide-react";
import { HOTEL_INFO } from "@/data/hotel-info";

export const metadata: Metadata = {
  title: "Location & Directions | Hotel near Guwahati Railway Station | Hotel Ambarish",
  description:
    "Practical arrival directions to Hotel Ambarish Grand Residency on Md Shah Road, Paltan Bazaar, Guwahati. Just 250m (3-minute walk) from Guwahati Railway Station.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/location",
  },
  openGraph: {
    title: "Location & Directions | Hotel Ambarish Grand Residency Guwahati",
    description:
      "250m from Guwahati Railway Station's Paltan Bazaar exit. Full transit proximity and arrival directions.",
    url: "https://www.ambarishbydivineview.com/location",
  },
};

export default function LocationPage() {
  const getIcon = (type: string) => {
    switch (type) {
      case "rail":
        return Train;
      case "air":
        return Plane;
      case "bus":
        return Bus;
      default:
        return Compass;
    }
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.ambarishbydivineview.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Location & Directions",
        item: "https://www.ambarishbydivineview.com/location",
      },
    ],
  };

  return (
    <div className="bg-[#F7F5F0] text-[#24231F] min-h-screen pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Header */}
      <section className="py-16 sm:py-20 bg-white border-b border-[#E5E0D6] text-center">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#80642F] block">
            Location &amp; Directions
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#24231F]">
            Arrival &amp; Transit Guide
          </h1>
          <p className="text-sm sm:text-base text-[#5C5850] max-w-xl mx-auto font-normal leading-relaxed">
            Located on Md Shah Road in Paltan Bazaar, just 250 meters (3-minute walk) from the main exit of Guwahati Railway Station.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Map */}
          <div className="lg:col-span-8 rounded-xl overflow-hidden border border-[#E5E0D6] min-h-[420px] bg-white shadow-xs relative">
            <iframe
              title="Hotel Ambarish Grand Residency Location Map"
              src="https://maps.google.com/maps?q=Hotel+Ambarish+Grand+Residency,+Md+Shah+Road,+Paltan+Bazaar,+Guwahati,+Assam+781008&t=&z=16&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: "420px" }}
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
            <div className="absolute top-4 right-4 z-10">
              <a
                href="https://maps.google.com/?q=Hotel+Ambarish+Grand+Residency+Paltan+Bazaar+Guwahati"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/95 text-[#24231F] hover:text-[#80642F] hover:bg-white text-xs font-semibold shadow-xs border border-[#E5E0D6] transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#80642F]" />
                <span>Open in Google Maps</span>
              </a>
            </div>
          </div>

          {/* Address Card */}
          <div className="lg:col-span-4 p-6 sm:p-7 rounded-xl bg-white border border-[#E5E0D6] shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#80642F] block border-b border-[#E5E0D6] pb-2">
                Property Address
              </span>
              <div className="space-y-3 text-xs sm:text-[13px] text-[#5C5850]">
                <div>
                  <strong className="text-[#24231F] font-semibold block text-sm">{HOTEL_INFO.name}</strong>
                  <span>{HOTEL_INFO.address.full}</span>
                  <span className="text-[#80642F] mt-1 block font-medium">Landmark: {HOTEL_INFO.address.landmark}</span>
                </div>

                <div className="pt-2">
                  <span className="text-[#5C5850] block">Phone:</span>
                  <a href={`tel:${HOTEL_INFO.phoneRaw}`} className="text-[#24231F] font-semibold text-sm hover:underline">
                    {HOTEL_INFO.phone}
                  </a>
                </div>

                <div>
                  <span className="text-[#5C5850] block">Email:</span>
                  <a href={`mailto:${HOTEL_INFO.email}`} className="text-[#24231F] hover:underline">
                    {HOTEL_INFO.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F7F5F0] border border-[#E5E0D6] space-y-1 text-xs">
              <div className="flex items-center space-x-2 text-[#80642F] font-semibold">
                <Car className="w-4 h-4" />
                <span>Complimentary On-Site Parking</span>
              </div>
              <p className="text-[11px] text-[#5C5850]">
                Covered garage parking available for resident cars and vehicles.
              </p>
            </div>
          </div>
        </div>

        {/* Proximity Grid */}
        <div className="space-y-5">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24231F]">
            Transit Proximities &amp; Key Landmarks
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {HOTEL_INFO.transportDistances.map((item, idx) => {
              const Icon = getIcon(item.type);
              return (
                <div
                  key={idx}
                  className="p-5 rounded-xl bg-white border border-[#E5E0D6] flex items-center justify-between shadow-xs"
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="p-2 rounded-lg bg-[#F7F5F0] text-[#80642F] border border-[#E5E0D6]">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-[#24231F]">{item.name}</h3>
                      <p className="text-[11px] text-[#5C5850] mt-0.5">{item.time}</p>
                    </div>
                  </div>
                  <span className="font-sans text-xs font-semibold text-[#80642F]">{item.distance}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
