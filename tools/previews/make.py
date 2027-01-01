"""Draws the pictures that links to the pages show in posts and chats: public/og/<page>.jpg.

    pip install playwright pillow && playwright install chromium
    python3 tools/previews/make.py [page ...]

Fresh shapes come from data.sonda.network; SAMPLES=<folder> takes saved files instead.
"""
import io, mimetypes, os, re, sys, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE)); OUT = os.environ.get('OUT', f'{REPO}/public/og')
PAGES = sys.argv[1:] or ['where', 'datacenters', 'history', 'validators', 'methodology', 'validator', 'datacenter', 'outages', 'endpoints', 'jito-stake-pool', 'xshin', 'sol-strategies', 'jpool', 'sfdp', 'embed', 'upgrades', 'roadmap', 'inflation-cut', 'validator-location', 'post-quantum', 'jagpool', 'compare', 'staking-rewards', 'zero-commission', 'unstake', 'decentralization', 'clients', 'missed-votes', 'who-hears-whom', 'map', 'data', 'api', 'mcp', 'join', 'solana-validators-2026', 'week', 'validator-earnings', 'best-days', 'moving', 'what-if', 'maintenance', 'alerts', 'spare-server', 'departures', 'in']

def data(name):
    """mainnet-beta_validators.json, epochs_mainnet-beta_trends.json"""
    if os.environ.get('SAMPLES'): return open(f"{os.environ['SAMPLES']}/{name}", 'rb').read()
    path = name.replace('epochs_', 'epochs/').replace('_', '/', 1) if name.startswith('epochs_') else 'current/' + name.replace('_', '/', 1)
    path = re.sub(r'/(weeks|series|providers|timeline)_', r'/\1/', path)
    return urllib.request.urlopen(urllib.request.Request(f'https://data.sonda.network/{path}', headers={'User-Agent': 'Mozilla/5.0 (SONDA previews)'}), timeout=60).read()

def serve(route):
    p = re.sub(r'^https://previews\.local', '', route.request.url).split('?')[0]; f = None
    if p.startswith('/data/') and not p.endswith('.js'): return route.fulfill(status=200, body=data(p[6:]), content_type='application/json')
    if p == '/': f = f'{HERE}/card.html'
    elif p.startswith(('/lib/', '/data/')): f = f'{REPO}/src{p}'
    elif p == '/logo': f = f'{REPO}/public/logo-500.png'
    elif p.startswith('/pools/'): f = f'{REPO}/public{p}'
    elif p.startswith('/flags/'):
        # FLAGS=<folder with de.svg, jp.svg ...> takes them from there
        f = f"{os.environ['FLAGS']}/{p[7:9]}.svg" if os.environ.get('FLAGS') else None
        if not f: return route.fulfill(status=200, body=urllib.request.urlopen(urllib.request.Request(f'https://flagcdn.com/w160/{p[7:9]}.png', headers={'User-Agent': 'Mozilla/5.0 (SONDA previews)'}), timeout=60).read(), content_type='image/png')
    elif p.startswith('/font/'): f = f'{REPO}/node_modules/@fontsource-variable/{p[6:]}/files/{p[6:]}-latin-wght-normal.woff2'
    if not f or not os.path.exists(f): return route.abort()
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type='text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream')

os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={'width': 1200, 'height': 630})
    page.route('**/*', serve); page.on('pageerror', lambda e: print('error:', e))
    # 'in' is a page for each of the places in src/data/places.js
    places = re.findall(r"'([A-Z]{2})'", open(f'{REPO}/src/data/places.js').read()); page.goto('https://previews.local/?p=where')
    slugs = page.evaluate("async (list) => { const { placePath } = await import('/lib/countries.js'); return list.map(cc => placePath(cc).slice(1, -1)); }", places)
    for name, query in [x for n in PAGES for x in ([(s, f'in&cc={cc}') for s, cc in zip(slugs, places)] if n == 'in' else [(n, n)])]:
        page.goto(f'https://previews.local/?p={query}'); page.wait_for_function('window.READY', timeout=60000); page.wait_for_timeout(150)
        os.makedirs(os.path.dirname(f'{OUT}/{name}.jpg'), exist_ok=True)
        Image.open(io.BytesIO(page.screenshot())).convert('RGB').save(f'{OUT}/{name}.jpg', quality=88, subsampling=0, optimize=True, progressive=True)
        # a small one for the page of what is new
        if name == 'jagpool' or (name.startswith('in/') and name != 'in/germany'): print(f'{name}.jpg'); continue
        os.makedirs(os.path.dirname(f'{OUT}/small/{name}.webp'), exist_ok=True); Image.open(f'{OUT}/{name}.jpg').resize((480, 252), Image.LANCZOS).save(f'{OUT}/small/{name}.webp', quality=82, method=6)
        print(f'{name}.jpg', os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')
