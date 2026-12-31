// Turns a flat cut-out picture into a rounded relief mesh and lets it turn in WebGL.
const VERTEX = `attribute vec2 uv; attribute float depth; uniform float yaw, pitch; varying vec2 v; varying float light;
void main(){
  vec3 p = vec3((uv.x - .5) * 2., (.5 - uv.y) * 2., depth * .62 - .25);
  float cy = cos(yaw), sy = sin(yaw), cx = cos(pitch), sx = sin(pitch);
  p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x);
  p = vec3(p.x, cx * p.y - sx * p.z, cx * p.z + sx * p.y);
  float w = 1. - p.z * .16;
  v = uv; light = .9 + depth * .14;
  gl_Position = vec4(p.x, p.y, -p.z * .5 * w, w);
}`;
const FRAGMENT = `precision mediump float; uniform sampler2D map; varying vec2 v; varying float light;
void main(){ vec4 c = texture2D(map, v); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * light, 1.); }`;

// Depth comes from the silhouette (rounder towards the middle) plus a little from brightness.
function depthMap(image: HTMLImageElement, cols: number, rows: number) {
  const canvas = document.createElement("canvas");
  canvas.width = cols; canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, cols, rows);
  const pixels = context.getImageData(0, 0, cols, rows).data;
  const solid = Float32Array.from({ length: cols * rows }, (_, i) => pixels[i * 4 + 3] > 128 ? 1 : 0);
  function blur(source: Float32Array, radius: number) {
    let current = source;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const next = new Float32Array(cols * rows);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const i = Math.min(cols - 1, Math.max(0, x + k * dx)), j = Math.min(rows - 1, Math.max(0, y + k * dy));
          sum += current[j * cols + i];
        }
        next[y * cols + x] = sum / (radius * 2 + 1);
      }
      current = next;
    }
    return current;
  }
  const body = blur(blur(solid, 14), 8);
  const detail = blur(Float32Array.from(solid, (s, i) => s * (pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2]) / 765), 1);
  return Float32Array.from(body, (b, i) => Math.sqrt(b) * .85 + detail[i] * .15);
}

export function createRelief(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const cols = 161, rows = 201;
  const depth = depthMap(image, cols, rows);
  const points = new Float32Array(cols * rows * 3);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    points.set([x / (cols - 1), y / (rows - 1), depth[i]], i * 3);
  }
  const triangles = new Uint16Array((cols - 1) * (rows - 1) * 6);
  for (let y = 0, n = 0; y < rows - 1; y++) for (let x = 0; x < cols - 1; x++, n += 6) {
    const a = y * cols + x;
    triangles.set([a, a + 1, a + cols, a + 1, a + cols + 1, a + cols], n);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
  const uv = gl.getAttribLocation(program, "uv"), z = gl.getAttribLocation(program, "depth");
  gl.enableVertexAttribArray(uv); gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 12, 0);
  gl.enableVertexAttribArray(z); gl.vertexAttribPointer(z, 1, gl.FLOAT, false, 12, 8);
  // Flip-free upload: row 0 of the picture is v = 0.
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.enable(gl.DEPTH_TEST);
  const yawAt = gl.getUniformLocation(program, "yaw"), pitchAt = gl.getUniformLocation(program, "pitch");

  return (yaw: number, pitch: number, width: number, height: number) => {
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(yawAt, yaw); gl.uniform1f(pitchAt, pitch);
    gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
  };
}
