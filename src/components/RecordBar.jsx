import { useState } from "react";
import { api, formatElapsed } from "../api.js";
import { Download, Minus, Mic, MicOff, Pause, Play, Speaker, SpeakerOff, Stop } from "./Icons.jsx";
import { useElapsed } from "../hooks/useElapsed.js";
import { shortcutHint } from "../shortcutHint.js";

/** The whole window while recording: a 244×42 always-on-top bottom-right icon HUD (excluded from capture). */
export function RecordBar({ rec }) {
  const [error, setError] = useState(null);
  const elapsed = useElapsed(rec);
  const action = (run) => { setError(null); run().catch((e) => setError(String(e))); };
  const paused = rec.state === "paused";
  const finalizing = rec.state === "finalizing";
  const starting = rec.state === "starting";
  const replaySaved = rec.replay && rec.notice === "Replay saved";
  const system = rec.audio?.system;
  const mic = rec.audio?.mic;

  const audioClass = (state, muted) =>
    state === "failed" ? "warn" : muted ? "muted-audio" : "active-audio";

  const dotClass = starting || finalizing
    ? "idle"
    : paused
      ? "paused"
      : rec.replay
        ? "replay"
        : "";

  const telemetryTooltip = [
    rec.sourceLabel ?? "Selected source",
    rec.fps > 0 ? `${rec.fps} fps` : null,
    rec.dropped > 0 ? `${rec.dropped} dropped` : null,
    rec.savingReplay ? "Saving replay…" : null,
    rec.notice || null,
    rec.panelCaptureWarning,
    error || rec.error || null,
    "Stop recording to change source",
  ].filter(Boolean).join(" · ");

  const hasAlert = Boolean(error || rec.error || rec.panelCaptureWarning || (rec.notice && !replaySaved) || rec.dropped > 0);
  const timeText = starting || finalizing
    ? "…"
    : rec.replay
      ? formatElapsed(Math.min(elapsed, rec.replaySeconds * 1000))
      : formatElapsed(elapsed);

  return (
    <div className="bar" data-tauri-drag-region>
      <span className="sr-only" role="status">
        {starting ? "Starting recording" : finalizing ? "Saving recording" : rec.replay ? "Pre-recording" : paused ? "Recording paused" : "Recording"}
      </span>
      <span className="bar-status" data-tauri-drag-region title={telemetryTooltip}>
        <span className={`rec-dot ${dotClass}`} />
        <span className="bar-time" data-tauri-drag-region>{timeText}</span>
        {hasAlert && (
          <span className="hud-warn" role="alert" title={error || rec.error || rec.panelCaptureWarning || rec.notice || `${rec.dropped} dropped frames`}>
            !
          </span>
        )}
      </span>

      <div className="bar-actions">
        {system && system.state !== "off" && (
          <button
            className={`icon-btn ${audioClass(system.state, rec.systemMuted)}`}
            disabled={finalizing}
            onClick={() => action(() => api.toggleAudioMute("system"))}
            aria-pressed={Boolean(rec.systemMuted)}
            aria-label={rec.systemMuted ? "Unmute system audio" : "Mute system audio"}
            title={system.message ?? (rec.systemMuted ? "System audio muted" : "Mute system audio")}
          >
            {rec.systemMuted ? <SpeakerOff width={14} height={14} /> : <Speaker width={14} height={14} />}
          </button>
        )}
        {mic && mic.state !== "off" && (
          <button
            className={`icon-btn ${audioClass(mic.state, rec.micMuted)}`}
            disabled={finalizing}
            onClick={() => action(mic.state === "failed" ? api.openMicrophoneSettings : () => api.toggleAudioMute("mic"))}
            aria-pressed={Boolean(rec.micMuted)}
            aria-label={mic.state === "failed" ? "Open microphone privacy settings" : rec.micMuted ? "Unmute microphone" : "Mute microphone"}
            title={mic.state === "failed" ? `${mic.message} · Open microphone privacy settings` : rec.micMuted ? "Microphone muted" : "Mute microphone"}
          >
            {rec.micMuted ? <MicOff width={14} height={14} /> : <Mic width={14} height={14} />}
          </button>
        )}
        {rec.replay ? (
          <button
            className={`icon-btn ${replaySaved ? "active-audio" : ""}`}
            onClick={() => action(api.saveReplay)}
            disabled={starting || finalizing}
            aria-label="Save replay"
            title={`Save replay${shortcutHint(rec.hotkeys, "saveReplay")}`}
          >
            <Download width={14} height={14} />
          </button>
        ) : (
          <button
            className="icon-btn"
            onClick={() => action(api.togglePause)}
            disabled={starting || finalizing}
            aria-label={paused ? "Resume recording" : "Pause recording"}
            title={`${paused ? "Resume" : "Pause"}${shortcutHint(rec.hotkeys, "pause")}`}
          >
            {paused ? <Play width={14} height={14} /> : <Pause width={14} height={14} />}
          </button>
        )}
        {rec.replay && (
          <button
            className="icon-btn"
            title="Continue pre-recording in tray"
            onClick={() => action(api.hideToTray)}
            aria-label="Continue pre-recording in tray"
          >
            <Minus width={14} height={14} />
          </button>
        )}
        <button
          className="icon-btn stop"
          onClick={() => action(api.stop)}
          disabled={finalizing}
          aria-label="Stop recording"
          title={`Stop${shortcutHint(rec.hotkeys, "record")}`}
        >
          <Stop width={14} height={14} />
        </button>
      </div>
    </div>
  );
}
