import { randomUUID } from "node:crypto";
import { bookingButton, GuestBookingError, GuestBookingLayout, guestBookingQuery, type GuestBookingSearchParams } from "@/components/booking/GuestBookingLayout";
import { catalogPrice, catalogStayLink, getCatalogPlan, getCatalogStayOffers, readCatalogSelection, readCatalogStay } from "@/lib/catalog-booking";
import { instamojoEnabled } from "@/lib/instamojo";
import CheckoutClient from "./CheckoutClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guest Details | Hotel Ambarish Grand Residency", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: GuestBookingSearchParams }) {
  const query = await guestBookingQuery(searchParams);
  const requestedStay = readCatalogStay(query);
  const promo = (query.get("promo") ?? "").trim().slice(0, 32);
  const planParam = query.get("plan");
  const serialized = query.get("selection");
  const roomQuery: Record<string, string> = serialized === null ? { room: query.get("room") ?? "" } : { selection: serialized };
  const extras = { ...roomQuery, ...(planParam ? { plan: planParam } : {}) };
  const changeRoom = catalogStayLink("/booking", requestedStay, { ...extras, promo });
  try {
    const plan = getCatalogPlan(planParam);
    const selection = readCatalogSelection(query, requestedStay.quantity);
    const { stay, offers, mapDinnerRatePaise } = await getCatalogStayOffers(requestedStay);
    const price = catalogPrice(offers, selection, stay, plan, promo, mapDinnerRatePaise);
    return <GuestBookingLayout step={2}>
      <CheckoutClient stay={stay} plan={plan} promo={promo} price={price} token={randomUUID()}
        changeRoom={changeRoom} mapDinnerRatePaise={mapDinnerRatePaise} onlineAvailable={instamojoEnabled() && price.totalPaise >= 1000} />
    </GuestBookingLayout>;
  } catch (error) {
    return <GuestBookingLayout step={2}>
      <h1 className="mb-4 font-serif text-2xl">Review your booking</h1>
      <GuestBookingError error={error} />
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={changeRoom} className={bookingButton}>Edit rooms</a>
        {promo && <a href={catalogStayLink("/checkout", requestedStay, extras)} className="self-center text-sm font-semibold text-[#73541E] underline">Review without promo code</a>}
      </div>
    </GuestBookingLayout>;
  }
}
