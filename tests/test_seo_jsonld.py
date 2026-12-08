"""Verify unified JSON-LD structured data across home, content, and section pages."""

from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest


REPO = Path(__file__).resolve().parents[1]


class JsonLdParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self._in_jsonld = False
        self._buf = []
        self.raw_blocks = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "script":
            mapping = {k.lower(): (v or "") for k, v in attrs}
            if mapping.get("type", "").lower() == "application/ld+json":
                self._in_jsonld = True
                self._buf = []

    def handle_data(self, data):
        if self._in_jsonld:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "script" and self._in_jsonld:
            self.raw_blocks.append("".join(self._buf).strip())
            self._in_jsonld = False
            self._buf = []


class PostMetaParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self._depth = 0
        self._buf = []
        self.meta_texts = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if self._depth > 0:
            self._depth += 1
            return
        mapping = {k.lower(): (v or "") for k, v in attrs}
        classes = mapping.get("class", "").split()
        if "post-meta" in classes:
            self._depth = 1
            self._buf = []

    def handle_data(self, data):
        if self._depth > 0:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if self._depth > 0:
            self._depth -= 1
            if self._depth == 0:
                self.meta_texts.append("".join(self._buf).strip())
                self._buf = []


class SeoJsonLdTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-jsonld-")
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

    def parse_jsonld(self, rel_path):
        html_path = self.output / rel_path
        self.assertTrue(html_path.exists(), f"Expected built page at {rel_path}")
        html = html_path.read_text(encoding="utf-8")
        parser = JsonLdParser(html)
        blocks = [json.loads(raw) for raw in parser.raw_blocks]
        return html, blocks

    def assert_unified_person(self, person, context):
        self.assertEqual(person.get("@type"), "Person", context)
        self.assertEqual(person.get("name"), "Yousa Li", context)
        self.assertEqual(person.get("url"), "https://yousali.com/", context)
        same_as = person.get("sameAs", [])
        self.assertIn("https://github.com/Miss-you", same_as, context)
        for link in same_as:
            self.assertFalse(
                link.lower().startswith("mailto:"),
                f"{context}: sameAs must exclude mailto links, got {same_as}",
            )

    def test_all_built_pages_have_valid_non_conflicting_jsonld(self):
        html_files = sorted(self.output.rglob("*.html"))
        self.assertTrue(html_files, "Expected built HTML files")
        for html_path in html_files:
            rel = html_path.relative_to(self.output).as_posix()
            html = html_path.read_text(encoding="utf-8", errors="replace")
            parser = JsonLdParser(html)
            types = []
            for raw in parser.raw_blocks:
                try:
                    data = json.loads(raw)
                except json.JSONDecodeError as exc:
                    self.fail(f"Invalid JSON-LD in {rel}: {exc}")
                self.assertEqual(data.get("@context"), "https://schema.org", rel)
                types.append(data.get("@type"))

            self.assertNotIn("Article", types, f"Legacy Article schema left in {rel}: {types}")
            self.assertNotIn(
                "Organization",
                types,
                f"Conflicting Organization schema left in {rel}: {types}",
            )
            self.assertLessEqual(
                types.count("BlogPosting"),
                1,
                f"Duplicate BlogPosting in {rel}: {types}",
            )
            self.assertLessEqual(
                types.count("WebSite"),
                1,
                f"Duplicate WebSite in {rel}: {types}",
            )
            self.assertLessEqual(
                types.count("BreadcrumbList"),
                1,
                f"Duplicate BreadcrumbList in {rel}: {types}",
            )

    def test_home_pages_emit_single_website_schema(self):
        cases = [
            ("index.html", "https://yousali.com/", "zh-CN"),
            ("en/index.html", "https://yousali.com/en/", "en-US"),
        ]
        for rel, expected_url, expected_lang in cases:
            with self.subTest(page=rel):
                _, blocks = self.parse_jsonld(rel)
                self.assertEqual([b.get("@type") for b in blocks], ["WebSite"])
                site = blocks[0]
                self.assertEqual(site.get("name"), "Yousa Driven Development | YDD")
                self.assertEqual(site.get("url"), expected_url)
                self.assertEqual(site.get("inLanguage"), expected_lang)
                self.assertTrue(site.get("description"))
                self.assert_unified_person(site.get("author", {}), rel)

    def test_content_pages_emit_breadcrumb_and_single_blogposting(self):
        pages = [
            "posts/20261102-ai-slop-attention/index.html",
            "kb/writing-notes/index.html",
            "en/kb/writing-notes/index.html",
            "stories/aviation-crm-speak-up/index.html",
            "events/aie-shanghai-2026/m01-swyx-opening/index.html",
        ]
        for rel in pages:
            with self.subTest(page=rel):
                _, blocks = self.parse_jsonld(rel)
                self.assertEqual(
                    [b.get("@type") for b in blocks],
                    ["BreadcrumbList", "BlogPosting"],
                    f"Unexpected JSON-LD types on {rel}",
                )
                bc, post = blocks

                items = bc.get("itemListElement", [])
                self.assertGreaterEqual(len(items), 3, f"Too few breadcrumbs on {rel}")
                self.assertEqual(
                    [item.get("position") for item in items],
                    list(range(1, len(items) + 1)),
                )
                for item in items:
                    self.assertTrue(item.get("name"), f"Empty breadcrumb name on {rel}")
                    self.assertTrue(
                        item.get("item", "").startswith("https://yousali.com/"),
                        f"Invalid breadcrumb item URL on {rel}: {item}",
                    )

                self.assertTrue(post.get("headline"))
                self.assertTrue(post.get("description"))
                self.assertTrue(post.get("datePublished"))
                self.assertTrue(post.get("dateModified"))
                self.assertTrue(post.get("inLanguage"))
                self.assertNotIn("articleBody", post, f"articleBody should be omitted on {rel}")
                self.assertIsInstance(post.get("wordCount"), int)
                self.assertGreater(post["wordCount"], 0)
                self.assertEqual(post.get("mainEntityOfPage", {}).get("@type"), "WebPage")
                self.assertTrue(
                    post.get("mainEntityOfPage", {}).get("@id", "").startswith("https://yousali.com/")
                )
                self.assert_unified_person(post.get("author", {}), f"{rel} author")
                self.assert_unified_person(post.get("publisher", {}), f"{rel} publisher")

    def test_chinese_post_wordcount_matches_displayed_meta_and_includes_cover_image(self):
        rel = "posts/20261102-ai-slop-attention/index.html"
        html, blocks = self.parse_jsonld(rel)
        post = next(b for b in blocks if b.get("@type") == "BlogPosting")

        meta_texts = PostMetaParser(html).meta_texts
        self.assertTrue(meta_texts, f"Expected .post-meta in {rel}")
        meta_match = re.search(r"(\d+)\s*字", meta_texts[0])
        self.assertIsNotNone(meta_match, f"Expected rendered CJK word count in .post-meta of {rel}")
        displayed_count = int(meta_match.group(1))
        self.assertEqual(post["wordCount"], displayed_count)
        self.assertGreater(post["wordCount"], 6000)

        self.assertEqual(
            post.get("image"),
            "https://yousali.com/posts/20261102-ai-slop-attention/images/cover.png",
        )
        self.assertEqual(post.get("inLanguage"), "zh-CN")
        self.assertIn("AI", post.get("keywords", []))

    def test_english_post_wordcount_matches_displayed_meta(self):
        rel = "en/posts/20250719-working-with-ai-or-the-amplifier-of-thought/index.html"
        html, blocks = self.parse_jsonld(rel)
        post = next(b for b in blocks if b.get("@type") == "BlogPosting")

        meta_texts = PostMetaParser(html).meta_texts
        self.assertTrue(meta_texts, f"Expected .post-meta in {rel}")
        meta_match = re.search(r"(\d+)\s*words", meta_texts[0])
        self.assertIsNotNone(meta_match, f"Expected rendered English word count in .post-meta of {rel}")
        self.assertEqual(post["wordCount"], int(meta_match.group(1)))
        self.assertEqual(post.get("inLanguage"), "en-US")

    def test_non_article_and_taxonomy_pages_do_not_emit_blogposting(self):
        for rel in ("subscribe/index.html", "en/subscribe/index.html"):
            with self.subTest(page=rel):
                _, blocks = self.parse_jsonld(rel)
                self.assertEqual([b.get("@type") for b in blocks], ["BreadcrumbList"])

        for rel in ("tags/index.html", "categories/index.html", "en/tags/index.html"):
            with self.subTest(page=rel):
                _, blocks = self.parse_jsonld(rel)
                self.assertEqual(blocks, [])

    def test_blogposting_descriptions_do_not_leak_html_entities(self):
        entity_re = re.compile(r"&(?:ldquo|rdquo|lsquo|rsquo|amp|quot|hellip|#\d+);")
        checked = 0
        for section in ("posts", "kb", "stories", "events"):
            for html_path in sorted((self.output / section).rglob("index.html")):
                rel = html_path.relative_to(self.output).as_posix()
                _, blocks = self.parse_jsonld(rel)
                for block in blocks:
                    if block.get("@type") == "BlogPosting" and "description" in block:
                        checked += 1
                        self.assertIsNone(
                            entity_re.search(block["description"]),
                            f"Raw HTML entity leaked in {rel}: {block['description']!r}",
                        )
        self.assertGreater(checked, 100)

    def test_section_pages_emit_only_breadcrumb_schema(self):
        sections = [
            "posts/index.html",
            "kb/index.html",
            "en/kb/index.html",
            "stories/index.html",
            "events/index.html",
            "tools/index.html",
            "en/tools/index.html",
        ]
        for rel in sections:
            with self.subTest(section=rel):
                _, blocks = self.parse_jsonld(rel)
                self.assertEqual([b.get("@type") for b in blocks], ["BreadcrumbList"])
                items = blocks[0].get("itemListElement", [])
                self.assertGreaterEqual(len(items), 2)
                self.assertEqual(
                    [item.get("position") for item in items],
                    list(range(1, len(items) + 1)),
                )


if __name__ == "__main__":
    unittest.main()
