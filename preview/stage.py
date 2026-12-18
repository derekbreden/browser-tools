#!/usr/bin/env python3
"""Stage one page of site/ so it can be opened as a private claude.ai artifact on a phone.

    python3 preview/stage.py charge/family-photos /path/to/empty/folder

An artifact serves index.html from its root, runs the page in a sandboxed frame and reloads
it whenever a new version is published. The frame refuses downloads, so a preview holds one
tool: the page, and the styles, scripts and pictures it loads. The staged page differs from
the site's in five ways: it sits at the root with its paths rewritten, links to the site's
other pages are text (and leave the navigation), in the page and in its scripts, it carries no content security policy of
its own, what the person typed is handed to claude.hot so a reload puts it back, and the two
controls the frame refuses (saving a file, printing, a link that holds the numbers) are
hidden, with a line saying where they work.

Prints the staged files as JSON for publishing.
"""
import json
import posixpath
import re
import shutil
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"

SEARCH = {
    "charge/family-photos": (
        "What to charge for a family photo session, worked out from the job as the person tells it: "
        "who is asking and paying, where the job stands, the time it really takes, what people starting "
        "out and photographers in their state publish, what the price pays per hour and week, and the "
        "message, reply or price list to send."
    ),
}

HOT = """<script type="module">
const hot = self.claude?.hot;
if (hot) {
  hot.snapshot(() => ({hash: location.hash, name: document.getElementById('name')?.value || ''}));
  hot.ready(saved => {
    if (!saved) return;
    if (saved.hash && saved.hash !== location.hash) location.hash = saved.hash;
    const name = document.getElementById('name');
    if (name && saved.name) { name.value = saved.name; name.dispatchEvent(new Event('input', {bubbles: true})); }
  });
}
</script>
"""

REFUSED = """<style>#save-list,#copy-link,#print-invoice{display:none}</style>
"""
LINK_NOTE = "Nothing you type is sent anywhere. This job is kept in this browser, so it is here when you come back. The link takes it to another phone or computer."
LINK_NOTE_HERE = "Nothing you type is sent anywhere. This job is kept in this browser, so it is here when you come back. On the site a link also takes it to another phone, the price list saves as a file and the invoice prints. This preview cannot do those three."


def stage(page, out):
    out = Path(out)
    if out.exists() and any(out.iterdir()):
        sys.exit(f"{out} is not empty")
    out.mkdir(parents=True, exist_ok=True)
    loads = set()

    def from_root(url):
        path = posixpath.normpath(posixpath.join(page, url))
        return "index.html" if path == f"{page}/index.html" else path

    def loaded(m):
        attr, url, rest = m.group(1), m.group(2), m.group(3) or ""
        if re.match(r"[a-z][a-z0-9+.-]*:|//", url):
            return m.group(0)
        path = from_root(url)
        if not path.endswith(".html"):
            loads.add(path)
        return f'{attr}="{path}{rest}"'

    def other_page(m):
        before, url, after, inner = m.group(1), m.group(2), m.group(3), m.group(4)
        if re.match(r"[a-z][a-z0-9+.-]*:|//|#", url) or url == "index.html":
            return m.group(0)
        return f"<span{before}{after}>{inner}</span>"

    html = (SITE / page / "index.html").read_text()
    html = re.sub(r'\b(href|src)="([^"#]+)(#[^"]*)?"', loaded, html)
    html = re.sub(r"(<nav\b.*?</nav>)", lambda n: re.sub(r'\s*<a\b[^>]*\bhref="(?!index\.html")[^"]*\.html"[^>]*>.*?</a>', "", n.group(1), flags=re.S), html, flags=re.S)
    html = re.sub(r'<a\b([^>]*?)\s*\bhref="([^"]+\.html)"([^>]*)>(.*?)</a>', other_page, html, flags=re.S)
    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?', "", html)
    if page in SEARCH:
        html = html.replace("</title>", f'</title>\n<meta name="claude:search" content="{SEARCH[page]}">', 1)
    html = html.replace("</head>", REFUSED + "</head>", 1)
    html = html.replace(LINK_NOTE, LINK_NOTE_HERE)
    html = html.replace("</body>", HOT + "</body>", 1)
    (out / "index.html").write_text(html)
    for path in sorted(loads):
        dest = out / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        if path.endswith(".js"):
            # A link a script makes to another page of the site has nowhere to go in a preview.
            dest.write_text(re.sub(r"'(?:\.\./)+[\w-]+/index\.html'", "null", (SITE / path).read_text()))
        else:
            shutil.copyfile(SITE / path, dest)

    files = [{"as": f.relative_to(out).as_posix(), "path": str(f)} for f in sorted(out.rglob("*")) if f.is_file()]
    print(json.dumps(files, indent=1))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    stage(sys.argv[1].strip("/"), sys.argv[2])
