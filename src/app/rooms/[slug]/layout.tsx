import type { Metadata } from "next";
import { ROOMS } from "@/data/rooms";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const room = ROOMS.find((r) => r.slug === slug);

  if (!room) {
    return {
      title: "Room | Hotel Ambarish Grand Residency Guwahati",
    };
  }

  return {
    title: `${room.name} | Hotel Ambarish Grand Residency Guwahati`,
    description: `Book ${room.name} (${room.bedType}, ${room.sizeSqFt} sq.ft) at Hotel Ambarish Grand Residency in Paltan Bazaar, Guwahati. Starting from ₹${room.basePrice}/night + GST.`,
    alternates: {
      canonical: `https://www.ambarishbydivineview.com/rooms/${room.slug}`,
    },
    openGraph: {
      title: `${room.name} | Hotel Ambarish Grand Residency Guwahati`,
      description: room.shortDescription,
      url: `https://www.ambarishbydivineview.com/rooms/${room.slug}`,
      images: [
        {
          url: room.coverImage,
          alt: `${room.name} at Hotel Ambarish Grand Residency`,
        },
      ],
    },
  };
}

export default async function RoomDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const room = ROOMS.find((r) => r.slug === slug);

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
      ...(room
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: room.name,
              item: `https://www.ambarishbydivineview.com/rooms/${room.slug}`,
            },
          ]
        : []),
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
