const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const monitorRoutes = require("./routes/monitorRoutes");
const { startMonitorScheduler } = require("./schedulers/monitorScheduler");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/monitors", monitorRoutes);

app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "PulseCheck API is running!"
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();
    startMonitorScheduler();

    app.listen(PORT, () => {
        console.log(`PulseCheck server running on port ${PORT}`);
    });
};

startServer();