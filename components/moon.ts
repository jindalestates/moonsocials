import * as T from "three";

export const axialTilt = T.MathUtils.degToRad(6.688);
export const homeFov = 32;
export const homeDistance = 1 / Math.sin(T.MathUtils.degToRad(homeFov / 2));
/** Idle rotation of the moon, in radians per second. */
export const spinRate = Math.PI / 80;
export const atlasUrl = "/bg/moon-atlas-preview.webp";

export type MoonControls = {
  /** Resolves once the texture is on the GPU and the first frame has drawn. */
  ready: Promise<boolean>;
  getLongitude(): number;
  /** Set the rotation and draw straight away (used by the intro hand-off). */
  setLongitude(value: number): void;
  setHidden(hidden: boolean): void;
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

// Probe the context before constructing a renderer. A blocked WebGL context
// is a supported configuration with a CSS moon and a still galaxy.
export function moonRenderer(canvas: HTMLCanvasElement, powerPreference: WebGLPowerPreference = "default") {
  const options: WebGLContextAttributes = { alpha: true, antialias: false, powerPreference };
  const webgl2 = canvas.getContext("webgl2", options);
  const context = webgl2 ?? canvas.getContext("webgl", options);
  if (!context) throw new Error("WebGL unavailable");
  return new T.WebGLRenderer({ canvas, context, alpha: true, powerPreference });
}

export function createMoon(container: HTMLButtonElement) {
  let renderer: T.WebGLRenderer | undefined;
  try {
    renderer = moonRenderer(document.createElement("canvas"));
  } catch {
    // The CSS atlas still responds to dragging without WebGL.
  }

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(homeFov, 1, 0.1, 10);
  camera.position.z = homeDistance;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const { software, constrained, lightweight, maxTexture, largeMap } = moonQuality(renderer);
  const idleInterval = 1000 / (software ? 12 : 24);
  let lastTime = 0;
  let disposed = false;
  let ready = false;
  let frame = 0;
  let longitude = 0;
  let hidden = false;
  // Dragging sets a target; the rendered offset eases towards it.
  let manualOffset = 0;
  let manualTarget = 0;
  let resolveReady: (value: boolean) => void = () => {};
  const readyPromise = new Promise<boolean>((resolve) => { resolveReady = resolve; });
  if (!renderer) resolveReady(false);

  let material: T.ShaderMaterial | undefined;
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
      body = createMoonBody(material, lightweight);
      scene.add(body.axis);
      renderer.domElement.setAttribute("aria-hidden", "true");
      container.append(renderer.domElement);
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
    body.mesh.rotation.y = longitude + manualOffset;
    renderer.render(scene, camera);
  }

  function setHidden(value: boolean) {
    if (value === hidden) return;
    hidden = value;
    container.inert = hidden;
    lastTime = 0;
    if (!hidden) wake();
  }

  function wake() {
    if (!disposed && !hidden && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    frame = 0;
    // The intro renders its own moon; this one waits until it hands over.
    if (introActive() || hidden) {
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

  moonControls.set(container, {
    ready: readyPromise,
    setHidden,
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
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!renderer || !width || !height) return;
    const limit = software ? 1024 : largeMap ? 3840 : 2048;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, limit / Math.max(width, height)));
    renderer.setSize(width, height, false);
  }
  function refreshSize() {
    resize();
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
    renderer?.domElement.remove();
    renderer?.dispose();
  };
}
