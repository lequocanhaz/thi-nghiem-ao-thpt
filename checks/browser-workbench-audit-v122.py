#!/usr/bin/env python3
"""Audit primary workbenches in Chromium using native pointer input.

Example (from repo root, with playwright installed):
python checks/browser-workbench-audit-v122.py --chromium PATH --url http://127.0.0.1:4194 --width 390 --out REPORT_DIR

Each passing row requires an actual accepted instrument action in the saved
journal, session data retained across a reload of the lesson, a 2D control reachable by
keyboard, unclipped visible labels on entry, and different 3D screenshots
before and after the action. This does not
certify the lesson's equations, completion of a measurement, visual quality,
frame rate on a physical phone or teacher review. Run the bench-specific
measurement tests separately. Pass --baseline to capture older views only.
"""
import argparse
import base64
import csv
import hashlib
from pathlib import Path
import time

from playwright.sync_api import sync_playwright


COLUMNS = ['id', 'viewport', 'locale', 'input', 'webgl2_buffer', 'stage_ready_ms',
           'labels', 'clipped_labels', 'initial_png_sha256', 'gesture', 'action', 'attempts',
           'keyboard_2d', 'journal_after_reload', 'result', 'issue']

READY = """id => {
  const host=document.querySelector('#main > .lab-interactive[data-experiment="'+id+'"]');
  const c=host?.querySelector('[data-practice-shown="3d"] [data-practice-canvas]');
  if (!c?.clientWidth || host.querySelector('[data-practice-orbit]')?.offsetWidth < 1) return false;
  c.scrollIntoView({behavior:'instant',block:'center'});
  return true;
}"""

STAGE = """async baseline => {
  const c=document.querySelector('[data-practice-canvas]');
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const gl=c.getContext('webgl2');
  if (!gl || gl.isContextLost() || gl.drawingBufferWidth < 200 || gl.drawingBufferHeight < 200)
    throw new Error('missing WebGL2 buffer');
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth+1)
    throw new Error('horizontal overflow');
  const {x,y,width,height}=c.getBoundingClientRect();
  if (x<0 || y<0 || x+width>innerWidth+1 || y+height>innerHeight+1) throw new Error('canvas outside viewport');
  const labels=[...document.querySelectorAll('.practice-screen-label:not([hidden])')].filter(e=>e.offsetWidth);
  let points={};
  if (!baseline) {
    for (const key of ['loop','pause','speed','graph']) {
      const selector = key==='pause' && document.querySelector('[data-experiment="energy"]')
        ? '[data-skate-play]' : '[data-practice-'+key+']';
      if (!document.querySelector(selector)?.offsetWidth) throw new Error('missing playback control '+key);
    }
    if (document.querySelector('[data-capture]')) throw new Error('obsolete PNG export');
    const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname.endsWith('/l3/practice-three.js')).name;
    const {practiceInstrumentIds,projectPracticeInstrument}=await import(url);
    for (const id of practiceInstrumentIds(c)) {
       const p=projectPracticeInstrument(c,id);
       if (!p) continue;
       const target=document.elementFromPoint(p.x,p.y);
       const mark=target?.closest('[data-skate-mark]')?.dataset.skateMark;
       if (target===c || (mark && id==='energy:'+mark)) points[id]={x:p.x,y:p.y};
    }
  }
  const clipped=labels.filter(e=>[e,...e.children].some(n=>n.scrollWidth>n.clientWidth+1 || n.scrollHeight>n.clientHeight+1));
  return {clip:{x,y,width,height},points,labels:labels.length,clipped:clipped.length,
          buffer:gl.drawingBufferWidth+'x'+gl.drawingBufferHeight};
}"""

# A contrast check on the middle 60% avoids passing an all-white stage
# just because the corners contain a black toolbar or the Ohm phone labels.
VISIBLE = """async encoded => {
  const image=new Image();
  image.src='data:image/png;base64,'+encoded;
  await image.decode();
  const c=document.createElement('canvas');
  c.width=c.height=80;
  const ctx=c.getContext('2d');
  ctx.drawImage(image,image.width*.2,image.height*.2,image.width*.6,image.height*.6,0,0,80,80);
  const pixels=ctx.getImageData(0,0,80,80).data;
  let min=255, max=0;
  for (let i=0;i<pixels.length;i+=4) {
    const l=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
    min=Math.min(min,l);
    max=Math.max(max,l);
  }
  return max-min>30;
}"""

READ = """id => {
  const run=JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))?.runs.at(-1);
  if (!run) return null;
  return {event:run.events.at(-1),state:run.state};
}"""


def gestures(points, width):
    """Prefer mounting a real part to the matching slot before trying taps."""
    specific = [
        ('energy:rider', 'energy:3'),
        ('lead:source', 'socket:ammeterP'), ('load:0', 'hook:2'),
        ('mass', (0.13, 0)), ('piston', (-0.13, 0)), ('screenM', (-0.12, 0)),
        ('atwood-mass-left', 'atwood-hook-left'), ('scan-specimen', 'scan-slot'),
        ('lead-orange', 'terminal-positive'), ('lead-plus', 'terminal-A'),
        ('cartridge-r1', 'socket-r1'), ('post-P', 'post-R1A'),
        ('post-P', 'post-G+'), ('lead-positive', 'terminal-pos'),
        ('lead-positive', 'terminal-A'), ('lead-red', 'terminal-source'),
    ]
    for name in points:
        if name.startswith('field-part-'):
            specific.append((name, name.replace('field-part-', 'field-mount-')))
        if 'part-' in name:
            specific.append((name, name.replace('part-', 'slot-')))
        specific.append((name, name+'-slot'))
    for name, target in specific:
        if name not in points:
            continue
        start = points[name]
        if isinstance(target, tuple):
            end = {k: start[k]+frac*width for k, frac in zip(('x', 'y'), target)}
            yield f'{name} drag', start, end
        elif target in points:
            yield f'{name} to {target}', start, points[target]
    # Do not count pressing "hold" on the idle pendulum, or unplugging
    # an unwired bridge. The catcher needs a ramp before loading the ball.
    for name, start in points.items():
        if name in ('pendulum-loose', 'catch:ramp') or name.startswith('precision-part-'):
            yield name, start, None
    for name, start in points.items():
        if any(token in name for token in ['slot', 'terminal-', 'socket:', 'hook:', 'dock:', 'read', 'reset', 'mark', 'unplug', 'pendulum-hold']):
            continue
        yield name, start, None
    for name, start in points.items():
        yield name+' drag', start, {'x': start['x']+width*.07, 'y': start['y']-width*.05}


def operate(page, touch, start, end):
    if touch:
        def send(kind, pos):
            touch.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': pos})
        send('Start', [start])
        if end:
            for step in range(1, 5):
                send('Move', [{key: start[key]+(end[key]-start[key])*step/4 for key in ('x','y')}])
        send('End', [])
    elif end:
        page.mouse.move(**start)
        page.mouse.down()
        page.mouse.move(**end, steps=4)
        page.mouse.up()
    else:
        page.mouse.click(**start)


def inspect(page, args, touch, row):
    lab = row['id']
    t0 = time.monotonic()
    page.evaluate("id => location.hash='#lab/'+id", lab)
    page.wait_for_function(READY, arg=lab, timeout=30000)
    stage = page.evaluate(STAGE, args.baseline)
    row['stage_ready_ms'] = round(1000*(time.monotonic()-t0))
    row['webgl2_buffer'] = stage['buffer']
    row['labels'] = stage['labels']
    row['clipped_labels'] = stage['clipped']
    path = args.out/'initial'/(lab+'.png')
    # A translated status line or the first font layout may move the canvas
    # between hit testing and screenshot capture. Reproject from its final rect.
    for _ in range(3):
        image = page.screenshot(path=path, clip=stage['clip'])
        current = page.locator('[data-practice-canvas]').bounding_box()
        if current and all(abs(current[k]-v)<1 for k,v in stage['clip'].items()):
            break
        page.wait_for_function(READY, arg=lab)
        stage = page.evaluate(STAGE, args.baseline)
    else:
        raise AssertionError('canvas did not settle before input')
    row['initial_png_sha256'] = hashlib.sha256(image).hexdigest()
    assert page.evaluate(VISIBLE, base64.b64encode(image).decode()), 'blank center'
    if args.baseline:
        row['result'] = 'BASELINE'
        return None
    assert not stage['clipped'], 'clipped mobile label'
    assert stage['points'], 'no reachable 3D handles'
    for attempt, (name, start, end) in enumerate(gestures(stage['points'], stage['clip']['width']), 1):
        row.update(attempts=attempt, gesture=name)
        operate(page, touch, start, end)
        saved = page.evaluate(READ, lab)
        if (saved and saved.get('event') and saved['event']['accepted']
                and saved['event']['type'] not in {'unplug', 'hold'}):
            row['action'] = saved['event']['type']
            break
    else:
        raise AssertionError('no accepted 3D action on '+', '.join(stage['points'])[:180])
    changed = page.screenshot(path=args.out/'interacted'/(lab+'.png'), clip=stage['clip'])
    assert changed != image, 'unchanged image after accepted action'
    page.locator('[data-practice-view="2d"]').focus()
    page.keyboard.press('Enter')
    sketch = page.locator(f'[data-experiment="{lab}"] #practiceApparatus[data-practice-shown="2d"]')
    sketch.wait_for(timeout=5000)
    row['keyboard_2d'] = 'PASS'
    assert page.evaluate(READ, lab) == saved, 'journal changed during 2D transition'
    page.reload(wait_until='domcontentloaded')
    sketch.wait_for(timeout=15000)
    assert page.locator('[data-practice-action=backup]').is_hidden(), 'session did not parse'
    assert page.evaluate(READ, lab) == saved, 'saved setup or last event changed on reload'
    row['journal_after_reload'] = row['result'] = 'PASS'


def audit(browser, args, labs):
    phone = args.width < 600
    page = browser.new_page(viewport={'width': args.width,'height': 900},
                            has_touch=phone, is_mobile=phone, locale=args.locale)
    touch = page.context.new_cdp_session(page) if phone else None
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('response', lambda res: errors.append(f'{res.status} {res.url}')
            if res.status >= 400 and '/l3/' in res.url else None)
    page.add_init_script(f"localStorage.setItem('quanh.locale.v1','{args.locale}'); performance.setResourceTimingBufferSize(5000)")
    page.goto(args.url.rstrip('/')+'/index.html#library', wait_until='commit', timeout=90000)
    page.locator('#cards a[href^="#lab/"]').first.wait_for(timeout=30000)
    rows = []
    with (args.out/'audit.csv').open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator='\n')
        writer.writeheader()
        for i, lab in enumerate(labs, 1):
            row = dict(id=lab, viewport=f'{args.width}x900', locale=args.locale,
                       input='touch-emulated' if phone else 'mouse', result='PENDING')
            rows.append(row)
            try:
                inspect(page, args, touch, row)
                assert not errors, errors
                if i%10 == 0:
                    print(i, lab, row.get('gesture'), row.get('action'), flush=True)
            except Exception as problem:
                reason = str(problem) + (f' / {errors[0]}' if errors else '')
                row.update(result='FAIL', issue=reason.replace('\n', ' ')[:220])
                print('FAIL',lab,row['issue'],flush=True)
                errors.clear()
            writer.writerow(row)
            f.flush()
            if len(rows) >= 3 and all(r.get('issue', '').startswith('blank center') for r in rows[-3:]):
                raise AssertionError("Three blank stages in a row. Check WebGL and reload all modules.")
    bad = [row['id'] for row in rows if row['result'] not in ('PASS','BASELINE')]
    print(f"{len(rows)-len(bad)}/{len(rows)}", 'baseline screenshots' if args.baseline else 'instrument action audits', bad, flush=True)
    assert not bad and not errors, (bad, errors)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4194')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,default=390)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--locale',default='vi-VN',choices=['vi-VN','en-US'])
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--baseline',action='store_true')
    parser.add_argument('--labs',nargs='+')
    args = parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    repo = Path(__file__).resolve().parents[1]
    with (repo/'docs/level3-v84/catalog-audit.csv').open(encoding='utf-8') as f:
        ids = [r['id'] for r in csv.DictReader(f)]
    assert len(set(ids)) == len(ids) == 300
    if args.labs:
        assert set(args.labs) <= set(ids) and len(set(args.labs)) == len(args.labs)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=['--use-angle='+args.angle])
        try:
            audit(browser,args,args.labs or ids)
        finally:
            browser.close()
