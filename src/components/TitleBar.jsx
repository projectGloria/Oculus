import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { api } from "../api.js";
import { Close, Maximize, Minus, Restore } from "./Icons.jsx";

export function TitleBar() {
  const [maximized, setMaximized] = useState(false);

  const native = isTauri();

  useEffect(() => {
    if (!native) return;
    const win = getCurrentWindow();
    let alive = true;
    let unlisten = () => {};
    win.isMaximized().then((v) => { if (alive) setMaximized(v); }).catch(() => {});
    win.onResized(() => {
      win.isMaximized().then((v) => { if (alive) setMaximized(v); }).catch(() => {});
    }).then((fn) => {
      if (alive) unlisten = fn;
      else fn();
    }).catch(() => {});
    return () => {
      alive = false;
      unlisten();
    };
  }, [native]);

  return (
    // data-tauri-drag-region: Tauri turns mousedown here into a native window drag and double-click maximize.
    <header className="titlebar" data-tauri-drag-region>
      <div className="brand" data-tauri-drag-region>
        <span className="brand-dot" />
        Oculus
      </div>
      <div className="titlebar-actions">
        <button
          disabled={!native}
          className="icon-btn"
          onClick={() => getCurrentWindow().minimize().catch(() => {})}
          title="Minimize"
          aria-label="Minimize"
        >
          <Minus width={14} height={14} />
        </button>
        <button
          disabled={!native}
          className="icon-btn"
          onClick={async () => {
            const win = getCurrentWindow();
            try {
              await win.toggleMaximize();
              setMaximized(await win.isMaximized());
            } catch (error) {
              console.error("Could not change the window size", error);
            }
          }}
          title={maximized ? "Restore" : "Maximize"}
          aria-label={maximized ? "Restore window" : "Maximize window"}
        >
          {maximized ? <Restore width={13} height={13} /> : <Maximize width={13} height={13} />}
        </button>
        {/* Close = send to tray: the webview is destroyed, hotkeys + tray keep working. */}
        <button
          disabled={!native}
          className="icon-btn close"
          onClick={() => api.hideToTray().catch(() => {})}
          title="Hide to tray"
          aria-label="Hide to tray"
        >
          <Close width={14} height={14} />
        </button>
      </div>
    </header>
  );
}
