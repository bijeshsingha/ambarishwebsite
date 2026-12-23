import { after } from "next/server";
import { catalogPaymentOrigin, reconcileCatalogPayment } from "@/lib/catalog-payment";
import { sendInstamojoBookingEmails } from "@/lib/email";
import { verifyInstamojoWebhook } from "@/lib/instamojo";
import { boundedForm } from "@/lib/standalone-booking";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = catalogPaymentOrigin(request);
  if (!origin) return new Response(null, { status: 404 });
  let form: URLSearchParams;
  try { form = await boundedForm(request); }
  catch { return new Response(null, { status: 400 }); }
  if (!verifyInstamojoWebhook(form)) return new Response(null, { status: 401 });
  if (form.get("status") !== "Credit") return new Response(null, { status: 200 });

  try {
    const result = await reconcileCatalogPayment(form.get("payment_request_id") ?? "", form.get("payment_id") ?? "");
    if (result && process.env.NODE_ENV === "production") {
      after(() => sendInstamojoBookingEmails(result.email, origin));
    }
    return new Response(null, { status: 200 });
  } catch {
    console.warn("[Instamojo] Payment webhook could not be reconciled");
    return new Response(null, { status: 503 });
  }
}
