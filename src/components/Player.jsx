import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  IconPlay, IconPause, IconBack10, IconFwd10,
  IconVolume, IconVolumeMute, IconSubtitles, IconSettings,
  IconDots, IconNext, IconFullscreen, IconExitFullscreen,
  IconEpList, IconSidePanel, IconChevronRight
} from "./Icons.jsx";
import { fmt } from "../services/api.js";

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function Toggle({ on, onClick }) {
  return (
    <div className={`settings-toggle${on ? " on" : ""}`} onClick={onClick}>
      <div className="settings-toggle-thumb" />
    </div>
  );
}

function SegBtns({ options, value, onChange }) {
  return (
    <div className="settings-seg">
      {options.map(o => (
        <button
          key={o}
          className={`settings-seg-btn${value === o ? " active" : ""}`}
          onClick={() => onChange(o)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export default function VideoPlayer({
  src,
  servers = [],
  activeServer,
  setActiveServer,
  audioType,
  setAudioType,
  hasNext,
  onNext,
  showSidebar,
  setShowSidebar,
  loading
}) {
  const videoRef = useRef();
  const containerRef = useRef();
  const progressRef = useRef();
  const hideTimer = useRef();

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [autoStart, setAutoStart] = useState(true);
  const [autoNext, setAutoNext] = useState(true);
  const [videoFit, setVideoFit] = useState("Contain");
  const [speed, setSpeed] = useState(1);
  const [settingsPage, setSettingsPage] = useState(null);
  const [waiting, setWaiting] = useState(false);

  const prevSrc = useRef("");

  useEffect(() => {
    if (src && src !== prevSrc.current) {
      prevSrc.current = src;
      const v = videoRef.current;
      if (v) {
        v.load();
        if (autoStart) v.play().catch(() => {});
      }
    }
  }, [src, autoStart]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  const resetHide = useCallback(() => {
    setShowControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
      }
    }, 3000);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  }, []);

  const seekBy = useCallback((s) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + s));
  }, []);

  const seekTo = useCallback((e) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = Math.max(0, Math.min(duration, pct * duration));
    resetHide();
  }, [duration, resetHide]);

  const toggleFS = useCallback(() => {
    if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
    else document.exitFullscreen();
  }, []);

  useEffect(() => {
    const onFS = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFS);
    return () => document.removeEventListener("fullscreenchange", onFS);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      if (e.code === "ArrowRight") seekBy(10);
      if (e.code === "ArrowLeft") seekBy(-10);
      if (e.code === "KeyF") toggleFS();
      if (e.code === "KeyM") setMuted(m => !m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, seekBy, toggleFS]);

  const played = duration ? (currentTime / duration) * 100 : 0;
  const objectFit =
    videoFit === "Cover" ? "cover" :
    videoFit === "Fill" ? "fill" : "contain";

  const SettingsPanel = () => {
    if (settingsPage === "speed") return (
      <div className="player-settings-panel">
        <div className="settings-row" onClick={() => setSettingsPage(null)}>
          ← Back Speed
        </div>
        {SPEEDS.map(s => (
          <div key={s} className="settings-row" onClick={() => { setSpeed(s); setSettingsPage(null); }}>
            {s}x {speed === s && "✓"}
          </div>
        ))}
      </div>
    );

    if (settingsPage === "quality") return (
      <div className="player-settings-panel">
        <div className="settings-row" onClick={() => setSettingsPage(null)}>
          ← Back Quality
        </div>
        {servers.map(sv => (
          <div key={sv.id} className="settings-row" onClick={() => { setActiveServer(sv.id); setSettingsPage(null); }}>
            {sv.label} {activeServer === sv.id && "✓"}
          </div>
        ))}
      </div>
    );

    if (settingsPage === "audio") return (
      <div className="player-settings-panel">
        <div className="settings-row" onClick={() => setSettingsPage(null)}>
          ← Back Audio
        </div>
        {["sub", "dub"].map(t => (
          <div key={t} className="settings-row" onClick={() => { setAudioType(t); setSettingsPage(null); }}>
            {t}
          </div>
        ))}
      </div>
    );

    return (
      <div className="player-settings-panel">
        <div className="settings-row">Auto Start</div>
        <div className="settings-row">Auto Next</div>

        <div className="settings-row" onClick={() => setSettingsPage("speed")}>
          Playback Speed <IconChevronRight />
        </div>

        <div className="settings-row" onClick={() => setSettingsPage("quality")}>
          Quality <IconChevronRight />
        </div>

        <div className="settings-row" onClick={() => setSettingsPage("audio")}>
          Audio <IconChevronRight />
        </div>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="video-container"
      onMouseMove={resetHide}
      onClick={togglePlay}
    >
      {loading && <div className="spinner-overlay" />}

      <video
        ref={videoRef}
        style={{ objectFit, width: "100%", height: "100%" }}
        onTimeUpdate={(e) => {
          const v = e.target;
          setCurrentTime(v.currentTime);
          if (v.buffered.length) {
            setBuffered((v.buffered.end(v.buffered.length - 1) / v.duration) * 100);
          }
        }}
        onLoadedMetadata={(e) => setDuration(e.target.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setWaiting(true)}
        onCanPlay={() => setWaiting(false)}
        onEnded={() => {
          setPlaying(false);
          if (autoNext && hasNext) onNext();
        }}
        muted={muted}
      />

      {showSettings && <SettingsPanel />}
    </div>
  );
}