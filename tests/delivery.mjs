import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";

const host = "http://127.0.0.1:3039";
const server = spawn(
  process.execPath,
  [
    "--import",
    "./tests/mock-email.mjs",
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    "3039",
  ],
  {
    env: {
      ...process.env,
      CONTACT_EMAIL: "inbox@example.com",
      RESEND_FROM: "sender@example.com",
      RESEND_API_KEY: "mock-delivery-only",
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  await new Promise((resolve, reject) => {
    server.once("exit", () => reject(new Error("Test server exited")));
    server.stdout.on("data", (data) => {
      if (data.toString().includes("Ready")) resolve();
    });
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  let requests = 0;
  page.on("request", (req) => {
    if (req.url() === host + "/api/enquiry") requests++;
  });
  await page.goto(host + "/#contact");
  assert.ok(!(await page.content()).includes("mock-delivery-only"));
  const form = page.locator("form");
  await form.locator("[name=name]").fill("QA");
  await form.locator("[name=email]").fill("qa@example.com");
  await form.getByText("Branding", { exact: true }).click();
  await form.locator("[name=details]").fill("Simulate failure");
  const button = form.locator("button");
  await button.click();
  await page.getByText(/couldn’t confirm/).waitFor({ timeout: 5000 });
  assert.ok(!(await page.content()).includes("private provider message"));
  await form.locator("[name=details]").fill("Test only");
  await button.click();
  assert.ok(await button.isDisabled());
  await form.evaluate((el) => el.requestSubmit());
  await page.getByText(/accepted for delivery/).waitFor({ timeout: 5000 });
  assert.equal(requests, 2);
  assert.equal(await form.locator("[name=email]").inputValue(), "");
  console.log(
    "Passed mock rejection, recovery, duplicate prevention and provider acceptance.",
  );
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
}
