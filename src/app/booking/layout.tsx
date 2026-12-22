import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Direct Booking & Room Availability | Hotel Ambarish Grand Residency Guwahati",
  description:
    "Check room availability and direct rates at Hotel Ambarish Grand Residency in Paltan Bazaar, Guwahati. Send a Pay at Hotel request for the front desk to confirm.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/booking",
  },
  openGraph: {
    title: "Direct Booking | Hotel Ambarish Grand Residency Guwahati",
    description:
      "Check live room availability and send a Pay at Hotel request for hotel confirmation.",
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
