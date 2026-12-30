"""Quarto post-render step (project.post-render in _quarto.yml): give the six terminal pages, home and /work/ in
three languages, a canonical URL and hreflang alternates, and list them in sitemap.xml by their clean URLs.

Quarto writes neither tag for these pages, and its sitemap names the index.html files (/zh-tw/index.html), so Google
saw two URLs for every page and no link between the language versions. The static pages written by
tools/build_static.py already carry the same tags. The script is idempotent, so partial renders can rerun it.

It also slims what Quarto ships with every page. The pages are the terminal app, which uses none of Bootstrap's
JavaScript, its icon font or Quarto's hover previews, so those tags are removed; and the Bootstrap stylesheet (styles.scss
compiled on top of the whole of Bootstrap, about 740 KB) loses every rule whose class or id appears nowhere in the
rendered pages, the site's scripts or styles.scss (see purge_css).
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / os.environ.get("QUARTO_PROJECT_OUTPUT_DIR", "_site")
SITE = re.search(r'site-url:\s*"([^"]+)"', (ROOT / "_quarto.yml").read_text(encoding="utf-8")).group(1).rstrip("/")
LANGS = [("en", ""), ("zh-Hant-TW", "zh-tw/"), ("zh-Hans-CN", "zh-cn/")]
PAGES = ["", "work/"]
MARK = "<!-- seo:canonical -->"
# Quarto assets the terminal pages never use: Bootstrap's JavaScript and icon font, and the tooltip library behind
# hover previews (turned off in _quarto.yml, but Quarto still links it).
# The six terminal routes also provide their own navigation and reading
# preferences. Quarto's reader and tabset modules would read localStorage
# unconditionally, even without a reader toggle or tabbed content.
UNUSED = re.compile(r'<script src="[^"]*site_libs/(?:bootstrap/bootstrap\.min\.js|quarto-html/popper\.min\.js|quarto-html/tippy\.umd\.min\.js)"></script>\n?'
                    r'|<script src="[^"]*site_libs/quarto-html/(?:quarto|tabsets/tabsets)\.js" type="module"></script>\n?'
                    r'|<link href="[^"]*site_libs/(?:bootstrap/bootstrap-icons\.css|quarto-html/tippy\.css)" rel="stylesheet">\n?')


def trim_unused(html: str) -> str:
    return UNUSED.sub("", html)


# ------------------------------------------------------------------------------------------------ stylesheet purge
FUNCTIONAL = re.compile(r":(?:not|is|where|has|matches|-webkit-any|-moz-any)\((?:[^()]|\([^()]*\))*\)")
VERBATIM = ("@keyframes", "@-webkit-keyframes", "@font-face", "@page", "@property", "@counter-style", "@font-feature-values")


def split_top(text: str, sep: str = ",") -> list[str]:
    """Split a selector list at the separators that are not inside brackets or strings."""
    parts, depth, quote, cur = [], 0, "", []
    for ch in text:
        if quote:
            quote = "" if ch == quote else quote
        elif ch in "\"'":
            quote = ch
        elif ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        elif ch == sep and depth == 0:
            parts.append("".join(cur))
            cur = []
            continue
        cur.append(ch)
    parts.append("".join(cur))
    return parts


def block_end(css: str, i: int) -> int:
    """Index just past the '}' closing the block whose '{' is at css[i]."""
    depth, quote = 0, ""
    while i < len(css):
        ch = css[i]
        if quote:
            if ch == "\\":
                i += 1
            elif ch == quote:
                quote = ""
        elif ch in "\"'":
            quote = ch
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return i + 1
        i += 1
    raise ValueError("unbalanced stylesheet")


def purge(css: str, used: set[str]) -> str:
    """Drop the selectors that name a class or id absent from `used`; drop a rule when none of its selectors is left.
    Classes inside :not(), :is(), :where() and :has(), and attribute selectors, never count as required."""
    out, i = [], 0
    while i < len(css):
        if css.startswith("/*", i):
            j = css.index("*/", i) + 2
            if css.startswith("/*!", i):          # licence banners stay
                out.append(css[i:j])
            i = j
            continue
        brace, semi = css.find("{", i), css.find(";", i)
        if brace < 0:
            out.append(css[i:])
            break
        if 0 <= semi < brace and css[i:semi].lstrip().startswith("@"):   # @charset, @import, @layer a, b;
            out.append(css[i:semi + 1])
            i = semi + 1
            continue
        prelude, end = css[i:brace].strip(), block_end(css, brace)
        if prelude.startswith("@"):
            if prelude.startswith(VERBATIM):
                out.append(css[i:end].strip())
            else:                                  # @media, @supports, @container, @layer {...}: purge inside
                inner = purge(css[brace + 1:end - 1], used)
                if inner.strip():
                    out.append(f"{prelude}{{{inner}}}")
        elif "\\" in prelude:
            out.append(css[i:end].strip())
        else:
            keep = [s for s in split_top(prelude)
                    if all(name in used for name in re.findall(r"[.#](-?[_a-zA-Z][\w-]*)", re.sub(r"\[[^\]]*\]", "", FUNCTIONAL.sub("", s))))]
            if keep:
                out.append(",".join(k.strip() for k in keep) + css[brace:end])
        i = end
    return "".join(out)


def purge_css() -> None:
    pages = [p for p in OUT.rglob("*.html") if 'id="quarto-bootstrap"' in p.read_text(encoding="utf-8", errors="ignore")]
    sheets = {m for p in pages for m in re.findall(r'href="([^"]*site_libs/bootstrap/bootstrap-[0-9a-f]+\.min\.css)"', p.read_text(encoding="utf-8"))}
    corpus = [p.read_text(encoding="utf-8") for p in pages]
    corpus += [p.read_text(encoding="utf-8", errors="ignore") for p in [*(OUT / "assets" / "js").glob("*.js"), *(OUT / "site_libs").rglob("*.js")]]
    corpus.append((ROOT / "styles.scss").read_text(encoding="utf-8"))
    used = set(re.findall(r"[A-Za-z0-9_-]+", "\n".join(corpus)))
    for name in {Path(s).name for s in sheets}:
        path = OUT / "site_libs" / "bootstrap" / name
        css = path.read_text(encoding="utf-8")
        path.write_text(purge(css, used), encoding="utf-8")


def fallback_projects(prefix: str) -> str:
    """Share the terminal's published projects with crawlers and script-free readers."""
    locale = {"": "en", "zh-tw/": "zh-TW", "zh-cn/": "zh-CN"}[prefix]
    data = (ROOT / "assets/js/portfolio-data.js").read_text(encoding="utf-8")
    projects = json.loads(data.split("=", 1)[1].strip().removesuffix(";"))[locale]
    return "".join(
        f'<article><h2><a href="/p/{escape(p["id"])}/{prefix}">{escape(p["name"])}</a></h2>'
        f'<p>{escape(p["description"])}</p><p>{escape(p["status"])}</p>'
        f'<p>{escape(p["evidence"])}</p><a href="{escape(p["url"])}">GitHub</a> · '
        f'<a href="{escape(p["reference"])}">{escape(p["referenceLabel"])}</a></article>'
        for p in projects
    )


# Change the feed URLs when their actual contents change. A repeat visitor
# should never load a new index against yesterday's registry from cache.
REGISTRIES = ("portfolio-data", "notes-data", "blog-data", "publications-data", "atlas-data", "atlas", "recent", "project-dives", "seasons", "engineer-eggs", "lab-terminal", "terminal-commands")
REGISTRY_SCRIPT = re.compile(r'(<script src="(?:\.\./|\./|/)*assets/js/)([\w-]+)\.js(?:\?[^"]*)?"')


def build_dives() -> None:
    """Share exactly the rendered, escaped article between both views."""
    editions = {}
    for lang, suffix in (("en", ""), ("zh-TW", "zh-tw/"), ("zh-CN", "zh-cn/")):
        editions[lang] = {}
        for path in (OUT / "p").glob(f"*/{suffix}index.html"):
            page = path.read_text(encoding="utf-8")
            match = re.search(r'<section id="deep-dive" .*?</section>', page, re.S)
            if match:
                title = re.search(r'<h2 id="dive-title">(.*?)</h2>', match[0], re.S)
                editions[lang][path.relative_to(OUT / "p").parts[0]] = {
                    "question": title[1], "html": match[0]}
    output = "window.NIANSIA_DIVES=" + json.dumps(editions, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (OUT / "assets/js/project-dives.js").write_text(output, encoding="utf-8")


def site_updated_meta() -> str:
    """Scheduled dashboard rebuilds should not change the site's revision time."""
    if not (ROOT / ".git").exists():
        return ""
    seconds = subprocess.check_output(
        ["git", "log", "-1", "--format=%ct"], cwd=ROOT, text=True
    ).strip()
    taipei = datetime.fromtimestamp(int(seconds), timezone(timedelta(hours=8)))
    return f'<meta name="site-updated" content="{taipei.isoformat()}">'


def add_web_analytics(html: str, site_id: str) -> str:
    """Use the same public pages as the Firebase counter, including prebuilt articles."""
    if not site_id or "assets/js/site-stats.js" not in html or "data-cf-beacon=" in html:
        return html
    if not re.fullmatch(r"[0-9a-f]{32}", site_id):
        raise ValueError("Expected a Cloudflare Web Analytics site ID")
    src = "https://static.cloudflareinsights.com/beacon.min.js"
    # Only extend the two directives on pages that load this script. Some
    # sections are copied from prebuilt HTML instead of regenerated in CI.
    def allow_beacon(match: re.Match) -> str:
        policy = match[0].replace("script-src 'self'", f"script-src 'self' {src}")
        return policy.replace("connect-src 'self'", "connect-src 'self' https://cloudflareinsights.com")

    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', allow_beacon, html, count=1)
    config = json.dumps({"token": site_id})
    tag = f"""<script type="module" src="{src}" data-cf-beacon='{config}'></script>"""
    return html.replace("</body>", tag + "\n</body>", 1)


def main() -> None:
    build_dives()
    updated = site_updated_meta()
    analytics_id = os.environ.get("CF_WEB_ANALYTICS_SITE_ID", "")
    versions = {name: hashlib.sha256((OUT / "assets/js" / f"{name}.js").read_bytes()).hexdigest()[:12]
                for name in REGISTRIES}

    def fingerprint(m: re.Match) -> str:
        version = versions.get(m[2])
        return f'{m[1]}{m[2]}.js?v={version}"' if version else m[0]

    for path in OUT.rglob("*.html"):
        original = path.read_text(encoding="utf-8")
        html = add_web_analytics(original, analytics_id)
        if ('id="quarto-bootstrap"' in html and "assets/js/lab-terminal.js" in html
                and UNUSED.search(html)):
            html = trim_unused(html)
        if html != original:
            path.write_text(html, encoding="utf-8")
    purge_css()
    for page in PAGES:
        links = "".join(f'<link rel="alternate" hreflang="{code}" href="{SITE}/{prefix}{page}">' for code, prefix in LANGS)
        links += f'<link rel="alternate" hreflang="x-default" href="{SITE}/{page}">'
        for _, prefix in LANGS:
            path = OUT / prefix / page / "index.html"
            if not path.is_file():
                continue
            html = path.read_text(encoding="utf-8")
            html = REGISTRY_SCRIPT.sub(fingerprint, html)
            html = re.sub(rf"{re.escape(MARK)}.*?{re.escape(MARK)}\n?", "", html, flags=re.S)
            # Quarto makes the icon links relative (../assets/icons/…); the terminal switches language with pushState
            # (/ -> /zh-tw/), after which the browser refetched them from a path that does not exist.
            html = re.sub(r'(<link rel="(?:icon|apple-touch-icon)" href=")(?:\.\./|\./)*(assets/icons/)', r"\1/\2", html)
            html = re.sub(r"<!--projects-->.*?<!--/projects-->",
                          lambda _: f"<!--projects-->{fallback_projects(prefix)}<!--/projects-->", html, flags=re.S)
            url = f"{SITE}/{prefix}{page}"
            block = f'{MARK}<link rel="canonical" href="{url}"><meta property="og:url" content="{url}">{links}{updated}{MARK}\n'
            path.write_text(html.replace("</head>", block + "</head>", 1), encoding="utf-8")
    sitemap = OUT / "sitemap.xml"
    if sitemap.is_file():
        text = re.sub(r"(<loc>[^<]*/)index\.html</loc>", r"\1</loc>", sitemap.read_text(encoding="utf-8"))
        # Search Console reads sitemap.xml but kept reporting sitemap-extra.xml as "couldn't fetch", so the static
        # pages from tools/build_static.py are listed in the main sitemap as well
        extra = OUT / "sitemap-extra.xml"
        if extra.is_file():
            known = set(re.findall(r"<loc>([^<]+)</loc>", text))
            urls = [u for u in re.findall(r"<url>.*?</url>", extra.read_text(encoding="utf-8"), flags=re.S)
                    if re.search(r"<loc>([^<]+)</loc>", u).group(1) not in known]
            text = text.replace("</urlset>", "".join(f"  {u}\n" for u in urls) + "</urlset>", 1)
        # a partial render re-adds .../index.html next to the entry cleaned earlier; keep the first of each URL
        seen = set()

        def once(m: re.Match) -> str:
            loc = re.search(r"<loc>([^<]+)</loc>", m.group(0)).group(1)
            if loc in seen:
                return ""
            seen.add(loc)
            return m.group(0)

        text = re.sub(r"[ \t]*<url>.*?</url>\n?", once, text, flags=re.S)
        sitemap.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main()
