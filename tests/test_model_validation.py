import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from model_validation import evaluate
from expand_universe import candidates

class ModelValidationTests(unittest.TestCase):
    def test_good_and_bad_models(self):
        actual = [1., -1.] * 40
        self.assertTrue(evaluate(actual, [.9, -.9] * 40, [0.] * 80)["passed"])
        self.assertFalse(evaluate(actual, [2., -2.] * 40, [0.] * 80)["passed"])
        self.assertFalse(evaluate(actual[:20], actual[:20], [0.] * 20)["passed"])

    def test_coverage(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "list.csv"
            path.write_text("Symbol,Company Name,Industry\nA,A Ltd,IT\nB,B Ltd,IT\nC,C Ltd,Metals\nD,D Ltd,Metals\n")
            result = list(candidates(path, {"A.NS"}))
            self.assertEqual([item[0] for item in result], ["B.NS", "C.NS", "D.NS"])

if __name__ == "__main__":
    unittest.main()
