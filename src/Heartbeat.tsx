import { useEffect, useRef } from "react";
import type { BouquetId } from "./Bouquet";

const BIRTH = new Date(2007, 0, 1).getTime();            // same start as the fourth screen
const seconds = () => (Date.now() - BIRTH) / 1000;

// The rate drifts between 60 and 100 a minute: two slow swells around 80.
const AVERAGE = 80, SWELLS = [[13, 23], [7, 7.3]];       // [beats a minute, seconds per swell]
const rate = (time: number) => SWELLS.reduce((sum, [size, every]) => sum + size * Math.sin(2 * Math.PI * time / every), AVERAGE);
// Beats since the start (the rate added up over time), and the moment a given beat falls on.
const beatsAt = (time: number) => SWELLS.reduce((sum, [size, every]) => sum - size / 60 * every / (2 * Math.PI) * Math.cos(2 * Math.PI * time / every), time * AVERAGE / 60);
function timeOfBeat(beat: number, guess: number) {
  for (let n = 0; n < 5; n++) guess -= (beatsAt(guess) - beat) * 60 / rate(guess);
  return guess;
}
const beatsSoFar = () => Math.floor(beatsAt(seconds()));

// Five beats per bouquet, each a list of bumps [where in the beat, width, height]. The first bump is the main peak,
// always at .3, which is where the flower opens.
type Bump = [number, number, number];
const beats: Record<BouquetId, Bump[][]> = {
  rose: [       // full, romantic: a swell after the spike, like petals folding over
    [[.3, .016, 1], [.15, .03, .12], [.265, .012, -.16], [.335, .014, -.3], [.56, .06, .26]],
    [[.3, .022, .62], [.39, .02, .34], [.345, .014, -.12], [.62, .07, .18]],
    [[.3, .013, 1.15], [.262, .012, -.2], [.34, .016, -.42], [.55, .045, .34], [.68, .035, .14]],
    [[.3, .03, .46], [.21, .025, .24], [.41, .03, .28], [.6, .08, .14]],
    [[.3, .015, .82], [.37, .013, -.36], [.43, .014, .42], [.66, .05, .2]],
  ],
  tulip: [      // soft and rounded, the shape of a cup opening
    [[.3, .05, .78], [.19, .03, -.14], [.42, .03, -.14]],
    [[.3, .04, 1.05], [.16, .04, .2], [.47, .05, .2]],
    [[.3, .06, .45], [.55, .07, .3]],
    [[.3, .032, .9], [.23, .02, .3], [.37, .02, .3], [.48, .025, -.2]],
    [[.3, .045, .6], [.44, .045, .5], [.62, .05, .22]],
  ],
  daisy: [      // quick, bouncy skips
    [[.3, .014, .7], [.42, .014, .52], [.52, .014, .3], [.6, .014, .14]],
    [[.3, .013, 1.05], [.34, .012, -.34], [.55, .04, .22]],
    [[.3, .016, .42], [.2, .016, .26], [.4, .016, .26], [.5, .016, -.18]],
    [[.3, .012, .86], [.335, .012, -.5], [.375, .014, .5], [.42, .012, -.2]],
    [[.3, .02, .58], [.17, .016, .14], [.52, .03, .34], [.7, .02, .12]],
  ],
  lavender: [   // slow breaths, long low waves
    [[.3, .085, .62], [.6, .09, -.2]],
    [[.3, .11, .42], [.66, .1, .26]],
    [[.3, .05, .92], [.16, .06, -.16], [.47, .07, -.28], [.68, .08, .14]],
    [[.3, .07, .5], [.47, .06, .36], [.63, .06, .22]],
    [[.3, .13, .76]],
  ],
  sunflower: [  // bright bursts, tall and pointed like rays
    [[.3, .012, 1.18], [.27, .01, -.3], [.33, .012, -.45], [.52, .045, .28]],
    [[.3, .012, .8], [.22, .01, .42], [.38, .01, .46], [.46, .012, -.24]],
    [[.3, .022, 1], [.36, .012, -.22], [.56, .06, .4]],
    [[.3, .01, .56], [.25, .01, -.34], [.35, .01, -.34], [.2, .012, .3], [.4, .012, .3]],
    [[.3, .016, 1.1], [.4, .012, .68], [.48, .012, .36], [.35, .012, -.3]],
  ],
  bluebell: [   // little loops and dips, like handwriting
    [[.3, .022, .66], [.36, .02, -.4], [.43, .022, .46], [.5, .02, -.24], [.57, .022, .24]],
    [[.3, .018, 1], [.21, .03, .22], [.39, .03, -.3], [.53, .03, .3]],
    [[.3, .035, .5], [.22, .016, -.18], [.4, .024, .34], [.5, .022, .48], [.6, .02, .22]],
    [[.3, .02, .86], [.25, .014, -.4], [.47, .06, .16]],
    [[.3, .026, .38], [.37, .016, .3], [.43, .016, -.3], [.5, .018, .62], [.56, .016, -.16]],
  ],
};

// The line's height at a moment, counted in beats. The five shapes take turns in a mixed order.
function wave(id: BouquetId, moment: number) {
  const k = Math.floor(moment), t = moment - k;
  return beats[id][(((k * 3) % 5) + 5) % 5].reduce((sum, [at, width, height]) => sum + height * Math.exp(-(((t - at) / width) ** 2)), 0);
}

// One voice per bouquet. Its colours and layout are under .pulse--<id> in garden.css.
type Words = { kicker: string; title: string; unit: string; note: string; facts: [string, string, string]; close: string };
const words: Record<BouquetId, Words> = {
  rose: {
    kicker: "Put a hand on your chest", title: "Hear that? That’s you.", unit: "heartbeats, and every one worth a rose",
    note: "It drummed through your first laugh and your worst Monday. It never once asked to be thanked, so today it gets flowers.",
    facts: ["little drums a minute", "every single day", "days on 1 January 2027"],
    close: "Twenty years, and it’s still my favourite sound.",
  },
  tulip: {
    kicker: "Something in you keeps blooming", title: "Soft heart, strong heart.", unit: "little springs inside you",
    note: "Even in the months when nothing seemed to grow, it was quietly working underneath, getting you to the next bright morning.",
    facts: ["new beginnings a minute", "second chances a day", "days of growing by 1 January 2027"],
    close: "May your twenties be gentle with it.",
  },
  daisy: {
    kicker: "The smallest, happiest sound", title: "Loves you. Loves you more.", unit: "petals nobody had to pull",
    note: "No need to pick a daisy to find out. Your own heart has been answering all along, one tiny yes after another.",
    facts: ["little yeses a minute", "yeses a day", "sunny mornings and grey ones by 1 January 2027"],
    close: "The answer is always: loved.",
  },
  lavender: {
    kicker: "Slow down. Breathe in. Listen.", title: "You’re still here, and that’s lovely.", unit: "quiet promises kept",
    note: "On the nights you couldn’t sleep and the days that felt too loud, it stayed. Steady, patient, asking nothing from you.",
    facts: ["soft knocks a minute", "gentle reminders a day", "evenings survived and savoured by 1 January 2027"],
    close: "Rest. It’s got you.",
  },
  sunflower: {
    kicker: "Your own little sun", title: "Look how you keep shining.", unit: "bursts of sunshine",
    note: "Some skies were heavy and you turned toward the light anyway. That warm thump in your chest is where you keep it.",
    facts: ["sparks a minute", "sunrises’ worth a day", "days you lit up by 1 January 2027"],
    close: "Stay golden, Salma.",
  },
  bluebell: {
    kicker: "Written in your own rhythm", title: "Every beat, a word.", unit: "words in your story so far",
    note: "Some lines were messy, some you would cross out if you could. Keep the whole book. It’s how this page came to be yours.",
    facts: ["words a minute", "words a day", "pages by 1 January 2027"],
    close: "Chapter twenty starts here.",
  },
};

// The flower that opens on each beat.
function blossom(g: CanvasRenderingContext2D, id: BouquetId, x: number, y: number, r: number, turn: number, colour: string) {
  g.save(); g.translate(x, y); g.fillStyle = colour; g.strokeStyle = colour;
  const petals = (n: number, long: number, wide: number) => {
    for (let k = 0; k < n; k++) { g.rotate(Math.PI * 2 / n); g.beginPath(); g.ellipse(0, -r * long, r * wide, r * long, 0, 0, Math.PI * 2); g.fill(); }
  };
  const dot = (at: string, dx: number, dy: number, size: number) => { g.fillStyle = at; g.beginPath(); g.arc(dx, dy, size, 0, Math.PI * 2); g.fill(); };
  if (id === "rose") {                       // curled petals, one inside the other
    g.rotate(turn); g.lineWidth = r * .2;
    g.globalAlpha *= .4; dot(colour, 0, 0, r); g.globalAlpha /= .4;
    for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(0, 0, r * (1 - k * .13), k * 2.1, k * 2.1 + 3.9); g.stroke(); }
  } else if (id === "tulip") {               // an upright cup of three
    g.rotate(Math.sin(turn) * .18);
    g.beginPath(); g.moveTo(-r * .8, -r); g.lineTo(-r * .35, -r * .45); g.lineTo(0, -r * 1.2); g.lineTo(r * .35, -r * .45); g.lineTo(r * .8, -r);
    g.bezierCurveTo(r * 1.1, r * .9, -r * 1.1, r * .9, -r * .8, -r); g.fill();
  } else if (id === "daisy") {
    g.rotate(turn); petals(12, .62, .18); dot("#f2b705", 0, 0, r * .36);
  } else if (id === "lavender") {            // a sprig of tiny buds
    g.rotate(Math.sin(turn) * .2);
    for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse((k % 2 ? 1 : -1) * r * .26 * (1 - k / 12), r * .7 - k * r * .27, r * .2, r * .32, (k % 2 ? 1 : -1) * .5, 0, Math.PI * 2); g.fill(); }
  } else if (id === "sunflower") {
    g.rotate(turn); petals(14, .66, .17); dot("#6b3b0c", 0, 0, r * .48);
  } else {                                   // three nodding bells
    g.rotate(Math.sin(turn) * .25);
    for (const [dx, dy] of [[-.75, .1], [0, -.45], [.75, .2]]) {
      const bx = dx * r, by = dy * r;
      g.beginPath(); g.moveTo(bx - r * .46, by + r * .55); g.quadraticCurveTo(bx - r * .34, by - r * .6, bx, by - r * .55);
      g.quadraticCurveTo(bx + r * .34, by - r * .6, bx + r * .46, by + r * .55); g.quadraticCurveTo(bx, by + r * .22, bx - r * .46, by + r * .55); g.fill();
    }
  }
  g.restore();
}

export function Heartbeat({ id }: { id: BouquetId }) {
  const say = words[id];
  const section = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const live = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = canvas.current!, g = el.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, shown = 0;

    function draw() {
      const w = el.clientWidth, h = el.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) { el.width = Math.round(w * ratio); el.height = Math.round(h * ratio); }
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);

      const now = seconds();
      const speed = Math.max(110, w / 4.5);              // pixels per second
      const head = w * .8, base = h * .66, tall = h * .42;
      const at = (x: number) => now - (head - x) / speed;
      const y = (time: number) => base - wave(id, beatsAt(time)) * tall;
      const style = getComputedStyle(el), ink = (name: string) => style.getPropertyValue(name).trim();
      const colour = ink("--trace"), front = ink("--front"), petals = [ink("--petal"), ink("--petal2")], halo = Number(ink("--halo"));

      // The trace, fading away into the past.
      const fade = g.createLinearGradient(0, 0, head, 0);
      fade.addColorStop(0, "transparent"); fade.addColorStop(.45, colour); fade.addColorStop(1, front);
      g.beginPath();
      for (let x = 0; x <= head; x += .5) g[x ? "lineTo" : "moveTo"](x, y(at(x)));
      g.strokeStyle = fade; g.lineWidth = 2.4; g.lineJoin = "round"; g.lineCap = "round";
      g.shadowColor = colour; g.shadowBlur = halo; g.stroke(); g.stroke();

      // A flower opens at the top of every beat and drifts back with the line.
      const newest = Math.floor(beatsAt(now) - .3);
      let guess = now;
      for (let k = newest; ; k--) {
        const time = guess = timeOfBeat(k + .3, guess - 60 / rate(guess)), x = head - (now - time) * speed;
        if (x < -30) break;
        const age = now - time, open = Math.min(1, age / .45);
        const pop = open * (1 + .35 * Math.sin(open * Math.PI));
        g.globalAlpha = Math.max(0, Math.min(1, x / (w * .4)));
        g.shadowBlur = halo * .7;
        blossom(g, id, x, y(time) - 14 - age * 5, 16 * pop, k * .9 + age * .5, petals[Math.abs(k % 2)]);
      }
      g.globalAlpha = 1;

      // The living point at the front.
      g.fillStyle = front; g.shadowBlur = halo * 1.4;
      g.beginPath(); g.arc(head, y(now), 4.5, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;

      // Count and title move on the same beat as the spike.
      const beats = Math.floor(beatsAt(now) - .3);
      live.current!.textContent = String(Math.round(rate(now)));
      if (beats !== shown) { shown = beats; count.current!.textContent = beats.toLocaleString("en-US"); }
      const since = (((beatsAt(now) - .3) % 1) + 1) % 1;
      section.current!.style.setProperty("--beat", still ? "0" : Math.exp(-since * 7).toFixed(3));

      if (!still) frame = requestAnimationFrame(draw);
    }

    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    watcher.observe(section.current!);
    return () => { watcher.disconnect(); cancelAnimationFrame(frame); };
  }, [id]);

  return (
    <div ref={section} className={`pulse pulse--${id}`}>
      <p className="garden-kicker pulse-kicker">{say.kicker}</p>
      <h3 className="pulse-title">{say.title}</h3>
      <canvas ref={canvas} aria-hidden="true" />
      <p className="pulse-count"><span ref={count}>{beatsSoFar().toLocaleString("en-US")}</span></p>
      <p className="pulse-unit">{say.unit}</p>
      <p className="pulse-note">{say.note}</p>
      <ul className="pulse-facts">
        <li><b ref={live}>{Math.round(rate(seconds()))}</b> {say.facts[0]}</li>
        <li><b>{(AVERAGE * 1440).toLocaleString("en-US")}</b> {say.facts[1]}</li>
        <li><b>7,305</b> {say.facts[2]}</li>
      </ul>
      <p className="pulse-close">{say.close}</p>
    </div>
  );
}
