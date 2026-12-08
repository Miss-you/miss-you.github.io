"""Verify English locale (/en/) metadata, sitemap hygiene, and bilingual hreflang pairs."""

from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from urllib.parse import unquote, urlparse
import xml.etree.ElementTree as ET


REPO = Path(__file__).resolve().parents[1]
CJK_RE = re.compile(r"[\u4e00-\u9fff]")
SITEMAP_NS = {
    "s": "http://www.sitemaps.org/schemas/sitemap/0.9",
    "xhtml": "http://www.w3.org/1999/xhtml",
}


class PageMetaParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.meta_by_name = {}
        self.meta_by_property = {}
        self.canonical = None
        self.refresh = None
        self.title = ""
        self.jsonld_blocks = []
        self._in_title = False
        self._in_jsonld = False
        self._buf = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        tag_l = tag.lower()
        mapping = {k.lower(): (v or "") for k, v in attrs}
        if tag_l == "meta":
            name = mapping.get("name", "").lower()
            prop = mapping.get("property", "").lower()
            http_equiv = mapping.get("http-equiv", "").lower()
            content = mapping.get("content", "")
            if name:
                self.meta_by_name[name] = content
            if prop:
                self.meta_by_property[prop] = content
            if http_equiv == "refresh":
                self.refresh = content
        elif tag_l == "link" and mapping.get("rel", "").lower() == "canonical":
            self.canonical = mapping.get("href", "")
        elif tag_l == "title":
            self._in_title = True
            self._buf = []
        elif tag_l == "script" and mapping.get("type", "").lower() == "application/ld+json":
            self._in_jsonld = True
            self._buf = []

    def handle_data(self, data):
        if self._in_title or self._in_jsonld:
            self._buf.append(data)

    def handle_endtag(self, tag):
        tag_l = tag.lower()
        if tag_l == "title" and self._in_title:
            self.title = "".join(self._buf).strip()
            self._in_title = False
            self._buf = []
        elif tag_l == "script" and self._in_jsonld:
            raw = "".join(self._buf).strip()
            if raw:
                self.jsonld_blocks.append(json.loads(raw))
            self._in_jsonld = False
            self._buf = []


class SeoEnLocaleTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-en-locale-")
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

    def parse_page(self, rel_path):
        html_path = self.output / rel_path
        self.assertTrue(html_path.exists(), f"Expected built page at {rel_path}")
        return PageMetaParser(html_path.read_text(encoding="utf-8"))

    def sitemap_urls(self, lang):
        sitemap_path = self.output / lang / "sitemap.xml"
        self.assertTrue(sitemap_path.exists(), f"Missing {lang}/sitemap.xml")
        tree = ET.parse(sitemap_path)
        result = {}
        for url_el in tree.findall("s:url", SITEMAP_NS):
            loc_el = url_el.find("s:loc", SITEMAP_NS)
            path = unquote(urlparse(loc_el.text).path)
            alts = {
                (el.attrib.get("hreflang"), unquote(urlparse(el.attrib.get("href", "")).path))
                for el in url_el.findall("xhtml:link", SITEMAP_NS)
            }
            result[path] = alts
        return result

    def test_en_home_metadata_and_jsonld_are_english(self):
        expected_en_desc = (
            "Practical engineering notes on AI-assisted programming and cloud-native infrastructure."
        )
        en_home = self.parse_page("en/index.html")
        desc = en_home.meta_by_name.get("description", "")
        og_desc = en_home.meta_by_property.get("og:description", "")
        twitter_desc = en_home.meta_by_name.get("twitter:description", "")

        for label, value in (
            ("meta description", desc),
            ("og:description", og_desc),
            ("twitter:description", twitter_desc),
        ):
            self.assertEqual(value, expected_en_desc, f"/en/ {label} should match English site description")
            self.assertIsNone(
                CJK_RE.search(value),
                f"/en/ {label} should be in English without CJK characters: {value!r}",
            )

        self.assertEqual(en_home.meta_by_property.get("og:locale"), "en-us")

        website_blocks = [b for b in en_home.jsonld_blocks if b.get("@type") == "WebSite"]
        self.assertEqual(len(website_blocks), 1, "Expected one WebSite JSON-LD block on /en/")
        self.assertEqual(website_blocks[0].get("inLanguage"), "en-US")
        website_desc = website_blocks[0].get("description", "")
        self.assertEqual(website_desc, expected_en_desc)
        self.assertIsNone(
            CJK_RE.search(website_desc),
            f"/en/ WebSite JSON-LD description should not contain CJK: {website_desc!r}",
        )

    def test_zh_home_metadata_remains_chinese(self):
        expected_zh_desc = (
            "明确自己要什么，通过行动认识自己的优势，在真实需求中积累能力，再借助合适的杠杆放大成果，同时维持能够长期投入的生活。"
        )
        zh_home = self.parse_page("index.html")
        self.assertEqual(zh_home.meta_by_name.get("description"), expected_zh_desc)
        self.assertEqual(
            zh_home.meta_by_property.get("og:description"),
            expected_zh_desc,
        )
        self.assertEqual(
            zh_home.meta_by_name.get("twitter:description"),
            expected_zh_desc,
        )
        self.assertEqual(zh_home.meta_by_property.get("og:locale"), "zh")
        website_blocks = [b for b in zh_home.jsonld_blocks if b.get("@type") == "WebSite"]
        self.assertEqual(len(website_blocks), 1)
        self.assertEqual(website_blocks[0].get("description"), expected_zh_desc)

    def test_en_sitemap_and_categories_have_no_chinese_posts_or_terms(self):
        en_urls = self.sitemap_urls("en")
        self.assertNotIn("/en/posts/20250715-hugo-tutorial/", en_urls)

        for path in en_urls:
            self.assertIsNone(
                CJK_RE.search(path),
                f"en/sitemap.xml should not contain CJK URL path: {path}",
            )
            trimmed = path.lstrip("/")
            if not trimmed or trimmed.endswith("/"):
                rel_html = f"{trimmed}index.html"
            elif trimmed.endswith(".html"):
                rel_html = trimmed
            else:
                rel_html = f"{trimmed}/index.html"
            parsed = self.parse_page(rel_html)
            self.assertIsNone(
                CJK_RE.search(parsed.title),
                f"en/sitemap.xml page {path} should not have a Chinese title: {parsed.title!r}",
            )
            page_desc = parsed.meta_by_name.get("description", "")
            self.assertIsNone(
                CJK_RE.search(page_desc),
                f"en/sitemap.xml page {path} should not have a Chinese description: {page_desc!r}",
            )

        for taxonomy in ("categories", "tags"):
            tax_dir = self.output / "en" / taxonomy
            self.assertTrue(tax_dir.exists(), f"Expected en/{taxonomy} directory")
            for entry in tax_dir.iterdir():
                self.assertIsNone(
                    CJK_RE.search(entry.name),
                    f"English {taxonomy} directory should not contain CJK term: {entry.name}",
                )

    def test_hugo_tutorial_lives_under_zh_with_en_redirect_alias(self):
        zh_tutorial = self.parse_page("posts/20250715-hugo-tutorial/index.html")
        self.assertIn("Hugo 文章目录管理教程", zh_tutorial.title)

        zh_urls = self.sitemap_urls("zh")
        self.assertIn("/posts/20250715-hugo-tutorial/", zh_urls)

        en_alias = self.parse_page("en/posts/20250715-hugo-tutorial/index.html")
        self.assertEqual(
            en_alias.canonical,
            "https://yousali.com/posts/20250715-hugo-tutorial/",
        )
        self.assertIn(
            "https://yousali.com/posts/20250715-hugo-tutorial/",
            en_alias.refresh or "",
        )

    def test_bilingual_post_hreflang_pairs_remain_intact(self):
        zh_urls = self.sitemap_urls("zh")
        en_urls = self.sitemap_urls("en")

        expected_pairs = [
            (
                "/posts/20261102-ai-slop-attention/",
                "/posts/20261102-ai-slop-attention-en/",
            ),
            (
                "/posts/20261026-2027-ai-compute-gw-zh/",
                "/posts/20261026-2027-ai-compute-gw/",
            ),
        ]
        for zh_path, en_path in expected_pairs:
            expected_alts = {("zh", zh_path), ("en", en_path)}
            with self.subTest(zh_path=zh_path, en_path=en_path):
                self.assertIn(zh_path, zh_urls)
                self.assertIn(en_path, en_urls)
                self.assertEqual(zh_urls[zh_path], expected_alts)
                self.assertEqual(en_urls[en_path], expected_alts)


if __name__ == "__main__":
    unittest.main()
