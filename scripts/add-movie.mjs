// Adds a film's files:  node scripts/add-movie.mjs <id> <trailer video> <poster image>
// Then add its details to src/movies.ts. Needs ffmpeg on the PATH.
import { execFileSync } from "node:child_process";

const [id, video, poster] = process.argv.slice(2);
if (!id || !video || !poster) {
  console.error("Usage: node scripts/add-movie.mjs <id> <trailer video> <poster image>");
  process.exit(1);
}
const out = new URL("../public/movies/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const path = name => decodeURIComponent(out) + name;
const ffmpeg = args => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });

// 720p at most, and "faststart" so it plays while still downloading.
ffmpeg(["-i", video, "-vf", "scale=-2:'min(720,ih)'", "-c:v", "libx264", "-crf", "27", "-preset", "slow", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path(`${id}.mp4`)]);
ffmpeg(["-ss", "3", "-i", path(`${id}.mp4`), "-frames:v", "1", "-q:v", "5", path(`${id}.jpg`)]);
ffmpeg(["-i", poster, "-vf", "scale='min(600,iw)':-2", path(`${id}-poster.webp`)]);
console.log(`Added ${id}.`);
