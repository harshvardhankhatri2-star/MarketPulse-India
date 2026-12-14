// MarketPulse India v0.5
// Industry Dashboard Interface

const sectorPanel =
    document.getElementById("sector-analysis");

const industryFile =
    document.getElementById("industry-file");

const industrySelect =
    document.getElementById("industry-select");

const industryStatus =
    document.getElementById("industry-status");

const industryResults =
    document.getElementById("industry-results");


// Sector navigation

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", function () {

        sectorPanel.hidden =
            link.dataset.page !== "Sector Analysis";

        if (link.dataset.page === "Sector Analysis") {

            document.getElementById("coming-soon")
                .hidden = true;

        }

    });

});


// Render the industry table

function renderIndustryStocks(stocks) {

    industryResults.replaceChildren();

    document.getElementById("selected-count")
        .textContent = stocks.length;

    stocks.forEach(stock => {

        const row = document.createElement("tr");

        const values = [

            stock.symbol,
            stock.name,
            stock.industry,
            stock.isin

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value || "--";

            row.appendChild(cell);

        });

        industryResults.appendChild(row);

    });

}


// Import industry classifications

industryFile.addEventListener("change", async function () {

    const file = industryFile.files[0];

    if (!file) return;

    industryStatus.textContent = "Importing database...";

    try {

        const count = await importIndustries(file);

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

        document.getElementById("classified-count")
            .textContent = count;

        document.getElementById("industry-count")
            .textContent = industries.length;

        industryStatus.textContent =
            count + " classified securities imported.";

        renderIndustryStocks(industryDatabase);

    } catch (error) {

        industryDatabase = [];

        industrySelect.disabled = true;

        industryResults.replaceChildren();

        ["classified-count", "industry-count",
         "selected-count"].forEach(id => {

            document.getElementById(id)
                .textContent = "--";

        });

        industryStatus.textContent =
            "Import failed: " + error.message;

        console.error(error);

    }

    industryFile.value = "";

});


// Filter companies by industry

industrySelect.addEventListener("change", function () {

    const selected = industrySelect.value;

    if (selected === "") {

        renderIndustryStocks(industryDatabase);

    } else {

        renderIndustryStocks(
            getIndustryStocks(selected)
        );

    }

});
