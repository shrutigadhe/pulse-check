function HistoryPanel({ monitor, checks = [], pagination, isLoading, error, onLoadPage }) {
    const currentPage = pagination?.page || 1;

    return (
        <section className="history-panel">
            <div className="section-heading">
                <div>
                    <h3>Monitoring history</h3>
                    <p>Recent checks for {monitor.name}</p>
                </div>
                <button
                    className="refresh-button"
                    onClick={() => onLoadPage(monitor._id, currentPage)}
                    disabled={isLoading}
                >
                    ↻ Refresh
                </button>
            </div>

            {isLoading ? (
                <p className="history-message">Loading history...</p>
            ) : error ? (
                <div className="history-message error-message">
                    <p>{error}</p>
                    <button
                        className="history-retry-button"
                        onClick={() => onLoadPage(monitor._id, currentPage)}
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
                                        <td>{new Date(check.checkedAt).toLocaleString()}</td>
                                        <td>
                                            <span className={`status ${check.status.toLowerCase()}`}>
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
                                onClick={() => onLoadPage(monitor._id, pagination.page - 1)}
                                disabled={pagination.page <= 1}
                            >
                                Previous
                            </button>
                            <span>
                                Page {pagination.page} of {pagination.totalPages}
                            </span>
                            <button
                                className="history-page-button"
                                onClick={() => onLoadPage(monitor._id, pagination.page + 1)}
                                disabled={pagination.page >= pagination.totalPages}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export default HistoryPanel;