"""Verify non-blocking Google Fonts loading, trimmed font families/weights, and CSS system fallbacks."""

from html.parser import HTMLParser
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from urllib.parse import parse_qs, urlparse


REPO = Path(__file__).resolve().parents[1]
GOOGLE_FONTS_HOST = "fonts.googleapis.com"


class FontLinkParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.in_noscript = 0
        self.google_font_links = []
        self.noscript_google_font_links = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        tag_lower = tag.lower()
        if tag_lower == "noscript":
            self.in_noscript += 1
            return
        if tag_lower != "link":
            return
        mapping = {k.lower(): (v or "") for k, v in attrs}
        href = mapping.get("href", "")
        parsed = urlparse(href)
        if parsed.netloc != GOOGLE_FONTS_HOST or not parsed.path.startswith("/css"):
            return
        if self.in_noscript > 0:
            self.noscript_google_font_links.append(mapping)
        else:
            self.google_font_links.append(mapping)

    def handle_endtag(self, tag):
        if tag.lower() == "noscript" and self.in_noscript > 0:
            self.in_noscript -= 1


def rel_tokens(attrs):
    return set(attrs.get("rel", "").lower().split())


class SeoFontsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-fonts-")
        cls.addClassCleanup(cls.temp.cleanup)
        cls.root = Path(cls.temp.name)
        cls.output = cls.root / "public"
        result = subprocess.run(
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
        )
        if result.returncode != 0:
            raise AssertionError(f"hugo build failed:\n{result.stdout}\n{result.stderr}")

    def test_no_render_blocking_google_fonts_across_built_site(self):
        html_files = sorted(self.output.rglob("*.html"))
        self.assertGreater(len(html_files), 10, "expected built HTML pages")

        blocking = []
        pages_with_async_fonts = 0

        for path in html_files:
            rel_path = path.relative_to(self.output)
            parser = FontLinkParser(path.read_text(encoding="utf-8"))
            if not parser.google_font_links and not parser.noscript_google_font_links:
                continue

            preload_hrefs = set()
            async_hrefs = set()
            for attrs in parser.google_font_links:
                rels = rel_tokens(attrs)
                href = attrs.get("href", "")
                if "stylesheet" in rels:
                    media = attrs.get("media", "").strip().lower()
                    onload = attrs.get("onload", "")
                    if media != "print" or "this.media" not in onload:
                        blocking.append((str(rel_path), attrs))
                    else:
                        async_hrefs.add(href)
                elif "preload" in rels and attrs.get("as", "").lower() == "style":
                    preload_hrefs.add(href)

            noscript_hrefs = {
                attrs.get("href", "")
                for attrs in parser.noscript_google_font_links
                if "stylesheet" in rel_tokens(attrs)
            }
            if async_hrefs or noscript_hrefs:
                self.assertEqual(
                    async_hrefs,
                    noscript_hrefs,
                    f"{rel_path}: async Google Fonts <link> must match <noscript> fallback",
                )
            if async_hrefs:
                pages_with_async_fonts += 1
                self.assertTrue(
                    async_hrefs.issubset(preload_hrefs),
                    f"{rel_path}: async Google Fonts <link> should have matching preload as=style",
                )

        self.assertEqual(
            blocking,
            [],
            f"Found render-blocking Google Fonts stylesheets: {blocking[:5]}",
        )
        self.assertGreater(
            pages_with_async_fonts,
            0,
            "expected main site pages to include non-blocking Google Fonts",
        )

    def test_google_fonts_query_is_trimmed_and_uses_display_swap(self):
        sample_pages = [
            self.output / "index.html",
            self.output / "en" / "index.html",
            self.output / "kb" / "index.html",
            self.output / "stories" / "index.html",
        ]
        for page in sample_pages:
            self.assertTrue(page.exists(), f"missing built page: {page}")
            parser = FontLinkParser(page.read_text(encoding="utf-8"))
            async_links = [
                attrs
                for attrs in parser.google_font_links
                if "stylesheet" in rel_tokens(attrs)
            ]
            self.assertEqual(
                len(async_links),
                1,
                f"{page.relative_to(self.output)}: expected exactly 1 Google Fonts stylesheet link",
            )
            href = async_links[0]["href"]
            qs = parse_qs(urlparse(href).query)
            self.assertEqual(qs.get("display"), ["swap"], f"display=swap missing in {href}")
            families = qs.get("family", [])
            self.assertTrue(
                all("Noto Sans SC" not in fam for fam in families),
                f"Noto Sans SC should use system CJK sans stack, not Google Fonts: {href}",
            )
            self.assertEqual(
                families,
                ["JetBrains Mono:wght@400;500;600", "Noto Serif SC:wght@700;900"],
                f"unexpected Google Fonts family/weight list: {href}",
            )

    def test_isolated_csp_tool_pages_do_not_load_google_fonts(self):
        for rel_path in [
            "tools/text-diff/index.html",
            "en/tools/text-diff/index.html",
            "tools/workstyle-quiz/index.html",
        ]:
            page = self.output / rel_path
            self.assertTrue(page.exists(), f"missing isolated CSP page: {rel_path}")
            html = page.read_text(encoding="utf-8")
            self.assertNotIn(
                GOOGLE_FONTS_HOST,
                html,
                f"isolated CSP page {rel_path} must not reference {GOOGLE_FONTS_HOST}",
            )
            self.assertNotIn(
                "fonts.gstatic.com",
                html,
                f"isolated CSP page {rel_path} must not reference fonts.gstatic.com",
            )

    def test_css_font_stacks_have_system_cjk_and_mono_fallbacks(self):
        css = (REPO / "assets/css/extended/cursor.css").read_text(encoding="utf-8")

        def extract_var(name):
            match = re.search(rf"{re.escape(name)}\s*:\s*([^;]+);", css)
            self.assertIsNotNone(match, f"missing CSS custom property {name}")
            return match.group(1)

        font_sans = extract_var("--font-sans")
        self.assertNotIn("Noto Sans SC", font_sans)
        for fallback in ("PingFang SC", "Microsoft YaHei", "system-ui", "sans-serif"):
            self.assertIn(fallback, font_sans, f"--font-sans missing fallback {fallback}")

        font_serif = extract_var("--font-serif")
        for fallback in ("Songti SC", "Georgia", "serif"):
            self.assertIn(fallback, font_serif, f"--font-serif missing fallback {fallback}")

        font_mono = extract_var("--font-mono")
        for fallback in ("ui-monospace", "SFMono-Regular", "Consolas", "monospace"):
            self.assertIn(fallback, font_mono, f"--font-mono missing fallback {fallback}")


if __name__ == "__main__":
    unittest.main()
