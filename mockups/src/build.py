"""Inline css, fonts, data and scripts so each mockup is one portable file. Run: python3 mockups/src/build.py"""
import base64, pathlib, re
src = pathlib.Path(__file__).parent; a = src / 'assets'
css = re.sub(r'url\((.+?)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((a / m[1]).read_bytes()).decode() + ')', (a / 'base.css').read_text())
for f in src.glob('*.html'):
    h = f.read_text().replace('<link rel="stylesheet" href="assets/base.css">', '<style>' + css + '</style>')
    h = re.sub(r'<script src="assets/(.+?)"></script>', lambda m: '<script>' + (a / m[1]).read_text().replace('</script', '<\\/script') + '</script>', h)
    (src.parent / f.name).write_text(h)
