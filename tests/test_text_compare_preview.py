"""Inspect the deployed Hugo pages, not just the application development server."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import unittest
from urllib.parse import urlparse

REPO = Path(__file__).resolve().parents[1]


class Tags(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class TextCompare(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix='ydd-compare-')
        cls.addClassCleanup(cls.temp.cleanup)
        cls.output = Path(cls.temp.name)
        subprocess.run(['hugo', '--minify', '--buildFuture', '--destination', str(cls.output)],
                       cwd=REPO, check=True, capture_output=True, text=True)

    def test_complete_app_is_available_in_both_languages(self):
        for prefix, label in [('', '文本对比'), ('en/', 'Text compare')]:
            with self.subTest(prefix=prefix):
                path = self.output / prefix / 'tools/text-diff/index.html'
                self.assertTrue(path.is_file(), 'comparison tool must render')
                html = path.read_text()
                tags = Tags(html).tags
                ids = {attrs.get('id') for _, attrs in tags}
                self.assertTrue({'editor', 'options-btn', 'export-btn', 'library-btn', 'file-a', 'file-b',
                                 'data-panel', 'image-panel', 'theme-toggle', 'site-menu'} <= ids)
                self.assertIn(label, html)
                self.assertIn('James Patton', html)
                self.assertIn('Miss-you/miss-you.github.io/tree/main/tools/text-compare-lite', html)
                self.assertNotIn('<iframe', html)
                self.assertNotIn('giscus', html)
                for tag, attrs in tags:
                    if tag == 'script':
                        self.assertTrue(attrs.get('src', '').startswith('/'), 'no remote/inline executable scripts')
                    if tag in ('script', 'link') and (url := attrs.get('src', attrs.get('href', ''))).startswith('/assets/'):
                        self.assertTrue((self.output / url.lstrip('/')).is_file(), url)

    def test_tools_link_to_one_comparator(self):
        for prefix in ['', 'en/']:
            with self.subTest(prefix=prefix):
                html = (self.output / prefix / 'tools/index.html').read_text()
                base = f'/{prefix}tools/text-diff'
                links = [attrs['href'] for tag, attrs in Tags(html).tags
                         if tag == 'a' and attrs.get('href', '').startswith(base)]
                self.assertEqual(links, [base + '/'])

    def test_preview_routes_point_to_the_matching_language(self):
        for prefix in ['', 'en/']:
            with self.subTest(prefix=prefix):
                html = (self.output / prefix / 'tools/text-diff-preview/index.html').read_text()
                tags = Tags(html).tags
                canonical = next(attrs['href'] for tag, attrs in tags
                                 if tag == 'link' and attrs.get('rel') == 'canonical')
                self.assertEqual(urlparse(canonical).path, f'/{prefix}tools/text-diff/')
                self.assertFalse(any(attrs.get('id') == 'editor' for _, attrs in tags))


if __name__ == '__main__':
    unittest.main()
