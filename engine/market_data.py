# MarketPulse v1.3
# Reliable Market Data Engine

import yfinance as yf
import json
import math
import os
import tempfile

from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent

OUTPUT = ROOT / "data" / "market-data.json"


TICKERS = {
    "NIFTY 50": "^NSEI",
    "SENSEX": "^BSESN",
    "BANK NIFTY": "^NSEBANK",

    "Brent Crude Oil Futures": "BZ=F",
    "USD/INR": "INR=X",
    "Gold Futures": "GC=F",
    "Natural Gas Futures": "NG=F",
    "Silver Futures": "SI=F",
    "Copper Futures": "HG=F",
    "US 10-Year Treasury Yield": "^TNX",
    "Dollar Index": "DX-Y.NYB",
    "India VIX": "^INDIAVIX"
}


def now():

    return datetime.now(timezone.utc).isoformat()


def load_previous():

    try:

        return json.loads(
            OUTPUT.read_text(encoding="utf-8")
        ).get("markets", {})

    except (OSError, ValueError):

        return {}


def fetch_market_data(name, symbol):

    history = yf.Ticker(symbol).history(
        period="1mo",
        interval="1d",
        auto_adjust=False,
        actions=False,
        timeout=15
    )

    if history.empty:

        raise ValueError("No observations returned")

    close = history["Close"].dropna().sort_index()

    if len(close) < 2:

        raise ValueError("Insufficient observations")

    current = float(close.iloc[-1])
    previous = float(close.iloc[-2])

    if not all(math.isfinite(x)
               for x in [current, previous]):

        raise ValueError("Invalid numerical data")

    if previous == 0:

        raise ValueError("Previous value is zero")

    change = current - previous

    percentage = change / previous * 100

    return {

        "name": name,

        "symbol": symbol,

        "price": current,

        "previous_price": previous,

        "change": change,

        "change_percent": percentage,

        "market_date": str(close.index[-1].date()),

        "previous_date": str(close.index[-2].date()),

        "retrieved_at": now(),

        "status": "available",

        "interval": "1d"

    }


def main():

    previous_data = load_previous()

    markets = {}

    for name, symbol in TICKERS.items():

        try:

            markets[name] = fetch_market_data(
                name, symbol
            )

            print(
                f"{name}: "
                f"{markets[name]['price']:.4f} "
                f"({markets[name]['change_percent']:+.2f}%)",
                flush=True
            )

        except Exception as error:

            old = previous_data.get(name)

            if (
                old
                and old.get("symbol") == symbol
                and isinstance(old.get("price"), (int, float))
                and math.isfinite(old["price"])
            ):

                markets[name] = {

                    **old,

                    "status": "stale",

                    "last_attempt_at": now()

                }

            else:

                markets[name] = {

                    "name": name,

                    "symbol": symbol,

                    "status": "unavailable"

                }

            print(f"{name}: Failed — {error}", flush=True)


    output = {

        "updated_at": now(),

        "source": "Yahoo Finance via yfinance",

        "data_type": "Latest available daily observations",

        "markets": markets

    }

    OUTPUT.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    # Write atomically so the browser never reads
    # a partially written JSON file.

    temp_path = None

    try:

        with tempfile.NamedTemporaryFile(
            mode="w",
            dir=OUTPUT.parent,
            suffix=".tmp",
            encoding="utf-8",
            delete=False
        ) as file:

            temp_path = Path(file.name)

            json.dump(
                output,
                file,
                indent=2,
                allow_nan=False
            )

        os.replace(temp_path, OUTPUT)

    finally:

        if temp_path and temp_path.exists():

            temp_path.unlink()

    print("\nMarketPulse data update completed.")


if __name__ == "__main__":

    main()