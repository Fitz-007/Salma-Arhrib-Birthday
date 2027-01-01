// Stores a phone's push subscription so the daily cron can reach it.
import { kv } from "@vercel/kv";
import { SUBSCRIPTIONS_KEY } from "./_push.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method not allowed" });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const sub = body && body.subscription ? body.subscription : body;
    if (!sub || !sub.endpoint) {
      res.status(400).json({ error: "no subscription" });
      return;
    }
    await kv.sadd(SUBSCRIPTIONS_KEY, JSON.stringify(sub));
    res.status(201).json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: String((err && err.message) || err) });
  }
}
