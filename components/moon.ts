import * as T from "three";

export const axialTilt = T.MathUtils.degToRad(6.688);
export const homeFov = 32;
export const homeDistance = 1 / Math.sin(T.MathUtils.degToRad(homeFov / 2));
/** Idle rotation of the moon, in radians per second. */
export const spinRate = Math.PI / 80;
export const atlasUrl = "/bg/moon-atlas.webp";

export type MoonControls = {
  /** Resolves once the texture is on the GPU and the first frame has drawn. */
  ready: Promise<boolean>;
  getLongitude(): number;
  /** Set the rotation and draw straight away (used by the intro hand-off). */
  setLongitude(value: number): void;
};
export const moonControls = new WeakMap<HTMLElement, MoonControls>();

/** The intro owns the screen while `html[data-intro]` is pending or playing. */
export function introActive() {
  const state = document.documentElement.dataset.intro;
  return state === "pending" || state === "playing";
}

/** Shared by the hero moon and the intro flight so both render identically. */
export function createMoonMaterial(map: T.Texture, width: number, height: number) {
  return new T.ShaderMaterial({
    uniforms: { photo: { value: map }, pixel: { value: new T.Vector2(1 / width, 1 / height) } },
    vertexShader: `
      #if __VERSION__ < 300
        #define textureLod texture2DLod
      #endif
      uniform sampler2D photo;
      varying vec2 atlas;
      varying vec3 eyeNormal;
      varying vec3 north;
      void main(){
        atlas=uv+vec2(.25,0.);
        eyeNormal = normalMatrix * normal;
        north = normalMatrix * vec3(0.,1.,0.);
        // Approximate local relief from detail in the photographic atlas.
        float detail = textureLod(photo, atlas, 0.).g - textureLod(photo, atlas, 3.).g;
        vec3 surface = position + normal * clamp(detail * .006, -.002, .002);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(surface,1.);
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform vec2 pixel;
      varying vec2 atlas;
      varying vec3 eyeNormal;
      varying vec3 north;
      float heightAt(vec2 uv){
        return dot(texture2D(photo,uv).rgb,vec3(.2126,.7152,.0722));
      }
      void main(){
        vec2 uv=atlas;
        vec2 dx = vec2(pixel.x,0.), dy = vec2(0.,pixel.y);
        vec2 slope = vec2(heightAt(uv+dx)-heightAt(uv-dx),
                          heightAt(uv+dy)-heightAt(uv-dy));
        vec3 n = normalize(eyeNormal);
        vec3 axis=normalize(north);
        vec3 east=cross(axis,n);
        vec3 bump=east*slope.x+cross(n,east)*slope.y;
        vec3 sun = normalize(vec3(.78,.48,.82));
        float horizon = dot(n, sun);
        n = normalize(n - .85*bump);
        float d = max(dot(n, sun), 0.);
        float key = smoothstep(-.13,.16,horizon) * pow(d,.74);
        vec3 diffuse = texture2D(photo,uv).rgb;
        vec3 earthshine = vec3(.042,.058,.094) * (.8 + .2*n.y);
        gl_FragColor=vec4(diffuse*(earthshine+1.24*key),1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** The tilted sphere; rotate `mesh.rotation.y` for longitude. */
export function createMoonBody(material: T.Material) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 320, 200), material);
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

export function createMoon(container: HTMLButtonElement) {
  let renderer: T.WebGLRenderer | undefined;
  try {
    renderer = new T.WebGLRenderer({ alpha: true });
  } catch {
    // The CSS atlas still responds to dragging without WebGL.
  }

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(homeFov, 1, 0.1, 10);
  // Fit the unit sphere to the canvas while retaining perspective at the limb.
  camera.position.z = homeDistance;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = renderer?.getContext();
  const debugInfo = gl?.getExtension("WEBGL_debug_renderer_info");
  const software = gl && debugInfo && /swiftshader|llvmpipe|software/i.test(
    gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL),
  );
  const idleInterval = 1000 / (software ? 12 : 24);
  let lastTime = 0;
  let disposed = false;
  let ready = false;
  let frame = 0;
  let longitude = 0;
  // Dragging sets a target; the rendered offset eases towards it.
  let manualOffset = 0;
  let manualTarget = 0;
  let resolveReady: (value: boolean) => void = () => {};
  const readyPromise = new Promise<boolean>((resolve) => { resolveReady = resolve; });
  if (!renderer) resolveReady(false);

  let material: T.ShaderMaterial | undefined;
  let body: ReturnType<typeof createMoonBody> | undefined;
  let map: T.Texture | undefined;

  // Share the same-origin preload with the CSS fallback.
  const atlas = new Image();
  atlas.decoding = "async";
  if (renderer) {
    atlas.src = atlasUrl;
    atlas.decode().then(() => {
      if (disposed || !renderer) return;
      map = createMoonTexture(atlas);
      material = createMoonMaterial(map, atlas.naturalWidth, atlas.naturalHeight);
      body = createMoonBody(material);
      scene.add(body.axis);
      renderer.domElement.setAttribute("aria-hidden", "true");
      container.append(renderer.domElement);
      // Upload and compile now, so nothing stalls later (or mid-intro).
      renderer.initTexture(map);
      renderer.compile(scene, camera);
      render();
      ready = true;
      requestAnimationFrame(() => resolveReady(true));
      wake();
    }, () => resolveReady(false));
  }

  function render() {
    if (!renderer || !body) return;
    body.mesh.rotation.y = longitude + manualOffset;
    renderer.render(scene, camera);
  }

  function wake() {
    if (!disposed && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    frame = 0;
    // The intro renders its own moon; this one waits until it hands over.
    if (introActive()) {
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
      wake();
    }
  });
  introWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro"] });

  const observer = new ResizeObserver(resize);
  function resize() {
    if (!renderer) return;
    const size = container.clientWidth;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, (software ? 640 : 2048) / size));
    renderer.setSize(size, size, false);
    // Skip fragment shading for the portion clipped by the hero. Layout
    // offsets ignore transforms, so the cursor effect never shifts this.
    const wrapper = container.parentElement!;
    const left = wrapper.offsetLeft + size / 2;
    // Overscan by two device pixels to avoid a seam at fractional pixel ratios,
    // plus room for the cursor effect's small shift.
    const overscan = Math.ceil(2 / renderer.getPixelRatio()) + 16;
    const bottom = Math.max(0, wrapper.offsetTop + size - window.innerHeight - overscan);
    const width = Math.ceil(window.innerWidth - left) + overscan;
    renderer.setScissor(0, bottom, width, size - bottom);
    renderer.setScissorTest(true);
    if (ready) render();
  }
  resize();
  observer.observe(container);
  window.addEventListener("resize", resize);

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
    window.removeEventListener("resize", resize);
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
