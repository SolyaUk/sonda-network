"""Compares openapi.json with the files it describes: openapi-check.py [address of the site or a folder of the build]. Needs jsonschema."""
import json, os, sys, urllib.parse, urllib.request
from jsonschema import Draft202012Validator

at = sys.argv[1] if len(sys.argv) > 1 else 'https://sonda.network'
def read(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'SONDA openapi check'}), timeout=60))
doc = read(f'{at}/openapi.json') if at.startswith('http') else json.load(open(os.path.join(at, 'openapi.json')))
bad = done = 0
for path, item in doc['paths'].items():
    call, server = item['get'], item.get('servers', doc['servers'])[0]['url']
    given = {p['name']: p['schema'].get('enum') or [p['example']] for p in call.get('parameters', []) if p['in'] == 'path'}
    asked = urllib.parse.urlencode({p['name']: ','.join(p['example']) if isinstance(p['example'], list) else p['example'] for p in call.get('parameters', []) if p['in'] == 'query' and 'example' in p})
    schema = {**call['responses']['200']['content']['application/json']['schema'], 'components': doc['components']}
    addresses = [path]
    for name, values in given.items():
        addresses = [a.replace('{' + name + '}', v) for a in addresses for v in values]
    for a in addresses:
        try: data = read(server + a + (f'?{asked}' if asked else ''))
        except Exception as e:
            code = getattr(e, 'code', None)
            if code != 404 or 'mainnet-beta' in a or '{cluster}' not in path: bad += 1; print('FAIL', a, code or e)
            continue
        wrong = sorted(Draft202012Validator(schema).iter_errors(data), key=lambda e: list(map(str, e.path)))[:3]
        done += 1; bad += bool(wrong)
        for w in wrong: print('FAIL', a, '/'.join(map(str, w.path))[:80], w.message[:200])
print(f'{len(doc["paths"])} paths, {done} files compared', 'all as described' if not bad else f'{bad} FAILED')
sys.exit(bool(bad))
