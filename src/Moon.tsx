import { useEffect, useRef } from "react";

// The second screen's moon (the same grey rock texture on a lit sphere), drawn on its own small canvas.
const SIZE = 420, W = 512, H = 256;
const COLOURS = [[74, 74, 78], [157, 157, 161], [214, 214, 216]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const ease = (t: number) => t * t * (3 - 2 * t), u = ease(x - X), v = ease(y - Y), w = ease(z - Z);
  const side = (k: number) => mix(mix(hash(X, Y, k), hash(X + 1, Y, k), u), mix(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
  return mix(side(Z), side(Z + 1), w);
}

// Noise is read on the sphere itself, so the map has no seam and no pinched poles.
function surface() {
  const map = new Uint8ClampedArray(W * H * 3);
  for (let j = 0; j < H; j++) {
    const lat = (j / H - .5) * Math.PI, ring = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < W; i++) {
      const lon = i / W * Math.PI * 2, x = Math.cos(lon) * ring * 6 + 21, z = Math.sin(lon) * ring * 6, up = y * 6;
      const n = noise(x, up, z) * .5 + noise(x * 2, up * 2, z * 2) * .26 + noise(x * 4, up * 4, z * 4) * .15 + noise(x * 8, up * 8, z * 8) * .09;
      const t = Math.min(.999, Math.max(0, (n - .5) * 1.9 + .5)) * 2, step = t | 0;
      for (let c = 0; c < 3; c++) map[(j * W + i) * 3 + c] = mix(COLOURS[step][c], COLOURS[step + 1][c], t - step);
    }
  }
  return map;
}

export function Moon() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!, g = el.getContext("2d")!;
    const map = surface(), image = g.createImageData(SIZE, SIZE);
    // For each pixel of the ball: where it falls on the map and how much sun reaches it.
    const sun = [.54, .12, .83];                          // a waxing moon, about nine tenths lit
    const spots: { at: number; lon: number; row: number; light: number }[] = [];
    for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) {
      const x = (px + .5) / SIZE * 2 - 1, y = 1 - (py + .5) / SIZE * 2, r = Math.hypot(x, y);
      if (r > 1) continue;
      const z = Math.sqrt(1 - r * r), facing = Math.max(0, x * sun[0] + y * sun[1] + z * sun[2]);
      const at = (py * SIZE + px) * 4;
      image.data[at + 3] = Math.min(1, (1 - r) * SIZE / 2) * 255;   // smooth edge
      spots.push({ at, lon: Math.atan2(x, z) / (Math.PI * 2), row: Math.min(H - 1, Math.floor((Math.asin(-y) / Math.PI + .5) * H)) * W, light: Math.pow(.07 + facing * 1.12, 1 / 2.2) });
    }

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, turn = 0, last = 0, held: number | null = null;
    function draw(time = 0) {
      if (held === null && !still && last) turn += Math.min(.05, (time - last) / 1000) / 40;
      last = time;
      for (const spot of spots) {
        const from = (spot.row + (Math.floor((((spot.lon + turn) % 1) + 1) % 1 * W))) * 3;
        image.data[spot.at] = map[from] * spot.light;
        image.data[spot.at + 1] = map[from + 1] * spot.light;
        image.data[spot.at + 2] = map[from + 2] * spot.light;
      }
      g.putImageData(image, 0, 0);
      if (!still) frame = requestAnimationFrame(draw);
    }

    // Drag sideways to spin it.
    const down = (event: PointerEvent) => { held = event.clientX; el.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => { if (held === null) return; turn -= (event.clientX - held) / el.clientWidth / 2; held = event.clientX; if (still) draw(); };
    const up = () => { held = null; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);

    draw();
    cancelAnimationFrame(frame);
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame); last = 0;
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(draw);
    });
    watcher.observe(el);
    return () => {
      watcher.disconnect(); cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
    };
  }, []);

  return <canvas ref={canvas} className="story-moon" width={SIZE} height={SIZE} role="img" aria-label="A nearly full moon, slowly turning" />;
}
