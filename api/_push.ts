// Shared helpers for the daily-notes push notifications.
// Files under /api prefixed with "_" are not routed by Vercel — helper only.
import webpush from "web-push";
import { kv } from "@vercel/kv";
import sayings from "./sayings.json";

type Saying = { day: number; time: "morning" | "night"; saying: string };
const SUBS_KEY = "salma:subs";

export function configureVapid() {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:notifications@salma-arhrib-birthday.vercel.app",
    process.env.VAPID_PUBLIC_KEY || "",
    process.env.VAPID_PRIVATE_KEY || ""
  );
}

// Day of the year (1..365) in Salma's timezone, so the date rolls over at local midnight.
export function dayOfYearCasablanca(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Casablanca",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [y, m, d] = parts.split("-").map(Number);
  const start = Date.UTC(y, 0, 1);
  const today = Date.UTC(y, m - 1, d);
  const doy = Math.floor((today - start) / 86400000) + 1;
  return Math.min(Math.max(doy, 1), 365); // leap day (366) reuses day 365
}

export function sayingFor(slot: "morning" | "night"): string {
  const day = dayOfYearCasablanca();
  const list = sayings as Saying[];
  const hit =
    list.find((r) => r.day === day && r.time === slot) ||
    list.find((r) => r.time === slot);
  return hit ? hit.saying : "Thinking of you \uD83E\uDD0D";
}

// Send one notification to every stored subscription; prune ones that are gone.
export async function sendToAll(title: string, body: string, tag: string) {
  configureVapid();
  const subs = (await kv.smembers(SUBS_KEY)) as string[] | null;
  const payload = JSON.stringify({ title, body, tag });
  let sent = 0;
  let removed = 0;
  await Promise.all(
    (subs || []).map(async (raw) => {
      let sub: webpush.PushSubscription;
      try {
        sub = JSON.parse(raw);
      } catch {
        await kv.srem(SUBS_KEY, raw);
        return;
      }
      try {
        await webpush.sendNotification(sub, payload);
        sent++;
      } catch (err: any) {
        const code = err && err.statusCode;
        if (code === 404 || code === 410) {
          await kv.srem(SUBS_KEY, raw); // subscription expired/unsubscribed
          removed++;
        }
      }
    })
  );
  return { total: (subs || []).length, sent, removed };
}

// Vercel sends cron requests with Authorization: Bearer <CRON_SECRET> when that env
// var is set. Reject anything else so nobody else can trigger the push.
export function cronAllowed(req: { headers: Record<string, any> }): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const auth = req.headers["authorization"] || req.headers["Authorization"];
  return auth === `Bearer ${secret}`;
}

export const SUBSCRIPTIONS_KEY = SUBS_KEY;
