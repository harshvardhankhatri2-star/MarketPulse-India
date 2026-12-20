"""BIS public policy-rate and monthly CPI observations for India.

Sources: BIS WS_CBPOL and WS_LONG_CPI; see https://data.bis.org/help/legal.
Data is not a live RBI or MoSPI feed and does not imply BIS endorsement.
"""
import calendar
import csv
import io
import math
from datetime import date
from urllib.request import Request, urlopen

from public_macro import make_record

API = "https://stats.bis.org/api/v2/data/dataflow/BIS"
REPO_URL = "https://data.bis.org/topics/CBPOL/BIS,WS_CBPOL,1.0/D.IN"
CPI_URL = "https://data.bis.org/topics/CPI/BIS,WS_LONG_CPI,1.0/M.IN.771"
SOURCE = "Bank for International Settlements (BIS)"


def parse_observations(text, monthly=False):
    """Read SDMX CSV, rejecting malformed periods and nonfinite values."""
    reader = csv.DictReader(io.StringIO(text.lstrip("\ufeff")))
    if not {"TIME_PERIOD", "OBS_VALUE"}.issubset(reader.fieldnames or []):
        raise ValueError("Unexpected BIS CSV schema")
    observations = {}
    for row in reader:
        try:
            period = row["TIME_PERIOD"].strip()
            if monthly:
                if len(period) != 7:
                    continue
                month = date.fromisoformat(period + "-01")
                observed = month.replace(day=calendar.monthrange(month.year, month.month)[1])
            else:
                observed = date.fromisoformat(period)
            value = float(row["OBS_VALUE"])
            if math.isfinite(value) and observed <= date.today():
                observations[observed.isoformat()] = value
        except (TypeError, AttributeError, ValueError):
            continue
    return observations


def download_series(flow, key, monthly=False):
    url = f"{API}/{flow}/1.0/{key}?lastNObservations=5&format=csv"
    request = Request(url, headers={
        "Accept": "text/csv",
        "User-Agent": "MarketPulse-India/2.1"
    })
    with urlopen(request, timeout=40) as response:
        return parse_observations(response.read().decode("utf-8-sig"), monthly)


def fetch_repo_rate():
    observations = download_series("WS_CBPOL", "D.IN")
    record = make_record("RBI Repo Rate", observations, "%", SOURCE, REPO_URL, "yield")
    record["data_type"] = "policy_rate"
    record["frequency"] = "Daily series, published periodically"
    record["note"] = "India central bank policy rate; change vs previous published daily observation."
    return record


def fetch_inflation():
    observations = download_series("WS_LONG_CPI", "M.IN.771", monthly=True)
    record = make_record("Consumer Price Inflation", observations, "% YoY", SOURCE, CPI_URL, "inflation")
    record["change_pp"] = record["change"]
    record["observation_period"] = record["observation_date"][:7]
    record["previous_period"] = record["previous_date"][:7]
    record["frequency"] = "Monthly"
    record["note"] = "BIS year-on-year consumer price change; change vs previous monthly inflation rate."
    return record
