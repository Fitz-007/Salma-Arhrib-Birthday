import { bouquets } from "./bouquets";
import type { discs as discList } from "./discs";

// Real jewel cases in WebGL2: clear plastic that reflects a studio, and a CD whose rainbow
// is worked out from its track spacing (a diffraction grating). Sizes are in units of 10 cm.
export type DiscState = { position: number; held: boolean; turn: { x: number; y: number }; open: boolean; playing: boolean; shelf: number };
type Disc = (typeof discList)[number];
type M = Float32Array;

const W = 1.42, H = 1.25, D = .104, HINGE = -W / 2 + .13, CD_X = .065, CD_R = .6;

const identity = (): M => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function mul(a: M, b: M): M {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return out;
}
const move = (x: number, y: number, z: number) => { const m = identity(); m[12] = x; m[13] = y; m[14] = z; return m; };
function turnOn(axis: 0 | 1 | 2, angle: number) {
  const m = identity(), c = Math.cos(angle), s = Math.sin(angle), a = (axis + 1) % 3, b = (axis + 2) % 3;
  m[a * 4 + a] = c; m[b * 4 + b] = c; m[a * 4 + b] = s; m[b * 4 + a] = -s;
  return m;
}
const chain = (...list: M[]) => list.reduce(mul);

// Vertex = position, normal, uv, face size.
function quad(out: number[], o: number[], u: number[], v: number[]) {
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const lu = Math.hypot(...u), lv = Math.hypot(...v), ln = Math.hypot(...n);
  for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]])
    out.push(o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t, n[0] / ln, n[1] / ln, n[2] / ln, s, t, lu, lv);
}
function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const out: number[] = [], w = x1 - x0, h = y1 - y0, d = z1 - z0;
  quad(out, [x0, y0, z1], [w, 0, 0], [0, h, 0]); quad(out, [x1, y0, z0], [-w, 0, 0], [0, h, 0]);
  quad(out, [x1, y0, z1], [0, 0, -d], [0, h, 0]); quad(out, [x0, y0, z0], [0, 0, d], [0, h, 0]);
  quad(out, [x0, y1, z1], [w, 0, 0], [0, 0, -d]); quad(out, [x0, y0, z0], [w, 0, 0], [0, 0, d]);
  return out;
}
function ring(inner: number, outer: number, z: number, back = false) {
  const out: number[] = [], steps = 96;
  const point = (r: number, i: number) => {
    const a = i / steps * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
    out.push(x, y, z, 0, 0, back ? -1 : 1, x / outer / 2 + .5, y / outer / 2 + .5, outer, outer);
  };
  for (let i = 0; i < steps; i++) {
    const order: [number, number][] = [[inner, i], [outer, i], [outer, i + 1], [inner, i], [outer, i + 1], [inner, i + 1]];
    for (const [r, k] of back ? order.reverse() : order) point(r, k);
  }
  return out;
}

const VERTEX = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec2 size;
uniform mat4 model, viewProj; out vec3 vPos, vN, vLocal; out vec2 vUv, vSize;
void main(){ vec4 w = model * vec4(p,1.); vPos = w.xyz; vN = mat3(model) * n; vLocal = p; vUv = uv; vSize = size; gl_Position = viewProj * w; }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPos, vN, vLocal; in vec2 vUv, vSize;
layout(location=0) out vec4 color; layout(location=1) out vec4 cocOut;
uniform mat4 model; uniform vec3 eye; uniform sampler2D tex; uniform int mode; uniform float alpha; uniform float uCoc;

// A dark photo studio on near-black: two tall key softboxes, bright strip lights that
// sweep the plastic as bars, an overhead panel and a soft floor bounce.
vec3 studio(vec3 r){
  r = normalize(r);
  float a = atan(r.x, r.z), up = r.y;
  vec3 c = vec3(.012,.014,.02);
  c += vec3(1.25,1.2,1.12) * smoothstep(.17,.015,abs(a+.9))  * smoothstep(.9,.08,abs(up-.08));
  c += vec3(.82,.9,1.08)   * smoothstep(.12,.012,abs(a-1.2)) * smoothstep(.82,.12,abs(up+.05));
  c += vec3(1.0) * smoothstep(.016,.0,abs(a+.18+up*.4));
  c += vec3(.6)  * smoothstep(.013,.0,abs(a-.62-up*.28));
  c += vec3(.62,.64,.7) * smoothstep(.5,.96,up);
  c += vec3(.15,.14,.13) * smoothstep(-.15,-.95,up);
  return c;
}
vec3 spectrum(float nm){
  float t = (nm - 400.) / 300.;
  vec3 c = clamp(1. - abs(vec3(t) - vec3(.82,.5,.2)) * vec3(3.2,3.6,3.8), 0., 1.);
  return c * smoothstep(0.,.08,t) * smoothstep(1.,.9,t);
}
// Tracks are circles 1600 nm apart, so the grating runs outward from the middle.
vec3 rainbow(vec3 radial, vec3 V){
  vec3 sum = vec3(0.);
  for (int i = 0; i < 2; i++) {
    vec3 L = normalize(i == 0 ? vec3(-.75,.55,.6) : vec3(.8,-.15,.55));
    float path = abs(dot(radial, L + V)) * 1600.;
    for (int m = 1; m < 4; m++) sum += spectrum(path / float(m)) / float(m);
  }
  return sum;
}
void main(){
  cocOut = vec4(uCoc);           // how much this case is out of focus (same for all its pixels)
  vec3 V = normalize(eye - vPos), N = normalize(vN);
  if (dot(N,V) < 0.) N = -N;
  float fresnel = .04 + .96 * pow(1. - abs(dot(N,V)), 5.);
  if (mode == 0) {
    // Clear polystyrene with a faint cool tint. Bevelled edges bend the reflection and flare.
    vec2 e = min(vUv, 1. - vUv) * vSize;
    float rim = 1. - smoothstep(.0, .02, min(e.x, e.y));
    vec2 side = sign(vUv - .5) * vec2(1. - smoothstep(0.,.028,e.x), 1. - smoothstep(0.,.028,e.y));
    vec3 bent = normalize(N + mat3(model) * vec3(side, 0.) * 1.05);
    vec3 R = reflect(-V, N);
    vec3 refl = studio(R);
    vec3 glint = studio(reflect(-V, bent));
    vec3 spec = pow(max(refl, 0.), vec3(2.4)) * 1.5;      // sharp clearcoat highlight
    vec3 tint = vec3(.9,.96,1.);
    vec3 c = refl * (fresnel * 1.25 + .045) * tint + spec * (fresnel + .12)
           + glint * rim * 1.15 + vec3(rim) * .2;
    // Clear plastic ADDS its reflections but stays see-through where it mirrors the dark room,
    // so only the bright strips and edges paint over the disc. Opacity tracks that brightness.
    float lum = max(max(c.r, c.g), c.b);
    float opacity = clamp(rim * .5 + fresnel * .12 + lum * .28, 0., .9);
    color = vec4(c * opacity, opacity) * alpha;
    return;
  }
  if (mode == 2) {
    vec3 c = texture(tex, vec2(vUv.x, 1. - vUv.y)).rgb * (.72 + .28 * max(dot(N, normalize(vec3(-.3,.5,.8))), 0.));
    color = vec4(c + studio(reflect(-V,N)) * fresnel * .2, 1.) * alpha;
    return;
  }
  if (mode == 5) {
    // Opaque black polystyrene tray: glossy, catches sharp studio highlights and a bright moulded edge.
    vec3 refl = studio(reflect(-V, N));
    vec3 spec = pow(max(refl, 0.), vec3(3.2)) * 1.3;
    vec3 c = vec3(.016,.017,.02) + refl * (fresnel * .55 + .03) + spec * (fresnel * .6 + .16) + vec3(fresnel) * .13;
    color = vec4(c, 1.) * alpha;
    return;
  }
  vec2 q = vUv * 2. - 1.; float r = length(q);
  vec3 radial = normalize(mat3(model) * vec3(q / max(r, .001), 0.));
  vec3 mirror = studio(reflect(-V, N));
  if (mode == 4) {
    // The dark rosette hub that grips the disc: fine sprung teeth around a black spindle hole.
    float ang = atan(q.y, q.x);
    float teeth = smoothstep(.42, .58, fract(ang / 6.28318 * 12.));
    vec3 darkPlastic = vec3(.05) + mirror * .32 + pow(max(mirror,0.), vec3(3.)) * .7;
    vec3 c = mix(vec3(.02), darkPlastic, teeth);
    float hole = step(r, .26);                       // spindle hole
    c = mix(c, vec3(.0), hole);
    float body = clamp(smoothstep(.34,.4,r) * (teeth*.7+.3) + step(r,.3), 0., 1.);
    color = vec4(c, 1.) * alpha * body;
    return;
  }
  vec3 silver = vec3(.42,.43,.46) + mirror * .55 + rainbow(radial, V) * mix(.22, .75, smoothstep(.34,.4,r));
  vec3 c = silver;
  if (mode == 1) {
    vec3 art = texture(tex, vec2(vUv.x, 1. - vUv.y)).rgb * (.86 + .14 * max(dot(N, normalize(vec3(-.3,.5,.8))), 0.));
    art += mirror * (.06 + fresnel) * .5 + rainbow(radial, V) * .07;
    float printed = smoothstep(.335,.345,r) * (1. - smoothstep(.968,.975,r));
    c = mix(silver * (r < .34 ? .75 : 1.), art, printed);
    c += vec3(.25) * (smoothstep(.008,.0,abs(r-.25)) + smoothstep(.006,.0,abs(r-.335)));
  }
  color = vec4(c, 1.) * alpha;
}`;

// Depth-of-field pass: a fullscreen triangle that blurs each pixel by its circle of confusion,
// so the front case stays sharp and the ones behind melt away like the reference.
const DOF_VERTEX = `#version 300 es
out vec2 uv;
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const DOF_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D scene, cocTex; uniform vec2 px; uniform float maxR; uniform float time;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float coc = texture(cocTex, uv).r;
  float R = coc * maxR;
  vec4 c = texture(scene, uv);
  if (R >= .75) {
    vec4 sum = vec4(0.); float wsum = 0.;
    for (int i = 0; i < 24; i++) {
      float a = float(i) * 2.3998277;                 // golden-angle spiral of taps
      float rr = R * sqrt((float(i) + .5) / 24.);
      vec2 o = vec2(cos(a), sin(a)) * rr * px;
      float w = texture(cocTex, uv + o).r >= coc - .15 ? 1. : .25;  // bias to equally-blurred samples
      sum += texture(scene, uv + o) * w; wsum += w;
    }
    c = sum / wsum;
  }
  // Soft lens bloom: only the brightest specular hotspots bleed a little glow.
  vec3 bloom = vec3(0.);
  for (int i = 0; i < 8; i++) {
    float a = float(i) / 8. * 6.28318;
    bloom += max(texture(scene, uv + vec2(cos(a), sin(a)) * px * 5.).rgb - .92, 0.);
  }
  c.rgb += bloom * .06;
  // Soft highlight rolloff: bright reflections keep their shape instead of clipping to flat white,
  // and only the highlights are touched, so mid-tones and dark plastic stay as they are.
  float b = max(max(c.r, c.g), c.b);
  c.rgb = mix(c.rgb, 1. - exp(-c.rgb), smoothstep(.62, 1.1, b));
  // Vignette and a whisper of film grain, for a photographed finish.
  vec2 d = uv - .5;
  c.rgb *= 1. - dot(d, d) * .55;
  c.rgb += (hash(uv * 997. + time) - .5) * .022 * c.a;
  color = c;
}`;

function picture(src: string) {
  return new Promise<HTMLImageElement | null>(done => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });
}
function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  return [canvas, canvas.getContext("2d")!] as const;
}
function arcText(g: CanvasRenderingContext2D, text: string, radius: number, top: boolean) {
  const widths = [...text].map(ch => g.measureText(ch).width + 4);
  const total = widths.reduce((a, b) => a + b, 0) / radius;
  let angle = top ? -Math.PI / 2 - total / 2 : Math.PI / 2 + total / 2;
  [...text].forEach((ch, i) => {
    const half = widths[i] / radius / 2;
    angle += top ? half : -half;
    g.save();
    g.translate(512 + Math.cos(angle) * radius, 512 + Math.sin(angle) * radius);
    g.rotate(angle + (top ? 1 : -1) * Math.PI / 2);
    g.fillText(ch, 0, 0);
    g.restore();
    angle += top ? half : -half;
  });
}

// Printed parts of a case. Your own art in public/discs/<name>.jpg replaces the drawn label.
async function artwork(disc: Disc) {
  const { image, background } = bouquets[disc.id];
  const [own, flower] = await Promise.all([picture(disc.cover ?? `/discs/${disc.id}.jpg`), picture(image), document.fonts.ready]);
  const [label, l] = sheet(1024, 1024);
  if (own) l.drawImage(own, 0, 0, 1024, 1024);
  else {
    l.fillStyle = background; l.fillRect(0, 0, 1024, 1024);
    const glow = l.createRadialGradient(512, 460, 60, 512, 512, 520);
    glow.addColorStop(0, "rgba(255,255,255,.32)"); glow.addColorStop(1, "rgba(255,255,255,0)");
    l.fillStyle = glow; l.fillRect(0, 0, 1024, 1024);
    if (flower) {
      const h = 800, w = h * flower.width / flower.height;
      l.drawImage(flower, 512 - w / 2, 125, w, h);
    }
  }
  if (!own || !disc.plainCover) {
    // Title and date are lettered on top, so your own art needs no text.
    l.fillStyle = own || disc.id === "rose" ? "#fff6f3" : "#241b22";
    if (own) { l.shadowColor = "rgba(0,0,0,.75)"; l.shadowBlur = 14; }
    l.textAlign = "center"; l.textBaseline = "middle";
    l.font = 'italic 600 58px "Playfair Display", serif'; arcText(l, disc.title, 448, true);
    l.font = "600 24px system-ui, sans-serif"; arcText(l, "FOR SALMA  ·  01.01.2027  ·  SIDE A", 456, false);
  }
  const [spine, s] = sheet(128, 1024);
  s.fillStyle = "#101012"; s.fillRect(0, 0, 128, 1024);
  s.translate(64, 512); s.rotate(Math.PI / 2); s.fillStyle = "#f1ede6"; s.textBaseline = "middle";
  s.font = "800 54px system-ui, sans-serif"; s.fillText("SALMA", -470, 0);
  s.fillStyle = "#6f6b73"; s.font = "300 60px system-ui, sans-serif"; s.fillText("|", 150, -4);
  s.fillStyle = "#cfc9d0"; s.textAlign = "right"; s.font = "500 48px system-ui, sans-serif"; s.fillText(disc.title, 470, 0);
  const [back, b] = sheet(1024, 900);
  if (own && disc.plainCover) {
    b.fillStyle = "#101010"; b.fillRect(0, 0, 1024, 900);
    b.drawImage(own, 62, 0, 900, 900);
  } else {
    b.fillStyle = background; b.fillRect(0, 0, 1024, 900);
    b.fillStyle = disc.id === "rose" ? "#fff6f3" : "#241b22"; b.textAlign = "center";
    b.font = '600 100px "Playfair Display", serif'; b.fillText(disc.title, 512, 370);
    b.font = '40px "Playfair Display", serif'; b.fillText(disc.note, 512, 470);
    b.font = "600 26px system-ui, sans-serif"; b.fillText("FOR SALMA  ·  01.01.2027", 512, 760);
  }
  return { label, spine, back };
}

// Small fixed per-slot scatter so the fan looks hand-stacked, not machine-perfect.
const jitter = (s: number, k: number) => { const v = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };

// Convex screen-space outline of the projected case, including its side walls.
function hull(points: number[][]) {
  const sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (list: number[][]) => {
    const out: number[][] = [];
    for (const p of list) { while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p); }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.slice().reverse())];
}

export function createDiscScene(canvas: HTMLCanvasElement, list: Disc[]) {
  const gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  let disposed = false;
  const vaos: WebGLVertexArrayObject[] = [], buffers: WebGLBuffer[] = [], ownedTextures: WebGLTexture[] = [];
  const build = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    return p;
  };
  const program = build(VERTEX, FRAGMENT), dofProgram = build(DOF_VERTEX, DOF_FRAGMENT);
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uModel = at("model"), uViewProj = at("viewProj"), uEye = at("eye"), uMode = at("mode"), uAlpha = at("alpha"), uCoc = at("uCoc");
  gl.useProgram(dofProgram);
  const uScene = gl.getUniformLocation(dofProgram, "scene"), uCocTex = gl.getUniformLocation(dofProgram, "cocTex");
  const uPx = gl.getUniformLocation(dofProgram, "px"), uMaxR = gl.getUniformLocation(dofProgram, "maxR"), uTime = gl.getUniformLocation(dofProgram, "time");
  gl.uniform1i(uScene, 0); gl.uniform1i(uCocTex, 1);
  gl.useProgram(program);

  // Offscreen buffer: the scene's colour on one attachment, its blur amount on another.
  const blankVao = gl.createVertexArray()!; vaos.push(blankVao);
  const fbo = gl.createFramebuffer()!;
  const sceneTex = gl.createTexture()!, cocTex = gl.createTexture()!, depthBuf = gl.createRenderbuffer()!;
  ownedTextures.push(sceneTex, cocTex);
  let fboW = 0, fboH = 0, dofReady = false;
  const sizeFbo = (w: number, h: number) => {
    if (w === fboW && h === fboH) return;
    fboW = w; fboH = h;
    for (const [texture, format] of [[sceneTex, gl.RGBA8], [cocTex, gl.RGBA8]] as const) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuf);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, cocTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuf);
    dofReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const mesh = (data: number[]) => {
    const vao = gl.createVertexArray()!, buffer = gl.createBuffer()!; vaos.push(vao); buffers.push(buffer);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [[3, 0], [3, 12], [2, 24], [2, 32]].forEach(([size, offset], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset); });
    return { vao, count: data.length / 10 };
  };
  const face = (x: number, y: number, z: number, w: number, h: number, back = false) => {
    const out: number[] = [];
    if (back) quad(out, [x + w, y, z], [-w, 0, 0], [0, h, 0]); else quad(out, [x, y, z], [w, 0, 0], [0, h, 0]);
    return out;
  };
  const x0 = -W / 2, x1 = W / 2, y0 = -H / 2, y1 = H / 2, z0 = -D / 2, z1 = D / 2;
  // Tray: back plate, three walls, hinge strip, corner finger rings.
  const tray = mesh([
    ...box(x0, y0, z0, x1, y1, z0 + .012), ...box(HINGE, y1 - .022, z0, x1, y1, z0 + .06), ...box(HINGE, y0, z0, x1, y0 + .022, z0 + .06),
    ...box(x1 - .022, y0 + .022, z0, x1, y1 - .022, z0 + .06), ...box(x0, y0, z0, HINGE, y1, z0 + .05),
    ...[-1, 1].flatMap(sx => [-1, 1].flatMap(sy => ring(.075, .095, z0 + .016).map((v, i) => i % 10 === 0 ? v + CD_X + sx * .52 : i % 10 === 1 ? v + sy * .47 : v))),
  ]);
  const ridges: number[] = [];
  for (let y = y0 + .05; y < y1 - .05; y += .034) ridges.push(...box(x0 + .02, y, z0 + .05, HINGE - .02, y + .012, z0 + .058));
  const hinge = mesh(ridges);
  // Lid: front pane, its walls and the four tabs that hold a booklet.
  const lid = mesh([
    ...box(HINGE, y0, z1 - .012, x1, y1, z1), ...box(HINGE, y1 - .02, .012, x1, y1, z1 - .012), ...box(HINGE, y0, .012, x1, y0 + .02, z1 - .012),
    ...box(x1 - .02, y0 + .02, .012, x1, y1 - .02, z1 - .012),
    ...[-.3, .14].flatMap(x => [y0 + .025, y1 - .07].flatMap(y => box(x, y, z1 - .035, x + .17, y + .045, z1 - .012))),
  ]);
  const cdFront = mesh(ring(.075, CD_R, 0)), cdBack = mesh(ring(.075, CD_R, -.012, true)), hub = mesh(ring(0, .11, .004));
  const spineFront = mesh(face(x0 + .012, y0 + .02, z0 + .064, .106, H - .04));
  const spineSide = mesh((() => { const out: number[] = []; quad(out, [x0 - .001, y0 + .02, z0 + .006], [0, 0, .04], [0, H - .04, 0]); return out; })());
  const inlay = mesh(face(x0 + .02, y0 + .02, z0 - .001, W - .04, H - .04, true));

  const blank = (rgb: number[]) => {
    const texture = gl.createTexture()!; ownedTextures.push(texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...rgb, 255]));
    return texture;
  };
  const textures = list.map(() => ({ label: blank([60, 60, 66]), spine: blank([230, 226, 220]), back: blank([60, 60, 66]) }));
  list.forEach((disc, i) => artwork(disc).then(art => {
    if (disposed) return;
    for (const key of ["label", "spine", "back"] as const) {
      gl.bindTexture(gl.TEXTURE_2D, textures[i][key]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art[key]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }));

  let target: DiscState = { position: 0, held: false, turn: { x: 0, y: 0 }, open: false, playing: false, shelf: 0 };
  const pointer = { x: 0, y: 0, inside: false };
  let hoverSlot: number | null = null;
  const hoverAmounts = new Map<number, number>();
  const now = { position: NaN, held: 0, x: 0, y: 0, open: 0, spin: 0, speed: 0, hx: 0, hy: 0, shelf: 0 };
  let hits: { slot: number; depth: number; points: number[][] }[] = [];
  let frame = 0, last = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function draw(time: number) {
    if (disposed) return;
    frame = requestAnimationFrame(draw);
    const dt = Math.min(.05, (time - last) / 1000 || .016); last = time;
    const ease = still ? 1 : 1 - Math.exp(-dt * 7);
    if (Number.isNaN(now.position)) now.position = target.position;
    now.position += (target.position - now.position) * ease;
    now.held += (Number(target.held) - now.held) * ease;
    now.x += (target.turn.x - now.x) * ease; now.y += (target.turn.y - now.y) * ease;
    now.open += (Number(target.open) - now.open) * ease * .7;
    now.speed += ((target.playing && !still ? 7 : 0) - now.speed) * ease * .4;
    now.spin -= now.speed * dt;
    now.hx += (pointer.x - now.hx) * ease * .6; now.hy += (pointer.y - now.hy) * ease * .6;
    now.shelf += (target.shelf - now.shelf) * ease;

    const ratio = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!w || !h) return;
    const aspect = w / h, tan = Math.tan(Math.PI / 12);
    // Keep the focused case large, while fitting it on narrow screens.
    // Pull back when the lid opens so both halves remain in frame. 
    const tall = Math.max(1.98 + now.open * .48, (1.78 + now.open * 1.55) / aspect), far = tall / 2 / tan;
    const projection = new Float32Array([1 / tan / aspect, 0, 0, 0, 0, 1 / tan, 0, 0, 0, 0, -1.02, -1, 0, 0, -.202, 0]);
    const viewProj = mul(projection, move(0, 0, -far));
    sizeFbo(w, h);
    const useDof = dofReady;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, useDof ? fbo : null);
    if (useDof) gl!.drawBuffers([gl!.COLOR_ATTACHMENT0, gl!.COLOR_ATTACHMENT1]);
    gl!.useProgram(program);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.viewport(0, 0, w, h);
    gl!.clearColor(0, 0, 0, 0); gl!.depthMask(true); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniformMatrix4fv(uViewProj, false, viewProj); gl!.uniform3f(uEye, 0, 0, far);
    gl!.enable(gl!.DEPTH_TEST); gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

    const cases = [];
    hits = [];
    const sh = now.shelf;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const first = Math.round(now.position) - 8;
    for (let slot = first; slot <= first + 16; slot++) {
      const o = slot - now.position, near = Math.max(0, 1 - Math.abs(o));
      const up = near * near * (3 - 2 * near), held = now.held * up;
      const alpha = 1 - now.held * (1 - up);
      if (alpha < .01) continue;
      const mix = (a: number, b: number) => a + (b - a) * held;
      const oldHover = hoverAmounts.get(slot) ?? 0;
      const hover = lerp(oldHover, hoverSlot === slot && !target.held ? 1 : 0, ease);
      hoverAmounts.set(slot, hover);
      // A broad, face-on case at the focus, with the remaining cases packed spine-out.
      // The extra space opens smoothly as a case reaches the focus.
      const distance = Math.min(1, Math.abs(o));
      const spread = distance * distance * (3 - 2 * distance);
      const wx = o * .32 + Math.sign(o) * .72 * spread;
      const wy = jitter(slot, 2) * .018;
      const wz = -Math.abs(o) * .035 + up * .18 + hover * .045;
      // Orient each spine to its own camera ray to avoid exposing a row of full covers.
      const edgeYaw = Math.PI / 2 + Math.atan2(-wx, far - wz);
      const frontYaw = Math.atan2(-wx, far - wz) + .04;
      const wry = lerp(edgeYaw - hover * .36, frontYaw, up);
      const wrx = .015 + jitter(slot, 3) * .012;
      const wrz = jitter(slot, 5) * .014;
      // The final shelf view packs all spines at an even interval.
      const x = lerp(wx, o * .34, sh), y = lerp(wy, 0, sh), z = lerp(wz, -Math.abs(o) * .045 + hover * .045, sh);
      const shelfYaw = Math.PI / 2 + Math.atan2(-o * .34, far + Math.abs(o) * .045);
      const ry = lerp(wry, shelfYaw - hover * .36, sh);
      const model = chain(
        move(mix(x, now.open * .5 * up), mix(y, 0), mix(z, .25)),
        turnOn(0, mix(wrx, -now.x * Math.PI / 180)),
        turnOn(1, mix(ry, now.y * Math.PI / 180)),
        turnOn(2, mix(wrz, 0)),
      );
      const index = ((slot % list.length) + list.length) % list.length;
      // Far cases stay visible (just dimmer and softer), rather than sinking into black.
      const dim = 1 - Math.min(1, Math.max(0, (Math.abs(o) - 2) / 7)) * .32;
      const coc = Math.min(.32, Math.max(0, (Math.abs(o) - 1.5) / 9)) * (1 - now.held) * (1 - sh);
      cases.push({ slot, model, alpha: alpha * dim, index, open: now.open * up, spin: up * now.spin, depth: model[14], coc });
      const clip = mul(viewProj, model);
      // Include the case thickness in the projected hit area, especially for narrow spines.
      const corners = [z0, z1].flatMap(pz => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) => {
        const cw = clip[3] * px + clip[7] * py + clip[11] * pz + clip[15];
        return [(clip[0] * px + clip[4] * py + clip[8] * pz + clip[12]) / cw, (clip[1] * px + clip[5] * py + clip[9] * pz + clip[13]) / cw];
      }));
      const points = hull(corners);
      if (alpha > .5) hits.push({ slot, depth: model[14], points });
    }
    const part = (shape: { vao: WebGLVertexArrayObject; count: number }, model: M, mode: number, alpha: number, texture?: WebGLTexture) => {
      gl!.bindVertexArray(shape.vao);
      if (texture) gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.uniformMatrix4fv(uModel, false, model); gl!.uniform1i(uMode, mode); gl!.uniform1f(uAlpha, alpha);
      gl!.drawArrays(gl!.TRIANGLES, 0, shape.count);
    };
    cases.sort((a, b) => a.depth - b.depth);
    // Far to near. Each case: the opaque black tray and the disc in it (depth-written),
    // then the clear lid over the front (no depth write), like a real jewel case.
    for (const item of cases) {
      const { model, alpha, index } = item, art = textures[index];
      const disc = chain(model, move(CD_X, 0, -.012 + item.open * .09), turnOn(2, item.spin));
      gl!.uniform1f(uCoc, item.coc);
      gl!.depthMask(true);
      part(inlay, model, 2, alpha, art.back);
      part(tray, model, 5, alpha);
      part(hinge, model, 5, alpha);
      part(spineFront, model, 2, alpha, art.spine);
      part(spineSide, model, 2, alpha, art.spine);
      part(cdBack, disc, 3, alpha);
      part(cdFront, disc, 1, alpha, art.label);
      part(hub, chain(model, move(CD_X, 0, -.012)), 4, alpha);
      gl!.depthMask(false);
      part(lid, chain(model, move(HINGE, 0, .02), turnOn(1, -item.open * 2.45), move(-HINGE, 0, -.02)), 0, alpha);
    }

    if (useDof) {
      // Resolve the offscreen scene into the canvas, blurring each pixel by its focus amount.
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      gl!.viewport(0, 0, w, h);
      gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.disable(gl!.DEPTH_TEST); gl!.disable(gl!.BLEND);
      gl!.useProgram(dofProgram);
      gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, sceneTex);
      gl!.activeTexture(gl!.TEXTURE1); gl!.bindTexture(gl!.TEXTURE_2D, cocTex);
      gl!.uniform2f(uPx, 1 / w, 1 / h); gl!.uniform1f(uMaxR, 11 * ratio); gl!.uniform1f(uTime, time * .001);
      gl!.bindVertexArray(blankVao); gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      gl!.enable(gl!.DEPTH_TEST); gl!.enable(gl!.BLEND);
    }
  }

  const watcher = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!disposed && entry.isIntersecting) { last = 0; frame = requestAnimationFrame(draw); }
  });
  watcher.observe(canvas);

  function pickNdc(x: number, y: number) {
    const inside = hits.filter(({ points }) => {
      const sides = points.map((a, i) => { const b = points[(i + 1) % points.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); });
      return sides.every(s => s >= -1e-6) || sides.every(s => s <= 1e-6);
    });
    return inside.sort((a, b) => b.depth - a.depth)[0]?.slot ?? null;
  }
  return {
    set(next: DiscState) { target = next; },
    hover(x: number, y: number) { pointer.x = x; pointer.y = y; pointer.inside = true; hoverSlot = pickNdc(x, y); },
    clearHover() { pointer.inside = false; hoverSlot = null; },
    pick(clientX: number, clientY: number) {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      return pickNdc((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2);
    },
    destroy() {
      disposed = true; cancelAnimationFrame(frame); watcher.disconnect();
      vaos.forEach(vao => gl.deleteVertexArray(vao));
      buffers.forEach(buffer => gl.deleteBuffer(buffer));
      ownedTextures.forEach(texture => gl.deleteTexture(texture));
      gl.deleteFramebuffer(fbo); gl.deleteRenderbuffer(depthBuf);
      gl.deleteProgram(program); gl.deleteProgram(dofProgram);
    },
  };
}
