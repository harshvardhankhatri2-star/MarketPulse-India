/* MarketPulse v0.9 — Current Market Intelligence */

(() => {

    "use strict";

    const $ = id => document.getElementById(id);

    let marketData = {};
    let factors = {};
    let publicSnapshot = null;
    let privateSnapshot = null;
    const publicMapping = {
        brent_spot: "crude_oil",
        natural_gas_spot: "natural_gas",
        usd_inr: "usd_inr",
        us_yield: "us_yield",
        repo_rate: "repo_rate",
        inflation: "inflation"
    };

    const publicNames = {
        brent_spot: "Brent Crude Oil Spot",
        natural_gas_spot: "Henry Hub Natural Gas Spot",
        usd_inr: "USD/INR",
        us_yield: "US 10-Year Treasury Yield",
        repo_rate: "RBI Repo Rate",
        inflation: "Consumer Price Inflation"
    };

    const marketMapping = {
        "NIFTY 50": "NIFTY 50",
        "SENSEX": "SENSEX",
        "BANK NIFTY": "BANK NIFTY",
        "Brent Crude Oil": "Brent Crude Oil Futures",
        "USD / INR": "USD/INR"
    };
const factorMapping = {

    "Brent Crude Oil Futures": "crude_oil",

    "USD/INR": "usd_inr",

    "Gold Futures": "gold",

    "Natural Gas Futures": "natural_gas",

    "Silver Futures": "silver",

    "Copper Futures": "copper",

    "US 10-Year Treasury Yield": "us_yield",

    "Dollar Index": "dollar_index",

    "India VIX": "india_vix"

};

    function element(tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        return node;
    }

    function signed(value) {
        return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
    }

    function movementColor(value) {
        return value > 0
            ? "#34d399"
            : value < 0
            ? "#f87171"
            : "#94a3b8";
    }

    function available(record) {
        return record &&
            record.status === "available" &&
            Number.isFinite(record.price) &&
            Number.isFinite(record.change_percent);
    }

    // 1. Update existing dashboard cards

    function updateDashboard() {

        document.querySelectorAll("#dashboard .card")
            .forEach(card => {

                const label = card.querySelector("p");
                const price = card.querySelector("h3");
                const description = card.querySelector("small");

                if (!label || !price || !description) return;

                const name = marketMapping[
                    label.textContent.trim()
                ];

                if (!name) return;

                let record = marketData[name];
                // USD/INR is the same quote convention; do not substitute spot for futures.
                if (!available(record) && name === "USD/INR") {
                    const pub = publicSnapshot?.indicators?.usd_inr;
                    if (MarketPulseQuality.inspect(pub, publicSnapshot?.updated_at).usable) {
                        record = { ...pub, price: pub.value, market_date: pub.observation_date };
                    }
                }

                if (!available(record)) {
                    price.textContent = "—";
                    description.textContent = "Data unavailable";
                    return;
                }

                price.textContent = record.price.toLocaleString(
                    "en-IN",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );

                description.textContent =
                    signed(record.change_percent) +
                    " | " + record.market_date + (record.source ? " | " + record.source : "");

                description.style.color =
                    movementColor(record.change_percent);

            });

    }

    // 2. Load saved company classifications

    function getCompanies() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(
                    "marketpulse_industries"
                ) || "null"
            );

            return Array.isArray(saved?.data)
                ? saved.data
                : [];

        } catch {
            return [];
        }

    }

    const industryMap = {

        "Oil Exploration": [
            "Oil Gas & Consumable Fuels"
        ],

        "Oil Marketing": [
            "Oil Gas & Consumable Fuels"
        ],

        "Aviation": [
            "Services"
        ],

        "Paints": [
            "Consumer Durables"
        ],

        "Tyres": [
            "Automobile and Auto Components"
        ],

        "Information Technology": [
            "Information Technology"
        ],

        "Pharmaceuticals": [
            "Healthcare"
        ]

    };

    function normalize(value) {

        return String(value || "")
            .toLowerCase()
            .replace(/&/g, "and")
            .replace(/[^a-z0-9]/g, "");

    }

    function relatedCompanies(sector) {

        const allowed = new Set(
            (industryMap[sector] || [])
                .map(normalize)
        );

        return getCompanies().filter(company =>

            allowed.has(
                normalize(company.industry)
            )

        );

    }

    // 3. Calculate qualitative economic impact

    function impact(direction, change) {

        if (change === 0) {
            return "neutral";
        }

        if (direction === 0) {
            return "conditional";
        }

        return direction * Math.sign(change) > 0
            ? "positive"
            : "negative";

    }

    // 4. Build current impact analyzer

    function renderAnalyzer() {

        const target = $("current-impact-results");

        if (!target) return;

        target.replaceChildren();

        const labels = {

            positive: "Potentially positive",

            negative: "Potentially negative",

            conditional: "Conditional impact",

            neutral: "No measured change"

        };

        const observations = [];
        const covered = new Set();

        // Keep locally configured series separate from public observations.
        const privateTime = Date.parse(privateSnapshot?.updated_at);
        const privateRecent = Number.isFinite(privateTime) &&
            Date.now() - privateTime < 36 * 3600000 &&
            privateTime <= Date.now() + 300000;
        if (privateRecent) {
            for (const [marketName, factorKey] of Object.entries(factorMapping)) {
                const record = marketData[marketName];
                if (!available(record) || !factors[factorKey]) continue;
                const date = Date.parse(record.market_date);
                if (!Number.isFinite(date) || Date.now() - date > 7 * 86400000 ||
                    date > Date.now() + 86400000) continue;
                const change = factors[factorKey].unit === "bps"
                    ? record.change * 100 : record.change_percent;
                if (!Number.isFinite(change)) continue;
                observations.push({ marketName, factorKey, record, change, isPublic: false });
                covered.add(factorKey);
            }
        }

        for (const [key, factorKey] of Object.entries(publicMapping)) {
            if (covered.has(factorKey)) continue;
            const record = publicSnapshot?.indicators?.[key];
            const state = MarketPulseQuality.inspect(record, publicSnapshot?.updated_at);
            const unit = factors[factorKey]?.unit;
            const value = unit === "bps" ? record?.change_bps
                : unit === "pp" ? record?.change_pp : record?.change_percent;
            const change = state.usable && unit && Number.isFinite(value) ? value : null;
            observations.push({
                marketName: publicNames[key], factorKey, record: record || {},
                change, isPublic: true, state
            });
        }

        // Keep navigation stable even when providers fail or observations expire.
        const order = Object.values(publicMapping);
        observations.sort((a, b) => {
            const rank = key => order.includes(key) ? order.indexOf(key) : order.length;
            return rank(a.factorKey) - rank(b.factorKey);
        });

        for (const { marketName, factorKey, record, change, isPublic, state } of observations) {
            const factor = factors[factorKey];
            const current = Number.isFinite(change);
            const changeLabel = current ? " " + (change > 0 ? "+" : "") + change.toFixed(2) + " " + factor.unit : "";
            const heading = element("h2", marketName + changeLabel);
            heading.style.color = current ? movementColor(change) : "var(--muted)";
            heading.style.marginTop = "25px";
            target.append(heading);

            if (!current) {
                target.append(element("p",
                    (state?.usable ? "Change unavailable" : state?.label || "Unavailable") +
                    ". No current impact calculated." +
                    (record.observation_date ? " Last observation: " + record.observation_date + "." : "") +
                    " Sector cards below describe hypothetical increases only."));
            } else {
                target.append(element("p",
                    (record.observation_period ? "Reference month: " + record.observation_period :
                    "Observation date: " + (record.observation_date || record.market_date)) +
                    (isPublic ? " | " + record.source + " | Qualitative analysis" : "")));
            }
            if (!factor) {
                target.append(element("p", "Economic relationships unavailable."));
                continue;
            }

            for (const sector of factor.sectors) {

                const result = current ? impact(sector.direction, change) : "neutral";

                const card = element("article", "");

                card.className =
                    "impact-card " + result;
                if (isPublic) card.dataset.publicObservation = "true";

                const title = element("h3", sector.name);

                const status = element(
                    "strong",
                    current ? labels[result] : "Hypothetical increase only — no current impact"
                );

                status.className = "impact-" + result;

                let explanation = current ? sector.reason :
                    "If the factor increases: " + sector.reason;

                if (change < 0) {

                    explanation =
                        "For an increase: " + sector.reason +
                        " A decrease may change or reverse " +
                        "this economic channel.";

                }

                if (change === 0) {

                    explanation =
                        "No measured change in this factor.";

                }

                card.append(
                    title,
                    status,
                    element("p", explanation)
                );

                const companies =
                    relatedCompanies(sector.name);

                if (companies.length && current && change !== 0) {

                    const details = element("details", "");

                    const summary = element(
                        "summary",
                        companies.length +
                        " industry candidates — exposure unverified"
                    );

                    summary.style.color = "#34d399";
                    summary.style.cursor = "pointer";
                    summary.style.marginTop = "15px";

                    details.append(summary);

                    companies.forEach(company => {

                        details.append(
                            element(
                                "p",
                                company.symbol + " — " +
                                company.name
                            )
                        );

                    });

                    card.append(details);

                }

                if (Array.isArray(sector.companies) && sector.companies.length) {
                    card.append(element("p", "Company examples (not ranked): " + sector.companies.join(", ")));
                }

                card.append(
                    element(
                        "p",
                        "Qualitative economic reasoning, " +
                        "not a predicted stock return."
                    )
                );

                target.append(card);

            }

        }


    }

    // 5. Add analyzer to existing dashboard

    function createAnalyzer() {

        const dashboard = $("dashboard");

        if (!dashboard) return;

        const section = element("section", "");

        section.className = "card";
        section.style.marginTop = "30px";

        section.append(
            element("h2", "Current Market Impact Analyzer"),
            element(
                "p",
                "Economic analysis based on the latest " +
                "available daily observations."
            )
        );

        const status = element(
            "p",
            "Loading financial data..."
        );

        status.id = "market-data-status";

        status.style.marginTop = "15px";

        const results = element("div", "");

        results.id = "current-impact-results";

        results.style.display = "grid";
        results.style.gap = "16px";

        const button = element(
            "button",
            "Refresh Analysis"
        );

        button.className = "secondary-button";

        button.addEventListener("click", () => MarketPulseRefresh.refresh());
        button.id = "impact-refresh";

        section.append(status, button, results);

        dashboard.append(section);

    }

    // 6. Load genuine financial data

    async function readOptional(path) {
        try {
            const response = await fetch(path, { cache: "no-store" });
            return response.ok ? await response.json() : null;
        } catch {
            return null;
        }
    }

    let generation = 0;
    async function initialize(published) {
        const status = $("market-data-status");
        if (!status) return;
        const request = ++generation;
        try {
            const [local, editorialFactors] = await Promise.all([
                globalThis.MarketPulsePublic ? Promise.resolve(null) : readOptional("./data/market-data.json"),
                readOptional("./economic-factors.json")
            ]);
            if (request !== generation) return;
            privateSnapshot = local;
            publicSnapshot = published;
            marketData = local?.markets || {};
            factors = editorialFactors || factors;
            updateDashboard();
            renderAnalyzer();

            const entries = Object.values(published?.indicators || {});
            const recent = entries.filter(record =>
                MarketPulseQuality.inspect(record, published?.updated_at).usable
            ).length;
            status.textContent = published
                ? `Public data: ${recent}/${entries.length} recent observations. `
                  + "Source dates shown with each factor. "
                  + (local ? "Local snapshot also detected." : "Stock/index quotes and statistical estimates require separate data.")
                : local ? "Local observations only; public snapshot unavailable."
                : "No financial snapshot available.";
            if (!editorialFactors) status.textContent += Object.keys(factors).length
                ? " Using last downloaded economic relationships." : " Economic relationship data unavailable.";
            status.style.color = recent ? "var(--muted)" : "var(--negative)";
        } catch (error) {
            if (request !== generation) return;
            status.textContent = "Unable to render economic analysis.";
            status.style.color = "var(--negative)";
            console.error(error);
        }
    }

    createAnalyzer();
    MarketPulseRefresh.subscribe(state => {
        const button = $("impact-refresh");
        if (button) {
            button.disabled = state.busy;
            button.textContent = state.busy ? "Checking…" : "Refresh Analysis";
        }
        if (!state.busy && state.checkedAt) initialize(state.snapshot);
    });
})();
