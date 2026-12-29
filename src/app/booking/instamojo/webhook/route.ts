import { after } from "next/server";
import { deliverAdvanceOutcome, reconcileBookingAdvance } from "@/lib/catalog-advance";
import { catalogPaymentOrigin, reconcileCatalogPayment } from "@/lib/catalog-payment";
import { sendInstamojoBookingEmails } from "@/lib/email";
import { verifyInstamojoWebhook } from "@/lib/instamojo";
import { boundedForm } from "@/lib/standalone-booking";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const origin = catalogPaymentOrigin(request);
  if (!origin) return new Response(null, { status: 404 });
  let form: URLSearchParams;
  try { form = await boundedForm(request); }
  catch { return new Response(null, { status: 400 }); }
  if (!verifyInstamojoWebhook(form)) return new Response(null, { status: 401 });
  if (form.get("status") !== "Credit") return new Response(null, { status: 200 });

  try {
    const requestId = form.get("payment_request_id") ?? "";
    const paymentId = form.get("payment_id") ?? "";
    const advance = await reconcileBookingAdvance(requestId, paymentId);
    if (advance) {
      if (advance === "PENDING") return new Response(null, { status: 503 });
      if (process.env.NODE_ENV === "production") await deliverAdvanceOutcome(requestId, origin);
      return new Response(null, { status: 200 });
    }
    const result = await reconcileCatalogPayment(requestId, paymentId);
    if (result && process.env.NODE_ENV === "production") {
      after(() => sendInstamojoBookingEmails(result.email, origin));
    }
    return new Response(null, { status: 200 });
  } catch {
    console.warn("[Instamojo] Payment webhook could not be reconciled");
    return new Response(null, { status: 503 });
  }
}
