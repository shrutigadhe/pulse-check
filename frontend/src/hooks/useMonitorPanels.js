import { useState } from "react";
import { API_URL } from "../apiConfig";

// Tracks which history panel and response graph are open
export default function useMonitorPanels() {
    const [historyMonitorId, setHistoryMonitorId] = useState(null);
    const [graphMonitorId, setGraphMonitorId] = useState(null);
    const [history, setHistory] = useState({});
    const [pagination, setPagination] = useState({});
    const [historyLoading, setHistoryLoading] = useState({});
    const [historyErrors, setHistoryErrors] = useState({});

    const fetchHistory = async (id, page = 1) => {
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

            setHistory((current) => ({ ...current, [id]: result.data }));
            setPagination((current) => ({ ...current, [id]: result.pagination }));
        } catch (err) {
            setHistoryErrors((current) => ({ ...current, [id]: err.message }));
        } finally {
            setHistoryLoading((current) => ({ ...current, [id]: false }));
        }
    };

    const toggleHistory = (id) => {
        if (historyMonitorId === id) {
            setHistoryMonitorId(null);
            return;
        }

        setHistoryMonitorId(id);

        if (!history[id]) {
            fetchHistory(id);
        }
    };

    const toggleGraph = (id) => {
        setGraphMonitorId((current) => (current === id ? null : id));
    };

    // Reload the open history after a manual ping
    const refreshHistory = async (id) => {
        if (historyMonitorId === id) {
            await fetchHistory(id, pagination[id]?.page || 1);
        }
    };

    return {
        historyMonitorId, graphMonitorId, history, pagination,
        historyLoading, historyErrors,
        fetchHistory, toggleHistory, toggleGraph, refreshHistory
    };
}