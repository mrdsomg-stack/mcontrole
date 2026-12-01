from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.code = ''
        self.scripts = []
    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self.active = 'src' not in dict(attrs)
            self.code = ''
    def handle_data(self, text):
        if self.active:
            self.code += text
    def handle_endtag(self, tag):
        if tag == 'script' and self.active:
            self.scripts.append(self.code)
            self.active = False

root = Path(__file__).resolve().parents[1]
p = Scripts()
p.feed((root / 'index.html').read_text())
with tempfile.TemporaryDirectory() as temp:
    for i, code in enumerate(p.scripts):
        f = Path(temp) / ('script-%d.js' % i)
        f.write_text(code)
        subprocess.run(['node', '--check', str(f)], check=True)
print('Inline scripts checked:', len(p.scripts))
