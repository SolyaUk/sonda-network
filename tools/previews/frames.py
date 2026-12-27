"""Pictures of the cards that other sites may show (src/data/frames.js): public/og/frames/<name>.webp, 480 x 270.

    npx astro build && python3 tools/previews/frames.py [name ...]

Opens every card as another site would, from the built site in dist/ (DIST=<folder>), and keeps its top.
Fresh figures come from data.sonda.network; SAMPLES=<folder> takes saved files instead.
"""
import io, mimetypes, os, re, sys, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); DIST = os.environ.get('DIST', f'{REPO}/dist'); OUT = f'{REPO}/public/og/frames'; SAMPLES = os.environ.get('SAMPLES')
CARDS = re.findall(r"'(/[^'#]*)#([a-z0-9-]+)': \{", open(f'{REPO}/src/data/frames.js').read())

def data(path):
    if SAMPLES: return open(f"{SAMPLES}/{path.replace('current/', '').replace('/', '_')}", 'rb').read()
    return urllib.request.urlopen(urllib.request.Request(f'https://data.sonda.network/{path}', headers={'User-Agent': 'Mozilla/5.0 (SONDA previews)'}), timeout=60).read()

def serve(route):
    host, path = re.match(r'https?://([^/]+)/([^?#]*)', route.request.url).groups()
    try:
        if host == 'data.sonda.network': return route.fulfill(status=200, body=data(path), content_type=mimetypes.guess_type(path)[0] or 'application/json', headers={'access-control-allow-origin': '*'})
        if host == 'sonda.network':
            f = f"{DIST}/{path.removeprefix('frame/')}"; f = f'{f}/index.html' if os.path.isdir(f) else f
            return route.fulfill(status=200, body=open(f, 'rb').read(), content_type='text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream')
    except OSError: return route.fulfill(status=404, body='')
    route.abort()

os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={'width': 960, 'height': 540}); page.route('**/*', serve)
    for at, card in CARDS:
        name = at.strip('/') or 'home'; name = name if name == card else f'{name}-{card}'
        if sys.argv[1:] and name not in sys.argv[1:]: continue
        page.goto(f'https://sonda.network/frame{at}?card={card}&theme=dark'); page.wait_for_function("(document.querySelector('.is-framed')?.offsetHeight || 0) > 200", timeout=30000); page.evaluate("document.documentElement.style.background = '#09090f'"); page.wait_for_timeout(1500)
        Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((480, 270), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=84, method=6); print(f'{name}.webp', os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
