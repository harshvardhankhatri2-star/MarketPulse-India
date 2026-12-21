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


def walk_forward(design, target, split, folds=4):
    """Expanding-window conditional return attribution on disjoint holdout blocks.

    Columns are intercept, contemporaneous NIFTY return, lagged factors.
    This measures conditional fit, not executable trading performance.
    """
    import numpy as np
    x = np.asarray(design, dtype=float)
    y = np.asarray(target, dtype=float)
    if (x.ndim != 2 or x.shape[1] < 3 or y.shape != (len(x),)
            or split <= x.shape[1] or folds < 2 or len(x) - split < folds
            or not np.isfinite(x).all() or not np.isfinite(y).all()):
        raise ValueError("Invalid walk-forward input")
    predictions, baseline, blocks = [], [], []
    for indices in np.array_split(np.arange(split, len(y)), folds):
        start, stop = int(indices[0]), int(indices[-1]) + 1
        train = x[:start]
        beta, _, rank, _ = np.linalg.lstsq(train, y[:start], rcond=None)
        if rank != x.shape[1]:
            raise ValueError("Rank deficient training window")
        market = np.linalg.lstsq(train[:, :2], y[:start], rcond=None)[0]
        full_pred = x[start:stop] @ beta
        base_pred = x[start:stop, :2] @ market
        predictions.extend(full_pred)
        baseline.extend(base_pred)
        metrics = evaluate(y[start:stop], full_pred, base_pred)
        blocks.append({"train_count": start, "test_count": stop - start,
                       "model_mae_pp": metrics["model_mae_pp"],
                       "market_only_mae_pp": metrics["market_only_mae_pp"]})
    result = evaluate(y[split:], predictions, baseline)
    result["folds"] = blocks
    result["method"] = "Expanding-window conditional fit with same-day market return"
    return result
