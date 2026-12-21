# MarketPulse v1.5
# Historical Economic Sensitivity Engine

import sqlite3
import json
import math

import numpy as np
import pandas as pd
import statsmodels.api as sm
from model_validation import evaluate, walk_forward

from pathlib import Path
from datetime import datetime, timezone


ROOT = Path(__file__).resolve().parent.parent

DB_PATH = ROOT / "data" / "marketpulse.db"

OUTPUT = ROOT / "data" / "sensitivities.json"

MIN_OBSERVATIONS = 320


# ==========================================
# ECONOMIC FACTORS
# ==========================================

FACTORS = {

    "crude_oil": ("BZ=F", "percent"),

    "usd_inr": ("INR=X", "percent"),

    "gold": ("GC=F", "percent"),

    "natural_gas": ("NG=F", "percent"),

    "us_yield": ("^TNX", "bps")

}


# ==========================================
# LOAD HISTORICAL SERIES
# ==========================================

def load_series(conn, symbol, column="close"):

    if column not in ["close", "adjusted_close"]:

        raise ValueError("Invalid price column")

    data = pd.read_sql_query(

        f"""
        SELECT date, {column} AS value
        FROM historical_prices
        WHERE symbol = ?
        ORDER BY date
        """,

        conn,

        params=(symbol,)

    )

    if data.empty:

        return pd.Series(dtype=float)

    data["date"] = pd.to_datetime(data["date"])

    data["value"] = pd.to_numeric(
        data["value"],
        errors="coerce"
    )

    series = data.set_index("date")["value"]

    today = pd.Timestamp.now(
        tz="Asia/Kolkata"
    ).normalize().tz_localize(None)

    series = series[series.index < today]

    return series.replace(
        [np.inf, -np.inf],
        np.nan
    ).sort_index()


# ==========================================
# DAILY RETURNS
# ==========================================

def returns(series):

    prices = series.where(series > 0)

    return prices.pct_change(
        fill_method=None
    ) * 100


# ==========================================
# PREPARE ECONOMIC DATA
# ==========================================

def prepare_factors(conn):

    market = load_series(conn, "^NSEI")

    if market.empty:

        raise ValueError("NIFTY 50 history missing.")

    market_returns = returns(market)

    factors = pd.DataFrame({

        "market": market_returns

    })

    available = {}
    missing = []

    for name, (symbol, unit) in FACTORS.items():

        series = load_series(conn, symbol)

        if series.count() < MIN_OBSERVATIONS:

            missing.append(name)
            continue

        if unit == "bps":

            movement = series.diff() * 100

        else:

            movement = returns(series)

        # Use observations labelled with the
        # previous NSE trading date to reduce
        # same-day cross-market timing problems.

        factors[name] = movement.reindex(
            market.index
        ).shift(1)

        available[name] = unit

    if not available:

        raise ValueError(
            "No usable economic factors found."
        )

    return factors, available, missing


# ==========================================
# JSON-SAFE NUMBERS
# ==========================================

def safe_number(value):

    value = float(value)

    if math.isfinite(value):

        return round(value, 6)

    return None


# ==========================================
# COMPANY REGRESSION MODEL
# ==========================================

def analyse_company(
    conn,
    symbol,
    name,
    sector,
    factors,
    available
):

    prices = load_series(
        conn,
        symbol,
        "adjusted_close"
    )

    stock_returns = returns(
        prices.reindex(factors.index)
    )

    dataset = factors.copy()

    dataset["stock"] = stock_returns

    dataset = dataset.replace(

        [np.inf, -np.inf],

        np.nan

    ).dropna()


    if len(dataset) < MIN_OBSERVATIONS:

        return None


    y = dataset["stock"]

    X = dataset.drop(columns="stock")

    X = sm.add_constant(
        X,
        has_constant="add"
    )


    # Chronological train-test split

    split = int(len(dataset) * 0.8)

    X_train = X.iloc[:split]

    y_train = y.iloc[:split]

    X_test = X.iloc[split:]

    y_test = y.iloc[split:]


    if np.linalg.matrix_rank(
        X_train.to_numpy()
    ) < X_train.shape[1]:

        return None


    model = sm.OLS(

        y_train,

        X_train

    ).fit(

        cov_type="HAC",

        cov_kwds={"maxlags": 5}

    )


    # Held-out historical fit assessment

    predictions = model.predict(X_test)

    # Fit benchmark on the same training rows; no test-set parameter fitting.
    benchmark = sm.OLS(y_train, X_train[["const", "market"]]).fit()
    benchmark_predictions = benchmark.predict(X_test[["const", "market"]])
    validation = evaluate(y_test, predictions, benchmark_predictions)

    if list(X.columns[:2]) != ["const", "market"]:
        raise ValueError("Unexpected benchmark columns")
    rolling = walk_forward(X, y, split)
    for block in rolling["folds"]:
        start = block["train_count"]
        block["start_date"] = str(dataset.index[start].date())
        block["end_date"] = str(dataset.index[start + block["test_count"] - 1].date())
    # Preserve the original validation decision and require both checks.
    validation["fixed_split_passed"] = validation["passed"]
    validation["passed"] = validation["passed"] and rolling["passed"]

    errors = y_test - predictions

    mae = np.mean(np.abs(errors))

    ss_res = np.sum(errors ** 2)

    ss_tot = np.sum(
        (y_test - y_test.mean()) ** 2
    )

    test_r_squared = (

        1 - ss_res / ss_tot

        if ss_tot > 0

        else np.nan

    )


    # Confidence intervals

    intervals = model.conf_int(alpha=0.05)

    sensitivities = {}


    for factor, unit in available.items():

        beta = model.params[factor]

        lower = intervals.loc[factor, 0]

        upper = intervals.loc[factor, 1]

        if lower > 0:

            direction = "positive"

        elif upper < 0:

            direction = "negative"

        else:

            direction = "uncertain"


        sensitivities[factor] = {

            "coefficient": safe_number(beta),

            "confidence_interval": [

                safe_number(lower),

                safe_number(upper)

            ],

            "p_value": safe_number(
                model.pvalues[factor]
            ),

            "direction": direction,

            "factor_unit": unit

        }


    return {

        "symbol": symbol,

        "name": name,

        "sector": sector,

        "observations": len(dataset),

        "training_observations": len(y_train),

        "test_observations": len(y_test),

        "start_date": str(
            dataset.index[0].date()
        ),

        "end_date": str(
            dataset.index[-1].date()
        ),

        "training_end_date": str(
            y_train.index[-1].date()
        ),

        "training_r_squared": safe_number(
            model.rsquared
        ),

        "test_r_squared": safe_number(
            test_r_squared
        ),

        "test_mae_percentage_points": safe_number(
            mae
        ),

        "validation": validation,
        "walk_forward": rolling,
        "factor_covariance": {
            key: {other: float(model.cov_params().loc[key, other])
                  for other in available}
            for key in available
        },

        "sensitivities": sensitivities

    }


# ==========================================
# MAIN PROGRAM
# ==========================================

def main():

    if not DB_PATH.exists():

        raise FileNotFoundError(
            "Historical database not found."
        )

    print("MarketPulse Sensitivity Engine")
    print("-" * 45)


    conn = sqlite3.connect(DB_PATH)

    results = []

    skipped = []

    try:

        factors, available, missing = prepare_factors(
            conn
        )

        print(
            "Available factors:",
            ", ".join(available)
        )


        companies = conn.execute("""

            SELECT symbol, name, sector
            FROM assets
            WHERE symbol LIKE '%.NS'
            ORDER BY name

        """).fetchall()


        for symbol, name, sector in companies:

            try:

                result = analyse_company(

                    conn,

                    symbol,

                    name,

                    sector,

                    factors,

                    available

                )

                if result:

                    results.append(result)

                    print(

                        f"{name}: "

                        f"{result['observations']} observations "

                        f"| R² = {result['training_r_squared']}"

                    )

                else:

                    skipped.append(symbol)

                    print(name, "— Insufficient usable data")


            except Exception as error:

                skipped.append(symbol)

                print(name, "— Failed:", error)


    finally:

        conn.close()


    output = {

        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "model": "Multivariate OLS with HAC uncertainty",
        "validation_note": "Conditional held-out fit against market-only and zero-return benchmarks; not a trading backtest or price forecast.",

        "market_control": "NIFTY 50",

        "economic_factor_timing":
            "Previous NSE trading date",

        "available_factors": available,

        "missing_factors": missing,

        "companies_analysed": len(results),

        "skipped_companies": skipped,

        "results": results

    }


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


    print("\nANALYSIS COMPLETE")

    print("Companies analysed:", len(results))

    print("Companies skipped:", len(skipped))
    print("Passed held-out screen:", sum(r["validation"]["passed"] for r in results))

    print("Output:", OUTPUT)


if __name__ == "__main__":

    main()