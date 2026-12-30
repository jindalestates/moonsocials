import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEnquiry, formatBrief } from "../lib/enquiry.ts";
import { createLimiter } from "../lib/limits.ts";

const base = {
  name: "  Jo Smith ",
  email: "jo@example.com",
  details: "Creative direction\nfor a launch.",
};
const parse = (extra) => parseEnquiry({ ...base, ...extra }, ["Branding"]);

test("normalizes the contact fields and accepts a minimal brief", () => {
  const data = parse({});
  assert.equal(data.name, "Jo Smith");
  assert.equal(
    formatBrief(data),
    "From: Jo Smith <jo@example.com>\n\n" + base.details,
  );
});
test("keeps optional information when supplied", () => {
  const data = parse({ brand: "Example", budget: "10k", service: "Branding" });
  assert.ok(
    formatBrief(data).includes(
      "Brand: Example\nService: Branding\nBudget: 10k",
    ),
  );
});
test("accepts an optional phone number in any country's format", () => {
  for (const phone of ["+91 96192 20522", "(022) 2345-6789", "9619220522"])
    assert.ok(formatBrief(parse({ phone })).includes("\nPhone: " + phone + "\n"));
  for (const phone of ["12345", "call me", "+91 96192 20522 x"]) assert.equal(parse({ phone }), null);
});
test("rejects malformed data, empty fields, header injection and spam", () => {
  for (const extra of [
    { name: " " },
    { name: 23 },
    { name: "A\nB" },
    { email: "a@b" },
    { email: "a@b.c\r\nBcc: a@b.c" },
    { email: "a@b.c,c@d.e" },
    { details: "  " },
    { details: "x".repeat(3001) },
    { budget: [] },
    { service: "Other" },
    { website: "filled" },
  ])
    assert.equal(parse(extra), null);
  assert.equal(parseEnquiry(null, []), null);
});
test("keeps SQL-like text as plain text and refuses hidden characters", () => {
  const attack = "Robert'); DROP TABLE clients;-- OR '1'='1";
  const data = parse({ name: "Aoife O'Brien", brand: attack, details: attack });
  assert.equal(data.name, "Aoife O'Brien");
  assert.equal(data.details, attack);
  assert.equal(parse({ details: "One\r\n\tTwo" }).details, "One\r\n\tTwo");
  for (const extra of [
    { name: "Jo <boss@example.com>" },
    { brand: "<script>" },
    { name: "Jo\u2028Bcc: x" },
    { name: "Jo\u202Egpj.exe" },
    { brand: "A\tB" },
    { details: "bell\u0007" },
    { details: "nul\u0000" },
    { name: { $ne: null } },
  ])
    assert.equal(parse(extra), null, JSON.stringify(extra));
});
test("request limits are isolated and reset per window", () => {
  const allow = createLimiter(2, 1000);
  assert.ok(allow("one", 0));
  assert.ok(allow("one", 0));
  assert.equal(allow("one", 999), false);
  assert.ok(allow("two", 999));
  assert.ok(allow("one", 1000));
});
