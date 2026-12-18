import csv
import json
import os

from pathlib import Path
from datetime import datetime, timezone


ROOT = Path(__file__).resolve().parent.parent

IMPORTS = ROOT / "data" / "imports"

OUTPUT = ROOT / "data" / "company-database.json"


def read_csv(filename, fields, unique_fields):

    records = {}

    with (IMPORTS / filename).open(
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.DictReader(file)

        headers = {
            header.strip().upper()
            for header in (reader.fieldnames or [])
        }

        missing = set(fields.values()) - headers

        if missing:
            raise ValueError(
                f"{filename}: Missing columns {missing}"
            )

        for row in reader:

            cleaned = {
                key.strip().upper(): (value or "").strip()
                for key, value in row.items()
                if key is not None
            }

            record = {
                name: cleaned.get(column, "")
                for name, column in fields.items()
            }

            if not all(
                record.get(field)
                for field in unique_fields
            ):
                continue

            if not record["name"]:
                continue

            if "industry" in record and not record["industry"]:
                continue

            record["isin"] = record["isin"].upper()
            record["symbol"] = record["symbol"].upper()

            key = tuple(
                record[field]
                for field in unique_fields
            )

            records[key] = record

    if not records:
        raise ValueError(f"No valid records in {filename}")

    return list(records.values())


def main():

    stocks = read_csv(
        "EQUITY_L.csv",
        {
            "symbol": "SYMBOL",
            "name": "NAME OF COMPANY",
            "isin": "ISIN NUMBER",
            "series": "SERIES",
            "listingDate": "DATE OF LISTING"
        },
        ["symbol", "series", "isin"]
    )

    industries = read_csv(
        "ind_nifty500list.csv",
        {
            "symbol": "SYMBOL",
            "name": "COMPANY NAME",
            "isin": "ISIN CODE",
            "industry": "INDUSTRY"
        },
        ["isin"]
    )

    classified = {
        company["isin"]
        for company in industries
    }

    matched = sum(
        stock["isin"] in classified
        for stock in stocks
    )

    database = {

        "schema_version": 1,

        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "sources": [
            "NSE Equity Securities CSV",
            "Nifty 500 Constituents CSV"
        ],

        "statistics": {
            "securities": len(stocks),
            "classified_securities": len(industries),
            "matched_securities": matched,
            "industry_count": len({
                company["industry"]
                for company in industries
            })
        },

        "stocks": stocks,

        "industries": industries
    }

    OUTPUT.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    temporary = OUTPUT.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(
            database,
            ensure_ascii=False,
            indent=2
        ),
        encoding="utf-8"
    )

    os.replace(temporary, OUTPUT)

    print("\nMARKETPULSE CENTRAL DATABASE")
    print("-" * 40)
    print("Total securities:", len(stocks))
    print("Classified securities:", len(industries))
    print("Matched securities:", matched)
    print("Industries:", database["statistics"]["industry_count"])
    print("Database generated successfully.")
    print("Output:", OUTPUT)


if __name__ == "__main__":
    main()