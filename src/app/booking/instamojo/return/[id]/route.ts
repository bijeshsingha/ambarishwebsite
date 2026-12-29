import { cookies } from "next/headers";
import { after } from "next/server";
import { deliverAdvanceOutcome, reconcileBookingAdvance } from "@/lib/catalog-advance";
import { catalogPaymentOrigin, getCatalogPayment, reconcileCatalogPayment } from "@/lib/catalog-payment";
import { sendInstamojoBookingEmails } from "@/lib/email";
import { page } from "@/lib/standalone-booking";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const url = new URL(request.url);
  const origin = catalogPaymentOrigin(request);
  if (!origin) return new Response(null, { status: 404 });
  const reference = (await params).id;
  if (reference.endsWith("-advance")) {
    const requestId = url.searchParams.get("payment_request_id") ?? "";
    try {
      const result = await reconcileBookingAdvance(requestId, url.searchParams.get("payment_id") ?? "", reference.slice(0, -8));
      if (result === "CAPTURED" || result === "REVIEW") {
        if (process.env.NODE_ENV === "production") after(async () => {
          try { await deliverAdvanceOutcome(requestId, origin); }
          catch { console.warn("[Instamojo] Advance email delivery needs a retry"); }
        });
        return result === "CAPTURED"
          ? page("Advance received", "<p>Your booking is confirmed. Check your email for the voucher and the balance due at check-in.</p>")
          : page("Payment under review", "<p>The front desk will contact you about your payment and booking.</p>");
      }
    } catch {
      console.warn("[Instamojo] Advance return could not be reconciled immediately");
    }
    return page("Checking your payment", "<p>We’ll email your voucher once Instamojo verifies the payment. If you already paid, please wait for that email.</p>");
  }
  const token = (await cookies()).get("amb_checkout_token")?.value ?? "";
  const local = await getCatalogPayment(reference, token);
  if (!local) return new Response(null, { status: 303, headers: { Location: "/booking", "Cache-Control": "no-store" } });

  if (local.requestId && local.requestId === url.searchParams.get("payment_request_id") && local.status === "AWAITING_PAYMENT") {
    try {
      const result = await reconcileCatalogPayment(local.requestId, url.searchParams.get("payment_id") ?? "");
      if (result && process.env.NODE_ENV === "production") {
        after(() => sendInstamojoBookingEmails(result.email, origin));
      }
    } catch {
      console.warn("[Instamojo] Payment return could not be reconciled immediately");
    }
  }
  const location = `/booking/confirmation/${reference}`;
  return new Response(null, { status: 303, headers: {
    Location: location,
    "Cache-Control": "no-store",
    "Set-Cookie": `amb_guest_receipt=${token}; Path=${location}; HttpOnly; SameSite=Lax; Max-Age=2592000${url.protocol === "https:" ? "; Secure" : ""}`,
  } });
}
