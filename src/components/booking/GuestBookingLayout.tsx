import { ChevronRight, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { BookingProblem } from "@/lib/standalone-booking-core";

export { bookingButton, bookingInput, bookingLabel, bookingMoney, bookingPanel } from "./booking-styles";

export function GuestBookingLayout({ step, children }: { step: 1 | 2 | 3; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-16 text-[#1C1917]">
      <nav aria-label="Booking progress" className="border-b border-[#E7E2D9] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 text-xs sm:px-6 lg:px-8">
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
