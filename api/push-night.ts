// Triggered by Vercel Cron at 17:30 UTC (18:30 in Casablanca). Sends the day's
// night saying to every subscribed phone.
import { sendToAll, sayingFor, cronAllowed } from "./_push";

export default async function handler(req: any, res: any) {
  if (!cronAllowed(req)) {
    res.status(401).end("unauthorized");
    return;
  }
  const body = sayingFor("night");
  const result = await sendToAll("For Salma \uD83E\uDD0D", body, "salma-night");
  res.status(200).json({ slot: "night", body, ...result });
}
