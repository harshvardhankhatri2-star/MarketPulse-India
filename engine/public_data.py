# MarketPulse v1.7
# Public Economic Data Engine

import os
import json
import math

from public_macro import fetch_macro_indicators
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError, URLError


ROOT = Path(__file__).resolve().parent.parent

OUTPUT = ROOT / "data" / "public-energy.json"


API_KEY = os.environ.get("EIA_API_KEY")


# ==========================================
# PUBLIC ECONOMIC DATA SOURCES
# ==========================================

INDICATORS = {

    "brent_spot": {

        "name": "Brent Crude Oil Spot",

        "route": "petroleum/pri/spt",

        "series": "RBRTE",

        "unit": "USD/barrel",

        "source_url":
            "https://www.eia.gov/dnav/pet/hist/RBRTED.htm"

    },

    "natural_gas_spot": {

        "name": "Henry Hub Natural Gas Spot",

        "route": "natural-gas/pri/fut",

        "series": "RNGWHHD",

        "unit": "USD/MMBtu",

        "source_url":
            "https://www.eia.gov/dnav/ng/hist/RNGWHHDd.htm"

    }

}


# ==========================================
# RETRIEVE API DATA
# ==========================================

def fetch_indicator(config):

    params = {

        "api_key": API_KEY,

        "frequency": "daily",

        "data[0]": "value",

        "facets[series][]": config["series"],

        "sort[0][column]": "period",

        "sort[0][direction]": "desc",

        "length": 30

    }

    url = (
        "https://api.eia.gov/v2/"
        + config["route"]
        + "/data/?"
        + urlencode(params)
    )


    try:

        with urlopen(url, timeout=30) as response:

            result = json.load(response)

    except HTTPError as error:

        raise RuntimeError(
            f"EIA returned HTTP {error.code}"
        ) from None

    except URLError:

        raise RuntimeError(
            "Could not connect to EIA."
        ) from None


    rows = result.get("response", {}).get("data", [])

    observations = {}


    for row in rows:

        try:

            value = float(row["value"])

            date = datetime.strptime(
                row["period"],
                "%Y-%m-%d"
            ).date().isoformat()


            if math.isfinite(value):

                observations[date] = value


        except (ValueError, TypeError, KeyError):

            continue


    valid = sorted(
        observations.items(),
        reverse=True
    )


    if len(valid) < 2:

        raise ValueError(
            "Insufficient valid observations."
        )


    latest_date, latest = valid[0]

    previous_date, previous = valid[1]


    change = latest - previous

    change_percent = (

        change / previous * 100

        if previous > 0

        else None

    )


    return {

        "name": config["name"],

        "value": latest,

        "previous_value": previous,

        "change": change,

        "change_percent": change_percent,

        "observation_date": latest_date,

        "previous_date": previous_date,

        "unit": config["unit"],

        "source": "US Energy Information Administration",

        "source_url": config["source_url"],

        "status": "available",

        "data_type": "Spot price"

    }


# ==========================================
# GENERATE PUBLIC DATA FILE
# ==========================================

def main():

    if not API_KEY:
        raise RuntimeError(
            "EIA_API_KEY environment variable is missing."
        )

    print("\nMarketPulse Public Data Engine")
    print("-" * 45)

    indicators = {}

    for key, config in INDICATORS.items():

        record = fetch_indicator(config)
        indicators[key] = record

        print(
            record["name"],
            "| Value:", record["value"],
            "| Date:", record["observation_date"],
            "| Status: Available"
        )

    print("\nFetching macroeconomic indicators...")

    indicators.update(fetch_macro_indicators())

    output = {
        "updated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "frequency": "Daily observations",

        "provider": "EIA, Federal Reserve, US Treasury",

        "indicators": indicators
    }

    OUTPUT.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    temporary = OUTPUT.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(
            output,
            indent=2,
            allow_nan=False
        ),
        encoding="utf-8"
    )

    temporary.replace(OUTPUT)

    print("\nPUBLIC DATA COLLECTION COMPLETE")
    print("Indicators:", len(indicators))
    print("Output:", OUTPUT)


if __name__ == "__main__":
    main()