const mongoose = require("mongoose");

const monitorCheckSchema = new mongoose.Schema(
    {
        monitor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Monitor",
            required: true
        },

        monitorNameSnapshot: {
            type: String,
            required: true
        },

        monitorUrlSnapshot: {
            type: String,
            required: true
        },

        status: {
            type: String,
            enum: ["Online", "Offline", "Error"],
            required: true
        },

        statusCode: {
            type: Number,
            default: null
        },

        responseTimeMs: {
            type: Number,
            default: null
        },

        checkedAt: {
            type: Date,
            required: true
        },

        source: {
            type: String,
            enum: ["manual", "scheduled"],
            required: true
        }
    },
    {
        timestamps: true
    }
);

monitorCheckSchema.index({ monitor: 1, checkedAt: -1, _id: -1 });

module.exports = mongoose.model("MonitorCheck", monitorCheckSchema);
