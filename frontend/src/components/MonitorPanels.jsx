import HistoryPanel from "./HistoryPanel";
import ResponseTimeChart from "../ResponseTimeChart";

function MonitorPanels({ monitor, panels }) {
    const id = monitor._id;

    return (
        <>
            {panels.historyMonitorId === id && (
                <HistoryPanel
                    monitor={monitor}
                    checks={panels.history[id]}
                    pagination={panels.pagination[id]}
                    isLoading={panels.historyLoading[id]}
                    error={panels.historyErrors[id]}
                    onLoadPage={panels.fetchHistory}
                />
            )}

            {panels.graphMonitorId === id && (
                <ResponseTimeChart key={id} monitorId={id} />
            )}
        </>
    );
}

export default MonitorPanels;