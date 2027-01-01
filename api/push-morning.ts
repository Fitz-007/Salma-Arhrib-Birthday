// Triggered by Vercel Cron at 11:00 UTC (12:00 in Casablanca). Sends the day's
// morning saying to every subscribed phone.
import { sendToAll, sayingFor, cronAllowed } from "./_push";

export default async function handler(req: any, res: any) {
  if (!cronAllowed(req)) {
    res.status(401).end("unauthorized");
    return;
  }
  const body = sayingFor("morning");
  const result = await sendToAll("For Salma \uD83E\uDD0D", body, "salma-morning");
  res.status(200).json({ slot: "morning", body, ...result });
}
