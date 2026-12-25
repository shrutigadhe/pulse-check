function MonitorForm({
    name, url, onNameChange, onUrlChange, onSubmit, onCancel,
    isEditing, loading, error, message
}) {
    return (
        <section className="panel">
            <h2>{isEditing ? "Edit Website" : "Add New Website"}</h2>

            <form onSubmit={onSubmit} className="monitor-form">
                <input
                    type="text"
                    placeholder="Website name (e.g. Google)"
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    required
                />

                <input
                    type="url"
                    placeholder="Website URL (https://example.com)"
                    value={url}
                    onChange={(e) => onUrlChange(e.target.value)}
                    required
                />

                <button type="submit" disabled={loading}>
                    {loading
                        ? "Saving..."
                        : isEditing
                            ? "Update Website"
                            : "+ Add Website"}
                </button>

                {isEditing && (
                    <button
                        type="button"
                        className="cancel-button"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </button>
                )}
            </form>

            {error && <p className="error-message">{error}</p>}
            {message && <p className="success-message">{message}</p>}
        </section>
    );
}

export default MonitorForm;