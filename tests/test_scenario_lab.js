const assert = require("node:assert/strict");
const { analyse, estimate } = require("../scenario-lab.js");
const factors = require("../economic-factors.json");
const sample = analyse(factors, { crude_oil: 5, usd_inr: 1 });
const aviation = result => result.rows.find(r => r.name === "Aviation");
assert.equal(aviation(sample).label, "Potentially negative");
assert.equal(aviation(sample).channels.length, 2);
assert.equal(aviation(analyse(factors, { crude_oil: -5, usd_inr: 1 })).label, "Mixed");
assert.equal(aviation(analyse(factors, { crude_oil: -5, usd_inr: -1 })).label, "Potentially positive");
assert.throws(() => analyse(factors, { usd_inr: 1 }));
assert.throws(() => analyse(factors, { crude_oil: -100, usd_inr: 1 }));
assert.throws(() => analyse(factors, { crude_oil: Infinity, usd_inr: 1 }));
const company = {
    validation: { passed: true },
    walk_forward: { passed: true, folds: [], model_mae_pp: 0.7, market_only_mae_pp: 0.8 },
    sensitivities: { crude_oil: { coefficient: -.2, factor_unit: "percent" },
        usd_inr: { coefficient: .5, factor_unit: "percent" } },
    factor_covariance: { crude_oil: { crude_oil: .01, usd_inr: .005 },
        usd_inr: { crude_oil: .005, usd_inr: .04 } }
};
const result = estimate(company, sample.shocks);
assert.equal(result.contribution, -.5);
assert(Math.abs(result.upper - (-.5 + 1.96 * Math.sqrt(.34))) < 1e-10);
assert.equal(estimate({...company, validation:{passed:false}}, sample.shocks), null);
assert.equal(estimate({...company, factor_covariance:{}}, sample.shocks), null);
assert.equal(estimate(company, analyse(factors, {repo_rate:25, inflation:.3}).shocks), null);
assert.equal(estimate(company, [{key:"usd_inr",unit:"bps",amount:1}]), null);
console.log("Scenario Lab checks passed");
