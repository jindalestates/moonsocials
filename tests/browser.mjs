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
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator("#work video").count(), 6);
    await page.locator("#work").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await page.locator(".reel-universe").waitFor({ state: "visible" });
    assert.ok(await page.locator("#work video").evaluateAll((videos) => videos.every((v) => v.paused)));
    assert.equal(await page.locator(".moon-host").getAttribute("inert"), null);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    assert.ok(overflow <= 1, `horizontal overflow ${overflow}px at ${width}`);
    await page.evaluate(async () => {
      const images = [...document.images];
      await Promise.all(images.map(async (image) => {
        image.loading = "eager";
        try {
          await image.decode();
        } catch {
          // The broken-image assertion below reports decode failures.
        }
      }));
    });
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

  await page.waitForFunction(() => document.documentElement.dataset.intro === "playing");
  assert.equal(await page.locator(".hero-copy").evaluate(el => getComputedStyle(el).visibility), "hidden");
  await page.waitForFunction(() => sessionStorage.getItem("moon-intro") && !document.documentElement.dataset.intro);
  const moon = page.locator(".moon-host");
  const sky = page.locator(".reel-universe");
  await moon.locator("canvas").waitFor();
  assert.equal(await sky.isVisible(), false);
  assert.equal(await page.locator(".hero-copy").evaluate(el => getComputedStyle(el).visibility), "visible");
  assert.equal(await page.locator(".hero-copy").evaluate(el => getComputedStyle(el).opacity), "1");
  assert.ok(await page.locator("#about").evaluate(el => el.offsetTop > innerHeight * 1.2),
    "the opening camera has extra scroll distance");
  const home = await moon.boundingBox();
  const jump = (target) => target.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  for (const id of ["#about", "#services"]) {
    await jump(page.locator(id));
    await page.waitForFunction((id) => document.querySelector(id).style.getPropertyValue("--reveal") === "1", id);
    if (id === "#about")
      assert.equal(await page.locator(".hero-copy").evaluate(el => getComputedStyle(el).opacity), "0",
        "the opening copy fades as the page scrolls into About");
    assert.ok((await moon.boundingBox()).x < home.x);
    assert.equal(await sky.isVisible(), false, "the original moon and sky stay through Services");
  }
  assert.equal(await page.locator("#services dialog, #services button").count(), 0, "services read in place, without a dialog");
  assert.equal(await page.locator(".service-cards > li").count(), 5);
  const serviceText = await page.locator("#services").innerText();
  assert.doesNotMatch(serviceText, /\b(?:Disney|Snow White|Aspect Bullion|Zee Ad World|Living Liquidz)\b/i);
  assert.equal(await page.locator('#services li[data-tone="cream"] .service-work small').textContent(), "Social campaign");
  assert.equal(await page.locator('#services li[data-tone="violet"] .service-work small').textContent(), "Brand identity");
  assert.equal(await page.locator('#services li[data-tone="rose"] .service-work strong').textContent(), "Go-to-market strategy");
  assert.equal(await page.locator('#services li[data-tone="rose"] .service-work small').count(), 0);
  assert.equal(await page.locator('#services li[data-tone="paper"] .service-work strong').textContent(), "37x return on ad spend");
  assert.equal(await page.locator('#services li[data-tone="paper"] .service-work small').textContent(), "Illustrative dashboard");
  assert.equal(await page.locator('#services li[data-tone="paper"] .service-result').textContent(), "37x return on ad spend (illustrative)");
  // Restore neutral pointer parallax before comparing with the opening frame.
  await page.mouse.move(540, 320);

  const stops = page.locator("#work .reel-stop");
  const phone = page.locator(".reel-phone");
  assert.equal(await phone.count(), 1);
  await jump(stops.first());
  await phone.waitFor();
  const centeredPhone = await phone.boundingBox();
  assert.ok(Math.abs(centeredPhone.x + centeredPhone.width / 2 - 540) < 1,
    "the featured reel stays centered");
  assert.ok(centeredPhone.width >= 220, "the featured reel is larger than the previous layout");
  assert.equal(await phone.locator("video[controls]").count(), 0);
  let frame;
  // Scrolling tips the phone for a moment. It must come to rest, and always
  // in the same place.
  const rest = async () => {
    await page.waitForFunction(() => {
      const { x, y, width } = document.querySelector(".reel-phone").getBoundingClientRect();
      const now = [x, y, width], before = window.phoneBox;
      window.phoneBox = now;
      window.phoneRest = before?.every((v, i) => Math.abs(v - now[i]) < 0.01) ? (window.phoneRest ?? 0) + 1 : 0;
      return window.phoneRest >= 8;
    }, null, { timeout: 5000 });
    await page.evaluate(() => { delete window.phoneBox; delete window.phoneRest; });
    return phone.boundingBox();
  };
  const still = (box) => Object.keys(frame).every((key) => Math.abs(box[key] - frame[key]) < 1);
  for (const i of [0, 1, 2, 3, 4, 5, 0]) {
    await jump(stops.nth(i));
    await page.waitForFunction((index) => {
      const moon = document.querySelector(".moon-host");
      const videos = [...document.querySelectorAll("#work video")];
      const universe = document.querySelector(".reel-universe");
      return moon.inert && universe && Number(getComputedStyle(universe).opacity) > 0
        && videos.every((v, i) => i === index ? !v.inert && !v.paused && v.readyState >= 2 : v.inert && v.paused);
    }, i);
    assert.equal(await moon.isVisible(), false);
    assert.equal(await page.locator(".space-sky").isVisible(), false);
    assert.equal(await sky.evaluate(el => getComputedStyle(el).pointerEvents), "none");
    assert.ok(await page.locator(".gallery-peek a").count() >= 1);
    const video = await rest();
    frame ??= video;
    assert.ok(still(video), "the phone stays fixed across reels");
  }
  const firstReelOffset = await phone.locator(".reel-feed").evaluate((feed) =>
    Math.abs(new DOMMatrix(getComputedStyle(feed).transform).m42 / feed.offsetHeight),
  );
  assert.ok(firstReelOffset < 0.002, "returning to the first reel resets the feed position");
  await phone.locator(".reel-playback").click();
  await page.mouse.move(540, 320);
  await page.waitForFunction(() => document.querySelector(".reel-feed video").paused);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => !document.querySelector(".reel-feed video").paused);
  // Mid-swipe, the outgoing and incoming videos share one continuous screen.
  await stops.first().evaluate((stop) => window.scrollBy({ top: stop.offsetHeight / 2, behavior: "instant" }));
  await page.waitForFunction(() => {
    const screen = document.querySelector(".device-display").getBoundingClientRect();
    const [first, second] = document.querySelectorAll(".reel-feed video");
    const seam = first.getBoundingClientRect().bottom;
    return getComputedStyle(first).objectFit === "cover"
      && Math.abs(seam - second.getBoundingClientRect().top) < 1
      && Math.abs(seam - screen.top - screen.height / 2) < 5;
  });
  assert.ok(still(await rest()), "the frame stays still during the swipe");
  await jump(stops.first());
  await page.waitForFunction(() => !document.querySelector(".reel-feed video").inert);
  await page.mouse.wheel(0, 480);
  await page.waitForFunction(() => Math.abs(document.querySelectorAll("#work .reel-stop")[1].getBoundingClientRect().top) < 2);
  await page.waitForFunction(() => !document.documentElement.classList.contains("lenis-locked"));
  await page.keyboard.press("PageUp");
  await page.waitForFunction(() => Math.abs(document.querySelector("#work").getBoundingClientRect().top) < 2);
  await page.waitForFunction(() => !document.documentElement.classList.contains("lenis-locked"));
  await jump(page.locator("#main"));
  await page.waitForFunction(() => !document.querySelector(".moon-float").style.translate);
  assert.equal(await moon.getAttribute("inert"), null);
  assert.equal(await sky.isVisible(), false);
  assert.equal(await page.locator(".space-sky").isVisible(), true);
  // The pointer effect sleeps in Work. Give it time to ease back to the
  // neutral cursor after the scroll-driven part of the return is complete.
  await page.waitForFunction(({ x, y }) => {
    const returned = document.querySelector(".moon-host").getBoundingClientRect();
    return Math.abs(returned.x - x) < 1 && Math.abs(returned.y - y) < 1;
  }, home, { timeout: 3000 });

  // A held swipe must move both layers before release, even when reversed.
  const input = await page.context().newCDPSession(page);
  await input.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await jump(stops.first());
  await page.waitForFunction(() => document.querySelector(".moon-host").inert);
  const touch = (type, y) => input.send("Input.dispatchTouchEvent", {
    type, touchPoints: y == null ? [] : [{ x: 195, y }],
  });
  await touch("touchStart", 700);
  for (const y of [620, 140, 510]) {
    await touch("touchMove", y);
    await page.waitForFunction((target) => {
      const stop = document.querySelector(".reel-stop");
      const feed = document.querySelector(".reel-feed");
      const progress = -stop.getBoundingClientRect().top / stop.offsetHeight;
      const offset = -new DOMMatrix(getComputedStyle(feed).transform).m42 / feed.offsetHeight;
      return Math.abs(progress - target) < 0.002 && Math.abs(offset - progress) < 0.003;
    }, (700 - y) / 844);
  }
  await touch("touchEnd");
  await page.waitForFunction(() => {
    return Math.abs(document.querySelectorAll(".reel-stop")[1].getBoundingClientRect().top) < 1
      && document.querySelector(".reel-feed video:nth-child(2)").inert === false
      && !document.documentElement.classList.contains("lenis-locked");
  });
  await input.detach();
  for (const [width, height] of [[844, 390], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((w) => {
      const stop = document.querySelectorAll(".reel-stop")[1];
      return document.querySelector(".reel-universe video").clientWidth === w
        && Math.abs(stop.getBoundingClientRect().top) < 1
        && !document.querySelector(".reel-feed video:nth-child(2)").inert;
    }, width);
    const caption = await page.locator(".reel-story").boundingBox();
    const device = await phone.boundingBox();
    assert.ok(Math.max(device.x - caption.x - caption.width, device.y - caption.y - caption.height) > 8,
      "the phone and caption remain separated after rotation");
  }
  await jump(stops.last());
  await page.waitForFunction(() => !document.querySelector(".reel-feed video:last-child").inert);
  for (const reducedMotion of ["reduce", "no-preference"]) {
    await page.emulateMedia({ reducedMotion });
    await page.waitForFunction((reduce) => {
      const last = document.querySelector(".reel-stop:last-child");
      const video = document.querySelector(".reel-feed video:last-child");
      const canvas = document.querySelector(".reel-universe video");
      return !video.inert && Math.abs(last.getBoundingClientRect().top) < 1
        && (getComputedStyle(canvas).display !== "none") !== reduce && video.paused === reduce;
    }, reducedMotion === "reduce");
  }
  await page.close();

  const fallback = await browser.newPage({viewport: {width: 390, height: 844}});
  watch(fallback);
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.includes("webgl") ? null : getContext.call(this, kind, ...args);
    };
  });
  await fallback.goto(url + "/#work");
  await fallback.locator(".reel-playback").waitFor();
  assert.equal(await fallback.locator(".reel-universe").evaluate(el =>
    getComputedStyle(el).backgroundColor), "rgb(3, 4, 10)");
  const nextLink = fallback.locator(".reel-next");
  const nextHash = await nextLink.getAttribute("href");
  await nextLink.click();
  await fallback.waitForFunction(() => !document.querySelector(".reel-feed video:nth-child(2)").inert);
  await fallback.waitForFunction((hash) => location.hash === hash, nextHash);
  await fallback.reload();
  await fallback.waitForFunction(() => !document.querySelector(".reel-feed video:nth-child(2)").inert);
  await fallback.close();

  assert.deepEqual(errors, []);
  console.log("Passed intro, services, space flight, playback, return, touch, WebGL fallback and console checks");
} finally {
  await browser.close();
}
