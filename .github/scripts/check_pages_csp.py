#!/usr/bin/env python3
"""Check that every HTML page of a built site carries a strict Content-Security-Policy.

This script lives under .github/ because GitHub Pages does not publish that directory,
so the test never becomes part of the site. To build the site locally the way Pages
does (needs the github-pages gem) and check the result:

    github-pages build --source . --destination /tmp/pages-site
    python3 .github/scripts/check_pages_csp.py /tmp/pages-site

Prints one line per problem, starting with the page's path, and exits 1; prints the number
of pages checked and exits 0 when all pass. --self-test checks the checker itself.
"""
import re
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path

CSP = "Content-Security-Policy"
OTHER_ORIGIN = re.compile(r"[a-z][a-z0-9+.-]*:|[/\\]{2}")  # absolute or protocol-relative URL


class PageScan(HTMLParser):
    """Collects a page's CSP meta elements and everything that needs inline or foreign script."""

    def __init__(self):
        super().__init__()
        self.policies = []     # content of each CSP meta element
        self.csp_first = None  # is a CSP meta the first element in <head>?
        self.problems = []

    def handle_starttag(self, tag, attrs):
        attrs = {name: value or "" for name, value in reversed(attrs)}  # the first of duplicates wins
        where = f"line {self.getpos()[0]}: "
        is_csp = tag == "meta" and attrs.get("http-equiv", "").strip().lower() == CSP.lower()
        if is_csp:
            self.policies.append(attrs.get("content", ""))
        # <html> and <head> tags are optional, so the first element in head is the first other start tag.
        if self.csp_first is None and tag not in ("html", "head"):
            self.csp_first = is_csp
        # A script without src runs unless its type makes it a JSON data block such as application/ld+json.
        if tag == "script" and "src" not in attrs and not attrs.get("type", "").strip().lower().endswith("json"):
            self.problems.append(where + "inline script that is not a JSON data block")
        for name, value in attrs.items():
            url = re.sub(r"[\x00-\x20]", "", value).lower()  # browsers ignore whitespace and control characters
            if name.startswith("on"):
                self.problems.append(f"{where}inline event-handler attribute {name} on <{tag}>")
            elif name in ("href", "src", "xlink:href", "action", "formaction", "data") and url.startswith("javascript:"):
                self.problems.append(f"{where}javascript: URL in {name} of <{tag}>")
            elif tag == "script" and name == "src" and OTHER_ORIGIN.match(url):
                self.problems.append(f"{where}script src points at another origin: {value}")

    def handle_data(self, data):
        # Text before the meta makes the browser end <head>; a policy meta outside head is ignored.
        if self.csp_first is None and data.strip(" \t\n\r\f"):
            self.csp_first = False


def check_policy(policy):
    """Return the problems of one serialized policy."""
    directives = {}
    for part in policy.lower().split(";"):
        name, *sources = part.split() or [""]
        directives.setdefault(name, sources)  # browsers ignore a repeated directive
    problems = [f"policy must set {name} 'none'" for name in ("default-src", "object-src", "base-uri")
                if directives.get(name) != ["'none'"]]
    for name, sources in directives.items():
        if name.startswith("script-src"):  # also script-src-elem and script-src-attr
            # Only quoted keywords such as 'self' pass, and no 'unsafe-...' one: an unquoted source is a
            # wildcard, a scheme or a host.
            problems += [f"{name} must not contain {s}" for s in sources if "unsafe" in s or not s.startswith("'")]
    return problems


def check_page(html):
    """Return the problems of one HTML document."""
    scan = PageScan()
    scan.feed(html)
    scan.close()
    if len(scan.policies) != 1:
        return [f"{len(scan.policies) or 'no'} {CSP} meta elements, expected exactly one"] + scan.problems
    first = [] if scan.csp_first else [f"{CSP} meta is not the first element in <head>"]
    return first + check_policy(scan.policies[0]) + scan.problems


def self_test():
    """Build a throwaway site with one good page and one page per fault; assert that each fault is reported."""
    meta = f'''<meta http-equiv="{CSP}" content="default-src 'none'; script-src 'self'; object-src 'none'; base-uri 'none'">'''
    good = ('<!DOCTYPE html>\n<html><head>' + meta + '<script type="application/ld+json">{"@type": "WebSite"}</script>'
            '<style>p { margin: 0 }</style></head>\n'
            '<body><script src="app.js"></script><a href="docs/">docs</a><code>&lt;a onclick="x()"&gt;</code></body></html>\n')
    cdn, foreign = "//cdn.example.com/a.js", "line 3: script src points at another origin: "
    faults = {  # path -> (text of the good page, what replaces it, the one problem the page must then be reported with)
        "no-meta.html": (meta, "", f"no {CSP} meta elements, expected exactly one"),
        "two-metas.html": (meta, meta + meta, f"2 {CSP} meta elements, expected exactly one"),
        "not-first.html": ("<head>", "<head><meta charset='utf-8'>", f"{CSP} meta is not the first element in <head>"),
        "text-before.html": ("<head>", "<head>x", f"{CSP} meta is not the first element in <head>"),
        "default-src.htm": ("default-src 'none'", "default-src 'self'", "policy must set default-src 'none'"),
        "no-object-src.htm": (" object-src 'none';", "", "policy must set object-src 'none'"),
        "no-base-uri.htm": ("; base-uri 'none'", "", "policy must set base-uri 'none'"),
        "handler.html": ("<a ", '<a onclick="go()" ', "line 3: inline event-handler attribute onclick on <a>"),
        "js-url.html": ('"docs/"', '"JavaScript:go()"', "line 3: javascript: URL in href of <a>"),
        "js-url-svg.html": ('<a href="docs/">', '<svg><a xlink:href=" javascript:go()">', "line 3: javascript: URL in xlink:href of <a>"),
        "js-url-form.html": ('<a href="docs/">docs</a>', '<form action="javascript:go()"></form>', "line 3: javascript: URL in action of <form>"),
        "demos/cdn/index.html": ('"app.js"', f'"https:{cdn}"', f"{foreign}https:{cdn}"),
        "demos/relative/index.html": ('"app.js"', f'"{cdn}"', foreign + cdn),
    }
    for kind in ("", "module", "text/javascript", "application/javascript"):
        faults[f"inline-{kind.replace('/', '-') or 'classic'}.html"] = (
            ' src="app.js">', f' type="{kind}">go()', "line 3: inline script that is not a JSON data block")
    for source in ("'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", "*", "https:", "data:", "cdn.example.com"):
        faults[f"script-src-{re.sub(r'[^a-z]+', '-', source).strip('-') or 'wildcard'}.html"] = (
            "'self'", "'self' " + source, "script-src must not contain " + source)
    files = {"site/" + path: good.replace(old, new) for path, (old, new, _) in faults.items()}
    files.update({"site/index.html": good, "clean/index.html": good, "site/demos/app.js": "button.onclick = go;\n"})
    with tempfile.TemporaryDirectory() as tmp:
        for path, text in files.items():
            Path(tmp, path).parent.mkdir(parents=True, exist_ok=True)
            Path(tmp, path).write_text(text, encoding="utf-8")
        Path(tmp, "empty").mkdir()
        output = []
        status = [main([str(Path(tmp, name))], output.append) for name in ("site", "clean", "empty")]
    lines, expected = output[0].splitlines(), sorted(f"{path}: {problem}" for path, (_, _, problem) in faults.items())
    assert sorted(lines) == expected, "\n".join(sorted(set(lines) ^ set(expected)))
    assert status == [1, 0, 1] and output[1].startswith("OK: 1 HTML page"), (status, output[1:])
    print("\n".join("caught  " + line for line in lines))
    print(f"self-test OK: {len(faults)} faulty pages each reported once; the good page passes; a site without HTML fails")
    return 0


def main(argv, emit=print):
    """Check the built site in the directory argv[0], or run the self-test; return the exit status."""
    if argv == ["--self-test"]:
        return self_test()
    if len(argv) != 1 or not Path(argv[0]).is_dir():
        print("usage: check_pages_csp.py <built site directory> | --self-test", file=sys.stderr)
        return 2
    site = Path(argv[0])
    pages = sorted(p for p in site.rglob("*") if p.is_file() and p.suffix.lower() in (".html", ".htm"))
    lines = [f"{page.relative_to(site).as_posix()}: {problem}" for page in pages
             for problem in check_page(page.read_text(encoding="utf-8-sig", errors="replace"))]
    if not pages:
        lines = [f"{site}: no .html or .htm files found"]
    emit("\n".join(lines) if lines else f"OK: {len(pages)} HTML pages checked, each has a strict {CSP} first in <head>")
    return 1 if lines else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
