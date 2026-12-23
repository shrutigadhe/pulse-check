
const dns = require("dns").promises;
const net = require("net");
const mongoose = require("mongoose");
const Monitor = require("../models/Monitor");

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

// Check whether an IPv4 address belongs to a restricted range
const isPrivateIPv4 = (ip) => {
    if (!net.isIPv4(ip)) return true;

    const parts = ip.split(".").map(Number);
    const [a, b, c] = parts;

    return (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 192 && b === 0 && (c === 0 || c === 2)) ||
        (a === 198 && (b === 18 || b === 19)) ||
        (a === 198 && b === 51 && c === 100) ||
        (a === 203 && b === 0 && c === 113) ||
        a >= 224
    );
};

// Validate website URL and its DNS addresses
const isSafeUrl = async (url) => {
    try {
        const parsed = new URL(url);

        if (!["http:", "https:"].includes(parsed.protocol)) {
            return false;
        }

        if (parsed.username || parsed.password) {
            return false;
        }

        const hostname = parsed.hostname
            .toLowerCase()
            .replace(/^\[|\]$/g, "");

        if (
            !hostname ||
            hostname === "localhost" ||
            hostname.endsWith(".localhost") ||
            hostname.endsWith(".local")
        ) {
            return false;
        }

        // Reject IPv6 addresses in this version
        if (net.isIPv6(hostname)) {
            return false;
        }

        // Check direct IPv4 addresses
        if (net.isIPv4(hostname)) {
            return !isPrivateIPv4(hostname);
        }

        // Resolve hostname using IPv4 only
        const addresses = await dns.lookup(hostname, {
            all: true,
            family: 4,
            verbatim: true
        });

        if (addresses.length === 0) {
            return false;
        }

        // Reject if any resolved address is restricted
        return addresses.every(({ address }) => {
            return !isPrivateIPv4(address);
        });

    } catch (error) {
        return false;
    }
};

// GET all monitors
const getMonitors = async (req, res) => {
    try {
        const monitors = await Monitor.find().sort({ createdAt: -1 });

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

        const monitor = await Monitor.findById(id);

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        // Validate URL before making the request
        const safe = await isSafeUrl(monitor.url);

        if (!safe) {
            return res.status(400).json({
                success: false,
                message: "URL is invalid or points to a restricted address"
            });
        }

        const startTime = Date.now();

        try {
            const response = await fetch(monitor.url, {
                method: "GET",
                signal: AbortSignal.timeout(8000),
                redirect: "manual"
            });

            const responseTimeMs = Date.now() - startTime;

            monitor.status = "Online";
            monitor.statusCode = response.status;
            monitor.responseTimeMs = responseTimeMs;
            monitor.lastChecked = new Date();

            await monitor.save();

            return res.status(200).json({
                success: true,
                message: "Website checked successfully",
                data: monitor
            });

        } catch (error) {
            const responseTimeMs = Date.now() - startTime;

            monitor.status = "Offline";
            monitor.statusCode = null;
            monitor.responseTimeMs = responseTimeMs;
            monitor.lastChecked = new Date();

            await monitor.save();

            return res.status(200).json({
                success: true,
                message: "Website is unreachable",
                data: monitor
            });
        }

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

        const monitor = await Monitor.findByIdAndDelete(id);

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Monitor deleted successfully"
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

        const monitor = await Monitor.findByIdAndUpdate(
            id,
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
    createMonitor,
    pingMonitor,
    deleteMonitor,
    updateMonitor
};
