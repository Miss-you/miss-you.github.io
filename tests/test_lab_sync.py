import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from lab import sync


class LabSyncTest(unittest.TestCase):
    def test_handwritten_group_skips_copy_but_not_validation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            static = root / "static" / "lab"
            groups = [
                {"id": "manual", "items": [{"slug": "quiz"}]},
                {"id": "auto", "teardown_dir": "src", "items": [{"slug": "demo"}]},
            ]
            (root / "data").mkdir()
            (root / "data/lab.json").write_text(json.dumps({"groups": groups}))
            page = static / "manual/quiz.html"
            page.parent.mkdir(parents=True)
            page.write_text("<p>original</p>")
            (root / "src").mkdir()
            (root / "src/demo.html").write_text("<p>synced</p>")
            with (
                patch.multiple(sync, ROOT=root, STATIC=static, TEARDOWN=root),
                patch.object(sync, "thumb"),
                patch("builtins.print"),
            ):
                with self.assertRaises(SystemExit) as run:
                    sync.main([])
                self.assertEqual(run.exception.code, 0)
                self.assertEqual(page.read_text(), "<p>original</p>")
                self.assertEqual((static / "auto/demo.html").read_text(), "<p>synced</p>")
                page.write_text('<script src="https://example.org/test.js"></script>')
                with self.assertRaises(SystemExit) as check:
                    sync.main(["--check"])
                self.assertEqual(check.exception.code, 1)
