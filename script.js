
// MarketPulse India v0.3

const navLinks = document.querySelectorAll(".nav-link");

const dashboard = document.getElementById("dashboard");
const pageTitle = document.getElementById("page-title");
const comingSoon = document.getElementById("coming-soon");
const sectionTitle = document.getElementById("section-title");
const simulator = document.getElementById("simulator");
const stockAnalysis =
    document.getElementById("stock-analysis");

const factorSelect = document.getElementById("factor-select");
const factorChange = document.getElementById("factor-change");
const factorUnit = document.getElementById("factor-unit");
const analyseButton = document.getElementById("analyse-button");
const results = document.getElementById("simulation-results");

let economicData = {};

// 1. Navigation System

navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

        const page = link.dataset.page;

        dashboard.hidden = true;
        comingSoon.hidden = true;
        simulator.hidden = true;
        stockAnalysis.hidden = true;

        if (page === "Overview") {

            pageTitle.textContent = "Market Overview";
            dashboard.hidden = false;

        } else if (page === "Stock Analysis") {

            pageTitle.textContent = "Stock Analysis";
            stockAnalysis.hidden = false;

        } else if (page === "Scenario Simulator") {

            pageTitle.textContent = "Scenario Simulator";
            simulator.hidden = false;

        } else {

            pageTitle.textContent = page;
            sectionTitle.textContent = page;
            comingSoon.hidden = false;

        }

    });

});

   


// 2. Load Economic Database

async function loadEconomicData() {

    analyseButton.disabled = true;

    try {

        const response = await fetch("economic-factors.json");

        if (!response.ok) {
            throw new Error("Database could not be loaded.");
        }

        economicData = await response.json();

        updateFactorUnit();

        analyseButton.disabled = false;

        console.log("Economic database loaded.");

    } catch (error) {

        results.textContent =
            "Unable to load the economic database.";

        console.error(error);

    }

}


// 3. Update Measurement Units

function updateFactorUnit() {

    const selected = factorSelect.value;
    const factor = economicData[selected];

    if (!factor) {
        return;
    }

    factorUnit.textContent = factor.unit;

    if (selected === "repo_rate") {

        factorChange.value = 25;
        factorChange.step = 25;

    } else if (selected === "inflation") {

        factorChange.value = 1;
        factorChange.step = 0.1;

    } else {

        factorChange.value = 5;
        factorChange.step = 0.1;

    }

}

factorSelect.addEventListener(
    "change",
    updateFactorUnit
);


// 4. Determine Potential Sector Impact

function calculateImpact(direction, change) {

    if (change === 0) {
        return "neutral";
    }

    if (direction === 0) {
        return "conditional";
    }

    const impact = direction * Math.sign(change);

    if (impact > 0) {
        return "positive";
    }

    return "negative";

}


// 5. Generate Scenario Analysis

function analyseScenario() {

    const selected = factorSelect.value;
    const rawChange = factorChange.value.trim();
    const change = Number(rawChange);

    const factor = economicData[selected];

    if (!factor || rawChange === "" ||
        !Number.isFinite(change)) {

        results.textContent =
            "Please enter a valid economic change.";

        return;

    }

    results.replaceChildren();

    const heading = document.createElement("p");

    heading.className = "result-heading";

    const sign = change > 0 ? "+" : "";

    heading.textContent =
        factor.name + ": " +
        sign + change + " " + factor.unit +
        " | Qualitative sector analysis";

    results.appendChild(heading);

    factor.sectors.forEach(function (sector) {

        const impact = calculateImpact(
            sector.direction,
            change
        );

        const labels = {
            positive: "Potentially Positive",
            negative: "Potentially Negative",
            conditional: "Conditional Impact",
            neutral: "No Change Selected"
        };

        let explanation = sector.reason;

        if (change === 0) {

            explanation =
                "No economic shock has been selected.";

        } else if (change < 0 &&
                   sector.direction !== 0) {

            explanation =
                "For an increase: " + sector.reason +
                " A decrease may reverse this economic channel, " +
                "although the actual response may not be symmetric.";

        }

        const card = document.createElement("article");

        card.className = "impact-card " + impact;

        const title = document.createElement("h3");
        title.textContent = sector.name;

        const status = document.createElement("strong");
        status.className = "impact-" + impact;
        status.textContent = labels[impact];

        const reason = document.createElement("p");
        reason.textContent = explanation;

       
const companies = createCompanyExposureList(sector);
        card.append(title, status, reason, companies);

        results.appendChild(card);

    });

}


// 6. Activate Simulator

analyseButton.addEventListener(
    "click",
    analyseScenario
);

loadEconomicData();

console.log("MarketPulse India v0.3 initialized");
// Stock Database Interface

const stockFile = document.getElementById("stock-file");

const stockSearch = document.getElementById("stock-search");

const stockCount = document.getElementById("stock-count");

const stockResults = document.getElementById("stock-results");


// Render securities

function renderStocks(stocks) {

    stockResults.replaceChildren();

    stocks.slice(0, 100).forEach(stock => {

        const row = document.createElement("tr");

      const values = [
    stock.symbol,
    stock.name,
    findStockIndustry(stock.isin || ""),
    stock.isin,
    stock.series,
    stock.listingDate
];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value || "--";

            row.appendChild(cell);

        });

        stockResults.appendChild(row);

    });

    stockCount.textContent =
        stockDatabase.length + " securities loaded | " +
        stocks.length + " matching results | Showing " +
        Math.min(stocks.length, 100);

}


// Import database

stockFile.addEventListener("change", async function () {

    const file = stockFile.files[0];

    if (!file) return;

    try {

        await importStocks(file);

        stockSearch.disabled = false;
        stockSearch.value = "";

        renderStocks(stockDatabase);

    } catch (error) {

        stockDatabase = [];
        stockSearch.disabled = true;
        stockResults.replaceChildren();

        stockCount.textContent =
            "Import failed: " + error.message;

    }

});


// Search database

stockSearch.addEventListener("input", function () {

    const matchingStocks = searchStocks(stockSearch.value);

    renderStocks(matchingStocks);

});

// MarketPulse v0.6
// Dynamic Industry Exposure Mapping

const INDUSTRY_MAP = {

    "Oil Exploration": [
        "Oil"
    ],

    "Aviation": [
        "Transport Services"
    ],

    "Paints": [
        "Consumer Durables"
    ],

    "Tyres": [
        "Auto Components"
    ],

    "Oil Marketing": [
        "Petroleum Products"
    ],

    "Information Technology": [
        "IT - Software",
        "IT - Services",
        "Information Technology"
    ],

    "Pharmaceuticals": [
        "Pharmaceuticals & Biotechnology",
        "Pharmaceuticals"
    ],

    "Banking": [
        "Banks"
    ],

    "Real Estate": [
        "Realty",
        "Real Estate"
    ],

    "Automobile": [
        "Automobiles"
    ],

    "NBFC": [
        "Finance"
    ],

    "FMCG": [
        "Food Products",
        "Beverages",
        "Personal Products",
        "Agricultural Food & Other Products",
        "Diversified FMCG",
        "Cigarettes & Tobacco Products"
    ],

    "Consumer Durables": [
        "Consumer Durables"
    ]

};


// Industries whose classifications are broader
// than the economic exposure being analysed.

const BROAD_EXPOSURES = new Set([
    "Oil Exploration",
    "Aviation",
    "Paints",
    "Tyres",
    "Oil Marketing",
    "NBFC",
    "FMCG"
]);


function normalizeIndustry(value) {

    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

}


function getScenarioCompanies(sectorName) {

    const mappedIndustries =
        INDUSTRY_MAP[sectorName] || [];

    const allowedIndustries = new Set(
        mappedIndustries.map(normalizeIndustry)
    );

    const matchedCompanies = industryDatabase.filter(
        stock => allowedIndustries.has(
            normalizeIndustry(stock.industry)
        )
    );

    const uniqueCompanies = Array.from(
        new Map(
            matchedCompanies.map(stock => [
                stock.isin,
                stock
            ])
        ).values()
    );

    return uniqueCompanies.sort((a, b) =>
        a.name.localeCompare(b.name)
    );

}


function createCompanyExposureList(sector) {

    const container = document.createElement("div");

    container.className = "company-list";

    if (industryDatabase.length === 0) {

        container.textContent =
            "Import the Nifty 500 database in Sector Analysis " +
            "to identify related companies.";

        return container;

    }

    const companies =
        getScenarioCompanies(sector.name);

    if (companies.length === 0) {

        container.textContent =
            "No matching industry classifications found " +
            "in the imported database.";

        return container;

    }

    const details = document.createElement("details");

    const summary = document.createElement("summary");

    const broad = BROAD_EXPOSURES.has(sector.name);

    summary.textContent =
        companies.length +
        (broad
            ? " industry candidates — exposure unverified"
            : " industry-matched securities");

    summary.style.cursor = "pointer";
    summary.style.color = "var(--accent)";

    details.appendChild(summary);

    companies.forEach(company => {

        const item = document.createElement("p");

        item.textContent =
            company.symbol + " — " +
            company.name + " | " +
            company.industry;

        details.appendChild(item);

    });

    container.appendChild(details);

    const note = document.createElement("p");

    note.textContent = broad
        ? "This industry category is broader than the target " +
          "sector. Individual company exposure requires verification."
        : "Industry membership does not establish individual " +
          "company sensitivity or predicted stock returns.";

    container.appendChild(note);

    return container;

}
// ==========================================
// MarketPulse v0.6.1
// Dynamic Scenario Engine
// ==========================================

(() => {

    const industryMap = {
        "Oil Exploration": ["Oil"],
        "Aviation": ["Transport Services"],
        "Paints": ["Consumer Durables"],
        "Tyres": ["Auto Components"],
        "Oil Marketing": ["Petroleum Products"],
        "Information Technology": [
            "IT - Software",
            "IT - Services",
            "Information Technology"
        ],
        "Pharmaceuticals": [
            "Pharmaceuticals & Biotechnology",
            "Pharmaceuticals"
        ],
        "Banking": ["Banks"],
        "Real Estate": ["Realty", "Real Estate"],
        "Automobile": ["Automobiles"],
        "NBFC": ["Finance"],
        "FMCG": [
            "Food Products",
            "Beverages",
            "Personal Products",
            "Agricultural Food & Other Products",
            "Diversified FMCG",
            "Cigarettes & Tobacco Products"
        ],
        "Consumer Durables": ["Consumer Durables"]
    };

    const normalize = value =>
        String(value || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, " ");

    function findCompanies(sectorName) {

        const allowed = new Set(
            (industryMap[sectorName] || [])
                .map(normalize)
        );

        const matches = industryDatabase.filter(
            company => allowed.has(
                normalize(company.industry)
            )
        );

        return Array.from(
            new Map(
                matches.map(company => [
                    company.isin,
                    company
                ])
            ).values()
        ).sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }

    function runDynamicScenario() {

        // Generate existing economic analysis
        analyseScenario();

        const factor = economicData[factorSelect.value];

        if (!factor) return;

        const cards = results.querySelectorAll(
            ".impact-card"
        );

        cards.forEach((card, index) => {

            const sector = factor.sectors[index];

            if (!sector) return;

            const oldList = card.querySelector(
                ".company-list"
            );

            if (!oldList) return;

            oldList.replaceChildren();

            if (
                typeof industryDatabase === "undefined" ||
                industryDatabase.length === 0
            ) {

                oldList.textContent =
                    "Import the Nifty 500 industry database first.";

                return;
            }

            const companies = findCompanies(
                sector.name
            );

            if (companies.length === 0) {

                oldList.textContent =
                    "No matching industry found in the imported database.";

                return;
            }

            const details = document.createElement(
                "details"
            );

            const summary = document.createElement(
                "summary"
            );

            summary.textContent =
                companies.length +
                " industry-matched candidates";

            summary.style.color = "var(--accent)";
            summary.style.cursor = "pointer";

            details.appendChild(summary);

            companies.forEach(company => {

                const item = document.createElement("p");

                item.textContent =
                    company.symbol + " — " +
                    company.name + " | " +
                    company.industry;

                details.appendChild(item);

            });

            const note = document.createElement("p");

            note.textContent =
                "Industry-based candidates only. " +
                "Individual economic exposure and stock returns " +
                "have not been verified.";

            oldList.append(details, note);

        });

    }

    analyseButton.removeEventListener(
        "click",
        analyseScenario
    );

    analyseButton.addEventListener(
        "click",
        runDynamicScenario
    );

    document.querySelector(".version").textContent =
        "MarketPulse v0.6.1";

    console.log(
        "MarketPulse dynamic scenario engine loaded."
    );

})();
