const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Monitor = require("../models/Monitor");
const MonitorCheck = require("../models/MonitorCheck");
const {
    getMonitors,
    getMonitorChecks,
    getMonitorResponseTimes,
    deleteMonitor
} = require("../controllers/monitorController");
const { checkMonitor } = require("../services/monitoringService");
const {
    getResponseTimeSeries
} = require("../services/monitorAnalyticsService");
const { runMonitoringCycle } = require("../schedulers/monitorScheduler");

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    }
});

test("monitor checks persist one result with source and monitor snapshots", async () => {
    const originalTransaction = mongoose.connection.transaction;
    const originalCreate = MonitorCheck.create;
    const originalFetch = global.fetch;
    const savedChecks = [];

    mongoose.connection.transaction = async (callback) => callback({});
    MonitorCheck.create = async (documents) => {
        savedChecks.push(...documents);
    };
    global.fetch = async () => ({ status: 503 });

    const monitor = {
        _id: new mongoose.Types.ObjectId(),
        name: "Example",
        url: "http://8.8.8.8",
        status: "Unknown",
        saveCount: 0,
        async save() {
            this.saveCount += 1;
        }
    };

    try {
        const result = await checkMonitor(monitor, { source: "scheduled" });

        assert.deepEqual(result, { safe: true, reachable: false });
        assert.equal(monitor.status, "Offline");
        assert.equal(monitor.statusCode, 503);
        assert.equal(monitor.saveCount, 1);
        assert.equal(savedChecks.length, 1);
        assert.equal(savedChecks[0].monitor.toString(), monitor._id.toString());
        assert.equal(savedChecks[0].monitorNameSnapshot, "Example");
        assert.equal(savedChecks[0].monitorUrlSnapshot, "http://8.8.8.8");
        assert.equal(savedChecks[0].source, "scheduled");
        assert.equal(savedChecks[0].status, "Offline");
        assert.ok(savedChecks[0].checkedAt instanceof Date);
    } finally {
        mongoose.connection.transaction = originalTransaction;
        MonitorCheck.create = originalCreate;
        global.fetch = originalFetch;
    }
});

test("manual checks reject unsafe URLs without fetching or persisting history", async () => {
    const originalTransaction = mongoose.connection.transaction;
    const originalFetch = global.fetch;
    let saveCalled = false;

    mongoose.connection.transaction = async () => {
        assert.fail("An unsafe manual check must not be persisted");
    };
    global.fetch = async () => {
        assert.fail("An unsafe URL must not be fetched");
    };

    try {
        const result = await checkMonitor({
            _id: new mongoose.Types.ObjectId(),
            name: "Local",
            url: "http://127.0.0.1",
            async save() {
                saveCalled = true;
            }
        });

        assert.deepEqual(result, { safe: false, reachable: false });
        assert.equal(saveCalled, false);
    } finally {
        mongoose.connection.transaction = originalTransaction;
        global.fetch = originalFetch;
    }
});

test("active monitor listing excludes archives unless explicitly requested", async () => {
    const originalFind = Monitor.find;
    const filters = [];

    Monitor.find = (filter) => ({
        sort: async () => {
            filters.push(filter);
            return [];
        }
    });

    try {
        const activeResponse = createResponse();
        await getMonitors({ query: {} }, activeResponse);
        assert.deepEqual(filters[0], { archivedAt: null });

        const reportResponse = createResponse();
        await getMonitors(
            { query: { includeArchived: "true" } },
            reportResponse
        );
        assert.deepEqual(filters[1], {});
        assert.equal(reportResponse.statusCode, 200);
    } finally {
        Monitor.find = originalFind;
    }
});

test("history pagination is bounded and remains accessible for archived monitors", async () => {
    const originalFindById = Monitor.findById;
    const originalFind = MonitorCheck.find;
    const originalCount = MonitorCheck.countDocuments;
    const monitorId = new mongoose.Types.ObjectId().toString();
    const checks = [{ status: "Online" }];
    let queryFilter;
    let skip;
    let limit;

    Monitor.findById = async () => ({ archivedAt: new Date() });
    MonitorCheck.find = (filter) => {
        queryFilter = filter;
        return {
            sort() {
                return this;
            },
            skip(value) {
                skip = value;
                return this;
            },
            limit(value) {
                limit = value;
                return this;
            },
            then(resolve, reject) {
                return Promise.resolve(checks).then(resolve, reject);
            }
        };
    };
    MonitorCheck.countDocuments = async () => 3;

    try {
        const response = createResponse();
        await getMonitorChecks(
            {
                params: { id: monitorId },
                query: { page: "2", limit: "2" }
            },
            response
        );

        assert.equal(response.statusCode, 200);
        assert.equal(queryFilter.monitor, monitorId);
        assert.equal(skip, 2);
        assert.equal(limit, 2);
        assert.deepEqual(response.body.data, checks);
        assert.deepEqual(response.body.pagination, {
            page: 2,
            limit: 2,
            total: 3,
            totalPages: 2
        });

        const invalidResponse = createResponse();
        await getMonitorChecks(
            {
                params: { id: monitorId },
                query: { limit: "101" }
            },
            invalidResponse
        );
        assert.equal(invalidResponse.statusCode, 400);
    } finally {
        Monitor.findById = originalFindById;
        MonitorCheck.find = originalFind;
        MonitorCheck.countDocuments = originalCount;
    }
});

test("delete endpoint archives without deleting monitor history", async () => {
    const originalUpdate = Monitor.findOneAndUpdate;
    const monitorId = new mongoose.Types.ObjectId().toString();
    let filter;
    let update;

    Monitor.findOneAndUpdate = async (query, values) => {
        filter = query;
        update = values;
        return { archivedAt: values.archivedAt };
    };

    try {
        const response = createResponse();
        await deleteMonitor({ params: { id: monitorId } }, response);

        assert.equal(response.statusCode, 200);
        assert.match(response.body.message, /archived/i);
        assert.equal(filter._id, monitorId);
        assert.equal(filter.archivedAt, null);
        assert.ok(update.archivedAt instanceof Date);
    } finally {
        Monitor.findOneAndUpdate = originalUpdate;
    }
});

test("scheduled monitoring queries active monitors only", async () => {
    const originalFind = Monitor.find;
    let filter;

    Monitor.find = async (query) => {
        filter = query;
        return [];
    };

    try {
        await runMonitoringCycle();
        assert.deepEqual(filter, { archivedAt: null });
    } finally {
        Monitor.find = originalFind;
    }
});

test("response-time ranges query actual non-null records in timestamp order", async () => {
    const originalFind = MonitorCheck.find;
    const monitorId = new mongoose.Types.ObjectId().toString();
    const points = [
        { checkedAt: new Date(), responseTimeMs: 35, source: "scheduled" }
    ];
    const expectedDurations = {
        "24h": 24 * 60 * 60 * 1000,
        "7d": 7 * 24 * 60 * 60 * 1000,
        "30d": 30 * 24 * 60 * 60 * 1000
    };
    let filter;
    let projection;
    let sort;

    MonitorCheck.find = (query) => {
        filter = query;
        return {
            select(value) {
                projection = value;
                return this;
            },
            sort(value) {
                sort = value;
                return this;
            },
            lean: async () => points
        };
    };

    try {
        for (const [range, duration] of Object.entries(expectedDurations)) {
            const result = await getResponseTimeSeries(monitorId, range);

            assert.equal(result.to.getTime() - result.from.getTime(), duration);
            assert.equal(result.points, points);
            assert.equal(filter.monitor, monitorId);
            assert.deepEqual(filter.responseTimeMs, { $ne: null });
            assert.equal(filter.checkedAt.$gte.getTime(), result.from.getTime());
            assert.equal(filter.checkedAt.$lte.getTime(), result.to.getTime());
        }

        assert.equal(
            projection,
            "checkedAt responseTimeMs status source"
        );
        assert.deepEqual(sort, { checkedAt: 1, _id: 1 });
    } finally {
        MonitorCheck.find = originalFind;
    }
});

test("response-time API supports archived monitors and rejects invalid ranges", async () => {
    const originalFindById = Monitor.findById;
    const originalFind = MonitorCheck.find;
    const monitorId = new mongoose.Types.ObjectId().toString();
    const points = [{
        checkedAt: new Date(),
        responseTimeMs: 42,
        status: "Online",
        source: "scheduled"
    }];

    Monitor.findById = async () => ({ archivedAt: new Date() });
    MonitorCheck.find = () => ({
        select() {
            return this;
        },
        sort() {
            return this;
        },
        lean: async () => points
    });

    try {
        const response = createResponse();
        await getMonitorResponseTimes(
            { params: { id: monitorId }, query: { range: "24h" } },
            response
        );

        assert.equal(response.statusCode, 200);
        assert.equal(response.body.range, "24h");
        assert.deepEqual(response.body.data, points);

        const invalidResponse = createResponse();
        await getMonitorResponseTimes(
            { params: { id: monitorId }, query: { range: "all" } },
            invalidResponse
        );
        assert.equal(invalidResponse.statusCode, 400);
    } finally {
        Monitor.findById = originalFindById;
        MonitorCheck.find = originalFind;
    }
});
