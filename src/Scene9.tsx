import { useState, useEffect, type ReactNode } from "react";
import { todaysFlower } from "./dawnVariants";
import "./scene9.css";

/* ---- line icons (inherit currentColor) ---- */
const svg = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const IconYarn = () => svg(<>
  <circle cx="12" cy="12" r="8.5" />
  <path d="M5 9.5c3.2 1 7.2 5 8.3 9.3" />
  <path d="M9 3.7c1.8 4.2 6 7.4 11.3 7.9" />
  <path d="M3.8 14.3c4.2 0 8.3 2 9.4 6" />
</>);

const IconPin = () => svg(<>
  <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z" />
  <circle cx="12" cy="10" r="2.6" />
</>);

const IconHouse = () => svg(<>
  <path d="M3.5 11 12 4l8.5 7" />
  <path d="M5.5 10v10h13V10" />
  <path d="M10 20v-6h4v6" />
</>);

const IconNote = () => svg(<>
  <path d="M9 18V6l10-2v12" />
  <circle cx="6.4" cy="18" r="2.6" />
  <circle cx="16.4" cy="16" r="2.6" />
</>);

const IconGift = () => svg(<>
  <rect x="3.5" y="9.5" width="17" height="11" rx="1.4" />
  <path d="M3.5 13.2h17" />
  <path d="M12 9.5v11" />
  <path d="M12 9.5S9.4 4 7 5.3 9.9 9.5 12 9.5z" />
  <path d="M12 9.5s2.6-5.5 5-4.2S14.1 9.5 12 9.5z" />
</>);

const IconHeart = () => svg(<path d="M12 20s-7-4.6-9.2-9A4.8 4.8 0 0 1 12 6.2 4.8 4.8 0 0 1 21.2 11c-2.2 4.4-9.2 9-9.2 9z" />);

/* ---- pixel-art bunny (rendered crisp from a pixel map) ---- */
const BUN = [
  "    ooo  ooo    ",
  "    oPo  oPo    ",
  "    oPo  oPo    ",
  "    oPo  oPo    ",
  "    oWo  oWo    ",
  "   oooooooooo   ",
  "  oWWWWWWWWWWo  ",
  "  oWWWWWWWWWWo  ",
  "  oWWWWWWWWWWo  ",
  "  oWWEWWWWEWWo  ",
  "  oWWWWWWWWWWo  ",
  "  oWBWWMMWWBWo  ",
  "  oWWWWWWWWWWo  ",
  "  oWWWWWWWWWWo  ",
  "  ooWWWWWWWWoo  ",
  "    oooooooo    ",
];
const BUN_COLORS: Record<string, string> = {
  o: "#d1799b", W: "#fffafc", P: "#f4a6c4", E: "#6f4a5a", M: "#d1799b", B: "#f7c0d4",
};
function PixelBunny({ className }: { className?: string }) {
  const rects: ReactNode[] = [];
  BUN.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const fill = BUN_COLORS[row[x]];
      if (fill) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.03} height={1.03} fill={fill} />);
    }
  });
  return (
    <svg className={className} viewBox={`0 0 ${BUN[0].length} ${BUN.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rects}
    </svg>
  );
}

const memories = [
  { icon: <IconYarn />, title: "Our first stitches",
    text: "We started crochet together. Somewhere between the knots and the \u201Cwait, how did you do that?\u201D, we made something much stronger than yarn." },
  { icon: <IconPin />, title: "Our way to school",
    text: "Same route, same two girls. The road never felt long with you next to me. We were always together, and those walks are some of my favourite memories." },
  { icon: <IconHouse />, title: "Part of my family",
    text: "You\u2019ve met all of my family, and they all love you. So you\u2019re not only my best friend. You\u2019re one of us." },
  { icon: <IconNote />, title: "Our song",
    text: "\u201CHobbo Jannah\u201D by Sherine. Every time it plays, it\u2019s ours." },
];

const nn = (i: number) => String(i + 1).padStart(2, "0");

// The six layout treatments for the memories — same text, different arrangements.
function renderMemories(layout: number) {
  switch (layout) {
    case 2: // scrapbook polaroids
      return (
        <div className="scrap">
          {memories.map((m, i) => (
            <article className={`pola pola${i}`} key={m.title}>
              <span className="tape" aria-hidden="true" />
              <span className="pola-ic">{m.icon}</span>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </article>
          ))}
        </div>
      );
    case 3: // bento grid
      return (
        <div className="bento">
          {memories.map((m, i) => (
            <article className={`bento-tile bt${i}`} key={m.title}>
              <span className="bento-ic">{m.icon}</span>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </article>
          ))}
        </div>
      );
    case 4: // alternating split rows
      return (
        <div className="splits">
          {memories.map((m, i) => (
            <article className="split" key={m.title}>
              <span className="split-ic">{m.icon}</span>
              <div className="split-tx">
                <span className="snum">{nn(i)}</span>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </div>
            </article>
          ))}
        </div>
      );
    case 5: // ticket stubs
      return (
        <div className="tickets">
          {memories.map((m, i) => (
            <article className="ticket" key={m.title}>
              <span className="stub">
                {m.icon}
                <b>{nn(i)}</b>
              </span>
              <div className="ticket-body">
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </div>
            </article>
          ))}
        </div>
      );
    case 6: // chat bubbles
      return (
        <div className="chat">
          {memories.map((m) => (
            <div className="bubble-row" key={m.title}>
              <span className="avatar"><PixelBunny className="pixbun pixbun-sm" /></span>
              <div className="bubble">
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </div>
            </div>
          ))}
        </div>
      );
    default: // 1 — stitched thread timeline
      return (
        <div className="stitch">
          {memories.map((m, i) => (
            <div className="knot" key={m.title}>
              <span className="badge">{m.icon}</span>
              <article className="kcard">
                <span className="knum">{nn(i)}</span>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </article>
            </div>
          ))}
        </div>
      );
  }
}

// Each flower theme shows one of the six layouts.
const LAYOUT_BY_FLOWER: Record<string, number> = {
  rose: 1,      // Thread
  tulip: 2,     // Scrapbook
  daisy: 3,     // Bento
  lavender: 4,  // Rows
  sunflower: 5, // Tickets
  bluebell: 6,  // Chat
};

// Ninth screen: a soft, fluffy letter from Salma's bestie, Israa.
export function Scene9({ layout }: { layout?: number } = {}) {
  const [open, setOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [secretOpen, setSecretOpen] = useState(false);
  const active = layout ?? LAYOUT_BY_FLOWER[todaysFlower] ?? 1;

  // Close the secret spot on Escape, and lock background scroll while it's open.
  useEffect(() => {
    if (!secretOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSecretOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [secretOpen]);

  return (
    <section className={`bestie bestie--${todaysFlower}`} data-layout={active} aria-labelledby="bestie-title">
      <div className="bestie-sky" aria-hidden="true">
        <span className="float f1"><IconHeart /></span>
        <span className="float f2"><IconYarn /></span>
        <span className="float f3"><IconHeart /></span>
        <span className="float f4"><PixelBunny className="pixbun pixbun-sm" /></span>
      </div>

      <div className="bestie-wrap">
        <header className="bestie-hero">
          <p className="hero-from">from</p>
          <p className="hero-name">Israa</p>
          <button
            type="button"
            className="hero-badge"
            aria-haspopup="dialog"
            aria-expanded={secretOpen}
            aria-label="A little secret — tap the bunny"
            onClick={() => setSecretOpen(true)}
          >
            <PixelBunny className="pixbun" />
            <span className="badge-hint" aria-hidden="true">tap me</span>
          </button>
          <p className="hero-tag">a note just for you</p>
          <h2 id="bestie-title" className="bestie-title">Happy 20th, bestie</h2>
          <p className="bestie-sub">Twenty years of you. Here&rsquo;s a little bit of us.</p>
        </header>

        {renderMemories(active)}

        <section className="letter-station" aria-label="A letter for you">
          <button
            type="button"
            className="letter-trigger"
            aria-expanded={letterOpen}
            aria-controls="birthday-letter"
            onClick={() => setLetterOpen(value => !value)}
          >
            <span className="letter-stage" data-open={letterOpen} aria-hidden="true">
              <span className="letter-tilt">
                <span className="letter-back" />
                <span className="letter-preview">
                  <span className="preview-greeting">For you</span>
                  <span className="preview-rule" />
                  <span className="preview-rule" />
                  <span className="preview-rule" />
                </span>
                <span className="letter-front">
                  <svg viewBox="0 0 420 220" preserveAspectRatio="none">
                    <path d="M2 2 210 132 418 2M2 218 210 100 418 218" />
                    <path className="envelope-stitch" d="M10 12 210 139 410 12M10 209 210 112 410 209" />
                  </svg>
                </span>
                <span className="letter-flap" />
                <span className="letter-seal"><IconHeart /></span>
              </span>
            </span>
            <span className="letter-action">{letterOpen ? "Close the letter" : "Open your letter"}</span>
          </button>
          <article id="birthday-letter" className="letter-paper" hidden={!letterOpen}>
            <h3>A letter for you</h3>
          <div className="letter-body">
            <p>My dearest bestie,</p>
            <p>
              You&rsquo;re twenty today, and I keep thinking about all the
              ordinary days that turned into my favourite ones. The walks to
              school. The crochet we were both just starting to figure out. The
              talks about everything and nothing. I didn&rsquo;t know then that I
              was collecting memories. I was just happy you were there.
            </p>
            <p>
              You didn&rsquo;t only become part of my days, you became part of my
              home. My family has seen you, known you and loved you, and I
              understand exactly why. You&rsquo;re easy to love.
            </p>
            <p>
              Thank you for being beside me while we were growing up. Life may
              give us new roads and busier days, but I want you to know that
              there will always be a place for you next to me.
            </p>
            <p>
              I wish you a year that is gentle with you, dreams that come closer,
              and the courage to believe you deserve every good thing. And when
              you doubt yourself, come find me. I&rsquo;ll remind you who you are.
            </p>
            <p>Happy 20th birthday. I&rsquo;m so grateful it&rsquo;s you.</p>
            <p className="sign">
              With all my love,
              <br />
              your best friend
            </p>
            <img className="letter-sign" src="/israa-signature.svg" alt="Israa, signed" />
          </div>
          </article>
        </section>

        <p className="lastthing">
          I hope your twenties are as sweet and soft as your favourite bunnies.
          I love you.
        </p>

        <div className="wish">
          {!open ? (
            <button className="wishbtn" onClick={() => setOpen(true)}>
              <span className="wishbtn-ic"><IconGift /></span>
              Open your birthday wish
            </button>
          ) : (
            <p className="wishmsg" role="status">
              <span className="wishmsg-ics">
                <PixelBunny className="pixbun pixbun-sm" />
                <IconHeart />
              </span>
              Happy birthday! Here&rsquo;s to many more years together.
            </p>
          )}
        </div>
      </div>

      {secretOpen && (
        <div
          className="secret"
          role="dialog"
          aria-modal="true"
          aria-labelledby="secret-title"
          onClick={() => setSecretOpen(false)}
        >
          <div className="secret-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="secret-x"
              aria-label="Close the secret"
              onClick={() => setSecretOpen(false)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>

            <div className="secret-sea" aria-hidden="true">
              <span className="s-wave w1" /><span className="s-wave w2" /><span className="s-wave w3" />
            </div>

            <p className="secret-kicker">a secret spot &middot; only you found it</p>
            <h3 id="secret-title" className="secret-title">Our little piece of the sea</h3>
            <p className="secret-intro">
              Israa tucked this away just for you &mdash; the first time we sat
              on the beach together, with the sea in front of us and nobody
              around. She said one of these had to be hidden, like a little
              mystery. So here it is.
            </p>

            <figure className="secret-photo p-heart">
              <img src="/beach-heart.webp" alt="Two hands making a heart over the sea" loading="lazy" />
              <figcaption>a heart, held over the waves <span aria-hidden="true">🤍</span></figcaption>
            </figure>

            <figure className="secret-photo p-sand">
              <img src="/beach-sand.webp" alt="&ldquo;Salma &hearts; Israa&rdquo; written in the sand" loading="lazy" />
              <figcaption>written in the sand, before the tide could reach it</figcaption>
            </figure>

            <figure className="secret-photo p-crew">
              <img src="/beach-crew.webp" alt="A sunny selfie of the whole group of friends, smiling together" loading="lazy" />
              <figcaption>and all of us, together <span aria-hidden="true">✌️</span></figcaption>
            </figure>

            <figure className="secret-photo p-draw">
              <img src="/israa-bunny.png" alt="A little bunny Israa sketched, with a tiny bee and the word Bunnbee" loading="lazy" />
              <figcaption>a little bunny you kept drawing while we studied &mdash; too tired to stop <span aria-hidden="true">🐰</span><br /><span className="draw-date">31&middot;12&middot;2026</span></figcaption>
            </figure>

            <blockquote className="secret-note">
              <p>
                Happy birthday to my favourite beach buddy, music partner, and
                professional taxi hunter who somehow <em>never</em> finds a taxi
                &mdash; especially on the way to school. <span aria-hidden="true">😭💗</span>
              </p>
              <p>
                I&rsquo;ll forever cherish our little beach moments: sitting
                there with the sea in front of us, barely anyone around, just
                admiring the view and listening to our songs. Somehow, doing
                absolutely nothing with you becomes one of my favourite
                memories. <span aria-hidden="true">🌊🎧</span>
              </p>
              <p>
                And let&rsquo;s never forget that legendary man who told us
                &ldquo;<span dir="rtl" lang="ar">مغاادييش تمم</span>&rdquo; because
                even the universe had given up on our taxi adventures. HHHHH
                <span aria-hidden="true"> 😭</span>
              </p>
              <p>
                Here&rsquo;s to more sunsets, shared songs, failed taxi missions,
                and memories we&rsquo;ll laugh about for years. Love you
                endlessly, birthday girl. Never stop being you.
                <span aria-hidden="true"> 🥹💕</span>
              </p>
            </blockquote>

            <p className="secret-sign">
              <PixelBunny className="pixbun pixbun-sm" />
              with all my love, Israa
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
