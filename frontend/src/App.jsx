import "./App.css";
import useMonitors from "./hooks/useMonitors";
import useMonitorPanels from "./hooks/useMonitorPanels";
import StatsCards from "./components/StatsCards";
import MonitorForm from "./components/MonitorForm";
import MonitorCard from "./components/MonitorCard";
import ArchivedMonitors from "./components/ArchivedMonitors";

function App() {
    const panels = useMonitorPanels();
    const {
        monitors, name, setName, url, setUrl, loading, error, message,
        pingingId, deletingId, editingId,
        fetchMonitors, handleSubmit, handlePing, handleArchive,
        handleEdit, handleCancelEdit
    } = useMonitors(panels.refreshHistory);

    return (
        <div className="app">
            <header className="topbar">
                <div className="brand">
                    <span className="brand-icon">P</span>
                    <h1>PulseCheck</h1>
                </div>
            </header>

            <main className="container">
                <section className="welcome">
                    <div>
                        <p className="eyebrow">MONITORING OVERVIEW</p>
                        <h2>Website Dashboard</h2>
                        <p>Keep track of your website health and performance.</p>
                    </div>
                </section>

                <StatsCards monitors={monitors} />

                <MonitorForm
                    name={name}
                    url={url}
                    onNameChange={setName}
                    onUrlChange={setUrl}
                    onSubmit={handleSubmit}
                    onCancel={handleCancelEdit}
                    isEditing={editingId !== null}
                    loading={loading}
                    error={error}
                    message={message}
                />

                <section className="panel">
                    <div className="section-heading">
                        <div>
                            <h2>Your Monitors</h2>
                            <p>Websites registered for monitoring</p>
                        </div>
                        <button className="refresh-button" onClick={fetchMonitors}>
                            ↻ Refresh
                        </button>
                    </div>

                    {monitors.length === 0 ? (
                        <div className="empty-state">
                            <h3>No websites added yet</h3>
                            <p>Add your first website using the form above.</p>
                        </div>
                    ) : (
                        <div className="monitor-list">
                            {monitors.map((monitor) => (
                                <MonitorCard
                                    key={monitor._id}
                                    monitor={monitor}
                                    panels={panels}
                                    pingingId={pingingId}
                                    deletingId={deletingId}
                                    editingId={editingId}
                                    onEdit={handleEdit}
                                    onPing={handlePing}
                                    onArchive={handleArchive}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <ArchivedMonitors panels={panels} />
            </main>
        </div>
    );
}

export default App;