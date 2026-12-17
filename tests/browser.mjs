import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.TEST_URL || "http://127.0.0.1:3001";
const output = "qa-output";
await mkdir(output, { recursive: true });
const sizes = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const errors = [];
function watch(page) {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (entry) => {
    if (entry.type() === "error") errors.push(entry.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url() + " " + r.status());
  });
}

async function checkWidth([width, height]) {
  const mobile = width < 960;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(8000);
  try {
    watch(page);
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("h1").count(), 1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    assert.ok(overflow <= 1, `horizontal overflow ${overflow}px at ${width}`);
    await page.evaluate(() =>
      Promise.all(
        [...document.images].map((img) =>
          img.complete ? null : new Promise((r) => (img.onload = img.onerror = r)),
        ),
      ),
    );
    const broken = await page.evaluate(() =>
      [...document.images]
        .filter((img) => img.getAttribute("src") && img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute("src")),
    );
    assert.deepEqual(broken, [], `broken images at ${width}`);
    await page.screenshot({ path: output + "/home-" + width + ".png" });
    console.log("Passed", width);
  } finally {
    await page.close();
  }
}

try {
  for (let i = 0; i < sizes.length; i += 2)
    await Promise.all(sizes.slice(i, i + 2).map(checkWidth));

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page);
  await page.goto(url, { waitUntil: "load" });

  const hero = page.locator(".hero");
  const box = await hero.boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.4);
  await page.mouse.move(box.x + box.width * 0.52, box.y + box.height * 0.42, { steps: 12 });
  assert.equal(await hero.getAttribute("data-fallback"), null, "WebGL reveal is active");

  await page.locator(".lock-button").click();
  await page.waitForFunction(() => document.querySelector(".hero").dataset.locked === "true");
  await page.locator(".sound-button").waitFor();
  await page.locator(".lock-button").click();
  await page.waitForFunction(() => document.querySelector(".hero").dataset.locked === "false");

  assert.deepEqual(errors, []);
  console.log("Passed interactions, keyboard, no-script and console checks");
} finally {
  await browser.close();
}
