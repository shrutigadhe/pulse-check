function PanelButtons({ id, panels }) {
    return (
        <>
            <button
                className="history-button"
                onClick={() => panels.toggleHistory(id)}
            >
                {panels.historyMonitorId === id ? "Hide history" : "History"}
            </button>

            <button
                className="history-button"
                onClick={() => panels.toggleGraph(id)}
            >
                {panels.graphMonitorId === id ? "Hide graph" : "Response graph"}
            </button>
        </>
    );
}

export default PanelButtons;