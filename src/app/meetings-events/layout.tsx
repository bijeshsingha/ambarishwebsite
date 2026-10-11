import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Banquets & Conference Halls in Paltan Bazaar, Guwahati | Hotel Ambarish",
  description:
    "Host corporate conferences, board meetings, seminars, and social celebrations at Hotel Ambarish Grand Residency, Paltan Bazaar, Guwahati. Air-conditioned venue for up to 150 guests with catering and AV support.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/meetings-events",
  },
  openGraph: {
    title: "Banquets & Conference Halls | Hotel Ambarish Grand Residency Guwahati",
    description:
      "Versatile banquet halls and meeting spaces in Paltan Bazaar, Guwahati. Custom seating, catering, and AV support.",
    url: "https://www.ambarishbydivineview.com/meetings-events",
    images: [
      {
        url: "/images/polished/banquet-meeting-in-use.webp",
        alt: "Banquet Hall at Hotel Ambarish Grand Residency",
      },
    ],
  },
};

export default function MeetingsEventsLayout({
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
        name: "Banquets & Meetings",
        item: "https://www.ambarishbydivineview.com/meetings-events",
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
