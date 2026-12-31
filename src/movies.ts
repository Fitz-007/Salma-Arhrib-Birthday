// The films on the seventh screen. Files live in public/movies as <id>.mp4, <id>.jpg and <id>-poster.webp
// (scripts/add-movie.mjs makes all three). Nothing but the posters is downloaded until a film is opened.
export type Movie = {
  id: string; title: string; meta: string[]; tagline: string; story: string; starring: string;
  details: { label: string; text: string }[][];
};

export const movies: Movie[] = [
  {
    id: "museum", title: "Night at the Museum", meta: ["2006", "PG", "1h 48m", "Comedy · Fantasy"], tagline: "Everything comes to life.",
    story: "Larry Daley takes a job as the night guard at New York’s Museum of Natural History and discovers that, after closing time, an ancient curse wakes every animal and exhibit in the building.",
    starring: "Ben Stiller, Carla Gugino, Robin Williams",
    details: [
      [{ label: "Director", text: "Shawn Levy" }, { label: "Written by", text: "Robert Ben Garant, Thomas Lennon" }, { label: "Based on", text: "The picture book by Milan Trenc" }],
      [{ label: "Genres", text: "Family, Comedy, Fantasy, Adventure" }, { label: "This film is…", text: "Playful, warm, a little chaotic" }],
      [{ label: "Cast", text: "Ben Stiller, Carla Gugino, Dick Van Dyke, Mickey Rooney, Bill Cobbs, Robin Williams, Owen Wilson, Steve Coogan, Ricky Gervais, Rami Malek" }],
    ],
  },
  {
    id: "responders", title: "The First Responders", meta: ["2022–2023", "2 seasons", "24 episodes", "Korean drama"], tagline: "The police station next to the fire station.",
    story: "A hot-headed detective who never lets a suspect go teams up with a firefighter and a paramedic. Police and fire crews share the same streets, and race the same clock to save people.",
    starring: "Kim Rae-won, Son Ho-jun, Gong Seung-yeon",
    details: [
      [{ label: "Director", text: "Shin Kyung-soo" }, { label: "Written by", text: "Min Ji-eun" }, { label: "First aired", text: "SBS: season 1 in 2022, season 2 in 2023" }],
      [{ label: "Genres", text: "Crime, Action, Thriller drama" }, { label: "This show is…", text: "Fast, tense, full of teamwork" }],
      [{ label: "Cast", text: "Kim Rae-won as Jin Ho-gae, Son Ho-jun as Bong Do-jin, Gong Seung-yeon as Song Seol" }],
    ],
  },
];
