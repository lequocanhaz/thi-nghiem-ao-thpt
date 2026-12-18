"""File menu regression. Run python checks/browser-office-file-menu.py CHROME_PATH."""
import runpy, sys
from playwright.sync_api import sync_playwright
serve=runpy.run_path('checks/browser-horizontal-v144.py')['serve']
chrome=sys.argv[1] if len(sys.argv)>1 else None
with serve('local') as base, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--mute-audio'])
    page=browser.new_page(viewport={'width':1200,'height':800});page.set_default_timeout(15000)
    page.goto(base+'/office/');page.locator('.tile.docx').click();page.get_by_role('textbox',name='Đặt tên',exact=True).fill('Menu Tệp');page.get_by_role('button',name='Lưu',exact=True).click()
    page.get_by_role('button',name='Tệp',exact=True).first.click()
    for name in ['Mở tệp mới','Tạo tài liệu mới cùng loại','Lưu bản sao','Đổi tên','In tài liệu','Đóng tài liệu']:
        assert page.get_by_role('button',name=name,exact=True).count()==1,name
    # The chooser must open while the click still carries user activation.
    with page.expect_file_chooser() as chooser:
        page.get_by_role('button',name='Mở tệp mới',exact=True).click()
    assert chooser.value.is_multiple()
    print('PASS Office file menu open, new, copy, rename, print and close',flush=True)
