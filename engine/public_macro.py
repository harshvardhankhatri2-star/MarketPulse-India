import json
import math
import re
import xml.etree.ElementTree as ET

from datetime import datetime
from html import unescape
from urllib.request import Request, urlopen


FED_URL = (
    "https://www.federalreserve.gov/releases/"
    "h10/hist/dat00_in.htm"
)

TREASURY_URL = (
    "https://home.treasury.gov/resource-center/"
    "data-chart-center/interest-rates/pages/xml"
    "?data=daily_treasury_yield_curve"
    "&field_tdr_date_value="
)


def download(url):
    request = Request(
        url,
        headers={
            "User-Agent": "MarketPulse-India/1.9"
        }
    )

    with urlopen(request, timeout=40) as response:
        return response.read()


def make_record(
    name, observations, unit, source, url, data_type
):
    observations = sorted(observations.items())

    if len(observations) < 2:
        raise RuntimeError(
            f"Insufficient observations for {name}"
        )

    previous_date, previous = observations[-2]
    current_date, current = observations[-1]

    change = current - previous

    change_percent = (
        change / previous * 100
        if previous != 0 else None
    )

    record = {
        "name": name,
        "value": round(current, 4),
        "previous_value": round(previous, 4),
        "change": round(change, 4),
        "change_percent": (
            round(change_percent, 4)
            if change_percent is not None else None
        ),
        "observation_date": current_date,
        "previous_date": previous_date,
        "unit": unit,
        "source": source,
        "source_url": url,
        "status": "available",
        "data_type": data_type
    }

    if data_type == "yield":
        record["change_bps"] = round(change * 100, 2)

    return record


def fetch_usd_inr():
    html = download(FED_URL).decode(
        "utf-8", errors="replace"
    )

    observations = {}

    for row in re.findall(
        r"<tr\b[^>]*>(.*?)</tr>",
        html,
        flags=re.I | re.S
    ):
        cells = re.findall(
            r"<t[dh]\b[^>]*>(.*?)</t[dh]>",
            row,
            flags=re.I | re.S
        )

        cells = [
            unescape(
                re.sub(r"<[^>]+>", "", cell)
            ).strip()
            for cell in cells
        ]

        if len(cells) < 2:
            continue

        try:
            date = datetime.strptime(
                cells[0].upper(), "%d-%b-%y"
            ).date().isoformat()

            value = float(
                cells[1].replace(",", "")
            )

            if math.isfinite(value) and value > 0:
                observations[date] = value

        except (ValueError, TypeError):
            continue

    return make_record(
        "USD/INR",
        observations,
        "INR/USD",
        "Federal Reserve",
        FED_URL,
        "exchange_rate"
    )


def fetch_us_yield():
    observations = {}

    current_year = datetime.now().year

    for year in [current_year, current_year - 1]:
        url = TREASURY_URL + str(year)
        root = ET.fromstring(download(url))

        for element in root.iter():
            if element.tag.split("}")[-1] != "properties":
                continue

            fields = {
                child.tag.split("}")[-1]: child.text
                for child in element
            }

            try:
                date = fields["NEW_DATE"][:10]

                datetime.strptime(date, "%Y-%m-%d")

                value = float(fields["BC_10YEAR"])

                if math.isfinite(value):
                    observations[date] = value

            except (KeyError, ValueError, TypeError):
                continue

        if len(observations) >= 2:
            break

    return make_record(
        "US 10-Year Treasury Yield",
        observations,
        "%",
        "US Treasury",
        TREASURY_URL + str(current_year),
        "yield"
    )


def fetch_macro_indicators():
    return {
        "usd_inr": fetch_usd_inr(),
        "us_yield": fetch_us_yield()
    }


if __name__ == "__main__":
    print("MarketPulse Macroeconomic Engine")
    print("-" * 45)

    indicators = fetch_macro_indicators()

    print(json.dumps(indicators, indent=4))

    print("\nMACROECONOMIC ANALYSIS COMPLETE")