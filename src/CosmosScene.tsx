import { useEffect, useRef } from "react";

const ZOOM_SCREENS = 1.4;

export function CosmosScene() {
  const track = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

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
    </div>
  </section>;
}
