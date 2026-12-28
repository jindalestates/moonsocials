// However a visitor scrolls, the reels must not be skipped. Gestures are played
// inside the page with real timing. "Busy" ones freeze it, so events arrive
// late and merged, as they do on a loaded laptop. Run this on its own.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const url = process.env.TEST_URL || "http://127.0.0.1:3001";
const wheel = (count, gap, delta = 100) => Array.from({ length: count }, () => [gap, delta]);
function swipe(peak, { sign = 1, noise = 0, busy = 0 } = {}) {
  const events = [];
  for (let i = 1; i <= 7; i++) events.push([9, (sign * peak * i) / 7]);
  for (let v = peak; v > 1; v *= 0.955) {
    const size = Math.max(1, v * (1 + noise * Math.sin(events.length * 2.1)));
    events.push([9, sign * size, busy && events.length % 14 === 0 ? busy : 0]);
  }
  return events;
}
// Name, where it starts in screens from a reel, that reel, the gesture, where it must end.
const cases = [
  ["one notch", 0, 1, wheel(1, 0), 2],
  ["one wheel stroke", 0, 1, wheel(6, 45), 2],
  ["three wheel strokes", 0, 1, [...wheel(4, 40), [600, 100], ...wheel(3, 40), [600, 100], ...wheel(3, 40)], 4],
  ["a wheel burst from far above", -2.6, 1, wheel(45, 4), 1],
  ["a long spin", 0, 1, wheel(170, 50), 6],
  ["a spin up from below", 1.4, 6, wheel(14, 50, -100), 6],
  ["a trackpad swipe", 0, 1, swipe(60), 2],
  ["a hard, uneven swipe", 0, 1, swipe(130, { noise: 0.3 }), 2],
  ["a hard swipe on a busy page", 0, 1, swipe(140, { noise: 0.2, busy: 160 }), 2],
  ["three swipes", 0, 1, [...swipe(60), ...swipe(60), ...swipe(60)], 4],
  ["a hard swipe from Services", -1.4, 1, swipe(220, { noise: 0.2 }), 1],
  ["a hard swipe onto the last reel", -1, 6, swipe(140, { noise: 0.3, busy: 90 }), 6],
  ["a swipe up from below", 1, 6, swipe(150, { sign: -1 }), 6],
];

/** Wait until the page has not moved for half a second and 25 drawn frames:
    time alone would pass during a freeze. */
const rest = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const limit = performance.now() + 8000;
  let y = scrollY, since = performance.now(), frames = 0;
  const look = () => {
    const now = performance.now();
    if (Math.abs(scrollY - y) > 0.5) { y = scrollY; since = now; frames = 0; }
    frames++;
    if (now - since > 500 && frames > 25) resolve();
    else if (now > limit) reject(new Error("The page never came to rest"));
    else requestAnimationFrame(look);
  };
  look();
}));

const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  await page.addInitScript(() => sessionStorage.setItem("moon-intro", "seen"));
  await page.goto(url);
  await page.waitForTimeout(2000);
  const only = process.env.CASE;
  for (const [name, offset, reel, events, expected] of cases.filter(([name]) => !only || name === only)) {
    await page.evaluate(([offset, reel]) => {
      const stop = document.querySelectorAll(".reel-stop")[reel - 1];
      scrollTo({ top: stop.getBoundingClientRect().top + scrollY + innerHeight * offset, behavior: "instant" });
    }, [offset, reel]);
    await rest(page);
    await page.evaluate(async (events) => {
      const busy = events.some(([, , freeze]) => freeze);
      const start = performance.now();
      let due = 0, held = 0;
      for (const [i, [delay, delta, freeze]] of events.entries()) {
        due += delay;
        held += delta;
        if (freeze) for (const end = performance.now() + freeze; performance.now() < end;);
        const wait = start + due - performance.now();
        if (wait > 1) await new Promise((resolve) => setTimeout(resolve, wait));
        // Late events merge, but never across a pause between two gestures.
        else if (wait < -6 && !freeze && !(events[i + 1]?.[0] > 200)) continue;
        const event = new WheelEvent("wheel", {
          deltaY: Math.round(held) || Math.sign(delta), bubbles: true, cancelable: true,
        });
        // Browsers stamp input with the moment it happened, so a hiccup on the
        // test machine must not read as a pause. Planned freezes still do.
        if (!busy) Object.defineProperty(event, "timeStamp", { value: start + due });
        document.querySelector("main").dispatchEvent(event);
        held = 0;
      }
    }, events);
    await rest(page);
    const { landed, off } = await page.evaluate(() => {
      const tops = [...document.querySelectorAll(".reel-stop")].map((stop) => stop.getBoundingClientRect().top);
      return { landed: tops.findIndex((top) => Math.abs(top) < 4) + 1, off: (1 - tops[0] / innerHeight).toFixed(2) };
    });
    assert.equal(landed, expected, `${name}: landed on reel ${landed || off}, expected ${expected}`);
  }
  console.log(`Passed ${only ? 1 : cases.length} scroll gestures without skipping a reel`);
} finally {
  await browser.close();
}
