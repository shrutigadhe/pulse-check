
import { useEffect, useState } from "react";
import "./App.css";
import ResponseTimeChart from "./ResponseTimeChart";

const API_URL = "http://localhost:5000/api/monitors";

function App() {
    const [monitors, setMonitors] = useState([]);
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [pingingId, setPingingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [historyMonitorId, setHistoryMonitorId] = useState(null);
    const [graphMonitorId, setGraphMonitorId] = useState(null);
    const [monitorHistory, setMonitorHistory] = useState({});
    const [historyPagination, setHistoryPagination] = useState({});
    const [historyLoading, setHistoryLoading] = useState({});
    const [historyErrors, setHistoryErrors] = useState({});
    const [showArchived, setShowArchived] = useState(false);
    const [archivedMonitors, setArchivedMonitors] = useState([]);
    const [archivedLoading, setArchivedLoading] = useState(false);
    const [archivedError, setArchivedError] = useState("");
    const [archivedLoaded, setArchivedLoaded] = useState(false);

    // Fetch all monitors
    const fetchMonitors = async () => {
        try {
            const response = await fetch(API_URL);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load monitors");
            }

            setMonitors(result.data);
        } catch (err) {
            setError(err.message);
        }
    };

    useEffect(() => {
        fetchMonitors();
    }, []);

    const fetchMonitorHistory = async (id, page = 1) => {
        setHistoryLoading((current) => ({ ...current, [id]: true }));
        setHistoryErrors((current) => ({ ...current, [id]: "" }));

        try {
            const response = await fetch(
                `${API_URL}/${id}/checks?page=${page}&limit=10`
            );
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load history");
            }

            setMonitorHistory((current) => ({
                ...current,
                [id]: result.data
            }));
            setHistoryPagination((current) => ({
                ...current,
                [id]: result.pagination
            }));
        } catch (err) {
            setHistoryErrors((current) => ({
                ...current,
                [id]: err.message
            }));
        } finally {
            setHistoryLoading((current) => ({ ...current, [id]: false }));
        }
    };

    const fetchArchivedMonitors = async () => {
        setArchivedLoading(true);
        setArchivedError("");

        try {
            const response = await fetch(`${API_URL}?includeArchived=true`);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to load archived monitors"
                );
            }

            setArchivedMonitors(
                result.data.filter((monitor) => monitor.archivedAt)
            );
            setArchivedLoaded(true);
        } catch (err) {
            setArchivedError(err.message);
        } finally {
            setArchivedLoading(false);
        }
    };

    const handleToggleHistory = (id) => {
        if (historyMonitorId === id) {
            setHistoryMonitorId(null);
            return;
        }

        setHistoryMonitorId(id);

        if (!monitorHistory[id]) {
            fetchMonitorHistory(id);
        }
    };

    const handleToggleGraph = (id) => {
        setGraphMonitorId((current) => current === id ? null : id);
    };

    const handleToggleArchived = () => {
        const nextShowArchived = !showArchived;
        setShowArchived(nextShowArchived);

        if (nextShowArchived && !archivedLoaded) {
            fetchArchivedMonitors();
        }
    };

    // Add a new monitor
    const handleAddMonitor = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, url })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to add monitor");
            }

            setName("");
            setUrl("");

            setMessage("Website added successfully!");

            await fetchMonitors();

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Ping a website
    const handlePing = async (id) => {
        setPingingId(id);
        setError("");
        setMessage("");

        try {
            const response = await fetch(`${API_URL}/${id}/ping`, {
                method: "POST"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Ping failed");
            }

            setMessage(result.message);

            await fetchMonitors();
            if (historyMonitorId === id) {
                const currentPage = historyPagination[id]?.page || 1;
                await fetchMonitorHistory(id, currentPage);
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setPingingId(null);
        }
    };

    // Delete a website
    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Archive this website? It will be removed from active monitoring, but its history will be kept."
        );

        if (!confirmDelete) return;

        setDeletingId(id);
        setError("");
        setMessage("");

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to delete website"
                );
            }

            setMessage(result.message || "Website archived successfully!");

            await fetchMonitors();

        } catch (err) {
            setError(err.message);
        } finally {
            setDeletingId(null);
        }
    };

    // Start editing a website
    const handleEdit = (monitor) => {
        setEditingId(monitor._id);
        setName(monitor.name);
        setUrl(monitor.url);

        setError("");
        setMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Update an existing website
    const handleUpdateMonitor = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(`${API_URL}/${editingId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, url })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to update website"
                );
            }

            setName("");
            setUrl("");
            setEditingId(null);

            setMessage("Website updated successfully!");

            await fetchMonitors();

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Cancel editing
    const handleCancelEdit = () => {
        setEditingId(null);
        setName("");
        setUrl("");

        setError("");
        setMessage("");
    };

    const renderHistoryPanel = (monitor) => {
        const checks = monitorHistory[monitor._id] || [];
        const pagination = historyPagination[monitor._id];
        const isLoading = historyLoading[monitor._id];
        const historyError = historyErrors[monitor._id];

        return (
            <section className="history-panel">
                <div className="section-heading">
                    <div>
                        <h3>Monitoring history</h3>
                        <p>Recent checks for {monitor.name}</p>
                    </div>
                    <button
                        className="refresh-button"
                        onClick={() =>
                            fetchMonitorHistory(
                                monitor._id,
                                pagination?.page || 1
                            )
                        }
                        disabled={isLoading}
                    >
                        ↻ Refresh
                    </button>
                </div>

                {isLoading ? (
                    <p className="history-message">Loading history...</p>
                ) : historyError ? (
                    <div className="history-message error-message">
                        <p>{historyError}</p>
                        <button
                            className="history-retry-button"
                            onClick={() =>
                                fetchMonitorHistory(
                                    monitor._id,
                                    pagination?.page || 1
                                )
                            }
                        >
                            Retry
                        </button>
                    </div>
                ) : checks.length === 0 ? (
                    <p className="history-message">
                        No monitoring history is available yet.
                    </p>
                ) : (
                    <>
                        <div className="history-table-wrap">
                            <table className="history-table">
                                <thead>
                                    <tr>
                                        <th>Checked at</th>
                                        <th>Status</th>
                                        <th>HTTP code</th>
                                        <th>Response time</th>
                                        <th>Source</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {checks.map((check) => (
                                        <tr key={check._id}>
                                            <td>
                                                {new Date(
                                                    check.checkedAt
                                                ).toLocaleString()}
                                            </td>
                                            <td>
                                                <span
                                                    className={`status ${check.status.toLowerCase()}`}
                                                >
                                                    {check.status}
                                                </span>
                                            </td>
                                            <td>{check.statusCode ?? "—"}</td>
                                            <td>
                                                {check.responseTimeMs !== null
                                                    ? `${check.responseTimeMs} ms`
                                                    : "—"}
                                            </td>
                                            <td>{check.source}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {pagination && pagination.totalPages > 1 && (
                            <div className="history-pagination">
                                <button
                                    className="history-page-button"
                                    onClick={() =>
                                        fetchMonitorHistory(
                                            monitor._id,
                                            pagination.page - 1
                                        )
                                    }
                                    disabled={pagination.page <= 1 || isLoading}
                                >
                                    Previous
                                </button>
                                <span>
                                    Page {pagination.page} of{" "}
                                    {pagination.totalPages}
                                </span>
                                <button
                                    className="history-page-button"
                                    onClick={() =>
                                        fetchMonitorHistory(
                                            monitor._id,
                                            pagination.page + 1
                                        )
                                    }
                                    disabled={
                                        pagination.page >=
                                            pagination.totalPages ||
                                        isLoading
                                    }
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}
            </section>
        );
    };

    // Dashboard statistics
    const onlineCount = monitors.filter(
        (monitor) => monitor.status === "Online"
    ).length;

    const offlineCount = monitors.filter(
        (monitor) => monitor.status === "Offline"
    ).length;

    return (
        <div className="app">

            {/* Header */}
            <header className="topbar">
                <div className="brand">
                    <span className="brand-icon">P</span>
                    <h1>PulseCheck</h1>
                </div>

                <span className="api-status">
                    ● API Connected
                </span>
            </header>

            <main className="container">

                {/* Welcome */}
                <section className="welcome">
                    <div>
                        <p className="eyebrow">
                            MONITORING OVERVIEW
                        </p>

                        <h2>Website Dashboard</h2>

                        <p>
                            Keep track of your website health and performance.
                        </p>
                    </div>
                </section>

                {/* Statistics */}
                <section className="stats">

                    <div className="stat-card">
                        <p>Total Monitors</p>
                        <h2>{monitors.length}</h2>
                    </div>

                    <div className="stat-card">
                        <p>Online</p>
                        <h2 className="online-text">
                            {onlineCount}
                        </h2>
                    </div>

                    <div className="stat-card">
                        <p>Offline</p>
                        <h2 className="offline-text">
                            {offlineCount}
                        </h2>
                    </div>

                </section>

                {/* Add / Edit Website */}
                <section className="panel">

                    <h2>
                        {editingId
                            ? "Edit Website"
                            : "Add New Website"}
                    </h2>

                    <form
                        onSubmit={
                            editingId
                                ? handleUpdateMonitor
                                : handleAddMonitor
                        }
                        className="monitor-form"
                    >

                        <input
                            type="text"
                            placeholder="Website name (e.g. Google)"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />

                        <input
                            type="url"
                            placeholder="Website URL (https://example.com)"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading
                                ? "Saving..."
                                : editingId
                                    ? "Update Website"
                                    : "+ Add Website"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={handleCancelEdit}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                        )}

                    </form>

                    {error && (
                        <p className="error-message">
                            {error}
                        </p>
                    )}

                    {message && (
                        <p className="success-message">
                            {message}
                        </p>
                    )}

                </section>

                {/* Monitor List */}
                <section className="panel">

                    <div className="section-heading">

                        <div>
                            <h2>Your Monitors</h2>
                            <p>
                                Websites registered for monitoring
                            </p>
                        </div>

                        <button
                            className="refresh-button"
                            onClick={fetchMonitors}
                        >
                            ↻ Refresh
                        </button>

                    </div>

                    {monitors.length === 0 ? (

                        <div className="empty-state">
                            <h3>No websites added yet</h3>

                            <p>
                                Add your first website using the form above.
                            </p>
                        </div>

                    ) : (

                        <div className="monitor-list">

                            {monitors.map((monitor) => (

                                <div
                                    className="monitor-entry"
                                    key={monitor._id}
                                >
                                    <div className="monitor-item">

                                    {/* Website information */}
                                    <div className="monitor-info">
                                        <h3>{monitor.name}</h3>
                                        <p>{monitor.url}</p>
                                    </div>

                                    {/* Website status */}
                                    <div className="monitor-details">

                                        <span
                                            className={`status ${monitor.status.toLowerCase()}`}
                                        >
                                            {monitor.status}
                                        </span>

                                        <span>
                                            {monitor.responseTimeMs !== null
                                                ? `${monitor.responseTimeMs} ms`
                                                : "Not checked"}
                                        </span>

                                        <span>
                                            {monitor.statusCode ?? "—"}
                                        </span>

                                    </div>

                                    {/* Action buttons */}
                                    <div className="monitor-actions">

                                        <button
                                            className="history-button"
                                            onClick={() =>
                                                handleToggleHistory(monitor._id)
                                            }
                                        >
                                            {historyMonitorId === monitor._id
                                                ? "Hide history"
                                                : "History"}
                                        </button>

                                        <button
                                            className="history-button"
                                            onClick={() =>
                                                handleToggleGraph(monitor._id)
                                            }
                                        >
                                            {graphMonitorId === monitor._id
                                                ? "Hide graph"
                                                : "Response graph"}
                                        </button>

                                        <button
                                            className="edit-button"
                                            onClick={() =>
                                                handleEdit(monitor)
                                            }
                                            disabled={
                                                editingId !== null ||
                                                pingingId === monitor._id ||
                                                deletingId === monitor._id
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            className="ping-button"
                                            onClick={() =>
                                                handlePing(monitor._id)
                                            }
                                            disabled={
                                                pingingId === monitor._id ||
                                                deletingId === monitor._id ||
                                                editingId !== null
                                            }
                                        >
                                            {pingingId === monitor._id
                                                ? "Pinging..."
                                                : "Ping"}
                                        </button>

                                        <button
                                            className="delete-button"
                                            onClick={() =>
                                                handleDelete(monitor._id)
                                            }
                                            disabled={
                                                deletingId === monitor._id ||
                                                pingingId === monitor._id ||
                                                editingId !== null
                                            }
                                        >
                                            {deletingId === monitor._id
                                                ? "Archiving..."
                                                : "Archive"}
                                        </button>

                                    </div>

                                    </div>
                                    {historyMonitorId === monitor._id &&
                                        renderHistoryPanel(monitor)}
                                    {graphMonitorId === monitor._id && (
                                        <ResponseTimeChart
                                            key={monitor._id}
                                            monitorId={monitor._id}
                                        />
                                    )}
                                </div>

                            ))}

                        </div>

                    )}

                </section>

                <section className="panel archive-panel">
                    <div className="section-heading">
                        <div>
                            <h2>Archived monitors</h2>
                            <p>
                                Archived websites are no longer checked; their
                                history is retained.
                            </p>
                        </div>
                        <button
                            className="refresh-button"
                            onClick={handleToggleArchived}
                        >
                            {showArchived ? "Hide archived" : "Show archived"}
                        </button>
                    </div>

                    {showArchived && (
                        <>
                            {archivedLoading ? (
                                <p className="history-message">
                                    Loading archived monitors...
                                </p>
                            ) : archivedError ? (
                                <div className="history-message error-message">
                                    <p>{archivedError}</p>
                                    <button
                                        className="history-retry-button"
                                        onClick={fetchArchivedMonitors}
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : archivedMonitors.length === 0 ? (
                                <p className="history-message">
                                    No archived monitors.
                                </p>
                            ) : (
                                <div className="monitor-list">
                                    {archivedMonitors.map((monitor) => (
                                        <div
                                            className="monitor-entry"
                                            key={monitor._id}
                                        >
                                            <div className="archived-monitor-item">
                                                <div className="monitor-info">
                                                    <h3>{monitor.name}</h3>
                                                    <p>{monitor.url}</p>
                                                    <small>
                                                        Archived{" "}
                                                        {new Date(
                                                            monitor.archivedAt
                                                        ).toLocaleString()}
                                                    </small>
                                                </div>
                                                <div className="monitor-actions">
                                                    <span className="status unknown">
                                                        Archived
                                                    </span>
                                                    <button
                                                        className="history-button"
                                                        onClick={() =>
                                                            handleToggleHistory(
                                                                monitor._id
                                                            )
                                                        }
                                                    >
                                                        {historyMonitorId ===
                                                        monitor._id
                                                            ? "Hide history"
                                                            : "History"}
                                                    </button>
                                                    <button
                                                        className="history-button"
                                                        onClick={() =>
                                                            handleToggleGraph(
                                                                monitor._id
                                                            )
                                                        }
                                                    >
                                                        {graphMonitorId ===
                                                        monitor._id
                                                            ? "Hide graph"
                                                            : "Response graph"}
                                                    </button>
                                                </div>
                                            </div>
                                            {historyMonitorId === monitor._id &&
                                                renderHistoryPanel(monitor)}
                                            {graphMonitorId === monitor._id && (
                                                <ResponseTimeChart
                                                    key={monitor._id}
                                                    monitorId={monitor._id}
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </section>

            </main>

        </div>
    );
}

export default App;
