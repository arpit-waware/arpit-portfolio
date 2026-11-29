
import re
from pathlib import Path

source = Path("portfolio-full.html")

if not source.exists():
    raise FileNotFoundError("portfolio-full.html not found!")

html = source.read_text(encoding="utf-8")

# Extract all CSS blocks
css_blocks = re.findall(
    r"<style\b[^>]*>(.*?)</style>",
    html,
    flags=re.I | re.S
)

css = "\n\n".join(css_blocks)

# Extract the executable JavaScript, not the JSON config
js_match = re.search(
    r"<script(?![^>]*type=['\"]application/json['\"])[^>]*>(.*?)</script>",
    html,
    flags=re.I | re.S
)

if not js_match:
    raise ValueError("JavaScript block not found!")

js = js_match.group(1)

# Replace CSS blocks with external stylesheet
html = re.sub(
    r"<style\b[^>]*>.*?</style>",
    "",
    html,
    flags=re.I | re.S
)

html = html.replace(
    "</head>",
    '    <link rel="stylesheet" href="style.css">\n</head>'
)

# Replace inline JavaScript with external script
html = re.sub(
    r"<script(?![^>]*type=['\"]application/json['\"])[^>]*>.*?</script>",
    '<script src="script.js" defer></script>',
    html,
    count=1,
    flags=re.I | re.S
)

Path("index.html").write_text(html, encoding="utf-8")
Path("style.css").write_text(css, encoding="utf-8")
Path("script.js").write_text(js, encoding="utf-8")

print("Successfully separated your portfolio!")
print("Created: index.html")
print("Created: style.css")
print("Created: script.js")
