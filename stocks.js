// MarketPulse India v0.4
// NSE Securities Database Engine

let stockDatabase = [];

// Parse CSV, including quoted fields

function parseCSV(text) {
    const rows = [];

    let row = [];
    let field = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {

        const char = text[i];

        if (char === '"') {

            if (quoted && text[i + 1] === '"') {
                field += '"';
                i++;
            } else {
                quoted = !quoted;
            }

        } else if (char === "," && !quoted) {

            row.push(field.trim());
            field = "";

        } else if (char === "\n" && !quoted) {

            row.push(field.trim());
            rows.push(row);

            row = [];
            field = "";

        } else {

            field += char;

        }
    }

    if (field.length || row.length) {
        row.push(field.trim());
        rows.push(row);
    }

    return rows;
}


// Import NSE securities

async function importStocks(file) {

    const text = await file.text();
    const rows = parseCSV(text);

    const headers = rows.shift().map(
        value => value.replace(/^\uFEFF/, "")
                      .trim()
                      .toUpperCase()
    );

    const symbolIndex = headers.indexOf("SYMBOL");
    const nameIndex = headers.indexOf("NAME OF COMPANY");
    const isinIndex = headers.indexOf("ISIN NUMBER");
    const seriesIndex = headers.indexOf("SERIES");
    const dateIndex = headers.indexOf("DATE OF LISTING");

    if ([symbolIndex, nameIndex, isinIndex,
         seriesIndex, dateIndex].includes(-1)) {

        throw new Error("Invalid NSE equity CSV format.");

    }

    stockDatabase = rows

        .filter(row => row[symbolIndex])

        .map(row => ({

            symbol: row[symbolIndex],
            name: row[nameIndex],
            isin: row[isinIndex],
            series: row[seriesIndex],
            listingDate: row[dateIndex],
            exchange: "NSE"

        }));

    return stockDatabase.length;

}


// Search securities

function searchStocks(query) {

    query = query.trim().toLowerCase();

    return stockDatabase.filter(stock =>

        stock.name.toLowerCase().includes(query) ||

        stock.symbol.toLowerCase().includes(query) ||

        stock.isin.toLowerCase().includes(query)

    );

}
