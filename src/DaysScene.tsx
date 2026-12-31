import { useEffect, useRef, useState, type CSSProperties } from "react";
import { todaysFlower } from "./dawnVariants";
import { daysWords } from "./daysVariants";
import "./days.css";

// Counted from midnight at the start of Monday, 1 January 2007, on the visitor's own clock.
function since(now: Date) {
  const milliseconds = now.getTime() - new Date(2007, 0, 1).getTime();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    // Calendar dates, so a clock change never shifts the day count.
    days: (today - Date.UTC(2007, 0, 1)) / 86_400_000,
    untilTwenty: Math.max(0, (Date.UTC(2027, 0, 1) - today) / 86_400_000),
    hours: Math.floor(milliseconds / 3_600_000),
    minutes: Math.floor(milliseconds / 60_000),
    seconds: now.getSeconds(),
  };
}
const format = (value: number) => value.toLocaleString("en-US");

// How far the screen has scrolled into view, from 0 to 1.
function useReveal() {
  const section = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    function update() {
      frame = 0;
      const top = section.current!.getBoundingClientRect().top;
      setProgress(still ? 1 : Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight * .9))));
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

// Each digit is a drum that spins into place, like pages turning.
function Drums({ text, progress }: { text: string; progress: number }) {
  return (
    <span className="drums" aria-label={text} role="img">
      {[...text].map((character, index) => {
        if (!/\d/.test(character)) return <span key={index} aria-hidden="true">{character}</span>;
        const landed = Math.max(0, Math.min(1, progress * (1 + text.length * .1) - index * .1));
        const stop = 10 + Number(character);
        return (
          <span key={index} className="drum" aria-hidden="true">
            <span style={{ transform: `translateY(${-stop * (1 - (1 - landed) ** 3)}em)` }}>
              {Array.from({ length: 20 }, (_, n) => <span key={n}>{n % 10}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function DaysScene() {
  const id = todaysFlower;
  const words = daysWords[id];
  const [section, progress] = useReveal();
  const [time, setTime] = useState(() => since(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setTime(since(new Date())), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const eased = 1 - (1 - progress) ** 3;
  // Roses count down to the real number; bluebells roll drums; the others count up.
  const show = (value: number) => {
    if (id === "bluebell") return <Drums text={format(value)} progress={progress} />;
    if (id === "rose") return format(Math.round(value + value * .6 * (1 - eased)));
    return format(Math.round(value * eased));
  };

  return (
    <section ref={section} className={`days days--${id} dawn--${id}`} style={{ "--p": progress } as CSSProperties} aria-labelledby="days-title">
      <div className="days-decor" aria-hidden="true">
        {Array.from({ length: 14 }, (_, n) => <i key={n} style={{ "--n": n } as CSSProperties} />)}
      </div>
      <p className="days-kicker">{words.kicker}</p>
      <h2 id="days-title" className="days-title">{words.title}</h2>
      <p className="days-count"><span className="days-number">{show(time.days)}</span> <span className="days-unit">days</span></p>
      <p className="days-line">
        {words.after[0]}<br />{words.after[1]}
        {id === "rose" && time.untilTwenty > 0 && <><br /><strong>{time.untilTwenty} {time.untilTwenty === 1 ? "day" : "days"} until twenty.</strong></>}
      </p>
      <div className="days-stat days-hours">
        <p className="days-small">{show(time.hours)}</p>
        <p className="days-caption"><strong>hours.</strong> {words.hours[0]}<br />{words.hours[1]}</p>
      </div>
      <div className="days-stat days-minutes">
        <p className="days-small">{show(time.minutes)}</p>
        <p className="days-caption"><strong>minutes</strong>, and {time.seconds} seconds more.<br />{words.minutes[0]} {words.minutes[1]}</p>
      </div>
      <p className="days-close">{words.close[0]}<br />{words.close[1]}</p>
    </section>
  );
}
