/* MarketPulse — Direct Statistical Integration */

(() => {

    "use strict";

    const factorMap = {

        brentcrudeoilfutures: "crude_oil",

        brentcrudeoil: "crude_oil",

        crudeoil: "crude_oil",

        usdinr: "usd_inr",

        usdinrexchangerate: "usd_inr",

        goldfutures: "gold",

        gold: "gold",

        naturalgasfutures: "natural_gas",

        naturalgas: "natural_gas",

        us10yeartreasuryyield: "us_yield",

        bondyields: "us_yield"

    };


    const sectorMap = {

        "Oil Exploration": [
            "ONGC.NS", "OIL.NS"
        ],

        "Oil Marketing": [
            "IOC.NS", "BPCL.NS", "HINDPETRO.NS"
        ],

        "Aviation": [
            "INDIGO.NS"
        ],

        "Paints": [
            "ASIANPAINT.NS"
        ],

        "Tyres": [
            "APOLLOTYRE.NS"
        ],

        "Information Technology": [
            "TCS.NS", "INFY.NS",
            "WIPRO.NS", "HCLTECH.NS"
        ],

        "Pharmaceuticals": [
            "SUNPHARMA.NS", "CIPLA.NS", "DRREDDY.NS"
        ],

        "Banking": [
            "HDFCBANK.NS", "ICICIBANK.NS",
            "SBIN.NS", "AXISBANK.NS"
        ],

        "Real Estate": [
            "DLF.NS", "GODREJPROP.NS"
        ],

        "Automobile": [
            "MARUTI.NS", "M&M.NS", "BAJAJ-AUTO.NS"
        ],

        "FMCG": [
            "HINDUNILVR.NS", "ITC.NS", "NESTLEIND.NS"
        ],

        "Metals": [
            "TATASTEEL.NS", "HINDALCO.NS"
        ]

    };


    function normalize(value) {

        return String(value || "")

            .toLowerCase()

            .replace(/[^a-z0-9]/g, "");

    }


    function el(tag, text, className) {

        const node = document.createElement(tag);

        node.textContent = text;

        if (className) {

            node.className = className;

        }

        return node;

    }


    function signed(value, digits = 2) {

        if (!Number.isFinite(value)) {

            return "N/A";

        }

        return (
            value > 0 ? "+" : ""
        ) + value.toFixed(digits);

    }


    function color(value) {

        if (value > 0) return "var(--positive)";

        if (value < 0) return "var(--negative)";

        return "var(--muted)";

    }


    // Load once and reuse

    let databasePromise = null;


    function loadDatabase() {

        if (!databasePromise) {

            databasePromise = fetch(
                "./data/sensitivities.json",
                { cache: "no-store" }
            )

            .then(response => {

                if (!response.ok) {

                    throw new Error(
                        "HTTP " + response.status
                    );

                }

                return response.json();

            })

            .catch(error => {

                databasePromise = null;

                throw error;

            });

        }

        return databasePromise;

    }


    async function render(card, sector, factorHeading) {

        const panel = el(
            "section",
            "",
            "statistical-research"
        );

        panel.style.marginTop = "24px";


        card.querySelector(
            ".statistical-research"
        )?.remove();

        card.querySelector(
            ".sector-estimate-status"
        )?.remove();


        card.append(panel);

        if (globalThis.MarketPulsePublic || card.dataset.publicObservation === "true") {
            panel.textContent = "Numerical estimate unavailable: public observations are not yet matched to a validated historical model.";
            return;
        }

        panel.textContent =
            "Loading historical statistical analysis...";


        try {

            const database = await loadDatabase();


            // Identify the factor and observed movement

            const heading = String(factorHeading)

                .replace(/−/g, "-")

                .trim();


            const match = heading.match(
                /^(.*?)\s+([+-]?\d+(?:\.\d+)?)\s*(%|bps)$/i
            );


            if (!match) {

                throw new Error(

                    "Could not identify economic movement: " +

                    heading

                );

            }


            const factor = factorMap[
                normalize(match[1])
            ];

            const movement = Number(match[2]);

            const unit = match[3].toLowerCase();


            if (!factor) {

                panel.textContent =

                    "Historical modelling is not yet " +

                    "available for this economic factor.";

                return;

            }


            const symbols = new Set(

                sectorMap[sector] || []

            );


            const companies = [];


            for (const company of database.results || []) {

                if (!symbols.has(company.symbol) &&
                    normalize(company.sector) !== normalize(sector)) continue;
                if (company.validation?.passed !== true) continue;


                const model =
                    company.sensitivities?.[factor];

                if (!model) continue;


                if (!Number.isFinite(model.coefficient)) {

                    continue;

                }


                const expectedUnit =

                    model.factor_unit === "bps"

                        ? "bps"

                        : "%";


                if (unit !== expectedUnit) continue;


                const effect = model.coefficient * movement;


                let interval = null;


                if (

                    Array.isArray(
                        model.confidence_interval
                    ) &&

                    model.confidence_interval.length === 2 &&

                    model.confidence_interval.every(
                        Number.isFinite
                    )

                ) {

                    interval = model.confidence_interval

                        .map(value => value * movement)

                        .sort((a, b) => a - b);

                }


                companies.push({

                    name: company.name,

                    beta: model.coefficient,

                    effect,

                    interval,

                    observations: company.observations

                });

            }


            if (!companies.length) {

                panel.textContent =

                    "No companies passing the held-out validation screen are currently " +

                    "available for this sector and factor.";

                return;

            }


            companies.sort((a, b) =>

                Math.abs(b.effect) -
                Math.abs(a.effect)

            );


            panel.replaceChildren();


            panel.append(

                el("h3", "Historical Statistical Analysis")

            );


            const average = companies.reduce(

                (sum, company) =>

                    sum + company.effect,

                0

            ) / companies.length;


            const summary = el("div", "", "card");

            summary.style.margin = "15px 0";


            summary.append(

                el(

                    "p",

                    "Estimated average conditional contribution"

                )

            );


            const number = el(

                "h3",

                signed(average) + " pp"

            );

            number.style.color = color(average);

            summary.append(number);


            summary.append(

                el(

                    "small",

                    `${companies.length} covered companies · ` +

                    "Equal-weighted estimate"

                )

            );

            panel.append(summary);


            // Company cards

            companies.forEach(company => {

                const companyCard = el(
                    "div",
                    "",
                    "card"
                );

                companyCard.style.marginTop = "12px";


                companyCard.append(

                    el("h3", company.name)

                );


                const effect = el(

                    "h3",

                    signed(company.effect) + " pp"

                );

                effect.style.color =
                    color(company.effect);

                companyCard.append(effect);


                companyCard.append(

                    el(

                        "p",

                        "Sensitivity coefficient: " +

                        signed(company.beta, 4)

                    )

                );


                if (company.interval) {

                    companyCard.append(

                        el(

                            "p",

                            "95% coefficient-based range: " +

                            signed(company.interval[0]) +

                            " to " +

                            signed(company.interval[1]) +

                            " pp"

                        )

                    );

                }


                companyCard.append(

                    el(

                        "small",

                        `${company.observations} ` +

                        "historical observations"

                    )

                );


                panel.append(companyCard);

            });


            panel.append(

                el(

                    "p",

                    "Historical estimates of the selected " +

                    "factor's contribution to a subsequent " +

                    "trading session. These are not guaranteed " +

                    "returns or sector index forecasts."

                )

            );


        } catch (error) {

            panel.textContent =

                "Statistical analysis unavailable: " +

                error.message;

            console.error(error);

        }

    }


    // Expose the engine to our existing popup

    window.MarketPulseStatistics = {

        render

    };


    console.log(
        "MarketPulse statistical interface ready."
    );

})();