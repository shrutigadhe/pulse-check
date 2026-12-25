import { useState } from "react";
import { API_URL } from "../apiConfig";
import MonitorPanels from "./MonitorPanels";
import PanelButtons from "./PanelButtons";

function ArchivedMonitors({ panels }) {
    const [show, setShow] = useState(false);
    const [monitors, setMonitors] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [loaded, setLoaded] = useState(false);

    const fetchArchived = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(`${API_URL}?includeArchived=true`);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load archived monitors");
            }

            setMonitors(result.data.filter((monitor) => monitor.archivedAt));
            setLoaded(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = () => {
        setShow(!show);

        if (!show && !loaded) {
            fetchArchived();
        }
    };

    const renderList = () => {
        if (loading) {
            return <p className="history-message">Loading archived monitors...</p>;
        }

        if (error) {
            return (
                <div className="history-message error-message">
                    <p>{error}</p>
                    <button className="history-retry-button" onClick={fetchArchived}>
                        Retry
                    </button>
                </div>
            );
        }

        if (monitors.length === 0) {
            return <p className="history-message">No archived monitors.</p>;
        }

        return (
            <div className="monitor-list">
                {monitors.map((monitor) => (
                    <div className="monitor-entry" key={monitor._id}>
                        <div className="archived-monitor-item">
                            <div className="monitor-info">
                                <h3>{monitor.name}</h3>
                                <p>{monitor.url}</p>
                                <small>
                                    Archived{" "}
                                    {new Date(monitor.archivedAt).toLocaleString()}
                                </small>
                            </div>

                            <div className="monitor-actions">
                                <span className="status unknown">Archived</span>
                                <PanelButtons id={monitor._id} panels={panels} />
                            </div>
                        </div>

                        <MonitorPanels monitor={monitor} panels={panels} />
                    </div>
                ))}
            </div>
        );
    };

    return (
        <section className="panel archive-panel">
            <div className="section-heading">
                <div>
                    <h2>Archived monitors</h2>
                    <p>
                        Archived websites are no longer checked; their history is
                        retained.
                    </p>
                </div>
                <button className="refresh-button" onClick={handleToggle}>
                    {show ? "Hide archived" : "Show archived"}
                </button>
            </div>

            {show && renderList()}
        </section>
    );
}

export default ArchivedMonitors;