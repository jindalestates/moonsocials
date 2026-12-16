import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.TEST_URL || "http://127.0.0.1:3001";
const output = "qa-output";
await mkdir(output, { recursive: true });
const sizes = [
  [320, 640],
  [375, 667],
  [390, 844],
  [393, 852],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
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
  page.setDefaultTimeout(5000);
  try {
    watch(page);
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll(".hero img")].map((img) => img.decode()),
      ),
    );
    assert.equal(await page.locator("h1").count(), 1);
    const lime = "rgb(212, 255, 58)";
    assert.equal(
      await page
        .locator(".hero-actions .action")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      lime,
    );
    assert.equal(
      await page
        .locator(".moon-orbit.front")
        .evaluate((el) => getComputedStyle(el).color),
      lime,
    );
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      ),
      "auto",
    );
    const overflow = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "html, header, main, section, footer, .action, h1, h2, h3, .hero-actions",
        ),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 2)
        .map((e) => e.className || e.tagName),
    );
    assert.deepEqual(
      overflow,
      [],
      "Horizontal overflow at " + width + ": " + overflow,
    );
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll("a[href^='#']")].every((a) =>
          document.querySelector(a.hash),
        ),
      ),
    );
    assert.ok(
      await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            ".masthead a,.hero a,.hero button,.menu-toggle",
          ),
        ]
          .filter((el) => el.offsetWidth)
          .every((el) => {
            const box = el.getBoundingClientRect();
            return (
              box.left >= 0 &&
              box.right <= innerWidth + 1 &&
              box.bottom <= document.querySelector(".hero").offsetHeight + 1
            );
          }),
      ),
      "Clipped control at " + width,
    );
    await page.screenshot({ path: output + "/cover-" + width + ".png" });
    const moon = page.locator(".moon-trigger");
    const preview = page.locator("#social-preview");
    if (mobile) {
      await moon.tap();
    } else {
      await moon.hover();
    }
    await preview.waitFor();
    assert.match(await preview.textContent(), /Content strategy/);
    assert.equal(
      await preview.locator("em").evaluate((el) => getComputedStyle(el).color),
      lime,
    );
    await page.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll(".print img")]
          .filter((x) => x.offsetWidth)
          .map((img) => img.decode()),
      ),
    );
    await page.screenshot({ path: output + "/moon-" + width + ".png" });
    if (mobile) await page.locator(".moon-close").tap();
    else await page.mouse.move(4, 5);
    await preview.waitFor({ state: "hidden" });
    await moon.focus();
    await page.keyboard.press("Enter");
    await preview.waitFor();
    await page.keyboard.press("Escape");
    await preview.waitFor({ state: "hidden" });
    assert.ok(await moon.evaluate((el) => document.activeElement === el));
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    assert.ok(
      await preview
        .locator("a")
        .evaluate((el) => document.activeElement === el),
    );
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#social-media-marketing");
    assert.ok(
      await page.locator("#social-media-marketing[open] p").isVisible(),
    );
    await page.locator("#social-media-marketing summary").click();
    await page.locator("header>a").click();
    await page.waitForFunction(() => scrollY < 1);
    const open = page.getByRole("button", { name: "Open menu" });
    assert.equal(await open.isVisible(), mobile);
    if (mobile) {
      await open.click();
      await page.locator("dialog[open]").waitFor();
      assert.equal(
        await page.evaluate(() =>
          document.activeElement.getAttribute("aria-label"),
        ),
        "Close menu",
      );
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() => document.activeElement.hash),
        "#home",
      );
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({ state: "hidden" });
      assert.ok(await open.evaluate((el) => document.activeElement === el));
      await open.click();
      await page.getByRole("dialog").getByText("Services").click();
    } else {
      await page.locator(".main-links").getByText("Services").click();
    }
    await page.waitForURL("**/#services");
    await page.waitForFunction(
      () =>
        Math.abs(
          document.getElementById("services").getBoundingClientRect().top -
            parseInt(
              getComputedStyle(document.documentElement).scrollPaddingTop,
            ),
        ) < 3,
    );
    const rows = page.locator("summary");
    assert.equal(await rows.count(), 6);
    for (const row of await rows.all()) {
      await row.focus();
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("details[open]").count(), 1);
      assert.ok(await row.evaluate((el) => el.parentElement.open));
    }
    await rows.last().click();
    if (width === 390 || width === 1440) {
      await page.locator("#contact").scrollIntoViewIfNeeded();
      await page.locator(".social").scrollIntoViewIfNeeded();
      await page.locator("#about").scrollIntoViewIfNeeded();
      await page.evaluate(() =>
        Promise.all(
          [...document.images]
            .filter((img) => img.offsetWidth)
            .map((img) => img.decode()),
        ),
      );
      await page.locator("footer a[href='#home']").last().click();
      await page.waitForFunction(() => scrollY < 1);
      await page.locator(".masthead.solid").waitFor({ state: "hidden" });
      await page.screenshot({
        path: output + "/page-" + width + ".png",
        fullPage: true,
      });
      await page.locator(".hero-actions .action").click();
      await page.waitForURL("**/#contact");
      const form = page.locator("form");
      await form.locator("button").click();
      assert.ok(
        await page
          .locator("[name=name]")
          .evaluate((el) => el.validity.valueMissing),
      );
      await form.locator("[name=name]").fill("Preview");
      await form.locator("[name=email]").fill("invalid");
      await form.locator("[name=details]").fill("Test brief only");
      await form.locator("button").click();
      assert.ok(
        await form
          .locator("[name=email]")
          .evaluate((el) => el.validity.typeMismatch),
      );
      if (await form.getByText("Save project brief").count()) {
        await form.locator("[name=email]").fill("preview@example.com");
        await form.locator("select").selectOption("Branding");
        const downloading = page.waitForEvent("download");
        await form.locator("button").click();
        const downloaded = await downloading;
        assert.match(
          await readFile(await downloaded.path(), "utf8"),
          /Service: Branding/,
        );
        assert.match(
          await form.getByRole("status").textContent(),
          /Nothing has been sent/,
        );
      }
    }
    console.log("Passed", width);
  } finally {
    await page.close();
  }
}

try {
  for (let i = 0; i < sizes.length; i += 2)
    await Promise.all(sizes.slice(i, i + 2).map(checkWidth));
  const page = await browser.newPage();
  watch(page);
  const session = await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: 200000,
    uploadThroughput: 90000,
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  assert.ok(await page.locator("h1").isVisible());
  await page.waitForFunction(
    () => document.querySelector(".cover").naturalWidth > 0,
  );
  await page.waitForLoadState("networkidle");
  await page.locator(".moon-trigger").hover();
  await page.getByText("See what’s included").click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("#social-media-marketing[open]")
        .getBoundingClientRect().top < 95,
  );
  await page.locator(".main-links a[href='#services']").click();
  await page.waitForFunction(
    () => document.querySelector("#services").getBoundingClientRect().top < 90,
  );
  assert.ok(await page.locator("details[open] p").isVisible());
  await page.goto(url + "/privacy");
  assert.ok(await page.locator("h1").isVisible());
  const plain = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 720 },
  });
  await plain.goto(url);
  assert.ok(await plain.locator("h1").isVisible());
  assert.ok(await plain.locator(".main-links").isVisible());
  await plain.locator("summary").first().click();
  assert.ok(await plain.locator("details[open] p").isVisible());
  assert.equal((await plain.goto(url + "/missing-check")).status(), 404);
  assert.deepEqual(errors, []);
  console.log(
    "Passed slow connection, motion, privacy, no-script, 404 and console checks",
  );
} finally {
  await browser.close();
}
