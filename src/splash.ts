// Loading screen: hold the page behind a few lines of reading text while the heavy
// assets warm up, then let the visitor step into an already-ready page.
export function initSplash() {
  const el = document.getElementById("splash");
  if (!el) return;
  const bar = el.querySelector<HTMLElement>(".splash-bar i");
  const btn = el.querySelector<HTMLButtonElement>("#splash-enter");

  // Skip the splash on the per-section preview routes and when ?nosplash is set.
  const params = new URLSearchParams(location.search);
  const skip =
    params.has("nosplash") || params.has("bouquets") || params.has("bestie") ||
    params.has("almanac") || params.has("cake") || params.has("field");
  if (skip || !btn) { el.remove(); return; }

  document.documentElement.style.overflow = "hidden";

  const started = performance.now();
  const MIN_MS = 1500;   // never flash by too fast
  const MAX_MS = 9000;   // never trap the visitor if an asset stalls

  // Big things worth warming before she scrolls. The field video is the heaviest,
  // so we only wait for its first frame, not the whole file.
  const images = [
    "/cosmos-earth.webp", "/cake-noflame.webp",
    "/beach-heart.webp", "/beach-crew.webp", "/beach-sand.webp", "/signature.png",
  ];
  const total = images.length + 3; // images + fonts + video + the 3D cosmos
  let done = 0;
  const tick = () => {
    done++;
    if (bar) bar.style.width = Math.min(100, Math.round((done / total) * 100)) + "%";
  };

  const tasks: Promise<unknown>[] = [];
  images.forEach((src) =>
    tasks.push(new Promise<void>((res) => {
      const im = new Image();
      im.onload = im.onerror = () => { tick(); res(); };
      im.src = src;
    })),
  );
  tasks.push(
    (document.fonts?.ready ?? Promise.resolve()).then(() => tick(), () => tick()),
  );
  tasks.push(new Promise<void>((res) => {
    const v = document.createElement("video");
    v.muted = true; v.preload = "auto"; v.src = "/field.mp4";
    let settled = false;
    const fin = () => { if (settled) return; settled = true; tick(); res(); };
    v.addEventListener("loadeddata", fin, { once: true });
    v.addEventListener("error", fin, { once: true });
    setTimeout(fin, 6000);
  }));
  // The 3D cosmos iframe reports "cosmos-ready" once its heavy init is done; wait for
  // it so entering never lands on that ~2s stall. Capped so it can never trap us.
  tasks.push(new Promise<void>((res) => {
    let settled = false;
    const fin = () => { if (settled) return; settled = true; window.removeEventListener("message", onMsg); tick(); res(); };
    const onMsg = (e: MessageEvent) => { if (e?.data && e.data.type === "cosmos-ready") fin(); };
    window.addEventListener("message", onMsg);
    setTimeout(fin, 7000);
  }));

  let entered = false;
  const enter = () => {
    if (entered) return;
    entered = true;
    document.documentElement.style.overflow = "";
    window.scrollTo(0, 0);
    el.classList.add("hide");
    setTimeout(() => el.remove(), 850);
  };

  let readied = false;
  const ready = () => {
    if (readied) return;
    readied = true;
    if (bar) bar.style.width = "100%";
    btn.disabled = false;
    btn.textContent = "Come in";
    el.classList.add("ready");
  };

  btn.addEventListener("click", enter);

  Promise.all(tasks).finally(() => {
    const wait = Math.max(0, MIN_MS - (performance.now() - started));
    setTimeout(ready, wait);
  });
  setTimeout(ready, MAX_MS); // safety net
}
