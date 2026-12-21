const assert = require("node:assert/strict");
const { createRefreshManager } = require("../public-refresh.js");

(async () => {
    let resolve, calls = 0, mode = "wait";
    const snapshot = { updated_at: "2026-12-21T09:00:00Z", indicators: { test: { value: 1 } } };
    const next = { ...snapshot, updated_at: "2026-12-21T10:00:00Z" };
    const manager = createRefreshManager(() => {
        calls++;
        if (mode === "wait") return new Promise(r => { resolve = r; });
        if (mode === "fail") throw new Error("offline");
        if (mode === "invalid") return {};
        return next;
    });
    let overview, impact;
    manager.subscribe(state => { overview = state; });
    manager.subscribe(state => { impact = state; });
    const one = manager.refresh(), two = manager.refresh();
    assert.equal(one, two);
    assert.equal(overview.busy, true);
    await Promise.resolve();
    assert.equal(calls, 1);
    resolve(snapshot);
    await one;
    assert.equal(overview.snapshot, snapshot);
    assert.equal(impact.snapshot, snapshot);
    assert.equal(overview.busy, false);

    mode = "fail";
    await manager.refresh();
    assert.equal(overview.error, true);
    assert.equal(overview.snapshot, snapshot);
    assert.equal(impact.snapshot, snapshot);
    mode = "invalid";
    await manager.refresh();
    assert.equal(overview.error, true);
    assert.equal(overview.snapshot, snapshot);
    mode = "success";
    await manager.refresh();
    assert.equal(overview.error, false);
    assert.equal(impact.snapshot, next);
    assert.equal(overview.snapshot, next);
    assert.equal(calls, 4);
    let late;
    manager.subscribe(state => { late = state; });
    assert.equal(late.snapshot, next);
    console.log("Shared refresh checks passed: concurrent requests, failure retention, recovery, late subscriber");
})().catch(error => { console.error(error); process.exitCode = 1; });

// Exercise actual browser wiring without a real network or timer.
(async () => {
    const vm = require("node:vm");
    const fs = require("node:fs");
    const events = {}, rootEvents = {}, buttonEvents = {};
    const button = { addEventListener: (key, fn) => { buttonEvents[key] = fn; } };
    const status = { dataset: {} };
    let timer, calls = 0;
    const doc = {
        hidden: false,
        addEventListener: (key, fn) => { events[key] = fn; },
        getElementById: key => key === "global-refresh" ? button : status
    };
    const context = {
        document: doc, AbortController, Date, console,
        setTimeout, clearTimeout,
        setInterval: (fn, ms) => { assert.equal(ms, 60000); timer = fn; },
        addEventListener: (key, fn) => { rootEvents[key] = fn; },
        fetch: async (url, opts) => {
            assert.equal(url, "./data/public-energy.json");
            assert.equal(opts.cache, "no-store");
            calls++;
            return { ok: true, json: async () => ({
                updated_at: "2026-12-21T09:00:00Z", indicators: { test: { value: calls } }
            }) };
        }
    };
    vm.runInNewContext(fs.readFileSync(require.resolve("../public-refresh.js"), "utf8"), context);
    const settle = () => new Promise(resolve => setImmediate(resolve));
    events.DOMContentLoaded();
    assert.equal(button.disabled, true);
    await settle();
    assert.equal(button.disabled, false);
    assert.match(status.textContent, /Checked:.*Snapshot:/);
    assert.equal(calls, 1);
    buttonEvents.click();
    await settle();
    assert.equal(calls, 2);
    timer();
    await settle();
    assert.equal(calls, 3);
    doc.hidden = true;
    timer();
    events.visibilitychange();
    await settle();
    assert.equal(calls, 3);
    doc.hidden = false;
    events.visibilitychange();
    await settle();
    assert.equal(calls, 4);
    rootEvents.online();
    await settle();
    assert.equal(calls, 5);
    console.log("Browser refresh wiring checks passed: initial, manual, timer, visibility, reconnect");
})().catch(error => { console.error(error); process.exitCode = 1; });
