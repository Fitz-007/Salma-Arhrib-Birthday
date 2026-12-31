import { useEffect, useRef } from "react";
import { PoppyRenderer } from "./poppyRenderer.js";
import { siteContent } from "./siteContent";
import { todaysFlower } from "./dawnVariants";

export function BirthdayIntro() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = track.current;
    const surface = stage.current;
    const drawing = canvas.current;
    if (!section || !surface || !drawing) return;

    const renderer = new PoppyRenderer(drawing, siteContent.greeting, todaysFlower);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = preference.matches;
    let progress = 0;
    let visible = true;
    let frame = 0;
    let lastPaint = 0;
    let started = performance.now();
    let disposed = false;

    function measure() {
      if (!surface || disposed) return;
      const bounds = surface.getBoundingClientRect();
      if (bounds.width && bounds.height) {
        renderer.cache = {};
        renderer.resize(bounds.width, bounds.height, window.devicePixelRatio);
        if (reduced) renderer.draw(1, 0, true);
      }
      updateProgress();
    }
    function updateProgress() {
      if (!section || disposed) return;
      const bounds = section.getBoundingClientRect();
      const distance = Math.max(1, bounds.height - (surface?.clientHeight ?? window.innerHeight));
      progress = Math.max(0, Math.min(1, -bounds.top / distance));
    }
    function paint(now: number) {
      if (disposed || !visible) return;
      if (reduced) {
        renderer.draw(1, 0, true);
        frame = 0;
        return;
      }
      const interval = window.matchMedia("(pointer: coarse)").matches ? 33 : 25;
      if (now - lastPaint >= interval) {
        renderer.draw(progress, now - started, reduced);
        lastPaint = now;
      }
      frame = requestAnimationFrame(paint);
    }
    function start() {
      if (!frame && visible && !disposed) frame = requestAnimationFrame(paint);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function motionChanged() {
      reduced = preference.matches;
      started = performance.now();
      measure();
      start();
    }

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(surface);
    const visibility = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) start();
      else stop();
    });
    visibility.observe(section);
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", measure);
    preference.addEventListener("change", motionChanged);
    document.fonts.load('600 100px "Playfair Display"').then(() => {
      if (!disposed) measure();
    }).catch(() => {});
    start();
    return () => {
      disposed = true;
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", measure);
      preference.removeEventListener("change", motionChanged);
    };
  }, [siteContent.greeting]);

  return (
    <section className="intro-track" ref={track} aria-labelledby="intro-title">
      <div className="intro-stage" ref={stage}>
        <canvas ref={canvas} className="poppy-canvas" aria-hidden="true" />
        <h1 id="intro-title" className="visually-hidden">{siteContent.greeting}</h1>
      </div>
    </section>
  );
}
