# MarketPulse India v1.1
# Historical Financial Data Engine

import sqlite3
import yfinance as yf
import pandas as pd
import math
import time

from pathlib import Path
from datetime import datetime, timezone


# ==========================================
# 1. CONFIGURATION
# ==========================================

PERIOD = "5y"

ROOT = Path(__file__).resolve().parent.parent

DB_PATH = ROOT / "data" / "marketpulse.db"

DB_PATH.parent.mkdir(parents=True, exist_ok=True)


# ==========================================
# 2. FINANCIAL ASSETS
# ==========================================

ASSETS = {

    "Market Indices": {
        "^NSEI": "NIFTY 50",
        "^BSESN": "SENSEX",
        "^NSEBANK": "BANK NIFTY"
    },

    "Economic Indicators": {
        "BZ=F": "Brent Crude Oil Futures",
        "INR=X": "USD/INR",
        "GC=F": "Gold Futures",
        "NG=F": "Natural Gas Futures",
        "^TNX": "US 10-Year Treasury Yield"
    },

    "Information Technology": {
        "TCS.NS": "TCS",
        "INFY.NS": "Infosys",
        "WIPRO.NS": "Wipro",
        "HCLTECH.NS": "HCL Technologies"
    },

    "Banking": {
        "HDFCBANK.NS": "HDFC Bank",
        "ICICIBANK.NS": "ICICI Bank",
        "SBIN.NS": "State Bank of India",
        "AXISBANK.NS": "Axis Bank"
    },

    "Energy": {
        "RELIANCE.NS": "Reliance Industries",
        "ONGC.NS": "ONGC",
        "OIL.NS": "Oil India",
        "BPCL.NS": "BPCL",
        "IOC.NS": "Indian Oil",
        "HINDPETRO.NS": "HPCL"
    },

    "Automobile": {
        "MARUTI.NS": "Maruti Suzuki",
        "M&M.NS": "Mahindra and Mahindra",
        "BAJAJ-AUTO.NS": "Bajaj Auto"
    },

    "Healthcare": {
        "SUNPHARMA.NS": "Sun Pharma",
        "CIPLA.NS": "Cipla",
        "DRREDDY.NS": "Dr Reddy's"
    },

    "Consumer Goods": {
        "HINDUNILVR.NS": "Hindustan Unilever",
        "ITC.NS": "ITC",
        "NESTLEIND.NS": "Nestle India",
        "ASIANPAINT.NS": "Asian Paints"
    },

    "Aviation": {
        "INDIGO.NS": "InterGlobe Aviation"
    },

    "Metals": {
        "TATASTEEL.NS": "Tata Steel",
        "HINDALCO.NS": "Hindalco"
    },

    "Real Estate": {
        "DLF.NS": "DLF",
        "GODREJPROP.NS": "Godrej Properties"
    },

    "Tyres": {
        "APOLLOTYRE.NS": "Apollo Tyres"
    }

}


# ==========================================
# 3. CREATE DATABASE
# ==========================================

def create_database():

    conn = sqlite3.connect(DB_PATH)

    conn.execute("PRAGMA journal_mode=WAL")

    conn.execute("""
        CREATE TABLE IF NOT EXISTS assets (
            symbol TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            sector TEXT NOT NULL
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS historical_prices (

            symbol TEXT NOT NULL,
            date TEXT NOT NULL,

            open REAL,
            high REAL,
            low REAL,
            close REAL NOT NULL,
            adjusted_close REAL,
            volume INTEGER,

            source TEXT NOT NULL,
            retrieved_at TEXT NOT NULL,

            PRIMARY KEY (symbol, date),

            FOREIGN KEY (symbol)
                REFERENCES assets(symbol)

        )
    """)

    conn.execute("""
        CREATE INDEX IF NOT EXISTS idx_price_date
        ON historical_prices(date)
    """)

    conn.commit()

    return conn


# ==========================================
# 4. DATA VALIDATION
# ==========================================

def safe_number(value):

    try:

        number = float(value)

        if not math.isfinite(number):
            return None

        return number

    except (ValueError, TypeError):

        return None


# ==========================================
# 5. DOWNLOAD HISTORICAL DATA
# ==========================================

def download_asset(symbol):

    ticker = yf.Ticker(symbol)

    history = ticker.history(
        period=PERIOD,
        interval="1d",
        auto_adjust=False,
        actions=False
    )

    if history.empty:

        raise ValueError(
            "No historical data available"
        )

    return history


# ==========================================
# 6. SAVE DATA TO SQLITE
# ==========================================

def save_asset(conn, symbol, name, sector, history):

    retrieved_at = datetime.now(
        timezone.utc
    ).isoformat()

    records = []

    for date, row in history.iterrows():

        close = safe_number(row.get("Close"))

        if close is None:
            continue

        volume = safe_number(row.get("Volume"))

        records.append((

            symbol,
            str(date.date()),

            safe_number(row.get("Open")),
            safe_number(row.get("High")),
            safe_number(row.get("Low")),

            close,

            safe_number(row.get("Adj Close")),

            int(volume) if volume is not None else None,

            "Yahoo Finance via yfinance",

            retrieved_at

        ))

    if not records:

        raise ValueError("No valid records found")

    with conn:

        conn.execute("""
            INSERT INTO assets (symbol, name, sector)
            VALUES (?, ?, ?)

            ON CONFLICT(symbol) DO UPDATE SET
                name = excluded.name,
                sector = excluded.sector
        """, (symbol, name, sector))

        conn.executemany("""

            INSERT INTO historical_prices (

                symbol,
                date,
                open,
                high,
                low,
                close,
                adjusted_close,
                volume,
                source,
                retrieved_at

            )

            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

            ON CONFLICT(symbol, date) DO UPDATE SET

                open = excluded.open,
                high = excluded.high,
                low = excluded.low,
                close = excluded.close,
                adjusted_close = excluded.adjusted_close,
                volume = excluded.volume,
                source = excluded.source,
                retrieved_at = excluded.retrieved_at

        """, records)

    return len(records)


# ==========================================
# 7. DATABASE SUMMARY
# ==========================================

def database_summary(conn):

    print("\n" + "=" * 55)
    print("MARKETPULSE DATABASE SUMMARY")
    print("=" * 55)

    assets = conn.execute("""
        SELECT COUNT(*) FROM assets
    """).fetchone()[0]

    observations = conn.execute("""
        SELECT COUNT(*) FROM historical_prices
    """).fetchone()[0]

    dates = conn.execute("""
        SELECT MIN(date), MAX(date)
        FROM historical_prices
    """).fetchone()

    print("Total assets:", assets)

    print("Total historical observations:", observations)

    print("Earliest date:", dates[0])

    print("Latest date:", dates[1])

    print("Database location:", DB_PATH)

    if DB_PATH.exists():

        size = DB_PATH.stat().st_size / (1024 * 1024)

        print(f"Database file size: {size:.2f} MB")


# ==========================================
# 8. MAIN PROGRAM
# ==========================================

def main():

    conn = create_database()

    successful = 0
    failed = []

    print("MarketPulse v1.1")
    print("Historical Data Collection")
    print("Requested period:", PERIOD)

    try:

        for sector, companies in ASSETS.items():

            print("\nSector:", sector)

            for symbol, name in companies.items():

                print(f"Downloading {name}...", flush=True)

                try:

                    history = download_asset(symbol)

                    count = save_asset(
                        conn,
                        symbol,
                        name,
                        sector,
                        history
                    )

                    print(f"Success: {count} observations")

                    successful += 1

                except Exception as error:

                    print("Failed:", error)

                    failed.append(symbol)

                time.sleep(2)

        database_summary(conn)

        print("\nSuccessful assets:", successful)

        print("Failed assets:", len(failed))

        if failed:

            print("Failed symbols:", ", ".join(failed))

    finally:

        conn.close()


if __name__ == "__main__":

    main()