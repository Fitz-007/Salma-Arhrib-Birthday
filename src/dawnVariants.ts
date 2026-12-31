import type { BouquetId } from "./Bouquet";

// One third screen per bouquet. Colours and layout for each live under .dawn--<id> in dawn.css.
export const variants: Record<BouquetId, { kicker: string; intro: [string, string]; caps: string; script: string; tag: string; chapter: string; sign: [string, string] }> = {
  daisy: {
    kicker: "✳ A day that belongs to you",
    intro: ["Some days deserve more than a simple wish.", "Today is one of them."],
    caps: "Twenty,", script: "Salma.", tag: "A little universe made for you.",
    chapter: "A new chapter begins", sign: ["For you.", "Just because you’re you."],
  },
  rose: {
    kicker: "❦ A day written in red",
    intro: ["Some wishes are too small for today.", "So here is a whole garden."],
    caps: "In bloom,", script: "Salma.", tag: "Twenty roses would never be enough.",
    chapter: "Your twentieth chapter opens", sign: ["For you, always.", "Because there is only one you."],
  },
  tulip: {
    kicker: "✿ A day as soft as spring",
    intro: ["Some mornings arrive a little brighter.", "This one arrived for you."],
    caps: "Hello, twenty", script: "Salma.", tag: "A little spring that stays all year.",
    chapter: "A fresh season begins", sign: ["For you.", "Softly, and just because."],
  },
  lavender: {
    kicker: "☾ A quiet wish, just for you",
    intro: ["Some days ask us to slow down.", "Stay in this one a while."],
    caps: "Softly, twenty", script: "Salma.", tag: "A calm little universe to hold.",
    chapter: "A new chapter, gently", sign: ["For you.", "Exactly as you are."],
  },
  sunflower: {
    kicker: "☀ A day made of sunshine",
    intro: ["Some people light up a whole room.", "Today the light turns back to you."],
    caps: "Shine on,", script: "Salma.", tag: "Twenty, and only getting brighter.",
    chapter: "A golden chapter begins", sign: ["For you.", "Keep facing the sun."],
  },
  bluebell: {
    kicker: "✧ A day under a wide blue sky",
    intro: ["Some stories deserve a new page.", "Yours turns today."],
    caps: "Chapter twenty,", script: "Salma.", tag: "A little wood of blue, made for you.",
    chapter: "The first page", sign: ["For you.", "Here’s to what comes next."],
  },
};

// A different screen on every load; ?flower=rose (or tulip, daisy...) pins one for previewing.
function pick(): BouquetId {
  const ids = Object.keys(variants) as BouquetId[];
  const asked = new URLSearchParams(location.search).get("flower") as BouquetId | null;
  if (asked && ids.includes(asked)) return asked;
  let last: string | null = null;
  try { last = localStorage.getItem("last-flower"); } catch {}
  const choices = ids.filter(id => id !== last);
  const chosen = choices[Math.floor(Math.random() * choices.length)];
  try { localStorage.setItem("last-flower", chosen); } catch {}
  return chosen;
}

export const todaysFlower = pick();
