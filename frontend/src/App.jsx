
import { useEffect, useState } from "react";
import "./App.css";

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

        } catch (err) {
            setError(err.message);
        } finally {
            setPingingId(null);
        }
    };

    // Delete a website
    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this website?"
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

            setMessage("Website deleted successfully!");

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
                                    className="monitor-item"
                                    key={monitor._id}
                                >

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
                                                ? "Deleting..."
                                                : "Delete"}
                                        </button>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </section>

            </main>

        </div>
    );
}

export default App;
