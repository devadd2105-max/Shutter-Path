# Regenerates the printable cheat sheets in assets/: python3 tools/build-pdfs.py
import json, os, subprocess, html
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import { SHEETS, EDITING, CHECKLIST } from './js/study.js';
import { GUIDES } from './js/library.js';
console.log(JSON.stringify({ SHEETS, EDITING, CHECKLIST, GUIDES }));
"""]))
e = lambda s: html.escape(s, quote=False)
COL = ['#a8467f', '#565bb5', '#b03a3a', '#33794f', '#b85a22', '#96701c', '#99452c', '#26797a', '#2d73a3', '#4a4dad', '#84407a', '#8d6716']
CSS = """@page{size:A4;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.5pt/1.35 'Source Sans 3','Source Sans Pro',sans-serif;color:#17171a}
section{break-after:page}section:last-child{break-after:auto}
header{background:#161618;color:#efe7d8;border-radius:8px;padding:10px 16px;margin-bottom:10px;border-bottom:6px solid #d25555}
header h1{margin:0;font-size:21pt;font-weight:600}header p{margin:0;opacity:.8}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.card{border-radius:8px;border-top:7px solid var(--g);background:color-mix(in srgb,var(--g) 11%,white);padding:7px 11px;break-inside:avoid}
.card h2{margin:0 0 4px;font-size:12.5pt;color:var(--g)}.card p{margin:4px 0 0}
.row{display:flex;justify-content:space-between;border-left:4px solid var(--g);background:white;border-radius:4px;padding:1px 8px;margin-top:3px}.row b{text-align:right}
ul,ol{margin:0;padding-left:18px}li{margin-bottom:3px}li::marker{color:var(--g);font-weight:700}
.step{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:center;margin-bottom:7px;break-inside:avoid;border-radius:8px;background:color-mix(in srgb,var(--g) 12%,white);padding:7px 10px}
.step i{display:grid;place-content:center;width:30px;height:30px;border-radius:50%;background:var(--g);color:white;font-style:normal;font-weight:700}
.check{list-style:none;padding:0;columns:2}.check li::before{content:'\\2610  ';color:var(--g)}
.scale{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px;margin:7px 0 3px}.scale span{background:var(--g);color:white;border-radius:4px;text-align:center;padding:5px 0;font-weight:700}
.ends{display:flex;justify-content:space-between;gap:12px;font-size:9.5pt}
.tri{margin-bottom:10px;padding:12px 16px}
footer{margin-top:8px;font-size:8.5pt;color:#666;text-align:center}"""
head = lambda t, s: f'<header><h1>{t}</h1><p>{s}</p></header>'
foot = '<footer>Shutterpath · devadd2105-max.github.io/Shutter-Path · Starting points, not rules.</footer>'

scenes = '<section>' + head('Scene settings', 'Twelve places to start, then adjust to the light in front of you.') + '<div class="grid">' + ''.join(
    f'<div class="card" style="--g:{COL[i]}"><h2>{e(n)}</h2><div class="row"><span>Aperture</span><b>{e(a)}</b></div><div class="row"><span>Shutter</span><b>{e(s)}</b></div><div class="row"><span>ISO</span><b>{e(iso)}</b></div><p>{e(t)}</p></div>'
    for i, (n, a, s, iso, t) in enumerate(data['SHEETS'])) + '</div>' + foot + '</section>'

def tri(colour, title, what, values, left, right):
    return f'<div class="card tri" style="--g:{colour}"><h2>{title}</h2><p>{what}</p><div class="scale">' + ''.join(f'<span>{v}</span>' for v in values) + f'</div><div class="ends"><span>◀ {left}</span><span>{right} ▶</span></div></div>'
exposure = '<section>' + head('Exposure triangle', 'Each step along a row halves or doubles the light: one stop.') + \
    tri('#b03a3a', 'Aperture', 'The opening in the lens. A smaller f-number is a bigger opening.', ['f/1.4', 'f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16'], 'More light, shallow depth of field', 'Less light, more in focus') + \
    tri('#2d73a3', 'Shutter speed', 'How long the sensor is exposed.', ['1/15', '1/30', '1/60', '1/125', '1/250', '1/500', '1/1000', '1/2000'], 'More light, more motion blur', 'Less light, motion frozen') + \
    tri('#33794f', 'ISO', 'How much the signal is brightened.', ['100', '200', '400', '800', '1600', '3200', '6400', '12800'], 'Darker, cleaner', 'Brighter, more noise') + \
    '<div class="card" style="--g:#96701c"><h2>Keeping the same brightness</h2><p>If you take one stop of light away with one setting, give one stop back with another. For example, f/4 at 1/250 s is about as bright as f/5.6 at 1/125 s at the same ISO.</p></div>' + foot + '</section>'

G = {g['id']: g for g in data['GUIDES']}
def guide(gid, colour):
    return f'<div class="card" style="--g:{colour}"><h2>{e(G[gid]["title"])}</h2><ul>' + ''.join(f'<li><b>{e(n)}.</b> {e(d)}</li>' for n, d in G[gid]['items']) + '</ul></div>'
composition = '<section>' + head('Composition, light and colour', 'Choices to try, one at a time.') + '<div class="grid">' + guide('framing', '#565bb5') + guide('light', '#b85a22') + guide('colour', '#a8467f') + guide('ethics', '#33794f') + '</div>' + foot + '</section>'

editing = '<section>' + head('Editing order and checklist', 'A calm order for a basic edit, and what to check before you leave.') + ''.join(
    f'<div class="step" style="--g:{COL[i]}"><i>{i + 1}</i><div><b>{e(t)}</b><br>{e(d)}</div></div>' for i, (t, d) in enumerate(data['EDITING'])) + \
    '<div class="card" style="--g:#26797a"><h2>Before you go out</h2><ul class="check">' + ''.join(f'<li>{e(c)}</li>' for c in data['CHECKLIST']) + '</ul></div>' + foot + '</section>'

pages = {'scenes': scenes, 'exposure': exposure, 'composition': composition, 'editing': editing, 'all': scenes + exposure + composition + editing}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None, args=['--no-sandbox'])
    page = browser.new_page()
    for name, body in pages.items():
        page.set_content(f'<!doctype html><meta charset="utf-8"><title>Shutterpath cheat sheet</title><style>{CSS}</style>{body}')
        page.evaluate('document.fonts.ready')
        page.pdf(path=f'assets/cheatsheet-{name}.pdf', prefer_css_page_size=True, print_background=True)
    browser.close()
