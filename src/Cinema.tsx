import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { BouquetId } from "./Bouquet";
import { todaysFlower } from "./dawnVariants";
import { movies, type Movie } from "./movies";
import { FilmPlayer } from "./FilmPlayer";
import "./cinema.css";
import "./film-page.css";

const art = import.meta.glob("./assets/cinema/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const picture = (name: string) => art[`./assets/cinema/${name}.webp`];

// Which side the bucket settles on, and what each flower's cinema says.
const show: Record<BouquetId, { side: -1 | 1; kicker: string; title: string; text: string }> = {
  rose: { side: -1, kicker: "Lights down", title: "Tonight, the red seat is yours.", text: "No alarms, no plans, no sharing the popcorn unless you want to. Pick a story and stay a while." },
  tulip: { side: 1, kicker: "A soft evening in", title: "Curl up. The film can wait for you.", text: "Blanket first, snacks second, then whichever of these your heart leans towards." },
  daisy: { side: -1, kicker: "Matinee for one", title: "Pick one. Loves you either way.", text: "A sunny kind of afternoon: something to laugh at, something to hold your breath for." },
  lavender: { side: 1, kicker: "The late show", title: "Hush now, it’s starting.", text: "For the quiet night after a loud day. Let somebody else be the main character for two hours." },
  sunflower: { side: -1, kicker: "Golden hour screening", title: "You bring the sunshine, I’ll bring the popcorn.", text: "Two favourites, warm and ready. The best seat in the house has your name on it." },
  bluebell: { side: 1, kicker: "Chapter: movie night", title: "Some stories are better watched.", text: "Turn the page to the screen. Choose one and I’ll save you the middle seat." },
};

// Where each piece lands after the splash: [across, up] as a share of the bucket's width, size, turn.
const kernels = [[-60, -34, 20, -70], [-34, -66, 23, 40], [4, -74, 19, -30], [40, -60, 24, 80], [64, -30, 20, -50], [-70, -4, 17, 110], [72, 2, 18, -95], [-18, -50, 15, 150], [24, -44, 16, -140]];
const blooms = [[-52, -56, 21, 35], [18, -62, 17, -45], [56, -50, 19, 60], [-68, -22, 16, -20], [70, -18, 15, 25]];

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

export function Cinema() {
  const id = todaysFlower, say = show[id];
  const section = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<Movie | null>(null);
  const flights = useRef<Animation[]>([]);

  // Scroll: the bucket rises, bursts, then steps aside for the words and films.
  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const el = section.current!, box = el.getBoundingClientRect(), track = box.height - innerHeight;
      const p = track > 0 ? clamp(-box.top / track) : 1;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.style.setProperty("--rise", String(still ? 1 : smooth(clamp((innerHeight - box.top) / innerHeight * .55 + p * 2))));
      el.style.setProperty("--burst", String(still ? 1 : smooth(clamp((p - .12) / .34))));
      const aside = still ? 1 : smooth(clamp((p - .52) / .3));
      el.style.setProperty("--aside", String(aside));
      el.classList.toggle("cinema--ready", aside > .6);
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", schedule); removeEventListener("resize", schedule); };
  }, []);

  // The chosen poster walks to the middle while the rest leaves, then grows into its page.
  async function choose(movie: Movie, event: MouseEvent<HTMLButtonElement>) {
    if (picked) return;
    const poster = event.currentTarget, box = poster.getBoundingClientRect();
    setPicked(movie.id);
    document.documentElement.style.overflow = "hidden";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = innerWidth / 2 - (box.left + box.width / 2), y = innerHeight / 2 - (box.top + box.height / 2);
    const middle = `translate(${x}px, ${y}px) scale(${Math.min(innerHeight * .72 / box.height, innerWidth * .8 / box.width)})`;
    const full = `translate(${x}px, ${y}px) scale(${Math.max(innerWidth / box.width, innerHeight / box.height) * 1.15})`;
    const walk = poster.animate([{ transform: "none" }, { transform: middle }], { duration: still ? 1 : 750, easing: "cubic-bezier(.65, 0, .2, 1)", fill: "forwards" });
    flights.current = [walk];
    await walk.finished.catch(() => {});
    const zoom = poster.animate([{ transform: middle, opacity: 1 }, { transform: full, opacity: 0 }], { duration: still ? 1 : 650, delay: still ? 0 : 200, easing: "cubic-bezier(.6, 0, .9, .6)", fill: "forwards" });
    flights.current.push(zoom);
    await zoom.finished.catch(() => {});
    setOpen(movie);
  }

  function close() {
    setOpen(null);
    setPicked(null);
    flights.current.forEach(flight => flight.cancel());
    document.documentElement.style.overflow = "";
  }

  return (
    <section ref={section} className={`cinema cinema--${id}${picked ? " cinema--picking" : ""}`} style={{ "--side": say.side } as CSSProperties} aria-labelledby="cinema-title">
      <div className="cinema-stage">
        <div className="bucket">
          <img className="bucket-body" src={picture(`bucket-${id}`)} alt="A crochet bucket full of popcorn" />
          {kernels.map(([x, y, size, turn], n) => (
            <img key={n} className="piece" src={picture(`kernel-${n % 6}`)} alt="" style={{ "--x": x, "--y": y, "--size": size, "--turn": turn, "--n": n } as CSSProperties} />
          ))}
          {blooms.map(([x, y, size, turn], n) => (
            <img key={n} className="piece piece--bloom" src={picture(`bit-${id}`)} alt="" style={{ "--x": x, "--y": y, "--size": size, "--turn": turn, "--n": n + 3 } as CSSProperties} />
          ))}
        </div>
        <div className="programme">
          <p className="programme-kicker">{say.kicker}</p>
          <h2 id="cinema-title">{say.title}</h2>
          <p className="programme-text">{say.text}</p>
          <ul>
            {movies.map(movie => (
              <li key={movie.id}>
                <button type="button" className={picked === movie.id ? "poster poster--picked" : "poster"} onClick={event => choose(movie, event)} aria-label={`Open ${movie.title}`}>
                  <img src={`/movies/${movie.id}-poster.webp`} alt="" loading="lazy" />
                </button>
                <span>{movie.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {open && <FilmPage id={id} movie={open} onSwitch={setOpen} onClose={close} />}
    </section>
  );
}

// How each flower dresses the film page.
const house: Record<BouquetId, { name: string; pick: string; note: string }> = {
  rose: { name: "The Red Room", pick: "Picked for the red seat", note: "Saved with a rose on it, so you know it’s yours." },
  tulip: { name: "The Blush Lounge", pick: "Picked for a soft evening", note: "Press play when the blanket is just right." },
  daisy: { name: "The Daisy Matinee", pick: "Picked for a sunny afternoon", note: "Loves you through the opening credits and after them." },
  lavender: { name: "The Late Show", pick: "Picked for a quiet night", note: "Lights low, voice low, nowhere you need to be." },
  sunflower: { name: "Golden Hour Pictures", pick: "Picked to keep you shining", note: "Warm popcorn, warm story, warm you." },
  bluebell: { name: "The Story House", pick: "Picked for your next chapter", note: "Dog-ear this one. You may want to come back." },
};

// A full-screen page for one film, laid out like a streaming service and dressed in the day's flower.
// The trailer only starts downloading once this is on screen.
function FilmPage({ id, movie, onSwitch, onClose }: { id: BouquetId; movie: Movie; onSwitch: (movie: Movie) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const style = house[id];
  useEffect(() => { const el = dialog.current!; if (!el.open) el.showModal(); }, []);
  useEffect(() => { dialog.current!.scrollTo(0, 0); }, [movie.id]);
  const jump = (to: string) => dialog.current!.querySelector(to)?.scrollIntoView({ behavior: "smooth" });
  const bloom = <img className="film-bloom" src={picture(`bit-${id}`)} alt="" />;
  return (
    <dialog ref={dialog} className={`film film--${id}`} aria-labelledby="film-title" onCancel={event => { event.preventDefault(); onClose(); }}>
      <img className="film-backdrop" src={`/movies/${movie.id}.jpg`} alt="" />
      <header className="film-top">
        <p className="film-brand">{bloom}{style.name}</p>
        <nav aria-label="On this page">
          <button type="button" onClick={() => jump(".film-hero")}>Trailer</button>
          <button type="button" onClick={() => jump(".film-about")}>Details</button>
          <button type="button" onClick={() => jump(".film-more")}>More to watch</button>
        </nav>
        <button type="button" className="film-back" onClick={onClose}>← Back</button>
      </header>
      <div className="film-hero">
        <FilmPlayer key={movie.id} src={`/movies/${movie.id}.mp4`} poster={`/movies/${movie.id}.jpg`} title={movie.title} />
        <div className="film-card">
          <p>{style.pick}</p>
          <h2 id="film-title">{movie.title}</h2>
        </div>
      </div>
      <section className="film-about film-panel film-summary">
        <div>
          <h3>{movie.title}</h3>
          <p className="film-meta">{movie.meta.map(item => <span key={item}>{item}</span>)}</p>
          <p className="film-tagline">{movie.tagline}</p>
          <p>{movie.story}</p>
        </div>
        <div className="film-side">
          <p><b>Starring:</b> {movie.starring}</p>
          <p className="film-note">{bloom}{style.note}</p>
        </div>
      </section>
      <h3 className="film-heading">{bloom}More details</h3>
      <div className="film-details">
        {movie.details.map((card, n) => (
          <dl key={n} className="film-panel">{card.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.text}</dd></div>)}</dl>
        ))}
      </div>
      <h3 className="film-heading">{bloom}More to watch</h3>
      <ul className="film-more">
        {movies.filter(other => other.id !== movie.id).map(other => (
          <li key={other.id}>
            <button type="button" onClick={() => onSwitch(other)}>
              <img src={`/movies/${other.id}.jpg`} alt="" loading="lazy" />
              <span><b>{other.title}</b>{other.meta.join(" · ")}</span>
            </button>
          </li>
        ))}
      </ul>
      <footer className="film-end"><img src={picture(`bucket-${id}`)} alt="" />Enjoy the show, Salma.</footer>
    </dialog>
  );
}
