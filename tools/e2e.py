# End-to-end run: python3 tools/e2e.py (needs Playwright). Serves the folder and plays the app.
import subprocess, time, json, sys, os

# headings are drawn in capitals, so compare text without caring about case
from playwright.sync_api import Page as _P, Locator as _L, ElementHandle as _E
class _CI(str):
    def __contains__(self, x): return str.__contains__(self.lower(), x.lower()) if isinstance(x, str) else False
_oi = _P.inner_text; _P.inner_text = lambda self, *a, **k: _CI(_oi(self, *a, **k))
_oe = _E.inner_text; _E.inner_text = lambda self, *a, **k: _CI(_oe(self, *a, **k))
_ol = _L.inner_text; _L.inner_text = lambda self, *a, **k: _CI(_ol(self, *a, **k))
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(['python3', '-m', 'http.server', '8765'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
errors = []

# plays whatever is on screen by looking up the right answer in the course content
SOLVE = r"""async () => {
  const { LESSON_LIST } = await import('/js/content.js');
  const { SHUTTERS, APERTURES, ISOS, KELVINS, GOALS, START } = await import('/js/sims.js');
  const all = LESSON_LIST.flatMap(l => l.ex), q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  if (q('.teach')) { q('#go').click(); return 'info'; }
  const head = q('.q').textContent, text = head === 'True or false?' ? q('.statement').textContent : head;
  const ex = all.find(e => e.q === text); if (!ex) throw new Error('unknown ' + text);
  const click = t => qa('.choice,.chip').find(b => b.textContent === t && !b.disabled).click();
  if (ex.t === 'mc') click(ex.a); else if (ex.t === 'tf') click(ex.a ? 'True' : 'False');
  else if (ex.t === 'order') ex.items.forEach(t => qa('.bank .chip').find(b => b.textContent === t).click());
  else if (ex.t === 'match') for (const [a, b] of ex.pairs) { click(a); click(b); }
  else if (ex.t === 'pick') { const { PICS } = await import('/js/sims.js'); const n = h => { const d = document.createElement('div'); d.innerHTML = h; return d.innerHTML; }; qa('.choice').find(b => b.innerHTML === n(PICS[ex.a])).click(); }
  else if (ex.t === 'tap') { const b = q('.tapbox'), r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent('click', { clientX: r.left + r.width/3, clientY: r.top + r.height/3 })); }
  else if (ex.t === 'sim') {
    const g = GOALS[ex.goal], base = { ...START, ...(ex.goal === 'wb' ? { k: 6 } : {}) }, n = { s: SHUTTERS.length, a: APERTURES.length, i: ISOS.length, k: KELVINS.length };
    let sol; const rec = (v, cs) => { if (sol) return; if (!cs.length) { if (g.test(v)) sol = v; return; } for (let i = 0; i < n[cs[0]]; i++) rec({ ...v, [cs[0]]: i }, cs.slice(1)); }; rec(base, g.controls);
    for (const c of g.controls) { const el = q(`[data-c="${c}"]`); el.value = sol[c]; el.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  q('#go').click();
  if (!q('.fb.good')) throw new Error('marked wrong: ' + text);
  q('#go').click(); return ex.t;
}"""

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    U = 'http://localhost:8765/'
    pg.goto(U); pg.wait_for_selector('.entry'); pg.screenshot(path=f'{OUT}/0-login.png', full_page=True)
    pg.fill('#name', 'Sam'); pg.fill('#pass', '123'); pg.click('[type=submit]'); pg.wait_for_function("document.querySelector('.error').textContent.length > 0")
    pg.fill('#pass', 'lens-cap-9'); pg.click('[type=submit]'); pg.wait_for_selector('.feature'); pg.screenshot(path=f'{OUT}/0-today-new.png', full_page=True)
    # the plan form personalises the dashboard
    pg.select_option('[name=level]', 'some'); pg.select_option('[name=minutes]', '120'); pg.locator('.pill', has_text='macro').click(); pg.click('.prefs button'); pg.wait_for_function("!document.querySelector('.setup')")
    t = pg.inner_text('#view'); assert 'Module 03' in t.replace('MODULE', 'Module') and '/12' in t, t[:600]
    assert len(pg.query_selector_all('.swatches li')) == 4 and len(pg.query_selector_all('.tabbar .tab')) == 3 and pg.evaluate('document.querySelector(".brand img").naturalWidth') > 0
    pg.click('[data-tab=discover]'); first = pg.inner_text('#fact'); pg.click('#nextfact'); assert pg.inner_text('#fact') != first
    pg.goto(U + '#path'); pg.wait_for_selector('.chapter'); assert len(pg.query_selector_all('.chapter')) == 7; pg.screenshot(path=f'{OUT}/1-journey.png')
    # studio: playground, a challenge, calculators
    pg.goto(U + '#studio'); pg.wait_for_selector('.sim'); assert len(pg.query_selector_all('.ctl')) == 4; pg.screenshot(path=f'{OUT}/s-playground.png', full_page=True)
    pg.goto(U + '#studio/challenges/freeze'); pg.wait_for_selector('.sim'); assert 'Not yet' in pg.inner_text('.verdict')
    pg.eval_on_selector('[data-c=s]', "e => { e.value = 2; e.dispatchEvent(new Event('input', {bubbles:true})) }"); pg.eval_on_selector('[data-c=i]', "e => { e.value = 5; e.dispatchEvent(new Event('input', {bubbles:true})) }")
    assert 'You have it' in pg.inner_text('.verdict'), pg.inner_text('.verdict')
    pg.goto(U + '#studio/calculators'); pg.wait_for_selector('.readout dd'); pg.fill('[name=d]', '3'); assert '2.73 m' in pg.inner_text('.readout'); pg.screenshot(path=f'{OUT}/s-calc.png', full_page=True)
    pg.fill('[name=d]', '0'); assert 'Check the numbers' in pg.inner_text('.readout')
    pg.goto(U + '#studio/checklist'); pg.wait_for_selector('.tick input')
    for c in pg.query_selector_all('.tick input'): c.check()
    assert 'All set' in pg.inner_text('.verdict')
    # the logo opens the founder page
    pg.goto(U); pg.wait_for_selector('.feature'); pg.click('.brand'); pg.wait_for_selector('.founder'); assert 'deva' in pg.inner_text('.founder h1').lower(); pg.screenshot(path=f'{OUT}/f-founder.png', full_page=True)
    # streak, notifications and the daily journal
    pg.goto(U); pg.wait_for_selector('[data-tab=discover]'); pg.click('[data-tab=discover]'); pg.wait_for_selector('.potd'); assert pg.inner_text('#streakchip').strip() == '0' and int(pg.inner_text('#badge')) >= 2
    assert len(pg.query_selector_all('.headlines article')) == 3
    pg.goto(U + '#inbox'); pg.wait_for_selector('.notices li'); pg.screenshot(path=f'{OUT}/n-inbox.png', full_page=True)
    with pg.expect_download() as d: pg.click('#ics')
    d.value.save_as(f'{OUT}/r.ics'); ics = open(f'{OUT}/r.ics', newline='').read(); assert 'RRULE:FREQ=DAILY' in ics and 'T190000' in ics and '\r\n' in ics
    pg.click('#allread'); pg.wait_for_function("document.querySelector('#badge').hidden")
    pg.reload(); pg.wait_for_selector('.notices li.read'); assert not pg.is_visible('#badge'), 'read state persists'
    pg.goto(U + '#streak'); pg.wait_for_selector('.calendar'); title = pg.inner_text('.calhead h2'); assert pg.is_disabled('#next'); pg.click('#prev'); assert pg.inner_text('.calhead h2') != title; pg.screenshot(path=f'{OUT}/n-streak.png', full_page=True)
    # the live picture: a stubbed feed (success) and a failing one
    import base64 as b64
    png = b64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
    feed = {'image': {'thumbnail': {'source': 'https://upload.wikimedia.org/x.png'}, 'file_page': 'https://commons.wikimedia.org/wiki/File:X.png', 'artist': {'text': '<b>Test Artist</b>'}, 'license': {'type': 'CC BY-SA 4.0', 'url': 'https://creativecommons.org/licenses/by-sa/4.0'}, 'description': {'text': 'A test lake'}}}
    pg.route('**/upload.wikimedia.org/**', lambda r: r.fulfill(body=png, content_type='image/png'))
    pg.route('**/api.wikimedia.org/**', lambda r: r.fulfill(status=500, body=''))
    pg.goto(U + '#daily'); pg.wait_for_function("document.querySelector('#live')?.textContent.includes('could not be loaded')")
    pg.unroute('**/api.wikimedia.org/**'); pg.route('**/api.wikimedia.org/**', lambda r: r.fulfill(body=json.dumps(feed), content_type='application/json', headers={'access-control-allow-origin': '*'}))
    pg.reload(); pg.wait_for_selector('#live img'); t = pg.inner_text('#live'); assert 'Test Artist' in t and 'CC BY-SA 4.0' in t and 'A test lake' in t
    pg.screenshot(path=f'{OUT}/n-daily.png', full_page=True)
    pg.goto(U + '#daily/archive'); pg.wait_for_selector('.archive article'); assert len(pg.query_selector_all('.archive article')) == 12
    pg.goto(U + '#daily/news'); pg.wait_for_selector('.newslist article'); assert len(pg.query_selector_all('.newslist article')) == 6
    # library sections
    for tab, sel in [('guides', '.shelf a'), ('guides/light', '.entries dt'), ('ideas', '.project'), ('glossary', '.entries dt'), ('history', '.timeline li'), ('facts', '.facts article'), ('sheets', '.cheats article'), ('editing', '.index li'), ('masters', '.masters .master'), ('colour', '.themes .palette'), ('credits', '.plain li')]:
        pg.goto(U + '#library/' + tab); pg.wait_for_selector(sel); pg.screenshot(path=f"{OUT}/l-{tab.replace('/', '-')}.png")
    pg.goto(U + '#library/masters'); pg.wait_for_selector('.master'); assert len(pg.query_selector_all('.master')) == 9 and len(pg.query_selector_all('.legend li')) == 4
    assert len(pg.query_selector_all('.master figure')) == 9 and len(pg.query_selector_all('.master .tag')) == 5 and 'lived 95 years' in pg.inner_text('.masters')
    pg.screenshot(path=f'{OUT}/l-masters-full.png', full_page=True)
    pg.set_viewport_size({'width': 1280, 'height': 850}); pg.screenshot(path=f'{OUT}/l-masters-wide.png', full_page=True); pg.set_viewport_size({'width': 390, 'height': 844})
    pg.goto(U + '#library/colour'); pg.wait_for_selector('.palette'); assert len(pg.query_selector_all('.palette')) == 12 and len(pg.query_selector_all('.pair figure')) == 24
    pg.locator('.palette button').first.click(); pg.wait_for_selector('dialog[open] figure'); assert len(pg.query_selector_all('dialog[open] figure')) == 5; pg.screenshot(path=f'{OUT}/l-theme-open.png'); pg.click('dialog[open] button'); pg.wait_for_selector('dialog', state='detached')
    pg.goto(U + '#library/history'); pg.wait_for_selector('.timeline li'); assert len(pg.query_selector_all('.timeline li')) == 14
    pg.goto(U + '#library/ideas'); pg.wait_for_selector('.project'); assert len(pg.query_selector_all('.project')) == 16 and len(pg.query_selector_all('.level')) == 3 and len(pg.query_selector_all('.project ol li')) == 64
    pg.goto(U + '#library/sheets'); pg.wait_for_selector('.downloads a'); assert len(pg.query_selector_all('.downloads a')) == 5
    with pg.expect_download() as d: pg.locator('.downloads a').first.click()
    d.value.save_as(f'{OUT}/all.pdf'); assert open(f'{OUT}/all.pdf', 'rb').read(5) == b'%PDF-'
    pg.set_viewport_size({'width': 1280, 'height': 850})
    for t, sel in [('colour', '.palette'), ('history', '.timeline li'), ('ideas', '.project'), ('sheets', '.cheats article')]:
        pg.goto(U + '#library/' + t); pg.wait_for_selector(sel); pg.screenshot(path=f'{OUT}/w-{t}.png', full_page=True)
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.goto(U + '#library/glossary'); pg.fill('#term', 'zzzz'); assert 'No term' in pg.inner_text('#count'); pg.fill('#term', 'aperture'); assert pg.query_selector('.entries dt')
    ids = pg.evaluate("async () => (await import('/js/content.js')).LESSON_LIST.map(l => l.id)")
    kinds, shot = set(), set()
    for lid in ids:
        pg.goto(U + '#lesson/' + lid); pg.wait_for_selector('.player')
        while pg.query_selector('.player'):
            k = pg.evaluate("document.querySelector('.sim')?'sim':document.querySelector('.pics')?'pick':document.querySelector('.match')?'match':null")
            if k and k not in shot: shot.add(k); pg.screenshot(path=f'{OUT}/2-{k}.png')
            kinds.add(pg.evaluate(SOLVE))
        assert 'Lesson complete' in pg.inner_text('#view'), lid
    print('lessons', len(ids), 'kinds', sorted(kinds))
    pg.goto(U + '#streak'); pg.wait_for_selector('.calendar'); assert pg.inner_text('#streakchip').strip() == '1' and pg.query_selector('.day.on.today')
    pg.screenshot(path=f'{OUT}/n-streak-done.png', full_page=True)
    # a wrong answer is explained and comes back for revision
    pg.goto(U + '#lesson/u1l1'); pg.wait_for_selector('.teach'); pg.click('#go'); pg.locator('.choice', has_text='The lens').first.click(); pg.click('#go')
    assert pg.query_selector('.fb.bad'); pg.screenshot(path=f'{OUT}/3-wrong.png')
    pg.goto(U); pg.wait_for_selector('.feature'); assert 'you missed' in pg.inner_text('#view')
    # test photos drawn in the page, saved as JPEG
    data = pg.evaluate("""async () => { const { landscape } = await import('/js/focal/scenes.js'); const s = landscape({w:900,h:600}); const c = document.createElement('canvas'); c.width=s.w; c.height=s.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.data), s.w, s.h),0,0); return c.toDataURL('image/jpeg',0.92).split(',')[1]; }""")
    import base64; open(f'{OUT}/photo.jpg', 'wb').write(base64.b64decode(data))
    pg.goto(U + '#assign/u1'); pg.wait_for_selector('.slot')
    pg.click('#submit'); assert 'Add your photo' in pg.inner_text('#why')
    pg.set_input_files('.slot input', f'{OUT}/photo.jpg'); pg.wait_for_selector('.slot img'); pg.fill('#myname', 'Sam')
    for c in pg.query_selector_all('[data-self]'): c.check()
    with pg.expect_download() as d: pg.click('#export')
    d.value.save_as(f'{OUT}/sub.json'); pg.screenshot(path=f'{OUT}/4-assign.png', full_page=True)
    pg.goto(U + '#instructor'); pg.set_input_files('#subs', f'{OUT}/sub.json'); pg.wait_for_selector('.sub')
    pg.fill('.sub textarea', 'Crisp focus. Next, try a lower angle.'); pg.fill('.who', 'Ms Lee')
    with pg.expect_download() as d: pg.click('[data-v="pass"]')
    d.value.save_as(f'{OUT}/fb.json'); pg.screenshot(path=f'{OUT}/5-instructor.png', full_page=True)
    pg.goto(U + '#assign/u1'); pg.set_input_files('#fbfile', f'{OUT}/fb.json'); pg.wait_for_selector('.fbcard'); assert 'Ms Lee: Passed' in pg.inner_text('.fbcard')
    pg.goto(U + '#gallery'); pg.wait_for_selector('.frame'); pg.click('.frame'); pg.wait_for_selector('dialog[open]'); pg.screenshot(path=f'{OUT}/7-gallery.png'); pg.click('dialog button')
    pg.reload(); pg.wait_for_selector('.frame'), 'progress persists'
    pg.goto(U); pg.click('[data-tab=create]'); pg.wait_for_selector('.deck .answers button')
    assert len(pg.query_selector_all('.ring')) == 5 and len(pg.query_selector_all('.heat button')) == 84 and len(pg.query_selector_all('.awards li')) == 7
    pg.locator('[data-hex]').nth(0).click(); pg.locator('[data-hex]').nth(1).click(); assert pg.locator('.quests li').nth(2).get_attribute('class') == 'ok'
    term = pg.inner_text('.quiz .term'); right = pg.evaluate("async (t) => (await import('/js/library.js')).GLOSSARY.find(([w]) => t.includes('\u201c' + w + '\u201d'))[1]", term)
    pg.locator('.answers button', has_text=right).first.click(); assert pg.inner_text('.quiz .result') == 'Correct!' and pg.locator('.quests li').nth(1).get_attribute('class') == 'ok'
    pg.click('[data-next]'); assert pg.inner_text('.quiz .term') != term
    pg.click('[data-roll]'); assert len(pg.query_selector_all('.dice dd')) == 3
    pg.evaluate("document.querySelector('.deck details.more').open = true"); pg.fill('#when', '0'); assert '1820s' in pg.inner_text('.then'); pg.fill('#when', '12'); assert '1975' in pg.inner_text('.then')
    pg.locator('.heat button:not([disabled])').last.click(); assert 'XP' in pg.inner_text('.daynote') or 'no practice' in pg.inner_text('.daynote')
    pg.reload(); pg.wait_for_selector('[data-tab=create]'); pg.click('[data-tab=create]'); pg.wait_for_selector('.deck .answers button'); assert pg.locator('[data-hex]').nth(0).get_attribute('aria-pressed') == 'true', 'hunt saved'
    pg.screenshot(path=f'{OUT}/8-today.png', full_page=True)
    pg.set_viewport_size({'width': 1280, 'height': 850}); pg.screenshot(path=f'{OUT}/9-today-wide.png', full_page=True); pg.set_viewport_size({'width': 390, 'height': 844})
    # studio tools
    pg.goto(U + '#studio/lab'); pg.wait_for_selector('[data-sample]'); pg.set_input_files('.picker input', f'{OUT}/photo.jpg'); pg.wait_for_selector('.histo i')
    assert len(pg.query_selector_all('.histo i')) == 64 and len(pg.query_selector_all('.mains li')) >= 1; pg.screenshot(path=f'{OUT}/s-lab.png', full_page=True)
    pg.goto(U + '#studio/edit'); pg.wait_for_selector('.stage canvas')  # the photo carries over
    grab = "document.querySelector('.stage canvas').toDataURL()"
    before = pg.evaluate(grab); pg.fill('[data-k="exposure"]', '1.5'); pg.wait_for_function(f"(b) => {grab} !== b", arg=before)
    with pg.expect_download() as d: pg.click('[data-save]')
    d.value.save_as(f'{OUT}/edit.jpg'); assert open(f'{OUT}/edit.jpg', 'rb').read(2) == b'\xff\xd8'; pg.screenshot(path=f'{OUT}/s-edit.png', full_page=True)
    pg.goto(U + '#studio/crop'); pg.wait_for_selector('.stage canvas'); pg.select_option('[data-ratio]', '1'); size = pg.evaluate("(() => { const c = document.querySelector('.stage canvas'); return [c.width, c.height]; })()"); assert size[0] == size[1], size
    pg.fill('[data-zoom]', '200'); pg.locator('.stage canvas').scroll_into_view_if_needed(); box = pg.locator('.stage canvas').bounding_box(); pg.mouse.move(box['x'] + 100, box['y'] + 220); pg.mouse.down(); pg.mouse.move(box['x'] + 160, box['y'] + 220); pg.mouse.up(); assert float(pg.input_value('[data-x]')) < 50
    pg.screenshot(path=f'{OUT}/s-crop.png', full_page=True)
    pg.goto(U + '#studio/guess'); pg.wait_for_selector('.game .answers button')
    for _ in range(15):
        pg.locator('.game .answers button').first.click(); assert pg.inner_text('.game .result'); pg.click('.game [data-next]')
    pg.screenshot(path=f'{OUT}/s-guess.png', full_page=True)
    pg.goto(U + '#studio/journal'); pg.wait_for_selector('.entryform'); pg.fill('[name=where]', 'East Coast <Park>'); pg.fill('[name=tried]', 'Panning'); pg.click('.entryform button')
    assert 'East Coast <Park>' in pg.inner_text('.notes'); pg.reload(); pg.wait_for_selector('.notes h3'); pg.screenshot(path=f'{OUT}/s-journal.png', full_page=True)
    with pg.expect_download() as d: pg.click('[data-export]')
    pg.click('[data-del]'); pg.click('[data-del]'); assert '0 entries' in pg.inner_text('.count')
    # every tool in every area opens, reacts and fits a phone
    total = 0
    for base in ['explore', 'create', 'edit', 'work', 'know', 'space']:
        pg.goto(U + '#' + base); pg.wait_for_selector('.hubcard')
        cards = [h.split('/')[1] for h in pg.eval_on_selector_all('#view .hubcard', "(n) => n.map((a) => a.getAttribute('href'))")]
        pg.screenshot(path=f'{OUT}/x-{base}.png', full_page=True)
        for xid in cards:
            pg.goto(f'{U}#{base}/{xid}'); pg.wait_for_selector('.hubbody > *', state='attached')
            if pg.query_selector('.hubbody [data-sample]'): pg.click('.hubbody [data-sample]')
            for r in pg.query_selector_all('.hubbody input[type=range]')[:3]:
                if r.is_enabled() and r.is_visible(): r.evaluate("(i) => { i.value = i.max; i.dispatchEvent(new Event('input', { bubbles: true })); }")
            time.sleep(0.25); pg.screenshot(path=f'{OUT}/x-{base}-{xid}.png', full_page=True)
            pg.set_viewport_size({'width': 320, 'height': 640}); time.sleep(0.15); w = pg.evaluate('document.documentElement.scrollWidth'); assert w <= 320, f'{base}/{xid} {w}'; pg.set_viewport_size({'width': 390, 'height': 844}); total += 1
    print('tools', total)
    # live look-ups against stand-in answers (the test machine cannot reach the real services)
    pg.route('https://commons.wikimedia.org/**', lambda r: r.fulfill(json={'query': {'pages': {'1': {'title': 'File:Test.jpg', 'imageinfo': [{'thumburl': 'https://upload.wikimedia.org/t.jpg', 'descriptionurl': 'https://commons.wikimedia.org/wiki/File:Test.jpg', 'extmetadata': {'LicenseShortName': {'value': 'CC BY 4.0'}, 'Artist': {'value': '<b>Someone</b>'}}}]}, '2': {'title': 'File:Locked.jpg', 'imageinfo': [{'thumburl': 'https://upload.wikimedia.org/u.jpg', 'descriptionurl': 'https://commons.wikimedia.org/wiki/x', 'extmetadata': {'LicenseShortName': {'value': 'Fair use'}}}]}}}}))
    pg.route('https://upload.wikimedia.org/**', lambda r: r.fulfill(status=200, content_type='image/svg+xml', body='<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>'))
    pg.route('https://geocoding-api.open-meteo.com/**', lambda r: r.fulfill(json={'results': [{'name': 'Singapore', 'country': 'Singapore', 'latitude': 1.3, 'longitude': 103.8}]}))
    pg.route('https://api.open-meteo.com/**', lambda r: r.fulfill(json={'daily': {'time': ['2026-12-02'], 'sunrise': ['2026-12-02T06:48'], 'sunset': ['2026-12-02T18:50'], 'precipitation_probability_max': [60], 'wind_speed_10m_max': [14]}, 'hourly': {'time': ['2026-12-02T18:00'], 'cloud_cover': [40]}}))
    pg.goto(U + '#know/references'); pg.fill('[name=term]', 'light'); pg.click('text=Search >> nth=-1'); pg.wait_for_selector('.refs figure'); assert pg.locator('.refs figure').count() == 1 and 'Someone' in pg.inner_text('.refs')
    pg.goto(U + '#know/weather'); pg.fill('[name=place]', 'Singapore'); pg.click('text=Get the forecast'); pg.wait_for_selector('.hubbody .out .panel'); assert 'some cloud' in pg.inner_text('.hubbody .out')
    pg.goto(U + '#know/gear'); pg.fill('[name=model]', 'Sigma 18-50'); pg.click('text=Find it'); assert 'petapixel' in pg.get_attribute('.found a', 'href')
    pg.goto(U + '#know/exam'); pg.click('[data-start]'); pg.click('text=Hand in'); assert 'of 20' in pg.inner_text('.hubbody')
    pg.goto(U + '#work/expenses'); pg.fill('[name=what]', 'cards'); pg.fill('[name=amount]', '25'); pg.click('text=Add'); assert 'Total 25.00' in pg.inner_text('.hubbody')
    pg.goto(U + '#work/business'); assert '-25.00' in pg.inner_text('.hubbody')
    pg.goto(U + '#work/invoice'); pg.fill('[name=item0]', 'Shoot'); pg.fill('[name=qty0]', '2'); pg.fill('[name=price0]', '50')
    with pg.expect_download() as dl: pg.click('text=Download invoice')
    assert dl.value.suggested_filename == 'invoice.html'
    pg.goto(U + '#know/myths'); pg.click('[data-mark]'); pg.click('details.note summary'); pg.fill('details.note textarea', 'check this'); pg.goto(U + '#space/saved'); s = pg.inner_text('.hubbody'); assert 'Mythbusters' in s and 'check this' in s
    pg.goto(U + '#space/access'); pg.select_option('[data-a=size]', '150'); pg.check('[data-a=contrast]')
    pg.set_viewport_size({'width': 320, 'height': 640})
    for h in ['#journey', '#module/7', '#module/3', '#menu', '#work/invoice', '#know/formulas', '#explore/tracking', '#']:
        pg.goto(U + h); time.sleep(0.2); w = pg.evaluate('document.documentElement.scrollWidth'); assert w <= 320, f'large text {h} {w}'
    pg.screenshot(path=f'{OUT}/x-large.png'); pg.set_viewport_size({'width': 390, 'height': 844})
    pg.goto(U + '#space/access'); pg.select_option('[data-a=size]', '100'); pg.uncheck('[data-a=contrast]')
    pg.goto(U + '#explore/tracking'); pg.click('[data-start]'); time.sleep(8.6); assert 'On target' in pg.inner_text('.hubbody')
    pg.goto(U + '#menu'); pg.screenshot(path=f'{OUT}/x-institute.png', full_page=True)
    pg.goto(U + '#space/projects'); pg.fill('[name=name]', 'Club match'); pg.select_option('[name=type]', 'Sports'); pg.click('text=Create project'); pg.check('[data-step="0"]'); assert '1/7' in pg.inner_text('.hubbody summary')
    pg.goto(U + '#space/hq'); assert 'Club match' in pg.inner_text('.hubbody'); pg.screenshot(path=f'{OUT}/x-hq.png', full_page=True)
    pg.goto(U + '#space/loop'); assert pg.locator('.hubbody .route li').count() == 7
    pg.goto(U + '#space/backup')
    with pg.expect_download() as dl: pg.click('[data-save]')
    saved = f'{OUT}/backup.json'; dl.value.save_as(saved); pg.once('dialog', lambda d: d.accept()); pg.set_input_files('.hubbody input[type=file]', saved); pg.wait_for_function("location.hash === '#space/hq'"); assert 'Club match' in pg.inner_text('.hubbody')
    pg.goto(U + '#'); assert pg.query_selector('.hqstrip')

    # play a few
    pg.goto(U + '#explore/decisions'); pg.click('[data-id=cricket]')
    for _ in range(5): pg.click('.answers button >> nth=0'); pg.click('[data-next]')
    assert 'of 10' in pg.inner_text('.hubbody')
    pg.goto(U + '#explore/spot')
    for _ in range(6): pg.click('.answers button >> nth=0'); pg.click('[data-next]')
    assert 'of 6' in pg.inner_text('.hubbody')
    # newer tools: camera challenge, burst, calculators, class, library, quote
    pg.goto(U + '#explore/camera'); pg.wait_for_selector('.camhisto i'); pg.click('[data-val=freeze]'); pg.wait_for_selector('.camgoal:has-text("1/500")'); pg.screenshot(path=f'{OUT}/x-camera.png', full_page=True)
    pg.goto(U + '#explore/burst'); pg.wait_for_selector('.sheet.burst button'); assert pg.locator('.sheet.burst button').count() == 10; pg.keyboard.press('ArrowRight'); pg.keyboard.press('Enter'); assert 'rame' in pg.inner_text('.feedback')
    pg.goto(U + '#explore/nd'); pg.click('text=Save as field card'); pg.goto(U + '#create/cards'); assert 'ND long exposure' in pg.inner_text('.cardlist')
    pg.goto(U + '#create/class'); pg.fill('[data-week="0"] textarea', 'noticed the bin'); pg.check('[data-week="0"] input[type=checkbox]'); assert '1 of 10' in pg.inner_text('.count'); pg.reload(); pg.wait_for_selector('[data-week="1"][open]'); pg.screenshot(path=f'{OUT}/x-class.png', full_page=True)
    pg.goto(U + '#know/resources'); pg.fill('input[type=search]', 'strobist'); assert 'Checked' in pg.inner_text('.list')
    for h in ['explore/range', 'explore/lapse', 'know/syllabus', 'know/connections', 'know/composing', 'know/lightterms', 'know/playbooks', 'know/words', 'know/elsewhere', 'create/blueprints', 'explore/lighting', 'explore/bokeh', 'explore/golden']:
        pg.goto(U + '#' + h); pg.wait_for_selector('.hubbody > *'); w = pg.evaluate('document.documentElement.scrollWidth'); assert w <= 391, (h, w); pg.screenshot(path=f'{OUT}/x-{h.replace("/", "-")}.png')
    for h in ['explore/harmony', 'explore/edges', 'explore/anatomy', 'edit/overlay']:
        pg.goto(U + '#' + h); pg.wait_for_selector('[data-sample]'); pg.click('[data-sample]'); pg.wait_for_selector('.stage canvas'); time.sleep(0.3); w = pg.evaluate('document.documentElement.scrollWidth'); assert w <= 391, (h, w); pg.screenshot(path=f'{OUT}/x-{h.replace("/", "-")}.png', full_page=True)
    pg.goto(U + '#explore/golden'); assert 'Sun' in pg.inner_text('.sunat') or 'sun' in pg.inner_text('.sunat')
    pg.goto(U); pg.wait_for_selector('.motto'); assert 'drawing with light' in pg.inner_text('.motto'); pg.screenshot(path=f'{OUT}/x-today.png')
    pg.goto(U + '#explore/camera'); pg.click('[data-shoot]'); assert pg.query_selector('.shots img')
    pg.goto(U + '#explore/moment'); pg.click('[data-start]'); time.sleep(0.5); pg.click('[data-snap]'); assert pg.inner_text('.feedback')
    pg.goto(U + '#create/planner'); pg.fill('[name=subject]', 'dance practice'); pg.click('text=Plan it'); assert 'Shot list' in pg.inner_text('.out'); pg.click('[data-save]')
    pg.goto(U + '#create/calendar'); assert 'dance practice' in pg.inner_text('.list')
    pg.goto(U + '#create/missions'); card = pg.query_selector('.mission'); [c.check() for c in card.query_selector_all('input')]; card.query_selector('[data-done]').click(); assert 'Done on' in card.inner_text()
    pg.goto(U + '#menu'); pg.fill('#q', 'histogram'); assert pg.query_selector('.results .hubcard'); pg.screenshot(path=f'{OUT}/x-menu.png', full_page=True)
    pg.goto(U + '#universe'); pg.click('.node >> nth=3'); pg.screenshot(path=f'{OUT}/x-universe.png', full_page=True)
    # profile, path, coach, settings, photo analysis, privacy
    pg.goto(U + '#you'); pg.wait_for_selector('.profile')
    pg.click('text=Intermediate'); pg.select_option('[name=brand]', 'Canon'); pg.fill('[name=model]', 'R6 II'); pg.click('[data-add=camera]')
    pg.fill('[name=min]', '70'); pg.fill('[name=max]', '200'); pg.fill('[name=f]', '2.8'); pg.click('[data-add=lens]')
    pg.click('.profile legend:has-text("What you like photographing")'); pg.click('.profile >> text=Sport'); pg.click('text=Save profile'); pg.screenshot(path=f'{OUT}/y-profile.png', full_page=True)
    pg.goto(U + '#analyse'); pg.wait_for_selector('.route li'); pg.screenshot(path=f'{OUT}/y-path.png', full_page=True)
    pg.goto(U + '#analyse/skills'); assert len(pg.query_selector_all('.skills li')) == 12
    pg.goto(U + '#analyse/coach'); pg.fill('.ask input', 'settings for indoor sport'); pg.click('.ask button'); assert 'R6 II' in pg.inner_text('.answer')
    pg.goto(U + '#analyse/settings'); assert 'f/2.8' in pg.inner_text('.out')
    pg.goto(U + '#analyse/photo'); assert pg.is_disabled('.picker input'); pg.click('[data-consent]')
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (800, 600), (30, 40, 60)); ImageDraw.Draw(im).rectangle((100, 100, 420, 400), fill=(230, 200, 120)); im.save(f'{OUT}/sample.jpg')
    pg.set_input_files('.picker input', f'{OUT}/sample.jpg'); pg.wait_for_selector('.thumbs img'); pg.screenshot(path=f'{OUT}/y-photo.png', full_page=True)
    pg.goto(U + '#create/portfolio'); pg.click('[data-add]')
    with pg.expect_download() as dl: pg.click('[data-export]')
    assert dl.value.suggested_filename == 'portfolio.html'
    pg.goto(U + '#you/privacy'); pg.wait_for_selector('pre.data', state='attached'); assert 'R6 II' in pg.text_content('pre.data')
    # anonymous usage counts: off until chosen, nothing sent when off, stats page needs sign-in
    sent = []
    pg.route('**/rpc/report_usage', lambda route: (sent.append(route.request.post_data), route.fulfill(status=204, body='')))
    assert not pg.is_checked('[data-usage]'), 'usage sharing starts off'
    pg.goto(U); pg.wait_for_selector('.consent'); assert sent == []
    pg.click('.consent [data-no]'); pg.wait_for_selector('.consent', state='detached'); pg.goto(U); pg.wait_for_selector('.feature'); assert pg.locator('.consent').count() == 0 and sent == [], 'declined: nothing sent'
    pg.goto(U + '#you/privacy'); pg.check('[data-usage]'); pg.wait_for_timeout(400)
    assert len(sent) == 1, 'one report after opting in'
    body = __import__('json').loads(sent[0]); assert sorted(body) == ['p_device', 'p_lessons', 'p_modules', 'p_reflections', 'p_tasks'], body
    pg.goto(U + '#stats'); pg.wait_for_selector('text=Sign in with your cloud account')
    pg.goto(U + '#quiz'); pg.wait_for_selector('#view .btn'); pg.screenshot(path=f'{OUT}/y-quiz.png')
    pg.goto(U + '#'); pg.wait_for_selector('.hubcard'); pg.screenshot(path=f'{OUT}/y-today.png', full_page=True)
    # sign out, wrong passcode, sign back in
    pg.goto(U + '#me'); pg.click('#out'); pg.wait_for_selector('.entry'); pg.screenshot(path=f'{OUT}/0-signin.png', full_page=True)
    pg.goto(U + '#gallery'); pg.wait_for_selector('.entry'); assert not pg.query_selector('.frame'), 'signed out hides data'
    pg.fill('#pass', 'nope-nope'); pg.click('[type=submit]'); pg.wait_for_function("document.querySelector('.error').textContent.includes('Wrong')")
    pg.fill('#pass', 'lens-cap-9'); pg.click('[type=submit]'); pg.wait_for_selector('.frame')
    pg.goto(U + '#me'); pg.wait_for_selector('#reset')
    pg.click('#reset'); pg.click('#reset'); pg.wait_for_selector('.setup'); assert f'0/{len(ids)}' in pg.inner_text('.figures').replace('\n', '')
    # dark mode and a desktop-wide visitor
    # cloud save against a stand-in for Supabase (the real service is not reachable from the test machine)
    cx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); c = cx.new_page(); c.on('pageerror', lambda e: errors.append(str(e)))
    rows = []
    def supa(route):
        r = route.request; u = r.url; h = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
        if r.method == 'OPTIONS': return route.fulfill(status=204, headers=h)
        assert r.headers.get('apikey') == 'sb_publishable_test'
        if '/auth/v1/token' in u and 'wrong-pass' in (r.post_data or ''): return route.fulfill(status=400, json={'error_description': 'Invalid login credentials'}, headers=h)
        if '/auth/v1/token' in u: out = {'access_token': 'a', 'refresh_token': 'r', 'expires_in': 3600, 'user': {'id': 'u1', 'email': 'sam@example.com'}}
        elif '/auth/v1/' in u: out = {}
        else:
            assert r.headers.get('authorization') == 'Bearer a'
            if r.method == 'POST': rows[:] = [json.loads(r.post_data)]
            if r.method == 'DELETE': rows.clear()
            out = rows
        route.fulfill(json=out, headers=h)
    c.route('**/js/cloud-config.js', lambda r: r.fulfill(content_type='application/javascript', body="export const CLOUD = { url: 'https://stand.supabase.co', key: 'sb_publishable_test' };"))
    c.route('https://stand.supabase.co/**', supa)
    c.goto(U); c.click('#guest'); c.wait_for_selector('.feature'); c.goto(U + '#space/cloud')
    note = lambda t: c.wait_for_function(f"document.querySelector('.note-out').textContent.startsWith({json.dumps(t)})")
    c.fill('[name=email]', 'sam@example.com'); c.fill('[name=password]', 'wrong-pass-1'); c.click('button:has-text("Sign in")'); note('Invalid login'); assert not c.query_selector('[data-push]')
    c.click('[data-up]'); note('Check your email'); c.click('[data-forgot]'); note('If that address')
    c.fill('[name=password]', 'long-enough-1'); c.click('button:has-text("Sign in")'); c.wait_for_selector('[data-push]')
    c.click('[data-push]'); c.wait_for_function("document.querySelector('.note-out').textContent === 'Saved to the cloud.'"); assert rows and rows[0]['user_id'] == 'u1'
    rows[0]['data']['name'] = '<img src=x>'
    c.once('dialog', lambda d: d.accept()); c.click('[data-pull]'); c.wait_for_function("document.querySelector('.note-out').textContent === 'Restored from the cloud.'"); assert '<img src=x>' not in c.evaluate("Object.entries(localStorage).filter(([k]) => !k.includes('cloud')).map(([, v]) => v).join()")
    c.screenshot(path=f'{OUT}/z-cloud.png', full_page=True)
    c.once('dialog', lambda d: d.accept()); c.click('[data-wipe]'); c.wait_for_function("document.querySelector('.note-out').textContent.startsWith('Cloud copy deleted')"); assert not rows
    c.click('[data-auto]'); note('Saved. Changes'); assert rows
    c.set_viewport_size({'width': 320, 'height': 640}); assert c.evaluate('document.documentElement.scrollWidth') <= 320
    c.click('[data-out]'); c.wait_for_selector('[name=email]')
    for w in (320, 390, 1280):
        c.set_viewport_size({'width': w, 'height': 800})
        for page in ('#space/contact', '#founder'):
            c.goto(U + page); c.wait_for_selector('.contactme'); assert c.evaluate('document.documentElement.scrollWidth') <= w, (page, w)
    c.goto(U + '#space/contact'); t = c.inner_text('.contactme'); assert 'framesbydeva@gmail.com' in t and '1771' in t and '1767' in t; assert c.locator('.contactme a[href^="mailto:"]').count() == 4
    c.screenshot(path=f'{OUT}/z-contact.png', full_page=True)
    c.goto(U + '#access_token=zz&type=recovery'); c.fill('[name=p]', 'brand-new-pass-1'); assert 'access_token' not in c.url; c.click('text=Save password'); c.wait_for_function("!document.querySelector('[name=p]')")
    cx.close()

    ctx2 = b.new_context(viewport={'width': 1280, 'height': 850}); q = ctx2.new_page(); q.on('pageerror', lambda e: errors.append(str(e)))
    q.goto(U); q.click('#guest'); q.wait_for_selector('.feature'); q.screenshot(path=f'{OUT}/d-today.png', full_page=True)
    for h, sel in [('#path', '.chapter'), ('#library', '.shelf'), ('#studio', '.sim')]:
        q.goto(U + h); q.wait_for_selector(sel); q.screenshot(path=f'{OUT}/d-{h[1:]}.png')
    assert q.evaluate('document.documentElement.dataset.theme') == 'light'
    q.click('.theme'); q.click('[data-nav=""]'); q.wait_for_selector('.feature'); assert q.evaluate('document.documentElement.dataset.theme') == 'dark'; q.screenshot(path=f'{OUT}/d-dark.png', full_page=True); q.click('.theme')
    # curriculum: the journey, a module, its test, task, reflection, placement and tool connections
    pg.goto(U + '#journey'); pg.wait_for_selector('.modcard'); assert len(pg.query_selector_all('.modcard')) == 12 and pg.query_selector('.nextcard') and len(pg.query_selector_all('.tracks > div')) == 4
    pg.screenshot(path=f'{OUT}/j-journey.png', full_page=True)
    pg.click('[data-path=technical]'); pg.wait_for_selector('[data-path=technical].on'); pg.click('[data-path=complete]'); pg.wait_for_selector('[data-path=complete].on')
    pg.goto(U + '#module/3'); pg.wait_for_selector('.tabbar'); assert len(pg.query_selector_all('.tabbar .tab')) == 5 and len(pg.query_selector_all('.index li')) == 4 and '/4' in pg.inner_text('.tabbar')
    assert 'Autofocus areas and tracking' in pg.inner_text('.index'); pg.screenshot(path=f'{OUT}/j-module.png', full_page=True)
    for n in (1, 7, 12): pg.goto(U + f'#module/{n}'); pg.wait_for_selector('.tabbar'); assert pg.query_selector('.hubgrid a'), n
    pg.goto(U + '#module/2/test'); pg.wait_for_selector('.player')
    while pg.query_selector('.player'): pg.evaluate(SOLVE)
    assert 'Module test passed' in pg.inner_text('#view'), pg.inner_text('#view')[:200]
    pg.goto(U + '#module/8/task'); pg.wait_for_selector('[data-self]'); pg.click('#save'); assert 'Tick every item' in pg.inner_text('#why')
    for box in pg.query_selector_all('[data-self]'): box.check()
    pg.click('#save'); pg.wait_for_selector('.tabbar'); assert '✓ Create' in pg.inner_text('.tabbar')
    pg.goto(U + '#module/8/reflect'); pg.fill('#text', 'x'); pg.click('#save'); assert 'a little more' in pg.inner_text('#why'); pg.fill('#text', 'Warm suited the scene best.'); pg.click('#save'); pg.wait_for_selector('.quote', state='attached')
    pg.goto(U + '#module/3/task'); pg.wait_for_selector('.tabbar')  # no task here: falls back to the module page
    pg.goto(U + '#assign/m3'); pg.wait_for_selector('.slot'); assert 'Sharp subject' in pg.inner_text('h1') and 'module' in pg.inner_text('.back').lower()
    pg.goto(U + '#explore/shutter'); pg.wait_for_selector('.connects'); assert 'Module 02' in pg.inner_text('.connects') and 'Module 06' in pg.inner_text('.connects')
    pg.goto(U + '#create/missions'); pg.wait_for_selector('.connects')
    pg.goto(U + '#journey/check'); pg.wait_for_selector('.player')
    while pg.query_selector('.player'): pg.evaluate(SOLVE)
    assert 'starting point' in pg.inner_text('#view').lower(); pg.goto(U + '#journey'); assert not pg.query_selector('.placement')
    pg.goto(U + '#lesson/m3a'); pg.wait_for_selector('.player')
    while pg.query_selector('.player'): pg.evaluate(SOLVE)
    assert 'Lesson complete' in pg.inner_text('#view') and pg.query_selector('#view a.btn.primary'), 'a next step follows the lesson'
    # narrow phones must not scroll sideways
    pg.goto(U + '#me'); pg.wait_for_selector('#reset')
    for h in ['', '#journey', '#module/7', '#module/8/task', '#daily', '#daily/archive', '#daily/news', '#streak', '#inbox', '#founder', '#library/sheets', '#library/masters', '#library/colour', '#library/ideas', '#studio/checklist', '#studio/lab', '#studio/edit', '#studio/crop', '#studio/guess', '#studio/journal', '#explore', '#create', '#edit', '#work', '#menu', '#universe', '#you', '#you/privacy', '#analyse', '#analyse/skills', '#analyse/photo', '#analyse/coach', '#analyse/settings', '#path', '#studio', '#studio/challenges', '#studio/calculators', '#library', '#library/guides/light', '#library/glossary', '#library/history', '#library/facts', '#gallery', '#lesson/u1l1', '#assign/u1', '#me', '#instructor']:
        pg.set_viewport_size({'width': 320, 'height': 640}); pg.goto(U + h); time.sleep(0.2)
        assert pg.evaluate('document.documentElement.scrollWidth') <= 320, h
    q2 = b.new_context(viewport={'width': 1280, 'height': 820}).new_page(); q2.goto(U); q2.wait_for_selector('.entry'); q2.click('.authcard .biglogo'); q2.wait_for_selector('.founder'); q2.goto(U); q2.wait_for_selector('.entry'); q2.screenshot(path=f'{OUT}/10-login-wide.png')
    q2.set_viewport_size({'width': 320, 'height': 640}); assert q2.evaluate('document.documentElement.scrollWidth') <= 320, 'login'
    b.close()
srv.terminate()
print('errors', errors); assert not errors; print('E2E OK')
