"""Local research only: extend historical coverage using the imported Nifty 500 list.

Existing downloaded histories are preserved. Failed symbols do not stop the run.
Neither raw data nor generated historical models are deployed to the public site.
"""
import argparse
import csv
import re
import time
from collections import defaultdict, deque
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def candidates(path, existing):
    """Round-robin industries; exclude already downloaded tickers."""
    groups = defaultdict(deque)
    seen = set()
    with Path(path).open(encoding="utf-8-sig", newline="") as file:
        for raw in csv.DictReader(file):
            row = {str(k).strip().upper(): str(v or "").strip() for k, v in raw.items() if k}
            symbol = row.get("SYMBOL", "").upper()
            name = row.get("COMPANY NAME", "")
            industry = row.get("INDUSTRY", "")
            if not re.fullmatch(r"[A-Z0-9&._-]+", symbol) or not name or not industry:
                continue
            ticker = symbol + ".NS"
            if ticker in existing or ticker in seen:
                continue
            groups[industry].append((ticker, name, industry))
            seen.add(ticker)
    while groups:
        for industry in sorted(list(groups)):
            yield groups[industry].popleft()
            if not groups[industry]:
                del groups[industry]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=50, help="Maximum new symbols to attempt")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit must be positive")
    from historical_data import create_database, download_asset, save_asset
    path = ROOT / "data" / "imports" / "ind_nifty500list.csv"
    if not path.exists():
        parser.error("Missing data/imports/ind_nifty500list.csv")
    conn = create_database()
    succeeded = failed = 0
    try:
        existing = {r[0] for r in conn.execute(
            "SELECT symbol FROM historical_prices GROUP BY symbol HAVING COUNT(*) >= 320"
        )}
        for i, (ticker, name, industry) in enumerate(candidates(path, existing)):
            if i >= args.limit:
                break
            try:
                history = download_asset(ticker)
                count = save_asset(conn, ticker, name, industry, history)
                print(f"{ticker}: {count} rows", flush=True)
                succeeded += 1
            except Exception as error:
                failed += 1
                print(f"{ticker}: failed ({type(error).__name__})", flush=True)
            time.sleep(2)
        print(f"Completed: {succeeded} downloaded, {failed} failed. Data stored locally.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
