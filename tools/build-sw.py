# Regenerates sw.js after files change: python3 tools/build-sw.py
import glob, json, hashlib, os
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
files = ['index.html', 'manifest.webmanifest', 'css/style.css'] + sorted(glob.glob('js/**/*.js', recursive=True)) + sorted(glob.glob('fonts/*')) + sorted(glob.glob('assets/*'))
v = hashlib.sha1(b''.join(open(f, 'rb').read() for f in files)).hexdigest()[:8]
open('sw.js', 'w').write(f"""const CACHE = 'shutterpath-{v}', FILES = {json.dumps(['./'] + files)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, {{ cache: 'reload' }})))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('shutterpath-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
// network first, revalidating, so a new release is never mixed with old files; the cache covers being offline
self.addEventListener('fetch', (e) => {{ if (e.request.method === 'GET' && e.request.url.startsWith(self.location.origin)) e.respondWith(fetch(e.request, {{ cache: 'no-cache' }}).catch(() => caches.match(e.request, {{ ignoreSearch: true }}))); }});
""")
