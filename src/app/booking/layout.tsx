import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Direct Booking & Room Availability | Hotel Ambarish Grand Residency Guwahati",
  description:
    "Official direct booking portal for Hotel Ambarish Grand Residency, Paltan Bazaar, Guwahati. Guaranteed best rates, complimentary 5:00 AM early check-in assistance, and instant reservation confirmation.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/booking",
  },
  openGraph: {
    title: "Direct Booking | Hotel Ambarish Grand Residency Guwahati",
    description:
      "Instant room confirmation with direct booking privileges and free early check-in assistance.",
    url: "https://www.ambarishbydivineview.com/booking",
  },
};

export default function BookingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
        name: "Direct Booking",
        item: "https://www.ambarishbydivineview.com/booking",
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {children}
    </>
  );
}
