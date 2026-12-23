import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Literata, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileStickyBar from "@/components/layout/MobileStickyBar";
import { HOTEL_INFO } from "@/data/hotel-info";

const literata = Literata({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-heading",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F7F5F0",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ambarishbydivineview.com"),
  title: "Hotel Ambarish Grand Residency by Divine View | Hotel in Paltan Bazaar, Guwahati",
  description:
    "Official website of Hotel Ambarish Grand Residency by Divine View, Paltan Bazaar, Guwahati. 250m from Guwahati Railway Station. Deluxe rooms, executive suites, in-house dining, banquet facilities, and secure direct booking.",
  keywords: [
    "Hotel Ambarish Grand Residency by Divine View",
    "Hotel Ambarish Grand Residency",
    "Hotel Ambarish Guwahati",
    "Hotel near Guwahati Railway Station",
    "Paltan Bazaar Hotel",
    "3 star hotel in Guwahati",
    "Ambarish Hotel direct booking",
    "Hotel Divine View Guwahati",
  ],
  authors: [{ name: "Hotel Ambarish Grand Residency by Divine View" }],
  alternates: {
    canonical: "https://www.ambarishbydivineview.com",
  },
  openGraph: {
    title: "Hotel Ambarish Grand Residency by Divine View | Guwahati",
    description: "Comfortable rooms, in-house dining, and a convenient stay near Guwahati Railway Station. Check room availability and request a direct booking.",
    url: "https://www.ambarishbydivineview.com",
    siteName: "Hotel Ambarish Grand Residency by Divine View",
    images: [
      {
        url: "/images/polished/hotel-exterior.webp",
        width: 1600,
        height: 900,
        alt: "Hotel Ambarish Grand Residency by Divine View Guwahati",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hotel Ambarish Grand Residency by Divine View | Guwahati",
    description: "Comfortable rooms, in-house dining, and a convenient stay near Guwahati Railway Station. Best rate guarantee with instant direct booking.",
    images: ["/images/polished/hotel-exterior.webp"],
  },
  icons: {
    icon: "/images/logo-badge.png",
    apple: "/images/logo-badge.png",
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Schema.org Structured Data for Hotel Entity
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    "@id": "https://www.ambarishbydivineview.com/#hotel",
    name: HOTEL_INFO.name,
    description: "3-Star Business & Transit Hotel in Paltan Bazaar, Guwahati. 250m from Guwahati Railway Station.",
    starRating: {
      "@type": "Rating",
      ratingValue: "3",
    },
    telephone: HOTEL_INFO.phoneRaw,
    email: HOTEL_INFO.email,
    url: "https://www.ambarishbydivineview.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: HOTEL_INFO.address.street,
      addressLocality: HOTEL_INFO.address.city,
      addressRegion: HOTEL_INFO.address.state,
      postalCode: HOTEL_INFO.address.pincode,
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: HOTEL_INFO.coordinates.lat,
      longitude: HOTEL_INFO.coordinates.lng,
    },
    checkinTime: "12:00",
    checkoutTime: "12:00",
    amenityFeature: HOTEL_INFO.amenities.map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: a,
      value: true,
    })),
    priceRange: "₹₹",
  };

  return (
    <html lang="en" className={`${literata.variable} ${sourceSans.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans min-h-screen flex flex-col justify-between bg-[#F7F5F0] text-[#24231F] selection:bg-[#80642F] selection:text-white antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileStickyBar />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-85NLSNH147"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-85NLSNH147');
          `}
        </Script>
      </body>
    </html>
  );
}
