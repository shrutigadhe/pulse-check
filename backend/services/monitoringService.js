const dns = require("dns").promises;
const net = require("net");
const mongoose = require("mongoose");
const MonitorCheck = require("../models/MonitorCheck");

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

const saveMonitorCheck = async (monitor, result, source) => {
    const checkedAt = new Date();

    await mongoose.connection.transaction(async (session) => {
        monitor.status = result.status;
        monitor.statusCode = result.statusCode;
        monitor.responseTimeMs = result.responseTimeMs;
        monitor.lastChecked = checkedAt;

        await monitor.save({ session });
        await MonitorCheck.create(
            [{
                monitor: monitor._id,
                monitorNameSnapshot: monitor.name,
                monitorUrlSnapshot: monitor.url,
                status: result.status,
                statusCode: result.statusCode,
                responseTimeMs: result.responseTimeMs,
                checkedAt,
                source
            }],
            { session }
        );
    });
};

const checkMonitor = async (
    monitor,
    { recordUnsafe = false, source = "manual" } = {}
) => {
    const safe = await isSafeUrl(monitor.url);

    if (!safe) {
        if (recordUnsafe) {
            await saveMonitorCheck(
                monitor,
                {
                    status: "Error",
                    statusCode: null,
                    responseTimeMs: null
                },
                source
            );
        }

        return { safe: false, reachable: false };
    }

    const startTime = Date.now();
    let result;

    try {
        const response = await fetch(monitor.url, {
            method: "GET",
            signal: AbortSignal.timeout(8000),
            redirect: "manual"
        });

        result = {
            status: response.status >= 400 ? "Offline" : "Online",
            statusCode: response.status,
            responseTimeMs: Date.now() - startTime
        };
    } catch (error) {
        result = {
            status: "Offline",
            statusCode: null,
            responseTimeMs: Date.now() - startTime
        };
    }

    await saveMonitorCheck(monitor, result, source);

    return {
        safe: true,
        reachable: result.status === "Online"
    };
};

module.exports = { checkMonitor };
