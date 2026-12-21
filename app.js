/* MarketPulse v0.7 — Consolidated Application */

(() => {

"use strict";

const keys = {
    stocks: "marketpulse_stocks",
    industries: "marketpulse_industries"
};

const norm = v => String(v ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");


// ==========================================
// 1. CSV PARSER
// ==========================================

function parseCSV(text) {

    const rows = [];

    let row = [];
    let field = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {

        const c = text[i];

        if (c === '"') {

            if (quoted && text[i + 1] === '"') {

                field += '"';
                i++;

            } else {

                quoted = !quoted;

            }

        } else if (c === "," && !quoted) {

            row.push(field.trim());
            field = "";

        } else if (
            (c === "\n" || c === "\r") && !quoted
        ) {

            if (c === "\r" && text[i + 1] === "\n") {
                i++;
            }

            row.push(field.trim());

            if (row.some(Boolean)) {
                rows.push(row);
            }

            row = [];
            field = "";

        } else {

            field += c;

        }

    }

    if (quoted) {
        throw Error("Unclosed quoted CSV field.");
    }

    row.push(field.trim());

    if (row.some(Boolean)) {
        rows.push(row);
    }

    return rows;

}


// ==========================================
// 2. DATABASE IMPORT
// ==========================================

function importCSV(text, type) {

    const rows = parseCSV(text);

    const headers = (rows.shift() || []).map(norm);

    const schema = type === "stocks"

        ? {
            symbol: "SYMBOL",
            name: "NAME OF COMPANY",
            isin: "ISIN NUMBER",
            series: "SERIES",
            listingDate: "DATE OF LISTING"
        }

        : {
            symbol: "SYMBOL",
            name: "COMPANY NAME",
            isin: "ISIN CODE",
            industry: "INDUSTRY"
        };

    const indexes = Object.entries(schema).map(
        ([key, header]) => [
            key,
            headers.indexOf(header)
        ]
    );

    if (indexes.some(([, i]) => i < 0)) {

        throw Error(
            "Unexpected CSV columns: " +
            headers.join(", ")
        );

    }

    const data = rows.map(row =>

        Object.fromEntries(

            indexes.map(([key, i]) => [
                key,
                row[i] || ""
            ])

        )

    ).filter(x =>

        x.symbol &&
        x.name &&
        x.isin &&
        (type === "stocks" || x.industry)

    );

    if (!data.length) {
        throw Error("No valid securities found.");
    }

    return [

        ...new Map(

            data.map(x => [

                type === "stocks"

                    ? norm(x.symbol) + "|" +
                      norm(x.series) + "|" +
                      norm(x.isin)

                    : norm(x.isin),

                x

            ])

        ).values()

    ];

}


// ==========================================
// 3. ECONOMIC INDUSTRY MAPPING
// ==========================================

// MarketPulse v0.7.2
// Expanded industry classification aliases

const map = {

    "Oil Exploration": [
        "Oil",
        "Oil Exploration & Production",
        "Oil Exploration and Production",
        "Oil & Gas",
        "Oil Gas & Consumable Fuels",
        "Energy"
    ],

    "Aviation": [
        "Transport Services",
        "Air Transport Service",
        "Air Transport Services",
        "Airlines",
        "Aviation",
        "Transportation"
    ],

    "Paints": [
        "Consumer Durables",
        "Paints",
        "Paints & Pigments"
    ],

    "Tyres": [
        "Auto Components",
        "Automobile Components",
        "Tyres & Rubber Products",
        "Tyres",
        "Automobile and Auto Components"
    ],

    "Oil Marketing": [
        "Petroleum Products",
        "Oil Marketing",
        "Oil & Gas",
        "Oil Gas & Consumable Fuels"
    ],

    "Information Technology": [
        "IT - Software",
        "IT - Services",
        "IT Software",
        "IT Services",
        "Information Technology",
        "Technology",
        "IT"
    ],

    "Pharmaceuticals": [
        "Pharmaceuticals & Biotechnology",
        "Pharmaceuticals and Biotechnology",
        "Pharmaceuticals",
        "Pharma",
        "Healthcare",
        "Health Care",
        "Biotechnology"
    ],

    "Banking": [
        "Banks",
        "Banking",
        "Financial Services",
        "Private Sector Banks",
        "Public Sector Banks"
    ],

    "Real Estate": [
        "Realty",
        "Real Estate",
        "Real Estate & Construction",
        "Real Estate and Construction"
    ],

    "Automobile": [
        "Automobiles",
        "Automobile",
        "Automobile and Auto Components",
        "Automobile & Auto Components",
        "Auto"
    ],

    "NBFC": [
        "Finance",
        "Financial Services",
        "NBFC",
        "Non Banking Financial Company",
        "Non Banking Financial Company (NBFC)"
    ],

    "FMCG": [
        "FMCG",
        "Fast Moving Consumer Goods",
        "Food Products",
        "Beverages",
        "Personal Products",
        "Agricultural Food & Other Products",
        "Diversified FMCG",
        "Cigarettes & Tobacco Products",
        "Consumer Staples"
    ],

    "Consumer Durables": [
        "Consumer Durables",
        "Consumer Goods",
        "Consumer Discretionary",
        "Household Appliances"
    ],

    "Metals": [
        "Metals",
        "Metals & Mining",
        "Metals and Mining",
        "Ferrous Metals",
        "Non - Ferrous Metals"
    ],

    "Infrastructure": [
        "Infrastructure",
        "Construction",
        "Construction Materials",
        "Capital Goods"
    ],

    "Telecom": [
        "Telecom",
        "Telecommunication",
        "Telecommunications",
        "Telecom Services"
    ],

    "Defence": [
        "Defence",
        "Aerospace & Defence",
        "Aerospace and Defence",
        "Capital Goods"
    ]

};

function normalizeClassification(value) {

    return String(value || "")
        .toLowerCase()
        .normalize("NFKC")
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "");

}


function candidates(sector, industries) {

    const sectorKey = Object.keys(map).find(key =>

        normalizeClassification(key) ===
        normalizeClassification(sector)

    );

    const aliases = [
        sector,
        ...(map[sectorKey] || [])
    ];

    const allowed = new Set(
        aliases.map(normalizeClassification)
    );

    const matches = industries.filter(company =>

        allowed.has(
            normalizeClassification(company.industry)
        )

    );

    return Array.from(

        new Map(

            matches.map(company => [
                norm(company.isin),
                company
            ])

        ).values()

    ).sort((a, b) =>

        a.name.localeCompare(b.name)

    );

}
// ==========================================
// 4. IMPACT CALCULATION
// ==========================================

function impact(direction, change) {

    return change === 0

        ? "neutral"

        : direction === 0

        ? "conditional"

        : direction * Math.sign(change) > 0

        ? "positive"

        : "negative";

}


// Support independent testing with Node.js

if (
    typeof module !== "undefined" &&
    module.exports
) {

    module.exports = {
        parseCSV,
        importCSV,
        candidates,
        impact
    };

    return;

}


// ==========================================
// 5. APPLICATION VARIABLES
// ==========================================

const $ = id => document.getElementById(id);

let stocks = [];
let industries = [];
let lookup = new Map();
let factors = {};


// ==========================================
// 6. PERSISTENT STORAGE
// ==========================================

function load(type) {

    try {

        const data = JSON.parse(

            localStorage.getItem(keys[type]) || "null"

        )?.data;

        return Array.isArray(data)

            ? data.filter(x =>

                x &&
                x.symbol &&
                x.name &&
                x.isin &&
                (type === "stocks" || x.industry)

            )

            : [];

    } catch {

        return [];

    }

}


function save(type, data) {

    try {

        localStorage.setItem(

            keys[type],

            JSON.stringify({

                updatedAt: new Date().toISOString(),

                data

            })

        );

        return true;

    } catch {

        return false;

    }

}


// ==========================================
// 7. TABLE RENDERING
// ==========================================

function cellRow(target, values) {

    const row = document.createElement("tr");

    for (const value of values) {

        const td = document.createElement("td");

        td.textContent = value || "—";

        row.append(td);

    }

    target.append(row);

}


// ==========================================
// 8. STOCK DATABASE INTERFACE
// ==========================================

function renderStocks() {

    const q = norm($("stock-search").value);

    const matches = stocks.filter(x => [

        x.symbol,
        x.name,
        x.isin,
        lookup.get(norm(x.isin))

    ].some(v => norm(v).includes(q)));

    const target = $("stock-results");

    target.replaceChildren();

    for (const x of matches.slice(0, 100)) {

        cellRow(target, [

            x.symbol,
            x.name,

            lookup.get(norm(x.isin)) ||
                "Unclassified",

            x.isin,
            x.series,
            x.listingDate

        ]);

    }

    $("stock-count").textContent =

        `${stocks.length} securities loaded | ` +

        `${matches.length} matches | ` +

        `Showing ${Math.min(100, matches.length)}`;

    $("stock-search").disabled = !stocks.length;

    const count = stocks.filter(x =>

        lookup.has(norm(x.isin))

    ).length;

    const percentage = stocks.length

        ? (100 * count / stocks.length).toFixed(2)

        : "0.00";

    $("classification-coverage").textContent =

        `Classified: ${count} | ` +

        `Unclassified: ${stocks.length - count} | ` +

        `Coverage: ${percentage}%`;

}


// ==========================================
// 9. INDUSTRY DATABASE INTERFACE
// ==========================================

function renderIndustries(reset = false) {

    const select = $("industry-select");

    const names = [

        ...new Set(

            industries.map(x => x.industry)

        )

    ].sort();

    if (reset) {

        const previous = select.value;

        select.replaceChildren(

            new Option("All Industries", ""),

            ...names.map(x => new Option(x, x))

        );

        if (names.includes(previous)) {

            select.value = previous;

        }

    }

    select.disabled = !industries.length;

    const matches = industries.filter(x =>

        !select.value ||
        x.industry === select.value

    );

    $("classified-count").textContent =
        industries.length;

    $("industry-count").textContent =
        names.length;

    $("selected-count").textContent =
        matches.length;

    const target = $("industry-results");

    target.replaceChildren();

    for (const x of matches) {

        cellRow(target, [

            x.symbol,
            x.name,
            x.industry,
            x.isin

        ]);

    }

}


// ==========================================
// 10. DATABASE INTEGRATION
// ==========================================

function refresh() {

    lookup = new Map(

        industries.map(x => [

            norm(x.isin),
            x.industry

        ])

    );

    renderStocks();

    renderIndustries(true);

}


// ==========================================
// 11. FILE IMPORT HANDLERS
// ==========================================

function bindImport(id, type, status) {

    $(id).addEventListener(

        "change",

        async e => {

            const input = e.currentTarget;

            const file = input.files[0];

            if (!file) return;

            const statusEl = $(status);

            input.disabled = true;

            try {

                const data = importCSV(

                    await file.text(),

                    type

                );

                if (type === "stocks") {

                    stocks = data;

                } else {

                    industries = data;

                }

                const saved = save(type, data);

                refresh();

                statusEl.textContent =

                    `${data.length} records imported. ` +

                    (saved

                        ? "Saved locally."

                        : "Browser storage unavailable; session only."

                    );

            } catch (err) {

                statusEl.textContent =

                    `Import failed: ${err.message} ` +

                    "Existing database retained.";

            } finally {

                input.value = "";

                input.disabled = false;

            }

        }

    );

}


// ==========================================
// 12. UNIFIED NAVIGATION
// ==========================================

const sections = {

    "Overview": "dashboard",

    "Stock Analysis": "stock-analysis",

    "Sector Analysis": "sector-analysis",

    "Scenario Simulator": "simulator"

};


document.querySelectorAll(".nav-link").forEach(

    button => button.addEventListener(

        "click",

        () => {

            document.querySelectorAll(

                ".nav-link"

            ).forEach(b =>

                b.classList.toggle(

                    "active",

                    b === button

                )

            );

            const page = button.dataset.page;

            for (const id of [

                ...Object.values(sections),

                "coming-soon"

            ]) {

                $(id).hidden =

                    id !== (

                        sections[page] ||
                        "coming-soon"

                    );

            }

            $("page-title").textContent =

                page === "Overview"

                    ? "Market Overview"

                    : page;

            $("section-title").textContent = page;

        }

    )

);


$("stock-search").addEventListener(

    "input",

    renderStocks

);


$("industry-select").addEventListener(

    "change",

    () => renderIndustries()

);


bindImport(

    "stock-file",

    "stocks",

    "storage-status"

);


bindImport(

    "industry-file",

    "industries",

    "industry-status"

);


// ==========================================
// 13. CLEAR SAVED DATABASES
// ==========================================

$("clear-databases").addEventListener(

    "click",

    () => {

        if (!confirm("Remove both saved databases?")) {

            return;

        }

        try {

            Object.values(keys).forEach(k =>

                localStorage.removeItem(k)

            );

        } catch (e) {

            $("storage-status").textContent =

                "Unable to clear browser storage: " +

                e.message;

            return;

        }

        stocks = [];

        industries = [];

        refresh();

        $("storage-status").textContent =

            "Saved databases cleared.";

        $("industry-status").textContent =

            "No industry database imported.";

        $("simulation-results").textContent =

            "Run a new scenario.";

    }

);


// ==========================================
// 14. HTML ELEMENT HELPER
// ==========================================

function el(tag, text, cls) {

    const node = document.createElement(tag);

    node.textContent = text;

    if (cls) {

        node.className = cls;

    }

    return node;

}


// ==========================================
// 15. DYNAMIC ECONOMIC SCENARIO ENGINE
// ==========================================

function scenario() {

    const factor = factors[

        $("factor-select").value

    ];

    const raw = $("factor-change").value.trim();

    const change = Number(raw);

    const target = $("simulation-results");

    if (

        !factor ||

        !raw ||

        !Number.isFinite(change) ||

        (factor.unit === "%" && change <= -100)

    ) {

        target.textContent =

            "Enter a valid change (price or exchange " +

            "rate cannot fall by 100% or more).";

        return;

    }

    target.replaceChildren(

        el(

            "p",

            `${factor.name}: ` +

            `${change > 0 ? "+" : ""}${change} ` +

            `${factor.unit} | Qualitative analysis only`,

            "result-heading"

        )

    );

    for (const sector of factor.sectors) {

        const result = impact(

            sector.direction,

            change

        );

        const card = el(

            "article",

            "",

            "impact-card " + result

        );

        const labels = {

            positive: "Potentially positive",

            negative: "Potentially negative",

            conditional: "Conditional impact",

            neutral: "No change selected"

        };

        const reason = change === 0

            ? "No shock selected."

            : change < 0

            ? "For an increase: " + sector.reason +

              " A decrease may change or reverse " +

              "this channel; responses need not be symmetric."

            : sector.reason;

        card.append(

            el("h3", sector.name),

            el(

                "strong",

                labels[result],

                "impact-" + result

            ),

            el("p", reason)

        );

        const list = el(

            "div",

            "",

            "company-list"

        );

        if (!industries.length) {

            list.textContent =

                "Import Nifty 500 classifications " +

                "in Sector Analysis.";

        } else if (change !== 0) {

            const matches = candidates(

                sector.name,

                industries

            );

            if (matches.length) {

                const details = el("details", "");

                details.append(

                    el(

                        "summary",

                        `${matches.length} industry ` +

                        "candidates — exposure unverified"

                    )

                );

                for (const x of matches) {

                    details.append(

                        el(

                            "p",

                            `${x.symbol} — ${x.name} | ` +

                            `${x.industry}`

                        )

                    );

                }

                list.append(

                    details,

                    el(

                        "p",

                        "Industry categories may be broader " +

                        "than this exposure. No company-specific " +

                        "return prediction."

                    )

                );

            } else {

                list.textContent =

                    "No matching classification in imported data.";

            }

        }

        card.append(list);

        target.append(card);

    }

}


// ==========================================
// 16. ECONOMIC FACTOR UNITS
// ==========================================

function units() {

    const f = factors[

        $("factor-select").value

    ];

    if (!f) return;

    $("factor-unit").textContent = f.unit;

    $("factor-change").value =

        f.unit === "bps"

            ? 25

            : f.unit === "pp"

            ? 1

            : 5;

    $("factor-change").step =

        f.unit === "bps" ? 1 : 0.1;

}


$("factor-select").addEventListener(

    "change",

    units

);


$("analyse-button").addEventListener(

    "click",

    scenario

);


$("analyse-button").disabled = true;


// ==========================================
// 17. APPLICATION INITIALIZATION
// ==========================================

stocks = load("stocks");

industries = load("industries");

refresh();

$("storage-status").textContent =

    stocks.length

        ? "Stock database restored from local storage."

        : "No saved stock database.";


$("industry-status").textContent =

    industries.length

        ? `${industries.length} classifications restored.`

        : "No industry database imported.";


const version = document.querySelector(".version");

if (version) {

    version.textContent = "MarketPulse v0.7.2";

}


// ==========================================
// 18. LOAD ECONOMIC KNOWLEDGE BASE
// ==========================================

fetch("economic-factors.json")

    .then(r => {

        if (!r.ok) {

            throw Error("HTTP " + r.status);

        }

        return r.json();

    })

    .then(data => {

        factors = data;
        const selector = $("factor-select");
        selector.replaceChildren(...Object.entries(data).map(([key, factor]) => {
            const option = document.createElement("option");
            option.value = key;
            option.textContent = factor.name;
            return option;
        }));

        units();

        $("analyse-button").disabled = false;
        if (window.ScenarioLab) window.ScenarioLab.mount(data);

    })

    .catch(e => {

        $("simulation-results").textContent =

            "Economic database unavailable: " +

            e.message;

    });

// MarketPulse v1.4 — Shared Database Loader

async function loadCentralDatabase() {

    if (globalThis.MarketPulsePublic) return;

    // Preserve existing user-imported databases.
    if (stocks.length && industries.length) {
        return;
    }

    try {

        const response = await fetch(
            "./data/company-database.json",
            { cache: "no-cache" }
        );

        if (!response.ok) {
            throw new Error("Central database unavailable");
        }

        const database = await response.json();

        if (
            database.schema_version !== 1 ||
            !Array.isArray(database.stocks) ||
            !Array.isArray(database.industries)
        ) {
            throw new Error("Invalid central database format");
        }

        if (!stocks.length && !$("stock-file").disabled) {

            stocks = database.stocks;

            const saved = save("stocks", stocks);

            $("storage-status").textContent =
                `${stocks.length} securities loaded automatically.` +
                (saved ? " Saved locally." : "");

        }

        if (!industries.length && !$("industry-file").disabled) {

            industries = database.industries;

            const saved = save("industries", industries);

            $("industry-status").textContent =
                `${industries.length} classifications loaded automatically.` +
                (saved ? " Saved locally." : "");

        }

        refresh();

        console.log(
            "MarketPulse central database loaded."
        );

    } catch (error) {

        console.warn(
            "Automatic database loading unavailable:",
            error.message
        );

        // Manual CSV imports remain available.

    }

}

loadCentralDatabase();


})();
