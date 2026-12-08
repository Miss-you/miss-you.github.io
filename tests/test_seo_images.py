"""Verify image render hook attributes, WebP compression, dimensions, and alt text."""

from html.parser import HTMLParser
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from urllib.parse import unquote, urlparse


REPO = Path(__file__).resolve().parents[1]
MAX_RENDERED_LOCAL_IMAGE_BYTES = 500 * 1024
MAX_RENDERED_WIDTH = 1600


class ImgAuditParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.all_imgs = []
        self.post_content_imgs = []
        self._post_content_div_depth = 0
        self._in_picture = False
        self._current_webp_src = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        tag_lower = tag.lower()
        mapping = {k.lower(): v for k, v in attrs}
        if tag_lower == "div":
            if self._post_content_div_depth > 0:
                self._post_content_div_depth += 1
            else:
                classes = (mapping.get("class") or "").split()
                if "post-content" in classes:
                    self._post_content_div_depth = 1

        if tag_lower == "picture":
            self._in_picture = True
            self._current_webp_src = None
        elif tag_lower == "source" and self._in_picture:
            if (mapping.get("type") or "").lower() == "image/webp":
                self._current_webp_src = mapping.get("srcset")
        elif tag_lower == "img":
            if self._in_picture:
                mapping["_in_picture"] = True
                if self._current_webp_src:
                    mapping["_webp_source"] = self._current_webp_src
            self.all_imgs.append(mapping)
            if self._post_content_div_depth > 0:
                self.post_content_imgs.append(mapping)

    def handle_endtag(self, tag):
        tag_lower = tag.lower()
        if tag_lower == "picture":
            self._in_picture = False
            self._current_webp_src = None
        elif tag_lower == "div" and self._post_content_div_depth > 0:
            self._post_content_div_depth -= 1


class SeoImagesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-images-")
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

    def _resolve_local_src(self, html_file, src):
        parsed = urlparse(src)
        if parsed.scheme not in ("", "http", "https"):
            return None
        if parsed.scheme in ("http", "https"):
            if parsed.netloc == "yousali.com":
                return self.output / unquote(parsed.path).lstrip("/")
            return None
        if not parsed.path:
            return None
        if parsed.path.startswith("/"):
            return self.output / unquote(parsed.path).lstrip("/")
        return (html_file.parent / unquote(parsed.path)).resolve()

    def test_markdown_images_have_dimensions_lazy_async_and_webp(self):
        local_checked = 0
        external_checked = 0
        for section in ("posts", "kb", "stories"):
            section_dir = self.output / section
            self.assertTrue(section_dir.is_dir(), f"Missing built section {section}")
            for html_file in sorted(section_dir.rglob("*.html")):
                rel = html_file.relative_to(self.output)
                parser = ImgAuditParser(html_file.read_text(encoding="utf-8"))
                for img in parser.post_content_imgs:
                    src = img.get("src") or ""
                    self.assertTrue(src, f"{rel}: empty img src")
                    self.assertEqual(img.get("loading"), "lazy", f"{rel}: missing loading=lazy on {src}")
                    self.assertEqual(img.get("decoding"), "async", f"{rel}: missing decoding=async on {src}")

                    local_path = self._resolve_local_src(html_file, src)
                    if local_path is None:
                        external_checked += 1
                        continue

                    local_checked += 1
                    self.assertTrue(local_path.is_file(), f"{rel}: referenced local image missing at {local_path}")
                    effective_src = img.get("_webp_source") or src
                    effective_path = self._resolve_local_src(html_file, effective_src)
                    self.assertIsNotNone(effective_path)
                    self.assertTrue(effective_path.is_file(), f"{rel}: effective image missing at {effective_path}")

                    if local_path.suffix.lower() != ".svg":
                        width = int(img.get("width") or 0)
                        height = int(img.get("height") or 0)
                        self.assertGreater(width, 0, f"{rel}: missing/invalid width on {src}")
                        self.assertGreater(height, 0, f"{rel}: missing/invalid height on {src}")
                        self.assertLessEqual(width, MAX_RENDERED_WIDTH, f"{rel}: width exceeds {MAX_RENDERED_WIDTH} on {src}")
                    self.assertLess(
                        effective_path.stat().st_size,
                        MAX_RENDERED_LOCAL_IMAGE_BYTES,
                        f"{rel}: rendered image exceeds 500KB ({effective_path.stat().st_size} bytes): {effective_src}",
                    )

        self.assertGreater(local_checked, 60, "Expected local Markdown images across posts/kb/stories")
        self.assertGreater(external_checked, 100, "Expected external Markdown images in posts")

    def test_zero_missing_alt_in_posts_kb_stories_and_tools(self):
        missing = []
        for section in ("posts", "kb", "stories", "tools"):
            section_dir = self.output / section
            self.assertTrue(section_dir.is_dir(), f"Missing built section {section}")
            for html_file in sorted(section_dir.rglob("*.html")):
                rel = html_file.relative_to(self.output)
                parser = ImgAuditParser(html_file.read_text(encoding="utf-8"))
                for img in parser.all_imgs:
                    alt = img.get("alt")
                    if alt is None or not alt.strip():
                        missing.append((str(rel), img.get("src") or img.get("id") or "<unknown>"))
        self.assertEqual(missing, [], f"Found images with missing or empty alt text: {missing[:10]}")

    def test_png_uses_picture_webp_and_webp_uses_direct_img(self):
        png_pages = [
            "posts/20261102-ai-slop-attention/index.html",
            "kb/codex-session-titles/index.html",
        ]
        for rel in png_pages:
            html_file = self.output / rel
            parser = ImgAuditParser(html_file.read_text(encoding="utf-8"))
            self.assertTrue(parser.post_content_imgs, f"{rel}: expected post-content images")
            for img in parser.post_content_imgs:
                self.assertTrue(img.get("_in_picture"), f"{rel}: PNG should render inside <picture>")
                webp_src = img.get("_webp_source") or ""
                self.assertTrue(webp_src.endswith(".webp"), f"{rel}: expected WebP <source>, got {webp_src}")
                webp_path = self._resolve_local_src(html_file, webp_src)
                self.assertIsNotNone(webp_path)
                self.assertTrue(webp_path.is_file(), f"{rel}: WebP file missing at {webp_path}")

        story_file = self.output / "stories/bi-sheng-movable-type/index.html"
        story_parser = ImgAuditParser(story_file.read_text(encoding="utf-8"))
        self.assertEqual(len(story_parser.post_content_imgs), 1)
        story_img = story_parser.post_content_imgs[0]
        self.assertFalse(story_img.get("_in_picture"), "WebP source should render as direct <img>")
        self.assertTrue((story_img.get("src") or "").endswith(".webp"))
        self.assertEqual(int(story_img["width"]), 1600)
        self.assertEqual(int(story_img["height"]), 900)

    def test_stylesheet_preserves_image_aspect_ratio_with_height_auto(self):
        stylesheets = list((self.output / "assets" / "css").glob("stylesheet*.css"))
        self.assertTrue(stylesheets, "Expected built PaperMod stylesheet in public/assets/css/")
        css = stylesheets[0].read_text(encoding="utf-8")
        self.assertRegex(
            css,
            re.compile(r"\.post-content\s+img\s*\{[^}]*height\s*:\s*auto"),
            "Built stylesheet must set height:auto on .post-content img to prevent distortion with width/height attributes",
        )


if __name__ == "__main__":
    unittest.main()
