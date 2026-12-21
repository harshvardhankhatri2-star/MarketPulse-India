/* A single refresh coordinator for all published economic-data views. */
(function (root) {
    "use strict";

    function createRefreshManager(fetchSnapshot, now = () => new Date().toISOString()) {
        let state = { snapshot: null, checkedAt: null, error: false, busy: false };
        let pending = null;
        const listeners = new Set();
        function publish() {
            for (const listener of listeners) {
                try { listener(state); }
                catch (error) { console.error("Refresh listener failed", error); }
            }
        }
        function subscribe(listener) {
            listeners.add(listener);
            listener(state);
            return () => listeners.delete(listener);
        }
        function refresh() {
            if (pending) return pending;
            // Defer the fetch so concurrent callers always share the same promise.
            pending = Promise.resolve().then(async () => {
                try {
                    const snapshot = await fetchSnapshot();
                    if (!snapshot || !Number.isFinite(Date.parse(snapshot.updated_at)) ||
                        !snapshot.indicators || typeof snapshot.indicators !== "object" ||
                        Array.isArray(snapshot.indicators) || !Object.keys(snapshot.indicators).length ||
                        Object.values(snapshot.indicators).some(record => !record || typeof record !== "object" || Array.isArray(record))) {
                        throw new Error("Invalid public snapshot");
                    }
                    state = { snapshot, checkedAt: now(), error: false, busy: false };
                } catch {
                    // A temporary connection failure must not erase the last valid snapshot.
                    state = { ...state, checkedAt: now(), error: true, busy: false };
                } finally {
                    pending = null;
                    publish();
                }
                return state;
            });
            state = { ...state, busy: true };
            publish();
            return pending;
        }
        return { subscribe, refresh };
    }

    if (typeof module === "object" && module.exports) {
        module.exports = { createRefreshManager };
        return;
    }

    const manager = createRefreshManager(async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
            const response = await fetch("./data/public-energy.json", {
                cache: "no-store", signal: controller.signal
            });
            if (!response.ok) throw new Error("Snapshot unavailable");
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    });
    root.MarketPulseRefresh = manager;

    document.addEventListener("DOMContentLoaded", () => {
        const button = document.getElementById("global-refresh");
        const status = document.getElementById("global-refresh-status");
        const format = value => new Date(value).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short"
        }) + " IST";
        manager.subscribe(state => {
            if (button) {
                button.disabled = state.busy;
                button.textContent = state.busy ? "Checking…" : "Refresh data";
            }
            if (!status) return;
            const snapshot = state.snapshot ? " | Snapshot: " + format(state.snapshot.updated_at) : "";
            status.textContent = state.busy ? "Checking for published data…" + snapshot
                : state.error ? (state.snapshot ? "Refresh failed — showing last downloaded data." : "No snapshot downloaded. Try refresh again.") + snapshot
                : state.checkedAt ? "Checked: " + format(state.checkedAt) + snapshot
                : "Waiting for published observations.";
            status.dataset.error = String(state.error && !state.busy);
        });
        button?.addEventListener("click", () => manager.refresh());
        manager.refresh();
        setInterval(() => { if (!document.hidden) manager.refresh(); }, 60000);
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) manager.refresh();
        });
        root.addEventListener("online", () => { if (!document.hidden) manager.refresh(); });
    });
})(globalThis);
