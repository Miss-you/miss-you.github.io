"""Verify every regular content page renders exactly one <h1> heading."""

from html.parser import HTMLParser
import os
from pathlib import Path
import subprocess
import tempfile
import unittest


REPO = Path(__file__).resolve().parents[1]
CONTENT_SECTIONS = (
    "posts",
    "kb",
    "stories",
    "events",
    "en/posts",
    "en/kb",
    "en/stories",
    "en/events",
)
SKIP_CONTENT_TAGS = frozenset({"script", "style", "template", "svg"})


class HeadingParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.headings = []
        self.is_redirect = False
        self._skip_depth = 0
        self._current_level = None
        self._buf = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t == "meta":
            mapping = {k.lower(): (v or "") for k, v in attrs}
            if mapping.get("http-equiv", "").lower() == "refresh":
                self.is_redirect = True
            return
        if t in SKIP_CONTENT_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth == 0 and len(t) == 2 and t[0] == "h" and t[1] in "123456":
            self._current_level = int(t[1])
            self._buf = []

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in SKIP_CONTENT_TAGS and self._skip_depth > 0:
            self._skip_depth -= 1
            return
        if (
            self._skip_depth == 0
            and self._current_level is not None
            and t == f"h{self._current_level}"
        ):
            self.headings.append((self._current_level, "".join(self._buf).strip()))
            self._current_level = None
            self._buf = []

    def handle_data(self, data):
        if self._skip_depth == 0 and self._current_level is not None:
            self._buf.append(data)


class SeoHeadingsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-headings-")
        cls.addClassCleanup(cls.temp.cleanup)
        cls.root = Path(cls.temp.name)
        cls.output = cls.root / "public"
        subprocess.run(
            [
                os.environ.get("HUGO_BIN", "hugo"),
                "--minify",
                "--buildFuture",
                "--cacheDir",
                str(cls.root / "cache"),
                "--destination",
                str(cls.output),
            ],
            cwd=REPO,
            capture_output=True,
            text=True,
            check=True,
        )

    def _iter_section_pages(self, section):
        sec_dir = self.output / section
        if not sec_dir.exists():
            return
        for html_file in sorted(sec_dir.rglob("index.html")):
            rel = html_file.relative_to(self.output).as_posix()
            if "/page/" in f"/{rel}":
                continue
            parsed = HeadingParser(html_file.read_text(encoding="utf-8"))
            if parsed.is_redirect:
                continue
            yield rel, parsed

    def test_every_content_page_has_single_h1(self):
        violations = []
        section_counts = {}
        for section in CONTENT_SECTIONS:
            count = 0
            for rel, parsed in self._iter_section_pages(section):
                count += 1
                h1s = [text for level, text in parsed.headings if level == 1]
                if len(h1s) != 1 or not h1s[0]:
                    violations.append(f"{rel}: found {len(h1s)} <h1> tags ({h1s!r})")
            section_counts[section] = count

        for core_section in ("posts", "kb", "stories", "events"):
            self.assertGreater(
                section_counts.get(core_section, 0),
                0,
                f"Expected built pages under {core_section}/",
            )
        self.assertEqual(
            violations,
            [],
            "Content pages must have exactly one non-empty <h1>:\n"
            + "\n".join(violations),
        )

    def test_shifted_hierarchy_posts_preserve_outline(self):
        expected_h2s = {
            "posts/20230703-startup-playbook/index.html": 5,
            "posts/20251016-claudecode-vs-codex/index.html": 9,
        }
        for rel, min_h2 in expected_h2s.items():
            html_path = self.output / rel
            self.assertTrue(html_path.exists(), f"Missing built page {rel}")
            parsed = HeadingParser(html_path.read_text(encoding="utf-8"))
            levels = [level for level, _ in parsed.headings]
            self.assertEqual(levels.count(1), 1, f"{rel}: expected single <h1>")
            self.assertGreaterEqual(levels.count(2), min_h2, f"{rel}: expected demoted <h2> sections")
            self.assertGreaterEqual(levels.count(3), 1, f"{rel}: expected shifted <h3> subsections")


if __name__ == "__main__":
    unittest.main()
