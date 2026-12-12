"""Verify the Pages checkout before publishing, including illustrations and direct links."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
ORIGIN = "https://aishr.cc/"
links = {"/release.json": set()}


def register(source, url):
    parsed = urlsplit(urljoin(ORIGIN + source, url))
    if parsed.hostname != "aishr.cc":
        return
    path = unquote(parsed.path) or "/"
    links.setdefault(path, set()).add(source)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path

    def handle_starttag(self, tag, attrs):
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
    for page in DOCS.glob("*.html"):
        if "docs/" + page.name in tracked:
            parser = Page(page.name)
            parser.feed(page.read_text("utf-8"))
            parser.close()
    for path in list(links):
        if path.endswith(".css"):
            stylesheet = DOCS / path.lstrip("/")
            for url in re.findall(r"url\((.*?)\)", stylesheet.read_text("utf-8")):
                register(stylesheet.name, url.strip(" '\""))
    manifest = json.loads((DOCS / "release.json").read_text("utf-8"))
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
    print(f"Verified {len(links)} local paths and {len(installers)} installer digests")


if __name__ == "__main__":
    check(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
