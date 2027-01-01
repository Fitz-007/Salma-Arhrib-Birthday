import { useEffect, useRef, useState } from "react";
import { pushSupported, alreadyOn, enableDailyNotes } from "./notify";
import "./notify-button.css";

// Turning the daily notes on:
//  - In the installed app (APK / standalone): Android asks for notification access
//    at launch. The moment it's granted, we subscribe silently — no button.
//  - In a normal browser tab: Chrome needs a tap to show the permission prompt, so
//    we show a gentle button as a fallback.
// Once notifications are on, nothing is ever shown again.
type State = "checking" | "idle" | "working" | "on" | "blocked";

function isStandalone(): boolean {
  return (
    (typeof window !== "undefined" &&
      !!window.matchMedia &&
      window.matchMedia("(display-mode: standalone)").matches) ||
    (typeof navigator !== "undefined" && (navigator as any).standalone === true)
  );
}

export function NotifyButton() {
  const [state, setState] = useState<State>("checking");
  const [msg, setMsg] = useState<string | null>(null);
  const subscribing = useRef(false);

  // Subscribe silently when permission is (or becomes) granted.
  async function finishIfGranted(): Promise<boolean> {
    if (!pushSupported() || typeof Notification === "undefined") return false;
    if (Notification.permission !== "granted") return false;
    if (subscribing.current) return false;
    subscribing.current = true;
    const r = await enableDailyNotes(); // already granted → no prompt, just subscribe + register
    subscribing.current = false;
    if (r.ok) {
      setMsg(null);
      setState("on");
    } else if (r.reason !== "denied") {
      // Granted but couldn't finish (e.g. push service): show the button so it can retry.
      setMsg(r.reason || "error");
      setState("idle");
    }
    return r.ok;
  }

  useEffect(() => {
    if (!pushSupported()) { setState("on"); return; } // nothing to show / not configured

    if (Notification.permission === "granted") { finishIfGranted(); return; }
    if (Notification.permission === "denied") { setState(isStandalone() ? "on" : "blocked"); return; }

    // permission is "default": in the app, wait a moment for Android's own prompt;
    // only fall back to a button if it's still not granted.
    alreadyOn().then((on) => {
      if (on) { setState("on"); return; }
      if (isStandalone()) {
        setState("checking");
        window.setTimeout(() => {
          if (Notification.permission === "granted") finishIfGranted();
          else if (Notification.permission === "default") setState("idle");
          else setState("on");
        }, 2500);
      } else {
        setState("idle");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-check when the app is brought back to the foreground (e.g. right after the
  // user taps "Allow" on Android's system dialog).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") finishIfGranted();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state === "checking" || state === "on") return null;

  if (state === "blocked") {
    return (
      <div className="notify-pill notify-pill--hint" role="status">
        Notifications are blocked — turn them on in your browser/app settings to get daily notes.
      </div>
    );
  }

  const onClick = async () => {
    setMsg(null);
    setState("working");
    const r = await enableDailyNotes();
    if (r.ok) {
      setState("on");
    } else if (r.reason === "denied") {
      setState("blocked");
    } else {
      setMsg(r.reason || "error");
      setState("idle");
    }
  };

  return (
    <div className="notify-wrap">
      {msg && state !== "working" && (
        <div className="notify-pill notify-pill--hint" role="status">
          {msg === "needs-permission"
            ? "Allow notifications for this app in your phone’s settings, then tap again."
            : `Couldn’t turn on notifications (${msg}). Tap to try again.`}
        </div>
      )}
      <button
        type="button"
        className="notify-pill"
        onClick={onClick}
        disabled={state === "working"}
        aria-label="Turn on daily notes for Salma"
      >
        <span className="notify-bell" aria-hidden="true">🔔</span>
        {state === "working" ? "Turning on…" : "Turn on daily notes"}
      </button>
    </div>
  );
}
