import { useEffect, useId, useRef, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Folder, Info, Keyboard, Sliders, Speaker } from "./Icons.jsx";
import { ErrorBanner } from "./ErrorBanner.jsx";
import { HotkeySettings } from "./HotkeySettings.jsx";
import { About } from "./About.jsx";
import { AudioDevices } from "./AudioDevices.jsx";
import { Select } from "./Select.jsx";
import { dbToGain, formatGain, gainToDb, MAX_MIC_DB, MAX_SYSTEM_DB } from "../gain.js";

const SETTINGS_TABS = [
  { id: "capture", label: "Capture", Icon: Sliders },
  { id: "audio", label: "Audio", Icon: Speaker },
  { id: "hotkeys", label: "Hotkeys", Icon: Keyboard },
  { id: "system", label: "System", Icon: Info },
];

function Segmented({ value, options, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text], index) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          tabIndex={value === v ? 0 : -1}
          className={value === v ? "on" : ""}
          onClick={() => onChange(v)}
          onKeyDown={(e) => {
            let next;
            if (["ArrowRight", "ArrowDown"].includes(e.key)) next = (index + 1) % options.length;
            else if (["ArrowLeft", "ArrowUp"].includes(e.key)) next = (index + options.length - 1) % options.length;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = options.length - 1;
            else return;
            e.preventDefault();
            onChange(options[next][0]);
            e.currentTarget.parentElement.children[next].focus();
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function GainSlider({ label, value, max, onCommit }) {
  const detent = useId();
  const [draft, setDraft] = useState(null);
  const pending = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const commit = () => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    onCommit(pending.current);
    pending.current = null;
    setDraft(null);
  };

  const shown = draft ?? value;
  return (
    <label className="row">
      <span className="row-label">
        <span className="row-title">{label}</span>
        <span className="row-sub">Double-click slider to reset to 0 dB</span>
      </span>
      <span className="gain-control">
        <span className="gain-value mono">{formatGain(shown)}</span>
        <input
          type="range"
          min={-60}
          max={max}
          step={0.5}
          value={gainToDb(shown)}
          aria-label={label}
          list={detent}
          aria-valuetext={shown > 0 ? formatGain(shown) : "Muted, minus infinity decibels"}
          onChange={(e) => {
            pending.current = dbToGain(+e.target.value);
            setDraft(pending.current);
            clearTimeout(timer.current);
            timer.current = setTimeout(commit, 150);
          }}
          onPointerUp={commit}
          onPointerCancel={commit}
          onKeyUp={commit}
          onBlur={commit}
          onDoubleClick={() => { pending.current = 1; commit(); }}
        />
        <datalist id={detent}><option value={0} label="0 dB" /></datalist>
      </span>
    </label>
  );
}

function Toggle({ checked, onChange, label, sub = null, disabled = false }) {
  return (
    <label className="row toggle">
      <span className="row-label">
        <span className="row-title">{label}</span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden />
    </label>
  );
}

function Bitrate({ value, onCommit }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);

  const commit = () => {
    if (draft === null) return;
    const number = Number(draft);
    if (draft !== "" && (!Number.isInteger(number) || number < 2 || number > 150)) {
      setError("Enter a whole number from 2 to 150 Mbps, or leave empty for automatic.");
      return;
    }
    setError(null);
    onCommit(draft === "" ? null : number);
    setDraft(null);
  };

  return (
    <>
      <label className="row">
        <span className="row-label">
          <span className="row-title">Custom bitrate (Mbps)</span>
          <span className="row-sub">2–150 Mbps, or leave empty for automatic</span>
        </span>
        <input
          type="number"
          aria-label="Custom bitrate in Mbps"
          min={2}
          max={150}
          step={1}
          placeholder="Automatic"
          value={draft ?? value ?? ""}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        />
      </label>
      {error && <p className="hint warn" role="alert">{error}</p>}
    </>
  );
}

export function SettingsDrawer({ settings, update, hotkeyErrors = [], tab = "capture", onTabChange }) {
  const [error, setError] = useState(null);

  const pickFolder = async () => {
    try {
      setError(null);
      const dir = await open({ directory: true, defaultPath: settings.outputDir });
      if (typeof dir === "string") update({ outputDir: dir });
    } catch (e) { setError(`Could not choose output folder: ${e}`); }
  };

  const replayOptions = [...new Set([15, 30, 60, 120, 300, 600, settings.replaySeconds])]
    .sort((a, b) => a - b)
    .map((s) => ({ value: s, label: s % 60 ? `${s} seconds` : `${s / 60} min` }));

  const fpsOptions = [24, 30, 48, 50, 60, 72, 120].map((fps) => ({
    value: fps,
    label: `${fps} fps`,
  }));

  const heightOptions = [
    { value: 0, label: "Original (encoder limit)" },
    ...[720, 1080, 1440, 2160].map((h) => ({ value: h, label: `Up to ${h}p` })),
  ];

  const rateControlOptions = [
    { value: "default", label: "Encoder default" },
    { value: "cbr", label: "Constant bitrate (CBR)" },
    { value: "vbr", label: "Variable bitrate (VBR)" },
  ];

  return (
    <section className="settings-shell">
      <div className="stage-header">
        <div>
          <h1 className="stage-title">Settings</h1>
          <p className="stage-sub">Configure capture encoding, audio routing, global hotkeys, and diagnostics.</p>
        </div>
      </div>

      <ErrorBanner error={error} />

      <div className="settings-tabs" role="tablist" aria-label="Settings categories">
        {SETTINGS_TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            role="tab"
            id={`settings-${id}-tab`}
            aria-controls={`settings-${id}-panel`}
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            className={`settings-tab ${tab === id ? "on" : ""}`}
            onClick={() => onTabChange(id)}
            onKeyDown={(e) => {
              const index = SETTINGS_TABS.findIndex((t) => t.id === id);
              let next;
              if (e.key === "ArrowRight") next = (index + 1) % SETTINGS_TABS.length;
              else if (e.key === "ArrowLeft") next = (index + SETTINGS_TABS.length - 1) % SETTINGS_TABS.length;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = SETTINGS_TABS.length - 1;
              else return;
              e.preventDefault();
              onTabChange(SETTINGS_TABS[next].id);
              e.currentTarget.parentElement.children[next].focus();
            }}
          >
            <Icon width={14} height={14} /> {label}
          </button>
        ))}
      </div>

      {tab === "capture" && (
        <div role="tabpanel" id="settings-capture-panel" aria-labelledby="settings-capture-tab" className="settings-group">
          <h2 className="section-label">Output & Startup</h2>
          <div className="settings-card">
            <div className="row">
              <span className="row-label">
                <span className="row-title">Save folder</span>
                <span className="row-sub">Destination for recordings and screenshots</span>
              </span>
              <button className="btn ghost path" onClick={pickFolder} title={settings.outputDir}>
                <Folder width={14} height={14} /> <span className="ellipsis">{settings.outputDir}</span>
              </button>
            </div>
            <Toggle
              label="Launch at login, minimized to tray"
              checked={settings.launchAtLogin}
              onChange={(launchAtLogin) => update({ launchAtLogin })}
            />
          </div>

          <h2 className="section-label">Video Encoder</h2>
          <div className="settings-card">
            <div className="row">
              <span className="row-label">
                <span className="row-title">Frame rate</span>
                <span className="row-sub">High frame rates require a compatible display and encoder</span>
              </span>
              <Select
                ariaLabel="Frame rate"
                value={settings.fps}
                options={fpsOptions}
                onChange={(fps) => update({ fps })}
              />
            </div>
            <Toggle
              label="Constant frame rate"
              sub={`Repeats frames on static screens.${settings.codec === "h264" ? " Required for H.264 crash-retaining recordings." : ""}`}
              checked={settings.constantFrameRate ?? true}
              disabled={settings.codec === "h264"}
              onChange={(constantFrameRate) => update({ constantFrameRate })}
            />
            <div className="row">
              <span className="row-label">
                <span className="row-title">Output height</span>
              </span>
              <Select
                ariaLabel="Output height"
                value={settings.outputHeight ?? 0}
                options={heightOptions}
                onChange={(outputHeight) => update({ outputHeight })}
              />
            </div>
            <div className="row">
              <span className="row-label">
                <span className="row-title">Quality</span>
              </span>
              <Segmented
                label="Quality"
                value={settings.quality}
                options={[["low", "Low"], ["medium", "Medium"], ["high", "High"]]}
                onChange={(quality) => update({ quality })}
              />
            </div>
            <div className="row">
              <span className="row-label">
                <span className="row-title">Codec</span>
              </span>
              <Segmented
                label="Codec"
                value={settings.codec}
                options={[["h264", "H.264"], ["hevc", "HEVC"]]}
                onChange={(codec) => update({ codec, constantFrameRate: codec === "h264" ? true : settings.constantFrameRate })}
              />
            </div>
            <div className="row">
              <span className="row-label">
                <span className="row-title">Rate control</span>
              </span>
              <Select
                ariaLabel="Rate control"
                value={settings.rateControl ?? "default"}
                options={rateControlOptions}
                onChange={(rateControl) => update({ rateControl })}
              />
            </div>
            <Bitrate value={settings.customBitrateMbps} onCommit={(customBitrateMbps) => update({ customBitrateMbps })} />
          </div>
          {settings.codec === "hevc" && (
            <p className="hint warn">HEVC requires successful finalization. A crash or power loss can leave an unplayable file.</p>
          )}

          <h2 className="section-label">Pre-record & Screenshots</h2>
          <div className="settings-card">
            <div className="row">
              <span className="row-label">
                <span className="row-title">Pre-record buffer</span>
                <span className="row-sub">
                  {settings.hotkeys?.enabled && settings.hotkeys.saveReplay
                    ? `Press ${settings.hotkeys.saveReplay} or click Save on the bar`
                    : "Click Save on the recording bar to keep the latest clip"}
                </span>
              </span>
              <Select
                ariaLabel="Pre-record duration"
                value={settings.replaySeconds}
                options={replayOptions}
                onChange={(replaySeconds) => update({ replaySeconds })}
              />
            </div>
            <Toggle
              label="Capture cursor"
              checked={settings.cursor}
              onChange={(cursor) => update({ cursor })}
            />
            <Toggle
              label="Copy screenshots to clipboard"
              checked={settings.copyScreenshots}
              onChange={(copyScreenshots) => update({ copyScreenshots })}
            />
            <Toggle
              label="Screenshot sound"
              checked={settings.screenshotSound}
              onChange={(screenshotSound) => update({ screenshotSound })}
            />
          </div>
        </div>
      )}

      {tab === "audio" && (
        <div role="tabpanel" id="settings-audio-panel" aria-labelledby="settings-audio-tab" className="settings-group">
          <AudioDevices settings={settings} update={update} />
          <h2 className="section-label">Gain & Mix Levels</h2>
          <div className="settings-card">
            <GainSlider
              label="System volume"
              value={settings.systemGain}
              max={MAX_SYSTEM_DB}
              onCommit={(systemGain) => update({ systemGain })}
            />
            <GainSlider
              label="Mic volume"
              value={settings.micGain}
              max={MAX_MIC_DB}
              onCommit={(micGain) => update({ micGain })}
            />
          </div>
        </div>
      )}

      {tab === "hotkeys" && (
        <div role="tabpanel" id="settings-hotkeys-panel" aria-labelledby="settings-hotkeys-tab" className="settings-group">
          <HotkeySettings value={settings.hotkeys} update={update} errors={hotkeyErrors} />
        </div>
      )}

      {tab === "system" && (
        <div role="tabpanel" id="settings-system-panel" aria-labelledby="settings-system-tab" className="settings-group">
          <About />
        </div>
      )}
    </section>
  );
}
