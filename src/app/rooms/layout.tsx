import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rooms & Suites in Paltan Bazaar, Guwahati | Hotel Ambarish Grand Residency",
  description:
    "Explore air-conditioned Double Deluxe rooms, Executive King rooms, and Presidential Luxury Suites at Hotel Ambarish Grand Residency in Paltan Bazaar, Guwahati. 250m from Guwahati Railway Station.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/rooms",
  },
  openGraph: {
    title: "Rooms & Suites | Hotel Ambarish Grand Residency Guwahati",
    description:
      "Comfortable, air-conditioned accommodations in Paltan Bazaar. High-speed Wi-Fi, 24/7 hot water, and direct booking benefits.",
    url: "https://www.ambarishbydivineview.com/rooms",
  },
};

export default function RoomsLayout({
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
        name: "Rooms & Suites",
        item: "https://www.ambarishbydivineview.com/rooms",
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
