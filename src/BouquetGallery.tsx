import { Bouquet, type BouquetId } from "./Bouquet";
import { bouquets } from "./bouquets";

// Every extracted bouquet, as a 3D copy and a 2D copy. Open the site with ?bouquets to see it.
export function BouquetGallery() {
  return (
    <main className="gallery">
      {(Object.keys(bouquets) as BouquetId[]).map(id => (
        <section key={id} style={{ background: bouquets[id].background }} className={id === "rose" || id === "lavender" ? "gallery-dark" : ""}>
          <h2>{bouquets[id].word}</h2>
          {(["3d", "2d"] as const).map(mode => (
            <figure key={mode}><Bouquet id={id} mode={mode} /><figcaption>{mode.toUpperCase()}</figcaption></figure>
          ))}
        </section>
      ))}
    </main>
  );
}
