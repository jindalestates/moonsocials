import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { legs, pose } from "../components/universe/route.ts";
import { reelTour } from "../lib/reel-tour.ts";

test("the flight bends on both axes and reverses along the same continuous path", () => {
  assert.equal(legs, reelTour.length, "one destination per reel following Services");
  const camera = new PerspectiveCamera(50, 1.6, 0.1, 650);
  const frames = [];
  for (let i = 0; i <= 600; i++) {
    pose(camera, i / 600);
    if (i) {
      const last = frames[i - 1];
      const distance = last.position.distanceTo(camera.position);
      assert.ok(distance > 0.2 && distance < 0.25, "arc-length sampling avoids speed jumps");
      assert.ok(camera.position.z < last.position.z, "always moving forward");
      assert.ok(camera.quaternion.angleTo(last.quaternion) < 0.012, "no abrupt turns");
    }
    frames.push({ position: camera.position.clone(), quaternion: camera.quaternion.clone() });
  }
  assert.ok(frames[100].position.x > frames[300].position.x);
  assert.ok(frames[300].position.x < frames[500].position.x);
  assert.ok(frames[200].position.y < frames[400].position.y);
  assert.ok(frames[400].position.y > frames[600].position.y);
  for (let i = 600; i >= 0; i--) {
    pose(camera, i / 600);
    assert.ok(camera.position.distanceTo(frames[i].position) < 1e-8);
    assert.ok(camera.quaternion.angleTo(frames[i].quaternion) < 1e-6);
  }
});

test("speed changes the lens only, with limited banking on wide and portrait screens", () => {
  for (const aspect of [390 / 844, 1.6, 21 / 9]) {
    const camera = new PerspectiveCamera(50, aspect);
    for (let i = 0; i <= 60; i++) {
      pose(camera, i / 60);
      const position = camera.position.clone();
      const orientation = camera.quaternion.clone();
      const resting = camera.fov;
      pose(camera, i / 60, 1);
      const right = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      assert.ok(Math.abs(right.y) < Math.sin(4 * Math.PI / 180));
      assert.ok(camera.position.equals(position));
      assert.ok(camera.quaternion.angleTo(orientation) < 1e-6);
      assert.ok(resting > 45 && resting < camera.fov && camera.fov < 60);
    }
  }
});
