import { useMemo, useState, useRef, useEffect, type CSSProperties } from "react";
import "./cake.css";

// Eleventh screen: the cake. Click it to blow out the candles and make a wish.
const CONFETTI_COLORS = ["#ff9ec2", "#c2456a", "#e3b23c", "#fff2d9", "#bfe3c0", "#8ab6ff"];
const BUNTING_COLORS = ["#ff9ec2", "#ffcf9e", "#bfe3c0", "#b9c7ff", "#ffe08a", "#f48bb0"];

// Balloons floating in the space around the cake.
const BALLOONS: Array<Record<string, string | number>> = [
  { left: "9%", top: "30%", "--bc": "#ffb3cd", "--s": "72px", "--dur": "7s", "--delay": "0s", "--sway": "10px" },
  { left: "90%", top: "25%", "--bc": "#f48bb0", "--s": "64px", "--dur": "8.4s", "--delay": "-1.2s", "--sway": "-12px" },
  { left: "20%", top: "46%", "--bc": "#ffcf9e", "--s": "54px", "--dur": "9s", "--delay": "-2.4s", "--sway": "8px" },
  { left: "83%", top: "48%", "--bc": "#bfe3c0", "--s": "58px", "--dur": "7.8s", "--delay": "-0.6s", "--sway": "-9px" },
  { left: "5%", top: "55%", "--bc": "#b9c7ff", "--s": "48px", "--dur": "9.6s", "--delay": "-3.1s", "--sway": "7px" },
  { left: "95%", top: "62%", "--bc": "#ffe08a", "--s": "50px", "--dur": "8.1s", "--delay": "-1.8s", "--sway": "-8px" },
];

type Piece = CSSProperties & Record<string, string | number>;

export function CakeScene() {
  const [blown, setBlown] = useState(false);

  // Measure the width so the garland's flags keep a fixed size and even spacing
  // at any screen width (instead of a fixed viewBox being stretched).
  const buntingRef = useRef<HTMLDivElement>(null);
  const [bw, setBw] = useState(1200);
  useEffect(() => {
    const el = buntingRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setBw(entries[0].contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 120;
  const topY = 10;
  const sag = Math.min(68, bw * 0.055);
  const count = Math.max(5, Math.round(bw / 62));
  const fw = 24;   // flag half-width
  const fh = 34;   // flag height
  const flags = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    const x = t * bw;
    const y = topY + 4 * sag * t * (1 - t); // sits exactly on the string's quadratic
    return { x, y, color: BUNTING_COLORS[i % BUNTING_COLORS.length] };
  });
  const stringPath = `M0 ${topY} Q ${bw / 2} ${topY + 2 * sag} ${bw} ${topY}`;

  // A gentle, always-falling drift of confetti.
  const drift = useMemo<Piece[]>(() =>
    Array.from({ length: 26 }, (_, i) => ({
      left: `${(i * 37 + 7) % 100}%`,
      background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      "--d": `${6 + (i % 5) * 1.6}s`,
      "--delay": `${-(i % 8) * 1.3}s`,
      "--x": `${((i * 53) % 60) - 30}px`,
      "--r": `${(i % 2 ? 1 : -1) * (180 + (i % 4) * 90)}deg`,
      width: i % 3 === 0 ? "7px" : "9px",
      height: i % 3 === 0 ? "12px" : "9px",
      borderRadius: i % 4 === 0 ? "50%" : "2px",
    } as Piece)), []);

  // A one-time burst from the candles when they're blown out.
  const burst = useMemo<Piece[]>(() =>
    Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2;
      const dist = 120 + (i % 5) * 34;
      return {
        background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        "--bx": `${Math.cos(angle) * dist}px`,
        "--by": `${Math.sin(angle) * dist - 40}px`,
        "--br": `${(i % 2 ? 1 : -1) * 320}deg`,
        "--bd": `${0.7 + (i % 4) * 0.12}s`,
        width: i % 3 === 0 ? "7px" : "10px",
        height: i % 3 === 0 ? "12px" : "10px",
        borderRadius: i % 4 === 0 ? "50%" : "2px",
      } as Piece;
    }), []);

  return (
    <section className="cake-scene" data-blown={blown} aria-labelledby="cake-title">
      <div className="cake-confetti" aria-hidden="true">
        {drift.map((s, i) => <span key={i} className="confetti" style={s} />)}
      </div>

      {/* garland of flags strung across the top (sized to the real width) */}
      <div className="cake-bunting" ref={buntingRef} aria-hidden="true">
        <svg width="100%" height={H} viewBox={`0 0 ${bw} ${H}`} preserveAspectRatio="none">
          <path d={stringPath} fill="none" stroke="#e7b7c6" strokeWidth="2.5" />
          {flags.map((f, i) => (
            <polygon
              key={i}
              points={`${f.x - fw},${f.y} ${f.x + fw},${f.y} ${f.x},${f.y + fh}`}
              fill={f.color}
              opacity="0.92"
            />
          ))}
        </svg>
      </div>

      {/* floating balloons */}
      <div className="cake-balloons" aria-hidden="true">
        {BALLOONS.map((s, i) => (
          <span key={i} className="balloon" style={s as CSSProperties}>
            <span className="balloon-string" />
          </span>
        ))}
      </div>

      <header className="cake-head">
        <p className="cake-kicker">and now, the cake</p>
        <h2 id="cake-title" className="cake-title">Make a wish, Salma.</h2>
        <p className="cake-sub" role="status">
          {blown ? "Happy birthday. May every wish come true." : "Tap the cake to blow out the candles."}
        </p>
      </header>

      <button
        type="button"
        className="cake-stage"
        aria-label={blown ? "The candles are out" : "Blow out the candles and make a wish"}
        aria-pressed={blown}
        disabled={blown}
        onClick={() => setBlown(true)}
      >
        <span className="cake-glow" aria-hidden="true" />
        <img
          className="cake-img"
          src="/cake-noflame.webp"
          width={760}
          height={839}
          alt="A pink two-tier birthday cake with a raspberry drip, fresh fruit and two candles on a gold stand"
        />
        <span className="flame flame-l" aria-hidden="true" style={{ left: "50.8%", top: "14.6%" } as CSSProperties}>
          <span className="flame-core" />
          <span className="smoke" />
        </span>
        <span className="flame flame-r" aria-hidden="true" style={{ left: "57.4%", top: "18.0%" } as CSSProperties}>
          <span className="flame-core" />
          <span className="smoke" />
        </span>
        <span className="cake-burst" aria-hidden="true">
          {blown && burst.map((s, i) => <span key={i} className="spark" style={s} />)}
        </span>
      </button>

      {blown
        ? <p className="cake-closing">Twenty years of you — here's to the brightest one yet. <span aria-hidden="true">🤍</span></p>
        : <p className="cake-hint" aria-hidden="true">tap the cake</p>}
    </section>
  );
}
