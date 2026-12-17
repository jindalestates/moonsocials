import * as T from "three";

/**
 * The moon from the supplied design: a photographic 360° atlas wrapped on a
 * sphere with per-pixel bump lighting, plus a layer of dust grains that
 * scatter when the pointer passes over the disc and ripple on click.
 * Ported from the standalone three.js page so it ships with the site.
 */

export type MoonDust = {
  move(x: number, y: number): void;
  leave(): void;
  drag(dx: number): void;
  release(velocity: number): void;
  setDissolve(value: number): void;
  setVisible(visible: boolean): void;
  resize(): void;
  destroy(): void;
};

type Options = { photo: string; reducedMotion: boolean };

const repelRadius = 260;
const pointerRepel = 91;
const rippleSpeed = 0.75;
const highlight = new T.Color("#A0857E");

export function createMoonDust(container: HTMLElement, { photo }: Options): MoonDust | null {
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  container.append(canvas);

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const reveal = { value: 0 };
  const goal = new T.Vector2();
  const field = {
    reveal,
    pointer: { value: goal },
    hit: { value: new T.Vector2() },
    power: { value: 0 },
    radius: { value: 1 },
  };
  const mask = `
    uniform float radius,power,reveal;
    uniform vec2 pointer,hit;
    float affected(vec2 p){
      float hover=1.-smoothstep(.29,1.,distance(p,pointer)/radius);
      float burst=1.-smoothstep(.44,1.32,distance(p,hit)*1.3/radius);
      return max(hover*reveal,burst*power);
    }
  `;

  let disposed = false;
  let frame = 0;
  let previous = performance.now();
  let visible = true;
  let inside = false;
  let until = 0;
  let scale = 1;
  let drag: { id: number; x: number; y: number; moved: boolean } | null = null;

  const scene3 = {
    moon: null as T.Mesh | null,
    dust: null as T.Points | null,
    count: 0,
    coords: new Float32Array(0),
    offset: new Float32Array(0),
    spring: new Float32Array(0),
    seed: new Float32Array(0),
    shifts: null as T.BufferAttribute | null,
    size: { value: 1 },
    map: null as T.Texture | null,
  };

  const loader = new T.TextureLoader();
  loader.load(photo, (map) => {
    if (disposed) {
      map.dispose();
      return;
    }
    build(map);
  });

  function build(map: T.Texture) {
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    map.needsUpdate = true;
    scene3.map = map;
    const unit = 1 / (map.image as { width: number }).width;

    const shell = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { photo: { value: map }, pixel: { value: unit }, ...field },
      vertexShader: `
        varying vec2 atlas;
        varying vec3 eyeNormal;
        void main(){
          atlas=uv+vec2(.25,0.);
          eyeNormal = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D photo;
        uniform float pixel; ${mask}
        varying vec2 atlas;
        varying vec3 eyeNormal;
        float heightAt(vec2 uv){
          return dot(texture2D(photo,uv).rgb,vec3(.2126,.7152,.0722));
        }
        void main(){
          vec2 uv=atlas;
          vec2 dx = vec2(pixel,0.), dy = dx.yx;
          vec2 slope = vec2(heightAt(uv+dx)-heightAt(uv-dx),
                            heightAt(uv+dy)-heightAt(uv-dy));
          vec3 n = normalize(eyeNormal);
          vec3 axis=vec3(viewMatrix*vec4(0.,1.,0.,0.));
          vec3 east=cross(axis,n);
          vec3 bump=east*slope.x+cross(n,east)*slope.y;
          n = normalize(n - .36*(bump-n*dot(n,bump)));
          float d = dot(n,normalize(vec3(-.52,.58,1.)));
          float key = smoothstep(-.085,.13,d)*pow(max(d,.001),.38);
          vec3 diffuse = texture2D(photo,uv).rgb;
          gl_FragColor=vec4(diffuse*(.016+1.04*key),1.-affected(normalize(eyeNormal).xy));
          #include <colorspace_fragment>
        }`,
    });
    const moon = new T.Mesh(new T.SphereGeometry(1, 160, 112), shell);
    scene.add(moon);
    scene3.moon = moon;

    // Uniformly sample the sphere: every grain keeps a permanent home.
    const width = container.clientWidth || 360;
    const count = Math.round(4 * Math.PI * (width / 6) ** 2);
    const coords = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const z = 1 - (2 * (i + 0.5)) / count;
      const r = Math.sqrt(1 - z * z);
      const a = i * 2.39996323;
      coords.set([r * Math.cos(a), r * Math.sin(a), z], i * 3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(coords, 3));
    const offset = new Float32Array(count * 2);
    const shifts = new T.BufferAttribute(offset, 2).setUsage(T.DynamicDrawUsage);
    geo.setAttribute("shift", shifts);
    const seed = Float32Array.from({ length: count * 3 }, () => Math.random());
    const dust = new T.Points(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { size: scene3.size, highlight: { value: highlight }, ...field, photo: { value: map } },
        vertexShader: `
          uniform vec3 highlight; uniform float size; ${mask}
          uniform sampler2D photo;
          attribute vec2 shift;
          varying vec4 tint;
          void main(){
            vec3 n=normalMatrix*position;
            float a=affected(n.xy);
            if(n.z<=0.||a<.001){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;tint=vec4(0.);return;}
            vec4 p=modelViewMatrix*vec4(position,1.);
            p.xy+=shift;
            gl_Position=projectionMatrix*p;
            float heat=smoothstep(.02,.26,length(shift)/radius);
            gl_PointSize=max(1.,size*(1.3+.7*heat));
            vec2 uv=vec2(.5+atan(position.x,position.z)/6.283185,.5+asin(position.y)/3.141593);
            vec3 rock=texture2D(photo,uv).rgb;
            float d=dot(n,normalize(vec3(-.52,.58,1.)));
            float key=smoothstep(-.085,.13,d)*pow(max(d,.001),.38);
            vec3 base=rock*(.032+1.24*key);
            tint=vec4(mix(base,highlight,heat),a*smoothstep(0.,.12,n.z));
          }`,
        fragmentShader: `
          varying vec4 tint;
          void main(){
            float r=length(gl_PointCoord-.5);
            float hot=smoothstep(.22,.9,tint.g-tint.b);
            float core=1.-smoothstep(.32,.5,r*(1.+hot));
            gl_FragColor=vec4(tint.rgb,tint.a*max(core,.25*hot*exp(-10.*r*r)));
            #include <colorspace_fragment>
          }`,
      }),
    );
    dust.renderOrder = 2;
    scene.add(dust);

    Object.assign(scene3, {
      dust,
      count,
      coords,
      offset,
      spring: new Float32Array(count * 4),
      seed,
      shifts,
    });
    resize();
    wake();
  }

  function resize() {
    if (disposed) return;
    const w = container.clientWidth || 1;
    const pixel = Math.min(devicePixelRatio, 2.5);
    renderer.setPixelRatio(pixel);
    renderer.setSize(w, w, false);
    scene3.size.value = pixel;
    field.radius.value = (2 * repelRadius) / w;
    renderer.render(scene, camera);
  }

  function track(e: PointerEvent) {
    const b = container.getBoundingClientRect();
    const x = (2 * (e.clientX - b.left)) / b.width - 1;
    const y = 1 - (2 * (e.clientY - b.top)) / b.height;
    inside = x * x + y * y <= 1;
    if (inside) goal.set(x, y);
    wake();
  }

  function burst() {
    const moon = scene3.moon;
    if (!moon) return;
    const { coords, offset, spring, seed, count } = scene3;
    const c = Math.cos(moon.rotation.y);
    const s = Math.sin(moon.rotation.y);
    until = performance.now() + 1900 / rippleSpeed;
    if (reduce.matches) return;
    field.hit.value.copy(goal);
    field.power.value = 0;
    for (let i = 0; i < count; i++) {
      const j = 3 * i;
      const k = 4 * i;
      if (c * coords[j + 2] - s * coords[j] < 0) continue;
      const x = c * coords[j] + s * coords[j + 2] + offset[2 * i] - goal.x;
      const y = coords[j + 1] + offset[2 * i + 1] - goal.y;
      const f = 1 - Math.hypot(x, y) / (0.79 * scale);
      if (f <= 0) continue;
      const power = 3.8 * scale * (0.2 + 0.8 * f * f) * (0.65 + 0.45 * seed[j]);
      const angle = Math.atan2(y, x) + (seed[j + 1] - 0.5) * 0.9;
      spring[k + 2] += power * Math.cos(angle);
      spring[k + 3] += power * Math.sin(angle);
    }
    wake();
  }

  function simulate(dt: number) {
    const moon = scene3.moon;
    if (!moon) return;
    const { coords, offset, spring, count, shifts } = scene3;
    const c = Math.cos(moon.rotation.y);
    const s = Math.sin(moon.rotation.y);
    const step = dt * rippleSpeed;
    const follow = 1 - Math.pow(0.78, dt * 60);
    const radius = field.radius.value;
    for (let i = 0; i < count; i++) {
      const j = i * 3;
      const k = i * 4;
      const h = i * 2;
      for (let q = k; q < k + 2; q++) {
        spring[q + 2] -= (18 * spring[q] + 7.5 * spring[q + 2]) * step;
        spring[q] += spring[q + 2] * step;
      }
      let x = spring[k];
      let y = spring[k + 1];
      if (inside) {
        const dx = c * coords[j] + s * coords[j + 2] + x - goal.x;
        const dy = coords[j + 1] + y - goal.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < radius * radius && d2 > 0) {
          const d = Math.sqrt(d2);
          const f = ((pointerRepel * radius) / repelRadius) * (1 - d / radius) ** 2 / d;
          x += dx * f;
          y += dy * f;
        }
      }
      offset[h] += (x - offset[h]) * follow;
      offset[h + 1] += (y - offset[h + 1]) * follow;
    }
    if (shifts) shifts.needsUpdate = true;
  }

  function animate(now: number) {
    frame = 0;
    if (disposed || !visible) return;
    const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
    previous = now;
    scale = 500 / (container.clientWidth || 500);
    const moon = scene3.moon;
    const dust = scene3.dust;
    if (moon && dust) {
      if (reduce.matches) {
        reveal.value = 0;
        field.power.value = 0;
        scene3.offset.fill(0);
        scene3.spring.fill(0);
        if (scene3.shifts) scene3.shifts.needsUpdate = true;
      } else {
        // One revolution every three minutes.
        moon.rotation.y = (moon.rotation.y + (dt * Math.PI) / 90) % (2 * Math.PI);
        dust.rotation.y = moon.rotation.y;
        reveal.value = T.MathUtils.damp(reveal.value, Number(inside), inside ? 22 : 14, dt);
        const remaining = (until - now) * rippleSpeed;
        field.power.value =
          T.MathUtils.smoothstep(remaining, 480, 1770) * T.MathUtils.smoothstep(1900 - remaining, 0, 145);
        if (reveal.value > 0.001 || now < until) simulate(dt);
        else if (dust.visible) {
          scene3.offset.fill(0);
          scene3.spring.fill(0);
        }
      }
      dust.visible = reveal.value > 0.001 || field.power.value > 0.001;
    }
    renderer.render(scene, camera);
    // Keep animating while the moon spins or grains are still moving.
    const moving = !reduce.matches || inside || now < until || reveal.value > 0.001;
    if (moving) frame = requestAnimationFrame(animate);
  }

  function wake() {
    if (!frame && visible && !disposed && scene3.moon) {
      previous = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType === "mouse") track(e);
  };
  const onMove = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    track(e);
    if (drag?.id === e.pointerId && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
  };
  const onLeave = () => {
    inside = false;
    wake();
  };
  const onDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    track(e);
    container.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && e.type === "pointerup") burst();
    drag = null;
  };
  const onClick = (e: MouseEvent) => {
    if (!e.detail) {
      goal.set(0, 0);
      burst();
    }
  };
  container.addEventListener("pointerenter", onEnter);
  container.addEventListener("pointermove", onMove);
  container.addEventListener("pointerleave", onLeave);
  container.addEventListener("pointerdown", onDown);
  container.addEventListener("pointerup", onUp);
  container.addEventListener("pointercancel", onUp);
  container.addEventListener("lostpointercapture", onUp);
  container.addEventListener("click", onClick);

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  return {
    move() {},
    leave() {
      onLeave();
    },
    drag() {},
    release() {},
    setDissolve(value: number) {
      container.style.opacity = String(Math.max(0, 1 - value));
      if (value >= 1) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else wake();
    },
    setVisible(next: boolean) {
      visible = next;
      if (next) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    resize,
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointerup", onUp);
      container.removeEventListener("pointercancel", onUp);
      container.removeEventListener("lostpointercapture", onUp);
      container.removeEventListener("click", onClick);
      scene3.map?.dispose();
      scene3.dust?.geometry.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
