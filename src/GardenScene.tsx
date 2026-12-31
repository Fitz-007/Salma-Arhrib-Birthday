import { bouquets } from "./bouquets";
import { todaysFlower, variants } from "./dawnVariants";
import { Heartbeat } from "./Heartbeat";
import { Story } from "./Story";
import "./garden.css";

// Sixth screen: a quiet closing page with today's bouquet. It rises out of the black of the discs.
export function GardenScene() {
  const flower = bouquets[todaysFlower];
  const words = variants[todaysFlower];
  return (
    <section className={`garden dawn--${todaysFlower}`} aria-labelledby="garden-title">
      <div className="garden-page">
        <p className="garden-kicker">1 January 2027</p>
        <h2 id="garden-title" className="garden-title">Happy twentieth, <span>Salma</span></h2>
        <img className="garden-flower" src={flower.image} alt={`A crochet bouquet of ${flower.label.replace("CROCHET ", "").toLowerCase()}`} loading="lazy" />
        <p className="garden-line">{words.tag}</p>
        <p className="garden-sign">{words.sign[0]} {words.sign[1]}</p>
      </div>
      <Story id={todaysFlower} />
      <Heartbeat id={todaysFlower} />
    </section>
  );
}
