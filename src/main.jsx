import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { ScreenshotFeedback } from "./components/ScreenshotFeedback.jsx";
import "./styles/theme.css";

// The native context menu (Back/Reload/Inspect) makes a webview feel like a web page.
if (!import.meta.env.DEV) window.addEventListener("contextmenu", (e) => e.preventDefault());

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fatal-error" role="alert">
          <h1 className="stage-title">UI Error</h1>
          <pre>{String(this.state.error?.stack || this.state.error)}</pre>
          <button className="btn primary" onClick={() => window.location.reload()}>
            Reload UI
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      {window.location.hash === "#screenshot-feedback" ? <ScreenshotFeedback /> : <App />}
    </ErrorBoundary>
  </StrictMode>,
);
