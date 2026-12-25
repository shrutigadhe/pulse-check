const cron = require("node-cron");
const Monitor = require("../models/Monitor");
const { checkMonitor } = require("../services/monitoringService");

let isRunning = false;

const runMonitoringCycle = async () => {
    if (isRunning) {
        console.log("Skipping scheduled monitoring run; previous run is active");
        return;
    }

    isRunning = true;

    try {
        const monitors = await Monitor.find({ archivedAt: null });

        for (const monitor of monitors) {
            try {
                await checkMonitor(monitor, {
                    recordUnsafe: true,
                    source: "scheduled"
                });
            } catch (error) {
                console.error(`Scheduled check failed for ${monitor.url}:`, error);
            }
        }
    } catch (error) {
        console.error("Scheduled monitoring run failed:", error);
    } finally {
        isRunning = false;
    }
};

const startMonitorScheduler = () => {
    return cron.schedule("*/5 * * * *", runMonitoringCycle);
};

module.exports = { startMonitorScheduler, runMonitoringCycle };
