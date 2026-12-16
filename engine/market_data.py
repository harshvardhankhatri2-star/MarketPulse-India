import yfinance as yf
from datetime import datetime, timezone
import json
from pathlib import Path


TICKERS = {
    "NIFTY 50": "^NSEI",
    "SENSEX": "^BSESN",
    "BANK NIFTY": "^NSEBANK",
    "Brent Crude Oil Futures": "BZ=F",
    "USD/INR": "INR=X"
}


def fetch_market_data(name, symbol):

    ticker = yf.Ticker(symbol)

    history = ticker.history(
        period="1mo",
        interval="1d",
        auto_adjust=False
    )

    if history.empty:
        raise ValueError("No market data returned")

    close = history["Close"].dropna()

    if len(close) < 2:
        raise ValueError("Insufficient historical data")

    current = float(close.iloc[-1])
    previous = float(close.iloc[-2])

    if previous == 0:
        raise ValueError("Invalid previous closing price")

    change = current - previous
    percentage = change / previous * 100

    return {
        "name": name,
        "symbol": symbol,
        "price": round(current, 2),
        "previous_price": round(previous, 2),
        "change": round(change, 2),
        "change_percent": round(percentage, 2),
        "market_date": str(close.index[-1].date()),
        "status": "available"
    }


def main():

    market_data = {}

    for name, symbol in TICKERS.items():

        try:

            market_data[name] = fetch_market_data(
                name, symbol
            )

            print(name, "successfully retrieved")

        except Exception as error:

            market_data[name] = {
                "name": name,
                "symbol": symbol,
                "status": "unavailable"
            }

            print(name, "failed:", error)

    output = {

        "updated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "source": "Yahoo Finance via yfinance",

        "data_type": "Latest available daily observations",

        "markets": market_data

    }

    output_path = (
        Path(__file__).resolve().parent.parent
        / "data"
        / "market-data.json"
    )

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with output_path.open("w", encoding="utf-8") as file:

        json.dump(
            output,
            file,
            indent=4,
            allow_nan=False
        )

    print("\nMarket data collection completed.")
    print("Output:", output_path)


if __name__ == "__main__":

    main()