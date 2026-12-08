"""Unit and integration tests for scripts/check-seo.py."""

import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


REPO = Path(__file__).resolve().parents[1]
SCRIPT = REPO / "scripts" / "check-seo.py"


def _run_checker(target_dir: Path, *extra_args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(SCRIPT), "--dir", str(target_dir), *extra_args],
        cwd=REPO,
        capture_output=True,
        text=True,
    )


def _write_page(root: Path, rel_path: str, html: str) -> Path:
    path = root / rel_path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(html, encoding="utf-8")
    return path


def _valid_page(
    *,
    title: str = "Sample Post",
    description: str = "A specific page description for SEO testing.",
    h1_html: str = "<h1>Sample Post</h1>",
    main_body: str = '<p>Hello <a href="/">Home</a></p>',
    jsonld_html: str = (
        '<script type="application/ld+json">'
        '{"@context":"https://schema.org","@type":"BlogPosting","headline":"Sample Post"}'
        "</script>"
    ),
) -> str:
    meta_desc = f'<meta name="description" content="{description}">' if description is not None else ""
    return (
        "<!doctype html><html><head>"
        f"<title>{title}</title>"
        f"{meta_desc}"
        f"{jsonld_html}"
        "</head><body><main>"
        f"{h1_html}"
        f"{main_body}"
        "</main></body></html>"
    )


class CheckSeoBuildIntegrationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.temp = tempfile.TemporaryDirectory(prefix="ydd-check-seo-")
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

    def test_clean_hugo_build_passes_all_checks(self) -> None:
        proc = _run_checker(self.output)
        self.assertEqual(
            proc.returncode,
            0,
            f"Expected exit 0 on clean Hugo build.\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}",
        )
        self.assertIn("Summary: 5/5 checks passed, 0 errors, 0 warnings", proc.stdout)
        for check_name in ("single-h1", "meta-description", "images", "internal-links", "json-ld"):
            self.assertIn(f"[PASS] {check_name}", proc.stdout)


class CheckSeoSyntheticFixturesTest(unittest.TestCase):
    def _make_clean_site(self, root: Path) -> None:
        _write_page(
            root,
            "index.html",
            _valid_page(
                title="Home",
                description="Home page",
                main_body='<p><a href="/posts/good/">Read post</a></p>',
                jsonld_html=(
                    '<script type="application/ld+json">'
                    '{"@context":"https://schema.org","@type":"WebSite","name":"YDD"}'
                    "</script>"
                ),
            ),
        )
        img_path = root / "posts" / "good" / "hero.png"
        img_path.parent.mkdir(parents=True, exist_ok=True)
        img_path.write_bytes(b"\x89PNG\r\n\x1a\n" + b"\x00" * 64)
        _write_page(
            root,
            "posts/good/index.html",
            _valid_page(
                main_body=(
                    '<p><a href="/">Home</a> <a href="/posts/good?ref=1#top">Self</a> '
                    '<a href="//external.example/path">External</a></p>'
                    '<img src="hero.png" alt="Hero diagram">'
                    '<img src="hero.png" alt="" aria-hidden="true">'
                )
            ),
        )

    def test_clean_synthetic_site_passes(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-clean-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            proc = _run_checker(root)
            self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
            self.assertIn("Summary: 5/5 checks passed, 0 errors, 0 warnings", proc.stdout)

    def test_missing_and_duplicate_h1_detected(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-h1-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            _write_page(root, "posts/no-h1/index.html", _valid_page(h1_html=""))
            _write_page(root, "kb/empty-h1/index.html", _valid_page(h1_html="<h1>   </h1>"))
            _write_page(
                root,
                "en/posts/dup-h1/index.html",
                _valid_page(h1_html="<h1>First</h1><h1>Second</h1>"),
            )
            proc = _run_checker(root)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("[FAIL] single-h1", proc.stdout)
            self.assertIn("posts/no-h1/index.html", proc.stdout)
            self.assertIn("kb/empty-h1/index.html", proc.stdout)
            self.assertIn("en/posts/dup-h1/index.html", proc.stdout)

    def test_missing_and_default_meta_description_detected(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-desc-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            _write_page(root, "posts/no-desc/index.html", _valid_page(description=None))
            _write_page(
                root,
                "stories/default-zh/index.html",
                _valid_page(
                    description="明确自己要什么，通过行动认识自己的优势，在真实需求中积累能力，再借助合适的杠杆放大成果，同时维持能够长期投入的生活。"
                ),
            )
            _write_page(
                root,
                "en/events/default-en/index.html",
                _valid_page(
                    description="Practical engineering notes on AI-assisted programming and cloud-native infrastructure."
                ),
            )
            proc = _run_checker(root)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("[FAIL] meta-description", proc.stdout)
            self.assertIn("posts/no-desc/index.html", proc.stdout)
            self.assertIn("stories/default-zh/index.html", proc.stdout)
            self.assertIn("en/events/default-en/index.html", proc.stdout)

    def test_missing_alt_and_oversized_image_detected(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-img-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)

            huge_png = root / "tools" / "demo" / "huge.png"
            huge_png.parent.mkdir(parents=True, exist_ok=True)
            huge_png.write_bytes(b"\x00" * (501 * 1024))

            _write_page(
                root,
                "tools/demo/index.html",
                _valid_page(
                    main_body=(
                        '<img src="huge.png" alt="Oversized preview">'
                        '<img src="huge.png">'
                    )
                ),
            )
            proc = _run_checker(root)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("[FAIL] images", proc.stdout)
            self.assertIn("missing or empty alt", proc.stdout)
            self.assertIn("exceeds 500KB", proc.stdout)

    def test_broken_internal_link_detected(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-link-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            _write_page(
                root,
                "posts/bad-link/index.html",
                _valid_page(main_body='<p><a href="/posts/does-not-exist/">Broken</a></p>'),
            )
            proc = _run_checker(root)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("[FAIL] internal-links", proc.stdout)
            self.assertIn("broken internal link: /posts/does-not-exist/", proc.stdout)

    def test_invalid_and_conflicting_jsonld_detected(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-jsonld-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            _write_page(
                root,
                "posts/invalid-json/index.html",
                _valid_page(
                    jsonld_html='<script type="application/ld+json">{invalid json</script>'
                ),
            )
            _write_page(
                root,
                "posts/conflict-article/index.html",
                _valid_page(
                    jsonld_html=(
                        '<script type="application/ld+json">{"@type":"Article"}</script>'
                        '<script type="application/ld+json">{"@type":"BlogPosting"}</script>'
                    )
                ),
            )
            _write_page(
                root,
                "posts/conflict-site/index.html",
                _valid_page(
                    jsonld_html=(
                        '<script type="application/ld+json">{"@type":"WebSite"}</script>'
                        '<script type="application/ld+json">{"@type":"Organization"}</script>'
                    )
                ),
            )
            proc = _run_checker(root)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("[FAIL] json-ld", proc.stdout)
            self.assertIn("invalid JSON-LD", proc.stdout)
            self.assertIn("Article + BlogPosting", proc.stdout)
            self.assertIn("WebSite + Organization", proc.stdout)

    def test_image_edge_cases_picture_webp_protocol_relative_and_svg(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-img-edge-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)

            # Compliant <picture> with oversized PNG fallback but small WebP source,
            # large SVG exemption, external protocol-relative URL, and same-origin URL.
            post_dir = root / "posts" / "media-ok"
            post_dir.mkdir(parents=True, exist_ok=True)
            (post_dir / "fallback.png").write_bytes(b"\x00" * (600 * 1024))
            (post_dir / "small.webp").write_bytes(b"\x00" * (20 * 1024))
            (post_dir / "diagram.svg").write_text("<svg>" + ("a" * (520 * 1024)) + "</svg>", encoding="utf-8")
            _write_page(
                root,
                "posts/media-ok/index.html",
                _valid_page(
                    main_body=(
                        '<picture><source type="image/webp" srcset="small.webp">'
                        '<img src="fallback.png" alt="Compressed webp"></picture>'
                        '<img src="diagram.svg" alt="Large vector">'
                        '<img src="//cdn.example.com/banner.png" alt="External CDN">'
                        '<img src="https://yousali.com/posts/media-ok/small.webp" alt="Same origin">'
                    )
                ),
            )
            proc = _run_checker(root)
            self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)

            # Missing local image and oversized WebP in <picture> must fail.
            (post_dir / "huge.webp").write_bytes(b"\x00" * (510 * 1024))
            _write_page(
                root,
                "posts/media-bad/index.html",
                _valid_page(
                    main_body=(
                        '<picture><source type="image/webp" srcset="/posts/media-ok/huge.webp">'
                        '<img src="/posts/media-ok/missing-fallback.png" alt="Bad picture"></picture>'
                        '<img src="//yousali.com/posts/media-ok/missing.png" alt="Missing same origin">'
                    )
                ),
            )
            proc_bad = _run_checker(root)
            self.assertNotEqual(proc_bad.returncode, 0)
            self.assertIn("[FAIL] images", proc_bad.stdout)
            self.assertIn("exceeds 500KB", proc_bad.stdout)
            self.assertIn("missing-fallback.png", proc_bad.stdout)
            self.assertIn("missing.png", proc_bad.stdout)

    def test_jsonld_graph_list_type_and_duplicate_singleton(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-jsonld-edge-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            _write_page(
                root,
                "posts/dup-graph/index.html",
                _valid_page(
                    jsonld_html=(
                        '<script type="application/ld+json">'
                        '{"@context":"https://schema.org","@graph":['
                        '{"@type":["BlogPosting","CreativeWork"]},'
                        '{"@type":"BlogPosting"}]}'
                        "</script>"
                    )
                ),
            )
            proc = _run_checker(root)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("[FAIL] json-ld", proc.stdout)
            self.assertIn("duplicate JSON-LD @type BlogPosting (2x)", proc.stdout)

    def test_redirect_and_pagination_skip_rules(self) -> None:
        with tempfile.TemporaryDirectory(prefix="ydd-seo-skip-") as tmp:
            root = Path(tmp)
            self._make_clean_site(root)
            # Redirect and numbered pagination page should be skipped.
            _write_page(
                root,
                "posts/old-alias/index.html",
                '<!doctype html><html><head><meta http-equiv="refresh" content="0; url=/posts/good/"></head></html>',
            )
            _write_page(
                root,
                "posts/page/2/index.html",
                "<!doctype html><html><head><title>Page 2</title></head><body><main></main></body></html>",
            )
            proc = _run_checker(root)
            self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)

            # A real content page whose slug happens to be "page" must NOT be skipped.
            _write_page(root, "posts/page/index.html", _valid_page(h1_html=""))
            proc_bad = _run_checker(root)
            self.assertNotEqual(proc_bad.returncode, 0)
            self.assertIn("posts/page/index.html", proc_bad.stdout)


if __name__ == "__main__":
    unittest.main()
