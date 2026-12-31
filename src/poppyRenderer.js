import { getFloralPalette } from "./floralPalette.js";

// Floral drawing routines adapted from the supplied poppy-type.html.
// The intro controls the original letter, stem, leaf and poppy renderer.
export class PoppyRenderer {
  F = '"Playfair Display", Georgia, serif';
  props = { density: 1 };
  constructor(canvas, text, theme) {
    this.palette = getFloralPalette(theme);
    this.canvas = canvas;
    this.text = text;
    this.g = canvas.getContext('2d');
    this.cache = {};
    this.perch = [];
    this.fa = {};
    this.rand = this.rng(7);
    this.letters = [];
    this.offsets = new Map();
    // Build the (size-independent) flower geometry up front, at construction time,
    // so the one heavy pass happens on mount — never again on a scroll-time resize.
    this.buildLetters();
  }
  // The flower + vine geometry depends only on the text (it is drawn in normalised
  // units, scaled later by this.size), so it is built once and reused across resizes.
  // Rebuilding it on every resize was a ~2s main-thread stall, which fired again each
  // time a mobile browser's address bar changed the viewport height mid-scroll.
  buildLetters() {
    this.rand = this.rng(7);
    this.letters = [];
    let previous = null;
    for (const ch of this.text) {
      const same = previous && previous.ch !== ' ';
      const letter = {
        ch, id: this.letters.length + 1, els: [],
        ws: same ? previous.ws : Math.floor(this.rand() * 1e9),
        wi: same ? previous.wi + 1 : 0, prev: same ? previous : null
      };
      if (ch !== ' ') this.gen(letter);
      else if (previous && previous.ch !== ' ') this.genEnd(previous, 350);
      this.letters.push(letter);
      previous = letter;
    }
    if (previous && previous.ch !== ' ') this.genEnd(previous, 350);
  }
  resize(width, height, dpr) {
    this.W = width;
    this.H = height;
    this.dpr = Math.min(dpr || 1, 2);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.textGradient = this.g.createLinearGradient(width * .18, height * .12, width * .82, height * .88);
    this.palette.text.forEach((color, index, colors) => this.textGradient.addColorStop(index / (colors.length - 1), color));
    if (!this.letters || !this.letters.length) this.buildLetters();
    this.offsets.clear();
    const layout = this.layoutCore(this.letters, width, height, false);
    this.size = layout.S;
    for (const letter of this.letters) {
      letter.x = letter.tx;
      letter.y = letter.ty;
    }
  }
  draw(progress, elapsed, reduced) {
    if (!this.W || !this.size) return;
    const g = this.g, d = this.dpr, now = performance.now();
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = this.palette.background;
    g.fillRect(0, 0, this.W, this.H);
    const count = this.letters.length;
    const opening = Math.min(5, 1 + Math.floor(elapsed / 180));
    const typed = reduced ? count : Math.min(count, Math.max(1, Math.floor(opening + progress * 1.65 * (count - 5))));
    const clock = reduced ? 7000 : progress * (count * 85 + 3100) + Math.min(elapsed, 1600);
    const visible = this.letters.slice(0, typed);
    const bounds = new Map();
    for (const letter of visible) {
      const line = bounds.get(letter.line) || { left: Infinity, right: -Infinity };
      line.left = Math.min(line.left, letter.tx - letter.tw / 2);
      line.right = Math.max(line.right, letter.tx + letter.tw / 2);
      bounds.set(letter.line, line);
    }
    for (const [id, line] of bounds) {
      const target = this.W / 2 - (line.left + line.right) / 2;
      const previous = this.offsets.get(id) ?? target;
      this.offsets.set(id, reduced ? 0 : previous + (target - previous) * .22);
    }
    visible.forEach((letter, index) => {
      letter.x = letter.tx + (this.offsets.get(letter.line) || 0);
      letter.birth = now - Math.max(0, clock - index * 85);
      letter.tb = letter.birth;
    });
    const colors = {
      red: this.palette.primary[0].petal, blue: this.palette.stem, line: this.palette.primary[0].vein,
      text: this.textGradient || this.palette.text[0], vein: this.palette.background, core: this.palette.core
    };
    const backend = this.backend(g);
    this.render(backend, now, {
      letters: visible, S: this.size, C: colors, boil: !reduced,
      recoil: 20, speed: 1, wither: 260, face: false
    });
    this.visitor(backend, progress, now, reduced);
    if (!reduced && (Math.floor(now / 530) % 2 === 0 || progress > 0 && progress < .65)) {
      const last = visible[visible.length - 1];
      if (last && typed < count) {
        g.fillStyle = colors.text;
        g.fillRect(last.x + last.tw / 2 + this.size * .06, last.y - this.size * .74, Math.max(2, this.size * .025), this.size * .78);
      }
    }
  }
  visitorTarget(start, end) {
    let target = null;
    for (const letter of this.letters.slice(start, end)) {
      if (letter.ch === ' ' || letter.ch === '.') continue;
      for (const element of letter.els) {
        if (element.t !== 'rose' || (target && element.R <= target.radius)) continue;
        target = {
          x: letter.x + element.x * this.size,
          y: letter.y + element.y * this.size - element.R * this.size * .45,
          radius: element.R
        };
      }
    }
    return target;
  }
  visitor(B, progress, now, reduced) {
    if (!reduced && progress < .22) return;
    const first = this.visitorTarget(0, 5);
    const second = this.visitorTarget(Math.max(0, this.letters.length - 8), this.letters.length) || first;
    if (!first || !second) return;
    const size = Math.min(36, Math.max(16, this.size * .24));
    const origin = { x: first.x < this.W / 2 ? -size * 3 : this.W + size * 3, y: first.y - this.H * .13 };
    const flight = (a, b, u, lift) => {
      const t = Math.max(0, Math.min(1, u));
      const ease = t * t * (3 - 2 * t);
      return {
        x: a.x + (b.x - a.x) * ease,
        y: a.y + (b.y - a.y) * ease - Math.sin(t * Math.PI) * lift
      };
    };
    let point = second, flying = false, angle = 0;
    if (!reduced && progress < .48) {
      point = flight(origin, first, (progress - .22) / .26, this.H * .10);
      flying = true;
      angle = first.x > origin.x ? .28 : -.28;
    } else if (!reduced && progress < .62) {
      point = first;
    } else if (!reduced && progress < .86) {
      point = flight(first, second, (progress - .62) / .24, this.H * .13);
      flying = true;
      angle = second.x > first.x ? .28 : -.28;
    }
    const wings = reduced ? .65 : flying
      ? .15 + .85 * Math.abs(Math.cos(now / 1000 * 8))
      : .48 + .16 * Math.sin(now / 1000 * 2);
    this.butterfly(B, point.x, point.y, size, angle, wings, {
      text: this.palette.secondary[0].vein, red: this.palette.primary[0].petal,
      blue: this.palette.stem, vein: this.palette.core
    });
  }
  // Butterfly shape adapted from the Visitor preset in the supplied HTML.
  butterfly(B, x, y, s, ang, o, C) {
    const ca = Math.cos(ang), sa = Math.sin(ang), T = (px, py) => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
    const W = (cx, cy, rx, ry, a, side) => (k, n) => {
      const th = k / n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), r = 1 + .08 * Math.sin(th * 3);
      const lx = Math.cos(th) * rx * r, ly = Math.sin(th) * ry * r;
      return T(side * (cx + lx * c - ly * sn) * (.12 + .88 * o), cy + lx * sn + ly * c);
    };
    const lw = Math.max(.7, s * .035);
    for (const sd of [-1, 1]) {
      const lo = W(.46, .28, .36, .3, .5, sd), hi = W(.55, -.32, .55, .36, -.55, sd);
      const ring = f => Array.from({ length: 22 }, (_, k) => f(k, 22));
      B.fill(ring(lo), C.text);
      B.fill(ring(hi), C.text);
      if (o > .3) {
        B.fill(ring(W(.92, -.5, .15, .12, -.55, sd)), C.red);
        const vx = (.12 + .88 * o) * sd;
        B.stroke([T(.04 * sd, -.1), T(vx * .5, -.3), T(vx * .9, -.5)], C.vein, lw);
        B.stroke([T(.04 * sd, 0), T(vx * .45, .2), T(vx * .7, .36)], C.vein, lw);
      }
    }
    const body = Array.from({ length: 18 }, (_, k) => {
      const th = k / 18 * Math.PI * 2;
      return T(Math.cos(th) * .07, Math.sin(th) * .46);
    });
    B.fill(body, C.blue);
    const al = Math.max(.8, s * .045);
    B.stroke([T(0, -.42), T(-.14, -.72), T(-.24, -.86)], C.blue, al);
    B.stroke([T(0, -.42), T(.14, -.72), T(.24, -.86)], C.blue, al);
  }
  // ---------- math ----------
  h(n) { const x = Math.sin(n) * 43758.5453; return x - Math.floor(x); }
  spr(t, k = 7, w = 16) { if (t <= 0) return 0; return 1 - Math.exp(-t * k) * Math.cos(t * w); }
  eo(t) { if (t <= 0) return 0; if (t >= 1) return 1; return 1 - Math.pow(1 - t, 3); }
  rng(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  bez(a, b, c, d, n) {
    const P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u*u*u*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t*t*t*d[0], u*u*u*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t*t*t*d[1]]); }
    return P;
  }
  at(P, u) { const n = P.length; const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1)))); return [P[i], Math.atan2(P[i+1][1] - P[i-1][1], P[i+1][0] - P[i-1][0])]; }
  jit(id, f, amp) { if (!amp) return [0, 0, 0]; return [(this.h(id*1.37 + f*7.13)*2 - 1)*amp, (this.h(id*2.71 + f*3.11)*2 - 1)*amp, (this.h(id*5.3 + f*1.7)*2 - 1)*0.035]; }
  path(c, p, closed) {
    const n = p.length; if (n < 2) return;
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (closed) {
      const s = m(p[n-1], p[0]); c.moveTo(s[0], s[1]);
      for (let i = 0; i < n; i++) { const q = m(p[i], p[(i+1) % n]); c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]); }
      c.closePath();
    } else {
      c.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < n - 1; i++) { const q = m(p[i], p[i+1]); c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]); }
      c.lineTo(p[n-1][0], p[n-1][1]);
    }
  }
  backend(g) {
    return {
      fill: (p, col) => { g.beginPath(); this.path(g, p, true); g.fillStyle = col; g.fill(); },
      stroke: (p, col, w) => { g.beginPath(); this.path(g, p, false); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
      rect: (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); },
      text: (ch, x, y, S, col) => { g.font = `600 ${S}px ${this.F}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(ch, x, y); }
    };
  }
  vine(base, dir, len, amp, waves, ph, bend, n) {
    n = n || 40; const P = [[base[0], base[1]]], step = len / n; let x = base[0], y = base[1];
    for (let i = 1; i <= n; i++) { const u = i / n, a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3); x += Math.cos(a) * step; y += Math.sin(a) * step; P.push([x, y]); }
    return P;
  }
  curl(P, sign, rad) {
    const n = P.length, e = P[n - 1], a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
    const c = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
    const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
    for (let i = 1; i <= 14; i++) { const u = i / 14, t = a0 + sign * u * Math.PI * 1.6, rr = rad * (1 - 0.5 * u); P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]); }
    return P;
  }
  weave(r, startLayer) {
    const cuts = []; const nc = 1 + Math.floor(r() * 3);
    for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7);
    cuts.sort((a, b) => a - b);
    const segs = []; let u0 = 0, layer = startLayer;
    for (const c of cuts) {
      if (c <= u0) continue;
      segs.push({ u0, u1: c, layer });
      if (r() < 0.3) { const g = 0.02 + r() * 0.03; u0 = Math.min(0.98, c + g); } else u0 = c;
      layer = 1 - layer;
    }
    segs.push({ u0, u1: 1, layer });
    return segs;
  }
  layerAt(segs, u) { for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer; return segs[segs.length - 1].layer; }
  mw(ch) {
    if (this.cache[ch] != null) return this.cache[ch];
    this.g.font = `600 100px ${this.F}`;
    let w = this.g.measureText(ch).width / 100;
    if (ch === ' ') w *= 1.4;
    return (this.cache[ch] = w);
  }
  layoutCore(A, W, H, prevWrapped) {
    const maxW = W * (W < 600 ? 0.68 : 0.8), S0 = H * 0.28, LH = 2.1;
    const ws = A.map(l => this.mw(l.ch));
    const words = []; let cur = null;
    A.forEach((l, i) => {
      if (l.ch === ' ') { if (cur) { words.push(cur); cur = null; } words.push({ sp: true, idx: [i] }); }
      else { if (!cur) cur = { idx: [] }; cur.idx.push(i); }
    });
    if (cur) words.push(cur);
    const lineW = (li, S) => { let e = li.length; while (e > 0 && A[li[e-1]].ch === ' ') e--; let w = 0; for (let k = 0; k < e; k++) w += ws[li[k]]; return w * S; };
    const wrap = S => {
      const lines = [[]]; let lw = 0;
      for (const w of words) {
        const ww = w.idx.reduce((s, i) => s + ws[i], 0) * S;
        if (!w.sp && lw > 0 && lw + ww > maxW) { lines.push([]); lw = 0; }
        lines[lines.length - 1].push(...w.idx); lw += ww;
      }
      return lines;
    };
    let lines = [A.map((_, i) => i)];
    const unit = lineW(lines[0], 1);
    let S = unit > 0 ? Math.min(S0, maxW / unit) : S0;
    const multi = words.filter(w => !w.sp).length > 1;
    let wrapped = multi && (S < H * 0.1 || (prevWrapped && S < H * 0.14));
    if (wrapped) {
      let lo = H * 0.03, hi = H * 0.15;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2, ls = wrap(mid);
        const ok = ls.every(li => lineW(li, mid) <= maxW) && ls.length * LH * mid <= H * 0.82;
        if (ok) lo = mid; else hi = mid;
      }
      S = lo; lines = wrap(S);
      if (lines.length < 2) wrapped = false;
    }
    const n = lines.length, lh = LH * S;
    lines.forEach((li, k) => {
      let x = W / 2 - lineW(li, S) / 2;
      const y = H / 2 + (k - (n - 1) / 2) * lh + 0.33 * S;
      li.forEach(i => { const l = A[i], w = ws[i] * S; l.tx = x + w / 2; l.ty = y; l.tw = w; l.line = k; x += w; });
    });
    return { S, wrapped, n };
  }
  wordParams(ws) {
    const r = this.rng(ws * 7 + 13), dens = this.props.density;
    return { roseP: 0.24 + r() * 0.22, leafy: (0.6 + r() * 0.8) * dens, dens, lean: (r() - 0.5) * 0.6, big: 0.85 + r() * 0.45, curvy: 0.8 + r() * 0.6, bridgeP: Math.min(0.95, (0.45 + r() * 0.35) * dens), w: 0.5 };
  }
  grow(r, E, nid, p, o) {
    const tip = o.tip || (r() < p.roseP ? 'poppy' : r() < 0.45 ? 'pod' : r() < 0.6 ? 'leaf' : 'curl');
    let P = o.pts || this.vine(o.base, o.dir, o.len, (0.35 + r() * 0.45) * p.curvy, 1 + r() * 1.6, r() * 6.28, (r() - 0.5) * 1.2, 40);
    if (tip === 'curl') P = this.curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);
    const segs = this.weave(r, o.layer0 != null ? o.layer0 : (r() < 0.5 ? 0 : 1));
    const dur = Math.max(320, (o.len || 0.8) * 620);
    const thorns = []; const nt = Math.floor(r() * 2.5);
    for (let i = 0; i < nt; i++) thorns.push({ u: 0.15 + r() * 0.65, s: r() < 0.5 ? -1 : 1 });
    E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.82 : 1, thorns });
    const nl = Math.floor(r() * 2.8 * p.leafy);
    let sd = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < nl; i++) {
      const u = 0.25 + r() * 0.6, [q, a] = this.at(P, u); sd = -sd;
      E.push({ t: 'leaf', id: nid(), x: q[0], y: q[1], a: a + sd * (0.55 + r() * 0.5), L: (0.14 + r() * 0.2) * (o.depth ? 0.8 : 1), bend: (r() - 0.5) * 1.2, layer: this.layerAt(segs, u), d0: o.d0 + dur * u });
    }
    const [tp, ta] = this.at(P, 1), td = o.d0 + dur * 0.8, tl = this.layerAt(segs, 1);
    if (tip === 'poppy') {
      const R = (0.17 + r() * 0.16) * p.big * (o.depth ? 0.75 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.6 ? 1 : tl);
      E.push({ t: 'rose', id: nid(), x: tp[0], y: tp[1], R, rot: (r() - 0.5) * 1.0, ph1: r() * 6.28, ph2: r() * 6.28, layer, d0: td });
      if (r() < 0.1) { const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3; E.push({ t: 'rose', id: nid(), x: tp[0] + Math.cos(oo) * R * 1.4, y: tp[1] + Math.sin(oo) * R * 1.4, R: R * (0.6 + r() * 0.3), rot: (r() - 0.5) * 1.2, ph1: r() * 6.28, ph2: r() * 6.28, layer, d0: td + 120 }); }
    } else if (tip === 'pod') {
      E.push({ t: 'pod', id: nid(), x: tp[0], y: tp[1], a: ta, L: 0.11 + r() * 0.05, layer: tl, d0: td });
    } else if (tip === 'leaf') {
      E.push({ t: 'leaf', id: nid(), x: tp[0], y: tp[1], a: ta + (r() - 0.5) * 0.3, L: 0.16 + r() * 0.16, bend: (r() - 0.5), layer: tl, d0: td });
    }
    if (!o.depth && r() < 0.3) {
      const u = 0.35 + r() * 0.35, [q, a] = this.at(P, u);
      this.grow(r, E, nid, p, { base: q, dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4), len: (o.len || 0.8) * (0.35 + r() * 0.2), d0: o.d0 + dur * u, depth: 1, layer0: this.layerAt(segs, u) });
    }
    return P;
  }
  gen(l) {
    const r = this.rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + Math.floor(this.rand() * 1e6));
    const p = this.wordParams(l.ws), E = []; let k0 = 0; const nid = () => l.id * 100 + (k0++);
    const w = this.mw(l.ch), inX = () => (r() - 0.5) * w * 0.7; p.w = w;
    const nUp = 1 + (r() < 0.45 * p.dens ? 1 : 0);
    for (let i = 0; i < nUp; i++) this.grow(r, E, nid, p, { base: [inX(), -r() * 0.3], dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.7, len: 0.6 + r() * 0.5, d0: 40 + i * 130, tip: l.wi === 0 && i === 0 ? 'poppy' : null });
    if (r() < 0.4 * p.dens) this.grow(r, E, nid, p, { base: [inX(), -0.1 - r() * 0.35], dir: Math.PI / 2 + (r() - 0.5) * 0.8, len: 0.35 + r() * 0.35, d0: 160 });
    if (l.prev && r() < p.bridgeP) {
      const px = -(this.mw(l.prev.ch) + w) / 2;
      const a = [inX(), -0.05 - r() * 0.55], b = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
      const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4), dx = b[0] - a[0];
      let P = this.bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 40);
      if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)));
      this.grow(r, E, nid, p, { pts: P, len: Math.abs(dx) + Math.abs(bulge), d0: 90, tip: r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'poppy' });
    }
    if (l.wi === 0) this.grow(r, E, nid, p, { base: [-w * 0.3, -0.15 - r() * 0.4], dir: Math.PI + (r() - 0.5) * 1.2, len: 0.45 + r() * 0.3, d0: 120, tip: 'curl' });
    l.els = E;
    l.endEls = null;
    const T = [], tr = this.rng(l.id * 977 + Math.floor(this.rand() * 1e6));
    this.grow(tr, T, () => l.id * 100 + 90 + T.length, p, { base: [w * 0.25, -0.1 - tr() * 0.45], dir: (tr() - 0.5) * 1.4, len: 0.45 + tr() * 0.25, d0: 0, tip: 'curl', depth: 1 });
    l.tend = T.filter(e => e.t === 'stem').slice(0, 1);
  }
  genEnd(l, rel) {
    const r = this.rng(l.ws + l.wi * 31 + Math.floor(this.rand() * 1e6)), p = this.wordParams(l.ws), E = [];
    let k0 = 50; const nid = () => l.id * 100 + (k0++);
    const w = this.mw(l.ch), n = 1 + Math.floor(r() * 2.5); p.w = w;
    for (let i = 0; i < n; i++) {
      const dir = -Math.PI / 2 + 0.6 + (i - (n - 1) / 2) * 0.9 + (r() - 0.5) * 0.4;
      this.grow(r, E, nid, p, { base: [(r() - 0.2) * w * 0.6, -r() * 0.5], dir, len: 0.4 + r() * 0.45, d0: rel + 40 + i * 90, depth: 1, tip: i === 0 || r() < 0.5 ? 'poppy' : 'pod' });
    }
    l.endEls = E;
  }

  // ---------- drawing ----------
  strokeRange(B, P, a, b, col, w) {
    const n = P.length - 1, ia = a * n, ib = b * n;
    const lerp = t => { const i = Math.min(n - 1, Math.floor(t)), f = t - i; return [P[i][0] + (P[i+1][0] - P[i][0]) * f, P[i][1] + (P[i+1][1] - P[i][1]) * f]; };
    const pts = [lerp(ia)];
    for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
    pts.push(lerp(ib));
    if (pts.length >= 2) B.stroke(pts, col, w);
  }
  // fine hairs along the poppy stem
  thorn(B, P, u, s, S) {
    const [p, a] = this.at(P, u), d = a + s * 2.5, L = S * 0.035;
    B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], this.cc.blue, S * 0.012);
  }
  // feathery, deeply toothed poppy leaf with a thin vein
  leaf(B, bx, by, a, L, bend) {
    if (L < 0.5) return;
    const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
    const ax = u => { const b = Math.sin(Math.PI * u) * bend * 0.15 * L; return [bx + ca * u * L + px * b, by + sa * u * L + py * b]; };
    const tooth = u => { const f = (u * 5.5) % 1; return f < 0.7 ? f / 0.7 : (1 - f) / 0.3; };
    const hw = (u, ph) => L * 0.3 * Math.sin(Math.PI * Math.pow(u, 0.8)) * (0.28 + 0.72 * tooth(u + ph));
    const N = 44, s1 = [], s2 = [];
    for (let i = 0; i <= N; i++) { const u = i / N, c = ax(u), w1 = hw(u, 0), w2 = hw(u, 0.09); s1.push([c[0] + px * w1, c[1] + py * w1]); s2.push([c[0] - px * w2, c[1] - py * w2]); }
    const tip = ax(1), base = ax(0);
    B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], this.cc.blue);
    if (L > 6) { const v = []; for (let i = 0; i <= 8; i++) v.push(ax(0.05 + 0.8 * i / 8)); B.stroke(v, this.cc.vein, Math.max(0.7, L * 0.022)); }
  }
  // seed pod: a round capsule with a flat ribbed crown, hanging off the stem tip
  pod(B, bx, by, a, L) {
    if (L < 0.5) return;
    const ca = Math.cos(a), sa = Math.sin(a), T = (u, v) => [bx + ca * u * L - sa * v * L, by + sa * u * L + ca * v * L];
    const body = []; for (let k = 0; k < 24; k++) { const th = k / 24 * Math.PI * 2; body.push(T(0.55 + Math.cos(th) * 0.55, Math.sin(th) * 0.44)); }
    B.fill(body, this.cc.blue);
    const crown = []; for (let k = 0; k < 18; k++) { const th = k / 18 * Math.PI * 2; crown.push(T(1.12 + Math.cos(th) * 0.1, Math.sin(th) * 0.36)); }
    B.fill(crown, this.cc.blue);
    const lw = Math.max(0.7, L * 0.045);
    for (let k = -2; k <= 2; k++) B.stroke([T(1.06, k * 0.06), T(1.24, k * 0.16)], this.cc.blue, lw * 1.3);
    B.stroke([T(0.14, -0.2), T(0.55, -0.3), T(0.98, -0.18)], this.cc.vein, lw);
    B.stroke([T(0.14, 0.2), T(0.55, 0.3), T(0.98, 0.18)], this.cc.vein, lw);
    B.stroke([T(0.04, 0), T(0.55, 0.02), T(1.04, 0)], this.cc.vein, lw);
  }
  // poppy: four crinkled petals spring open one after another, then the dark core, stamens and petal lines
  rose(B, cx, cy, R, rot, e, a, tl) {
    const shades = e.ph1 < Math.PI * 0.72 ? this.palette.secondary : this.palette.primary;
    const shade = shades[Math.min(shades.length - 1, Math.floor(e.ph2 / (Math.PI * 2) * shades.length))];
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const tm = tl ? Math.hypot(tl[0], tl[1]) : 0, ux = tm ? tl[0] / tm : 0, uy = tm ? tl[1] / tm : 0, sq = -0.28 * tm;
    const T = (x, y, z = 0) => {
      let dx = x * cr - y * sr, dy = x * sr + y * cr;
      if (tm) { const k = (dx * ux + dy * uy) * sq; dx += k * ux + tl[0] * R * z; dy += k * uy + tl[1] * R * z; }
      return [cx + dx, cy + dy];
    };
    // [cx, cy, rx, ry, angle, depth]
    const P = [
      [-0.42, -0.24, 0.6, 0.56, -0.4, 0],
      [0.44, -0.22, 0.6, 0.56, 0.4, 0],
      [-0.38, 0.24, 0.6, 0.5, 0.3, 0.12],
      [0.4, 0.26, 0.6, 0.5, -0.3, 0.12]
    ];
    const ax0 = 0, ay0 = 0.45, lw = Math.max(0.7, R * 0.032), st = 85, C0 = [0, -0.02];
    const ss = [];
    P.forEach((q, i) => {
      const s = this.spr((a - i * st) / 1000, 8, 14); ss.push(s); if (s <= 0.001) return;
      const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5), ang = q[4] + open, ca = Math.cos(ang), sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 34; k++) {
        const th = k / 34 * Math.PI * 2, rr = 1 + 0.045 * Math.sin(5 * th + e.ph1 + i) + 0.03 * Math.sin(9 * th + e.ph2) + 0.012 * Math.sin(15 * th + i * 2);
        const lx = Math.cos(th) * q[2] * rr, ly = Math.sin(th) * q[3] * rr, px = q[0] + lx * ca - ly * sa, py = q[1] + lx * sa + ly * ca;
        pts.push(T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R, q[5]));
      }
      B.fill(pts, shade.petal);
    });
    if (R >= 10) {
      P.forEach((q, i) => {
        const s = ss[i]; if (s <= 0.4) return;
        const fr = Math.min(1, (s - 0.4) / 0.5), base = Math.atan2(q[1] - C0[1], q[0] - C0[0]), d = Math.hypot(q[0] - C0[0], q[1] - C0[1]);
        for (const off of [-0.32, 0.05, 0.36]) {
          const an = base + off, reach = d + q[2] * (0.55 + 0.1 * Math.sin(e.ph1 + i + off * 5)), pts = [];
          for (let k = 0; k <= 6; k++) { const u = 0.32 + 0.68 * k / 6, bend = Math.sin(u * Math.PI) * 0.06 * (off < 0 ? -1 : 1); pts.push(T((C0[0] + Math.cos(an + bend) * reach * u) * R, (C0[1] + Math.sin(an + bend) * reach * u) * R, q[5] * u)); }
          this.strokeRange(B, pts, 0, fr, shade.vein, lw * (off === 0.05 ? 0.9 : 0.75));
        }
      });
    }
    const fr = this.eo((a - P.length * st - 80) / 520);
    if (fr > 0 && R > 3) {
      const core = []; for (let k = 0; k < 20; k++) { const th = k / 20 * Math.PI * 2, rr = 0.24 * fr * (1 + 0.06 * Math.sin(4 * th + e.ph2)); core.push(T((C0[0] + Math.cos(th) * rr) * R, (C0[1] + Math.sin(th) * rr * 0.86) * R, 0.3)); }
      B.fill(core, this.cc.core);
      if (R >= 9) {
        const n = 11;
        for (let k = 0; k < n; k++) {
          const f2 = Math.min(1, Math.max(0, fr * 1.6 - k / n * 0.6)); if (f2 <= 0) continue;
          const th = k / n * Math.PI * 2 + e.ph1, rr = 0.33, dr = 0.045 * f2, dot = [];
          const ox = C0[0] + Math.cos(th) * rr, oy = C0[1] + Math.sin(th) * rr * 0.86;
          for (let j = 0; j < 8; j++) { const t2 = j / 8 * Math.PI * 2; dot.push(T((ox + Math.cos(t2) * dr) * R, (oy + Math.sin(t2) * dr) * R, 0.3)); }
          B.fill(dot, this.cc.core);
        }
      }
      const cap = []; for (let k = 0; k < 14; k++) { const th = k / 14 * Math.PI * 2; cap.push(T((C0[0] + Math.cos(th) * 0.085 * fr) * R, (C0[1] + Math.sin(th) * 0.075 * fr) * R, 0.36)); }
      B.fill(cap, this.cc.blue);
    }
  }
  render(B, now, st) {
    const S = st.S, L = st.letters, act = L.filter(l => !l.dead), sp = st.speed || 1;
    this.cc = st.C; this._now = now; if (st.face) this.perch = [];
    if (st.face) for (const l of L) {
      let tx = 0, ty = 0;
      const A = !l.dead && l.ch !== ' ' ? this.near(l.x, l.y - S * 0.6) : null;
      if (A) {
        const dx = A[0] - l.x, dy = A[1] - (l.y - S * 0.6), d = Math.hypot(dx, dy), reach = Math.max(260, S * 3.2);
        if (d < reach && d > 1) { const w = 1 - d / reach, s = w * w * (3 - 2 * w); tx = dx / d * s; ty = dy / d * s; }
      }
      const c = l.lean || (l.lean = [0, 0]);
      c[0] += (tx - c[0]) * 0.07; c[1] += (ty - c[1]) * 0.07;
    }
    const f = st.boil ? Math.floor(now / 120) : 0, amp = st.boil ? Math.max(0.8, S * 0.01) : 0;
    const kd = l => l.dead ? 1 - this.eo((now - l.dead) / st.wither) : 1;
    const draw = layer => {
      for (const l of L) {
        if (l.ch === ' ' || !l.els) continue;
        const age = (now - l.birth) * sp, kk = kd(l);
        const each = e => { if (e.t === 'stem') this.drawStem(B, e, l, age, kk, st, f, amp, layer); else if (e.layer === layer) this.drawEl(B, e, l, age, kk, st, f, amp); };
        l.els.forEach(each);
        if (l.endEls) l.endEls.forEach(each);
        const i = act.indexOf(l), nx = i >= 0 ? act[i + 1] : null;
        if (l.tend && (l.dead || !nx || nx.ch === ' ')) {
          let fr = this.eo(((now - l.tb) * sp - 150) / 450);
          if (l.cut != null) fr *= 1 - this.eo((now - l.cut) * sp / 150) * Math.min(0.85, st.recoil / (0.6 * S));
          for (const e of l.tend) this.drawStem(B, e, l, age, kk, st, f, amp, layer, fr * kk);
        }
      }
    };
    draw(0);
    for (const l of L) if (l.ch !== ' ' && (st.textAll || !l.dead)) B.text(l.ch, l.x, l.y, S, st.C.text);
    draw(1);
  }
  wpt(st, l, x, y) {
    if (l.birth != null && this._now != null) {
      const t = (this._now - l.birth) * (st.speed || 1) / 1000;
      if (t > 0 && t < 2.5) {
        const hh = Math.max(0, (l.y - y) / st.S), dmp = Math.exp(-t * 3.2), dir = (l.id % 2 ? 1 : -1);
        x += st.S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
        y += st.S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
      }
    }
    if (st.face && l.lean) {
      const hh = Math.min(2.5, Math.max(0, (l.y - y) / st.S)), f = hh * hh * 0.5 + hh * 0.5;
      x += l.lean[0] * st.S * 0.1 * f;
      y += l.lean[1] * st.S * 0.05 * f;
    }
    return st.warp ? st.warp(x, y, l) : [x, y];
  }
  drawStem(B, e, l, age, kk, st, f, amp, layer, frO) {
    const S = st.S, fr = frO != null ? frO : this.eo((age - e.d0) / e.dur) * kk; if (fr <= 0) return;
    const j = this.jit(e.id, f, amp);
    const P = e.pts.map(p => this.wpt(st, l, l.x + p[0] * S + j[0], l.y + p[1] * S + j[1]));
    for (const sg of e.segs) {
      if (sg.layer !== layer) continue;
      const b = Math.min(sg.u1, fr); if (b <= sg.u0) continue;
      this.strokeRange(B, P, sg.u0, b, st.C.blue, S * 0.017 * (e.w || 1));
    }
    for (const th of e.thorns) if (fr > th.u && this.layerAt(e.segs, th.u) === layer) this.thorn(B, P, th.u, th.s, S);
  }
  drawEl(B, e, l, age, kk, st, f, amp) {
    const S = st.S, j = this.jit(e.id, f, amp), wx = (x, y) => this.wpt(st, l, l.x + x * S + j[0], l.y + y * S + j[1]);
    const rw = st.rotw ? st.rotw(e) : 0;
    if (e.t === 'leaf') {
      const sc = this.spr((age - e.d0) / 1000, 7, 15) * kk; if (sc <= 0) return;
      const p = wx(e.x, e.y); this.leaf(B, p[0], p[1], e.a + j[2] + rw, e.L * S * sc, e.bend);
    } else if (e.t === 'pod') {
      const sc = this.spr((age - e.d0) / 1000, 7, 15) * kk; if (sc <= 0) return;
      const p = wx(e.x, e.y); this.pod(B, p[0], p[1], e.a + j[2] + rw, e.L * S * sc);
    } else if (e.t === 'rose') {
      const a = age - e.d0; if (a < 0) return;
      if (kk <= 0.001) return;
      const p = wx(e.x, e.y), tl = st.face ? this.faceTurn(e, p[0], p[1]) : null;
      if ((st.face || st.perchOn) && !l.dead && a > 700) this.perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
      this.rose(B, p[0], p[1], e.R * S * kk, e.rot + j[2] + rw + (tl ? tl[0] * 0.22 : 0), e, a, tl);
    }
  }
}
