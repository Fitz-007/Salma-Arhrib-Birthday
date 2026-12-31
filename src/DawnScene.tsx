import { Bouquet } from "./Bouquet";
import { bouquets } from "./bouquets";
import { todaysFlower, variants } from "./dawnVariants";
import "./dawn.css";

export function DawnScene() {
  const id = todaysFlower;
  const { kicker, intro, caps, script, tag, chapter, sign } = variants[id];
  return (
    <section className={`dawn dawn--${id}`} aria-labelledby="dawn-title">
      <div className="dawn-page">
        <div className="dawn-letter">
          <p className="dawn-kicker">{kicker}</p>
          <p className="dawn-text dawn-intro">{intro[0]}<br />{intro[1]}</p>
          <h2 id="dawn-title" className="lockup">
            <span className="lockup-caps">{caps}</span>
            <span className="lockup-script">{script}<span className="lockup-star" aria-hidden="true">✧</span></span>
          </h2>
          <p className="dawn-text dawn-tag">{tag}</p>
          <p className="dawn-kicker dawn-chapter">{chapter}<br /><time dateTime="2027-01-01">01 January 2027</time></p>
          <p className="dawn-sign">{sign[0]}<br />{sign[1]}</p>
        </div>
        <figure className="bouquet">
          <span className="bouquet-word" aria-hidden="true">{bouquets[id].word}</span>
          <Bouquet id={id} mode="3d" />
        </figure>
      </div>
    </section>
  );
}
