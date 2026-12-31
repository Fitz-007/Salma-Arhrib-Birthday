import { useEffect, useRef, useState } from "react";
import tracks from "virtual:disc-audio";
import type { DiscDefinition } from "./discs";
import "./disc-player.css";

const BINS = 160;
const peakCache = new Map<string, Promise<number[]>>();
const placeholder = Array.from({ length: BINS }, (_, i) => {
  const ripple = Math.abs(Math.sin(i * 1.71) * Math.cos(i * .43));
  return .30 + ripple * .52 + .10 * Math.sin(i * .19) ** 2;
});

function getPeaks(url: string) {
  let pending = peakCache.get(url);
  if (!pending) {
    pending = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Audio could not be loaded");
      const bytes = await response.arrayBuffer();
      const context = new OfflineAudioContext(1, 1, 44100);
      const decoded = await context.decodeAudioData(bytes);
      const channels = Array.from({ length: decoded.numberOfChannels }, (_, n) => decoded.getChannelData(n));
      const peaks = Array.from({ length: BINS }, (_, bin) => {
        const start = Math.floor(bin * decoded.length / BINS);
        const end = Math.floor((bin + 1) * decoded.length / BINS);
        const step = Math.max(1, Math.floor((end - start) / 512));
        let peak = 0;
        for (const channel of channels) for (let i = start; i < end; i += step) peak = Math.max(peak, Math.abs(channel[i]));
        return peak;
      });
      const max = Math.max(...peaks, .001);
      return peaks.map(peak => Math.min(1, peak / max));
    })();
    peakCache.set(url, pending);
  }
  return pending;
}

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function Icon({ name }: { name: "restart" | "play" | "pause" | "stop" }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    {name === "restart" && <path d="M12 4a8 8 0 1 1-7.7 10.2l1.9-.6A6 6 0 1 0 7.5 8H11v2H4V3h2v3.3A8 8 0 0 1 12 4Z" />}
    {name === "play" && <path d="M8 4.5v15l12-7.5Z" />}
    {name === "pause" && <><rect x="7" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></>}
    {name === "stop" && <rect x="6" y="6" width="12" height="12" rx="1" />}
  </svg>;
}

export function DiscPlayer({ disc, onPlayingChange }: { disc: DiscDefinition; onPlayingChange: (playing: boolean) => void }) {
  const url = tracks[disc.id];
  const audio = useRef<HTMLAudioElement>(null);
  const wave = useRef<HTMLCanvasElement>(null);
  const [peaks, setPeaks] = useState(placeholder);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = Boolean(url) && !failed;
  const progress = duration > 0 ? Math.min(1, time / duration) : 0;

  useEffect(() => {
    const element = audio.current;
    return () => { element?.pause(); };
  }, []);

  useEffect(() => {
    let live = true;
    if (url) getPeaks(url).then(values => { if (live) setPeaks(values); }).catch(() => { /* Playback can still work without waveform decoding. */ });
    return () => { live = false; };
  }, [url]);

  useEffect(() => {
    const canvas = wave.current!;
    const paint = () => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const spacing = 3.3, cols = Math.max(1, Math.floor(width / spacing));
      for (let col = 0; col < cols; col++) {
        const p = peaks[Math.min(BINS - 1, Math.floor(col / cols * BINS))];
        const rows = Math.max(1, Math.round(p * (height - 5) / spacing));
        ctx.fillStyle = col / cols < progress ? "#f4eee8" : "#777477";
        for (let row = 0; row < rows; row++) {
          ctx.beginPath(); ctx.arc(col * spacing + 1.5, height / 2 + (row - (rows - 1) / 2) * spacing, .9, 0, Math.PI * 2); ctx.fill();
        }
      }
    };
    const observer = new ResizeObserver(paint); observer.observe(canvas); paint();
    return () => observer.disconnect();
  }, [peaks, progress]);

  function syncPlaying(value: boolean) { setPlaying(value); onPlayingChange(value); }
  function play() {
    if (!ready || !audio.current) return;
    audio.current.play().catch(error => { if (error.name !== "AbortError") { setFailed(true); syncPlaying(false); } });
  }
  function stop() {
    if (!audio.current) return;
    audio.current.pause(); audio.current.currentTime = 0; setTime(0); syncPlaying(false);
  }
  function restart() { if (!ready || !audio.current) return; audio.current.currentTime = 0; setTime(0); play(); }
  function seek(value: number) {
    if (!ready || !audio.current || !duration) return;
    audio.current.currentTime = value / 1000 * duration; setTime(audio.current.currentTime);
  }

  return <section className="disc-player" aria-label={`${disc.title} audio player`}>
    <h2>{disc.title}</h2>
    <div className="player-meta">{disc.artist || "Artist"}{disc.year ? ` · ${disc.year}` : disc.artist ? "" : " · Year"}</div>
    <div className="player-wave">
      <canvas ref={wave} aria-hidden="true" />
      <input type="range" min="0" max="1000" step="1" value={Math.round(progress * 1000)} disabled={!ready || !duration}
        aria-label="Seek through audio" aria-valuetext={`${clock(time)} of ${duration ? clock(duration) : "unknown duration"}`}
        onChange={event => seek(Number(event.target.value))} />
    </div>
    <div className="player-times"><span>{clock(time)}</span><span>{duration ? clock(duration) : "—:—"}</span></div>
    <div className="player-controls">
      <button type="button" disabled={!ready} aria-label="Restart" title="Restart" onClick={restart}><Icon name="restart" /></button>
      <button type="button" className="player-play" disabled={!ready} aria-label={playing ? "Pause" : "Play"} title={playing ? "Pause" : "Play"} onClick={() => playing ? audio.current?.pause() : play()}><Icon name={playing ? "pause" : "play"} /></button>
      <button type="button" disabled={!ready} aria-label="Stop" title="Stop" onClick={stop}><Icon name="stop" /></button>
    </div>
    {!ready && <p className="player-status">{failed ? "This audio file could not be played." : "Music coming soon"}</p>}
    <audio ref={audio} src={url} preload="metadata"
      onLoadedMetadata={event => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
      onPlay={() => syncPlaying(true)} onPause={() => syncPlaying(false)}
      onEnded={() => syncPlaying(false)} onError={() => { if (url) { setFailed(true); syncPlaying(false); } }} />
  </section>;
}
