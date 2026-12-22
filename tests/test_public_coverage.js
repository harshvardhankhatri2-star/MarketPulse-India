const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
class Element {
    constructor() { this.children = []; this.textContent = ""; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
}
const nodes = Object.fromEntries(["dashboard", "coverage-status", "coverage-rows"].map(
    key => [key, new Element()]));
const context = {
    MarketPulsePublic: true,
    MarketPulseQuality: require("../public-quality.js"),
    document: { getElementById: key => nodes[key], createElement: () => new Element() },
    Date
};
vm.runInNewContext(fs.readFileSync(require.resolve("../public-research.js"), "utf8"), context);
const now = new Date();
context.MarketPulseCoverage.render({updated_at: now.toISOString(), indicators: {
    rate: {name: "Rate", status: "available", unit: "%", value: 5, previous_value: 5.25,
        change_bps: -25, observation_date: now.toISOString().slice(0,10),
        source: "Fixture", source_url: "https://example.com"},
    absent: {name: "Unavailable", status: "unavailable", value: null, source_url: "https://example.com"}
}});
assert.equal(nodes["coverage-rows"].children.length, 2);
assert.equal(nodes["coverage-rows"].children[0].children[3].textContent, "-25 bps");
assert(nodes["coverage-status"].textContent.includes("1 of 2"));
assert.equal(nodes["coverage-rows"].children[1].children[4].textContent, "Unavailable");
context.MarketPulseCoverage.render(null);
assert.equal(nodes["coverage-rows"].children.length, 0);
assert.match(nodes["coverage-status"].textContent, /unavailable/);
console.log("Public coverage checks passed");
