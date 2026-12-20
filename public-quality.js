/* Shared public observation checks — no market-price estimates. */
(function (root) {
    "use strict";
    const DAY = 86400000;
    function inspect(record, updatedAt, now = Date.now()) {
        if (!record || record.status !== "available" ||
            !Number.isFinite(record.value)) {
            return { usable: false, label: "Unavailable" };
        }
        const date = record.observation_date;
        const observation = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
            ? Date.parse(date + "T00:00:00Z") : NaN;
        const retrieved = Date.parse(updatedAt);
        if (!Number.isFinite(observation) || !Number.isFinite(retrieved) ||
            new Date(observation).toISOString().slice(0, 10) !== date ||
            observation > now + DAY || retrieved > now + 300000) {
            return { usable: false, label: "Invalid timestamp" };
        }
        const ageDays = Math.max(0, Math.floor((now - observation) / DAY));
        const maxAge = Number.isFinite(record.max_age_days)
            ? record.max_age_days : record.source === "Federal Reserve" ? 10 : 7;
        if (ageDays > maxAge || now - retrieved > 36 * 3600000) {
            return { usable: false, label: "Stale data", ageDays };
        }
        return { usable: true, label: "Recent published observation", ageDays };
    }
    const api = { inspect };
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.MarketPulseQuality = api;
})(globalThis);
