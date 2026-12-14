// MarketPulse India v0.5
// Industry Intelligence Engine

let industryDatabase = [];

async function importIndustries(file) {

    const text = await file.text();
    const rows = parseCSV(text);

    if (!rows.length) {
        throw new Error("The CSV file is empty.");
    }

    const headers = rows.shift().map(value =>
        value.replace(/^\uFEFF/, "")
             .trim()
             .toUpperCase()
    );

    const nameIndex = headers.indexOf("COMPANY NAME");
    const symbolIndex = headers.indexOf("SYMBOL");
    const industryIndex = headers.indexOf("INDUSTRY");
    const isinIndex = headers.indexOf("ISIN CODE");

    if ([nameIndex, symbolIndex, industryIndex,
         isinIndex].includes(-1)) {

        throw new Error(
            "Invalid constituent CSV. Columns found: " +
            headers.join(", ")
        );

    }

    industryDatabase = rows

        .filter(row =>
            row[symbolIndex] &&
            row[industryIndex] &&
            row[isinIndex]
        )

        .map(row => ({

            name: row[nameIndex],
            symbol: row[symbolIndex],
            industry: row[industryIndex],
            isin: row[isinIndex].toUpperCase()

        }));

    // Remove duplicate securities using ISIN

    industryDatabase = Array.from(
        new Map(
            industryDatabase.map(stock =>
                [stock.isin, stock]
            )
        ).values()
    );

    return industryDatabase.length;
}


// Return all available industries

function getIndustries() {

    return [...new Set(

        industryDatabase.map(stock => stock.industry)

    )].sort();

}


// Find companies belonging to an industry

function getIndustryStocks(industry) {

    return industryDatabase.filter(stock =>

        stock.industry === industry

    );

}


// Find industry using ISIN

function findStockIndustry(isin) {

    const match = industryDatabase.find(stock =>

        stock.isin === isin.trim().toUpperCase()

    );

    return match ? match.industry : "Unclassified";

}
