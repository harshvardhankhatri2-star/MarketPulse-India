/* =========================================
   MarketPulse v1.6
   Economic Sensitivity Matrix
   ========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    "use strict";
    if (globalThis.MarketPulsePublic) return;


    const research = document.getElementById(
        "historical-research"
    ) || document.getElementById("dashboard");


    if (!research) return;


    const panel = document.createElement("section");

    panel.className = "bento-panel";

    panel.style.marginTop = "25px";

    panel.innerHTML = `

        <h2>Economic Sensitivity Matrix</h2>

        <p id="heatmap-status">
            Loading historical statistical analysis...
        </p>

        <div class="indicator-tabs">

            <button
                class="indicator-tab selected"
                id="heatmap-sectors">
                Sector Analysis
            </button>

            <button
                class="indicator-tab"
                id="heatmap-companies">
                Company Analysis
            </button>

        </div>

        <div class="table-container heatmap-container">

            <table class="stock-table sensitivity-table">

                <thead id="heatmap-head"></thead>

                <tbody id="heatmap-body"></tbody>

            </table>

        </div>

        <p class="heatmap-note">
            Values represent estimated percentage-point
            contributions for the stated hypothetical
            economic shocks, not predicted stock returns.
        </p>

        <div id="heatmap-details"></div>

    `;


    research.append(panel);


    const $ = id => document.getElementById(id);


    // Standardised hypothetical changes

    const factorConfig = {

        crude_oil: {
            name: "Crude Oil",
            shock: 1,
            unit: "%"
        },

        usd_inr: {
            name: "USD/INR",
            shock: 1,
            unit: "%"
        },

        gold: {
            name: "Gold",
            shock: 1,
            unit: "%"
        },

        natural_gas: {
            name: "Natural Gas",
            shock: 1,
            unit: "%"
        },

        us_yield: {
            name: "US Bond Yield",
            shock: 25,
            unit: "bps"
        }

    };


    let database = null;

    let mode = "sector";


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


    // =====================================
    // GROUP COMPANIES BY SECTOR
    // =====================================

    function getGroups() {

        const groups = new Map();


        for (const company of database.results) {

            if (company.validation?.passed !== true) continue;
            const name = mode === "sector"

                ? company.sector

                : company.name;


            if (!name) continue;


            if (!groups.has(name)) {

                groups.set(name, []);

            }


            groups.get(name).push(company);

        }


        return Array.from(groups.entries())

            .sort((a, b) =>

                a[0].localeCompare(b[0])

            );

    }


    // =====================================
    // GET FACTOR SENSITIVITY
    // =====================================

    function getEstimates(companies, factor) {

        const config = factorConfig[factor];

        const estimates = [];


        for (const company of companies) {

            if (company.validation?.passed !== true) continue;
            const sensitivity =
                company.sensitivities?.[factor];

            if (!sensitivity) continue;


            if (
                !Number.isFinite(
                    sensitivity.coefficient
                )
            ) {
                continue;
            }


            const expectedUnit =

                config.unit === "bps"

                    ? "bps"

                    : "percent";


            if (
                sensitivity.factor_unit !== expectedUnit
            ) {
                continue;
            }


            const effect =

                sensitivity.coefficient *

                config.shock;


            let range = null;


            const interval =
                sensitivity.confidence_interval;


            if (

                Array.isArray(interval) &&

                interval.length === 2 &&

                interval.every(Number.isFinite)

            ) {

                range = interval

                    .map(value => value * config.shock)

                    .sort((a, b) => a - b);

            }


            estimates.push({

                name: company.name,

                effect,

                coefficient:
                    sensitivity.coefficient,

                range,

                observations:
                    company.observations

            });

        }


        return estimates;

    }


    function average(estimates) {

        if (!estimates.length) return null;


        return estimates.reduce(

            (sum, item) => sum + item.effect,

            0

        ) / estimates.length;

    }


    // =====================================
    // DETAILED CELL ANALYSIS
    // =====================================

    function showDetails(groupName, factor, companies) {

        const target = $("heatmap-details");

        target.replaceChildren();


        const config = factorConfig[factor];

        const estimates = getEstimates(
            companies,
            factor
        );


        const card = el("div", "", "card");

        card.style.marginTop = "24px";


        card.append(

            el(
                "h3",
                groupName + " — " + config.name
            ),

            el(

                "p",

                "Hypothetical factor increase: +" +

                config.shock + " " + config.unit

            )

        );


        if (!estimates.length) {

            card.append(

                el(
                    "p",
                    "No historical model available."
                )

            );

            target.append(card);

            return;

        }


        const mean = average(estimates);


        card.append(

            el(

                "h3",

                signed(mean) + " pp"

            ),

            el(

                "p",

                `${estimates.length} modelled companies. ` +

                "Equal-weighted estimate across covered securities."

            )

        );


        const container = el(
            "div",
            "",
            "table-container"
        );

        const table = el(
            "table",
            "",
            "stock-table"
        );

        const thead = document.createElement("thead");

        const header = document.createElement("tr");


        [

            "Company",

            "Coefficient",

            "Estimated effect",

            "95% coefficient-based range"

        ].forEach(label => {

            header.append(el("th", label));

        });


        thead.append(header);

        table.append(thead);


        const tbody = document.createElement("tbody");


        estimates.sort((a, b) =>

            Math.abs(b.effect) -
            Math.abs(a.effect)

        );


        for (const item of estimates) {

            const row = document.createElement("tr");


            row.append(

                el("td", item.name),

                el(
                    "td",
                    signed(item.coefficient, 4)
                ),

                el(
                    "td",
                    signed(item.effect) + " pp"
                ),

                el(

                    "td",

                    item.range

                        ? signed(item.range[0]) +

                          " to " +

                          signed(item.range[1]) + " pp"

                        : "Unavailable"

                )

            );

            tbody.append(row);

        }


        table.append(tbody);

        container.append(table);

        card.append(container);


        card.append(

            el(

                "p",

                "Individual ranges describe coefficient " +

                "uncertainty, not the full range of future returns."

            )

        );


        target.append(card);

    }


    // =====================================
    // RENDER THE MATRIX
    // =====================================

    function render() {

        const groups = getGroups();


        const factors = Object.keys(factorConfig)

            .filter(key =>

                Object.hasOwn(
                    database.available_factors,
                    key
                )

            );


        const head = $("heatmap-head");

        const body = $("heatmap-body");


        head.replaceChildren();

        body.replaceChildren();

        $("heatmap-details").replaceChildren();


        const headerRow = document.createElement("tr");

        headerRow.append(

            el(
                "th",
                mode === "sector"
                    ? "Sector"
                    : "Company"
            )

        );


        factors.forEach(factor => {

            const config = factorConfig[factor];

            headerRow.append(

                el(

                    "th",

                    config.name + " +" +

                    config.shock + " " + config.unit

                )

            );

        });


        head.append(headerRow);


        // Find maximum magnitude for colour scale

        let maximum = 0.01;


        for (const [, companies] of groups) {

            for (const factor of factors) {

                const value = average(

                    getEstimates(companies, factor)

                );


                if (value !== null) {

                    maximum = Math.max(
                        maximum,
                        Math.abs(value)
                    );

                }

            }

        }


        // Draw rows

        for (const [name, companies] of groups) {

            const row = document.createElement("tr");


            row.append(

                el(

                    "td",

                    mode === "sector"

                        ? `${name} (${companies.length})`

                        : name

                )

            );


            for (const factor of factors) {

                const td = document.createElement("td");

                const estimates = getEstimates(
                    companies,
                    factor
                );

                const value = average(estimates);


                if (value === null) {

                    td.textContent = "—";

                    row.append(td);

                    continue;

                }


                const button = el(

                    "button",

                    signed(value) + " pp",

                    "heatmap-cell"

                );

                button.type = "button";


                const strength =

                    Math.abs(value) / maximum;


                const opacity =

                    Math.min(
                        0.55,
                        0.08 + strength * 0.47
                    );


                if (value > 0) {

                    button.style.backgroundColor =

                        `rgba(34, 197, 94, ${opacity})`;

                } else if (value < 0) {

                    button.style.backgroundColor =

                        `rgba(239, 68, 68, ${opacity})`;

                } else {

                    button.style.backgroundColor =

                        "var(--background)";

                }


                button.title =

                    `${estimates.length} modelled companies. ` +

                    "Click to investigate.";


                button.addEventListener("click", () => {

                    showDetails(

                        name,

                        factor,

                        companies

                    );

                });


                td.append(button);

                row.append(td);

            }


            body.append(row);

        }


        $("heatmap-status").textContent =

            `${database.results.filter(c => c.validation?.passed === true).length} validated companies · ` +

            `${factors.length} economic factors · ` +

            `${groups.length} displayed groups`;

    }


    // =====================================
    // SWITCH ANALYSIS MODE
    // =====================================

    $("heatmap-sectors").addEventListener("click", () => {

        if (!database) return;

        mode = "sector";

        $("heatmap-sectors").classList.add("selected");

        $("heatmap-companies").classList.remove("selected");

        render();

    });


    $("heatmap-companies").addEventListener("click", () => {

        if (!database) return;

        mode = "company";

        $("heatmap-companies").classList.add("selected");

        $("heatmap-sectors").classList.remove("selected");

        render();

    });


    // =====================================
    // INITIALISE
    // =====================================

    try {

        const response = await fetch(

            "./data/sensitivities.json",

            { cache: "no-store" }

        );


        if (!response.ok) {

            throw new Error(
                "Statistical database unavailable."
            );

        }


        database = await response.json();


        if (!database.results?.length) {

            throw new Error(
                "No historical results available."
            );

        }


        render();


    } catch (error) {

        $("heatmap-status").textContent =
            error.message;

    }

});