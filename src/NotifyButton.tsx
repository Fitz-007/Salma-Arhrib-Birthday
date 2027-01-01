import { useEffect, useState } from "react";
import { pushSupported, alreadyOn, enableDailyNotes } from "./notify";
import "./notify-button.css";

// A small, gentle pill that lets Salma turn on the twice-a-day notes.
// It only appears if push is supported + configured and she hasn't enabled it yet,
// and it hides itself once notifications are on.
type State = "checking" | "idle" | "working" | "on" | "blocked";

export function NotifyButton() {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    if (!pushSupported()) { setState("on"); return; } // nothing to show
    if (typeof Notification !== "undefined" && Notification.permission === "denied") {
      setState("blocked");
      return;
    }
    alreadyOn().then((on) => setState(on ? "on" : "idle"));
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
    setState("working");
    const r = await enableDailyNotes();
    setState(r.ok ? "on" : r.reason === "denied" ? "blocked" : "idle");
  };

  return (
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
  );
}
