
const mongoose = require("mongoose");
const Monitor = require("../models/Monitor");
const MonitorCheck = require("../models/MonitorCheck");
const { checkMonitor } = require("../services/monitoringService");
const {
    getResponseTimeSeries
} = require("../services/monitorAnalyticsService");

// Validate monitor name and URL
const validateMonitorInput = (name, url) => {
    if (name === undefined || url === undefined || name === null || url === null) {
        return "Website name and URL are required";
    }

    if (typeof name !== "string" || typeof url !== "string") {
        return "Name and URL must be text";
    }

    if (!name.trim()) {
        return "Website name cannot be empty";
    }

    if (!url.trim()) {
        return "Website URL cannot be empty";
    }

    try {
        const parsedUrl = new URL(url.trim());

        if (
            parsedUrl.protocol !== "http:" &&
            parsedUrl.protocol !== "https:"
        ) {
            return "Only HTTP and HTTPS URLs are allowed";
        }

        if (!parsedUrl.hostname) {
            return "Please enter a valid website URL";
        }

        if (parsedUrl.username || parsedUrl.password) {
            return "URLs containing usernames or passwords are not allowed";
        }
    } catch {
        return "Please enter a valid website URL";
    }

    return null;
};

// Validate MongoDB ObjectId
const isValidMonitorId = (id) => {
    return mongoose.Types.ObjectId.isValid(id) &&
        /^[a-fA-F0-9]{24}$/.test(id);
};

// GET all monitors
const getMonitors = async (req, res) => {
    try {
        const { includeArchived } = req.query;

        if (
            includeArchived !== undefined &&
            includeArchived !== "true" &&
            includeArchived !== "false"
        ) {
            return res.status(400).json({
                success: false,
                message: "includeArchived must be true or false"
            });
        }

        const filter = includeArchived === "true"
            ? {}
            : { archivedAt: null };
        const monitors = await Monitor.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: monitors.length,
            data: monitors
        });

    } catch (error) {
        console.error("Get monitors error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch monitors"
        });
    }
};

// GET paginated checks for an active or archived monitor
const getMonitorChecks = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidMonitorId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid monitor ID"
            });
        }

        const monitor = await Monitor.findById(id);

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        const rawPage = req.query.page;
        const rawLimit = req.query.limit;
        const rawFrom = req.query.from;
        const rawTo = req.query.to;
        const page = rawPage === undefined ? 1 : Number(rawPage);
        const limit = rawLimit === undefined ? 50 : Number(rawLimit);
        const from = rawFrom === undefined ? null : new Date(rawFrom);
        const to = rawTo === undefined ? null : new Date(rawTo);

        if (
            (rawPage !== undefined && typeof rawPage !== "string") ||
            (rawLimit !== undefined && typeof rawLimit !== "string") ||
            (rawFrom !== undefined && typeof rawFrom !== "string") ||
            (rawTo !== undefined && typeof rawTo !== "string") ||
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100 ||
            !Number.isSafeInteger((page - 1) * limit) ||
            (from && Number.isNaN(from.getTime())) ||
            (to && Number.isNaN(to.getTime())) ||
            (from && to && from > to)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid history pagination or time range"
            });
        }

        const filter = { monitor: id };
        if (from || to) {
            filter.checkedAt = {};
            if (from) filter.checkedAt.$gte = from;
            if (to) filter.checkedAt.$lte = to;
        }

        const skip = (page - 1) * limit;
        const [checks, total] = await Promise.all([
            MonitorCheck.find(filter)
                .sort({ checkedAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),
            MonitorCheck.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            data: checks,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Get monitor history error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch monitor history"
        });
    }
};

// GET real response-time points for a selected time range
const getMonitorResponseTimes = async (req, res) => {
    try {
        const { id } = req.params;
        const { range } = req.query;

        if (!isValidMonitorId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid monitor ID"
            });
        }

        if (!["24h", "7d", "30d"].includes(range)) {
            return res.status(400).json({
                success: false,
                message: "range must be 24h, 7d, or 30d"
            });
        }

        const monitor = await Monitor.findById(id);

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        const { from, to, points } = await getResponseTimeSeries(id, range);

        return res.status(200).json({
            success: true,
            range,
            from,
            to,
            count: points.length,
            data: points
        });
    } catch (error) {
        console.error("Get response-time history error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch response-time history"
        });
    }
};

// POST create a monitor
const createMonitor = async (req, res) => {
    try {
        const { name, url } = req.body;

        const validationError = validateMonitorInput(name, url);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const monitor = await Monitor.create({
            name: name.trim(),
            url: url.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Monitor created successfully",
            data: monitor
        });

    } catch (error) {
        console.error("Create monitor error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create monitor"
        });
    }
};

// POST ping a website
const pingMonitor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidMonitorId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid monitor ID"
            });
        }

        const monitor = await Monitor.findOne({
            _id: id,
            archivedAt: null
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        const result = await checkMonitor(monitor);

        if (!result.safe) {
            return res.status(400).json({
                success: false,
                message: "URL is invalid or points to a restricted address"
            });
        }

        return res.status(200).json({
            success: true,
            message: result.reachable
                ? "Website checked successfully"
                : "Website is unreachable",
            data: monitor
        });

    } catch (error) {
        console.error("Ping monitor error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to ping website"
        });
    }
};

// DELETE a monitor
const deleteMonitor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidMonitorId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid monitor ID"
            });
        }

        const monitor = await Monitor.findOneAndUpdate(
            {
                _id: id,
                archivedAt: null
            },
            { archivedAt: new Date() },
            { new: true }
        );

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Monitor archived successfully"
        });

    } catch (error) {
        console.error("Delete monitor error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete monitor"
        });
    }
};

// UPDATE a monitor
const updateMonitor = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, url } = req.body;

        if (!isValidMonitorId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid monitor ID"
            });
        }

        const validationError = validateMonitorInput(name, url);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        // Keep the remaining update code below this.

        const monitor = await Monitor.findOneAndUpdate(
            {
                _id: id,
                archivedAt: null
            },
            {
                name: name.trim(),
                url: url.trim(),
                status: "Unknown",
                statusCode: null,
                responseTimeMs: null,
                lastChecked: null
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Monitor updated successfully",
            data: monitor
        });

    } catch (error) {
        console.error("Update monitor error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update monitor"
        });
    }
};

module.exports = {
    getMonitors,
    getMonitorChecks,
    getMonitorResponseTimes,
    createMonitor,
    pingMonitor,
    deleteMonitor,
    updateMonitor
};
