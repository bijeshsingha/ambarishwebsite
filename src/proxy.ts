import { NextResponse, type NextRequest } from "next/server";
import { catalogBookingMode } from "@/lib/catalog-booking-mode";

const MESSAGE = "Online bookings are temporarily paused.";
const NO_STORE = { "Cache-Control": "no-store" };
const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Online bookings paused | Ambarish Grand Residency</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:1.25rem;min-height:100vh;display:grid;place-items:center;background:#f6f1e8;color:#232019;font:1rem/1.6 system-ui,sans-serif}
main{width:min(100%,36rem);padding:clamp(1.5rem,6vw,3rem);border:1px solid #ded3bf;border-radius:1rem;background:#fffdf9}p{margin:0 0 1rem}
.brand{font-size:.87rem;font-weight:700;letter-spacing:.04em}h1{font:700 clamp(1.8rem,6vw,2.75rem)/1.12 Georgia,serif;margin:.5rem 0 1rem}
a{color:#4e3824}a:focus-visible{outline:3px solid #8d683b;outline-offset:4px}.call{display:inline-block;background:#34281e;color:white;padding:.65rem 1rem;border-radius:.4rem;margin:.25rem 1rem .75rem 0}
</style></head><body><main>
<p class="brand">AMBARISH GRAND RESIDENCY BY DIVINE VIEW</p>
<h1>${MESSAGE}</h1>
<p>Please call the front desk for room availability or help with an existing reservation.</p>
<a class="call" href="tel:+918822041211">Call 088220 41211</a>
<a href="/">Back to hotel home</a>
</main></body></html>`;

// Temporary website pause. Keep existing booking lookups, desk confirmations,
// and reconciliation for payments already started outside this matcher.
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "");
  const mode = catalogBookingMode(request.nextUrl.hostname);
  if (pathname === "/catalog-booking" && mode) return NextResponse.next();
  if (pathname === "/booking" || pathname === "/checkout") {
    if (mode === "live" && (request.method === "GET" || request.method === "HEAD") &&
        (pathname === "/booking" || !request.nextUrl.searchParams.has("reference"))) {
      return NextResponse.next({ headers: { ...NO_STORE, "Referrer-Policy": "same-origin" } });
    }
    if (mode && (request.method === "GET" || request.method === "HEAD" || (pathname === "/checkout" && request.method === "POST"))) {
      const internal = request.nextUrl.clone();
      internal.pathname = "/catalog-booking";
      internal.searchParams.set("step", pathname === "/checkout" ? "checkout" : "search");
      return NextResponse.rewrite(internal);
    }
  }
  if (pathname === "/api/v1/reservations" &&
      (request.method === "GET" || request.method === "HEAD" || request.method === "OPTIONS")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "BOOKING_PAUSED", message: MESSAGE },
      { status: 503, headers: NO_STORE },
    );
  }

  if (pathname !== "/booking" && pathname !== "/checkout" && pathname !== "/catalog-booking") {
    return NextResponse.next();
  }

  return new NextResponse(request.method === "HEAD" ? null : PAGE, {
    status: 503,
    headers: { ...NO_STORE, "Content-Type": "text/html; charset=utf-8" },
  });
}

export const config = {
  matcher: [
    "/booking",
    "/checkout",
    "/catalog-booking",
    "/api/v1/availability/quote",
    "/api/v1/checkouts",
    "/api/v1/payment/order",
    "/api/v1/reservations/finalize",
    "/api/v1/reservations",
  ],
};
