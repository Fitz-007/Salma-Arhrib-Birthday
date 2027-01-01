// Triggered by Vercel Cron four times a day (08:00, 13:00, 18:00, 23:00 Casablanca).
// The cron path carries ?time=HH:MM; this sends that slot's saying for today's
// position in the 2-year cycle to every subscribed phone.
import { sendToAll, sayingFor, cronAllowed, SLOTS } from "./_push.js";

export default async function handler(req: any, res: any) {
  try {
    if (!cronAllowed(req)) {
      res.status(401).end("unauthorized");
      return;
    }
    const url = new URL(req.url, "http://x");
    const time = url.searchParams.get("time") || "";
    if (!(SLOTS as readonly string[]).includes(time)) {
      res.status(400).json({ error: "bad time", allowed: SLOTS });
      return;
    }
    const body = sayingFor(time);
    const result = await sendToAll("For Salma \uD83E\uDD0D", body, `salma-${time}`);
    res.status(200).json({ time, body, ...result });
  } catch (err: any) {
    res.status(500).json({
      error: String((err && err.message) || err),
      stack: String((err && err.stack) || "").split("\n").slice(0, 5),
    });
  }
}
