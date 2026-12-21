import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hotel Ambarish Grand Residency by Divine View",
    short_name: "Hotel Ambarish",
    description: "3-Star Business & Transit Hotel in Paltan Bazaar, Guwahati. Direct booking & best rate guarantee.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F0",
    theme_color: "#F7F5F0",
    icons: [
      {
        src: "/images/logo-badge.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
