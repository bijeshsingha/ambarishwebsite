import { randomUUID } from "node:crypto";
import { bookingButton, GuestBookingError, GuestBookingLayout, guestBookingQuery, type GuestBookingSearchParams } from "@/components/booking/GuestBookingLayout";
import { catalogPrice, catalogStayLink, findBookableRoom, getCatalogPlan, getCatalogStayOffers, readCatalogStay } from "@/lib/catalog-booking";
import { instamojoEnabled } from "@/lib/instamojo";
import CheckoutClient from "./CheckoutClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guest Details | Hotel Ambarish Grand Residency", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: GuestBookingSearchParams }) {
  const query = await guestBookingQuery(searchParams);
  const requestedStay = readCatalogStay(query);
  const roomId = query.get("room") ?? "";
  const promo = (query.get("promo") ?? "").trim().slice(0, 32);
  const planParam = query.get("plan");
  const changeRoom = catalogStayLink("/booking", requestedStay, { room: roomId, promo, ...(planParam ? { plan: planParam } : {}) });
  try {
    const plan = getCatalogPlan(planParam);
    const { stay, offers, mapDinnerRatePaise } = await getCatalogStayOffers(requestedStay);
    const room = findBookableRoom(offers, roomId, stay);
    const price = catalogPrice(room, stay, plan, promo, mapDinnerRatePaise);
    return <CheckoutClient room={room} stay={stay} plan={plan} promo={promo} price={price} token={randomUUID()}
      changeRoom={changeRoom} mapDinnerRatePaise={mapDinnerRatePaise} onlineAvailable={instamojoEnabled() && price.totalPaise >= 1000} />;
  } catch (error) {
    return <GuestBookingLayout step={2}>
      <h1 className="mb-4 font-serif text-2xl">Review your booking</h1>
      <GuestBookingError error={error} />
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={changeRoom} className={bookingButton}>Edit rooms</a>
        {promo && <a href={catalogStayLink("/checkout", requestedStay, { room: roomId, ...(planParam ? { plan: planParam } : {}) })} className="self-center text-sm font-semibold text-[#73541E] underline">Review without promo code</a>}
      </div>
    </GuestBookingLayout>;
  }
}
