"""Exam practice and auto-score regression."""
import runpy,sys
from playwright.sync_api import sync_playwright
serve=runpy.run_path('checks/browser-horizontal-v144.py')['serve']
chrome=sys.argv[1] if len(sys.argv)>1 else None
with serve('local') as base, sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=chrome,args=['--mute-audio']);p=b.new_page(viewport={'width':1200,'height':850});p.set_default_timeout(15000)
    p.goto(base+'/office/');p.locator('.tile.exam').click();p.get_by_role('button',name='Lưu',exact=True).click();p.get_by_role('button',name='+ Thêm câu',exact=True).click()
    p.get_by_label('Nội dung câu hỏi',exact=True).fill('Đơn vị của lực là gì?')
    for name,val in zip('ABCD',['N','J','W','Pa']):p.get_by_label('Phương án '+name,exact=True).fill(val)
    p.get_by_label('Đáp án đúng A',exact=True).check();p.get_by_role('button',name='Thi thử',exact=True).click();practice=p.locator('#popup');practice.locator('label').filter(has_text='N').locator('input').check();practice.get_by_role('button',name='Nộp bài và chấm',exact=True).click();practice.get_by_text('Đúng 1/1',exact=False).wait_for();print('PASS practice and scoring',flush=True)
