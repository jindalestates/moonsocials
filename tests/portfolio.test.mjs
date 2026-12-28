import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { beforeAfter, cases, categories, featured, reels } from "../lib/content.ts";
import { projects } from "../lib/portfolio.ts";
import { reelClients } from "../lib/reel-clients.ts";

test("every client has one project with a usable cover and complete media", () => {
  const ids = new Set(projects.map(({ id }) => id));
  assert.equal(ids.size, projects.length);
  for (const original of [...featured, ...cases, ...beforeAfter]) assert.ok(ids.has(original.id));
  for (const project of projects) {
    const paths = new Set(project.pieces.map((item) => item.src));
    assert.ok(categories.includes(project.category), project.id);
    assert.equal(paths.size, project.pieces.length, project.id);
    assert.ok(paths.has(project.cover.src), project.id);
    if (project.pieces.length === 1) assert.ok(project.details.length > 1, project.id);
    for (const [, x, y, width, height] of project.details ?? []) {
      assert.ok(x >= 0 && y >= 0 && x + width <= 1200 && y + height <= 675);
    }
    assert.match(project.id, /^[a-z0-9-]+$/);
    for (const item of project.pieces) {
      assert.ok(item.alt.trim().length > 0);
      assert.ok(existsSync("public" + item.src), item.src);
      if (item.video) assert.ok(existsSync("public" + item.video), item.video);
    }
  }
});

test("every film belongs to the right client and the main phone has supporting work", () => {
  for (const reel of reels) {
    const matches = projects.filter(({ pieces }) =>
      pieces.some((piece) => piece.video === `/reels/${reel.slug}.mp4`));
    assert.deepEqual(matches.map((item) => item.name), [reel.brand]);
  }
  for (const reel of reelClients) {
    const project = projects.find((item) => item.id === reel.id);
    assert.equal(project.name, reel.brand);
    assert.ok(reel.caption && reel.pieces.length > 0);
    assert.deepEqual(reel.pieces, project.pieces.filter((item) => item.video !== `/reels/${reel.slug}.mp4`));
  }
});

test("the three redesigns retain both versions of the original feeds", () => {
  for (const { id } of beforeAfter) {
    const project = projects.find((item) => item.id === id);
    const images = project.pieces.filter((item) => item.src.includes("/ba-"));
    assert.deepEqual(images.map((item) => item.src), [`/work/ba-${id}-before.jpg`, `/work/ba-${id}-after.jpg`]);
  }
});
