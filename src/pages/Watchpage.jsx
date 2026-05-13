import React, { useState, useEffect, useRef, useCallback } from "react";

import {
  IconPlay,
  IconPause,
  IconBack10,
  IconFwd10,
  IconVolume,
  IconVolumeMute,
  IconSubtitles,
  IconSettings,
  IconDots,
  IconNext,
  IconFullscreen,
  IconExitFullscreen,
  IconEpList,
  IconSidePanel,
  IconChevronRight
} from "../components/Icons.jsx";

import { fmt } from "../services/api.js";

import Player from "../components/Player.jsx";
import Sidebar from "../components/Sidebar.jsx";

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function Toggle({ on, onClick }) {
  return (
    <div className={`settings-toggle${on ? " on" : ""}`} onClick={onClick} style={{ cursor: "pointer" }}>
      <div className="settings-toggle-thumb" />
    </div>
  );
}

function SegBtns({ options, value, onChange }) {
  return (
    <div className="settings-seg">
      {options.map(o => (
        <button key={o} className={`settings-seg-btn${value === o ? " active" : ""}`} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export default function VideoPlayer(props) {
  const {
    src,
    hasNext,
    onNext,
    servers = [],
    activeServer,
    setActiveServer,
    audioType,
    setAudioType,
    showSidebar,
    setShowSidebar,
    loading = false
  } = props;

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const hideTimer = useRef(null);
  const prevSrc = useRef("");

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
    const v = videoRef.current;
    if (v) v.playbackRate = speed;
  }, [speed]);

  const resetHide = useCallback(() => {
    setShowControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false);
    }, 3000);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  }, []);

  const seekBy = useCallback(s => {
    const v = videoRef.current;
    if (v) v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + s));
  }, []);

  const seekTo = useCallback(e => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    v.currentTime = pct * duration;
    resetHide();
  }, [duration, resetHide]);

  const toggleFS = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const onFSChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFSChange);
    return () => document.removeEventListener("fullscreenchange", onFSChange);
  }, []);

  useEffect(() => {
    const onKey = e => {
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

  const SettingsPanel = () => {
    if (settingsPage === "speed") return (
      <div className="player-settings-panel">
        <div className="settings-row" onClick={() => setSettingsPage(null)}>
          <div className="settings-row-left">
            <span style={{ fontSize: 12 }}>← Back</span>
            <span>Playback Speed</span>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />
        {SPEEDS.map(s => (
          <div key={s} className="settings-row" onClick={() => { setSpeed(s); setSettingsPage(null); }}>
            <div className="settings-row-left">
              <span style={{ color: speed === s ? "#fff" : undefined }}>
                {s === 1 ? "Normal" : `${s}x`}
              </span>
            </div>
            {speed === s && <span style={{ color: "var(--accent)", fontSize: 12 }}>✓</span>}
          </div>
        ))}
      </div>
    );

    if (settingsPage === "quality") return (
      <div className="player-settings-panel">
        <div className="settings-row" onClick={() => setSettingsPage(null)}>
          <div className="settings-row-left">
            <span style={{ fontSize: 12 }}>← Back</span>
            <span>Quality</span>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />
        {servers.map(sv => (
          <div key={sv.id} className="settings-row" onClick={() => { setActiveServer(sv.id); setSettingsPage(null); setShowSettings(false); }}>
            <div className="settings-row-left">
              <span style={{ color: activeServer === sv.id ? "#fff" : undefined }}>
                {sv.label}
              </span>
            </div>
            {activeServer === sv.id && <span style={{ color: "var(--accent)", fontSize: 12 }}>✓</span>}
          </div>
        ))}
      </div>
    );

    if (settingsPage === "audio") return (
      <div className="player-settings-panel">
        <div className="settings-row" onClick={() => setSettingsPage(null)}>
          <div className="settings-row-left">
            <span style={{ fontSize: 12 }}>← Back</span>
            <span>Audio</span>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />
        {["sub", "dub"].map(t => (
          <div key={t} className="settings-row" onClick={() => { setAudioType(t); setSettingsPage(null); setShowSettings(false); }}>
            <div className="settings-row-left">
              <span style={{ textTransform: "capitalize", color: audioType === t ? "#fff" : undefined }}>
                {t === "sub" ? "Japanese (Sub)" : "English (Dub)"}
              </span>
            </div>
            {audioType === t && <span style={{ color: "var(--accent)", fontSize: 12 }}>✓</span>}
          </div>
        ))}
      </div>
    );

    return (
      <div className="player-settings-panel">
        <div className="settings-row">
          <div className="settings-row-left">
            <span>Auto Start</span>
          </div>
          <Toggle on={autoStart} onClick={() => setAutoStart(x => !x)} />
        </div>

        <div className="settings-row">
          <div className="settings-row-left">
            <span>Auto Next</span>
          </div>
          <Toggle on={autoNext} onClick={() => setAutoNext(x => !x)} />
        </div>

        <div className="settings-row">
          <div className="settings-row-left">
            <span>Video Fit</span>
          </div>
          <SegBtns options={["Contain", "Cover", "Fill"]} value={videoFit} onChange={setVideoFit} />
        </div>

        <div className="settings-row" onClick={() => setSettingsPage("speed")}>
          <div className="settings-row-left">
            <span>Playback Speed</span>
          </div>
          <div className="settings-row-right">{speed}x <IconChevronRight size={12} /></div>
        </div>

        <div className="settings-row" onClick={() => setSettingsPage("quality")}>
          <div className="settings-row-left">
            <span>Quality</span>
          </div>
          <div className="settings-row-right">
            {servers.find(s => s.id === activeServer)?.label || "Auto"} <IconChevronRight size={12} />
          </div>
        </div>

        <div className="settings-row" onClick={() => setSettingsPage("audio")}>
          <div className="settings-row-left">
            <span>Audio</span>
          </div>
          <div className="settings-row-right">
            {audioType === "sub" ? "Japanese" : "English"} <IconChevronRight size={12} />
          </div>
        </div>
      </div>
    );
  };

  const objectFit = videoFit === "Cover" ? "cover" : videoFit === "Fill" ? "fill" : "contain";

  return (
    <div
      ref={containerRef}
      style={{ flex: 1, position: "relative", background: "#000", overflow: "hidden" }}
    >
      <video
        ref={videoRef}
        style={{ width: "100%", height: "100%", objectFit }}
      />
      {showSettings && <SettingsPanel />}
    </div>
  );
}