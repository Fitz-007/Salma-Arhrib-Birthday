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

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
initSplash();
