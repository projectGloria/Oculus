import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ErrorBanner } from "./ErrorBanner.jsx";
import { Copy } from "./Icons.jsx";

export function About() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    api.getDiagnostics().then((value) => { if (alive) setInfo(value); })
      .catch((e) => { if (alive) setError(`Could not read diagnostics: ${e}`); });
    return () => { alive = false; };
  }, []);

  return (
    <section className="settings-group" aria-label="About and diagnostics">
      <h2 className="section-label">System & Diagnostics</h2>
      {info ? (
        <>
          <div className="settings-card">
            <div className="row">
              <span className="row-title">Application version</span>
              <span className="mono">Oculus {info.version}</span>
            </div>
            <div className="row">
              <span className="row-title">Operating system</span>
              <span className="mono">Windows {info.windows}</span>
            </div>
            <div className="row">
              <span className="row-title">Current / last encoder</span>
              <span className="mono ellipsis">{info.currentEncoder ?? "Not available"}</span>
            </div>
            <details className="about-details">
              <summary>System diagnostics JSON</summary>
              <pre className="diagnostics">{JSON.stringify(info, null, 2)}</pre>
            </details>
          </div>

          <div className="about-actions">
            <button
              className="btn ghost sm"
              onClick={async () => {
                setError(null);
                setCopied(false);
                try {
                  await navigator.clipboard.writeText(JSON.stringify(info, null, 2));
                  setCopied(true);
                } catch (e) { setError(`Could not copy diagnostics: ${e}`); }
              }}
            >
              <Copy width={12} height={12} /> Copy diagnostics
            </button>
            {copied && <span className="muted" role="status">Diagnostics copied.</span>}
          </div>
        </>
      ) : (
        <p className="muted">Reading system diagnostics…</p>
      )}
      <p className="hint">Recordings stay on this device. No account, uploads or telemetry.</p>
      <ErrorBanner error={error} />
    </section>
  );
}
