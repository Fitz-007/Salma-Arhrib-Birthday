import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BouquetGallery } from "./BouquetGallery";
import { BirthdayIntro } from "./BirthdayIntro";
import { CosmosScene } from "./CosmosScene";
import { DawnScene } from "./DawnScene";
import { Almanac } from "./Almanac";
import { DaysScene } from "./DaysScene";
import { DiscScene } from "./DiscScene";
import { GardenScene } from "./GardenScene";
import { Cinema } from "./Cinema";
import { ArchiveScene } from "./ArchiveScene";
import { Scene9 } from "./Scene9";
import { CakeScene } from "./CakeScene";
import { FieldScene } from "./FieldScene";
import { initSplash } from "./splash";
import { NotifyButton } from "./NotifyButton";
import "./style.css";

function App() {
  const params = new URLSearchParams(location.search);
  if (params.has("bouquets")) return <BouquetGallery />;
  // Quick preview of screen 9 on its own: /?bestie (theme-bound) or /?bestie&layout=1..6
  if (params.has("bestie")) return <Scene9 layout={params.get("layout") ? Number(params.get("layout")) : undefined} />;
  if (params.has("almanac")) return <Almanac />;
  if (params.has("cake")) return <CakeScene />;
  if (params.has("field")) return <FieldScene />;
  return (
    <main className="studio">
      <BirthdayIntro />
      <CosmosScene />
      <DawnScene />
      <Almanac />
      <DaysScene />
      <DiscScene />
      <GardenScene />
      <Cinema />
      <ArchiveScene />
      <Scene9 />
      <CakeScene />
      <FieldScene />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /><NotifyButton /></StrictMode>);
initSplash();

// Keep the page unselectable: block Ctrl/Cmd+A (select all).
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.key === "a" || e.key === "A")) e.preventDefault();
});
// No dragging images or anything else off the page (no drag-ghost).
window.addEventListener("dragstart", (e) => e.preventDefault());

// Register the service worker so the site can be installed as an app and opens
// instantly (and offline) on repeat visits. Only in built output (never during
// dev, where it would fight Vite's hot reload) and only in a secure context.
if ("serviceWorker" in navigator && import.meta.env.PROD && window.isSecureContext) {
  window.addEventListener("load", async () => {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");

      // Auto-update: when a newly installed service worker takes control,
      // reload once so the phone shows the latest deploy straight away.
      // (Skip on the very first install, when there was no controller yet.)
      const hadController = !!navigator.serviceWorker.controller;
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || reloading) return;
        reloading = true;
        window.location.reload();
      });

      // Check for a new version every time the app is opened or brought back
      // to the foreground — this is what keeps the installed Android app current.
      const check = () => { reg.update().catch(() => {}); };
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
      check();
    } catch { /* non-fatal */ }
  });
}
