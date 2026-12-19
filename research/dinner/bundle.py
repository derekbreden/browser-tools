"""Build the single-file planner to keep a working copy with saved plans."""
import base64
import re
from pathlib import Path

home = Path(__file__).parent

def inline(match):
    file = home / match.group(1)
    content = file.read_text()
    if file.name == "turkey.js":
        drawing = base64.b64encode((home / "platter.svg").read_bytes()).decode()
        content = content.replace('src="platter.svg"', f'src="data:image/svg+xml;base64,{drawing}"')
    tag = "style" if file.suffix == ".css" else "script"
    return f"<{tag}>\n{content}</{tag}>"

page = (home / "planner.html").read_text()
page = re.sub(r'<(?:link rel="stylesheet" href|script src)="([\w.]+)">(?:</script>)?', inline, page)
temp = home / "index.tmp"
temp.write_text(page)
temp.replace(home / "index.html")
