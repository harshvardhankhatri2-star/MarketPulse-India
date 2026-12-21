/* MarketPulse Scenario Lab. Public rules and local statistical estimates. */
(function (root) {
    "use strict";
    const signed = n => (n > 0 ? "+" : "") + n.toFixed(2);
    const names = { crude_oil: "Brent crude futures", usd_inr: "USD/INR",
        us_yield: "US 10-year yield", inflation: "CPI inflation" };

    function analyse(factors, values) {
        const sectors = new Map(), shocks = [];
        for (const [key, factor] of Object.entries(factors)) {
            const raw = String(values[key] ?? "").trim();
            if (!raw) continue;
            const amount = Number(raw);
            if (!Number.isFinite(amount) || (factor.unit === "%" && amount <= -100))
                throw new Error("Check the change for " + factor.name + ". Price changes must exceed −100%.");
            if (amount === 0) continue;
            const shock = { key, amount, unit: factor.unit, name: names[key] || factor.name };
            shocks.push(shock);
            for (const sector of factor.sectors) {
                if (!sectors.has(sector.name)) sectors.set(sector.name, []);
                sectors.get(sector.name).push({ ...shock, sign: Math.sign(amount) * sector.direction,
                    reason: sector.reason, companies: sector.companies || [] });
            }
        }
        if (shocks.length < 2) throw new Error("Enter at least two non-zero changes.");
        const rows = Array.from(sectors, ([name, channels]) => {
            const signs = new Set(channels.map(c => c.sign));
            const label = signs.has(1) && signs.has(-1) ? "Mixed"
                : signs.has(0) ? "Conditional" : signs.has(1) ? "Potentially positive" : "Potentially negative";
            return { name, channels, label };
        });
        rows.sort((a, b) => b.channels.length - a.channels.length || a.name.localeCompare(b.name));
        return { rows, shocks };
    }

    function estimate(company, shocks) {
        const wf = company.walk_forward;
        if (!company.validation?.passed || !wf?.passed || !Array.isArray(wf.folds) ||
            !Number.isFinite(wf.model_mae_pp) || !Number.isFinite(wf.market_only_mae_pp)) return null;
        let contribution = 0, variance = 0;
        for (const a of shocks) {
            const model = company.sensitivities?.[a.key];
            if (!Number.isFinite(model?.coefficient) ||
                model.factor_unit !== (a.unit === "%" ? "percent" : a.unit)) return null;
            contribution += a.amount * model.coefficient;
            for (const b of shocks) {
                const cov = company.factor_covariance?.[a.key]?.[b.key];
                if (!Number.isFinite(cov)) return null;
                variance += a.amount * b.amount * cov;
            }
        }
        if (!Number.isFinite(contribution) || !Number.isFinite(variance) || variance < -1e-10) return null;
        const half = 1.96 * Math.sqrt(Math.max(0, variance));
        return { contribution, lower: contribution - half, upper: contribution + half };
    }

    function mount(factors) {
        const $ = id => document.getElementById(id);
        const modes = $("scenario-modes"), form = $("combined-form");
        if (!modes || !form || !modes.hidden) return;
        const node = (tag, text) => {
            const el = document.createElement(tag);
            if (text !== undefined) el.textContent = text;
            return el;
        };
        const fields = {}, status = $("combined-status"), results = $("combined-results");
        const buttons = Array.from(modes.querySelectorAll("button"));
        function select(index) {
            $("combined-lab").hidden = index !== 0;
            $("single-lab").hidden = index !== 1;
            buttons.forEach((b, i) => {
                b.classList.toggle("selected", i === index);
                b.setAttribute("aria-pressed", String(i === index));
            });
        }
        for (const [key, factor] of Object.entries(factors)) {
            const label = node("label", (names[key] || factor.name) + " (" + factor.unit + ")");
            const input = node("input");
            input.type = "number";
            input.name = key;
            input.step = "any";
            input.placeholder = "0";
            fields[key] = input;
            label.append(input);
            $("combined-fields").append(label);
        }
        let generation = 0;
        function clear() {
            generation++;
            results.replaceChildren();
            status.textContent = "";
        }
        form.addEventListener("input", clear);
        form.addEventListener("reset", clear);
        $("lab-example").addEventListener("click", () => {
            form.reset();
            fields.crude_oil.value = "5";
            fields.usd_inr.value = "1";
            form.requestSubmit();
        });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            clear();
            const token = generation;
            let scenario;
            try {
                scenario = analyse(factors, Object.fromEntries(new FormData(form)));
            } catch (error) {
                status.textContent = error.message;
                return;
            }
            const { rows, shocks } = scenario;
            status.textContent = rows.length + " sectors · " + shocks.length +
                " factors. Direction follows the mapped relationships. Size only affects local numerical estimates.";
            const grid = node("div");
            grid.className = "lab-grid";
            results.append(grid);
            for (const row of rows) {
                const button = node("button");
                button.type = "button";
                button.className = "lab-sector";
                button.append(node("strong", row.name), node("span", row.label),
                    node("small", row.channels.length + " of " + shocks.length + " factors mapped"));
                button.addEventListener("click", () => {
                    const dialog = node("dialog");
                    dialog.className = "lab-popup";
                    dialog.setAttribute("aria-label", row.name);
                    const close = node("button", "Close");
                    close.className = "indicator-tab";
                    close.onclick = () => dialog.close();
                    dialog.append(close, node("h2", row.name), node("p", row.label));
                    const examples = new Set();
                    for (const c of row.channels) {
                        const direction = c.sign > 0 ? "↑" : c.sign < 0 ? "↓" : "↔";
                        dialog.append(node("h3", direction + " " + c.name + " " + signed(c.amount) + " " + c.unit),
                            node("p", c.amount < 0 ? "For an increase: " + c.reason +
                                " This scenario assumes the opposite direction where applicable." : c.reason));
                        c.companies.forEach(name => examples.add(name));
                    }
                    if (examples.size) dialog.append(node("p", "Company examples · " + [...examples].join(", ")));
                    dialog.addEventListener("close", () => dialog.remove(), { once: true });
                    document.body.append(dialog);
                    dialog.showModal();
                });
                grid.append(button);
            }
            const local = node("section");
            local.className = "card lab-models";
            results.append(local);
            local.append(node("h3", "Company estimates"));
            if (root.MarketPulsePublic) {
                local.append(node("p", "Numerical models are available in the local research workspace. This public release provides qualitative sector directions."));
                return;
            }
            if (shocks.some(s => !["crude_oil","usd_inr","gold","natural_gas","us_yield"].includes(s.key))) {
                local.append(node("p", "At least one input has no historical model. Only sector directions are available."));
                return;
            }
            try {
                const response = await fetch("./data/sensitivities.json", { cache: "no-store" });
                if (!response.ok) throw new Error();
                const database = await response.json();
                if (generation !== token) return;
                const models = [];
                for (const company of database.results || []) {
                    const result = estimate(company, shocks);
                    if (result) models.push({ company, ...result });
                }
                if (!models.length) {
                    local.append(node("p", "No eligible company models for every input. Regenerate local models with v2.5."));
                    return;
                }
                local.append(node("p", models.length + " companies across the local sample passed both checks. " +
                    "Estimated contributions hold the market move fixed. Approximate 95% intervals cover coefficient uncertainty only. " +
                    "Historical fit uses the same day’s NIFTY return. Results do not predict stock prices."));
                models.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
                for (const { company, contribution, lower, upper } of models) {
                    const detail = node("details"), wf = company.walk_forward;
                    detail.append(node("summary", company.name + " · " + signed(contribution) + " pp"),
                        node("p", company.sector + " · 95% interval [" + signed(lower) + ", " + signed(upper) +
                            "] pp" + (lower <= 0 && upper >= 0 ? " · Direction uncertain" : "")),
                        node("p", "Coefficients fitted through " + company.training_end_date +
                            ". Walk-forward mean absolute error over " + wf.test_observations +
                            " observations · model " + wf.model_mae_pp.toFixed(3) +
                            " pp · market only " + wf.market_only_mae_pp.toFixed(3) + " pp."));
                    for (const fold of wf.folds) detail.append(node("p", fold.start_date + " – " + fold.end_date +
                        " · " + fold.model_mae_pp.toFixed(3) + " vs " + fold.market_only_mae_pp.toFixed(3) + " pp"));
                    local.append(detail);
                }
            } catch {
                local.append(node("p", "Historical models are available only in a local research workspace."));
            }
        });
        buttons.forEach((b, i) => b.addEventListener("click", () => select(i)));
        modes.hidden = false;
        select(0);
    }
    const api = { analyse, estimate, mount };
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.ScenarioLab = api;
})(globalThis);
