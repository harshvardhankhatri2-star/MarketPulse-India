"""Offline regression checks; no API keys or network calls."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
import public_data


class PublicDataTests(unittest.TestCase):
    def test_partial_failure_keeps_other_sources(self):
        good = {"name": "USD/INR", "status": "available", "value": 90.1,
                "observation_date": "2026-12-18"}
        with patch.object(public_data, "API_KEY", "test-only"), \
                patch.object(public_data, "fetch_indicator", side_effect=RuntimeError), \
                patch.object(public_data, "fetch_usd_inr", return_value=good), \
                patch.object(public_data, "fetch_us_yield", side_effect=RuntimeError), \
                patch.object(public_data, "fetch_repo_rate", side_effect=RuntimeError), \
                patch.object(public_data, "fetch_inflation", side_effect=RuntimeError):
            data = public_data.collect_indicators()
        self.assertEqual(len(data), 6)
        self.assertEqual(data["usd_inr"]["status"], "available")
        self.assertEqual(data["usd_inr"]["max_age_days"], 10)
        self.assertIsNone(data["brent_spot"]["value"])
        self.assertEqual(data["us_yield"]["status"], "unavailable")

    def test_all_failed_does_not_replace_snapshot(self):
        failed = {"source": {"status": "unavailable"}}
        with patch.object(public_data, "collect_indicators", return_value=failed), \
                patch.object(public_data, "OUTPUT") as output:
            with self.assertRaises(RuntimeError):
                public_data.main()
            output.parent.mkdir.assert_not_called()


if __name__ == "__main__":
    unittest.main()
