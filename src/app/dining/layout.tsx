import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The Ambarish Restaurant & Pavillion Bar | Dining in Paltan Bazaar, Guwahati",
  description:
    "Experience in-house multi-cuisine dining at The Ambarish Restaurant and beverages at Pavillion Bar in Hotel Ambarish Grand Residency, Paltan Bazaar, Guwahati. North Indian, Assamese, and Chinese cuisine.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/dining",
  },
  openGraph: {
    title: "The Ambarish Restaurant & Pavillion Bar | Guwahati",
    description:
      "Fresh breakfast buffet, North Indian gravies, Chinese wok dishes, and authentic Assamese traditional meals in Paltan Bazaar.",
    url: "https://www.ambarishbydivineview.com/dining",
    images: [
      {
        url: "/images/polished/restaurant-dining.webp",
        alt: "The Ambarish Restaurant Dining Hall",
      },
    ],
  },
};

export default function DiningLayout({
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
        name: "Dining & Bar",
        item: "https://www.ambarishbydivineview.com/dining",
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
