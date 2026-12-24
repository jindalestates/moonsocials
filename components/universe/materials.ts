import * as T from "three";
import type { spirals } from "./route";

// The maps contain densities, not sRGB photographs. Grade the emissions in
// display space and composite with premultiplied light and extinction.
const gasLayer = {
  transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
};
const gasVertex = /* glsl */ `
  varying vec2 coord;
  varying float depth;
  #ifndef DISC
    uniform float time, phase;
    varying vec2 wind;
  #endif
  void main() {
    vec3 p = position;
    coord = uv;
    #ifdef DISC
      p.z += .036 * p.x * sin(p.y * 7.) + .022 * sin(p.x * 9.) * p.y;
    #else
      wind = vec2(sin(phase + time * .026), cos(phase + time * .019));
      p.z += .15 * sin(p.x * 3.1) * cos(p.y * 3.8) + .21 * p.y * p.y;
    #endif
    vec4 view = modelViewMatrix * vec4(p, 1.);
    depth = -view.z;
    gl_Position = projectionMatrix * view;
  }`;

export function galaxyMaterial(map: T.Texture, spec: typeof spirals[number]) {
  return new T.ShaderMaterial({
    ...gasLayer,
    defines: { DISC: 1 },
    uniforms: {
      map: { value: map },
      oldStars: { value: new T.Vector3(...spec.core) },
      youngStars: { value: new T.Vector3(...spec.stars) },
      ionised: { value: new T.Vector3(...spec.gas) },
      extent: { value: spec.depth },
    },
    vertexShader: gasVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 oldStars, youngStars, ionised;
      uniform float extent;
      varying vec2 coord;
      varying float depth;
      void main() {
        vec2 p = coord * 2. - 1.;
        float r = length(p);
        if (r > 1.) discard;
        vec3 density = texture2D(map, coord, -.4).rgb;
        float bulge = exp(-r * 19.) + 2.6 * exp(-r * 70.);
        vec3 emission = oldStars * (density.r * .77 + bulge)
          + youngStars * density.g * .94 + ionised * density.b * .66;
        float opacity = smoothstep(.5, 6., depth) * (1. - smoothstep(1.1, 3.4, depth / extent));
        vec3 lit = 1. - exp(-emission * 1.25);
        gl_FragColor = vec4(lit, min(.92, density.r + density.g * .33)) * opacity;
      }`,
  });
}

export function mistMaterial(
  map: T.Texture, tint: number, intensity: number, phase: number, time: T.IUniform<number>, lightweight: boolean,
) {
  return new T.ShaderMaterial({
    ...gasLayer,
    defines: lightweight ? { SIMPLE_MIST: 1 } : {},
    uniforms: {
      map: { value: map }, time,
      hue: { value: new T.Color(tint).convertLinearToSRGB() },
      phase: { value: phase * 3.1 }, light: { value: intensity },
      opacity: { value: 1 },
    },
    vertexShader: gasVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float light, opacity;
      uniform vec3 hue;
      varying vec2 coord, wind;
      varying float depth;
      void main() {
        vec2 q = coord * 2. - 1.;
        float r2 = dot(q, q);
        if (r2 > 1.) discard;
        float edge = 1. - smoothstep(.14, 1., r2);
        vec3 gas = texture2D(map, coord + .012 * wind, -.32).rgb;
        float depthFade = smoothstep(.3, 4., depth);
        #ifdef SIMPLE_MIST
          float filament = gas.g * .61;
        #else
          float dust = texture2D(map, .32 + .51 * q.yx - .02 * wind).b;
          float filament = gas.g * (.35 + .85 * dust);
        #endif
        float density = gas.r * gas.r * (1. - gas.b * .83);
        vec3 ray = hue * (density * .66 + filament * .34);
        vec3 highlight = mix(hue, vec3(.89,.92,1.), .44) * filament * density;
        gl_FragColor = vec4(ray + highlight, .22 + .58 * gas.b) *
          (edge * opacity * light * depthFade);
      }`,
  });
}

export type SkyUniforms = {
  time: T.IUniform<number>;
  pixel: T.IUniform<number>;
  resolution: T.IUniform<T.Vector2>;
  previous: T.IUniform<T.Matrix4>;
  shutter: T.IUniform<number>;
};

export function starMaterial(uniforms: SkyUniforms, kind: "FIELD" | "ARM" | "DUST" | "SKY") {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { ...uniforms, opacity: { value: 1 } },
    defines: { [kind]: 1 },
    vertexShader: /* glsl */ `
      attribute vec3 light;
      uniform float time, pixel, shutter, opacity;
      uniform mat4 previous;
      uniform vec2 resolution;
      varying vec3 tint;
      varying vec2 trail;
      varying float diameter, radius;
      void main() {
        float seed = light.z;
        float power = light.x;
        vec3 point = position;
        #ifdef DUST
          point.xy += .056 * vec2(sin(time * .16 + seed), cos(time * .11 + seed));
        #endif
        vec4 eye = modelViewMatrix * vec4(point, 1.);
        float distanceToEye = -eye.z;
        vec4 clip = projectionMatrix * eye;
        gl_Position = clip;
        vec3 color = mix(vec3(.65,.78,1.), vec3(1.,.78,.61), light.y);
        float intensity = .93 + .07 * sin(seed + time * (.55 + .85 * light.y));
        float size = .92 + power * 2.6;
        trail = vec2(0.);
        #ifdef SKY
          size *= 1.22;
          intensity *= .33 + .75 * power;
        #else
          float proximity = clamp(16. / max(1., distanceToEye), .24, 3.1);
          intensity *= smoothstep(.65, 3.2, distanceToEye);
          #ifdef ARM
            size *= .46 + .52 * proximity;
            intensity *= (.12 + .83 * power) * min(1., proximity * 1.3);
          #else
            size *= .7 + .85 * proximity;
            intensity *= (1. - smoothstep(10., 47., distanceToEye));
            #ifdef DUST
              size *= 2.2;
              intensity *= .13;
            #else
              intensity *= .36 + .76 * power;
            #endif
          #endif
          if (clip.w > .2 && shutter > .01) {
            vec4 old = previous * modelMatrix * vec4(point, 1.);
            vec2 motion = (clip.xy / clip.w - old.xy / max(.2, old.w)) * resolution * .5;
            float cap = pixel * (3. + 3.2 * proximity);
            trail = motion * min(shutter, cap / max(.01, length(motion)));
            intensity *= 1. - .27 * length(trail) / cap;
          }
        #endif
        radius = max(.42, .4 * pixel * size);
        diameter = max(2., radius * 5. + length(trail));
        gl_PointSize = diameter;
        tint = color * intensity * opacity;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 tint;
      varying vec2 trail;
      varying float diameter, radius;
      void main() {
        vec2 p = (gl_PointCoord - .5) * vec2(1., -1.) * diameter;
        float t = clamp(dot(p, trail) / max(.001, dot(trail, trail)), -.5, .5);
        p = (p - t * trail) / radius;
        float r2 = dot(p, p);
        float profile = exp(-r2 * 1.48) + .12 * exp(-r2 * .54);
        gl_FragColor = vec4(tint * profile, 1.);
      }`,
  });
}

// Grazing light on a banded atmosphere. The night side writes depth, so
// stars and the following galaxy really pass behind the planet's limb.
export function planetMaterial(map: T.Texture, time: T.IUniform<number>) {
  return new T.ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: map }, time, visibility: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 ray, eye, light;
      void main() {
        // Enlarge the geometry just enough to include the atmosphere.
        // Intersect the true radius per pixel for a smooth grazing horizon.
        mat3 basis = mat3(modelViewMatrix);
        eye = -modelViewMatrix[3].xyz * basis / dot(basis[0], basis[0]);
        light = normalize(vec3(.68,.88,-.84) * basis);
        ray = position * 1.06 - eye;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.06, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float time, visibility;
      varying vec3 ray, eye, light;
      void main() {
        vec3 direction = normalize(ray);
        vec3 closest = eye - direction * dot(eye, direction);
        float r2 = dot(closest, closest);
        float aa = max(.0001, fwidth(r2) * .75);
        float disc = 1. - smoothstep(1. - aa, 1. + aa, r2);
        float view = sqrt(max(0., 1. - r2));
        vec3 surface = normalize(closest - direction * view);
        float sun = dot(surface, light);
        float day = smoothstep(-.14,.62,sun);
        vec2 uv = vec2(surface.x + .04 * sin(time * .021), surface.y);
        vec3 swirl = texture2D(map, .5 + .46 * uv).rgb;
        float latitude = surface.y * 64. + 1.65 * swirl.r;
        float bands = .56 + .13 * sin(latitude) + .07 * sin(3.4 * latitude);
        vec3 layer = texture2D(map, vec2(.5 + .4 * uv.x, .5 + .42 * sin(latitude * .32))).rgb;
        vec3 terrain = mix(vec3(.17,.1,.16), vec3(.82,.51,.37), bands + .34 * swirl.r - .38 * swirl.b);
        vec3 color = vec3(.009,.01,.027) + terrain * day * (.4 + .39 * layer.r);
        float rim = pow(1. - view, 5.);
        color += vec3(.54,.36,.34) * rim * (.16 + day);
        color += vec3(.48,.51,.79) * pow(1. - view, 14.) * (.24 + day);
        float air = exp(-max(0., r2 - 1.) * 52.) * (.12 + .52 * day);
        float alpha = mix(air, 1., disc);
        gl_FragColor = vec4(mix(vec3(.7,.64,.85), color, disc), visibility * alpha);
      }`,
  });
}
