export function catalogBookingMode(hostname: string): "preview" | "live" | null {
  if (process.env.NODE_ENV === "development" && process.env.AMBARISH_BOOKING_PREVIEW === "true" &&
      (hostname === "127.0.0.1" || hostname === "localhost")) {
    try {
      const database = new URL(process.env.AMBARISH_BOOKING_DATABASE_URL ?? "");
      const origin = new URL(process.env.AMBARISH_BOOKING_ORIGIN ?? "");
      if (database.hostname === "127.0.0.1" && origin.hostname === "127.0.0.1" && origin.protocol === "http:") return "preview";
    } catch { return null; }
  }

  if (process.env.AMBARISH_PUBLIC_CATALOG_BOOKING === "true" && process.env.NODE_ENV === "production" &&
      hostname === "www.ambarishbydivineview.com" && process.env.AMBARISH_BOOKING_ORIGIN === `https://${hostname}`) return "live";
  return null;
}
