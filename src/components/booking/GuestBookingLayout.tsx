import { ChevronRight, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { BookingProblem } from "@/lib/standalone-booking-core";

export const bookingPanel = "rounded-2xl border border-[#E7E2D9] bg-white shadow-sm";
export const bookingInput = "block min-w-0 w-full rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] px-3 py-2.5 text-base text-[#1C1917] focus:border-[#8F6B2A] focus:outline-none";
export const bookingLabel = "block text-xs font-semibold uppercase tracking-wider text-[#73541E]";
export const bookingButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#80642F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#73541E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80642F]";
export const bookingMoney = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function GuestBookingLayout({ step, children }: { step: 1 | 2 | 3; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-16 text-[#1C1917]">
      <nav aria-label="Booking progress" className="border-b border-[#E7E2D9] bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 text-xs">
          <ol className="flex items-center gap-2 sm:gap-3">
            {["Select Rooms & Rates", "Guest Details", "Request Status"].map((label, index) => (
              <li key={label} aria-current={step === index + 1 ? "step" : undefined} className="flex items-center gap-1.5 text-[#78716C] aria-[current=step]:font-semibold aria-[current=step]:text-[#73541E]">
                {index > 0 && <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" />}
                <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#E7E2D9]">{index + 1}</span>
                <span>{label}</span>
              </li>
            ))}
          </ol>
          <span className="hidden items-center gap-1.5 text-[#73541E] md:flex"><ShieldCheck aria-hidden="true" size={16} /> Direct booking</span>
        </div>
      </nav>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}

export type GuestBookingSearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function guestBookingQuery(searchParams: GuestBookingSearchParams) {
  const result = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") result.set(name, value);
    else if (value?.length) result.set(name, value[0]);
  }
  return result;
}

export function GuestBookingError({ error }: { error: unknown }) {
  if (!(error instanceof BookingProblem)) console.error("[Guest booking]", error instanceof Error ? error.message : error);
  return (
    <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
      {error instanceof BookingProblem ? error.message : "Room availability could not be loaded. Try again in a moment."}
    </p>
  );
}

export const guestRoomPhotos: Record<string, string> = {
  rt_deluxe_king: "/images/polished/deluxe-king.webp",
  rt_deluxe_twin: "/images/polished/deluxe-twin-wide.webp",
  rt_exec_king: "/images/polished/executive-king-wide.webp",
  rt_exec_twin: "/images/rooms/Executive%20Twin.jpeg",
  rt_suite: "/images/polished/suite-living-wide.webp",
};
