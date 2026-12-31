import { useEffect, useRef, useState, type CSSProperties } from "react";
import { todaysFlower } from "./dawnVariants";
import "./almanac.css";

// The almanac of the morning Salma was born: Monday, 1 January 2007, Casablanca.
// How far the screen has scrolled into view, 0 to 1.
function useReveal() {
  const section = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    function update() {
      frame = 0;
      const top = section.current!.getBoundingClientRect().top;
      setProgress(still ? 1 : Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight * 0.9))));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return [section, progress] as const;
}

export function Almanac() {
  const id = todaysFlower;
  const [section, progress] = useReveal();

  // The sun climbs the daylight arc as the screen scrolls in: sunrise (left) to sunset (right).
  const eased = 1 - (1 - progress) ** 2;
  const theta = Math.PI * (1 - eased);        // pi -> 0
  const R = 160, cx = 200, cy = 200;
  const sunX = cx + R * Math.cos(theta);       // 40 -> 360
  const sunY = cy - R * Math.sin(theta);       // 200 -> 40 -> 200

  return (
    <section
      ref={section}
      className={`almanac dawn--${id}`}
      style={{ "--p": eased } as CSSProperties}
      aria-labelledby="almanac-title"
    >
      <header className="alm-hero">
        <p className="alm-rise">The sun rose over Casablanca.</p>
        <h2 id="almanac-title" className="alm-story">And so did your story.</h2>
      </header>

      <div className="alm-arc" role="img" aria-label="Nine hours and fifty-nine minutes of daylight, sunrise 07:34, sunset 17:33.">
        <svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <line className="arc-ground" x1="8" y1="200" x2="392" y2="200" />
          <path className="arc-dome" d="M40 200 A160 160 0 0 1 360 200" />
          <path
            className="arc-fill"
            d={`M40 200 A160 160 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`}
          />
          <circle className="arc-foot" cx="40" cy="200" r="3.2" />
          <circle className="arc-foot" cx="360" cy="200" r="3.2" />
        </svg>
        <span
          className="arc-sun"
          aria-hidden="true"
          style={{ left: `${(sunX / 400) * 100}%`, top: `${(sunY / 210) * 100}%` }}
        />
        <div className="arc-center">
          <strong className="arc-hours">9h 59m</strong>
          <span className="arc-label">of daylight</span>
        </div>
      </div>

      <div className="alm-times">
        <div className="alm-time">
          <span className="alm-k">Sunrise</span>
          <b className="alm-clock">07:34</b>
          <span className="alm-note">A little light to begin with.</span>
        </div>
        <div className="alm-time alm-time--set">
          <span className="alm-k">Sunset</span>
          <b className="alm-clock">17:33</b>
          <span className="alm-note">And a soft close to the day.</span>
        </div>
      </div>

      <hr className="alm-rule" />

      <section className="alm-weather" aria-label="The weather that day">
        <p className="alm-k alm-k--wide">The weather, that Monday</p>
        <p className="alm-range">10.2&deg; <span>&mdash;</span> 17.5&deg;</p>
        <p className="alm-desc">
          Cool at dawn, mild in the afternoon. Fog and mist were reported at the airport.
        </p>
        <p className="alm-fine">0.0 mm recorded rainfall &middot; temperatures in &deg;C</p>
        <div
          className="alm-curve"
          role="img"
          aria-label="Through the day: minimum 10.2 degrees, mean 13.8 degrees, maximum 17.5 degrees Celsius."
        >
          <svg viewBox="0 0 600 160" aria-hidden="true">
            <path
              className="curve-line"
              pathLength={100}
              d="M34 136 C140 130 206 96 300 80 C394 64 462 38 566 24"
            />
          </svg>
          <span className="curve-dot d-min" aria-hidden="true" />
          <span className="curve-dot d-mean" aria-hidden="true" />
          <span className="curve-dot d-max" aria-hidden="true" />
          <span className="curve-lab l-min" aria-hidden="true"><i>Min</i> &middot; 10.2&deg;</span>
          <span className="curve-lab l-mean" aria-hidden="true"><i>Mean</i> &middot; 13.8&deg;</span>
          <span className="curve-lab l-max" aria-hidden="true"><i>Max</i> &middot; 17.5&deg;</span>
        </div>
        <p className="alm-close">A small note from a winter day.</p>
      </section>
    </section>
  );
}
