"use client";

import { useState } from "react";
import { ArrowUpRight, Building, Calendar, CreditCard, ShieldCheck } from "lucide-react";
import { HOTEL_INFO, PAY_AT_HOTEL_REQUEST_NOTICE } from "@/data/hotel-info";
import { WEBSITE_MEAL_PLANS, WEBSITE_MEAL_PLAN_CODES, type MealPlan } from "@/data/website-meals";
import { formatCurrencyINR } from "@/lib/formatters";
import type { CatalogStay, catalogPrice } from "@/lib/catalog-booking";
import { bookingInput, bookingLabel, bookingPanel } from "@/components/booking/booking-styles";

type Props = {
  stay: CatalogStay;
  price: ReturnType<typeof catalogPrice>;
  plan: MealPlan;
  promo: string;
  token: string;
  changeRoom: string;
  onlineAvailable: boolean;
  mapDinnerRatePaise: number | null;
};

export default function CheckoutClient({ stay, price, plan, promo, token, changeRoom, onlineAvailable, mapDinnerRatePaise }: Props) {
  const [paymentMethod, setPaymentMethod] = useState<"INSTAMOJO" | "PAY_AT_HOTEL">("PAY_AT_HOTEL");
  const [selectedPlan, setSelectedPlan] = useState(plan);
  const [wantsGstInvoice, setWantsGstInvoice] = useState(false);
  const [isB2bBooking, setIsB2bBooking] = useState(false);
  const online = paymentMethod === "INSTAMOJO";
  const planChanged = selectedPlan !== plan;
  const fields = {
    checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults, children: stay.children, rooms: price.quantity,
    selection: price.lines.map(({ room, quantity }) => `${room.id}:${quantity}`).join(","),
  };
  const amount = (paise: number) => formatCurrencyINR(paise / 100, 2);
  const charges = [
    ["Room charges", price.roomPaise],
    [price.extraGuests + " extra " + (price.extraGuests === 1 ? "guest" : "guests"), price.extraPaise],
    ...(plan === "MAP" ? [[`Dinner (${stay.adults + stay.children} guests × ${price.nights}N)`, price.dinnerPaise] as const] : []),
    ["Promo discount", -price.discountPaise],
    ["GST", price.taxPaise],
  ] as const;

  return (
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)] lg:gap-7">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1" aria-labelledby="reservation-summary">
          <div className={bookingPanel + " space-y-4 p-5 sm:p-6"}>
            <div className="flex min-h-9 items-start justify-between gap-3 border-b border-[#E7E2D9] pb-3">
              <h2 id="reservation-summary" className="font-serif text-lg font-medium sm:text-xl">Reservation Summary</h2>
              <a href={changeRoom} className="shrink-0 pt-0.5 text-sm font-semibold text-[#73541E] hover:underline">Edit rooms</a>
            </div>
            <ul aria-label="Selected rooms" className="divide-y divide-[#E7E2D9] rounded-lg border border-[#E7E2D9] bg-[#FAF8F5]">
              {price.lines.map(({ room, quantity }) => (
                <li key={room.id} className="flex items-baseline justify-between gap-3 px-3 py-2.5">
                  <p className="text-sm font-semibold">{quantity} × {room.name}</p>
                  <p className="shrink-0 text-right text-xs"><strong>{amount(room.nightlyRatePaise * quantity)}</strong> / night</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-b border-[#E7E2D9] pb-3 text-sm">
              <div className="flex justify-between gap-2"><dt>Dates</dt><dd className="text-right font-semibold">{stay.checkIn} to {stay.checkOut}</dd></div>
              <div className="flex justify-between gap-2"><dt>Duration</dt><dd className="font-semibold">{price.nights} {price.nights === 1 ? "Night" : "Nights"}</dd></div>
              <div className="flex justify-between gap-2"><dt>Rooms</dt><dd className="font-semibold">{price.quantity}</dd></div>
              <div className="flex justify-between gap-2"><dt>Guests</dt><dd className="font-semibold">{stay.adults} {stay.adults === 1 ? "Adult" : "Adults"}{stay.children ? ", " + stay.children + (stay.children === 1 ? " Child" : " Children") : ""}</dd></div>
            </dl>
            <form method="get" action="/checkout" className="space-y-2">
              {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
              <label htmlFor="checkout-plan" className={bookingLabel}>Meal plan for all rooms</label>
              <select id="checkout-plan" name="plan" value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value as MealPlan)}
                className={bookingInput + " text-sm"}>
                {WEBSITE_MEAL_PLAN_CODES.map((code) => <option key={code} value={code} disabled={code === "MAP" && mapDinnerRatePaise === null}>
                  {code} · {WEBSITE_MEAL_PLANS[code]}
                </option>)}
              </select>
              <label htmlFor="checkout-promo" className={bookingLabel}>Promo code</label>
              <div className="flex gap-2">
                <input id="checkout-promo" name="promo" maxLength={32} placeholder="e.g. DIRECT10" defaultValue={promo} className="w-full min-w-0 rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] p-2.5 text-xs font-bold uppercase" />
                <button className="btn-heritage-dark shrink-0 rounded-lg px-3.5 text-xs font-semibold uppercase tracking-wider" type="submit">Update quote</button>
              </div>
            </form>
            <dl aria-label="Price breakdown" className="space-y-2 border-t border-[#E7E2D9] pt-3 text-sm">
              {plan !== "EP" && <div className="flex justify-between gap-3 text-emerald-800"><dt>Complimentary breakfast</dt><dd className="font-semibold">Included</dd></div>}
              {charges.filter(([name, value]) => value || name.startsWith("GST") || name.startsWith("Dinner")).map(([name, value]) => (
                <div key={name} className="flex justify-between gap-3"><dt>{name}</dt><dd className="font-semibold">{amount(value)}</dd></div>
              ))}
              <div className="flex items-baseline justify-between gap-3 border-t border-[#E7E2D9] pt-3">
                <dt className="font-semibold uppercase">Total payable</dt>
                <dd className="font-serif text-2xl font-semibold text-[#8F6B2A] sm:text-3xl">{amount(price.totalPaise)}</dd>
              </div>
            </dl>
            <div className="rounded-xl border border-[#DFD5C0] bg-[#FAF5EB] p-3.5 text-[11px] text-[#44403C]">
              <p className="flex items-center gap-2 font-semibold text-[#73541E]"><Calendar size={15} aria-hidden="true" /> Hotel check-in</p>
              <p className="mt-1">Check-in {HOTEL_INFO.checkInTime} · Check-out {HOTEL_INFO.checkOutTime}</p>
            </div>
          </div>
        </aside>
        <form action="/checkout" method="post" className="grid min-w-0 gap-5 lg:col-start-1 lg:row-start-1">
          {Object.entries({ ...fields, plan, promo, total: price.totalPaise, token, voucher: "full" }).map(([name, value]) =>
            <input key={name} type="hidden" name={name} value={value} />
          )}
          {/* 1. Primary Guest Details */}
            <section className={bookingPanel + " space-y-5 p-5 sm:p-6"} aria-labelledby="guest-details-heading">
              <div className="flex min-h-9 flex-wrap items-start justify-between gap-2 border-b border-[#E7E2D9] pb-3">
                <h1 id="guest-details-heading" className="font-serif text-xl font-medium text-[#1C1917]">
                  1. Primary Guest Information
                </h1>
                <span className="pt-0.5 text-xs text-[#57534E]">
                  * Required for hotel check-in
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="guest-name" className={bookingLabel}>
                    Full Name (As on Photo ID) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    id="guest-name" name="name" autoComplete="name" maxLength={120}
                    className={bookingInput}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="guest-email" className={bookingLabel}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. guest@email.com"
                    id="guest-email" name="email" autoComplete="email" maxLength={200}
                    className={bookingInput}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="guest-phone" className={bookingLabel}>
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    id="guest-phone" name="phone" autoComplete="tel" maxLength={20}
                    className={bookingInput}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="guest-city" className={bookingLabel}>
                    City of Residence
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Guwahati"
                    id="guest-city" name="city" autoComplete="address-level2" maxLength={80}
                    className={bookingInput}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="guest-state" className={bookingLabel}>
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Assam"
                    id="guest-state" name="state" autoComplete="address-level1" maxLength={80}
                    className={bookingInput}
                  />
                </div>
              </div>

              {/* Optional GST Invoice / B2B */}
              <div className="pt-3 border-t border-[#E7E2D9] space-y-4">
                <div className="space-y-3">
                  <label className="flex items-center space-x-2.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={wantsGstInvoice && !isB2bBooking}
                      onChange={(e) => {
                        setWantsGstInvoice(e.target.checked);
                        if (e.target.checked) setIsB2bBooking(false);
                      }}
                      className="w-4 h-4 rounded text-[#8F6B2A] focus:ring-[#8F6B2A]"
                    />
                    <span className="text-[#44403C] font-medium">
                      I need a GST tax invoice for Input Tax Credit (Optional)
                    </span>
                  </label>

                  <label className="flex items-center space-x-2.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      name="corporate" value="yes" checked={isB2bBooking}
                      onChange={(e) => {
                        setIsB2bBooking(e.target.checked);
                        if (e.target.checked) setWantsGstInvoice(false);
                      }}
                      className="w-4 h-4 rounded text-[#8F6B2A] focus:ring-[#8F6B2A]"
                    />
                    <span className="text-[#44403C] font-medium">
                      Booking on behalf of Company / Travel Agency (B2B)
                    </span>
                  </label>
                </div>

                {(wantsGstInvoice || isB2bBooking) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs animate-fade-in">
                    <div className="space-y-1">
                      <label htmlFor="guest-company" className="text-[10px] uppercase font-semibold text-[#78716C]">
                        Company / Business Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Company name"
                        id="guest-company" name="company" autoComplete="organization" maxLength={120}
                        className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] uppercase"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="guest-gstin" className="text-[10px] uppercase font-semibold text-[#78716C]">
                        15-Digit GSTIN
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 18AAAAA0000A1Z5"
                        id="guest-gstin" name="gstin" autoComplete="off" maxLength={15}
                        className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] uppercase"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 2. Special Requests */}
            <section className={bookingPanel + " space-y-4 p-5 sm:p-6"}>
              <h2 className="font-serif text-xl font-medium text-[#1C1917] border-b border-[#E7E2D9] pb-3">
                2. Special Requests &amp; Arrival Notes
              </h2>
              <div className="space-y-2 text-xs">
                <label htmlFor="guest-notes" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                  Estimated Arrival Time or Requests
                </label>
                <textarea
                  rows={3}
                  placeholder="Estimated arrival time or room preferences"
                  id="guest-notes" name="notes" autoComplete="off" maxLength={500}
                  className="w-full p-3 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-normal text-[#1C1917] focus:outline-none focus:border-[#8F6B2A]"
                />
                <p className="text-[11px] text-[#78716C]">
                  Special requests are subject to availability upon check-in. Our 24/7 reception desk will note your preferences.
                </p>
              </div>
            </section>

          <section className={bookingPanel + " space-y-5 p-5 sm:p-6"} aria-labelledby="payment-heading">
            <h2 id="payment-heading" className="border-b border-[#E7E2D9] pb-3 font-serif text-xl font-medium">3. Payment Method</h2>
            <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <legend className="sr-only">Select payment method</legend>
              <label className={"block rounded-xl border-2 p-4 " + (online ? "border-[#8F6B2A] bg-[#FAF5EB]" : "border-[#E7E2D9] bg-[#FAF8F5]")}>
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <input type="radio" name="payment" value="INSTAMOJO" checked={online} disabled={!onlineAvailable} onChange={() => setPaymentMethod("INSTAMOJO")} className="accent-[#80642F]" />
                  <CreditCard size={16} aria-hidden="true" className="shrink-0 text-[#8F6B2A]" /> Pay Online (Instamojo)
                </span>
                <span className="mt-2 block text-[11px] text-[#57534E]">{onlineAvailable ? "Booking confirmed after payment is verified." : "Online payments are temporarily unavailable."}</span>
              </label>
              <label className={"block rounded-xl border-2 p-4 " + (!online ? "border-[#8F6B2A] bg-[#FAF5EB]" : "border-[#E7E2D9] bg-[#FAF8F5]")}>
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <input type="radio" name="payment" value="PAY_AT_HOTEL" checked={!online} onChange={() => setPaymentMethod("PAY_AT_HOTEL")} className="accent-[#80642F]" />
                  <Building size={16} aria-hidden="true" className="shrink-0 text-[#8F6B2A]" /> Pay at Hotel
                </span>
                <span className="mt-2 block text-[11px] text-[#57534E]">Send a booking request with no upfront payment.</span>
              </label>
            </fieldset>
            <p className="flex items-start gap-2 text-sm text-[#443825]"><ShieldCheck aria-hidden="true" size={16} className="mt-0.5 shrink-0" /> {online ? "Complete payment on Instamojo. We’ll confirm your booking once the payment is verified." : PAY_AT_HOTEL_REQUEST_NOTICE}</p>
            <label className="flex items-start gap-2.5 text-xs leading-relaxed">
              <input type="checkbox" name="agreed" value="yes" required className="mt-0.5 accent-[#80642F]" />
              <span>I agree to the <a href="/policies" className="underline">hotel booking policies</a>.</span>
            </label>
            {planChanged && <p className="text-sm text-[#73541E]" role="status">Update your quote to apply the selected meal plan.</p>}
            <button type="submit" disabled={planChanged} className="btn-heritage-primary flex w-full items-center justify-center gap-2 rounded-lg py-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50">
              {online ? "Continue to Instamojo" : "Send Pay at Hotel request"} · {amount(price.totalPaise)} <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </section>
        </form>
      </div>
  );
}
