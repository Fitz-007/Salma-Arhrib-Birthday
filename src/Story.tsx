import type { ReactNode } from "react";
import type { BouquetId } from "./Bouquet";
import { Moon } from "./Moon";
import "./story.css";

// The day Salma arrived, told in five chapters. Each bouquet has its own mark and its own closing lines.
const voice: Record<BouquetId, { mark: string; lines: [string, string, string, string, string] }> = {
  rose: { mark: "❦", lines: ["The first page of your own story.", "Mondays have been forgiven ever since.", "Even the sky was almost full of you.", "Twenty roses, one for every year.", "And the best chapters are still folded shut."] },
  tulip: { mark: "✿", lines: ["Where the very first shoot came up.", "A week that began by beginning you.", "A soft light for a new arrival.", "Twenty springs, each one a little taller.", "Ready to open again."] },
  daisy: { mark: "❁", lines: ["The first petal of them all.", "The nicest thing a Monday ever did.", "The night kept a lamp on for you.", "Twenty daisies in one long chain.", "Loves you, still and always."] },
  lavender: { mark: "☾", lines: ["A quiet beginning, the best kind.", "The year took one breath, and there you were.", "A patient moon, nearly whole.", "Twenty years, gathered gently.", "There is no rush. Arrive slowly."] },
  sunflower: { mark: "☀", lines: ["The morning the year got brighter.", "Sunrise, week one, day one.", "Even the night shift was shining.", "Twenty summers stored inside you.", "Turn your face to it."] },
  bluebell: { mark: "✧", lines: ["Chapter one, line one.", "Dated, underlined, and never forgotten.", "Noted in the margin: bright moon.", "Twenty pages, all in your hand.", "The next one is blank and yours."] },
};

// January 2007 began on a Monday, so the grid needs no empty boxes.
const january = Array.from({ length: 31 }, (_, n) => n + 1);
const years = Array.from({ length: 20 }, (_, n) => 2007 + n);

export function Story({ id }: { id: BouquetId }) {
  const { mark, lines } = voice[id];
  const chapters: { label: string; title: string; text: string; art: ReactNode }[] = [
    {
      label: "The date", title: "The day it all started",
      text: "Before the photos, the jokes and the favourite songs, there was one date. Everything else about you came after it.",
      art: <p className="story-date"><b>01</b><span>JAN 2007</span><i>{mark}</i></p>,
    },
    {
      label: "A day in the calendar", title: "A Monday, at the start of a new year",
      text: "Your first day arrived on a Monday and opened the very first page of 2007. First day of the week, the month and the year, all at once.",
      art: (
        <div className="story-month" role="img" aria-label="January 2007, with Monday the 1st marked">
          <p>January 2007</p>
          {["M", "T", "W", "T", "F", "S", "S"].map((day, n) => <small key={n}>{day}</small>)}
          {january.map(day => <span key={day}>{day}</span>)}
        </div>
      ),
    },
    {
      label: "The sky that night", title: "A moon two nights from full",
      text: "Look up on your first evening and you would have found a bright, growing moon, almost a whole circle, keeping watch.",
      art: <Moon />,
    },
    {
      label: "Since then", title: "Twenty times around the sun",
      text: "Twenty winters and twenty summers. Friends found, things learned, hard days outlasted. Not one of those years was wasted on you.",
      art: <ol className="story-years">{years.map((year, n) => <li key={year} style={{ opacity: .55 + n / 42 }}><i>{mark}</i>{year}</li>)}</ol>,
    },
    {
      label: "The next page", title: "Friday, 1 January 2027",
      text: "The same date comes round and you turn twenty. A new year and a new decade of you begin on the same morning.",
      art: <p className="story-date story-date--next"><b>20</b><span>YOU</span><i>{mark}</i></p>,
    },
  ];

  return (
    <div className={`story story--${id}`}>
      {chapters.map((chapter, n) => (
        <article key={chapter.label} className="chapter">
          <div className="chapter-art">{chapter.art}</div>
          <div className="chapter-words">
            <p className="chapter-label">{String(n + 1).padStart(2, "0")} / {chapter.label}</p>
            <h3>{chapter.title}</h3>
            <p className="chapter-text">{chapter.text}</p>
            <p className="chapter-line">{lines[n]}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
