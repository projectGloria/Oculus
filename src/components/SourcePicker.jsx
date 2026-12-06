import { useState } from "react";
import { api } from "../api.js";
import { useSources } from "../hooks/useSources.js";
import { AppWindow, Close, Crop, Mic, Monitor, Refresh, Search, Speaker } from "./Icons.jsx";
import { ErrorBanner } from "./ErrorBanner.jsx";
import { formatGain } from "../gain.js";

const TABS = [
  { id: "monitor", label: "Screen", Icon: Monitor },
  { id: "window", label: "Window", Icon: AppWindow },
  { id: "region", label: "Area", Icon: Crop },
];

export function SourcePicker({ source, sourceLabel, settings, update, onOpenAudioSettings }) {
  const [sources, refresh, sourcesError] = useSources();
  // The tab follows the backend's source unless the user is browsing another tab. Derived,
  // not synced: no effect copying `source.kind` into state.
  const [browsing, setBrowsing] = useState(null);
  const tab = browsing ?? source?.kind ?? "monitor";
  const [query, setQuery] = useState("");
  const [error, setError] = useState(null);

  const choose = (src, label) => {
    setError(null);
    setBrowsing(null);
    api.setSource(src, label).catch((e) => setError(`Could not select capture source: ${e}`));
  };

  // Nothing chosen yet → the backend records the primary display; show it as selected.
  const primaryId = sources.monitors.find((m) => m.primary)?.id;
  const selectedMonitor = source?.kind === "monitor" ? source.id : source ? null : primaryId;

  const q = query.trim().toLowerCase();
  const windows = q
    ? sources.windows.filter((w) => w.title.toLowerCase().includes(q) || w.exe.toLowerCase().includes(q))
    : sources.windows;

  return (
    <section className="picker">
      <div className="stage-header">
        <div>
          <h1 className="stage-title">Capture Source</h1>
          <p className="stage-sub">Choose a display, application window, or screen region to capture.</p>
        </div>
      </div>

      <ErrorBanner error={error ?? sourcesError} />

      <div className="tabs" role="tablist" aria-label="Capture source type">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            role="tab"
            id={`${id}-tab`}
            aria-controls={`${id}-panel`}
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            className={`tab ${tab === id ? "on" : ""}`}
            onClick={() => setBrowsing(id)}
            onKeyDown={(e) => {
              const index = TABS.findIndex((t) => t.id === id);
              let next;
              if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
              else if (e.key === "ArrowLeft") next = (index + TABS.length - 1) % TABS.length;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = TABS.length - 1;
              else return;
              e.preventDefault();
              setBrowsing(TABS[next].id);
              e.currentTarget.parentElement.children[next].focus();
            }}
          >
            <Icon width={15} height={15} /> {label}
          </button>
        ))}
      </div>

      {!sources.supported && <p className="warn">Screen capture isn't supported on this Windows build.</p>}

      {TABS.map(({ id }) => (
        <div key={id} className="picker-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab`} hidden={tab !== id}>
          {tab === id && (
            <>
              {tab === "monitor" && (
                <ul className="card-grid">
                  {sources.monitors.length === 0 && (
                    <li className="empty">No displays found. Connect a display and refresh the source list.</li>
                  )}
                  {sources.monitors.map((m) => {
                    const selected = selectedMonitor === m.id;
                    return (
                      <li key={m.id}>
                        <button
                          className={`card ${selected ? "on" : ""}`}
                          aria-pressed={selected}
                          onClick={() => choose({ kind: "monitor", id: m.id }, m.name)}
                        >
                          <span className="card-icon">
                            <Monitor width={17} height={17} />
                          </span>
                          <span className="card-main">
                            <span className="card-title">
                              <span className="ellipsis">{m.name}</span>
                              {m.primary && <span className="badge">Primary</span>}
                            </span>
                            <span className="card-sub mono">
                              {m.width} × {m.height}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {tab === "window" && (
                <>
                  <div className="search">
                    <div className="search-field">
                      <Search width={14} height={14} className="search-icon" />
                      <input
                        aria-label="Search windows"
                        placeholder="Filter by window title or executable…"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        spellCheck={false}
                      />
                      {query && (
                        <button
                          className="search-clear"
                          onClick={() => setQuery("")}
                          aria-label="Clear search"
                          title="Clear search"
                        >
                          <Close width={12} height={12} />
                        </button>
                      )}
                    </div>
                    <button className="btn ghost" onClick={refresh} title="Refresh windows" aria-label="Refresh sources">
                      <Refresh width={14} height={14} />
                    </button>
                  </div>
                  <ul className="list scroll">
                    {windows.map((w) => (
                      <li key={w.id}>
                        <button
                          className={`card ${source?.kind === "window" && source.id === w.id ? "on" : ""}`}
                          disabled={w.minimized}
                          aria-pressed={source?.kind === "window" && source.id === w.id}
                          onClick={() => choose({ kind: "window", id: w.id }, w.title)}
                          title={w.minimized ? `${w.title} · Restore this window before recording` : w.title}
                        >
                          <span className="card-icon">
                            <AppWindow width={16} height={16} />
                          </span>
                          <span className="card-main">
                            <span className="card-title ellipsis">{w.title}</span>
                            <span className="card-sub">
                              <span className="mono">{w.exe}</span>
                              {w.minimized && " · Minimized: restore to record"}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                    {windows.length === 0 && (
                      <li className="empty">
                        {q ? "No windows match your search." : "Open or restore the app you want to record, then refresh."}
                      </li>
                    )}
                  </ul>
                </>
              )}

              {tab === "region" && (
                <div className="region-card">
                  <div className="region-info">
                    {source?.kind === "region" ? (
                      <>
                        <p className="region-current">
                          <Crop width={15} height={15} />
                          <span className="mono ellipsis">{sourceLabel}</span>
                        </p>
                        <p className="card-sub">Area is pinned in monitor-relative physical pixels.</p>
                      </>
                    ) : (
                      <>
                        <p className="region-current">
                          <Crop width={15} height={15} />
                          <span>No area selected yet</span>
                        </p>
                        <p className="card-sub">Drag a rectangle on the screen under your cursor.</p>
                      </>
                    )}
                  </div>
                  {/* select_region sets the source in Rust; the new snapshot flips us to it. */}
                  <div className="region-actions">
                    <button
                      className="btn"
                      onClick={() => {
                        setError(null);
                        api.selectRegion().then(() => setBrowsing(null)).catch((e) => setError(`Could not select area: ${e}`));
                      }}
                    >
                      {source?.kind === "region" ? "Reselect area" : "Select area"}
                    </button>
                    <button
                      className="btn primary"
                      onClick={() => {
                        setError(null);
                        api.recordRegion().catch((e) => setError(`Could not record area: ${e}`));
                      }}
                    >
                      Select & record
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ))}

      {settings && (
        <div className="audio-section">
          <div className="audio-header">
            <h2 className="section-label">Audio Routing</h2>
            <button className="link" onClick={onOpenAudioSettings}>
              Audio settings
            </button>
          </div>
          <div className="audio-grid">
            <button
              className={`audio-card ${settings.systemAudio ? "on" : ""}`}
              aria-pressed={settings.systemAudio}
              onClick={() => update({ systemAudio: !settings.systemAudio })}
            >
              <span className="audio-led" />
              <Speaker width={16} height={16} />
              <span className="audio-meta">
                <span className="audio-title">System audio</span>
                <span className="audio-state mono">
                  {settings.systemAudio ? `Active · ${formatGain(settings.systemGain)}` : "Muted"}
                </span>
              </span>
            </button>
            <button
              className={`audio-card ${settings.mic ? "on" : ""}`}
              aria-pressed={settings.mic}
              onClick={() => update({ mic: !settings.mic })}
            >
              <span className="audio-led" />
              <Mic width={16} height={16} />
              <span className="audio-meta">
                <span className="audio-title">Microphone</span>
                <span className="audio-state mono">
                  {settings.mic ? `Active · ${formatGain(settings.micGain)}` : "Muted"}
                </span>
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
