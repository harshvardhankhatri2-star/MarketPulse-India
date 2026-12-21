import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from model_validation import walk_forward


class WalkForwardTests(unittest.TestCase):
    def setUp(self):
        rng = np.random.default_rng(18)
        self.x = np.column_stack((np.ones(323), rng.normal(size=(323, 2))))
        self.y = self.x @ np.array([.05, .9, -.8])

    def test_disjoint_folds(self):
        result = walk_forward(self.x, self.y, 258)
        self.assertTrue(result["passed"])
        self.assertEqual(result["test_observations"], 65)
        self.assertEqual([b["train_count"] for b in result["folds"]], [258, 275, 291, 307])
        self.assertEqual(result["model_mae_pp"], 0)

    def test_no_later_targets_in_earlier_fit(self):
        first = walk_forward(self.x, self.y, 258)
        self.y[275:] += 30
        second = walk_forward(self.x, self.y, 258)
        self.assertEqual(first["folds"][0], second["folds"][0])
        self.assertNotEqual(first["model_mae_pp"], second["model_mae_pp"])

    def test_reject_degenerate_model(self):
        self.x[:, 2] = self.x[:, 1]
        with self.assertRaises(ValueError):
            walk_forward(self.x, self.y, 258)
