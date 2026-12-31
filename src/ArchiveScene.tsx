import { useEffect, useRef, useState } from "react";
import { todaysFlower } from "./dawnVariants";
import "./archive.css";

// Fresh each page load, so edits to the archive are never served from a stale cache.
const BUST = Date.now();

// Eighth screen: the VHS film archive, shown exactly as written in public/vhs-archive.html.
export function ArchiveScene() {
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const savedScroll = useRef(0);
  const everOpened = useRef(false);

  // The poem/book sheet lives inside the iframe, so on its own it only covers the archive's slice.
  // When it opens, lift the iframe to cover the whole viewport (nothing behind shows through) and
  // lock the page scroll. The scroll position is captured here, the instant the sheet opens —
  // before the iframe goes fixed and the browser clamps the scroll — so it can be restored exactly.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data === "archive-detail-open") {
        savedScroll.current = window.scrollY;
        everOpened.current = true;
        setDetailOpen(true);
      } else if (e.data === "archive-detail-close") {
        setDetailOpen(false);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
  useEffect(() => {
    document.body.style.overflow = detailOpen ? "hidden" : "";
    if (!detailOpen && everOpened.current) {
      // Once the iframe is back in normal flow, return the page to where it was.
      requestAnimationFrame(() => window.scrollTo(0, savedScroll.current));
    }
    return () => { document.body.style.overflow = ""; };
  }, [detailOpen]);

  // Loaded only once you are close to it.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); watcher.disconnect(); }
    }, { rootMargin: "100% 0px" });
    watcher.observe(section.current!);
    return () => watcher.disconnect();
  }, []);

  // The shelf's 3D layout is measured from the iframe's own viewport. On a lazy-mounted iframe that
  // size can still be settling on first paint, so the tapes stay hidden until something nudges a
  // re-measure — which is why a manual window resize "loaded" it. Fire that nudge ourselves, a few
  // times after load, so the shelf comes up on its own.
  function kickResize(frame: HTMLIFrameElement) {
    const fire = () => { try { frame.contentWindow?.dispatchEvent(new Event("resize")); } catch { /* cross-doc timing */ } };
    [80, 300, 700, 1400].forEach(t => setTimeout(fire, t));
  }

  // The wheel spins the tapes while the pointer is on the shelf; above or below it, it scrolls the
  // page as usual. While a poem/book sheet is open, do NOT hold the wheel — the sheet has its own
  // scrollable content, and blocking the wheel there stopped long poems from scrolling.
  function holdWheelOnShelf(frame: HTMLIFrameElement) {
    const doc = frame.contentDocument;
    doc?.addEventListener("wheel", event => {
      const open = doc.getElementById("detail")?.classList.contains("show");
      if (open) return;
      const shelf = doc.getElementById("shelf")?.getBoundingClientRect();
      if (shelf && event.clientY > shelf.top && event.clientY < shelf.bottom) event.preventDefault();
    }, { passive: false });
  }

  return (
    <section ref={section} className={`archive archive--${todaysFlower}${detailOpen ? " detail-open" : ""}`} aria-label="Film archive">
      <div className="archive-fade" aria-hidden="true" />
      {near
        ? <iframe src={`/vhs-archive.html?flower=${todaysFlower}&v=${BUST}`} title="VHS film archive" onLoad={event => holdWheelOnShelf(event.currentTarget)} />
        : <div className="archive-wait" />}
    </section>
  );
}
