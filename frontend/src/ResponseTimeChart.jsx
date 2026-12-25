import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/monitors";
const GAP_THRESHOLD_MS = 15 * 60 * 1000;
const RANGES = [
    { value: "24h", label: "24 hours" },
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" }
];

const CHART = {
    width: 760,
    height: 360,
    left: 72,
    right: 20,
    top: 28,
    bottom: 68
};

const formatExactTimestamp = (value) =>
    new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZoneName: "short"
    }).format(new Date(value));

const getLocalDateKey = (date) =>
    `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

const formatDayTick = (time, range) => {
    const options = range === "7d"
        ? { weekday: "short", day: "numeric", month: "short" }
        : { day: "numeric", month: "short" };

    return new Intl.DateTimeFormat(undefined, options).format(new Date(time));
};

const getCalendarDayTicks = (start, end, range, intervalDays, plotWidth) => {
    const ticks = [];
    const seenDates = new Set();
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);

    while (cursor.getTime() <= end) {
        const dateKey = getLocalDateKey(cursor);

        if (!seenDates.has(dateKey)) {
            seenDates.add(dateKey);
            const noon = new Date(cursor);
            noon.setHours(12, 0, 0, 0);
            const time = Math.min(end, Math.max(start, noon.getTime()));

            ticks.push({
                time,
                label: formatDayTick(time, range)
            });
        }

        cursor.setDate(cursor.getDate() + intervalDays);
        cursor.setHours(0, 0, 0, 0);
    }

    return ticks.map((tick) => ({
        ...tick,
        x: CHART.left +
            ((tick.time - start) / (end - start)) * plotWidth
    }));
};

const getHourlyTicks = (start, end, plotWidth, selectedRangeCrossesMidnight) => {
    const totalMinutes = Math.max((end - start) / (60 * 1000), 1);
    const maxLabels = Math.max(Math.floor(plotWidth / 72), 2);
    const minimumStep = totalMinutes / (maxLabels - 1);
    const intervalMinutes = [
        5, 10, 15, 30, 60, 120, 180, 240, 360, 480, 720, 1440
    ].find((interval) => interval >= minimumStep) || 1440;

    const cursor = new Date(start);
    cursor.setSeconds(0, 0);
    const minuteOfDay = cursor.getHours() * 60 + cursor.getMinutes();
    const remainder = minuteOfDay % intervalMinutes;
    if (remainder !== 0) {
        cursor.setMinutes(cursor.getMinutes() + intervalMinutes - remainder);
    }
    if (cursor.getTime() <= start) {
        cursor.setMinutes(cursor.getMinutes() + intervalMinutes);
    }

    const ticks = [];
    while (cursor.getTime() <= end) {
        const previousTick = ticks[ticks.length - 1];
        const dateChanged = previousTick &&
            getLocalDateKey(new Date(previousTick.time)) !==
                getLocalDateKey(cursor);
        const dateSuffix = selectedRangeCrossesMidnight &&
            (dateChanged || cursor.getHours() === 0)
            ? new Intl.DateTimeFormat(undefined, {
                day: "numeric",
                month: "short"
            }).format(cursor)
            : null;
        const label = new Intl.DateTimeFormat(undefined, {
            hour: "2-digit",
            minute: "2-digit"
        }).format(cursor);

        ticks.push({
            time: cursor.getTime(),
            label,
            dateSuffix,
            x: CHART.left +
                ((cursor.getTime() - start) / (end - start)) * plotWidth
        });
        cursor.setMinutes(cursor.getMinutes() + intervalMinutes);
    }

    return ticks;
};

const getAdaptiveTicks = (
    range,
    start,
    end,
    plotWidth,
    selectedRangeCrossesMidnight
) => {
    if (range === "24h") {
        return getHourlyTicks(
            start,
            end,
            plotWidth,
            selectedRangeCrossesMidnight
        );
    }

    if (range === "7d") {
        return getCalendarDayTicks(start, end, range, 1, plotWidth);
    }

    const totalDays = (end - start) / (24 * 60 * 60 * 1000);
    const maxLabels = Math.max(Math.floor(plotWidth / 72), 2);
    const intervalDays = totalDays / (maxLabels - 1) > 7 ? 14 : 7;

    return getCalendarDayTicks(start, end, range, intervalDays, plotWidth);
};

const getDisplayTimeBounds = (points) => {
    const firstTime = points[0].time;
    const lastTime = points[points.length - 1].time;

    if (firstTime === lastTime) {
        const padding = 30 * 60 * 1000;
        return {
            start: firstTime - padding,
            end: lastTime + padding
        };
    }

    const padding = Math.max((lastTime - firstTime) * 0.08, 60 * 1000);
    return {
        start: firstTime - padding,
        end: lastTime + padding
    };
};

const getMarkerGroups = (coordinates) => {
    const markerSpacing = 14;
    const markerSpacingSquared = markerSpacing * markerSpacing;
    const parent = coordinates.map((_, index) => index);
    const find = (index) => {
        if (parent[index] !== index) {
            parent[index] = find(parent[index]);
        }

        return parent[index];
    }

    const union = (first, second) => {
        parent[find(first)] = find(second);
    };
    const cells = new Map();

    coordinates.forEach((coordinate, index) => {
        const cellX = Math.floor(coordinate.x / markerSpacing);
        const cellY = Math.floor(coordinate.y / markerSpacing);

        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
                const nearby = cells.get(
                    `${cellX + offsetX}:${cellY + offsetY}`
                ) || [];

                for (const otherIndex of nearby) {
                    const other = coordinates[otherIndex];
                    const distanceX = coordinate.x - other.x;
                    const distanceY = coordinate.y - other.y;

                    if (
                        distanceX * distanceX + distanceY * distanceY <
                        markerSpacingSquared
                    ) {
                        union(index, otherIndex);
                    }
                }
            }
        }

        const key = `${cellX}:${cellY}`;
        const cell = cells.get(key) || [];
        cell.push(index);
        cells.set(key, cell);
    });

    const groupedCoordinates = new Map();
    coordinates.forEach((coordinate, index) => {
        const root = find(index);
        const group = groupedCoordinates.get(root) || [];
        group.push(coordinate);
        groupedCoordinates.set(root, group);
    });

    return [...groupedCoordinates.values()].map((group) => ({
        x: group.reduce((total, item) => total + item.x, 0) / group.length,
        y: group.reduce((total, item) => total + item.y, 0) / group.length,
        points: group
    }));
};

function ResponseTimeChart({ monitorId }) {
    const [range, setRange] = useState("24h");
    const [series, setSeries] = useState({ from: null, to: null, points: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const loadSeries = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/${monitorId}/response-times?range=${range}`
                );
                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Failed to load response-time data"
                    );
                }

                if (!cancelled) {
                    setSeries({
                        from: result.from,
                        to: result.to,
                        points: Array.isArray(result.data) ? result.data : []
                    });
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                    setSeries({ from: null, to: null, points: [] });
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadSeries();

        return () => {
            cancelled = true;
        };
    }, [monitorId, range, reloadKey]);

    const handleRangeChange = (nextRange) => {
        if (nextRange === range) {
            return;
        }

        setLoading(true);
        setError("");
        setRange(nextRange);
    };

    const handleRetry = () => {
        setLoading(true);
        setError("");
        setReloadKey((current) => current + 1);
    };

    const returnedPoints = Array.isArray(series.points) ? series.points : [];
    const points = returnedPoints
        .map((point) => ({
            ...point,
            time: new Date(point.checkedAt).getTime()
        }))
        .filter((point) =>
            Number.isFinite(point.time) &&
            typeof point.responseTimeMs === "number" &&
            Number.isFinite(point.responseTimeMs) &&
            point.responseTimeMs >= 0
        )
        .sort((a, b) => a.time - b.time);
    const invalidPointCount = returnedPoints.length - points.length;

    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const displayBounds = points.length
        ? getDisplayTimeBounds(points)
        : { start: 0, end: 1 };
    const timeSpan = displayBounds.end - displayBounds.start;

    const values = points.map((point) => point.responseTimeMs);
    const minimumValue = values.length ? Math.min(...values) : 0;
    const maximumValue = values.length ? Math.max(...values) : 1;
    const valueSpan = maximumValue - minimumValue;
    const valuePadding = valueSpan > 0
        ? valueSpan * 0.18
        : Math.max(maximumValue * 0.18, 5);
    const yMinimum = Math.max(0, minimumValue - valuePadding);
    const yMaximum = maximumValue + valuePadding || 1;
    const ySpan = yMaximum - yMinimum || 1;

    const coordinates = points.map((point) => ({
        point,
        x: CHART.left +
            ((point.time - displayBounds.start) / timeSpan) * plotWidth,
        y: CHART.top +
            plotHeight -
            ((point.responseTimeMs - yMinimum) / ySpan) * plotHeight
    }));
    const markerGroups = getMarkerGroups(coordinates);
    const lineSegments = [];

    for (let index = 1; index < coordinates.length; index += 1) {
        const previous = coordinates[index - 1];
        const current = coordinates[index];

        if (current.point.time - previous.point.time <= GAP_THRESHOLD_MS) {
            lineSegments.push({ from: previous, to: current });
        }
    }

    const yTicks = Array.from({ length: 5 }, (_, index) => {
        const fraction = index / 4;
        return {
            y: CHART.top + plotHeight * fraction,
            value: yMaximum - ySpan * fraction
        };
    });
    const selectedRangeCrossesMidnight = Boolean(
        series.from &&
        series.to &&
        getLocalDateKey(new Date(series.from)) !==
            getLocalDateKey(new Date(series.to))
    );
    const xTicks = points.length
        ? getAdaptiveTicks(
            range,
            displayBounds.start,
            displayBounds.end,
            plotWidth,
            selectedRangeCrossesMidnight
        )
        : [];
    const selectedRangeLabel = RANGES.find(
        (option) => option.value === range
    )?.label;
    const observedSpanLabel = points.length === 1
        ? `One observation at ${formatExactTimestamp(points[0].checkedAt)}`
        : points.length > 1
            ? `${formatExactTimestamp(points[0].checkedAt)} – ${formatExactTimestamp(
                points[points.length - 1].checkedAt
            )}`
            : "No observations";

    return (
        <section className="response-chart-panel">
            <div className="response-chart-heading">
                <div>
                    <h3>Response time</h3>
                    <p>Measured response time in milliseconds</p>
                </div>
                <div className="response-chart-ranges" aria-label="Time range">
                    {RANGES.map((option) => (
                        <button
                            className={`response-range-button ${
                                range === option.value ? "active" : ""
                            }`}
                            key={option.value}
                            onClick={() => handleRangeChange(option.value)}
                            disabled={loading}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="response-chart-period">
                <span>
                    <strong>Selected period:</strong> Last {selectedRangeLabel}
                </span>
                <span>
                    <strong>Observed data:</strong> {observedSpanLabel}
                </span>
            </div>

            {loading ? (
                <p className="history-message">Loading response-time data...</p>
            ) : error ? (
                <div className="history-message error-message">
                    <p>{error}</p>
                    <button
                        className="history-retry-button"
                        onClick={handleRetry}
                    >
                        Retry
                    </button>
                </div>
            ) : points.length === 0 ? (
                <p className="history-message">
                    No valid response-time observations are available for this
                    period.
                </p>
            ) : (
                <>
                    <p className="response-chart-scale-note">
                        Vertical scale is fitted to the observed response-time
                        values. Markers grouped together represent overlapping
                        samples; hover or focus a marker to inspect their exact
                        records. Line segments stop across gaps greater than 15
                        minutes.
                    </p>
                    {invalidPointCount > 0 && (
                        <p className="response-chart-data-warning">
                            {invalidPointCount} returned record
                            {invalidPointCount === 1 ? " was" : "s were"} not
                            plotted because its timestamp or response time was
                            invalid.
                        </p>
                    )}
                    {points.length === 1 && (
                        <p className="history-message">
                            One measurement is available; a trend needs at
                            least two observations.
                        </p>
                    )}
                    <div className="response-chart-scroll">
                        <svg
                            className={`response-chart-svg response-chart-${range}`}
                            viewBox={`0 0 ${CHART.width} ${CHART.height}`}
                            role="img"
                            aria-label={`Response time for the last ${selectedRangeLabel}; observed data from ${observedSpanLabel}`}
                        >
                            {yTicks.map(({ y, value }, index) => (
                                <g key={index}>
                                    <line
                                        className="response-chart-grid"
                                        x1={CHART.left}
                                        x2={CHART.width - CHART.right}
                                        y1={y}
                                        y2={y}
                                    />
                                    <text
                                        className="response-chart-label"
                                        x={CHART.left - 10}
                                        y={y + 4}
                                        textAnchor="end"
                                    >
                                        {Number(value.toFixed(1))} ms
                                    </text>
                                </g>
                            ))}

                            <line
                                className="response-chart-axis"
                                x1={CHART.left}
                                x2={CHART.left}
                                y1={CHART.top}
                                y2={CHART.height - CHART.bottom}
                            />
                            <line
                                className="response-chart-axis"
                                x1={CHART.left}
                                x2={CHART.width - CHART.right}
                                y1={CHART.height - CHART.bottom}
                                y2={CHART.height - CHART.bottom}
                            />

                            {xTicks.map(({ x, label, dateSuffix }, index) => (
                                <g key={index}>
                                    <line
                                        className="response-chart-tick"
                                        x1={x}
                                        x2={x}
                                        y1={CHART.height - CHART.bottom}
                                        y2={CHART.height - CHART.bottom + 5}
                                    />
                                    <text
                                        className="response-chart-label"
                                        x={x}
                                        y={CHART.height - 38}
                                        textAnchor={
                                            index === 0
                                                ? "start"
                                                : index === xTicks.length - 1
                                                    ? "end"
                                                    : "middle"
                                        }
                                    >
                                        <tspan x={x}>{label}</tspan>
                                        {dateSuffix && (
                                                <tspan x={x} dy="13">
                                                    {dateSuffix}
                                                </tspan>
                                        )}
                                    </text>
                                </g>
                            ))}

                            {lineSegments.map(({ from, to }, index) => (
                                <line
                                    className="response-chart-line"
                                    key={`${from.point._id}-${to.point._id}-${index}`}
                                    x1={from.x}
                                    y1={from.y}
                                    x2={to.x}
                                    y2={to.y}
                                />
                            ))}

                            {markerGroups.map((group, index) => {
                                const grouped = group.points.length > 1;
                                const title = group.points
                                    .map(({ point }) =>
                                        `${formatExactTimestamp(point.checkedAt)} · ${point.responseTimeMs} ms · ${point.status} · ${point.source}`
                                    )
                                    .join("\n");

                                return (
                                    <g
                                        className="response-chart-marker"
                                        key={`group-${index}`}
                                        tabIndex="0"
                                        role="img"
                                        aria-label={title}
                                    >
                                        <title>{title}</title>
                                        <circle
                                            className={
                                                grouped
                                                    ? "response-chart-cluster"
                                                    : "response-chart-point"
                                            }
                                            cx={group.x}
                                            cy={group.y}
                                            r={grouped ? 7 : 4}
                                        />
                                        {grouped && (
                                            <text
                                                className="response-chart-cluster-count"
                                                x={group.x}
                                                y={group.y + 3}
                                                textAnchor="middle"
                                            >
                                                {group.points.length}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                    <div className="response-chart-footer">
                        <span>
                            {points.length} recorded observation
                            {points.length === 1 ? "" : "s"}
                        </span>
                        <span>
                            Y-axis shown from {Math.round(yMinimum)} to{" "}
                            {Math.round(yMaximum)} ms
                        </span>
                    </div>
                </>
            )}
        </section>
    );
}

export default ResponseTimeChart;
