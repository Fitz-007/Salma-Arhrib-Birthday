import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./film-player.css";

// The trailer with the site's own controls, in place of the browser's grey ones.
const SPEEDS = [.5, .75, 1, 1.25, 1.5, 2];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const paths = {
  play: "M8 5v14l11-7z", pause: "M7 5h4v14H7zM13 5h4v14h-4z",
  sound: "M4 9v6h4l5 5V4L8 9zM16 8.500a4.500 4.500 0 0 1 0 7", muted: "M4 9v6h4l5 5V4L8 9zM16 9l6 6M22 9l-6 6",
  full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", more: "M12 5.500h.01M12 12h.01M12 18.500h.01",
  download: "M12 4v11m0 0-5-5m5 5 5-5M5 20h14", speed: "M12 3a9 9 0 1 0 9 9M12 3a9 9 0 0 1 9 9M10 8.500v7l6-3.500z",
  pip: "M3 5h18v14H3zM12 12h6v4h-6z", back: "M15 5l-7 7 7 7", next: "M9 5l7 7-7 7", check: "M5 12l5 5 9-10",
};
function Icon({ name }: { name: keyof typeof paths }) {
  const solid = name === "play" || name === "pause";
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill={solid ? "currentColor" : "none"} stroke={solid ? "none" : "currentColor"} strokeWidth={name === "more" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function FilmPlayer({ src, poster, title }: { src: string; poster: string; title: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(.5);
  const [speed, setSpeed] = useState(1);
  const [menu, setMenu] = useState<"closed" | "main" | "speed">("closed");

  useEffect(() => {
    if (menu === "closed") return;
    const away = (event: Event) => { if (!(event.target as Element).closest(".player-menu, .player-more")) setMenu("closed"); };
    addEventListener("pointerdown", away, true);
    return () => removeEventListener("pointerdown", away, true);
  }, [menu]);

  const toggle = () => { const v = video.current!; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else frame.current!.requestFullscreen?.(); };
  const pace = (value: number) => { video.current!.playbackRate = value; setSpeed(value); setMenu("closed"); };
  const pip = () => { setMenu("closed"); if (document.pictureInPictureElement) document.exitPictureInPicture(); else video.current!.requestPictureInPicture().catch(() => {}); };

  return (
    <div
      ref={frame}
      className={`player${playing ? "" : " player--paused"}${menu === "closed" ? "" : " player--menu"}`}
      onKeyDown={event => { if (event.key === "Escape" && menu !== "closed") { event.preventDefault(); setMenu("closed"); } }}
    >
      <video
        ref={video} src={src} poster={poster} autoPlay playsInline onClick={toggle} onDoubleClick={full}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={event => setLength(event.currentTarget.duration)} onLoadStart={event => { event.currentTarget.volume = .5; }}
        onVolumeChange={event => { setMuted(event.currentTarget.muted || event.currentTarget.volume === 0); setVolume(event.currentTarget.volume); }}
      />
      <div className="player-bar">
        <input
          type="range" className="player-seek" aria-label="Seek" min={0} max={length || 1} step="any" value={time}
          style={{ "--done": `${length ? time / length * 100 : 0}%` } as CSSProperties}
          onChange={event => { video.current!.currentTime = Number(event.target.value); setTime(Number(event.target.value)); }}
        />
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}><Icon name={playing ? "pause" : "play"} /></button>
        <span className="player-time">{clock(time)} / {clock(length || 0)}</span>
        <button type="button" onClick={() => { const v = video.current!; v.muted = !muted; if (muted && v.volume === 0) v.volume = .5; }} aria-label={muted ? "Sound on" : "Mute"}><Icon name={muted ? "muted" : "sound"} /></button>
        <input
          type="range" className="player-volume" aria-label="Volume" min={0} max={1} step={.05} value={muted ? 0 : volume}
          style={{ "--done": `${muted ? 0 : volume * 100}%` } as CSSProperties}
          onChange={event => { const v = video.current!; v.volume = Number(event.target.value); v.muted = false; }}
        />
        <button type="button" onClick={full} aria-label="Full screen"><Icon name="full" /></button>
        <button type="button" className="player-more" onClick={() => setMenu(menu === "closed" ? "main" : "closed")} aria-label="More options" aria-expanded={menu !== "closed"}><Icon name="more" /></button>
      </div>
      {menu === "main" && (
        <div className="player-menu">
          <a href={src} download={`${title}.mp4`} onClick={() => setMenu("closed")}><Icon name="download" />Download</a>
          <button type="button" onClick={() => setMenu("speed")}><Icon name="speed" />Playback speed<small>{speed}×</small><Icon name="next" /></button>
          {document.pictureInPictureEnabled && <button type="button" onClick={pip}><Icon name="pip" />Picture-in-picture</button>}
        </div>
      )}
      {menu === "speed" && (
        <div className="player-menu">
          <button type="button" className="player-menu-head" onClick={() => setMenu("main")}><Icon name="back" />Playback speed</button>
          {SPEEDS.map(value => (
            <button key={value} type="button" aria-pressed={value === speed} onClick={() => pace(value)}>
              {value === speed ? <Icon name="check" /> : <i />}{value === 1 ? "Normal" : `${value}×`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
