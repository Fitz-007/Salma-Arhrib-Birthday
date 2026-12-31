import { useEffect, useRef, useState } from "react";
import { bouquets } from "./bouquets";
import { drawPiece, drawRibbon, movePieces, splash, type Piece } from "./flowerEffects";
import { createRelief } from "./relief";

export type BouquetId = keyof typeof bouquets;

const PETALS: Record<BouquetId, string[]> = {
  rose: ["#c4163c", "#e68a9c", "#9d0f2e"], tulip: ["#ec8fa4", "#f4b6c2", "#dd6f8a"], daisy: ["#f6efdd", "#fffaf0", "#f2b705"],
  lavender: ["#8d6fc4", "#b59be0", "#6a4fa3"], sunflower: ["#f2b100", "#ffcd2e", "#e08a00"], bluebell: ["#5d7fd6", "#8aa6ec", "#3f5fb5"],
};

export function Bouquet({ id, mode }: { id: BouquetId; mode: "2d" | "3d" }) {
  const box = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const model = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const [solid, setSolid] = useState(false);
  const { image, yarn, word } = bouquets[id];

  useEffect(() => {
    const host = box.current!, img = picture.current!, under = back.current!, over = front.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let turn: ReturnType<typeof createRelief> = null;
    let pieces: Piece[] = [];
    let frame = 0, last = 0, pointerX = 0, pointerY = 0, yaw = 0, pitch = 0, disposed = false;

    function paint(now: number) {
      const seconds = Math.min(.05, (now - (last || now)) / 1000);
      last = now;
      const time = still ? 0 : now / 1000;
      const width = host.clientWidth, height = host.clientHeight, ratio = Math.min(2, window.devicePixelRatio);
      if (turn) {
        yaw += ((still ? 0 : Math.sin(time * .7) * .28) + pointerX * .35 - yaw) * .08;
        pitch += (pointerY * .16 - pitch) * .08;
        turn(yaw, pitch, Math.round(width * ratio), Math.round(height * ratio));
      }
      movePieces(pieces, PETALS[id], seconds);
      for (const [canvas, isFront] of [[under, false], [over, true]] as const) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
          canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
        }
        const context = canvas.getContext("2d")!;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, w, h);
        context.translate((w - width) / 2, (h - height) / 2);
        for (const p of pieces) if ((p.z >= 0) === isFront) drawPiece(context, p, width, height);
        drawRibbon(context, width, height, time, yarn, isFront);
      }
      if (!still) frame = requestAnimationFrame(paint);
    }
    // The splash replays each time the bouquet scrolls into view.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!entry.isIntersecting) return;
      pieces = still ? [] : splash(PETALS[id]);
      frame = requestAnimationFrame(paint);
    }, { threshold: .25 });
    function follow(event: PointerEvent) {
      const bounds = host.getBoundingClientRect();
      pointerX = Math.max(-1, Math.min(1, (event.clientX - bounds.left - bounds.width / 2) / bounds.width));
      pointerY = Math.max(-1, Math.min(1, (event.clientY - bounds.top - bounds.height / 2) / bounds.height));
    }
    img.decode().then(() => {
      if (disposed) return;
      if (mode === "3d") turn = createRelief(model.current!, img);
      setSolid(Boolean(turn));
      watcher.observe(host);
    }).catch(() => {});
    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("pointermove", follow);
    };
  }, [id, mode, yarn]);

  return (
    <div className="flowers" ref={box}>
      <canvas ref={back} className="flowers-effect" aria-hidden="true" />
      <img ref={picture} src={image} alt={`A crochet bouquet: ${word}`} style={{ opacity: solid ? 0 : 1 }} />
      {mode === "3d" && <canvas ref={model} className="flowers-model" aria-hidden="true" />}
      <canvas ref={front} className="flowers-effect" aria-hidden="true" />
    </div>
  );
}
