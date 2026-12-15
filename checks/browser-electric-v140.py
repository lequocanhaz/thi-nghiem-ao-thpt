#!/usr/bin/env python3
"""Run: python checks/browser-electric-v140.py local|BASE_URL CHROME_PATH [WIDTH ...]."""
import base64
import csv
import json
import math
import sys
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


@contextmanager
def serve(url):
    if url != 'local':
        yield url.rstrip('/')
        return

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

    class LocalServer(ThreadingHTTPServer):
        request_queue_size = 128

    directory = Path(__file__).resolve().parents[1] / 'dist'
    with LocalServer(('127.0.0.1', 0), partial(Handler, directory=str(directory))) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()


def charges(state):
    for letter in 'ABCDEFGHIJKL':
        p = state.get('source' + letter)
        if p:
            q = p['q'] if letter not in 'AB' else (
                state[letter.lower() + 'Sign'] * state.get(letter.lower() + 'NC', 2))
            yield letter, p, q


def reference(state):
    """Independent three-dimensional superposition in SI, from the committed positions."""
    p = state['probe']
    components = [0., 0., 0.]
    distances, magnitudes = [], {}
    potential = 0.
    for letter, source, q in charges(state):
        displacement = [round(p[a] - source[a], 3) for a in ('xM', 'yM', 'zM')]
        r = math.hypot(*displacement)
        assert r >= .012 - 1e-12
        distances.append(r)
        magnitudes[letter] = q
        potential += 8.9875517923 * q / r
        for i, d in enumerate(displacement):
            components[i] += 8.9875517923 * q * d / r**3
    ex, ey, ez = components
    return dict(exNPerC=round(ex), eyNPerC=round(ey), ezNPerC=round(ez),
                fieldNPerC=round(math.hypot(*components)), nearestDistanceM=round(min(distances), 3),
                probeXM=p['xM'], probeYM=p['yM'], probeZM=p['zM'], sourceCount=len(distances),
                potential=round(potential, 1), qA=magnitudes.get('A', 0), qB=magnitudes.get('B', 0))


def red_above_source(page, canvas):
    """Read the actual screenshot above A. Exclude the sphere, sign and nearby label."""
    png = canvas.screenshot(scale='css')
    x, y = json.loads(canvas.get_attribute('data-targets'))['sourceA']
    return page.evaluate("""async ([png,x,y]) => {
      const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png), c=>c.charCodeAt(0))],
          {type:'image/png'}));
      const probe=document.createElement('canvas');
      const w=probe.width=image.width, h=probe.height=image.height;
      const ctx=probe.getContext('2d');
      ctx.drawImage(image,0,0);
      image.close();
      const pixels=ctx.getImageData(0,0,w,h).data;
      let red=0;
      const scale=Math.min(w/76,h/45);
      for(let row=0;row<y-4*scale;row++){
        for(let col=0;col<w;col++){
          if(Math.abs(col-x)>scale*20)continue;
          const i=4*(row*w+col);
          if(pixels[i]>175 && pixels[i]-pixels[i+1]>65 && pixels[i]-pixels[i+2]>55)red++;
        }
      }
      return red;
    }""", [base64.b64encode(png).decode(), x, y])


def exercise(page, width):
    touch = width < 600
    q = page.locator
    cdp = page.context.new_cdp_session(page) if touch else None
    host = q('#practiceApparatus')
    canvas = host.locator('[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    readings = []

    def press(selector):
        item = q(selector)
        item.tap() if touch else item.click()

    def session():
        return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-electric-v1'))")

    def state():
        return session()['runs'][-1]['state']

    def center():
        # Allow IntersectionObserver to resume an off-screen projector before hit-testing.
        canvas.evaluate("""c=>{
          c.scrollIntoView({block:'center',behavior:'instant'});
          return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        }""")

    def ready():
        expect(host).to_have_attribute('data-practice-shown', '3d', timeout=30000)
        expect(canvas).to_be_visible()
        center()
        page.wait_for_function("""() => {
          const c=document.querySelector('[data-practice-canvas]');
          return c?.dataset.targets && JSON.parse(c.dataset.targets).sourceA;
        }""")
        assert canvas.evaluate("c=>!!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        expect(q('#practiceRows tr')).to_have_count(len(readings))

    def drag(key, dx, dy):
        center()
        before = state()
        box = canvas.bounding_box()
        u, v = json.loads(canvas.get_attribute('data-targets'))[key]
        x, y = box['x'] + u, box['y'] + v
        assert page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.tagName', [x, y]) == 'CANVAS'
        if touch:
            def dispatch(phase, i):
                point = dict(x=x+dx*i/8, y=y+dy*i/8, id=1)
                cdp.send('Input.dispatchTouchEvent', dict(type='touch'+phase,
                         touchPoints=[] if phase == 'End' else [point]))
            dispatch('Start', 0)
            for i in range(1, 9):
                dispatch('Move', i)
            dispatch('End', 8)
            page.wait_for_timeout(350)  # Chrome suppresses immediate taps after a swipe.
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+dx, y+dy, steps=8)
            page.mouse.up()
        after = state()
        assert before[key] != after[key] and after[key]['zM'] == before[key]['zM'], (key, before, after)
        assert {**before, key: after[key]} == after

    def place(piece, x, y, z):
        precise = q('details.ep-precise')
        if not precise.evaluate('d=>d.open'):
            press('details.ep-precise summary')
        for axis, val in zip('xyz', [x,y,z]):
            q(f'[data-et-{axis}={piece}]').fill(str(val))
        press(f'[data-et-put={piece}]')
        point = state()[piece]
        actual = [point[axis+'M'] for axis in 'xyz']
        assert actual == [round(cm/100, 3) for cm in (x,y,z)], (piece, actual, x, y, z)

    def sample():
        before = state()
        expected = reference(before)
        for key, attr in [('fieldNPerC', 'electric-e'), ('exNPerC', 'et-ex'),
                          ('eyNPerC', 'et-ey'), ('ezNPerC', 'et-ez'), ('potential', 'et-v')]:
            raw = q('[data-'+attr+']').text_content().replace('V', '').replace('=', '')
            value = float(raw.strip().replace('.', '').replace(',', '.').replace('−','-'))
            assert value == expected[key], (key, value, expected[key])
        expect(record).to_be_enabled()
        press('[data-practice-action=record]')
        readings.append(expected)
        expect(q('#practiceRows tr')).to_have_count(len(readings))
        saved = session()['runs'][-1]['readings'][-1]
        assert saved['state'] == before and saved['values'] == expected, (saved, expected)

    ready()
    expect(host.locator('[data-cam]')).to_have_count(0)
    expect(q('[data-et-height]')).to_have_attribute('max', '30')
    if not touch:
        quality = q('[data-practice-quality]')
        quality.select_option('4k')
        center()
        page.wait_for_function("""() => {
          const c=document.querySelector('[data-practice-canvas]');
          return c.width>=3800 || c.width*c.height>8_000_000;
        }""")
        print(width, '4K buffer', canvas.evaluate('c=>[c.width,c.height]'), flush=True)
        quality.select_option('auto')
    press('[data-electric-preset=like]')
    assert state()['volume'] and state()['aSign'] == state()['bSign'] == 1
    sample()
    assert readings[-1]['fieldNPerC'] == 0 and readings[-1]['potential'] == 719
    baseline = session()
    for layer in ('lines', 'arrows', 'voltage', 'components', 'point', 'grid'):
        sel = '[data-et-layer='+layer+']'
        original = q(sel).is_checked()
        press(sel)
        assert q(sel).is_checked() != original
        press(sel)
        assert q(sel).is_checked() == original
    mode = q('[data-et-mode]')
    for value in ('positive', 'negative', 'pair', 'field'):
        mode.select_option(value)
        force = q('[data-et-force]')
        if value == 'field':
            expect(force).to_be_hidden()
        else:
            expect(force).to_be_visible()
            expect(force).to_contain_text('nN')
    assert session() == baseline
    press('[data-electric-preset=dipole]')
    sample()
    assert readings[-1]['fieldNPerC'] == 14380 and readings[-1]['potential'] == 0
    press('[data-electric-preset=negative]')
    sample()
    assert readings[-1]['potential'] == -359.5

    # A single positive source must still radiate above the 30 cm limit.
    press('[data-electric-preset=single]')
    expect(q('[data-et-mode] option[value=pair]')).to_be_disabled()
    q('[data-et-height]').press('End')
    assert state()['sourceA']['zM'] == .30
    center()
    page.wait_for_function("""() => {
      const d=document.querySelector('[data-practice-canvas]').dataset;
      return Number(d.lineCount)>0 && Number(d.lineTop)>33;
    }""")
    press('[data-practice-fit]')
    red_on = red_above_source(page, canvas)
    press('[data-et-layer=lines]')
    center()
    red_off = red_above_source(page, canvas)
    assert red_on > red_off + 5, ('no visible lines above A', red_on, red_off)
    press('[data-et-layer=lines]')
    print(width, 'pixels above A at 30 cm, on/off', red_on, red_off, flush=True)
    sample()
    drag('sourceA', -max(17, width*.045), 1)
    sample()
    place('sourceA', 0, 0, 30)
    place('probe', 0, 0, 28.9)
    expect(record).to_be_disabled()
    expect(q('[data-electric-e]')).to_have_text('—')
    place('probe', 0, 0, 28.8)
    sample()
    assert readings[-1]['nearestDistanceM'] == .012
    place('probe', 10, 6, 15)
    drag('probe', max(15, width*.02), 2)
    sample()

    plus, minus = '[data-add-charge=positive]', '[data-add-charge=negative]'
    press('[data-electric-preset=dipole]')
    press(plus)
    press('[data-et-select=sourceC]')
    q('[data-field-sign=sourceC]').select_option('-1')
    q('[data-field-strength=sourceC]').select_option('5')
    assert state()['sourceC']['q'] == -5
    sample()
    press('[data-toggle-charge=sourceC]')
    assert 'sourceC' not in state()
    for n in range(3,13):
        press(plus if n%2 else minus)
        entries = list(charges(state()))
        assert len(entries) == n and entries[-1][2] == (2 if n%2 else -2)
    expect(q(plus)).to_be_disabled()
    expect(q(minus)).to_be_disabled()
    sample()
    sample()
    assert readings[-2] == readings[-1]
    before = session()
    page.reload(wait_until='domcontentloaded')
    ready()
    assert session() == before
    expect(q('[data-practice-action=backup]')).to_be_hidden()
    for kind in ('json', 'csv'):
        with page.expect_download() as download:
            press(f'[data-practice-action={kind}]')
        raw = download.value.path().read_text(encoding='utf-8-sig')
        if kind == 'json':
            assert json.loads(raw) == before
            continue
        table = list(csv.DictReader(raw.splitlines()))
        assert len(table) == len(readings)
        for row, expected, saved in zip(table, readings, before['runs'][-1]['readings']):
            assert row['lab_id'] == 'electric'
            fields = {k.split(' (')[0]: v for k,v in row.items()}
            for k, value in expected.items():
                assert float(fields[k]) == value, (k, fields, expected)
            for letter, point, q_nc in charges(saved['state']):
                assert float(fields['q'+letter]) == q_nc
                for axis in 'xyz':
                    assert float(fields[axis+letter]) == point[axis+'M']
    press('[data-et-clear]')
    assert not list(charges(state()))
    expect(record).to_be_disabled()
    press('[data-history=undo]')
    ready()
    assert state() == before['runs'][-1]['state']
    return len(readings)


def trial(browser, url, width):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=844 if width==390 else 680 if touch else 768),
                            is_mobile=touch, has_touch=touch, locale='vi-VN')
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    try:
        page.goto(url + '/index.html#lab/electric', wait_until='domcontentloaded')
        n = exercise(page, width)
        assert not errors, errors
        print(f'PASS electric projector {width}px: ceiling, drags, six layers, presets, 12 charges, '
              f'{n} readings, reload, CSV/JSON and undo', flush=True)
    except Exception:
        print(width, errors, page.locator('#practiceStatus').all_inner_texts(), flush=True)
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base_url, sync_playwright() as pw:
        app = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in sizes or (1366, 320, 390):
            trial(app, base_url, int(size))
        app.close()
