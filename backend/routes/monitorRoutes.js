
const express = require("express");
const router = express.Router();

const {
    getMonitors,
    createMonitor,
    pingMonitor,
    deleteMonitor,
    updateMonitor
} = require("../controllers/monitorController");

router.get("/", getMonitors);
router.post("/", createMonitor);
router.post("/:id/ping", pingMonitor);
router.delete("/:id", deleteMonitor);
router.put("/:id", updateMonitor);

module.exports = router;
