# MarketPulse v1.2.3
# Historical Chart Data Exporter

import sqlite3
import json
import math
import os

from pathlib import Path
from datetime import datetime, timezone


ROOT = Path(__file__).resolve().parent.parent

DB_PATH = ROOT / "data" / "marketpulse.db"

OUTPUT = ROOT / "data" / "historical-charts.json"


def main():

    if not DB_PATH.exists():

        raise FileNotFoundError(
            "Historical database not found."
        )

    result = {
        "exported_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "source": "Yahoo Finance via yfinance",

        "assets": []
    }

    with sqlite3.connect(DB_PATH) as conn:

        assets = conn.execute("""
            SELECT symbol, name, sector
            FROM assets
            ORDER BY name
        """).fetchall()

        for symbol, name, sector in assets:

            # Use adjusted prices for equities where available.
            # Use ordinary closing prices for other assets.

            price_column = (
                "COALESCE(adjusted_close, close)"
                if symbol.endswith(".NS")
                else "close"
            )

            rows = conn.execute(f"""
                SELECT date, {price_column}
                FROM historical_prices
                WHERE symbol = ?
                ORDER BY date
            """, (symbol,)).fetchall()

            prices = []

            for date, price in rows:

                if price is None:
                    continue

                if not math.isfinite(price):
                    continue

                prices.append({
                    "date": date,
                    "price": round(price, 6)
                })

            if not prices:
                continue

            result["assets"].append({

                "symbol": symbol,

                "name": name,

                "sector": sector,

                "price_type": (
                    "Adjusted close where available"
                    if symbol.endswith(".NS")
                    else "Close"
                ),

                "prices": prices

            })

            print(
                f"{name}: {len(prices)} observations"
            )

    OUTPUT.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    temporary = OUTPUT.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(
            result,
            separators=(",", ":"),
            allow_nan=False
        ),
        encoding="utf-8"
    )

    os.replace(temporary, OUTPUT)

    print("\nHistorical chart export completed.")

    print("Assets:", len(result["assets"]))

    print("Output:", OUTPUT)


if __name__ == "__main__":

    main()