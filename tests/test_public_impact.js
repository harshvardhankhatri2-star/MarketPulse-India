/* Offline smoke test for the public-only analyzer. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const quality = require("../public-quality.js");
const factors = require("../economic-factors.json");
const nodes = new Map();
class Element {
    constructor(tag) {
        this.tagName = tag.toUpperCase(); this.children = [];
        this.style = {}; this.dataset = {}; this.textContent = "";
    }
    set id(value) { nodes.set(value, this); }
    append(...items) { this.children.push(...items); }
    replaceChildren(...items) { this.children = items; }
    addEventListener() {}
    querySelectorAll() { return []; }
}
nodes.set("dashboard", new Element("div"));
const now = new Date();
const date = now.toISOString().slice(0, 10);
const record = (name, change_percent, extra={}) => ({
    name, value: 100, change_percent, observation_date: date,
    source: "Test fixture", status: "available", ...extra
});
const snapshot = { updated_at: now.toISOString(), indicators: {
    brent_spot: record("Brent Crude Oil Spot", 2),
    natural_gas_spot: record("Henry Hub Natural Gas Spot", -1),
    usd_inr: record("USD/INR", .5),
    us_yield: record("US 10-Year Treasury Yield", .25, { change_bps: 10 }),
    repo_rate: record("RBI Repo Rate", 0, { change_bps: -25 }),
    inflation: record("Consumer Price Inflation", 0, { change_pp: 0.2, observation_period: date.slice(0, 7) })
}};
const { createRefreshManager } = require("../public-refresh.js");
const manager = createRefreshManager(async () => snapshot);
const requests = [];
const ctx = {
    document: { getElementById: id => nodes.get(id), createElement: t => new Element(t),
        querySelectorAll: () => [], addEventListener() {} },
    localStorage: { getItem: () => null },
    MarketPulsePublic: true,
    fetch: async path => {
        requests.push(path);
        if (path.includes("market-data.json")) return { ok: false };
        return { ok: true, json: async () => path.includes("public-energy") ? snapshot : factors };
    },
    MarketPulseRefresh: manager, MarketPulseQuality: quality, console, Date
};
(async () => {
    vm.runInNewContext(fs.readFileSync(require.resolve("../market-intelligence.js"), "utf8"), ctx);
    await manager.refresh();
    await new Promise(resolve => setImmediate(resolve));
    assert(!requests.some(path => path.includes("market-data.json")));
    const children = nodes.get("current-impact-results").children;
    assert.equal(children.filter(el => el.tagName === "H2").length, 6);
    assert(children.some(el => el.textContent === "US 10-Year Treasury Yield +10.00 bps"));
    assert(children.some(el => el.textContent === "RBI Repo Rate -25.00 bps"));
    assert(children.some(el => el.textContent === "Consumer Price Inflation +0.20 pp"));
    const cards = children.filter(el => el.tagName === "ARTICLE");
    assert(cards.length > 0);
    assert(cards.every(card => card.dataset.publicObservation === "true"));
    assert(nodes.get("market-data-status").textContent.includes("6/6 recent"));
    snapshot.indicators.brent_spot.status = "unavailable";
    delete snapshot.indicators.natural_gas_spot;
    snapshot.indicators.usd_inr.observation_date = "2000-01-01";
    await manager.refresh();
    await new Promise(resolve => setImmediate(resolve));
    const updated = nodes.get("current-impact-results").children;
    const titles = updated.filter(el => el.tagName === "H2").map(el => el.textContent);
    assert.equal(titles.length, 6);
    assert.deepEqual(titles.slice(0, 3), ["Brent Crude Oil Spot", "Henry Hub Natural Gas Spot", "USD/INR"]);
    assert(updated.some(el => el.textContent.includes("Stale data. No current impact calculated.")));
    assert(updated.some(el => el.tagName === "ARTICLE" &&
        el.className === "impact-card neutral" &&
        el.children.some(child => child.textContent.includes("Hypothetical increase only"))));
    console.log("Public-only impact smoke test passed, including missing and stale factors");
})().catch(error => { console.error(error); process.exitCode = 1; });
