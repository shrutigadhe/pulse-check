function StatsCards({ monitors }) {
    const countByStatus = (status) =>
        monitors.filter((monitor) => monitor.status === status).length;

    return (
        <section className="stats">
            <div className="stat-card">
                <p>Total Monitors</p>
                <h2>{monitors.length}</h2>
            </div>

            <div className="stat-card">
                <p>Online</p>
                <h2 className="online-text">{countByStatus("Online")}</h2>
            </div>

            <div className="stat-card">
                <p>Offline</p>
                <h2 className="offline-text">{countByStatus("Offline")}</h2>
            </div>
        </section>
    );
}

export default StatsCards;