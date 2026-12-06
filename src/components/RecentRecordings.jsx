import { SavedOutputCard } from "./SavedOutputCard.jsx";
import { Film, Folder } from "./Icons.jsx";

export function RecentRecordings({ items, onOpenFolder }) {
  return (
    <section className="library-view" aria-label="Session library">
      <div className="stage-header">
        <div>
          <h1 className="stage-title">Session Library</h1>
          <p className="stage-sub">
            {items.length > 0
              ? `${items.length} recent capture${items.length === 1 ? "" : "s"} from this session. Drag thumbnails into any app.`
              : "Recordings and screenshots from this session appear here."}
          </p>
        </div>
        {onOpenFolder && (
          <button className="btn ghost sm" onClick={onOpenFolder}>
            <Folder width={14} height={14} /> Open folder
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <p><Film width={22} height={22} /></p>
          <p>No captures yet in this session.</p>
          <p className="card-sub">Start a recording or take a screenshot from the dock below.</p>
        </div>
      ) : (
        <div className="library-list">
          {items.map((output, idx) => (
            <SavedOutputCard key={output.path} output={output} announce={idx === 0} />
          ))}
        </div>
      )}
    </section>
  );
}
