
const express = require("express");
const router = express.Router();

const {
    getMonitors,
    getMonitorChecks,
    getMonitorResponseTimes,
    createMonitor,
    pingMonitor,
    deleteMonitor,
    updateMonitor
} = require("../controllers/monitorController");

router.get("/", getMonitors);
router.get("/:id/response-times", getMonitorResponseTimes);
router.get("/:id/checks", getMonitorChecks);
router.post("/", createMonitor);
router.post("/:id/ping", pingMonitor);
router.delete("/:id", deleteMonitor);
router.put("/:id", updateMonitor);

module.exports = router;
