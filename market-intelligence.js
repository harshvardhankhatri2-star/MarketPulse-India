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
            const record = publicSnapshot?.indicators?.[key];
            if (covered.has(factorKey) || !factors[factorKey] ||
                !MarketPulseQuality.inspect(record, publicSnapshot?.updated_at).usable) continue;
            const change = factors[factorKey].unit === "bps"
                ? record.change_bps : factors[factorKey].unit === "pp"
                    ? record.change_pp : record.change_percent;
            if (!Number.isFinite(change)) continue;
            observations.push({
                marketName: record.name, factorKey, record,
                change, isPublic: true
            });
        }


        for (const { marketName, factorKey, record, change, isPublic } of observations) {
            const factor = factors[factorKey];
            const changeLabel = `${change > 0 ? "+" : ""}${change.toFixed(2)} ${factor.unit}`;

            const heading = element(
                "h2",
               marketName + " " + changeLabel
            );

            heading.style.color = movementColor(change);
            heading.style.marginTop = "25px";

            target.append(heading);

            target.append(
                element(
                    "p",
                    (record.observation_period ? "Reference month: " + record.observation_period :
                    "Observation date: " + (record.observation_date || record.market_date)) +
                    (isPublic ? " | " + record.source + " | Qualitative analysis" : "")
                )
            );

            for (const sector of factor.sectors) {

                const result = impact(
                    sector.direction,
                    change
                );

                const card = element("article", "");

                card.className =
                    "impact-card " + result;
                if (isPublic) card.dataset.publicObservation = "true";

                const title = element("h3", sector.name);

                const status = element(
                    "strong",
                    labels[result]
                );

                status.className = "impact-" + result;

                let explanation = sector.reason;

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

                if (companies.length && change !== 0) {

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

        const shown = new Set(observations.map(item => item.factorKey));
        for (const [key, factorKey] of Object.entries(publicMapping)) {
            if (shown.has(factorKey)) continue;
            const record = publicSnapshot?.indicators?.[key];
            const factor = factors[factorKey];
            if (!factor) continue;
            const state = MarketPulseQuality.inspect(record, publicSnapshot?.updated_at);
            target.append(
                element("h2", record?.name || factor.name),
                element("p", state.usable
                    ? "Change unavailable. No impact calculated."
                    : state.label + ". No impact calculated." +
                      (record?.observation_date ? " Last observation: " + record.observation_date : ""))
            );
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

        button.addEventListener(
            "click",
            initialize
        );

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

    let initializing = false;
    async function initialize() {
        const status = $("market-data-status");
        if (initializing || !status) return;
        initializing = true;
        try {
            const [local, published, editorialFactors] = await Promise.all([
                readOptional("./data/market-data.json"),
                readOptional("./data/public-energy.json"),
                readOptional("./economic-factors.json")
            ]);
            privateSnapshot = local;
            publicSnapshot = published;
            marketData = local?.markets || {};
            factors = editorialFactors || {};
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
            if (!editorialFactors) status.textContent += " Economic relationship data unavailable.";
            status.style.color = recent ? "var(--muted)" : "var(--negative)";
        } catch (error) {
            status.textContent = "Unable to render economic analysis.";
            status.style.color = "var(--negative)";
            console.error(error);
        } finally {
            initializing = false;
        }
    }

   createAnalyzer();

initialize();

// Automatically reload the latest market snapshot
// every 60 seconds.

setInterval(() => {

    if (!document.hidden) {

        initialize();

    }

}, 60 * 1000);


// Refresh immediately when returning to the website.

document.addEventListener(
    "visibilitychange",
    () => {

        if (!document.hidden) {

            initialize();

        }

    }
);

})();