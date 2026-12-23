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
  args: ["--enable-unsafe-swiftshader"],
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
    assert.equal(await page.locator("#work video").count(), 6);
    await page.locator("#work").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    assert.ok(await page.locator("#work video").evaluateAll((videos) => videos.every((v) => v.paused)));
    assert.equal(await page.locator(".moon-host").getAttribute("inert"), null);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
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

  const page = await browser.newPage({ viewport: { width: 1080, height: 640 } });
  watch(page);
  await page.goto(url, { waitUntil: "load" });

  await page.waitForFunction(() => sessionStorage.getItem("moon-intro") && !document.documentElement.dataset.intro);
  const moon = page.locator(".moon-host");
  await moon.locator("canvas").waitFor();
  const home = await moon.boundingBox();
  const jump = (target) => target.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  for (const id of ["#about", "#services"]) {
    await jump(page.locator(id));
    await page.waitForFunction((id) => document.querySelector(id).style.getPropertyValue("--reveal") === "1", id);
    assert.ok((await moon.boundingBox()).x < home.x);
  }
  await page.locator(".service-list button").first().click();
  await page.locator(".service-detail[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".service-detail").waitFor({ state: "hidden" });
  // Restore neutral pointer parallax before comparing with the opening frame.
  await page.mouse.move(540, 320);

  const stops = page.locator("#work article");
  for (const i of [0, 1, 2, 3, 4, 5, 0]) {
    await jump(stops.nth(i));
    await page.waitForFunction((index) => {
      const moon = document.querySelector(".moon-host");
      const videos = [...document.querySelectorAll("#work video")];
      return moon.inert && Number(moon.style.getPropertyValue("--focus")) > 0.99
        && videos.every((v, i) => i === index ? !v.paused && v.readyState >= 2 : v.paused);
    }, i);
    const { x, y } = await moon.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + parseFloat(el.style.getPropertyValue("--crater-y")) };
    });
    assert.ok(Math.abs(x - 540) < 2 && y > 490 && y < 640, `crater ${i + 1} at bottom centre`);
    const video = await stops.nth(i).locator("video").boundingBox();
    assert.ok(video.y + video.height < y - 36, "the reel clears the crater");
  }
  await page.mouse.wheel(0, 480);
  await page.waitForFunction(() => Math.abs(document.querySelectorAll("#work article")[1].getBoundingClientRect().top) < 2);
  await page.waitForFunction(() => !document.documentElement.classList.contains("lenis-locked"));
  await page.keyboard.press("PageUp");
  await page.waitForFunction(() => Math.abs(document.querySelector("#work").getBoundingClientRect().top) < 2);
  await page.waitForFunction(() => !document.documentElement.classList.contains("lenis-locked"));
  await jump(page.locator("#main"));
  await page.waitForFunction(() => !document.querySelector(".moon-float").style.translate);
  assert.equal(await moon.getAttribute("inert"), null);
  const returned = await moon.boundingBox();
  assert.ok(Math.abs(returned.x - home.x) < 1 && Math.abs(returned.y - home.y) < 1,
    `moon returned to ${returned.x},${returned.y} from ${home.x},${home.y}`);

  assert.deepEqual(errors, []);
  console.log("Passed intro, services, crater tour, playback, return and console checks");
} finally {
  await browser.close();
}
