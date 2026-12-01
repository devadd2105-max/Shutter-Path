# End-to-end run: python3 tools/e2e.py (needs Playwright). Serves the folder and plays the app.
import subprocess, time, json, sys, os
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
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    U = 'http://localhost:8765/'
    pg.goto(U); pg.wait_for_selector('.login'); pg.screenshot(path=f'{OUT}/0-login.png')
    pg.fill('#name', 'Sam'); pg.fill('#pass', '123'); pg.click('[type=submit]'); pg.wait_for_function("document.querySelector('.error').textContent.length > 0")
    pg.fill('#pass', 'lens-cap-9'); pg.click('[type=submit]'); pg.wait_for_selector('.dash'); pg.screenshot(path=f'{OUT}/0-dash-empty.png', full_page=True)
    pg.goto(U + '#path'); pg.wait_for_selector('.unit'); pg.screenshot(path=f'{OUT}/1-path.png')
    ids = pg.evaluate("async () => (await import('/js/content.js')).LESSON_LIST.map(l => l.id)")
    kinds, shot = set(), set()
    for lid in ids:
        pg.goto(U + '#lesson/' + lid); pg.wait_for_selector('.player')
        while pg.query_selector('.player'):
            k = pg.evaluate("document.querySelector('.sim')?'sim':document.querySelector('.pics')?'pick':document.querySelector('.match')?'match':null")
            if k and k not in shot: shot.add(k); pg.screenshot(path=f'{OUT}/2-{k}.png')
            kinds.add(pg.evaluate(SOLVE))
        assert 'Lesson complete' in pg.inner_text('#view'), lid
    print('lessons', len(ids), 'kinds', sorted(kinds), 'xp', pg.inner_text('#xp'))
    # a wrong answer costs a heart
    pg.goto(U + '#lesson/u1l1'); pg.wait_for_selector('.teach'); pg.click('#go'); pg.locator('.choice', has_text='The lens').first.click(); pg.click('#go')
    assert pg.inner_text('.hearts').strip() == '♥ 4'; pg.screenshot(path=f'{OUT}/3-wrong.png')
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
    pg.goto(U); pg.wait_for_selector('.dash'); pg.screenshot(path=f'{OUT}/8-dash.png', full_page=True)
    pg.set_viewport_size({'width': 1280, 'height': 850}); pg.screenshot(path=f'{OUT}/9-dash-wide.png', full_page=True); pg.set_viewport_size({'width': 390, 'height': 844})
    # sign out, wrong passcode, sign back in
    pg.goto(U + '#me'); pg.click('#out'); pg.wait_for_selector('.login'); pg.screenshot(path=f'{OUT}/0-signin.png', full_page=True)
    pg.goto(U + '#gallery'); pg.wait_for_selector('.login'); assert not pg.query_selector('.frame'), 'signed out hides data'
    pg.fill('#pass', 'nope-nope'); pg.click('[type=submit]'); pg.wait_for_function("document.querySelector('.error').textContent.includes('Wrong')")
    pg.fill('#pass', 'lens-cap-9'); pg.click('[type=submit]'); pg.wait_for_selector('.frame')
    pg.goto(U + '#me'); pg.wait_for_selector('.badges')
    pg.click('#reset'); pg.click('#reset'); pg.wait_for_selector('.dash'); assert pg.inner_text('#xp') == '0'
    pg.goto(U + '#me'); pg.wait_for_selector('.badges')
    # fresh learner tests into level 3
    ctx2 = b.new_context(viewport={'width': 1200, 'height': 800}, color_scheme='dark'); q = ctx2.new_page(); q.on('pageerror', lambda e: errors.append(str(e)))
    q.goto(U); q.click('#guest'); q.wait_for_selector('.dash'); q.goto(U + '#test/u3'); q.wait_for_selector('.player')
    while q.query_selector('.player'): q.evaluate(SOLVE)
    assert 'Tested in' in q.inner_text('#view'); q.goto(U + '#path'); q.wait_for_selector('.unit'); q.screenshot(path=f'{OUT}/6-desktop-dark.png')
    # narrow phones must not scroll sideways
    for h in ['', '#path', '#gallery', '#lesson/u1l1', '#me', '#instructor']:
        pg.set_viewport_size({'width': 320, 'height': 640}); pg.goto(U + h); time.sleep(0.2)
        assert pg.evaluate('document.documentElement.scrollWidth') <= 320, h
    q2 = b.new_context(viewport={'width': 1280, 'height': 820}).new_page(); q2.goto(U); q2.wait_for_selector('.login'); q2.screenshot(path=f'{OUT}/10-login-wide.png')
    q2.set_viewport_size({'width': 320, 'height': 640}); assert q2.evaluate('document.documentElement.scrollWidth') <= 320, 'login'
    b.close()
srv.terminate()
print('errors', errors); assert not errors; print('E2E OK')
