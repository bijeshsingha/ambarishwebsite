import { createHmac, timingSafeEqual } from "node:crypto";

export const INSTAMOJO_LINK_TTL_MS = 7 * 60_000;
export const INSTAMOJO_HOLD_TTL_MS = 27 * 60_000;

type InstamojoPayment = { payment_id: string; status: string; amount: string; currency?: string };
export type InstamojoRequest = {
  id: string; amount: string; longurl: string; expires_at?: string | null; payments?: InstamojoPayment[];
};

function provider() {
  const apiKey = process.env.INSTAMOJO_API_KEY?.trim();
  const token = process.env.INSTAMOJO_AUTH_TOKEN?.trim();
  const salt = process.env.INSTAMOJO_PRIVATE_SALT?.trim();
  if (!apiKey || !token || !salt) return null;
  const live = process.env.NODE_ENV === "production" && process.env.INSTAMOJO_ENV === "live";
  if (live) return { origin: "https://www.instamojo.com", apiKey, token, salt };
  if (process.env.NODE_ENV === "development" && process.env.AMBARISH_BOOKING_PREVIEW === "true") {
    const testOrigin = process.env.AMBARISH_INSTAMOJO_TEST_ORIGIN;
    if (testOrigin && /^http:\/\/127\.0\.0\.1:\d+$/.test(testOrigin)) return { origin: testOrigin, apiKey, token, salt };
  }
  return null;
}

export function instamojoEnabled() {
  return process.env.AMBARISH_INSTAMOJO_BOOKING === "true" && provider() !== null;
}

async function paymentRequest(path: string, body?: URLSearchParams) {
  const config = provider();
  if (!config) throw new Error("Instamojo is unavailable");
  const response = await fetch(`${config.origin}/api/1.1/payment-requests/${path}`, {
    method: body ? "POST" : "GET",
    body,
    headers: { "X-Api-Key": config.apiKey, "X-Auth-Token": config.token, Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) throw new Error(`Instamojo request failed with HTTP ${response.status}`);
  return result.payment_request as InstamojoRequest | undefined;
}

export async function createInstamojoRequest(input: {
  reference: string; totalPaise: number; guestName: string; guestEmail: string;
  expiresAt: number; redirectUrl: string; webhookUrl: string;
}) {
  const form = new URLSearchParams({
    purpose: `Hotel booking ${input.reference}`.slice(0, 30),
    amount: (input.totalPaise / 100).toFixed(2),
    buyer_name: input.guestName.slice(0, 100),
    email: input.guestEmail,
    redirect_url: input.redirectUrl,
    webhook: input.webhookUrl,
    expires_at: new Date(input.expiresAt).toISOString(),
    allow_repeated_payments: "False",
    send_email: "False",
    send_sms: "False",
  });
  return paymentRequest("", form);
}

export async function fetchInstamojoRequest(requestId: string) {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(requestId)) return undefined;
  const order = await paymentRequest(`${requestId}/`);
  return order?.id === requestId ? order : undefined;
}

export async function disableInstamojoRequest(requestId: string) {
  if (/^[A-Za-z0-9-]{8,80}$/.test(requestId)) await paymentRequest(`${requestId}/disable/`, new URLSearchParams());
}

export function safeInstamojoLink(url: string) {
  try {
    const link = new URL(url);
    if (link.origin === provider()?.origin && !link.username && !link.password) return link.href;
    if (process.env.NODE_ENV === "production" && link.origin === "https://imjo.in" && !link.username && !link.password) return link.href;
  } catch {}
  return null;
}

export function verifyInstamojoWebhook(form: URLSearchParams) {
  const config = provider();
  const mac = form.get("mac")?.trim();
  if (!config || !mac || !/^[a-f\d]{40}$/i.test(mac) || new Set(form.keys()).size !== form.size) return false;
  const keys = [...form.keys()].filter((key) => key !== "mac").sort();
  const message = keys.map((key) => form.get(key) ?? "").join("|");
  const expected = createHmac("sha1", config.salt).update(message).digest();
  return timingSafeEqual(expected, Buffer.from(mac, "hex"));
}

export function instamojoAmountPaise(amount: unknown) {
  const parts = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(String(amount ?? ""));
  return parts ? Number(parts[1]) * 100 + Number((parts[2] ?? "").padEnd(2, "0")) : -1;
}
