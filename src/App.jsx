import { useEffect, useRef, useState } from "react";
import { api, fileName } from "./api.js";
import { useRecorder } from "./hooks/useRecorder.js";
import { useSettings } from "./hooks/useSettings.js";
import { TitleBar } from "./components/TitleBar.jsx";
import { SourcePicker } from "./components/SourcePicker.jsx";
import { RecordBar } from "./components/RecordBar.jsx";
import { SettingsDrawer } from "./components/SettingsDrawer.jsx";
import { ErrorBanner } from "./components/ErrorBanner.jsx";
import { RecentRecordings } from "./components/RecentRecordings.jsx";
import { Camera, Crop, Film, Folder, Gear, History, Monitor } from "./components/Icons.jsx";
import { shortcutHint } from "./shortcutHint.js";

const NAV_ITEMS = [
  { id: "capture", label: "Capture", Icon: Monitor },
  { id: "library", label: "Library", Icon: Film },
  { id: "settings", label: "Settings", Icon: Gear },
];

export default function App() {
  const rec = useRecorder();
  // Rust resizes the window into the compact bar when a session starts; the view just
  // follows state. Same webview, so a reopened window lands in the right mode too.
  if (rec.state !== "idle") return <RecordBar rec={rec} />;
  return <Panel rec={rec} />;
}

function Panel({ rec }) {
  const [settings, update, settingsError] = useSettings();
  const [nav, setNav] = useState("capture");
  const [settingsTab, setSettingsTab] = useState("capture");
  const [actionError, setActionError] = useState(null);
  const stageRef = useRef(null);
  const previousNav = useRef("capture");

  useEffect(() => {
    if (nav === previousNav.current) return;
    previousNav.current = nav;
    const first = stageRef.current?.querySelector('[role="tab"][aria-selected="true"], button:not(:disabled), input:not(:disabled)');
    first?.focus();
  }, [nav]);

  const start = () => {
    setActionError(null);
    api.start().catch((e) => setActionError(`Could not start recording: ${e}`));
  };

  const openOutputDir = () => {
    setActionError(null);
    api.openOutputDir().catch((e) => setActionError(`Could not open recordings folder: ${e}`));
  };

  // Prefer the immediate start failure; otherwise whatever the backend last reported.
  const error = actionError ?? settingsError ?? rec.error;
  const libraryCount = rec.recentOutputs.length;

  return (
    <div className="app">
      <TitleBar />
      <div className="workspace">
        <aside className="sidebar" aria-label="Primary navigation">
          <nav className="nav-list">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
              <button
                key={id}
                className={`nav-item ${nav === id ? "on" : ""}`}
                aria-current={nav === id ? "page" : undefined}
                onClick={() => setNav(id)}
              >
                <Icon width={15} height={15} />
                <span className="nav-label">{label}</span>
                {id === "library" && libraryCount > 0 && (
                  <span className="nav-badge">{libraryCount}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            {settings && (
              <div className="profile-pill" title="Active video profile">
                <span className="profile-dot" />
                <span className="mono ellipsis">
                  {settings.fps} fps · {settings.codec === "hevc" ? "HEVC" : "H.264"}
                </span>
              </div>
            )}
            <button className="sidebar-link" onClick={openOutputDir} title="Open recordings folder">
              <Folder width={14} height={14} />
              <span className="ellipsis">Recordings folder</span>
            </button>
          </div>
        </aside>

        <main className="stage" ref={stageRef}>
          {rec.panelCaptureWarning && <ErrorBanner error={rec.panelCaptureWarning} />}
          {nav === "capture" && (
            <SourcePicker
              source={rec.source}
              sourceLabel={rec.sourceLabel}
              settings={settings}
              update={update}
              onOpenAudioSettings={() => {
                setSettingsTab("audio");
                setNav("settings");
              }}
            />
          )}
          {nav === "library" && (
            <RecentRecordings
              items={rec.recentOutputs}
              onOpenFolder={openOutputDir}
            />
          )}
          {nav === "settings" && (
            settings ? (
              <SettingsDrawer
                settings={settings}
                update={update}
                hotkeyErrors={rec.hotkeyErrors}
                tab={settingsTab}
                onTabChange={setSettingsTab}
              />
            ) : (
              <p className="muted">Loading settings…</p>
            )
          )}
        </main>
      </div>

      <footer className="dock">
        <ErrorBanner error={error} />
        <div className="dock-bar">
          <DockStatus
            rec={rec}
            settings={settings}
            onError={(e) => setActionError(e == null ? null : String(e))}
            onViewLibrary={() => setNav("library")}
          />
          <div className="dock-actions">
            <button
              className="record"
              onClick={start}
              title={`Record${shortcutHint(rec.hotkeys, "record")}`}
            >
              <span className="record-dot" /> Record
            </button>
            <button
              className="dock-btn"
              onClick={() => {
                setActionError(null);
                api.startReplay().catch((e) => setActionError(String(e)));
              }}
              title="Start buffering the selected source"
            >
              <History width={15} height={15} />
              Pre-record
            </button>
            <button
              className="dock-btn square"
              onClick={() => {
                setActionError(null);
                api.screenshot().catch((e) => setActionError(`Could not take screenshot: ${e}`));
              }}
              title={`Screenshot${shortcutHint(rec.hotkeys, "screenshot")}`}
              aria-label="Screenshot"
            >
              <Camera width={16} height={16} />
            </button>
            <button
              className="dock-btn square"
              onClick={() => {
                setActionError(null);
                api.screenshotRegion().catch((e) => setActionError(`Could not take area screenshot: ${e}`));
              }}
              title={`Area screenshot${shortcutHint(rec.hotkeys, "area")}`}
              aria-label="Area screenshot"
            >
              <Crop width={16} height={16} />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function DockStatus({ rec, settings, onError, onViewLibrary }) {
  const saved = rec.savedOutput;
  const lastFile = saved?.path ?? rec.lastSaved;

  if (saved || rec.notice) {
    return (
      <div className="dock-status" role="status">
        <div className="dock-pill">
          <span className="dock-pill-dot" />
          <span className="ellipsis" title={rec.notice ?? saved?.path}>
            {rec.notice || `Saved ${fileName(saved.path)}`}
          </span>
        </div>
        {lastFile && (
          <button
            className="link"
            onClick={() => {
              onError(null);
              api.openSavedFile(lastFile).catch((e) => onError(`Could not open saved file: ${e}`));
            }}
          >
            Open
          </button>
        )}
        {saved && (
          <button className="link" onClick={onViewLibrary}>
            Library
          </button>
        )}
      </div>
    );
  }

  const audioSummary = settings
    ? [settings.systemAudio && "System", settings.mic && "Mic"].filter(Boolean).join(" + ") || "No audio"
    : "Ready";

  return (
    <div className="dock-status">
      <div className="dock-source">
        <span className="dock-source-label ellipsis" title={rec.sourceLabel ?? "Primary display"}>
          {rec.sourceLabel ?? "Primary display"}
        </span>
        <span className="dock-meta">
          <span>{audioSummary}</span>
          {lastFile && (
            <>
              <span>·</span>
              <button
                className="link"
                onClick={() => {
                  onError(null);
                  api.reveal(lastFile).catch((e) => onError(`Could not show saved file: ${e}`));
                }}
              >
                Last: {fileName(lastFile)}
              </button>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
