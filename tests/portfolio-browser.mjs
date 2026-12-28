import assert from "node:assert/strict";
import { chromium } from "playwright";
import { contact } from "../lib/content.ts";
import { projects } from "../lib/portfolio.ts";

const host = process.env.TEST_URL || "http://127.0.0.1:3001";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.url() + " " + res.status());
  });
  await page.addInitScript(() => sessionStorage.setItem("moon-intro", "seen"));
  await page.goto(host + "/#work");
  const phone = page.locator(".reel-feed video").first();
  await page.waitForFunction(() =>
    !document.querySelector(".reel-feed video").paused &&
    Math.abs(document.getElementById("work").getBoundingClientRect().top) < 1);
  const original = await page.evaluate(() => scrollY);
  const preview = page.locator(".gallery-peek .piece").nth(1);
  const viewer = page.locator(".project-viewer[open]");
  const previewName = await preview.locator("img").getAttribute("alt");
  await preview.click();
  await viewer.waitFor();
  assert.equal(await viewer.locator("img").getAttribute("alt"), previewName);
  assert.equal(await phone.evaluate((video) => video.paused), true);
  await page.keyboard.press("ArrowRight");
  await viewer.locator("video").waitFor();
  await page.waitForFunction(() => document.querySelector(".project-viewer video")?.readyState >= 2);
  await page.keyboard.press("ArrowLeft");
  await viewer.locator("img").waitFor();
  await page.keyboard.press("Escape");
  await viewer.waitFor({ state: "hidden" });
  assert.ok(await preview.evaluate((el) => el === document.activeElement));
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - original) <= 1);
  await page.waitForFunction(() => !document.querySelector(".reel-feed video").paused);
  await page.locator(".reel-playback").click();
  await page.locator(".gallery-open").click();
  await viewer.getByRole("button", { name: "Close gallery" }).click();
  assert.equal(await phone.evaluate((video) => video.paused), true);
  await page.locator(".reel-case").click();
  await page.locator(".project-text h1").waitFor();
  assert.equal(await page.locator("h1").textContent(), "Disney");
  await page.locator(".project-gallery .piece-video").first().click();
  await viewer.locator("video").waitFor();
  await viewer.getByRole("button", { name: "Next piece" }).click();
  await viewer.locator("img").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".project-nav a").click();
  await page.waitForFunction(() => Math.abs(document.getElementById("selected-work")?.getBoundingClientRect().top) < 2);
  assert.equal((await page.request.get(host + "/work")).status(), 404);
  console.log("Passed caption, gallery, keyboard, focus return, film and return to the homepage work");

  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator("#menu[open]").waitFor();
  await page.locator("#menu nav a[href='/contact']").click();
  await page.locator(".contact-page").waitFor();
  assert.equal(await page.locator("#menu[open]").count(), 0);
  for (const href of [contact.whatsapp, contact.instagram, "mailto:" + contact.email]) {
    assert.equal(await page.locator(`.contact-channels a[href="${href}"]`).count(), 1);
  }
  // Exercise only the offline mode. Never submit a real enquiry.
  if (await page.getByRole("button", { name: "Prepare email" }).count()) {
    await page.route("**/api/enquiry", (request) => {
      errors.push("The offline enquiry form attempted a live submission");
      return request.abort();
    });
    const form = page.locator(".enquiry-form");
    await form.locator("[name=name]").fill("Preview");
    await form.locator("[name=email]").fill("preview@example.com");
    await form.locator("[name=phone]").fill("+91 98765 43210");
    await form.getByText("Branding", { exact: true }).click();
    await form.locator("textarea").fill("Test & review #2");
    await form.locator("button").click();
    const link = page.locator(".enquiry-draft .action");
    await link.waitFor();
    const draft = new URL(await link.getAttribute("href"));
    assert.equal(draft.protocol, "mailto:");
    assert.equal(draft.pathname, contact.email);
    assert.ok(draft.searchParams.get("body").includes("Test & review #2"));
    assert.ok(draft.searchParams.get("body").includes("Phone: +91 98765 43210"));
    assert.ok(draft.searchParams.get("body").includes("Service: Branding"));
    await form.locator("textarea").fill("Edited");
    assert.equal(await link.count(), 0);
  }
  await page.locator(".masthead > a").click();
  await page.locator(".hero-copy").waitFor();
  assert.ok((await page.evaluate(() => scrollY)) <= 1);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator("#menu nav a[href='/#work']").click();
  await page.waitForFunction(() => Math.abs(document.getElementById("work").getBoundingClientRect().top) < 2);
  await page.locator(".gallery-open").click();
  await viewer.waitFor();
  const touch = await page.context().newCDPSession(page);
  await touch.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  for (const [type, x] of [["touchStart", 255], ["touchMove", 140], ["touchEnd", null]]) {
    await touch.send("Input.dispatchTouchEvent", { type, touchPoints: x === null ? [] : [{ x, y: 270 }] });
  }
  await page.waitForFunction(() => document.querySelector(".viewer-caption span")?.textContent?.startsWith("2 /"));
  await touch.detach();
  await viewer.getByRole("button", { name: "Close gallery" }).click();
  await page.locator(".reel-stop").last().evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await page.locator(".reel-next[aria-label='LinkedIn & B2B']").click();
  await page.waitForFunction(() => Math.abs(document.getElementById("b2b").getBoundingClientRect().top) < 2);
  assert.deepEqual(await page.locator("#main > section").evaluateAll((items) => items.map((el) => el.id).slice(2, 7)),
    ["clients", "services", "selected-work", "work", "b2b"]);
  assert.ok(await page.locator(".reel-feed video").evaluateAll((items) => items.every((video) => video.paused)));
  assert.equal(await page.locator(".project-cloud li a").count(), 20);
  console.log("Passed menu, contact, return home, compact gallery and final reel handoff");

  await page.goto(host + "/work/maison");
  await page.getByRole("link", { name: "Logo design" }).click();
  await viewer.getByRole("img", { name: "Logo design" }).waitFor();
  await page.keyboard.press("ArrowLeft");
  await viewer.locator("img").waitFor();
  await page.keyboard.press("Escape");
  await page.goto(host + "/work/ll");
  assert.deepEqual(await page.locator(".comparison-label").allTextContents(), ["Before", "After"]);
  assert.equal(await page.locator(".project-gallery .piece").count(), 5);
  console.log("Passed original campaign board, close-up and before/after labels");

  // The longest single-word client name and the widest result both need
  // to fit the copy column without clipping adjacent artwork.
  for (const width of [768, 1920]) {
    await page.setViewportSize({ width, height: 1024 });
    await page.goto(host + "/work/glenjourneys");
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.locator(".project-text h1").evaluate((title) => {
      const line = parseFloat(getComputedStyle(title).lineHeight);
      return title.offsetHeight <= line + 1 && title.scrollWidth <= title.clientWidth + 1;
    }), "GlenJourneys at " + width);
  }
  await page.goto(host + "/work/prabhuji");
  await page.evaluate(() => document.fonts.ready);
  const stats = page.locator(".project-results strong");
  await stats.first().waitFor();
  assert.ok(await stats.evaluateAll((items) => items.every((el) => el.scrollWidth <= el.clientWidth + 1)));

  for (const project of projects) {
    const response = await page.request.get(host + "/work/" + project.id);
    assert.equal(response.status(), 200, project.id);
    const html = await response.text();
    for (const piece of project.pieces) {
      assert.ok(html.includes('href="' + (piece.video || piece.src) + '"'), piece.src);
    }
    await response.dispose();
  }
  assert.deepEqual(errors, []);
  console.log("Passed all", projects.length, "project routes and their media links");
} finally {
  await browser.close();
}
