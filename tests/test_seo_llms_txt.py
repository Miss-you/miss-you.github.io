"""Verify llms.txt and en/llms.txt follow llmstxt.org and cover all major sections."""

import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest


REPO = Path(__file__).resolve().parents[1]
BASE_URL = "https://yousali.com"
ANY_LINK_RE = re.compile(r"\]\(([^)]+)\)")
CJK_RE = re.compile(r"[\u4e00-\u9fff]")
EXPECTED_SECTIONS = [
    "Knowledge Base",
    "Blog Posts",
    "Events",
    "Stories",
    "Tools",
    "Optional",
]


def parse_sections(text):
    """Return an ordered dict of {heading: [item_lines]} from an llms.txt document."""
    sections = {}
    current = None
    for line in text.splitlines():
        if line.startswith("## "):
            current = line[3:].strip()
            sections[current] = []
        elif current is not None and line.startswith("- ["):
            sections[current].append(line)
    return sections


class SeoLlmsTxtTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-llms-")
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
            check=True,
            capture_output=True,
            text=True,
        )

    def read(self, relpath):
        return (self.output / relpath).read_text(encoding="utf-8")

    def assert_all_links_exist(self, text, label):
        item_lines = [line for line in text.splitlines() if line.startswith("- [")]
        self.assertGreater(len(item_lines), 0, f"{label} should contain list items")
        missing = []
        for line in item_lines:
            match = ANY_LINK_RE.search(line)
            self.assertIsNotNone(match, f"{label} list item missing link: {line!r}")
            url = match.group(1)
            self.assertTrue(
                url.startswith(f"{BASE_URL}/"),
                f"{label} link must use canonical {BASE_URL}/ origin: {url!r}",
            )
            target = url.removeprefix(f"{BASE_URL}/")
            out = (target + "index.html") if (not target or target.endswith("/")) else target
            if not (self.output / out).is_file():
                missing.append(target)
        self.assertEqual(missing, [], f"{label} has broken links: {missing}")

    def assert_valid_llms_structure(self, text, label):
        lines = text.splitlines()
        h1_lines = [line for line in lines if line.startswith("# ")]
        self.assertEqual(len(h1_lines), 1, f"{label} must contain exactly one H1 heading")
        self.assertTrue(lines[0].startswith("# "), f"{label} must start with H1 title")
        summary_lines = [line for line in lines if line.startswith("> ")]
        self.assertEqual(len(summary_lines), 1, f"{label} should have one blockquote summary")
        self.assertGreaterEqual(len(lines), 3, f"{label} is too short")
        self.assertTrue(
            lines[2].startswith("> "),
            f"{label} summary blockquote must appear right after H1 title",
        )
        self.assertNotIn("\n\n\n", text, f"{label} should not contain consecutive blank lines")
        self.assertNotIn("&#39;", text, f"{label} must not leak HTML-escaped apostrophes")
        self.assertNotIn("&quot;", text, f"{label} must not leak HTML-escaped quotes")
        self.assertTrue(
            text.endswith("\n") and not text.endswith("\n\n"),
            f"{label} should end with a single newline",
        )
        for idx, line in enumerate(lines, start=1):
            if not line:
                continue
            self.assertTrue(
                line.startswith(("# ", "> ", "## ", "- [")),
                f"{label} line {idx} has unexpected format: {line!r}",
            )
            self.assertFalse(
                line.endswith(": ") or line.endswith(":"),
                f"{label} line {idx} has dangling description separator: {line!r}",
            )
        sections = parse_sections(text)
        for heading, items in sections.items():
            self.assertGreater(
                len(items),
                0,
                f"{label} section '## {heading}' must not be empty",
            )
        return summary_lines[0], sections

    def test_zh_llms_txt_covers_all_major_sections_with_valid_links(self):
        text = self.read("llms.txt")
        summary, sections = self.assert_valid_llms_structure(text, "llms.txt")
        self.assertIn(
            "明确自己要什么，通过行动认识自己的优势，在真实需求中积累能力，再借助合适的杠杆放大成果，同时维持能够长期投入的生活。",
            summary,
        )
        self.assertNotIn("。。", summary)
        self.assertIn("Yousa Li", summary)
        self.assert_all_links_exist(text, "llms.txt")
        self.assertEqual(list(sections.keys()), EXPECTED_SECTIONS)

        kb_text = "\n".join(sections["Knowledge Base"])
        self.assertIn(f"]({BASE_URL}/kb/)", kb_text)
        self.assertIn(f"]({BASE_URL}/kb/index.xml)", kb_text)
        self.assertIn(f"]({BASE_URL}/kb/claude-mihomo-routing/index.md)", kb_text)
        self.assertIn(f"]({BASE_URL}/kb/mihomo-block-single-domain/)", kb_text)
        self.assertGreaterEqual(len(sections["Knowledge Base"]), 15)

        posts_text = "\n".join(sections["Blog Posts"])
        self.assertGreaterEqual(len(sections["Blog Posts"]), 10)
        newer_post = f"]({BASE_URL}/posts/20261207-minimax-m4-first-week-review/)"
        older_post = f"]({BASE_URL}/posts/20261102-ai-slop-attention/)"
        self.assertIn(newer_post, posts_text)
        self.assertIn(older_post, posts_text)
        self.assertLess(
            posts_text.index(newer_post),
            posts_text.index(older_post),
            "Blog Posts should be ordered by date descending",
        )

        events_text = "\n".join(sections["Events"])
        self.assertIn(f"]({BASE_URL}/events/)", events_text)
        self.assertIn(f"]({BASE_URL}/events/aie-shanghai-2026/)", events_text)
        self.assertIn(
            f"- [S01 · Building Agents: Yesterday, Today, Tomorrow]({BASE_URL}/events/aie-shanghai-2026/s01-langfuse-building-agents/)",
            events_text,
        )
        self.assertGreaterEqual(len(sections["Events"]), 50)

        stories_text = "\n".join(sections["Stories"])
        self.assertIn(f"]({BASE_URL}/stories/)", stories_text)
        self.assertIn(f"]({BASE_URL}/stories/aviation-crm-speak-up/)", stories_text)
        self.assertGreaterEqual(len(sections["Stories"]), 60)

        tools_text = "\n".join(sections["Tools"])
        self.assertIn(f"]({BASE_URL}/tools/)", tools_text)
        self.assertIn(f"]({BASE_URL}/tools/text-diff/)", tools_text)
        self.assertIn(f"]({BASE_URL}/tools/workstyle-quiz/)", tools_text)

        optional_text = "\n".join(sections["Optional"])
        self.assertIn(f"]({BASE_URL}/en/llms.txt)", optional_text)
        self.assertIn(f"]({BASE_URL}/index.xml)", optional_text)
        self.assertIn(f"]({BASE_URL}/tags/)", optional_text)
        self.assertIn(f"]({BASE_URL}/archives/)", optional_text)

    def test_en_llms_txt_uses_english_summary_and_valid_links(self):
        text = self.read("en/llms.txt")
        summary, sections = self.assert_valid_llms_structure(text, "en/llms.txt")
        self.assertIsNone(
            CJK_RE.search(summary),
            f"en/llms.txt summary must not contain Chinese text: {summary!r}",
        )
        self.assertIn("Author: Yousa Li.", summary)
        self.assert_all_links_exist(text, "en/llms.txt")
        self.assertEqual(list(sections.keys()), EXPECTED_SECTIONS)

        kb_text = "\n".join(sections["Knowledge Base"])
        self.assertIn(f"]({BASE_URL}/en/kb/)", kb_text)
        self.assertIn(f"]({BASE_URL}/en/kb/index.xml)", kb_text)
        self.assertIn(f"]({BASE_URL}/en/kb/writing-notes/)", kb_text)

        posts_text = "\n".join(sections["Blog Posts"])
        newer_en = f"]({BASE_URL}/posts/20261102-ai-slop-attention-en/)"
        older_en = f"]({BASE_URL}/posts/20261026-2027-ai-compute-gw/)"
        self.assertIn(newer_en, posts_text)
        self.assertIn(older_en, posts_text)
        self.assertLess(
            posts_text.index(newer_en),
            posts_text.index(older_en),
            "English Blog Posts should be ordered by date descending",
        )

        tools_text = "\n".join(sections["Tools"])
        self.assertIn(f"]({BASE_URL}/en/tools/)", tools_text)
        self.assertIn(f"]({BASE_URL}/en/tools/text-diff/)", tools_text)

        self.assertIn(f"]({BASE_URL}/en/events/)", "\n".join(sections["Events"]))
        self.assertIn(f"]({BASE_URL}/en/stories/)", "\n".join(sections["Stories"]))

        optional_text = "\n".join(sections["Optional"])
        self.assertIn(f"]({BASE_URL}/llms.txt)", optional_text)
        self.assertIn(f"]({BASE_URL}/en/index.xml)", optional_text)
        self.assertIn(f"]({BASE_URL}/en/tags/)", optional_text)
        self.assertIn(f"]({BASE_URL}/archives/)", optional_text)


if __name__ == "__main__":
    unittest.main()
