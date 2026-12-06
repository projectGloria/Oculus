import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ErrorBanner } from "./ErrorBanner.jsx";
import { Select } from "./Select.jsx";
import { Refresh } from "./Icons.jsx";

export function AudioDevices({ settings, update }) {
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    api.listAudioDevices().then((value) => { if (alive) setDevices(value); })
      .catch((e) => { if (alive) setError(`Could not list audio devices: ${e}`); });
    return () => { alive = false; };
  }, []);

  const buildOptions = (source, key) => {
    const opts = [{ value: "", label: "Default (follows Windows)" }];
    if (settings[key] && !devices.some((device) => device.id === settings[key])) {
      opts.push({ value: settings[key], label: "Saved device unavailable" });
    }
    for (const device of devices.filter((d) => d.source === source)) {
      opts.push({
        value: device.id,
        label: `${device.name}${device.default ? " (current default)" : ""}`,
      });
    }
    return opts;
  };

  return (
    <div className="settings-group">
      <div className="audio-header">
        <h2 className="section-label">Input & Output Devices</h2>
        <button
          className="btn ghost sm"
          onClick={() => {
            setError(null);
            api.listAudioDevices().then(setDevices).catch((e) => setError(`Could not refresh audio devices: ${e}`));
          }}
        >
          <Refresh width={12} height={12} /> Refresh devices
        </button>
      </div>
      <div className="settings-card">
        {[
          ["system", "systemDevice", "System audio device"],
          ["mic", "micDevice", "Microphone device"],
        ].map(([source, key, label]) => (
          <div className="row" key={key}>
            <span className="row-label">
              <span className="row-title">{label}</span>
            </span>
            <Select
              ariaLabel={label}
              value={settings[key] ?? ""}
              options={buildOptions(source, key)}
              onChange={(val) => update({ [key]: val || null })}
            />
          </div>
        ))}
      </div>
      <ErrorBanner error={error} />
    </div>
  );
}
