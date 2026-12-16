import time
import subprocess
import sys
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo


# Configuration

UPDATE_INTERVAL = 15 * 60

IST = ZoneInfo("Asia/Kolkata")

ENGINE_PATH = (
    Path(__file__).resolve().parent
    / "market_data.py"
)


def update_market():

    now = datetime.now(IST)

    print("\n" + "=" * 50)

    print("MarketPulse Automatic Data Engine")

    print("Update time:", now.strftime(
        "%d-%m-%Y %H:%M:%S IST"
    ))

    print("=" * 50)

    try:

        subprocess.run(
            [sys.executable, str(ENGINE_PATH)],
            check=True,
            timeout=180
        )

        print("Market data collection cycle completed.")

    except subprocess.TimeoutExpired:

        print("Update timed out. Retrying next cycle.")

    except Exception as error:

        print("Update failed:", error)


def main():

    print("MarketPulse v1.0 Auto Update Engine")
    print("Update interval: 15 minutes")
    print("Press Ctrl+C to stop.")

    try:

        while True:

            update_market()

            print("\nNext update in 15 minutes.")

            time.sleep(UPDATE_INTERVAL)

    except KeyboardInterrupt:

        print("\nAutomatic updates stopped.")


if __name__ == "__main__":

    main()