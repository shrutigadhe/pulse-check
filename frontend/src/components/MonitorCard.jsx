import MonitorPanels from "./MonitorPanels";
import PanelButtons from "./PanelButtons";

function MonitorCard({
    monitor, panels, pingingId, deletingId, editingId,
    onEdit, onPing, onArchive
}) {
    const isPinging = pingingId === monitor._id;
    const isArchiving = deletingId === monitor._id;
    const isBusy = isPinging || isArchiving || editingId !== null;

    return (
        <div className="monitor-entry">
            <div className="monitor-item">
                <div className="monitor-info">
                    <h3>{monitor.name}</h3>
                    <p>{monitor.url}</p>
                </div>

                <div className="monitor-details">
                    <span className={`status ${monitor.status.toLowerCase()}`}>
                        {monitor.status}
                    </span>

                    <span>
                        {monitor.responseTimeMs !== null
                            ? `${monitor.responseTimeMs} ms`
                            : "Not checked"}
                    </span>

                    <span>{monitor.statusCode ?? "—"}</span>
                </div>

                <div className="monitor-actions">
                    <PanelButtons id={monitor._id} panels={panels} />

                    <button
                        className="edit-button"
                        onClick={() => onEdit(monitor)}
                        disabled={isBusy}
                    >
                        Edit
                    </button>

                    <button
                        className="ping-button"
                        onClick={() => onPing(monitor._id)}
                        disabled={isBusy}
                    >
                        {isPinging ? "Pinging..." : "Ping"}
                    </button>

                    <button
                        className="delete-button"
                        onClick={() => onArchive(monitor._id)}
                        disabled={isBusy}
                    >
                        {isArchiving ? "Archiving..." : "Archive"}
                    </button>
                </div>
            </div>

            <MonitorPanels monitor={monitor} panels={panels} />
        </div>
    );
}

export default MonitorCard;