import json
import sys
import tempfile
import unittest
from pathlib import Path
from html.parser import HTMLParser

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from build_public import build, ASSETS, EXPECTED, ROOT


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "script" and "src" in fields:
            self.links.append(fields["src"])
        if tag == "link" and fields.get("rel") == "stylesheet":
            self.links.append(fields["href"])


class PublicBuildTests(unittest.TestCase):
    def test_only_approved_files_are_published(self):
        import shutil
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for filename in ASSETS:
                shutil.copyfile(ROOT / filename, root / filename)
            (root / "data").mkdir()
            (root / "data/sensitivities.json").write_text("PRIVATE")
            (root / "data/company-database.json").write_text("PRIVATE")
            (root / ".env").write_text("PRIVATE")
            (root / "data/public-energy.json").write_text(json.dumps({
                "updated_at": "2026-12-20T10:00:00Z",
                "private": "PRIVATE",
                "indicators": {key: {"name": key, "source_url": "https://example.com",
                                     "status": "unavailable", "value": None, "private": "PRIVATE"}
                               for key in EXPECTED},
            }))
            site = build(root)
            self.assertEqual({p.name for p in (site / "data").iterdir()}, {"public-energy.json"})
            self.assertNotIn("PRIVATE", (site / "data/public-energy.json").read_text())
            self.assertIn("MarketPulsePublic = true", (site / "public-mode.js").read_text())
            parser = Links()
            parser.feed((site / "index.html").read_text())
            for link in parser.links:
                self.assertTrue((site / link.split("?")[0]).is_file(), link)
            self.assertFalse((site / ".env").exists())
            with self.assertRaises(ValueError):
                build(root)

if __name__ == "__main__":
    unittest.main()
