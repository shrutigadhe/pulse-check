import { useEffect, useState } from "react";
import { API_URL } from "../apiConfig";

export default function useMonitors(onPinged) {
    const [monitors, setMonitors] = useState([]);
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [pingingId, setPingingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [editingId, setEditingId] = useState(null);

    const clearNotices = () => {
        setError("");
        setMessage("");
    };

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setUrl("");
    };

    // Send a request and throw the API's message if it fails
    const request = async (path, options, fallbackMessage) => {
        const response = await fetch(`${API_URL}${path}`, options);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || fallbackMessage);
        }

        return result;
    };

    const fetchMonitors = async () => {
        try {
            const result = await request("", undefined, "Failed to load monitors");
            setMonitors(result.data);
        } catch (err) {
            setError(err.message);
        }
    };

    useEffect(() => {
        fetchMonitors();
    }, []);

    // Add a new website, or update the one being edited
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        clearNotices();

        const isEditing = editingId !== null;

        try {
            await request(
                isEditing ? `/${editingId}` : "",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, url })
                },
                isEditing ? "Failed to update website" : "Failed to add monitor"
            );

            resetForm();
            setMessage(
                isEditing
                    ? "Website updated successfully!"
                    : "Website added successfully!"
            );
            await fetchMonitors();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handlePing = async (id) => {
        setPingingId(id);
        clearNotices();

        try {
            const result = await request(
                `/${id}/ping`,
                { method: "POST" },
                "Ping failed"
            );

            setMessage(result.message);
            await fetchMonitors();
            await onPinged(id);
        } catch (err) {
            setError(err.message);
        } finally {
            setPingingId(null);
        }
    };

    const handleArchive = async (id) => {
        const confirmed = window.confirm(
            "Archive this website? It will be removed from active monitoring, but its history will be kept."
        );

        if (!confirmed) return;

        setDeletingId(id);
        clearNotices();

        try {
            const result = await request(
                `/${id}`,
                { method: "DELETE" },
                "Failed to delete website"
            );

            setMessage(result.message || "Website archived successfully!");
            await fetchMonitors();
        } catch (err) {
            setError(err.message);
        } finally {
            setDeletingId(null);
        }
    };

    const handleEdit = (monitor) => {
        setEditingId(monitor._id);
        setName(monitor.name);
        setUrl(monitor.url);
        clearNotices();
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCancelEdit = () => {
        resetForm();
        clearNotices();
    };

    return {
        monitors, name, setName, url, setUrl, loading, error, message,
        pingingId, deletingId, editingId,
        fetchMonitors, handleSubmit, handlePing, handleArchive,
        handleEdit, handleCancelEdit
    };
}