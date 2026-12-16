import { createHash } from "node:crypto";
import { deliveryConfig } from "@/lib/config";
import { formatBrief, parseEnquiry } from "@/lib/enquiry";
import { services } from "@/lib/content";
import { createLimiter } from "@/lib/limits";

const allow = createLimiter(5, 60_000);
const failure = (status: number) => Response.json({ ok: false }, { status });
const maxBody = 20_000;

export async function POST(request: Request) {
  const { headers } = request;
  const origin = headers.get("origin");
  const host = headers.get("host");
  if (
    !host ||
    !origin ||
    !["https://" + host, "http://" + host].includes(origin)
  )
    return failure(403);
  if (headers.get("content-type")?.split(";")[0] !== "application/json")
    return failure(415);
  const source =
    process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for") : null;
  if (!allow(source ?? "local")) return failure(429);
  if (Number(headers.get("content-length")) > maxBody) return failure(413);

  let payload: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return failure(400);
    const bytes = new Uint8Array(maxBody);
    let used = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.length + used > maxBody) {
        await reader.cancel();
        return failure(413);
      }
      bytes.set(value, used);
      used += value.length;
    }
    payload = JSON.parse(new TextDecoder().decode(bytes.subarray(0, used)));
  } catch {
    return failure(400);
  }
  const enquiry = parseEnquiry(
    payload,
    services.map((s) => s.title),
  );
  if (!enquiry) return failure(422);
  const { publicEmail, from, key, enabled } = deliveryConfig();
  if (!enabled) return failure(503);
  const mail = JSON.stringify({
    from,
    to: [publicEmail],
    reply_to: enquiry.email,
    subject: "New Moon Socials project enquiry",
    text: formatBrief(enquiry),
  });
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(9000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
        "Idempotency-Key": createHash("sha256").update(mail).digest("hex"),
      },
      body: mail,
    });
    if (!result.ok || !(await result.json()).id) return failure(502);
    return Response.json({ ok: true });
  } catch {
    return failure(502);
  }
}
