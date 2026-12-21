"""Verify the local Sheets graph and linear fit at desktop and narrow widths."""
import runpy
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
serve=runpy.run_path(str(root/'checks'/'browser-horizontal-v144.py'))['serve']
chrome=sys.argv[1] if len(sys.argv)>1 else None
widths=[int(s) for s in sys.argv[2:]] or [1280,390]

def exercise(page,base,width):
    q=page.locator
    page.set_default_timeout(5000)
    page.goto(base+'/office/')
    q('button.tile.xlsx').click()
    q('#popup input').fill('Đồ thị Hooke')
    q('#popup .primary').click()
    expect(q('.oe-xlsx')).to_be_visible()
    cell=lambda address:page.get_by_label(address,exact=True)
    values={
      'A1':'Độ dãn (m)','B1':'Lực (N)',
      'A2':'0,10','B2':'2','A3':'0,20','B3':'4','A4':'0,30','B4':'6'
    }
    for address,value in values.items():cell(address).fill(value)
    page.get_by_role('tab',name='Dữ liệu',exact=True).click()
    page.get_by_role('button',name='Đồ thị số liệu',exact=True).click()
    dialog=q('#popup')
    expect(dialog).to_be_visible()
    expect(dialog.locator('svg[role="img"]')).to_have_count(1)
    expect(dialog.locator('circle')).to_have_count(3)
    expect(dialog).to_contain_text('R² = 1')
    expect(dialog).to_contain_text('Định luật Hooke')
    # Close the modal, change a source cell, and reopen the chart. The next
    # render must use the updated measurement table.
    dialog.get_by_role('button',name='Đóng',exact=True).click()
    cell('B4').fill('không phải số')
    page.get_by_role('button',name='Đồ thị số liệu',exact=True).click()
    dialog=q('#popup')
    expect(dialog.locator('circle')).to_have_count(2)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,page.url)
    print('PASS graph',width,flush=True)

with serve('local') as base,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--mute-audio'])
    for width in widths:
        page=browser.new_page(viewport={'width':width,'height':810},is_mobile=width<600,has_touch=width<600)
        try:exercise(page,base,width)
        finally:page.close()
    browser.close()
