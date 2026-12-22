"""Assemble only the public site assets. Never copy private research files."""
import json
import math
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = (
    "index.html", "style.css", "metallic.css", "scenario-lab.css", "release.css",
    "app.js", "ui.js", "charts.js", "scenario-lab.js", "public-research.js",
    "market-intelligence.js", "sensitivity-ui.js", "heatmap.js",
    "public-energy.js", "public-quality.js", "public-refresh.js", "economic-factors.json",
)
EXPECTED = {"brent_spot", "natural_gas_spot", "usd_inr", "us_yield", "repo_rate", "inflation"}
FIELDS = {
    "name", "value", "previous_value", "change", "change_percent", "change_bps",
    "change_pp", "observation_date", "previous_date", "observation_period",
    "previous_period", "unit", "source", "source_url", "status", "data_type",
    "frequency", "note", "max_age_days",
}


def build(root=ROOT, destination=None):
    root = Path(root)
    destination = Path(destination) if destination is not None else root / "_site"
    if destination.exists() and any(destination.iterdir()):
        raise ValueError("Public output must be empty; use a fresh output directory.")
    snapshot = json.loads((root / "data/public-energy.json").read_text(encoding="utf-8"))
    indicators = snapshot.get("indicators", {})
    if set(indicators) != EXPECTED:
        raise ValueError("Expected six economic indicator records")
    for record in indicators.values():
        if record.get("status") not in {"available", "unavailable"}:
            raise ValueError("Invalid indicator status")
        if record["status"] == "available":
            if not isinstance(record.get("value"), (int, float)) or not math.isfinite(record["value"]):
                raise ValueError("Invalid available value")
        if not str(record.get("source_url", "")).startswith("https://"):
            raise ValueError("Expected HTTPS source")
    for name in ASSETS:
        if not (root / name).is_file():
            raise FileNotFoundError(name)
    # Project only known public fields, dropping any unrelated snapshot metadata.
    public = {key: snapshot[key] for key in ("updated_at", "frequency", "provider") if key in snapshot}
    public["indicators"] = {key: {k: v for k, v in record.items() if k in FIELDS}
                            for key, record in indicators.items()}
    serialized = json.dumps(public, ensure_ascii=False, allow_nan=False, indent=2)
    destination.mkdir(parents=True, exist_ok=True)
    (destination / "data").mkdir()
    for name in ASSETS:
        shutil.copyfile(root / name, destination / name)
    # Avoid loading Chart.js in the public edition where historical charts are disabled.
    index = destination / "index.html"
    index.write_text("\n".join(line for line in index.read_text(encoding="utf-8").splitlines()
                               if "cdn.jsdelivr.net/npm/chart.js@" not in line) + "\n", encoding="utf-8")
    (destination / "public-mode.js").write_text(
        'globalThis.MarketPulsePublic = true;\ndocument.documentElement.dataset.publicMode = "true";\n',
        encoding="utf-8"
    )
    (destination / "data/public-energy.json").write_text(serialized, encoding="utf-8")
    (destination / ".nojekyll").touch()
    print("Public build:", destination)
    print("Public data files:", [p.name for p in (destination / "data").iterdir()])
    return destination


if __name__ == "__main__":
    build()
