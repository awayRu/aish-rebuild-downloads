"""Verify the Pages checkout before publishing, including illustrations and direct links."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
ORIGIN = "https://aishr.cc/"
links = {"/release.json": set()}
fragments = set()


def register(source, url):
    parsed = urlsplit(urljoin(ORIGIN + source, url))
    if parsed.hostname != "aishr.cc":
        return
    path = unquote(parsed.path) or "/"
    links.setdefault(path, set()).add(source)
    if parsed.fragment and (path == "/" or path.endswith(".html")):
        fragments.add((source, path.lstrip("/") or "index.html", unquote(parsed.fragment)))


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.canonicals = []
        self.descriptions = []
        self.ids = set()
        self.heading_count = 0

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == "h1":
            self.heading_count += 1
        if element_id := data.get("id"):
            if element_id in self.ids:
                raise ValueError(f"{self.path} contains a duplicate id {element_id}")
            self.ids.add(element_id)
        for relation in ("aria-controls", "aria-describedby", "aria-labelledby", "data-panel"):
            for dest in data.get(relation, "").split():
                fragments.add((self.path, self.path, dest))
        if tag == "link" and data.get("rel") == "canonical":
            self.canonicals.append(data.get("href"))
        if tag == "meta" and data.get("name") == "description":
            self.descriptions.append(data.get("content", ""))
        for name, value in attrs:
            if value and name in ("src", "href"):
                register(self.path, value)
            elif name == "srcset" and value:
                for entry in value.split(","):
                    if entry.strip():
                        register(self.path, entry.split()[0])


def check(folder):
    tracked = set(subprocess.check_output(
        ["git", "ls-files", "-z", "--", "docs"], cwd=ROOT
    ).decode().split("\0"))
    if not {"docs/robots.txt", "docs/sitemap.xml"} <= tracked:
        raise ValueError("Missing discovery files in the release tree")
    if "Sitemap: " + ORIGIN + "sitemap.xml" not in (DOCS / "robots.txt").read_text("utf-8").splitlines():
        raise ValueError("The robots.txt sitemap link is missing")
    locations = [node.text for node in ET.parse(DOCS / "sitemap.xml").iterfind(
        "{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    expected, descriptions, anchors = set(), set(), {}
    for page in DOCS.glob("*.html"):
        if "docs/" + page.name in tracked and not re.fullmatch(r"google[0-9a-f]+\.html|404\.html", page.name):
            parser = Page(page.name)
            parser.feed(page.read_text("utf-8"))
            parser.close()
            anchors[page.name] = parser.ids
            if parser.heading_count != 1:
                raise ValueError(f"{page.name} must contain exactly one h1")
            canonical = ORIGIN + ("" if page.name == "index.html" else page.name)
            if parser.canonicals != [canonical]:
                raise ValueError(f"Incorrect canonical link on {page.name}")
            if len(parser.descriptions) != 1 or not parser.descriptions[0].strip() or parser.descriptions[0] in descriptions:
                raise ValueError(f"Missing or duplicate description on {page.name}")
            descriptions.add(parser.descriptions[0])
            expected.add(canonical)
    # Local search destinations are ordinary URLs in the command list.
    commands = (DOCS / "product.js").read_text("utf-8")
    for dest in re.findall(r'\["[^"\n]+",\s*"(\./[^"\n]*)",', commands):
        register("product.js", dest)
    for origin, target, fragment in sorted(fragments):
        if fragment not in anchors.get(target, set()):
            raise ValueError(f"Missing target {target}#{fragment} used by {origin}")
    if set(locations) != expected or len(locations) != len(expected):
        raise ValueError("The sitemap must match the public pages without account routes or duplicates")
    for path in list(links):
        if path.endswith(".css"):
            stylesheet = DOCS / path.lstrip("/")
            for url in re.findall(r"url\((.*?)\)", stylesheet.read_text("utf-8")):
                register(stylesheet.name, url.strip(" '\""))
    manifest = json.loads((DOCS / "release.json").read_text("utf-8"))
    worker = DOCS / "verify.worker.js"
    if "docs/verify.worker.js" not in tracked or not worker.is_file():
        raise ValueError("Missing local file verification worker")
    if "./verify.worker.js" not in (DOCS / "download.js").read_text("utf8"):
        raise ValueError("Missing worker link in download page script")
    installers = {}
    for platform in ("windows", "android"):
        artifact = manifest[platform]["artifact"]
        url = artifact["url"]
        if not url.startswith(ORIGIN + "downloads/"):
            raise ValueError(f"{platform} must be served from aishr.cc")
        path = urlsplit(url).path
        if not {"index.html", "download.html"} <= links.get(path, set()):
            raise ValueError(f"Missing current {platform} link on landing or download page")
        installers[path] = artifact
    for url, sources in links.items():
        name = url.lstrip("/") or "index.html"
        file = DOCS / name
        if url in installers:
            if folder:
                file = folder / file.name
            with file.open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").hexdigest()
            if digest != installers[url]["sha256"] or file.stat().st_size != installers[url]["size"]:
                raise ValueError(f"Release mismatch for {url}")
        elif "docs/" + name not in tracked or not file.is_file():
            raise ValueError(f"Missing tracked file {url} linked from {sorted(sources)}")
    print(f"Verified {len(links)} local paths, {len(fragments)} anchors and {len(installers)} installer digests")


if __name__ == "__main__":
    check(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
