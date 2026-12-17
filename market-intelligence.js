/* MarketPulse v0.9 — Current Market Intelligence */

(() => {

    "use strict";

    const $ = id => document.getElementById(id);

    let marketData = {};
    let factors = {};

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

                const record = marketData[name];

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
                    " | " + record.market_date;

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

        for (const [marketName, factorKey]
            of Object.entries(factorMapping)) {

            const record = marketData[marketName];
            const factor = factors[factorKey];

            if (!available(record) || !factor) {

                target.append(
                    element(
                        "p",
                        marketName + ": Analysis unavailable."
                    )
                );

                continue;

            }

           const change = factor.unit === "bps"
    ? record.change * 100
    : record.change_percent;

const changeLabel =
    `${change > 0 ? "+" : ""}${change.toFixed(2)} ` +
    factor.unit;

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
                    "Observation date: " + record.market_date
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

        button.addEventListener(
            "click",
            initialize
        );

        section.append(status, button, results);

        dashboard.append(section);

    }

    // 6. Load genuine financial data

    async function initialize() {

        const status = $("market-data-status");

        try {

            const [marketResponse, factorResponse] =
                await Promise.all([

                    fetch(
                        "./data/market-data.json",
                        { cache: "no-store" }
                    ),

                    fetch("./economic-factors.json")

                ]);

            if (!marketResponse.ok || !factorResponse.ok) {

                throw new Error(
                    "Required data file unavailable."
                );

            }

            const snapshot = await marketResponse.json();

            factors = await factorResponse.json();

            marketData = snapshot.markets || {};

            updateDashboard();

            renderAnalyzer();

            const updated = new Date(snapshot.updated_at);

            status.textContent =
                "Source: " + snapshot.source +
                " | Retrieved: " +
                updated.toLocaleString("en-IN");

            status.style.color = "#34d399";

            const age = Date.now() - updated.getTime();

            if (age > 24 * 60 * 60 * 1000) {

                status.textContent +=
                    " | Warning: Snapshot is over 24 hours old.";

                status.style.color = "#fbbf24";

            }

        } catch (error) {

            status.textContent =
                "Market data unavailable: " + error.message +
                " Run the Python engine locally first.";

            status.style.color = "#f87171";

            marketData = {};
            updateDashboard();

            $("current-impact-results").replaceChildren();

            console.error(error);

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

}, 30 * 1000);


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