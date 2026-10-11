import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hotel Policies & FAQs | Hotel Ambarish Grand Residency Guwahati",
  description:
    "Check-in and check-out policies, complimentary 5:00 AM early check-in terms, ID verification guidelines, cancellation rules, and guest FAQs for Hotel Ambarish Grand Residency in Paltan Bazaar.",
  alternates: {
    canonical: "https://www.ambarishbydivineview.com/policies",
  },
  openGraph: {
    title: "Hotel Policies & FAQs | Hotel Ambarish Grand Residency Guwahati",
    description:
      "Important booking conditions, check-in policies, and guest FAQs for Hotel Ambarish Grand Residency.",
    url: "https://www.ambarishbydivineview.com/policies",
  },
};

export default function PoliciesLayout({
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
        name: "Policies & FAQs",
        item: "https://www.ambarishbydivineview.com/policies",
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
