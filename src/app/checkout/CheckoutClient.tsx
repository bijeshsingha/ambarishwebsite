"use client";

import { useState } from "react";
import { ArrowUpRight, Building, Calendar, ChevronRight, CreditCard, Lock, ShieldCheck } from "lucide-react";
import { HOTEL_INFO, PAY_AT_HOTEL_REQUEST_NOTICE } from "@/data/hotel-info";
import { WEBSITE_MEAL_PLANS, WEBSITE_MEAL_PLAN_CODES, type MealPlan } from "@/data/website-meals";
import { formatCurrencyINR } from "@/lib/formatters";
import type { CatalogStay, catalogPrice } from "@/lib/catalog-booking";
import type { WebsiteRoom } from "@/lib/website-room-catalog";

type Props = {
  room: WebsiteRoom;
  stay: CatalogStay;
  price: ReturnType<typeof catalogPrice>;
  plan: MealPlan;
  promo: string;
  token: string;
  changeRoom: string;
  onlineAvailable: boolean;
  mapDinnerRatePaise: number | null;
};

export default function CheckoutClient({ room, stay, price, plan, promo, token, changeRoom, onlineAvailable, mapDinnerRatePaise }: Props) {
  const [paymentMethod, setPaymentMethod] = useState<"INSTAMOJO" | "PAY_AT_HOTEL">("PAY_AT_HOTEL");
  const [selectedPlan, setSelectedPlan] = useState(plan);
  const [wantsGstInvoice, setWantsGstInvoice] = useState(false);
  const [isB2bBooking, setIsB2bBooking] = useState(false);
  const online = paymentMethod === "INSTAMOJO";
  const planChanged = selectedPlan !== plan;
  const fields = { checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults, children: stay.children, rooms: stay.quantity, room: room.id };
  const amount = (paise: number) => formatCurrencyINR(paise / 100, 2);
  const charges = [
    ["Room tariff (" + stay.quantity + " × " + price.nights + "N)", price.roomPaise],
    [price.extraGuests + " extra " + (price.extraGuests === 1 ? "guest" : "guests"), price.extraPaise],
    ...(plan === "MAP" ? [[`Dinner (${stay.adults + stay.children} guests × ${price.nights}N)`, price.dinnerPaise] as const] : []),
    ["Promo discount", -price.discountPaise],
    ["Net taxable base", price.subtotalPaise - price.discountPaise],
    ["GST (" + Math.round(price.taxRate * 100) + "%)", price.taxPaise],
  ] as const;

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24 text-[#1C1917]">
      <nav aria-label="Booking progress" className="border-b border-[#E7E2D9] bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <a href={changeRoom} className="flex items-center gap-1.5 font-semibold text-emerald-800 hover:underline">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100" aria-hidden>✓</span> Rooms Selected
            </a>
            <ChevronRight className="h-4 w-4 text-[#78716C]" aria-hidden="true" />
            <span aria-current="step" className="flex items-center gap-1.5 font-semibold text-[#8F6B2A]">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#8F6B2A] text-white" aria-hidden>2</span> Guest Details
            </span>
            <ChevronRight className="hidden h-4 w-4 text-[#78716C] sm:block" aria-hidden="true" />
            <span className="hidden items-center gap-1.5 text-[#78716C] sm:flex">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#E7E2D9]" aria-hidden>3</span> Booking Status
            </span>
          </div>
          <span className="hidden items-center gap-2 rounded-lg border border-[#DFD5C0] bg-[#FAF5EB] px-3.5 py-1.5 font-semibold text-[#73541E] md:flex">
            <Lock aria-hidden="true" size={14} /> Secure Direct Booking
          </span>
        </div>
      </nav>
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-start-1" aria-labelledby="reservation-summary">
          <div className="space-y-5 rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-sm sm:p-7">
            <div className="flex items-center justify-between gap-2 border-b border-[#E7E2D9] pb-3">
              <h2 id="reservation-summary" className="font-serif text-xl font-medium">Reservation Summary</h2>
              <a href={changeRoom} className="text-xs font-semibold text-[#8F6B2A] hover:underline">Edit Rooms</a>
            </div>
            <div className="space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">Selected Rooms</p>
              <div className="flex justify-between gap-3 rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] p-3">
                <div>
                  <p className="font-serif text-sm font-semibold">{stay.quantity} × {room.name}</p>
                  <p className="mt-0.5 text-[10px] text-[#57534E]">{plan} · {WEBSITE_MEAL_PLANS[plan]}</p>
                </div>
                <div className="shrink-0 text-right text-xs"><strong>{amount(room.nightlyRatePaise)}</strong><p className="text-[10px] text-[#57534E]">per room / night</p></div>
              </div>
            </div>
            <dl className="space-y-2 border-y border-[#E7E2D9] py-3 text-xs">
              <div className="flex justify-between gap-2"><dt>Dates</dt><dd className="text-right font-semibold">{stay.checkIn} to {stay.checkOut}</dd></div>
              <div className="flex justify-between gap-2"><dt>Duration</dt><dd className="font-semibold">{price.nights} {price.nights === 1 ? "Night" : "Nights"}</dd></div>
              <div className="flex justify-between gap-2"><dt>Rooms</dt><dd className="font-semibold">{stay.quantity}</dd></div>
              <div className="flex justify-between gap-2"><dt>Guests</dt><dd className="font-semibold">{stay.adults} {stay.adults === 1 ? "Adult" : "Adults"}{stay.children ? ", " + stay.children + (stay.children === 1 ? " Child" : " Children") : ""}</dd></div>
            </dl>
            <form method="get" action="/checkout" className="space-y-2">
              {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
              <label htmlFor="checkout-plan" className="block text-[10px] font-semibold uppercase text-[#8F6B2A]">Meal plan</label>
              <select id="checkout-plan" name="plan" value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value as MealPlan)}
                className="w-full rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] p-2.5 text-sm">
                {WEBSITE_MEAL_PLAN_CODES.map((code) => <option key={code} value={code} disabled={code === "MAP" && mapDinnerRatePaise === null}>
                  {code} · {WEBSITE_MEAL_PLANS[code]}
                </option>)}
              </select>
              <label htmlFor="checkout-promo" className="block text-[10px] font-semibold uppercase text-[#8F6B2A]">Have a Promo Code?</label>
              <div className="flex gap-1.5">
                <input id="checkout-promo" name="promo" maxLength={32} placeholder="e.g. DIRECT10" defaultValue={promo} className="w-full min-w-0 rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] p-2.5 text-xs font-bold uppercase" />
                <button className="btn-heritage-dark shrink-0 rounded-lg px-3.5 text-xs font-semibold uppercase tracking-wider" type="submit">Update quote</button>
              </div>
            </form>
            <dl aria-label="Price breakdown" className="space-y-2 border-t border-[#E7E2D9] pt-2 text-xs">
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
        <form action="/checkout" method="post" className="min-w-0 space-y-6 lg:col-span-7 lg:col-start-1 lg:row-start-1">
          {Object.entries({ ...fields, plan, promo, total: price.totalPaise, token, voucher: "full" }).map(([name, value]) =>
            <input key={name} type="hidden" name={name} value={value} />
          )}
          {/* 1. Primary Guest Details */}
            <div className="bg-[#FFFFFF] p-6 sm:p-8 rounded-2xl border border-[#E7E2D9] shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-[#E7E2D9] pb-3">
                <h3 className="font-serif text-xl font-medium text-[#1C1917]">
                  1. Primary Guest Information
                </h3>
                <span className="text-[11px] text-[#78716C]">
                  * Required for hotel check-in
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="guest-name" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                    Full Name (As on Photo ID) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    id="guest-name" name="name" autoComplete="name" maxLength={120}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A] uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="guest-email" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. guest@email.com"
                    id="guest-email" name="email" autoComplete="email" maxLength={200}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="guest-phone" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    id="guest-phone" name="phone" autoComplete="tel" maxLength={20}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A]"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="guest-city" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                    City of Residence
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. GUWAHATI"
                    id="guest-city" name="city" autoComplete="address-level2" maxLength={80}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A] uppercase"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="guest-state" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ASSAM"
                    id="guest-state" name="state" autoComplete="address-level1" maxLength={80}
                    className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-semibold text-[#1C1917] focus:outline-none focus:border-[#8F6B2A] uppercase"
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
            </div>

            {/* 2. Special Requests */}
            <div className="bg-[#FFFFFF] p-6 sm:p-8 rounded-2xl border border-[#E7E2D9] shadow-sm space-y-4">
              <h3 className="font-serif text-xl font-medium text-[#1C1917] border-b border-[#E7E2D9] pb-3">
                2. Special Requests &amp; Arrival Notes
              </h3>
              <div className="space-y-2 text-xs">
                <label htmlFor="guest-notes" className="block text-[10px] font-semibold uppercase tracking-wider text-[#8F6B2A]">
                  Estimated Arrival Time or Requests
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Free 5 AM Early Check-in requested, quiet room on higher floor, train arrival time..."
                  id="guest-notes" name="notes" autoComplete="off" maxLength={500}
                  className="w-full p-3 rounded-lg bg-[#FAF8F5] border border-[#E7E2D9] text-xs font-normal text-[#1C1917] focus:outline-none focus:border-[#8F6B2A]"
                />
                <p className="text-[11px] text-[#78716C]">
                  Special requests are subject to availability upon check-in. Our 24/7 reception desk will note your preferences.
                </p>
              </div>
            </div>
<section className="space-y-5 rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-sm sm:p-8" aria-labelledby="payment-heading">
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
    </div>
  );
}
