import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { bookingButton, GuestBookingLayout } from "@/components/booking/GuestBookingLayout";
import { getCatalogReceipt } from "@/lib/catalog-booking";
import { resumeCatalogPayment } from "@/lib/catalog-payment";
import { nightsBetween } from "@/lib/standalone-booking-core";
import CatalogVoucher from "./CatalogVoucher";
import LegacyConfirmation from "./LegacyConfirmation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Booking Status | Hotel Ambarish Grand Residency", robots: { index: false, follow: false } };

export default async function ConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get("amb_guest_receipt")?.value;
  if (!token) return <LegacyConfirmation />;

  const record = await getCatalogReceipt(id, token);
  if (!record) notFound();

  if (["AWAITING_PAYMENT", "PAYMENT_REVIEW", "PAYMENT_FAILED"].includes(record.status)) {
    const pending = record.status === "AWAITING_PAYMENT";
    const review = record.status === "PAYMENT_REVIEW";
    const link = pending ? await resumeCatalogPayment(id, token).catch(() => null) : null;
    return <GuestBookingLayout step={3}>
      <section className="mx-auto max-w-lg space-y-3 rounded-2xl border border-[#E7E2D9] bg-white p-6">
        <h1 className="font-serif text-2xl">{pending ? "Awaiting payment confirmation" : review ? "Payment received · Booking under review" : "Payment could not be started"}</h1>
        <p className="text-sm">Booking reference <strong>{id}</strong></p>
        <p className="text-sm">{pending ? "Your booking will be confirmed when Instamojo verifies your payment." :
          review ? "The hotel will contact you to resolve your payment and booking." : "Open a fresh checkout to try again."}</p>
        <div className="flex flex-wrap items-center gap-3">
          {link && <a className={bookingButton} href={link} rel="noopener noreferrer">Continue to Instamojo</a>}
          {pending ? <a className="text-sm font-semibold underline" href={"/booking/confirmation/" + id}>Refresh status</a> :
            !review && <a className={bookingButton} href="/booking">Return to booking</a>}
        </div>
      </section>
    </GuestBookingLayout>;
  }

  const financial = JSON.parse(record.financial_snapshot_json);
  const phone = record.guest_phone;
  return <CatalogVoucher reservation={{
    bookingReference: id,
    status: record.status,
    checkIn: record.check_in,
    checkOut: record.check_out,
    nights: nightsBetween(record.check_in, record.check_out),
    adults: record.adults,
    children: record.children,
    rooms: record.rooms,
    guestName: record.guest_name,
    guestPhone: phone.slice(0, 3) + "****" + phone.slice(-3),
    guestEmail: record.guest_email,
    companyName: record.company_name ?? undefined,
    guestGstin: record.guest_gstin ?? undefined,
    specialRequests: record.special_requests ?? undefined,
    bookedRooms: JSON.parse(record.booked_rooms_json),
    baseAmount: financial.baseAmount,
    discountAmount: financial.discountAmount,
    taxAmount: financial.taxAmount,
    totalAmount: financial.totalAmount,
    advancePaidPaise: financial.advancePaidPaise,
    promoCode: record.promo_code ?? undefined,
    paymentMethod: record.payment_method,
    paymentId: record.payment_id ?? undefined,
  }} />;
}
