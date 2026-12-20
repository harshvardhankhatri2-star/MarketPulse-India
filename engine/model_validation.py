"""Out-of-sample conditional fit metrics; not a trading backtest."""
import math


def evaluate(actual, model, market_only):
    actual, model, market_only = tuple(actual), tuple(model), tuple(market_only)
    if not actual or len(actual) != len(model) or len(model) != len(market_only):
        raise ValueError("Mismatched test observations")
    if not all(math.isfinite(float(v)) for seq in (actual, model, market_only) for v in seq):
        raise ValueError("Invalid test observations")
    n = len(actual)
    mae = sum(abs(a - b) for a, b in zip(actual, model)) / n
    baseline = sum(abs(a - b) for a, b in zip(actual, market_only)) / n
    zero = sum(abs(a) for a in actual) / n
    improvement = 1 - mae / baseline if baseline > 0 else None
    # Predeclared conservative screen: minimum sample, beat both baselines.
    passed = n >= 64 and mae < baseline and mae < zero
    return {
        "passed": bool(passed),
        "test_observations": n,
        "market_only_mae_pp": round(float(baseline), 6),
        "zero_return_mae_pp": round(float(zero), 6),
        "model_mae_pp": round(float(mae), 6),
        "relative_mae_improvement": round(float(improvement), 6) if improvement is not None else None,
        "method": "Chronological holdout; market-only and zero-return MAE benchmarks; same-day market control"
    }
