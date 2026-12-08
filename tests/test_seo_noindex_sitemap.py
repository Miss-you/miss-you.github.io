"""Verify robots noindex rules for taxonomies/pagination and sitemap.xml exclusions."""

from html.parser import HTMLParser
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from urllib.parse import urlparse
import xml.etree.ElementTree as ET


REPO = Path(__file__).resolve().parents[1]
SITEMAP_NS = {
    "s": "http://www.sitemaps.org/schemas/sitemap/0.9",
    "xhtml": "http://www.w3.org/1999/xhtml",
}


class RobotsMetaParser(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.robots = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            mapping = dict(attrs)
            if mapping.get("name", "").lower() == "robots":
                self.robots.append(mapping.get("content", ""))


class SeoNoindexSitemapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-seo-noindex-")
        cls.addClassCleanup(cls.temp.cleanup)
        cls.root = Path(cls.temp.name)
        content = cls.root / "content"
        shutil.copytree(REPO / "content", content)

        # Fixture 1: bilingual pair where en translation has robotsNoIndex: true.
        noindex_post = content / "posts/20261208-robots-noindex-fixture"
        noindex_post.mkdir()
        (noindex_post / "index.md").write_text(
            '---\ntitle: "Robots NoIndex Fixture"\ndate: 2026-12-08T10:00:00+08:00\n'
            'lang: zh\nrobotsNoIndex: true\n---\nFixture body.\n',
            encoding="utf-8",
        )
        translated_pair = content / "posts/20261208-filtered-alt-fixture"
        translated_pair.mkdir()
        (translated_pair / "index.md").write_text(
            '---\ntitle: "Filtered Alt Fixture ZH"\ndate: 2026-12-08T10:05:00+08:00\n'
            'lang: zh\n---\nZH body.\n',
            encoding="utf-8",
        )
        (translated_pair / "index.en.md").write_text(
            '---\ntitle: "Filtered Alt Fixture EN"\ndate: 2026-12-08T10:05:00+08:00\n'
            'lang: en\nrobotsNoIndex: true\n---\nEN body.\n',
            encoding="utf-8",
        )

        # Fixture 2: page with sitemap.disable: true.
        disabled_sitemap_post = content / "posts/20261208-sitemap-disable-fixture"
        disabled_sitemap_post.mkdir()
        (disabled_sitemap_post / "index.md").write_text(
            '---\ntitle: "Sitemap Disable Fixture"\ndate: 2026-12-08T10:10:00+08:00\n'
            'lang: zh\nsitemap:\n  disable: true\n---\nDisabled sitemap body.\n',
            encoding="utf-8",
        )

        cls.output = cls.root / "public"
        subprocess.run(
            [
                os.environ.get("HUGO_BIN", "hugo"),
                "--minify",
                "--buildFuture",
                "--cacheDir",
                str(cls.root / "cache"),
                "--contentDir",
                str(content),
                "--destination",
                str(cls.output),
            ],
            cwd=REPO,
            capture_output=True,
            text=True,
            check=True,
        )

    def robots_content(self, rel_path):
        html_path = self.output / rel_path
        self.assertTrue(html_path.exists(), f"Expected built page at {rel_path}")
        parser = RobotsMetaParser(html_path.read_text(encoding="utf-8"))
        self.assertEqual(
            len(parser.robots),
            1,
            f"Expected exactly one robots meta tag in {rel_path}, found {parser.robots}",
        )
        return parser.robots[0]

    def sitemap_tree(self, lang):
        sitemap = self.output / lang / "sitemap.xml"
        self.assertTrue(sitemap.exists(), f"Missing {lang}/sitemap.xml")
        return ET.parse(sitemap)

    def sitemap_paths(self, lang):
        tree = self.sitemap_tree(lang)
        return [urlparse(el.text).path for el in tree.findall(".//s:loc", SITEMAP_NS)]

    def test_taxonomy_and_term_pages_are_noindex_follow(self):
        taxonomy_pages = [
            "tags/index.html",
            "categories/index.html",
            "series/index.html",
            "en/tags/index.html",
            "en/categories/index.html",
            "en/series/index.html",
        ]
        for rel in taxonomy_pages:
            with self.subTest(page=rel):
                self.assertEqual(self.robots_content(rel), "noindex, follow")

        term_pages = [
            "tags/ai/index.html",
            "categories/ai/index.html",
            "en/tags/ai/index.html",
        ]
        paginated_term_pages = sorted(
            p.relative_to(self.output).as_posix()
            for p in self.output.glob("tags/*/page/*/index.html")
            if p.parent.name != "1"
        )
        self.assertTrue(paginated_term_pages, "Expected at least one paginated term page")
        for rel in term_pages + paginated_term_pages:
            with self.subTest(page=rel):
                self.assertEqual(self.robots_content(rel), "noindex, follow")

    def test_paginated_pages_after_page_one_are_noindex_follow(self):
        paginated_pages = sorted(
            p.relative_to(self.output).as_posix()
            for p in self.output.glob("**/page/*/index.html")
            if p.parent.name != "1"
        )
        self.assertIn("page/2/index.html", paginated_pages)
        self.assertIn("posts/page/2/index.html", paginated_pages)
        for rel in paginated_pages:
            with self.subTest(page=rel):
                self.assertEqual(self.robots_content(rel), "noindex, follow")

    def test_non_paginated_custom_sections_do_not_generate_paginated_pages(self):
        for section in (
            "kb",
            "stories",
            "events",
            "lab",
            "tools",
            "en/kb",
            "en/stories",
            "en/events",
            "en/tools",
        ):
            with self.subTest(section=section):
                self.assertFalse(
                    (self.output / section / "page").exists(),
                    f"Unexpected pagination generated for non-paginated section {section}/",
                )

    def test_canonical_pages_and_page_one_remain_index_follow(self):
        indexable_pages = [
            "index.html",
            "en/index.html",
            "posts/index.html",
            "en/posts/index.html",
            "kb/index.html",
            "kb/writing-notes/index.html",
            "en/kb/index.html",
            "en/kb/writing-notes/index.html",
            "stories/index.html",
            "events/index.html",
            "lab/index.html",
            "tools/index.html",
            "en/tools/index.html",
            "archives/index.html",
            "subscribe/index.html",
            "posts/20261207-minimax-m4-first-week-review/index.html",
        ]
        for rel in indexable_pages:
            with self.subTest(page=rel):
                self.assertEqual(self.robots_content(rel), "index, follow")

    def test_explicit_robots_noindex_and_sitemap_disable_are_respected(self):
        self.assertEqual(
            self.robots_content("posts/20261208-robots-noindex-fixture/index.html"),
            "noindex, nofollow",
        )
        zh_paths = set(self.sitemap_paths("zh"))
        en_paths = set(self.sitemap_paths("en"))
        self.assertNotIn("/posts/20261208-robots-noindex-fixture/", zh_paths)
        self.assertNotIn("/posts/20261208-sitemap-disable-fixture/", zh_paths)
        self.assertIn("/posts/20261208-filtered-alt-fixture/", zh_paths)
        self.assertNotIn("/en/posts/20261208-filtered-alt-fixture/", en_paths)

    def test_sitemap_preserves_lastmod_and_filters_xhtml_alternates(self):
        zh_tree = self.sitemap_tree("zh")
        urls_by_path = {
            urlparse(url.find("s:loc", SITEMAP_NS).text).path: url
            for url in zh_tree.findall("s:url", SITEMAP_NS)
        }

        # Bilingual indexable page keeps lastmod and both zh/en xhtml:link alternates.
        kb_entry = urls_by_path["/kb/writing-notes/"]
        self.assertIsNotNone(kb_entry.find("s:lastmod", SITEMAP_NS))
        kb_alts = {
            (el.attrib.get("hreflang"), urlparse(el.attrib.get("href", "")).path)
            for el in kb_entry.findall("xhtml:link", SITEMAP_NS)
        }
        self.assertEqual(
            kb_alts,
            {("zh", "/kb/writing-notes/"), ("en", "/en/kb/writing-notes/")},
        )

        # When the only translation is robotsNoIndex: true, no xhtml:link alternates are emitted.
        filtered_entry = urls_by_path["/posts/20261208-filtered-alt-fixture/"]
        self.assertEqual(filtered_entry.findall("xhtml:link", SITEMAP_NS), [])

    def test_sitemaps_exclude_taxonomies_and_keep_content_pages(self):
        forbidden_prefixes = (
            "/tags/",
            "/categories/",
            "/series/",
            "/en/tags/",
            "/en/categories/",
            "/en/series/",
        )
        for lang in ("zh", "en"):
            paths = self.sitemap_paths(lang)
            self.assertTrue(paths, f"{lang}/sitemap.xml should not be empty")
            for path in paths:
                for prefix in forbidden_prefixes:
                    self.assertFalse(
                        path.startswith(prefix),
                        f"{lang}/sitemap.xml should not contain taxonomy URL {path}",
                    )
                self.assertNotIn(
                    "/page/",
                    path,
                    f"{lang}/sitemap.xml should not contain paginated URL {path}",
                )

        zh_paths = set(self.sitemap_paths("zh"))
        for expected in (
            "/",
            "/posts/",
            "/posts/20261207-minimax-m4-first-week-review/",
            "/kb/",
            "/kb/writing-notes/",
            "/stories/",
            "/events/",
            "/tools/",
            "/archives/",
            "/subscribe/",
        ):
            self.assertIn(expected, zh_paths)

        en_paths = set(self.sitemap_paths("en"))
        for expected in (
            "/en/",
            "/en/posts/",
            "/en/kb/",
            "/en/kb/writing-notes/",
            "/en/stories/",
            "/en/events/",
            "/en/tools/",
            "/en/subscribe/",
        ):
            self.assertIn(expected, en_paths)


if __name__ == "__main__":
    unittest.main()
