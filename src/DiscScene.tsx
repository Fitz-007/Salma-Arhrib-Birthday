import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createDiscScene } from "./discGl";
import { DiscPlayer } from "./DiscPlayer";
import { todaysFlower } from "./dawnVariants";
import { discs } from "./discs";
import "./disc.css";

const COUNT = discs.length;
const wrap = (n: number) => ((Math.round(n) % COUNT) + COUNT) % COUNT;

// Fifth screen: scroll to move through the jewel-case wave, then it rises into a shelf.
// Tap a case to pick it up, drag to turn it, and use its player to listen.
export function DiscScene() {
  const [position, setPosition] = useState(() => discs.findIndex(disc => disc.id === todaysFlower));
  const [shelf, setShelf] = useState(0);
  const [held, setHeld] = useState(false);
  const [turn, setTurn] = useState({ x: 0, y: 0 });
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(true);
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createDiscScene>>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean; on: number | null } | null>(null);
  const heldRef = useRef(false);
  heldRef.current = held;
  const index = wrap(position);
  const current = discs[index];

  function putBack() { setHeld(false); setOpen(false); setTurn({ x: 0, y: 0 }); setPlaying(false); }
  function toggleOpen() { setOpen(value => !value); }

  // Scroll drives the screen: step across the discs, then rise into the shelf.
  useEffect(() => {
    const onScroll = () => {
      if (heldRef.current) return;                 // a picked-up case freezes the browse
      const rect = section.current!.getBoundingClientRect();
      const track = rect.height - innerHeight;
      const p = track > 0 ? Math.min(1, Math.max(0, -rect.top / track)) : 0;
      // Settle on one pressing at each scroll stop; the renderer eases between stops.
      setPosition(Math.round(Math.min(1, p / .78) * (COUNT - 1)));
      scene.current?.clearHover();
      setShelf(Math.min(1, Math.max(0, (p - .78) / .22)));
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, []);

  useEffect(() => {
    scene.current = createDiscScene(canvas.current!, discs);
    return () => scene.current?.destroy();
  }, []);
  useEffect(() => { scene.current?.set({ position, held, turn, open, playing, shelf }); });
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (!entry.isIntersecting) setPlaying(false);
    }, { threshold: .02 });
    watcher.observe(section.current!);
    return () => watcher.disconnect();
  }, []);

  function down(event: PointerEvent) {
    drag.current = { x: event.clientX, y: event.clientY, moved: false, on: scene.current?.pick(event.clientX, event.clientY) ?? null };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent) {
    const box = canvas.current!.getBoundingClientRect();
    scene.current?.hover((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    if (canvas.current) canvas.current.style.cursor = scene.current?.pick(event.clientX, event.clientY) != null ? (held ? "grab" : "pointer") : "default";
    const from = drag.current;
    if (!from) return;
    const dx = event.clientX - from.x, dy = event.clientY - from.y;
    if (!from.moved && Math.hypot(dx, dy) < 6) return;
    from.moved = true;
    if (held) {
      setTurn(t => ({ x: Math.max(-60, Math.min(60, t.x - dy * .4)), y: t.y + dx * .6 }));
      from.x = event.clientX; from.y = event.clientY;
    }
  }
  function up() {
    const from = drag.current;
    drag.current = null;
    if (!from || from.moved) return;
    if (held) { if (from.on !== null) toggleOpen(); return; }
    if (from.on !== null) { setPosition(from.on); setHeld(true); setOpen(false); }   // pick up the tapped case
  }

  return (
    <section ref={section} className={`discs dawn--${todaysFlower}`}>
      <div className={`disc-stage${held ? " disc-stage--held" : ""}`}>
        <div
          className="wave"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={() => scene.current?.clearHover()}
          onPointerCancel={() => { drag.current = null; scene.current?.clearHover(); }}
        >
          <canvas
            ref={canvas}
            role="button"
            tabIndex={0}
            aria-label={`${current.title}: ${held ? "tap to open or close the case, drag to rotate" : "tap to pick up"}`}
            onKeyDown={event => {
              if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (held) toggleOpen(); else setHeld(true); }
              if (event.key === "Escape") putBack();
            }}
          />
          <div className="callout" aria-hidden="true">
            <b>{current.title}</b>
            <span>For Salma</span>
          </div>
        </div>
        {held && <button type="button" className="disc-back" onClick={putBack}>← Back</button>}
        {held && inView && <DiscPlayer key={current.id} disc={current} onPlayingChange={setPlaying} />}
        <p className="disc-hint">{held ? current.title : shelf > .5 ? "The shelf" : <>Scroll to move through the discs <span className="disc-hint-sweetie">Sweetie</span></>}</p>
      </div>
    </section>
  );
}
