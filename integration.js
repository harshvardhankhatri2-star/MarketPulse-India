// MarketPulse India v0.5.1
// Database Integration Engine


// Calculate classification coverage

function updateClassificationCoverage() {

    const classifiedISINs = new Set(

        industryDatabase.map(stock =>
            stock.isin.trim().toUpperCase()
        )

    );

    let classified = 0;

    stockDatabase.forEach(stock => {

        const isin = (stock.isin || "")
            .trim()
            .toUpperCase();

        if (classifiedISINs.has(isin)) {

            classified++;

        }

    });

    const total = stockDatabase.length;

    const unclassified = total - classified;

    const percentage = total > 0
        ? (classified / total * 100).toFixed(2)
        : "0.00";

    document.getElementById(
        "classification-coverage"
    ).textContent =

        "Classified: " + classified +
        " | Unclassified: " + unclassified +
        " | Coverage: " + percentage + "%";

}


// Save databases after successful imports

function observeDatabaseImports() {

    const stockObserver = new MutationObserver(() => {

        if (stockDatabase.length > 0) {

            const saved = saveDatabase(
                STORAGE_KEYS.stocks,
                stockDatabase
            );

            document.getElementById(
                "storage-status"
            ).textContent = saved
                ? "Stock database saved locally."
                : "Unable to save stock database.";

        }

        updateClassificationCoverage();

    });

    stockObserver.observe(
        document.getElementById("stock-count"),
        {
            childList: true,
            subtree: true,
            characterData: true
        }
    );


    const industryObserver = new MutationObserver(() => {

        if (industryDatabase.length > 0) {

            saveDatabase(
                STORAGE_KEYS.industries,
                industryDatabase
            );

        }

        if (stockDatabase.length > 0) {

            renderStocks(
                searchStocks(stockSearch.value)
            );

        }

        updateClassificationCoverage();

    });

    industryObserver.observe(
        document.getElementById("industry-status"),
        {
            childList: true,
            subtree: true,
            characterData: true
        }
    );

}


// Restore stock database

function restoreStockDatabase() {

    stockDatabase = loadDatabase(
        STORAGE_KEYS.stocks
    );

    if (stockDatabase.length === 0) return;

    stockSearch.disabled = false;

    renderStocks(stockDatabase);

    document.getElementById(
        "storage-status"
    ).textContent =
        "Stock database restored from local storage.";

}


// Restore industry database

function restoreIndustryDatabase() {

    industryDatabase = loadDatabase(
        STORAGE_KEYS.industries
    );

    if (industryDatabase.length === 0) return;

    const industries = getIndustries();

    industrySelect.replaceChildren();

    industrySelect.add(
        new Option("All Industries", "")
    );

    industries.forEach(industry => {

        industrySelect.add(
            new Option(industry, industry)
        );

    });

    industrySelect.disabled = false;

    document.getElementById(
        "classified-count"
    ).textContent = industryDatabase.length;

    document.getElementById(
        "industry-count"
    ).textContent = industries.length;

    industryStatus.textContent =
        industryDatabase.length +
        " classified securities restored.";

    renderIndustryStocks(industryDatabase);

}


// Clear saved databases

document.getElementById(
    "clear-databases"
).addEventListener("click", function () {

    const confirmed = confirm(
        "Remove both saved databases?"
    );

    if (!confirmed) return;

    removeDatabase(STORAGE_KEYS.stocks);
    removeDatabase(STORAGE_KEYS.industries);

    location.reload();

});


// Initialize database integration

restoreIndustryDatabase();

restoreStockDatabase();

updateClassificationCoverage();

observeDatabaseImports();

console.log(
    "MarketPulse database integration initialized."
);
