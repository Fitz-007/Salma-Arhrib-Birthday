import { useRef, useEffect, useState } from "react";
import { todaysFlower, variants } from "./dawnVariants";
import "./field.css";

// Twelfth screen: a field of flowers. The video is pinned for the whole section;
// first a short sequence of lines cross-fades over it, then a letter flows up over
// the same still background — no card, no borders.
const STEP_COUNT = 3;

// Salma's birthday letter, kept word for word.
const LETTER: string[] = [
  "Before going through any other word of my letter I would love to start by appreciating your loveliest day with the word HAPPY BIRTHDAY and HAPPY 20th TO YOU 🎉🎉🎉",
  "Been ages day after day month after month year after year until you become who you are now ... A strong caring reasonable wise and bearable woman ... Today you turn the page to a new chapter of your life and a new year full of success, love and a lot of goodies.",
  "Even if we weren't that close to each other the previous year but i can honestly say that i regret not knowing a gem like you then... Being with you gives a lot of comfort making your friends happy just by seeing you so you are not like anyone you are a very special person to me and i believe in others also.",
  "I know you don't feel comfy by keeping talking a lot and i fully understand this but i just want you to know that is the best part of my day talking to my only beloved friend before you become a lover.",
  "And I promise you that I will always treat you as a sister by blood then as a close best friend and then keep the feelings away and sorry to say that but i will make sure to change your idea about there is no pure friendship and i will be by Allah willing the one who proves it for you and never were my feelings an obstacle for you.",
  "And from your brother, your friend and your biggest supporter i wish you to age until your 100yo with all the world's kindness and happiness to achieve your dreams and succeed in your goals... Here to a 100 years full of Allah's love and surrounded by all sorts of good things and wonderful bright moments for the little ones to the biggest events in your life.",
  "You will always find me and you can always feel free and safe to reach me whenever you find life hard or mean to you whenever you get into weird situations and whenever you had a bad day you can always open up and free your lovely white heart on me and you know for sure i won't never betray you and i will keep everything between us just between us nothing out even on my soul and i hope i gained more trust and i become more comfy to deal with.",
  "And here to a bright future let's cheers 🥂 you are the star of the night the bright in the sky and the queen of the world today let you be yourself without any restrictions.",
  "And to end up my letter I want YOU to know that I loved you and love you and will be with you as a brother friend and a life story sharing guy and a supporter and I want you to know at the same time that I am grateful to fate to know you and thank you for every moment because I learnt a lot because of you.",
];

export function FieldScene() {
  const v = variants[todaysFlower];
  const sectionRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [idx, setIdx] = useState(0);

  const steps: { kicker?: string; title: string[]; sub?: string[] }[] = [
    { kicker: "one last thing", title: ["A whole field,", "just for you."] },
    { title: ["Every flower here", "is a quiet thank-you,"], sub: ["for being exactly you."] },
    { title: ["and here —", "a letter."], sub: ["keep scrolling, slowly."] },
  ];

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) { vid.muted = true; vid.play().catch(() => {}); }

    const intro = introRef.current;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!intro) return;
      const total = intro.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -intro.getBoundingClientRect().top / total)) : 0;
      setIdx(Math.min(STEP_COUNT - 1, Math.floor(p * STEP_COUNT * 0.999)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    // Reveal each letter line as it scrolls into view.
    const io = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.2, rootMargin: "0px 0px -12% 0px" },
    );
    sectionRef.current?.querySelectorAll(".reveal").forEach(el => io.observe(el));

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return (
    <section ref={sectionRef} className="field" aria-label="A field of flowers, and a letter for Salma">
      {/* pinned background: stays put for the whole section */}
      <div className="field-bg" aria-hidden="true">
        <video ref={videoRef} className="field-video" autoPlay muted loop playsInline preload="auto" src="/field.mp4" />
        <div className="field-veil" />
        <div className={`field-seam${idx === 0 ? " show" : ""}`} />
      </div>

      <div className="field-stack">
        {/* the short cross-fading intro lines */}
        <div ref={introRef} className="field-intro" style={{ height: `${STEP_COUNT * 100}svh` }}>
          <div className="field-intro-pin">
            {steps.map((s, i) => (
              <div key={i} className={`field-step${i === idx ? " on" : ""}`} aria-hidden={i === idx ? undefined : true}>
                {s.kicker && <p className="field-kicker">{s.kicker}</p>}
                <h2 className="field-title">{s.title.map((ln, j) => <span key={j}>{ln}</span>)}</h2>
                {s.sub && <p className="field-sign">{s.sub.map((ln, j) => <span key={j}>{ln}</span>)}</p>}
              </div>
            ))}
            <div className={`field-dots${idx === STEP_COUNT - 1 ? " done" : ""}`} aria-hidden="true">
              {steps.map((_, i) => <i key={i} className={i === idx ? "on" : ""} />)}
            </div>
          </div>
        </div>

        {/* the letter — flows up over the still field, no borders */}
        <div className="field-letter">
          <div className="letter-scrim" aria-hidden="true" />
          <article className="letter">
            <p className="letter-greet reveal">To the sweetest cutest and loveliest Queen that I know</p>
            {LETTER.map((t, i) => <p key={i} className="letter-p reveal">{t}</p>)}
            <p className="letter-sign reveal">
              <span>With all my love</span>
              <img className="letter-sig" src="/signature.png" alt="Mohammed Talbani" />
            </p>
            <p className="letter-heart reveal" aria-hidden="true">🤍</p>
          </article>
        </div>

        {/* contacts — how to reach us, over the same still field */}
        <div className="field-contacts">
          <div className="letter-scrim" aria-hidden="true" />
          <div className="contacts">
            <p className="contacts-kicker reveal">stay close</p>
            <h3 className="contacts-title reveal">You can always reach us</h3>
            <div className="contacts-grid">
              <div className="contact-card reveal">
                <p className="contact-name">Israa Belaktib</p>
                <a className="contact-line" href="tel:+212750046616">+212 750-046616</a>
                <a className="contact-line" href="https://www.instagram.com/secret_bloomi/" target="_blank" rel="noopener noreferrer">@secret_bloomi</a>
              </div>
              <div className="contact-card reveal">
                <p className="contact-name">Mohammed Talbani</p>
                <a className="contact-line" href="tel:+212625951715">+212 625-951715</a>
                <a className="contact-line" href="tel:+212723399183">+212 723-399183</a>
                <a className="contact-line" href="tel:+212647945860">+212 647-945860</a>
                <a className="contact-line" href="https://www.instagram.com/lv.a_911/" target="_blank" rel="noopener noreferrer">@lv.a_911</a>
                <a className="contact-line" href="https://www.instagram.com/fadfwile9/" target="_blank" rel="noopener noreferrer">@fadfwile9</a>
                <a className="contact-line" href="mailto:mohammed.talbani.cs@gmail.com">mohammed.talbani.cs@gmail.com</a>
                <a className="contact-line" href="mailto:m.talbani0481@uca.ac.ma">m.talbani0481@uca.ac.ma</a>
                <a className="contact-line" href="mailto:talbanimohammed007@gmail.com">talbanimohammed007@gmail.com</a>
                <a className="contact-line" href="mailto:moewhatsapp.backup@gmail.com">moewhatsapp.backup@gmail.com</a>
                <a className="contact-line" href="mailto:talbanimohammed.inv@gmail.com">talbanimohammed.inv@gmail.com</a>
                <a className="contact-line" href="mailto:talbanimohammed.study@gmail.com">talbanimohammed.study@gmail.com</a>
                <a className="contact-line" href="mailto:tangtangsahur20@gmail.com">tangtangsahur20@gmail.com</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
