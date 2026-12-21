import React from "react";
import HeroSection from "@/components/home/HeroSection";
import TrustStrip from "@/components/home/TrustStrip";
import FeaturedRooms from "@/components/home/FeaturedRooms";
import SuiteSpotlight from "@/components/home/SuiteSpotlight";
import DiningPreview from "@/components/home/DiningPreview";
import BusinessPreview from "@/components/home/BusinessPreview";
import LocationPreview from "@/components/home/LocationPreview";
import HomeFAQ from "@/components/home/HomeFAQ";
import ClosingCTA from "@/components/home/ClosingCTA";

export default function HomePage() {
  return (
    <div className="flex flex-col bg-[#F7F5F0]">
      {/* 1. Hero and booking form */}
      <HeroSection />

      {/* 2. Compact row of verified benefits */}
      <TrustStrip />

      {/* 3. Rooms and suites */}
      <FeaturedRooms />
      <SuiteSpotlight />

      {/* 4. Dining */}
      <DiningPreview />

      {/* 5. Meetings and celebrations */}
      <BusinessPreview />

      {/* 6. Location and directions */}
      <LocationPreview />

      {/* 7. Short FAQs */}
      <HomeFAQ />

      {/* 8. Final booking action */}
      <ClosingCTA />
    </div>
  );
}
