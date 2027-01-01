// Shared helpers for the daily-notes push notifications.
// Files under /api prefixed with "_" are not routed by Vercel — helper only.
import { setVapidDetails, sendNotification } from "web-push";
import { kv } from "@vercel/kv";
import sayings from "./_sayings.js";

type Saying = { day: number; time: string; saying: string };
const SUBS_KEY = "salma:subs";

// Valid send times (local Casablanca), matching the sayings data.
export const SLOTS = ["08:00", "13:00", "18:00", "23:00"] as const;

export function configureVapid() {
  setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:notifications@salma-arhrib-birthday.vercel.app",
    process.env.VAPID_PUBLIC_KEY || "",
    process.env.VAPID_PRIVATE_KEY || ""
  );
}

// Day index 1..730 in Salma's timezone — a 2-year cycle aligned to the calendar:
// 2027 -> days 1..365, 2028 -> days 366..730, 2029 -> 1..365 again, and so on.
// The date rolls over at local midnight.
export function dayIndexCasablanca(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Casablanca",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [y, m, d] = parts.split("-").map(Number);
  const start = Date.UTC(y, 0, 1);
  const today = Date.UTC(y, m - 1, d);
  const doy = Math.min(Math.max(Math.floor((today - start) / 86400000) + 1, 1), 365);
  const yearParity = (((y - 2027) % 2) + 2) % 2; // 0 in 2027/2029/..., 1 in 2028/2030/...
  return doy + yearParity * 365; // 1..730
}

export function sayingFor(slot: string): string {
  const day = dayIndexCasablanca();
  const list = sayings as Saying[];
  const hit =
    list.find((r) => r.day === day && r.time === slot) ||
    list.find((r) => r.time === slot);
  return hit ? hit.saying : "Thinking of you \uD83E\uDD0D";
}

// Send one notification to every stored subscription; prune ones that are gone.
export async function sendToAll(title: string, body: string, tag: string) {
  configureVapid();
  const subs = (await kv.smembers(SUBS_KEY)) as any[] | null;
  const payload = JSON.stringify({ title, body, tag });
  let sent = 0;
  let removed = 0;
  const errors: Array<{ code: number | null; detail: string }> = [];
  await Promise.all(
    (subs || []).map(async (raw) => {
      // @vercel/kv auto-deserializes JSON, so a member may already be an object;
      // only parse when it's still a string.
      let sub: any = raw;
      if (typeof raw === "string") {
        try {
          sub = JSON.parse(raw);
        } catch {
          await kv.srem(SUBS_KEY, raw);
          return;
        }
      }
      if (!sub || !sub.endpoint) {
        await kv.srem(SUBS_KEY, raw);
        return;
      }
      try {
        await sendNotification(sub, payload);
        sent++;
      } catch (err: any) {
        const code = err && err.statusCode;
        if (code === 404 || code === 410) {
          await kv.srem(SUBS_KEY, raw); // subscription expired/unsubscribed
          removed++;
        } else {
          errors.push({
            code: code ?? null,
            detail: String((err && (err.body || err.message)) || err).slice(0, 160),
          });
        }
      }
    })
  );
  return { total: (subs || []).length, sent, removed, errors };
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
