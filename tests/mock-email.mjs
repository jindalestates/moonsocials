// Preload only for the isolated delivery check. Block external traffic in this process.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const original = global.fetch;
global.fetch = async (request, init) => {
  const url = new URL(request.url ?? request);
  if (url.hostname === "127.0.0.1" || url.hostname === "localhost")
    return original(request, init);
  assert.equal(url.href, "https://api.resend.com/emails");
  assert.equal(init.method, "POST");
  const mail = JSON.parse(init.body);
  assert.deepEqual(mail.to, ["inbox@example.com"]);
  assert.equal(mail.from, "sender@example.com");
  assert.equal(mail.reply_to, "qa@example.com");
  assert.equal(
    init.headers["Idempotency-Key"],
    createHash("sha256").update(init.body).digest("hex"),
  );
  assert.ok(mail.text.includes("Service: Branding"));
  assert.ok(!mail.html);
  await new Promise((resolve) => setTimeout(resolve, 250));
  if (mail.text.includes("Simulate failure"))
    return Response.json(
      { error: "private provider message" },
      { status: 500 },
    );
  return Response.json({ id: "test-only" });
};
