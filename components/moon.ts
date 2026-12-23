import * as T from "three";

export const axialTilt = T.MathUtils.degToRad(6.688);
export const homeFov = 32;
export const homeDistance = 1 / Math.sin(T.MathUtils.degToRad(homeFov / 2));
/** Idle rotation of the moon, in radians per second. */
export const spinRate = Math.PI / 80;
export const atlasUrl = "/bg/moon-atlas-preview.webp";

export type CraterView = {
  focus: number;
  mix: number;
  zoom: number;
  distance: number;
  projectedRadius: number;
  pitch: number;
  longitude: number;
  // The atlas fallback uses the same surface point and projected position.
  u: number;
  v: number;
  screenY: number;
};

export type MoonControls = {
  /** Resolves once the texture is on the GPU and the first frame has drawn. */
  ready: Promise<boolean>;
  getLongitude(): number;
  /** Set the rotation and draw straight away (used by the intro hand-off). */
  setLongitude(value: number): void;
  setCrater(view: CraterView | null): void;
};
export const moonControls = new WeakMap<HTMLElement, MoonControls>();

/** The intro owns the screen while `html[data-intro]` is pending or playing. */
export function introActive() {
  const state = document.documentElement.dataset.intro;
  return state === "pending" || state === "playing";
}

/** Shared by the hero moon and the intro flight so both render identically. */
export function createMoonMaterial(map: T.Texture, width: number, height: number, lightweight = false) {
  return new T.ShaderMaterial({
    defines: lightweight ? { BAKED_RELIEF: 1 } : {},
    uniforms: {
      photo: { value: map },
      pixel: { value: new T.Vector2(1 / width, 1 / height) },
      terrain: { value: null },
      relief: { value: 0 },
    },
    vertexShader: `
      #if __VERSION__ < 300
        #define textureLod texture2DLod
      #endif
      uniform sampler2D photo;
      varying vec2 atlas;
      varying vec3 eyeNormal;
      varying vec3 toCamera;
      varying vec3 north;
      void main(){
        atlas=uv+vec2(.25,0.);
        eyeNormal = normalMatrix * normal;
        north = normalMatrix * vec3(0.,1.,0.);
        vec3 surface = position;
        #ifndef BAKED_RELIEF
          float detail = textureLod(photo, atlas, 0.).g - textureLod(photo, atlas, 3.).g;
          surface += normal * clamp(detail * .006, -.002, .002);
        #endif
        vec4 eye = modelViewMatrix * vec4(surface,1.);
        toCamera = -eye.xyz;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform sampler2D terrain;
      uniform float relief;
      uniform vec2 pixel;
      varying vec2 atlas;
      varying vec3 eyeNormal;
      varying vec3 toCamera;
      varying vec3 north;
      float heightAt(vec2 uv){
        return dot(texture2D(photo,uv).rgb,vec3(.2126,.7152,.0722));
      }
      void main(){
        vec2 uv=atlas;
        vec3 n = normalize(eyeNormal);
        vec3 sun = normalize(vec3(.78,.48,.82));
        float horizon = dot(n, sun);
        #ifndef BAKED_RELIEF
          vec2 dx = vec2(pixel.x,0.), dy = vec2(0.,pixel.y);
          vec2 slope = vec2(heightAt(uv+dx)-heightAt(uv-dx),
                            heightAt(uv+dy)-heightAt(uv-dy));
          vec3 east = cross(normalize(north), n);
          n = normalize(n - .85*(east*slope.x+cross(n,east)*slope.y));
        #endif
        float d = max(dot(n, sun), 0.);
        float key = smoothstep(-.13,.16,horizon) * pow(d,.74);
        vec3 diffuse = texture2D(photo,uv).rgb;
        vec3 earthshine = vec3(.042,.058,.094) * (.8 + .2*n.y);
        vec3 color = diffuse * (earthshine + 1.24 * key);
        if (relief > 0.) {
          // The baked terrain covers the first quarter of the atlas in U
          // and the northern two thirds in latitude.
          vec2 st = vec2(fract(uv.x) * 4., (uv.y - 1./3.) * 1.5);
          vec2 edge = min(st, 1. - st);
          float fade = smoothstep(0., .06, min(edge.x, edge.y));
          float shade = texture2D(terrain, st).r;
          vec3 cold = vec3(.22, .34, .48);
          vec3 terrainColor = cold * (.012 + pow(shade, 1.35) * 1.4) * mix(.65, 1., diffuse.r);
          color = mix(color, terrainColor, relief * fade);
        }
        // Use the viewing angle for a soft subpixel limb without a full
        // multisampled framebuffer, even as the intro camera approaches.
        float edge = dot(normalize(eyeNormal), normalize(toCamera));
        float alpha = smoothstep(0., max(fwidth(edge), .012), edge);
        gl_FragColor=vec4(color, alpha);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= alpha;
      }`,
  });
}

/** The tilted sphere; rotate `mesh.rotation.y` for longitude. */
export function createMoonBody(material: T.Material, lightweight = false) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, lightweight ? 144 : 320, lightweight ? 90 : 200), material);
  const axis = new T.Group();
  axis.rotation.z = axialTilt;
  axis.add(mesh);
  return { axis, mesh };
}

export function createMoonTexture(image: HTMLImageElement) {
  const map = new T.Texture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

export function moonQuality(renderer?: T.WebGLRenderer) {
  const gl = renderer?.getContext();
  const debugInfo = gl?.getExtension("WEBGL_debug_renderer_info");
  const software = !!gl && !!debugInfo && /swiftshader|llvmpipe|software/i.test(
    gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL),
  );
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const constrained = device.connection?.saveData || (device.deviceMemory ?? 8) <= 2;
  const lightweight = software || constrained;
  const maxTexture = renderer?.capabilities.maxTextureSize ?? 4096;
  const largeMap = !lightweight && maxTexture >= 8192 && (device.deviceMemory ?? 8) >= 8
    && matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
  return { software, constrained, lightweight, maxTexture, largeMap };
}

export function createMoon(container: HTMLButtonElement) {
  let renderer: T.WebGLRenderer | undefined;
  try {
    renderer = new T.WebGLRenderer({ alpha: true });
  } catch {
    // The CSS atlas still responds to dragging without WebGL.
  }

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(homeFov, 1, 0.1, 10);
  const orbitAxis = new T.Vector3(Math.cos(axialTilt), Math.sin(axialTilt), 0);
  camera.position.z = homeDistance;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const { software, constrained, lightweight, maxTexture, largeMap } = moonQuality(renderer);
  const idleInterval = 1000 / (software ? 12 : 24);
  let lastTime = 0;
  let disposed = false;
  let ready = false;
  let frame = 0;
  let longitude = 0;
  let crater: CraterView | null = null;
  let entryLongitude = 0;
  let turnOffset = 0;
  // Dragging sets a target; the rendered offset eases towards it.
  let manualOffset = 0;
  let manualTarget = 0;
  let resolveReady: (value: boolean) => void = () => {};
  const readyPromise = new Promise<boolean>((resolve) => { resolveReady = resolve; });
  if (!renderer) resolveReady(false);

  let material: T.ShaderMaterial | undefined;
  let terrain: T.Texture | undefined;
  let body: ReturnType<typeof createMoonBody> | undefined;
  let map: T.Texture | undefined;
  let upgrading = false;

  // The flight and first frame use the same lightweight photograph. Once
  // landed, refine it in place without touching the camera or mesh.
  function upgrade() {
    if (upgrading || disposed || document.hidden || introActive() || constrained
        || maxTexture < 4096 || (renderer && !ready)) return;
    upgrading = true;
    const image = new Image();
    image.fetchPriority = "low";
    image.decoding = "async";
    image.src = largeMap ? "/bg/moon-atlas-8k.webp" : "/bg/moon-atlas-4k.webp";
    image.decode().then(() => {
      if (disposed) return;
      if (!renderer || !material || !map) {
        container.style.setProperty("--moon-map", `url("${image.src}")`);
        return;
      }
      const next = createMoonTexture(image);
      if (!lightweight) next.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      renderer.initTexture(next);
      material.uniforms.photo.value = next;
      material.uniforms.pixel.value.set(1 / image.naturalWidth, 1 / image.naturalHeight);
      map.dispose();
      map = next;
      render();
    }, () => { /* Keep the already visible preview if the larger map fails. */ });
  }

  // Share the same-origin preload with the CSS fallback.
  const atlas = new Image();
  atlas.decoding = "async";
  if (renderer) {
    atlas.src = atlasUrl;
    atlas.decode().then(() => {
      if (disposed || !renderer) return;
      map = createMoonTexture(atlas);
      material = createMoonMaterial(map, atlas.naturalWidth, atlas.naturalHeight, lightweight);
      material.uniforms.terrain.value = terrain ?? null;
      body = createMoonBody(material, lightweight);
      scene.add(body.axis);
      renderer.domElement.setAttribute("aria-hidden", "true");
      container.append(renderer.domElement);
      container.style.removeProperty("clip-path");
      container.style.removeProperty("background-size");
      // Upload and compile now, so nothing stalls later (or mid-intro).
      renderer.initTexture(map);
      renderer.compile(scene, camera);
      render();
      ready = true;
      requestAnimationFrame(() => resolveReady(true));
      upgrade();
      wake();
    }, () => resolveReady(false));
  } else {
    upgrade();
  }

  function render() {
    if (!renderer || !body || !material) return;
    material.uniforms.relief.value = terrain && crater ? crater.mix : 0;
    body.mesh.rotation.y = crater
      ? T.MathUtils.lerp(entryLongitude, crater.longitude + turnOffset, crater.mix)
      : longitude + manualOffset;
    // During a close-up, most of the virtual sphere is below the fold.
    // Shade only the visible top strip, with a small margin for parallax.
    if (crater) {
      const hidden = Math.floor(height * 0.48 * crater.mix);
      renderer.setScissor(0, hidden, width, height - hidden);
      renderer.setScissorTest(true);
    }
    renderer.render(scene, camera);
    if (crater) renderer.setScissorTest(false);
  }

  // Keep the extra terrain download off the intro's critical path.
  const loadTerrain = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    loadTerrain.disconnect();
    const url = largeMap ? "/bg/crater-light-hd.webp" : "/bg/crater-light.webp";
    new T.TextureLoader().load(url, (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      // Only the scalar lighting term is sampled, no colour channels.
      if (renderer?.capabilities.isWebGL2) texture.format = T.RedFormat;
      terrain = texture;
      if (material) material.uniforms.terrain.value = texture;
      if (crater) render();
    });
  }, { rootMargin: "100% 0px" });
  const work = document.getElementById("work");
  if (renderer && work) loadTerrain.observe(work);

  function wake() {
    if (!disposed && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    frame = 0;
    // The intro renders its own moon; this one waits until it hands over.
    if (introActive() || crater) {
      lastTime = 0;
      return;
    }
    const easing = Math.abs(manualTarget - manualOffset) > 1e-4;
    // Limit idle rendering on software GPUs.
    if (!drag && !easing && !reducedMotion.matches && time - lastTime < idleInterval - 1) {
      wake();
      return;
    }
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
    lastTime = time;
    if (!drag && !reducedMotion.matches) longitude = (longitude + spinRate * dt) % (2 * Math.PI);
    manualOffset += (manualTarget - manualOffset) * (1 - Math.pow(1 - 0.16, dt * 60 || 1));
    if (ready && renderer) render();
    else {
      const position = 50 - ((longitude + manualOffset) * 100) / Math.PI;
      container.style.backgroundPosition = `center, ${position}% 50%`;
    }
    if (drag || easing || !reducedMotion.matches) wake();
  }

  function setOffset(angle: number) {
    manualTarget = T.MathUtils.clamp(angle, -axialTilt, axialTilt);
    wake();
  }

  let diameter = 0;
  let width = 0;
  let height = 0;

  function frameCrater(view: CraterView) {
    camera.quaternion.setFromAxisAngle(orbitAxis, view.pitch);
    camera.position.set(0, 0, view.distance).applyQuaternion(camera.quaternion);
    camera.zoom = view.zoom;
    // Crop the top of the projected sphere into a wide strip. Moving the
    // projection centre down by the added radius keeps the horizon still.
    camera.setViewOffset(width, diameter, 0, (1 - view.projectedRadius) * diameter / 2, width, height);
    container.style.setProperty("--crater-y", `${view.screenY * diameter}px`);
    container.style.setProperty("--focus", String(view.focus));
    if (!ready) {
      const size = 3 * diameter * view.projectedRadius;
      const homeU = 0.5 - entryLongitude * 2 / (3 * Math.PI);
      const targetU = view.u + Math.round(homeU - 0.24);
      const x = width / 2 - T.MathUtils.lerp(homeU, targetU, view.mix) * size;
      const y = T.MathUtils.lerp(0.5, view.screenY, view.mix) * diameter
        - T.MathUtils.lerp(0.5, view.v, view.mix) * size / 2;
      container.style.backgroundSize = `cover, ${size}px ${size / 2}px`;
      container.style.backgroundPosition = `center, ${x}px ${y}px`;
      const radius = diameter * view.projectedRadius / 2;
      container.style.clipPath = `circle(${radius}px at 50% ${radius}px)`;
    }
  }

  function setCrater(view: CraterView | null) {
    if (!view && !crater) return;
    if (view && crater && view.distance === crater.distance && view.zoom === crater.zoom && view.longitude === crater.longitude
        && view.pitch === crater.pitch && view.mix === crater.mix) return;
    const changeFrame = !!view !== !!crater;
    if (view && !crater) {
      entryLongitude = longitude + manualOffset;
      turnOffset = Math.round((entryLongitude - view.longitude) / (2 * Math.PI)) * 2 * Math.PI;
    }
    crater = view;
    if (changeFrame) {
      container.inert = !!view;
      container.toggleAttribute("data-crater", !!view);
      resize();
    }
    if (view) {
      frameCrater(view);
    } else {
      camera.quaternion.identity();
      camera.position.set(0, 0, homeDistance);
      camera.aspect = 1;
      camera.zoom = 1;
      camera.clearViewOffset();
      container.style.removeProperty("clip-path");
      container.style.removeProperty("background-size");
      lastTime = 0;
      wake();
    }
    if (ready) render();
  }

  moonControls.set(container, {
    ready: readyPromise,
    setCrater,
    getLongitude: () => longitude,
    setLongitude(value) {
      longitude = value;
      lastTime = 0;
      render();
    },
  });

  // Resume as soon as the intro finishes (or is cancelled).
  const introWatch = new MutationObserver(() => {
    if (!introActive()) {
      lastTime = 0;
      upgrade();
      wake();
    }
  });
  introWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro"] });

  function resize() {
    width = container.clientWidth;
    height = container.clientHeight;
    diameter = container.parentElement!.clientWidth;
    if (!renderer || !width || !height) return;
    const limit = software ? (crater ? 1366 : 1024) : largeMap ? 3840 : 2048;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, limit / Math.max(width, height)));
    renderer.setSize(width, height, false);
  }
  function refreshSize() {
    resize();
    if (crater) frameCrater(crater);
    if (ready) render();
  }
  const observer = new ResizeObserver(refreshSize);
  resize();
  observer.observe(container);
  window.addEventListener("resize", refreshSize);

  let drag: { id: number; x: number; offset: number } | undefined;
  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    container.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, offset: manualTarget };
    wake();
  }

  function move(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    const distance = (event.clientX - drag.x) / container.clientWidth;
    setOffset(drag.offset + distance * Math.PI);
  }

  function end(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    wake();
  }

  const step = axialTilt / 3;
  function keydown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setOffset(manualTarget + (event.key === "ArrowLeft" ? -step : step));
  }

  function activate(event: MouseEvent) {
    if (event.detail === 0) setOffset(manualTarget >= axialTilt ? 0 : manualTarget + step);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    upgrade();
    wake();
  }
  document.addEventListener("visibilitychange", syncMotion);
  reducedMotion.addEventListener("change", syncMotion);
  wake();
  container.addEventListener("pointerdown", start);
  container.addEventListener("pointermove", move);
  container.addEventListener("lostpointercapture", end);
  container.addEventListener("keydown", keydown);
  container.addEventListener("click", activate);

  return () => {
    moonControls.delete(container);
    disposed = true;
    resolveReady(false);
    cancelAnimationFrame(frame);
    introWatch.disconnect();
    loadTerrain.disconnect();
    observer.disconnect();
    window.removeEventListener("resize", refreshSize);
    document.removeEventListener("visibilitychange", syncMotion);
    reducedMotion.removeEventListener("change", syncMotion);
    container.removeEventListener("pointerdown", start);
    container.removeEventListener("pointermove", move);
    container.removeEventListener("lostpointercapture", end);
    container.removeEventListener("keydown", keydown);
    container.removeEventListener("click", activate);
    body?.mesh.geometry.dispose();
    material?.dispose();
    map?.dispose();
    terrain?.dispose();
    renderer?.domElement.remove();
    renderer?.dispose();
  };
}
