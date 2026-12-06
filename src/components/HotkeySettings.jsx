import { useState } from "react";
import { api } from "../api.js";
import { ErrorBanner } from "./ErrorBanner.jsx";

const DEFAULTS = {
  enabled: true,
  saveReplay: "Ctrl+Shift+B",
  record: "Ctrl+Shift+R",
  pause: "Ctrl+Shift+P",
  screenshot: "Ctrl+Shift+S",
  area: "Ctrl+Shift+A",
  recordArea: "",
  recordWindow: "",
  muteMic: "",
};

const FIELDS = [
  ["record", "Start / stop"],
  ["saveReplay", "Save replay"],
  ["pause", "Pause / resume"],
  ["screenshot", "Screenshot"],
  ["area", "Area screenshot"],
  ["recordArea", "Record an area"],
  ["recordWindow", "Record window under cursor"],
  ["muteMic", "Mute / unmute microphone"],
];

export function HotkeySettings({ value, update, errors }) {
  const [draft, setDraft] = useState(value ?? DEFAULTS);
  const [error, setError] = useState(null);

  return (
    <section className="settings-group" aria-label="Hotkeys">
      <h2 className="section-label">Global Shortcuts</h2>
      <div className="settings-card">
        <label className="row toggle">
          <span className="row-label">
            <span className="row-title">Enable global hotkeys</span>
            <span className="row-sub">Use Ctrl, Alt or Win (e.g. Ctrl+Shift+R). Leave empty to disable an action.</span>
          </span>
          <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
          <span className="switch" aria-hidden />
        </label>
        {FIELDS.map(([key, label]) => (
          <label className="row" key={key}>
            <span className="row-label">
              <span className="row-title">{label}</span>
            </span>
            <input
              className="hotkey-input"
              aria-label={`${label} shortcut`}
              value={draft[key] ?? ""}
              disabled={!draft.enabled}
              maxLength={80}
              spellCheck={false}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="about-actions">
        <button className="btn primary sm" onClick={() => update({ hotkeys: draft })}>Save hotkeys</button>
        <button className="btn ghost sm" onClick={() => { setDraft(DEFAULTS); update({ hotkeys: DEFAULTS }); }}>Reset defaults</button>
        <button className="btn ghost sm" onClick={() => { setError(null); api.retryHotkeys().catch((e) => setError(String(e))); }}>Retry saved hotkeys</button>
      </div>
      {errors.map((message) => <p key={message} className="hint warn" role="alert">{message}</p>)}
      <ErrorBanner error={error} />
    </section>
  );
}
