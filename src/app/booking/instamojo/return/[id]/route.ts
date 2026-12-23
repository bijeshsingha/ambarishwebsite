import { cookies } from "next/headers";
import { after } from "next/server";
import { catalogPaymentOrigin, getCatalogPayment, reconcileCatalogPayment } from "@/lib/catalog-payment";
import { sendInstamojoBookingEmails } from "@/lib/email";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const url = new URL(request.url);
  const origin = catalogPaymentOrigin(request);
  if (!origin) return new Response(null, { status: 404 });
  const reference = (await params).id;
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
