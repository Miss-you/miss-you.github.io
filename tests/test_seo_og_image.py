"""Verify default brand OG image, story illustrations, and Twitter card meta tags."""

from html.parser import HTMLParser
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest
from urllib.parse import unquote, urlparse


REPO = Path(__file__).resolve().parents[1]
DEFAULT_OG_IMAGE = "https://yousali.com/images/og-default.png"


class SocialMetaParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.og_images = []
        self.twitter_images = []
        self.twitter_cards = []
        self.is_redirect = False
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "meta":
            return
        mapping = {k.lower(): (v or "") for k, v in attrs}
        if mapping.get("http-equiv", "").lower() == "refresh":
            self.is_redirect = True
        prop = mapping.get("property", "").lower()
        name = mapping.get("name", "").lower()
        content = mapping.get("content", "")
        if prop == "og:image":
            self.og_images.append(content)
        elif name == "twitter:image":
            self.twitter_images.append(content)
        elif name == "twitter:card":
            self.twitter_cards.append(content)


def read_png_dimensions(path):
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise AssertionError(f"{path} is not a valid PNG file")
    width, height = struct.unpack(">II", data[16:24])
    return width, height


class SeoOgImageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-og-image-")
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

    def parse_meta(self, rel_path):
        html_path = self.output / rel_path
        self.assertTrue(html_path.exists(), f"Expected built page at {rel_path}")
        return SocialMetaParser(html_path.read_text(encoding="utf-8"))

    def assert_valid_image_url(self, rel_path, url):
        parsed = urlparse(url)
        self.assertIn(parsed.scheme, ("http", "https"), f"{rel_path}: non-absolute URL {url!r}")
        self.assertTrue(parsed.netloc, f"{rel_path}: missing host in {url!r}")
        self.assertNotIn("//", parsed.path, f"{rel_path}: double slash in {url!r}")
        if parsed.netloc == "yousali.com":
            asset = self.output / unquote(parsed.path).lstrip("/")
            self.assertTrue(asset.is_file(), f"{rel_path}: local OG/Twitter image missing at {asset}")

    def test_default_og_image_asset_dimensions_and_size(self):
        asset = REPO / "static" / "images" / "og-default.png"
        self.assertTrue(asset.is_file(), "static/images/og-default.png must exist")
        width, height = read_png_dimensions(asset)
        self.assertEqual((width, height), (1200, 630))
        self.assertLess(asset.stat().st_size, 100 * 1024, "Default OG image should be under 100KB")

    def test_fallback_pages_use_default_og_image_and_large_card(self):
        fallback_pages = [
            "index.html",
            "en/index.html",
            "kb/index.html",
            "kb/ai-decision-critique/index.html",
            "stories/index.html",
            "events/index.html",
            "events/aie-shanghai-2026/m01-swyx-opening/index.html",
            "tools/index.html",
            "tools/text-diff/index.html",
            "en/tools/text-diff/index.html",
            "tools/workstyle-quiz/index.html",
            "posts/20261207-minimax-m4-first-week-review/index.html",
        ]
        for rel_path in fallback_pages:
            meta = self.parse_meta(rel_path)
            self.assertEqual(meta.og_images, [DEFAULT_OG_IMAGE], f"{rel_path}: unexpected og:image")
            self.assertEqual(meta.twitter_images, [DEFAULT_OG_IMAGE], f"{rel_path}: unexpected twitter:image")
            self.assertEqual(meta.twitter_cards, ["summary_large_image"], f"{rel_path}: unexpected twitter:card")
            self.assert_valid_image_url(rel_path, meta.og_images[0])

    def test_posts_with_cover_prefer_their_own_image(self):
        cases = [
            (
                "posts/20261102-ai-slop-attention/index.html",
                "https://yousali.com/posts/20261102-ai-slop-attention/images/cover.png",
            ),
            (
                "posts/20261102-ai-slop-attention-en/index.html",
                "https://yousali.com/posts/20261102-ai-slop-attention-en/images/cover.en.png",
            ),
            (
                "posts/20260405-harness-engineering-guide/index.html",
                "https://raw.githubusercontent.com/Miss-you/img/master/blog/harness-engineering-guide/01-goldfish-cognitive-overload.jpg",
            ),
        ]
        for rel_path, expected in cases:
            meta = self.parse_meta(rel_path)
            self.assertEqual(meta.og_images, [expected], f"{rel_path}: og:image mismatch")
            self.assertEqual(meta.twitter_images, [expected], f"{rel_path}: twitter:image mismatch")
            self.assertEqual(meta.twitter_cards, ["summary_large_image"], f"{rel_path}: twitter:card mismatch")
            self.assert_valid_image_url(rel_path, expected)

    def test_stories_prefer_illustration_over_default_fallback(self):
        story_pages = sorted(
            p.relative_to(self.output).as_posix()
            for p in (self.output / "stories").rglob("index.html")
            if p.parent.parent == self.output / "stories"
        )
        self.assertGreater(len(story_pages), 0, "Expected built story pages")
        for rel_path in story_pages:
            meta = self.parse_meta(rel_path)
            self.assertEqual(len(meta.og_images), 1, f"{rel_path}: expected 1 og:image")
            self.assertEqual(meta.og_images, meta.twitter_images, f"{rel_path}: og/twitter image mismatch")
            self.assertEqual(meta.twitter_cards, ["summary_large_image"], f"{rel_path}: twitter:card mismatch")
            self.assertIn("/images/illustration.", meta.og_images[0], f"{rel_path}: expected story illustration")
            self.assertNotEqual(meta.og_images[0], DEFAULT_OG_IMAGE)
            self.assert_valid_image_url(rel_path, meta.og_images[0])

    def test_all_hugo_pages_have_valid_og_and_twitter_images(self):
        checked = 0
        for html_file in sorted(self.output.rglob("*.html")):
            rel = html_file.relative_to(self.output).as_posix()
            if (rel.startswith("lab/") and rel != "lab/index.html") or rel.startswith("talks/") or rel == "404.html":
                continue
            meta = SocialMetaParser(html_file.read_text(encoding="utf-8", errors="ignore"))
            if meta.is_redirect:
                continue
            checked += 1
            self.assertTrue(meta.og_images, f"{rel}: missing og:image")
            self.assertTrue(meta.twitter_images, f"{rel}: missing twitter:image")
            self.assertEqual(meta.twitter_cards, ["summary_large_image"], f"{rel}: expected summary_large_image")
            for url in meta.og_images + meta.twitter_images:
                self.assert_valid_image_url(rel, url)
        self.assertGreater(checked, 100, "Expected to verify full rendered site")


if __name__ == "__main__":
    unittest.main()
