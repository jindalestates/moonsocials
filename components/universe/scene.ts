import * as T from "three";
import { moonQuality } from "../moon";
import { clouds, legs, planet, pose, quality, sampleRoute, spirals, type Placement } from "./route";
import { galaxyMaterial, mistMaterial, planetMaterial, starMaterial, type SkyUniforms } from "./materials";

function stars(count: number, seed: number, arm?: typeof spirals[number], sky = false) {
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const scatter = () => random() + random() + random() - 1.5;
  const position = new Float32Array(count * 3);
  const light = new Float32Array(count * 3);
  const point = new T.Vector3();
  for (let i = 0; i < count; i++) {
    if (arm) {
      const radius = 0.01 + Math.sqrt(random()) * (0.3 + 0.68 * random());
      const theta = (Math.floor(random() * arm.arms) + scatter() * 0.19) * 2 * Math.PI / arm.arms
        - arm.pitch * Math.log(1 + radius * 8) - arm.phase;
      const x = radius * Math.cos(theta), y = radius * Math.sin(theta);
      const z = 0.036 * x * Math.sin(y * 7) + 0.022 * Math.sin(x * 9) * y;
      position.set([x, y, z + scatter() * (0.046 + 0.11 * Math.exp(-radius * 6))], i * 3);
    } else if (sky) {
      const z = 350 + random() * 140;
      position.set([(random() - 0.5) * 3 * z, (random() - 0.5) * 1.7 * z, -z], i * 3);
    } else if (i % 3 === 0) {
      const t = random() * 1.12;
      sampleRoute(Math.min(t, 1), point);
      point.x += scatter() * 9;
      point.y += scatter() * 6;
      point.z -= Math.max(t - 1, 0) * 132;
      point.toArray(position, i * 3);
    } else {
      position.set([(random() - 0.5) * 62, (random() - 0.5) * 36, -random() * 181], i * 3);
    }
    light.set([random() ** 5, random(), random() * 100], i * 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(position, 3));
  geometry.setAttribute("light", new T.BufferAttribute(light, 3));
  return geometry;
}

// Compose the three-dimensional stage in the local basis of each shot.
// The portrait flight passes the same objects on a different side of the phone.
function place(object: T.Object3D, spec: Placement, aspect: number) {
  const camera = new T.PerspectiveCamera(50, aspect);
  pose(camera, spec.stop / legs);
  const [x, y, radius] = aspect > 1.2 ? spec.wide : spec.tall;
  const h = 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * spec.depth;
  object.position.set((x - 0.5) * h * aspect, (0.5 - y) * h, -spec.depth)
    .applyQuaternion(camera.quaternion).add(camera.position);
  object.scale.setScalar(radius * h);
  object.quaternion.copy(camera.quaternion);
  object.rotateZ(T.MathUtils.degToRad(spec.angle));
  object.rotateX(T.MathUtils.degToRad(spec.tilt));
}

export function createUniverse(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  const { software, lightweight, largeMap } = moonQuality(renderer);
  const tier = lightweight ? "low" : largeMap ? "high" : "medium";
  const settings = quality[tier];
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 650);
  renderer.setClearColor(0x03040a, 1);
  const uniforms: SkyUniforms = {
    time: { value: 0 }, resolution: { value: new T.Vector2() },
    previous: { value: new T.Matrix4() }, pixel: { value: 1 }, shutter: { value: 0 },
  };
  const loader = new T.TextureLoader();
  const suffix = largeMap ? "" : "-small";
  const uploads: Promise<void>[] = [];
  const textures: T.Texture[] = [];
  let disposed = false;
  function load(name: string) {
    const map = new T.Texture();
    textures.push(map);
    uploads.push(loader.loadAsync(`/bg/universe/${name}${suffix}.webp`).then(texture => {
      if (!disposed) {
        map.image = texture.image;
        map.anisotropy = lightweight ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
        map.needsUpdate = true;
        renderer.initTexture(map);
      }
      texture.dispose();
    }));
    return map;
  }

  const vapour = load("cloud");
  const segments = lightweight ? 16 : 40;
  const sheet = new T.PlaneGeometry(2, 2, segments, segments);
  const galaxies = spirals.map((spec, i) => {
    const group = new T.Group();
    const disc = new T.Mesh(sheet, galaxyMaterial(load(spec.map), spec));
    const cluster = new T.Points(stars(settings.arm, 1144 + i, spec), starMaterial(uniforms, "ARM"));
    group.add(disc, cluster);
    scene.add(group);
    return { group, disc, cluster, spec };
  });
  const veils = clouds.map((spec, i) => {
    const material = mistMaterial(vapour, spec.tint, spec.intensity, i, uniforms.time, lightweight);
    const mesh = new T.Mesh(sheet, material);
    scene.add(mesh);
    return { mesh, spec };
  });
  const globe = new T.Mesh(new T.SphereGeometry(1, 48, 32), planetMaterial(vapour, uniforms.time));
  const sky = new T.Points(stars(settings.sky, 721, undefined, true), starMaterial(uniforms, "SKY"));
  const field = new T.Points(stars(settings.field, 281), starMaterial(uniforms, "FIELD"));
  const dust = new T.Points(stars(settings.motes, 829), starMaterial(uniforms, "DUST"));
  const particles = [sky, field, dust, ...galaxies.map(({ cluster }) => cluster)];
  sky.renderOrder = -1000;
  field.renderOrder = 1;
  dust.renderOrder = 2;
  scene.add(globe, sky, field, dust);

  let width = 0, height = 0, scale = 1;
  let inTransit = false;
  function resolution() {
    // With no GPU, shade fewer background pixels in motion and restore the
    // full texture detail when the camera settles. The HTML stays full-res.
    const budget = software && inTransit ? 96000 : settings.pixels;
    const pixel = Math.min(devicePixelRatio, settings.dpr, Math.sqrt(budget / (width * height))) * scale;
    const w = Math.round(width * pixel), h = Math.round(height * pixel);
    if (software) {
      // As the pixel budget drops, fewer points are needed for the same
      // apparent density. All stars are seeded in the same world positions.
      const density = inTransit ? 0.34 : 1;
      for (const { geometry } of particles) {
        geometry.setDrawRange(0, Math.round(geometry.attributes.position.count * density));
      }
    }
    uniforms.pixel.value = pixel;
    uniforms.resolution.value.set(w, h);
    renderer.setSize(w, h, false);
  }
  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    resolution();
    for (const { group, spec } of galaxies) place(group, spec, camera.aspect);
    for (const { mesh, spec } of veils) place(mesh, spec, camera.aspect);
    place(globe, planet, camera.aspect);
  }
  resize();
  pose(camera, 1 / legs);
  const compilation = context.getExtension("KHR_parallel_shader_compile")
    ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera);
  const ready = Promise.all([...uploads, compilation]);

  // Track active frames only. Idle twinkling is intentionally throttled and
  // must not be mistaken for poor performance during a swipe.
  let average = 20, samples = 0;
  function adapt(ms: number) {
    average += 0.14 * (Math.min(110, ms) - average);
    if (++samples < 24) return;
    samples = 0;
    const next = average > 32 ? Math.max(0.65, scale - 0.16) : average < 18 ? Math.min(1, scale + 0.08) : scale;
    if (next === scale) return;
    scale = next;
    resolution();
  }

  let last = 0, lastProgress = 0, speed = 0;
  function render(progress: number, now: number) {
    const dt = now - last;
    const delta = Math.abs(progress - lastProgress);
    const moving = last && dt > 0 && dt < 260 && delta < 0.13;
    const velocity = moving ? Math.min(1, 2200 * delta / dt) : 0;
    if (software) {
      // Restore fine detail on the first idle draw, after the phone has
      // settled, so a slow software rasterizer cannot stall the last frame.
      const travelling = delta > 0 && delta < 0.13;
      if (travelling !== inTransit) {
        inTransit = travelling;
        resolution();
      }
    } else if (moving && delta > 0 && speed > 0.05) adapt(dt);
    speed = moving ? T.MathUtils.damp(speed, velocity, 17, dt / 1000) : 0;
    // Close the shutter at the exact landing frame. No residual camera drift.
    const travel = T.MathUtils.smoothstep(Math.abs(Math.sin(progress * legs * Math.PI)), 0, 0.68);
    const boost = speed * travel;
    uniforms.shutter.value = moving ? Math.min(1, 14 / dt) * boost : 0;
    uniforms.time.value += Math.min(0.12, dt / 1000);
    pose(camera, progress, boost);
    const approach = camera.position.z - globe.position.z;
    globe.visible = approach < 35 && approach > -globe.scale.x;
    globe.renderOrder = -approach;
    globe.material.uniforms.visibility.value = 1 - T.MathUtils.smoothstep(approach, 18, 35);
    for (const { group, spec, disc, cluster } of galaxies) {
      const distance = group.position.z - camera.position.z;
      group.visible = distance > -spec.depth * 3.5 && distance < group.scale.x;
      if (!group.visible) continue;
      disc.renderOrder = cluster.renderOrder = distance;
      cluster.material.uniforms.opacity.value = 1 - T.MathUtils.smoothstep(-distance / spec.depth, 1.15, 3.3);
      disc.rotation.z = cluster.rotation.z = uniforms.time.value * 0.0009;
    }
    for (const { mesh, spec } of veils) {
      const distance = mesh.position.z - camera.position.z;
      mesh.visible = distance > -spec.depth * 2.35 && distance < mesh.scale.x;
      if (!mesh.visible) continue;
      mesh.renderOrder = distance;
      mesh.material.uniforms.opacity.value = 1 - T.MathUtils.smoothstep(-distance / spec.depth, 1.1, 2.35);
    }
    renderer.render(scene, camera);
    uniforms.previous.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    last = now;
    lastProgress = progress;
  }

  return {
    ready, resize, render, tier, idle: software ? 4 : settings.idle,
    dispose() {
      disposed = true;
      scene.traverse(object => {
        if (object instanceof T.Mesh || object instanceof T.Points) {
          if (object.geometry !== sheet) object.geometry.dispose();
          object.material.dispose();
        }
      });
      sheet.dispose();
      textures.forEach(texture => texture.dispose());
      renderer.dispose();
    },
  };
}
