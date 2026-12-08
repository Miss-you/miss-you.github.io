#!/usr/bin/env python3
"""Static SEO guardrails for built Hugo output directories.

Checks:
1. Single non-empty <h1> on every non-redirect, non-pagination content page.
2. Non-empty, non-default <meta name="description"> on every content page.
3. Non-empty alt attribute (unless aria-hidden="true") and <=500KB local raster
   size for every <img> inside <main> on content and tool pages.
4. Every internal <a href="/..."> across built HTML pages resolves to a file
   or directory index.html inside --dir.
5. Every <script type="application/ld+json"> parses as valid JSON with no
   conflicting or duplicate top-level @type values.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlparse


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
IMAGE_SECTIONS = CONTENT_SECTIONS + ("tools", "en/tools")
# Keep in sync with config.yaml (params.description & languages.en.params.description).
DEFAULT_DESCRIPTIONS = frozenset(
    {
        "明确自己要什么，通过行动认识自己的优势，在真实需求中积累能力，再借助合适的杠杆放大成果，同时维持能够长期投入的生活。",
        "Practical engineering notes on AI-assisted programming and cloud-native infrastructure.",
    }
)
PAGINATION_PATH_RE = re.compile(r"/page/\d+/index\.html$")
SKIP_TAGS = frozenset({"script", "style", "template", "svg"})
VOID_TAGS = frozenset(
    {
        "area",
        "base",
        "br",
        "col",
        "embed",
        "hr",
        "img",
        "input",
        "link",
        "meta",
        "param",
        "source",
        "track",
        "wbr",
    }
)
SINGLETON_JSONLD_TYPES = (
    "BlogPosting",
    "Article",
    "WebSite",
    "Organization",
    "BreadcrumbList",
)
CONFLICTING_JSONLD_PAIRS = (
    ("Article", "BlogPosting"),
    ("WebSite", "Organization"),
)


@dataclass
class CheckResult:
    name: str
    checked: int = 0
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


class PageAuditParser(HTMLParser):
    """Single-pass HTML parser extracting headings, meta, images, links, JSON-LD."""

    def __init__(self, html: str) -> None:
        super().__init__(convert_charrefs=True)
        self.is_redirect = False
        self.meta_description: str | None = None
        self.h1s: list[str] = []
        self.main_imgs: list[dict[str, str]] = []
        self.internal_links: list[str] = []
        self.jsonld_blocks: list[str] = []

        self._skip_depth = 0
        self._in_h1 = False
        self._h1_buf: list[str] = []
        self._main_depth = 0
        self._in_picture = False
        self._picture_webp_src: str | None = None
        self._in_jsonld = False
        self._jsonld_buf: list[str] = []

        self.feed(html)
        self.close()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        mapping = {k.lower(): (v if v is not None else "") for k, v in attrs}

        if t == "meta":
            if mapping.get("http-equiv", "").lower() == "refresh":
                self.is_redirect = True
            if mapping.get("name", "").lower() == "description":
                self.meta_description = mapping.get("content", "").strip()
            return

        if t == "script":
            media_type = mapping.get("type", "").split(";")[0].strip().lower()
            if media_type == "application/ld+json":
                self._in_jsonld = True
                self._jsonld_buf = []
            self._skip_depth += 1
            return

        if t in SKIP_TAGS:
            self._skip_depth += 1
            return

        if self._skip_depth > 0:
            return

        if t == "main":
            self._main_depth += 1
        elif t == "h1":
            self._in_h1 = True
            self._h1_buf = []
        elif t == "picture":
            self._in_picture = True
            self._picture_webp_src = None
        elif t == "source" and self._in_picture:
            if mapping.get("type", "").split(";")[0].strip().lower() == "image/webp":
                srcset = mapping.get("srcset", "").strip()
                if srcset:
                    first_candidate = srcset.split(",")[0].strip().split()
                    if first_candidate:
                        self._picture_webp_src = first_candidate[0]
        elif t == "img" and self._main_depth > 0:
            img_info = dict(mapping)
            if self._in_picture and self._picture_webp_src:
                img_info["_webp_src"] = self._picture_webp_src
            self.main_imgs.append(img_info)
        elif t == "a":
            href = mapping.get("href", "").strip()
            if href.startswith("/") and not href.startswith("//"):
                self.internal_links.append(href)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t in SKIP_TAGS:
            return
        self.handle_starttag(tag, attrs)
        if t not in VOID_TAGS:
            self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "script":
            if self._in_jsonld:
                self.jsonld_blocks.append("".join(self._jsonld_buf).strip())
                self._in_jsonld = False
                self._jsonld_buf = []
            if self._skip_depth > 0:
                self._skip_depth -= 1
            return

        if t in SKIP_TAGS:
            if self._skip_depth > 0:
                self._skip_depth -= 1
            return

        if self._skip_depth > 0:
            return

        if t == "main" and self._main_depth > 0:
            self._main_depth -= 1
        elif t == "h1" and self._in_h1:
            self.h1s.append("".join(self._h1_buf).strip())
            self._in_h1 = False
            self._h1_buf = []
        elif t == "picture":
            self._in_picture = False
            self._picture_webp_src = None

    def handle_data(self, data: str) -> None:
        if self._in_jsonld:
            self._jsonld_buf.append(data)
        elif self._skip_depth == 0 and self._in_h1:
            self._h1_buf.append(data)


def _in_sections(rel_posix: str, sections: tuple[str, ...]) -> bool:
    for section in sections:
        if rel_posix == f"{section}/index.html" or rel_posix.startswith(f"{section}/"):
            return True
    return False


def _is_inside(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def _resolve_local_asset(
    public_dir: Path, html_file: Path, src: str, site_host: str
) -> Path | None:
    if not src:
        return None
    parsed = urlparse(src)
    if parsed.scheme in ("data", "mailto", "javascript", "tel"):
        return None
    if parsed.scheme in ("http", "https") or (parsed.scheme == "" and parsed.netloc):
        if parsed.netloc.lower() != site_host.lower():
            return None
        path_str = unquote(parsed.path).lstrip("/")
        if not path_str:
            return None
        candidate = (public_dir / path_str).resolve()
    elif parsed.scheme == "":
        if not parsed.path:
            return None
        decoded = unquote(parsed.path)
        if decoded.startswith("/"):
            candidate = (public_dir / decoded.lstrip("/")).resolve()
        else:
            candidate = (html_file.parent / decoded).resolve()
    else:
        return None

    if not _is_inside(candidate, public_dir):
        return None
    return candidate


def _extract_jsonld_types(data: object) -> list[str]:
    types: list[str] = []
    if isinstance(data, dict):
        raw_type = data.get("@type")
        if isinstance(raw_type, str) and raw_type.strip():
            types.append(raw_type.strip())
        elif isinstance(raw_type, list):
            for item in raw_type:
                if isinstance(item, str) and item.strip():
                    types.append(item.strip())
        graph = data.get("@graph")
        if isinstance(graph, list):
            for node in graph:
                types.extend(_extract_jsonld_types(node))
    elif isinstance(data, list):
        for item in data:
            types.extend(_extract_jsonld_types(item))
    return types


def run_checks(
    public_dir: Path,
    max_image_bytes: int = 500 * 1024,
    site_host: str = "yousali.com",
) -> list[CheckResult]:
    public_root = public_dir.resolve()
    html_files = sorted(public_root.rglob("*.html"))

    h1_res = CheckResult("single-h1")
    desc_res = CheckResult("meta-description")
    img_res = CheckResult("images")
    link_res = CheckResult("internal-links")
    jsonld_res = CheckResult("json-ld")

    for html_file in html_files:
        rel = html_file.relative_to(public_root).as_posix()
        html_text = html_file.read_text(encoding="utf-8", errors="replace")
        parsed = PageAuditParser(html_text)

        if parsed.is_redirect:
            continue

        is_paginated = bool(PAGINATION_PATH_RE.search(f"/{rel}"))
        is_content_page = _in_sections(rel, CONTENT_SECTIONS) and not is_paginated
        is_image_page = _in_sections(rel, IMAGE_SECTIONS) and not is_paginated

        # 1. Single <h1> check
        if is_content_page:
            h1_res.checked += 1
            if len(parsed.h1s) != 1 or not parsed.h1s[0]:
                h1_res.errors.append(
                    f"{rel}: expected 1 non-empty <h1>, found {len(parsed.h1s)} ({parsed.h1s!r})"
                )

        # 2. Meta description check
        if is_content_page:
            desc_res.checked += 1
            if not parsed.meta_description:
                desc_res.errors.append(f"{rel}: missing or empty <meta name=\"description\">")
            elif parsed.meta_description in DEFAULT_DESCRIPTIONS:
                desc_res.errors.append(
                    f"{rel}: <meta name=\"description\"> falls back to site default ({parsed.meta_description!r})"
                )

        # 3. Image alt & size check
        if is_image_page:
            for img in parsed.main_imgs:
                img_res.checked += 1
                src = img.get("src", "").strip()
                label = src or img.get("id", "") or "<img without src>"
                aria_hidden = img.get("aria-hidden", "").strip().lower() == "true"
                if not aria_hidden:
                    alt = img.get("alt", "").strip()
                    if not alt:
                        img_res.errors.append(f"{rel}: missing or empty alt on {label}")

                webp_src = img.get("_webp_src")
                effective_src = webp_src or src
                local_path = _resolve_local_asset(public_root, html_file, effective_src, site_host)
                if local_path is not None:
                    if not local_path.is_file():
                        img_res.errors.append(
                            f"{rel}: referenced local image not found: {effective_src}"
                        )
                    elif local_path.suffix.lower() != ".svg":
                        size_bytes = local_path.stat().st_size
                        if size_bytes > max_image_bytes:
                            size_kb = size_bytes / 1024
                            limit_kb = max_image_bytes / 1024
                            img_res.errors.append(
                                f"{rel}: local image exceeds {limit_kb:.0f}KB "
                                f"({size_kb:.1f}KB): {effective_src}"
                            )
                if webp_src and src and src != webp_src:
                    fallback_path = _resolve_local_asset(public_root, html_file, src, site_host)
                    if fallback_path is not None and not fallback_path.is_file():
                        img_res.errors.append(
                            f"{rel}: referenced local fallback image not found: {src}"
                        )

        # 4. Broken internal links check
        for href in parsed.internal_links:
            link_res.checked += 1
            u = urlparse(href)
            rel_target = unquote(u.path).lstrip("/")
            target = (public_root / rel_target).resolve()
            if not _is_inside(target, public_root):
                link_res.errors.append(f"{rel}: internal link escapes site root: {href}")
                continue
            exists = target.is_file() or (target.is_dir() and (target / "index.html").is_file())
            if not exists:
                link_res.errors.append(f"{rel}: broken internal link: {href}")

        # 5. JSON-LD validity & uniqueness check
        if parsed.jsonld_blocks:
            jsonld_res.checked += 1
            page_types: list[str] = []
            for idx, raw in enumerate(parsed.jsonld_blocks, start=1):
                try:
                    data = json.loads(raw)
                except json.JSONDecodeError as exc:
                    jsonld_res.errors.append(f"{rel}: invalid JSON-LD block #{idx}: {exc}")
                    continue
                if not isinstance(data, (dict, list)):
                    jsonld_res.errors.append(
                        f"{rel}: JSON-LD block #{idx} must be a JSON object or array"
                    )
                    continue
                page_types.extend(_extract_jsonld_types(data))

            for type_a, type_b in CONFLICTING_JSONLD_PAIRS:
                if type_a in page_types and type_b in page_types:
                    jsonld_res.errors.append(
                        f"{rel}: conflicting JSON-LD @type ({type_a} + {type_b}): {page_types}"
                    )
            for singleton in SINGLETON_JSONLD_TYPES:
                count = page_types.count(singleton)
                if count > 1:
                    jsonld_res.errors.append(
                        f"{rel}: duplicate JSON-LD @type {singleton} ({count}x): {page_types}"
                    )

    return [h1_res, desc_res, img_res, link_res, jsonld_res]


def print_report(results: list[CheckResult], public_dir: Path) -> tuple[int, int]:
    print(f"SEO static check: {public_dir}")
    passed = 0
    total_errors = 0
    total_warnings = 0

    for res in results:
        err_count = len(res.errors)
        warn_count = len(res.warnings)
        total_errors += err_count
        total_warnings += warn_count
        if err_count == 0:
            passed += 1
            status = "PASS" if warn_count == 0 else "WARN"
        else:
            status = "FAIL"
        print(
            f"  [{status}] {res.name:<18} checked={res.checked} errors={err_count} warnings={warn_count}"
        )
        for msg in res.errors:
            print(f"    ERROR: {msg}")
        for msg in res.warnings:
            print(f"    WARN:  {msg}")

    print(
        f"Summary: {passed}/{len(results)} checks passed, "
        f"{total_errors} errors, {total_warnings} warnings"
    )
    return total_errors, total_warnings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run static SEO checks on a built Hugo site.")
    parser.add_argument(
        "--dir",
        default="public",
        help="Path to the built Hugo output directory (default: public)",
    )
    parser.add_argument(
        "--max-image-kb",
        type=int,
        default=500,
        help="Maximum allowed local raster image size in KB (default: 500)",
    )
    parser.add_argument(
        "--site-host",
        default="yousali.com",
        help="Primary site host used to resolve absolute same-origin image URLs (default: yousali.com)",
    )
    args = parser.parse_args(argv)

    public_dir = Path(args.dir)
    if not public_dir.is_dir():
        print(f"ERROR: build output directory does not exist: {public_dir}", file=sys.stderr)
        return 1

    if not any(public_dir.rglob("*.html")):
        print(f"ERROR: no HTML files found under: {public_dir}", file=sys.stderr)
        return 1

    results = run_checks(
        public_dir=public_dir,
        max_image_bytes=args.max_image_kb * 1024,
        site_host=args.site_host,
    )
    total_errors, _ = print_report(results, public_dir)
    return 1 if total_errors > 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
