"""Run from the repo root with python3 tests/portfolio/links.py."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.refs = []
        self.urls = []
        self.feed(path.read_text(encoding="utf8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            assert a["id"] not in self.ids, (self.path, a["id"])
            self.ids.add(a["id"])
        for attr in ("for", "aria-controls", "aria-labelledby", "aria-describedby"):
            self.refs.extend(a.get(attr, "").split())
        self.urls.extend(v for k, v in attrs if k in ("href", "src"))
        if "srcset" in a:
            self.urls.extend(item.split()[0] for item in a["srcset"].split(","))
        if tag == "img":
            assert all(key in a for key in ("alt", "width", "height")), (self.path, a)


paths = [Path(f"{n}.html") for n in ("index", "about", "projects", "resume")]
paths.extend(Path("projects").glob("*.html"))
pages = {p.resolve(): Page(p) for p in paths}
count = 0
for path, page in pages.items():
    assert ("flight" in page.ids) == (path.name == "index.html"), path
    for ref in page.refs:
        assert ref in page.ids, (path, ref)
    for href in page.urls:
        u = urlsplit(href)
        if u.scheme or u.netloc:
            continue
        target = (path.parent / unquote(u.path)).resolve() if u.path else path
        assert target.is_file(), (path, href)
        if u.fragment and target in pages:
            assert unquote(u.fragment) in pages[target].ids, (path, href)
        count += 1
print(f"{len(pages)} pages, {count} internal references checked")
