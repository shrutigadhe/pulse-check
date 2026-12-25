
const mongoose = require("mongoose");

const monitorSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        url: {
            type: String,
            required: true,
            trim: true,
            validate: {
                validator: function (value) {
                    try {
                        const parsedUrl = new URL(value);

                        return (
                            parsedUrl.protocol === "http:" ||
                            parsedUrl.protocol === "https:"
                        );
                    } catch {
                        return false;
                    }
                },
                message: "Please enter a valid HTTP or HTTPS URL"
            }
        },

        status: {
            type: String,
            enum: ["Unknown", "Online", "Offline", "Error"],
            default: "Unknown"
        },

        statusCode: {
            type: Number,
            default: null
        },

        responseTimeMs: {
            type: Number,
            default: null
        },

        lastChecked: {
            type: Date,
            default: null
        },

        archivedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Monitor", monitorSchema);
