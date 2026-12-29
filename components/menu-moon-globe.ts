/** One turn, in seconds. */
const TURN = 48;
/** Keep turning while the menu's closing animation plays. */
const CLOSING = 640;

const vertex = `
  attribute vec2 corner;
  varying vec2 at;
  void main() { at = corner; gl_Position = vec4(corner, 0., 1.); }`;
// A sphere seen straight on: each pixel looks up its own place on the map.
const fragment = `
  precision highp float;
  uniform sampler2D map;
  uniform float spin, pixel;
  varying vec2 at;
  void main() {
    float r = length(at);
    if (r > 1.) discard;
    float z = sqrt(max(0., 1. - r * r));
    // The axis leans slightly, like the moon's own.
    vec2 p = mat2(.9932, .1165, -.1165, .9932) * at;
    vec2 uv = vec2(atan(p.x, z) / 6.2831853 + spin, .5 - asin(clamp(p.y, -1., 1.)) / 3.1415927);
    vec3 color = texture2D(map, uv).rgb;
    float light = .62 + .5 * max(0., dot(vec3(at, z), normalize(vec3(-.35, .45, .82))));
    float alpha = smoothstep(1., 1. - 2. * pixel, r);
    gl_FragColor = vec4(min(color * light * 1.12, 1.) * alpha, alpha);
  }`;

/** A small globe with its own light WebGL program, so the menu does not need Three.js. */
export function createMenuMoon(canvas: HTMLCanvasElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  let ready = false;
  let on = false;
  let frame = 0;
  let last = 0;
  let spin = 0.5;
  let stopTimer = 0;
  let disposed = false;
  let spinAt: WebGLUniformLocation | null = null;
  let pixelAt: WebGLUniformLocation | null = null;

  function setUp(image: HTMLImageElement) {
    if (!gl || disposed) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.flat = "";
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    spinAt = gl.getUniformLocation(program, "spin");
    pixelAt = gl.getUniformLocation(program, "pixel");
    ready = true;
    wake();
  }

  function draw(now: number) {
    frame = 0;
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    // Hidden on small screens.
    if (!gl || !size) return;
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    if (last && !reduced.matches) spin = (spin + Math.min(now - last, 100) / 1000 / TURN) % 1;
    last = now;
    gl.uniform1f(spinAt, -spin);
    gl.uniform1f(pixelAt, 2 / size);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = "";
    if (!reduced.matches) wake();
  }
  function wake() {
    if (ready && on && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function resume() {
    last = 0;
    wake();
  }

  if (!gl) canvas.dataset.flat = "";
  else {
    const image = new Image();
    image.src = "/bg/moon-atlas-preview.webp";
    image.decode().then(() => setUp(image), () => { canvas.dataset.flat = ""; });
  }
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("resize", resume);
  reduced.addEventListener("change", resume);

  return {
    turn(value: boolean) {
      clearTimeout(stopTimer);
      if (value) {
        on = true;
        resume();
      } else stopTimer = window.setTimeout(() => { on = false; }, CLOSING);
    },
    dispose() {
      disposed = true;
      on = false;
      clearTimeout(stopTimer);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("resize", resume);
      reduced.removeEventListener("change", resume);
    },
  };
}
