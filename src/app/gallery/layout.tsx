import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Photo Gallery | Hotel Ambarish Grand Residency Paltan Bazaar Guwahati",
  description:
    "Explore genuine high-resolution photographs of guest rooms, executive suites, restaurant dining hall, bar lounge, lobby reception, and conference facilities at Hotel Ambarish Grand Residency.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/gallery",
  },
  openGraph: {
    title: "Photo Gallery | Hotel Ambarish Grand Residency Guwahati",
    description:
      "Authentic hotel interior and exterior photographs of Hotel Ambarish Grand Residency in Paltan Bazaar.",
    url: "https://www.ambarishbydivineview.com/gallery",
    images: [
      {
        url: "/images/polished/hotel-exterior.webp",
        alt: "Hotel Ambarish Grand Residency Guwahati",
      },
    ],
  },
};

export default function GalleryLayout({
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
        name: "Photo Gallery",
        item: "https://www.ambarishbydivineview.com/gallery",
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
