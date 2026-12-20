import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
import public_india as india

class IndiaTests(unittest.TestCase):
    def test_csv_daily(self):
        raw = "TIME_PERIOD,OBS_VALUE\n2025-12-01,6.00\n2025-12-02,5.75\nwrong,NaN\n"
        self.assertEqual(india.parse_observations(raw), {"2025-12-01": 6.0, "2025-12-02": 5.75})

    def test_csv_monthly(self):
        raw = "TIME_PERIOD,OBS_VALUE\n2025-01,3.5\n2025-02,3.1\n2025-03,NaN\n"
        self.assertEqual(india.parse_observations(raw, True), {"2025-01-31": 3.5, "2025-02-28": 3.1})

    def test_units(self):
        with patch.object(india, "download_series", return_value={"2025-01-30": 6.0, "2025-01-31": 5.75}):
            self.assertEqual(india.fetch_repo_rate()["change_bps"], -25)
        with patch.object(india, "download_series", return_value={"2025-01-31": 3.5, "2025-02-28": 3.1}):
            record = india.fetch_inflation()
            self.assertEqual(record["change_pp"], -0.4)
            self.assertEqual(record["observation_period"], "2025-02")
            self.assertNotIn("change_bps", record)

    def test_invalid_payload(self):
        with self.assertRaises(ValueError):
            india.parse_observations("<html>Not data</html>")

if __name__ == "__main__":
    unittest.main()
