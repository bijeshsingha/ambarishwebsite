"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, HelpCircle, ArrowRight } from "lucide-react";

interface FAQItem {
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    question: "What are the standard check-in and check-out timings?",
    answer:
      "Standard check-in is 12:00 PM and check-out is 12:00 PM. Direct bookings through this website include complimentary early check-in assistance from 5:00 AM onwards, subject to room availability.",
  },
  {
    question: "How far is the hotel from Guwahati Railway Station?",
    answer:
      "Hotel Ambarish Grand Residency is situated 250 meters from the Paltan Bazaar exit (Platform 1 side) of Guwahati Railway Station, approximately a 3-minute walk along Md Shah Road.",
  },
  {
    question: "Is secure on-site parking available for guests?",
    answer:
      "Yes, complimentary covered and open parking is available on-site for staying guests with easy entry directly off Md Shah Road.",
  },
  {
    question: "Does the property have elevator / lift access?",
    answer:
      "Yes, full elevator service is available to all guest room floors (Floors 2 to 6), the reception lobby, and the banquet facilities.",
  },
  {
    question: "What dining options are available inside the hotel?",
    answer:
      "The in-house The Ambarish Restaurant serves multi-cuisine North Indian, Assamese, and Chinese meals. Breakfast is served from 7:30 AM to 10:30 AM, and lunch/dinner from 12:30 PM to 10:30 PM. The Pavillion Bar is located on the second floor.",
  },
  {
    question: "Is there 24-hour power backup and hot water?",
    answer:
      "Yes, the hotel is equipped with full 24-hour generator power backup and high-pressure geysers providing hot water in every private bathroom.",
  },
];

export default function HomeFAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section className="bg-[#F7F5F0] py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#E5E0D6] text-[#24231F]">
      <div className="max-w-[1200px] mx-auto space-y-10 sm:space-y-12">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D6]">
          <div className="space-y-2">
            <span className="text-[11px] font-sans uppercase tracking-wider text-[#80642F] font-semibold flex items-center">
              <HelpCircle className="w-3.5 h-3.5 mr-1.5 text-[#80642F]" />
              Guest Queries
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#24231F] leading-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-[#5C5850] text-sm sm:text-base font-normal max-w-xl leading-relaxed">
              Practical details regarding stay policies, early check-in, parking, and transit access.
            </p>
          </div>

          <div>
            <Link
              href="/policies"
              className="inline-flex items-center space-x-1.5 text-xs font-semibold uppercase tracking-wider text-[#24231F] hover:text-[#80642F] transition-colors"
            >
              <span>View all policies &amp; FAQs</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* FAQs Accordion Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.question}
                className="bg-white rounded-xl border border-[#E5E0D6] shadow-xs overflow-hidden transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-3 text-sm sm:text-base font-medium text-[#24231F] hover:text-[#80642F] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#80642F]"
                >
                  <span className="font-serif text-base sm:text-lg leading-snug">{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#80642F] shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 text-xs sm:text-sm text-[#5C5850] font-normal leading-relaxed border-t border-[#E5E0D6]/60 mt-1">
                    <p className="pt-2">{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
