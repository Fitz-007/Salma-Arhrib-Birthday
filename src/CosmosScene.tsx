import { useEffect, useRef } from "react";
import { todaysFlower } from "./dawnVariants";

const ZOOM_SCREENS = 1.4;

// Each caption fades in over a window on a combined timeline j:
// j = progress (0→1, galaxy→Earth) then 1 + exit (1→2, leaving Earth).
// The six windows are shared; only the wording changes with the day's flower theme.
const WINDOWS: [number, number][] = [
  [0.00, 0.18], [0.18, 0.38], [0.38, 0.60], [0.60, 0.82], [0.82, 1.04], [1.08, 1.85],
];

type CapText = { eyebrow?: string[]; kicker: string; lines: string[] };

// A themed set of six captions per flower. Same cosmic journey, different voice.
const CAPS_BY_FLOWER: Record<string, CapText[]> = {
  daisy: [
    { eyebrow: ["From a universe of possibilities", "to one very special person"],
      kicker: "The world was already full of wonder",
      lines: ["A sky full of possibilities.", "And somewhere, a story was waiting to begin."] },
    { kicker: "A little closer", lines: ["One galaxy.", "An ocean of stars. A thousand possible stories."] },
    { kicker: "Our little corner of it all", lines: ["One sun. Eight planets.", "And one small world with room for you."] },
    { kicker: "A small blue home", lines: ["Our Earth.", "Of all the places. Of all the moments."] },
    { kicker: "A new chapter begins", lines: ["A new year begins.", "One calendar turns, full of possibility."] },
    { kicker: "The first day of 2007", lines: ["And a little universe got its sunshine — you."] },
  ],
  rose: [
    { eyebrow: ["From a whole universe of red", "to the one rose I would choose"],
      kicker: "The world was already in bloom",
      lines: ["A sky full of possibilities.", "And somewhere, a love story waited to begin."] },
    { kicker: "A little closer", lines: ["One galaxy.", "A thousand gardens, and one that would be yours."] },
    { kicker: "Our little corner of it all", lines: ["One sun. Eight planets.", "And one small world with room for you."] },
    { kicker: "A small blue home", lines: ["Our Earth.", "Of all the gardens, of all the moments."] },
    { kicker: "Your chapter opens", lines: ["A new year begins.", "One calendar turns, red and full of promise."] },
    { kicker: "The first day of 2007", lines: ["And the first rose of the year bloomed — you."] },
  ],
  tulip: [
    { eyebrow: ["From a universe of possibilities", "to one very special soul"],
      kicker: "The world woke up soft",
      lines: ["A sky full of possibilities.", "And somewhere, a gentle story waited to begin."] },
    { kicker: "A little closer", lines: ["One galaxy.", "An ocean of stars, with a spring waiting in one of them."] },
    { kicker: "Our little corner of it all", lines: ["One sun. Eight planets.", "And one small world with room for you."] },
    { kicker: "A small blue home", lines: ["Our Earth.", "Of all the places, of all the mornings."] },
    { kicker: "A fresh season begins", lines: ["A new year begins.", "One calendar turns, soft and full of spring."] },
    { kicker: "The first day of 2007", lines: ["And the first bloom of the year opened — you."] },
  ],
  lavender: [
    { eyebrow: ["From a universe of possibilities", "to one quiet, precious person"],
      kicker: "The world was already full of wonder",
      lines: ["A sky full of possibilities.", "And somewhere, quietly, a story waited to begin."] },
    { kicker: "A little closer", lines: ["One galaxy.", "An ocean of calm stars, holding a thousand stories."] },
    { kicker: "Our little corner of it all", lines: ["One sun. Eight planets.", "And one small world with room for you."] },
    { kicker: "A small blue home", lines: ["Our Earth.", "Of all the places. Of all the quiet moments."] },
    { kicker: "A new chapter, gently", lines: ["A new year begins.", "One calendar turns, slow and full of peace."] },
    { kicker: "The first day of 2007", lines: ["And the world grew a little calmer — you arrived."] },
  ],
  sunflower: [
    { eyebrow: ["From a universe of light", "to the one who shines brightest"],
      kicker: "The world was already glowing",
      lines: ["A sky full of possibilities.", "And somewhere, a bright story waited to begin."] },
    { kicker: "A little closer", lines: ["One galaxy.", "An ocean of stars, and one light meant for you."] },
    { kicker: "Our little corner of it all", lines: ["One sun. Eight planets.", "And one small world that turns toward the light."] },
    { kicker: "A small blue home", lines: ["Our Earth.", "Of all the places the sun could reach."] },
    { kicker: "A golden chapter begins", lines: ["A new year begins.", "One calendar turns, warm and full of sunshine."] },
    { kicker: "The first day of 2007", lines: ["And the brightest light of all switched on — you."] },
  ],
  bluebell: [
    { eyebrow: ["From a universe of possibilities", "to one unforgettable person"],
      kicker: "The world was already a wide open sky",
      lines: ["A sky full of possibilities.", "And somewhere, a story waited for its first page."] },
    { kicker: "A little closer", lines: ["One galaxy.", "An ocean of stars. A thousand stories unwritten."] },
    { kicker: "Our little corner of it all", lines: ["One sun. Eight planets.", "And one small world with room for you."] },
    { kicker: "A small blue home", lines: ["Our Earth.", "Of all the places. Of all the moments."] },
    { kicker: "The first page", lines: ["A new year begins.", "One calendar turns, and a new story opens."] },
    { kicker: "The first day of 2007", lines: ["And the story's best character arrived — you."] },
  ],
};

export function CosmosScene() {
  const track = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const caps = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = track.current;
    const scene = frame.current;
    const surface = stage.current;
    if (!section || !scene || !surface) return;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending = 0;
    let started = Boolean(scene.getAttribute("src"));
    function update() {
      pending = 0;
      if (!section || !scene || !surface) return;
      const bounds = section.getBoundingClientRect();
      const height = surface.clientHeight || window.innerHeight;
      const blend = motionPreference.matches
        ? Number(bounds.top <= height / 2)
        : Math.max(0, Math.min(1, 1 - bounds.top / height));
      surface.style.setProperty("--seam", String(Math.min(1, blend * 2.5)));
      surface.style.pointerEvents = blend >= .99 ? "auto" : "none";
      surface.setAttribute("aria-hidden", String(blend < .99));
      scene.tabIndex = blend >= .99 ? 0 : -1;
      if (!started && bounds.top < height * 1.8) {
        started = true;
        scene.src = "/cosmos.html";
      }
      // First 1.4 screens zoom to Earth, the next 0.8 slide down to its bottom edge.
      const progress = Math.max(0, Math.min(1, -bounds.top / (height * ZOOM_SCREENS)));
      const exit = Math.max(0, Math.min(1, (-bounds.top - height * ZOOM_SCREENS) / (height * .8)));
      const visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
      scene.contentWindow?.postMessage({ type: "cosmos-progress", progress, exit, visible }, window.location.origin);

      // Narrative captions fade in at their point of the zoom.
      const capsEl = caps.current;
      if (capsEl) {
        const reduce = motionPreference.matches;
        const j = progress < 1 ? progress : 1 + exit; // 0..2 combined timeline
        for (let i = 0; i < capsEl.children.length; i++) {
          const el = capsEl.children[i] as HTMLElement;
          const [a, b] = WINDOWS[i];
          const t = (j - a) / (b - a);
          let o = 0;
          if (t > 0 && t < 1) {
            const f = 0.28; // fade in/out over the first/last 28% of the window
            o = t < f ? t / f : t > 1 - f ? (1 - t) / f : 1;
          }
          el.style.opacity = String(o);
          el.style.transform = reduce
            ? "translate(-50%, 0)"
            : `translate(-50%, ${(0.5 - t) * 26}px)`;
        }
      }
    }
    function schedule() {
      if (!pending) pending = requestAnimationFrame(update);
    }
    function receive(event: MessageEvent) {
      if (!scene || event.source !== scene.contentWindow || event.origin !== window.location.origin) return;
      const message = event.data;
      if (!message || typeof message.type !== "string") return;
      if (message.type === "cosmos-ready") update();
      if (message.type === "cosmos-scroll" && Number.isFinite(message.value)) {
        window.scrollBy(0, message.value);
      }
      if (message.type === "cosmos-step" && Number.isFinite(message.value)) {
        window.scrollBy(0, message.value * scene.clientHeight * ZOOM_SCREENS);
      }
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motionPreference.addEventListener("change", schedule);
    window.addEventListener("message", receive);
    scene.addEventListener("load", update);
    update();
    // Warm the 3D cosmos shortly after mount — behind the splash on a normal load —
    // so its ~2s initialisation happens while the visitor is reading, never as a hang
    // mid-scroll. (It used to only start once scrolled within ~1.8 screens of it.)
    const warm = window.setTimeout(() => {
      if (!started && scene) { started = true; scene.src = "/cosmos.html"; }
    }, 250);
    return () => {
      clearTimeout(warm);
      cancelAnimationFrame(pending);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motionPreference.removeEventListener("change", schedule);
      window.removeEventListener("message", receive);
      scene.removeEventListener("load", update);
    };
  }, []);

  return <section ref={track} className="cosmos-track" aria-labelledby="cosmos-title">
    <h2 id="cosmos-title" className="visually-hidden">Cosmos in 3D</h2>
    <div className="cosmos-stage" ref={stage}>
      <iframe ref={frame} title="Interactive 3D cosmos, from the Milky Way to Earth" tabIndex={-1} />
      <div className="cosmos-caps" ref={caps} aria-hidden="true">
        {(CAPS_BY_FLOWER[todaysFlower] ?? CAPS_BY_FLOWER.daisy).map((s, i) => (
          <figure className="cosmos-cap" key={i}>
            <figcaption>
              {s.eyebrow && (
                <span className="cap-eyebrow">
                  {s.eyebrow.map((e, k) => <span key={k}>{e}</span>)}
                </span>
              )}
              <span className="cap-k">{s.kicker}</span>
              {s.lines.map((l, k) => <span className="cap-l" key={k}>{l}</span>)}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  </section>;
}
