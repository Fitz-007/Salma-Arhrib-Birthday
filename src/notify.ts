// Client side of the daily-notes notifications: ask permission, subscribe to push,
// and register the subscription with the server so the cron can reach this phone.

const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export function pushSupported(): boolean {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window &&
    !!PUBLIC_KEY
  );
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const buffer = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function alreadyOn(): Promise<boolean> {
  if (!pushSupported()) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    return !!(await reg.pushManager.getSubscription());
  } catch {
    return false;
  }
}

export type EnableResult = { ok: boolean; reason?: string };

// Never let a step hang forever: every await is raced against a timeout so the
// button always resolves to success or a readable reason instead of "Turning on…".
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("timeout:" + label)), ms)
    ),
  ]);
}

export async function enableDailyNotes(): Promise<EnableResult> {
  if (!pushSupported()) return { ok: false, reason: "unsupported" };
  try {
    // Ask for permission — but inside the installed app (TWA) this prompt can hang
    // forever. Don't let it block us: wait only briefly, then fall through and try
    // to subscribe anyway; the app's Android notification permission may already
    // allow it, and subscribe() gives a real result either way.
    let perm = Notification.permission;
    if (perm !== "granted") {
      try {
        perm = await withTimeout(
          Promise.resolve(Notification.requestPermission()),
          8000,
          "permission"
        );
      } catch {
        perm = Notification.permission;
      }
    }
    if (perm === "denied") return { ok: false, reason: "denied" };

    const reg = await withTimeout(navigator.serviceWorker.ready, 15000, "sw");
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      try {
        sub = await withTimeout(
          reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(PUBLIC_KEY as string),
          }),
          20000,
          "subscribe"
        );
      } catch (e: any) {
        const name = String(e?.name || "");
        const message = String(e?.message || "");
        // Permission never actually granted → guide the user to enable it.
        if (/NotAllowed|denied|permission/i.test(name + message)) {
          return { ok: false, reason: "needs-permission" };
        }
        return { ok: false, reason: (message || name || "subscribe").slice(0, 48) };
      }
    }

    const res = await withTimeout(
      fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub }),
      }),
      15000,
      "server"
    );
    if (!res.ok) return { ok: false, reason: "server-" + res.status };
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      reason: String((err && err.message) || (err && err.name) || "error").slice(0, 48),
    };
  }
}
