"""Browser smoke test for the independent formula handbook."""
import runpy,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1];serve=runpy.run_path(str(root/'checks/browser-horizontal-v144.py'))['serve'];chrome=sys.argv[1] if len(sys.argv)>1 else None
html='<!doctype html><html lang="vi"><head><link rel="stylesheet" href="office.css"><link rel="stylesheet" href="handbook.css"></head><body><main id="app"></main><dialog id="popup"></dialog><div id="notice" hidden></div></body></html>'
with serve('local') as base,sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=chrome,args=['--mute-audio']);p=b.new_page(viewport={'width':390,'height':850});p.set_content(html);p.route('**/office/test-handbook.html',lambda r:r.fulfill(status=200,content_type='text/html',body=html));p.goto(base+'/office/test-handbook.html');p.evaluate("""async()=>{const {mountHandbook}=await import('./handbook.js');const {loadStyle}=await import('./common.js');await loadStyle('./handbook.css');window.created=[];mountHandbook(document.querySelector('#app'),{create:(name,kind,content)=>{created.push({name,kind,content});return '#x'}})}""")
  p.get_by_role('heading',name='Sổ tay công thức Vật lí',exact=True).wait_for();expect(p.locator('.qh-card').first).to_be_visible();assert p.locator('.qh-card').count()>=16
  p.locator('.qh-control select').first.select_option('12');assert p.get_by_text('Phương trình trạng thái',exact=True).count()==1
  assert p.locator('.qh-card').count()>=16
  p.locator('.qh-control select').nth(1).select_option('extended');assert p.get_by_text('Mạch LC',exact=True).count()==1
  p.locator('.qh-control select').nth(1).select_option('core')
  p.get_by_label('Tìm trong sổ tay', exact=True).fill('phong xa');assert p.get_by_text('Phóng xạ',exact=True).count()==1
  p.get_by_role('button',name='Tạo Docs',exact=True).first.click();p.locator('.qh-search').fill('');p.locator('.qh-control select').first.select_option('10');p.get_by_role('button',name='Luyện tập',exact=True).first.click();assert p.evaluate('created.length')==2;assert p.evaluate('created[1].kind')=='exam';assert p.evaluate('created[1].content.questions.length')==5
  assert p.evaluate('''created[1].content.questions.every((q,i,a)=>q.id&&q.choices.length===4&&q.answer===q.choices[0].id&&new Set(a.map(x=>x.prompt)).size===5)''')
  for width in [320,390]:
    p.set_viewport_size({'width':width,'height':850});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  real=b.new_page(viewport={'width':390,'height':850});real.goto(base+'/office/#handbook');real.get_by_role('heading',name='Sổ tay công thức Vật lí',exact=True).wait_for();assert real.locator('.qh-card').count()>=16
  real.set_viewport_size({'width':320,'height':850});assert real.evaluate('document.documentElement.scrollWidth<=innerWidth');real.close()
  print('PASS handbook browser search, grade filter, responsive actions, Docs and Exam creation',flush=True)
