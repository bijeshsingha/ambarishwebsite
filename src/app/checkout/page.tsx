import { randomUUID } from "node:crypto";
import Image from "next/image";
import { ArrowUpRight, Building2, Calendar, LockKeyhole, Users } from "lucide-react";
import {
  bookingButton, bookingInput, bookingLabel, bookingMoney, bookingPanel,
  GuestBookingError, GuestBookingLayout, guestBookingQuery, guestRoomPhotos,
  type GuestBookingSearchParams,
} from "@/components/booking/GuestBookingLayout";
import { HOTEL_INFO, PAY_AT_HOTEL_REQUEST_NOTICE } from "@/data/hotel-info";
import { catalogPrice, catalogStayLink, findBookableRoom, getCatalogPlan, getCatalogStayOffers, readCatalogStay } from "@/lib/catalog-booking";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guest Details | Hotel Ambarish Grand Residency", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: GuestBookingSearchParams }) {
  const query = await guestBookingQuery(searchParams);
  const requestedStay = readCatalogStay(query);
  const roomId = query.get("room") ?? "";
  const promo = (query.get("promo") ?? "").trim().slice(0, 32);
  const changeRoom = catalogStayLink("/booking", requestedStay, { room: roomId, promo });

  try {
    const plan = getCatalogPlan(query.get("plan"));
    const { stay, offers } = await getCatalogStayOffers(requestedStay);
    const room = findBookableRoom(offers, roomId, stay);
    const price = catalogPrice(room, stay, plan, promo);
    const photo = guestRoomPhotos[room.id];
    const fields = {
      checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults,
      children: stay.children, rooms: stay.quantity, room: room.id,
    };
    const charges = [
      { label: "Room charge", paise: price.roomPaise },
      { label: "Extra guests (" + price.extraGuests + ")", paise: price.extraPaise },
      { label: "Breakfast", paise: price.breakfastPaise },
      { label: "Promotion", paise: -price.discountPaise },
      { label: "Estimated tax", paise: price.taxPaise },
    ];

    return (
      <GuestBookingLayout step={2}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-serif text-2xl font-medium sm:text-3xl">Guest Details</h1>
          <a href={changeRoom} className="text-sm font-semibold text-[#73541E] underline underline-offset-4">Change room or dates</a>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <aside className={bookingPanel + " min-w-0 overflow-hidden lg:sticky lg:top-28 lg:col-span-5 lg:col-start-8 lg:row-start-1"} aria-labelledby="summary-title">
            {photo && (
              <div className="relative aspect-[16/7] bg-[#F4EFE6]">
                <Image src={photo} alt={room.name} fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
              </div>
            )}
            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <h2 id="summary-title" className="font-serif text-xl">Your Stay Summary</h2>
                <p className="mt-1 font-semibold text-[#73541E]">{stay.quantity} × {room.name}</p>
              </div>
              <div className="space-y-1.5 text-sm text-[#57534E]">
                <p className="flex items-start gap-2"><Calendar aria-hidden="true" size={16} className="mt-0.5 shrink-0" /> {stay.checkIn} to {stay.checkOut} · {price.nights} {price.nights === 1 ? "night" : "nights"}</p>
                <p className="flex items-start gap-2"><Users aria-hidden="true" size={16} className="mt-0.5 shrink-0" /> {stay.adults} {stay.adults === 1 ? "adult" : "adults"} · {stay.children} {stay.children === 1 ? "child" : "children"}</p>
                <p>Check-in {HOTEL_INFO.checkInTime} · Check-out {HOTEL_INFO.checkOutTime}</p>
              </div>
              <form action="/checkout" method="get" className="space-y-3 border-y border-[#E7E2D9] py-4">
                {Object.entries(fields).map(([name, value]) => <input type="hidden" key={name} name={name} value={value} />)}
                <div className="grid grid-cols-2 gap-3">
                  <label className="min-w-0 space-y-1"><span className={bookingLabel}>Meal plan</span>
                    <select className={bookingInput} name="plan" defaultValue={plan}><option value="EP">Room only</option><option value="CP">With breakfast</option></select>
                  </label>
                  <label className="min-w-0 space-y-1"><span className={bookingLabel}>Promo code</span><input className={bookingInput} name="promo" defaultValue={promo} maxLength={32} /></label>
                </div>
                <button className="rounded-lg border border-[#D5C29F] bg-[#FAF5EB] px-3 py-2 text-sm font-semibold text-[#73541E] hover:bg-[#F4EFE6]" type="submit">Update total</button>
              </form>
              <dl className="space-y-2 text-sm">
                {charges.filter((charge) => charge.paise !== 0 || charge.label === "Estimated tax").map(({ label, paise }) => (
                  <div key={label} className="flex justify-between gap-4"><dt>{label}</dt><dd>{bookingMoney.format(paise / 100)}</dd></div>
                ))}
                <div className="flex justify-between gap-4 border-t border-[#E7E2D9] pt-3 text-lg font-semibold"><dt>Total</dt><dd>{bookingMoney.format(price.totalPaise / 100)}</dd></div>
              </dl>
              <p className="flex items-center gap-1.5 text-sm text-[#57534E]"><LockKeyhole aria-hidden="true" size={14} /> Pay at the hotel after approval</p>
            </div>
          </aside>

          <form action="/checkout" method="post" className="min-w-0 space-y-5 lg:col-span-7 lg:col-start-1 lg:row-start-1">
            {Object.entries({ ...fields, plan, promo, total: price.totalPaise, token: randomUUID() }).map(([name, value]) =>
              <input type="hidden" key={name} name={name} value={value} />
            )}

            <section className={bookingPanel + " space-y-4 p-5 sm:p-7"} aria-labelledby="guest-title">
              <h2 id="guest-title" className="border-b border-[#E7E2D9] pb-3 font-serif text-xl">Primary Guest Information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2"><span className={bookingLabel}>Full name</span><input className={bookingInput} name="name" autoComplete="name" maxLength={120} required /></label>
                <label className="space-y-1"><span className={bookingLabel}>Email address</span><input className={bookingInput} name="email" type="email" autoComplete="email" maxLength={200} required /></label>
                <label className="space-y-1"><span className={bookingLabel}>Mobile number</span><input className={bookingInput} name="phone" type="tel" autoComplete="tel" maxLength={20} required /></label>
                <label className="space-y-1 sm:col-span-2"><span className={bookingLabel}>Special requests (optional)</span><textarea className={bookingInput} name="notes" rows={3} maxLength={500} /></label>
              </div>
            </section>

            <section className={bookingPanel + " space-y-4 p-5 sm:p-7"} aria-labelledby="payment-title">
              <h2 id="payment-title" className="border-b border-[#E7E2D9] pb-3 font-serif text-xl">Payment Method</h2>
              <div className="rounded-xl border border-[#D5C29F] bg-[#FAF5EB] p-4 text-[#443825]">
                <h3 className="flex items-center gap-2 font-semibold"><Building2 aria-hidden="true" size={19} /> Pay at Hotel booking request</h3>
                <p className="mt-1 text-sm leading-relaxed">{PAY_AT_HOTEL_REQUEST_NOTICE} Payment is made at the hotel after approval.</p>
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1 accent-[#80642F]" name="agreed" value="yes" required />
                <span>I agree to the <a href="/policies" className="font-semibold text-[#73541E] underline">hotel booking policies</a>.</span>
              </label>
              <button type="submit" className={bookingButton + " w-full sm:w-auto"}>Send Pay at Hotel request <ArrowUpRight aria-hidden="true" size={16} /></button>
            </section>
          </form>
        </div>
      </GuestBookingLayout>
    );
  } catch (error) {
    return (
      <GuestBookingLayout step={2}>
        <h1 className="mb-4 font-serif text-2xl">Review your booking</h1>
        <GuestBookingError error={error} />
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={changeRoom} className={bookingButton}>Change room or dates</a>
          {promo && <a href={catalogStayLink("/checkout", requestedStay, { room: roomId, plan: query.get("plan") ?? "EP" })} className="self-center text-sm font-semibold text-[#73541E] underline">Review without promo code</a>}
        </div>
      </GuestBookingLayout>
    );
  }
}
