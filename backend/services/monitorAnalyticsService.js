const MonitorCheck = require("../models/MonitorCheck");

const RANGE_DURATION_MS = {
    "24h": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
    "30d": 30 * 24 * 60 * 60 * 1000
};

const getResponseTimeSeries = async (monitorId, range) => {
    const durationMs = RANGE_DURATION_MS[range];

    if (!durationMs) {
        throw new Error("Unsupported response-time range");
    }

    const to = new Date();
    const from = new Date(to.getTime() - durationMs);
    const points = await MonitorCheck.find({
        monitor: monitorId,
        checkedAt: { $gte: from, $lte: to },
        responseTimeMs: { $ne: null }
    })
        .select("checkedAt responseTimeMs status source")
        .sort({ checkedAt: 1, _id: 1 })
        .lean();

    return { from, to, points };
};

module.exports = { getResponseTimeSeries };
