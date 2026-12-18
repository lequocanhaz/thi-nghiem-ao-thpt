"""Exercise the local PDF reader. Run with CHROMIUM_PATH [--readers] for additional pypdf fixtures."""
import runpy
import sys
import io
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
with serve('local') as base, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--mute-audio'])
    ctx = browser.new_context(viewport={'width': 1366, 'height': 820})
    p = ctx.new_page()
    p.set_content('''<meta charset="utf-8"><style>body{font:22pt Arial}section{break-before:page}</style>
      <section>Vật lí · trang 1<br>∫ dx = x + C</section>
      <section>Điện trường và lực điện</section><section>Trang cuối · điện trường</section>''')
    original = p.pdf(format='A4')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:150]) if m.type == 'error' else None)
    p.on('request', lambda r: errors.append('external') if r.url.startswith('http') and not r.url.startswith(base + '/') else None)
    p.set_default_timeout(20000)
    q = p.locator
    p.goto(base + '/office/')
    q('.tile.pdf').wait_for()

    def load(data):
        q('#picker').set_input_files(dict(name='physics.pdf', mimeType='application/pdf', buffer=data))
        q('.pdf-panel').wait_for()

    def ready(n):
        expect(q('.pdf-number')).to_have_value(str(n))
        expect(q('.pdf-viewport')).to_have_attribute('aria-busy', 'false')
        expect(q('.pdf-status')).to_contain_text(f'Trang {n} / ')
        expect(q('.pdf-canvas')).to_be_visible()

    def download(label):
        q('#top .export-file').click()
        with p.expect_download() as d:
            q('#popup').get_by_role('button', name=label, exact=True).click()
        return d.value.path().read_bytes()

    def home():
        q('#top .back').click()
        q('.tile.pdf').wait_for()

    load(original)
    ready(1)
    expect(q('.pdf-total')).to_have_text('/ 3')
    assert 'Vật lí' in q('.textLayer').text_content()
    q('.pdf-next').click()
    ready(2)
    q('.pdf-number').fill('3')
    q('.pdf-number').press('Enter')
    ready(3)
    q('.pdf-prev').click()
    ready(2)
    q('.pdf-zoom').select_option('page')
    expect(q('.pdf-viewport')).to_have_attribute('aria-busy', 'false')
    width = q('.pdf-canvas').bounding_box()['width']
    q('.pdf-plus').click()
    expect(q('.pdf-viewport')).to_have_attribute('aria-busy', 'false')
    assert q('.pdf-canvas').bounding_box()['width'] > width
    q('.pdf-rotate').click()
    expect(q('.textLayer')).to_have_attribute('data-main-rotation', '90')
    assert q('.pdf-canvas').evaluate('c=>c.width>c.height')
    p.keyboard.press('Control+f')
    query = q('.pdf-find input')
    query.fill('dien truong')
    expect(q('.pdf-find output')).to_have_text('1 / 2')
    q('.pdf-hits .selected').first.wait_for()
    query.press('Enter')
    ready(3)
    query.press('Shift+Enter')
    ready(2)
    query.fill('không xuất hiện')
    expect(q('.pdf-find output')).to_have_text('Không tìm thấy')
    query.press('Escape')
    expect(q('.pdf-find')).to_be_hidden()
    q('.pdf-expand').click()
    expect(q('#top')).to_be_hidden()
    p.keyboard.press('Escape')
    expect(q('#top')).to_be_visible()
    q('.pdf-bookmark').click()
    q('.pdf-notes textarea').fill('Đơn vị đo')
    q('.pdf-cite').click()
    expect(q('#top .save')).to_have_text('Đã lưu trên máy')
    p.reload()
    ready(2)
    expect(q('.pdf-bookmark')).to_have_attribute('aria-pressed', 'true')
    expect(q('.pdf-notes textarea')).to_have_value('Đơn vị đo\n[Trang 2] ')
    assert download('Tải bản gốc') == original
    assert 'Điện trường' in download('Văn bản trang hiện tại · TXT').decode()
    assert download('Trang hiện tại · PNG').startswith(b'\x89PNG')
    assert 'Đơn vị đo' in download('Ghi chú · TXT').decode()
    def export_pages():
        q('#top .export-file').click()
        q('#popup').get_by_role('button',name='Trích trang và ghép PDF',exact=True).click()
        return q('dialog input[aria-label="Phạm vi trang"]')
    pick = export_pages()
    pick.fill('3-1')
    q('dialog .primary').click()
    expect(q('dialog #notice')).to_contain_text('số trang')
    q('#notice .notice-close').click()
    pick.fill('1,3')
    with p.expect_download() as d:
        q('dialog .primary').click()
    part=d.value.path().read_bytes()
    assert part.startswith(b'%PDF')
    pick=export_pages()
    pick.fill('2-3')
    with p.expect_download() as d:
        p.get_by_text('Trích chữ · TXT',exact=True).click()
    parts=d.value.path().read_bytes().decode()
    assert '[Trang 2]' in parts and '[Trang 3]' in parts and '[Trang 1]' not in parts
    pick=export_pages()
    pick.fill('2')
    q('dialog input[type=file]').set_input_files(dict(name='two.pdf',mimeType='application/pdf',buffer=part))
    with p.expect_download() as d:
        q('dialog .primary').click()
    combined=d.value.path().read_bytes()
    assert combined.startswith(b'%PDF') and download('Tải bản gốc')==original
    q('.pdf-thumbs button').last.click()
    ready(3)
    q('.pdf-bookmarks button').click()
    ready(2)
    q('.pdf-crop').click()
    box = q('.pdf-crop-area').bounding_box()
    p.mouse.move(box['x'] + 8, box['y'] + 8)
    p.mouse.down()
    p.mouse.move(box['x'] + 165, box['y'] + 125, steps=4)
    p.mouse.up()
    expect(q('.pdf-snippet')).to_be_visible()
    with p.expect_download() as d:
        q('#popup .primary').click()
    assert d.value.path().read_bytes().startswith(b'\x89PNG')
    origin=p.url
    def convert(spec,visual):
        q('#top .export-file').click()
        q('#popup').get_by_role('button',name='Chuyển PDF sang Docs',exact=True).click()
        q('dialog input').fill(spec)
        q('.pdf-docs-option').nth(0 if visual else 1).click()
    convert('1,3',False)
    expect(q('#paper h2')).to_have_text(['Trang 1','Trang 3'])
    expect(q('#paper')).to_contain_text('Vật lí')
    expect(q('#paper')).to_contain_text('Trang cuối')
    expect(q('#paper')).not_to_contain_text('lực điện')
    p.goto(origin)
    ready(2)
    convert('1-2',True)
    expect(q('#paper img')).to_have_count(2,timeout=25000)
    assert q('#paper img').evaluate_all('async a=>{await Promise.all(a.map(i=>i.decode()));return a.every(i=>i.naturalHeight>1000)}')
    with zipfile.ZipFile(io.BytesIO(download('Word · DOCX'))) as result:
        assert len([n for n in result.namelist() if n.startswith('word/media/')])==2
        assert b'w:type="page"' in result.read('word/document.xml')
    p.goto(origin)
    ready(2)
    q('.pdf-crop').click()
    q('.pdf-crop-area').wait_for(state='visible')
    box=q('.pdf-crop-area').bounding_box()
    p.mouse.move(box['x']+8,box['y']+8)
    p.mouse.down()
    p.mouse.move(box['x']+162,box['y']+120,steps=3)
    p.mouse.up()
    p.get_by_role('button',name='Mở ảnh trong Docs').click()
    expect(q('#paper img')).to_have_count(1)
    p.goto(origin)
    ready(2)
    assert download('Tải bản gốc')==original
    expect(q('.pdf-notes textarea')).to_have_value('Đơn vị đo\n[Trang 2] ')
    print('PASS PDF to Docs by text range, page snapshots and equation crop, PNGs in Word, unchanged notes and original')
    for w, h in [(320, 640), (390, 844), (667, 375), (844, 390), (768, 1024), (1366, 850)]:
        p.set_viewport_size({'width': w, 'height': h})
        p.evaluate("""()=>{document.documentElement.style.setProperty('--text-scale','1.15');
                      document.documentElement.dataset.theme='dark'}""")
        assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth &&
          [...document.querySelectorAll('body,#top,.pdf-tools,.pdf-desk')].every(el=>el.scrollWidth<=el.clientWidth+1)
          && document.querySelector('.pdf-viewport').clientHeight>130"""), (w, h)
    home()
    load(b'%PDF-1.4\nno document\n%%EOF')
    expect(q('.pdf-error')).to_be_visible()
    assert b'no document' in download('Tải bản gốc')
    home()
    print('PASS PDF canvas, text, images, crop, rotation, zoom, navigation, Vietnamese search, notes, responsive controls and broken files')
    if '--readers' in sys.argv:
        from pypdf import PdfWriter, PdfReader
        extracted=PdfReader(io.BytesIO(part)).pages
        merged=PdfReader(io.BytesIO(combined)).pages
        assert len(extracted)==2 and len(merged)==3
        assert 'trang 1' in extracted[0].extract_text() and 'Trang cuối' in extracted[1].extract_text()
        assert 'lực điện' in merged[0].extract_text() and 'trang 1' in merged[1].extract_text() and 'Trang cuối' in merged[2].extract_text()
        print('PASS independent PDF page extraction, range text and append order')
        doc = PdfWriter()
        doc.append_pages_from_reader(PdfReader(io.BytesIO(original)))
        doc.encrypt('fixture-only')
        data = io.BytesIO()
        doc.write(data)
        load(data.getvalue())
        q('dialog input[type=password]').fill('wrong')
        q('dialog input').press('Enter')
        expect(q('dialog .bad')).to_contain_text('chưa đúng')
        q('dialog input').fill('fixture-only')
        q('dialog input').press('Enter')
        ready(1)
        assert not p.evaluate("JSON.stringify(localStorage).includes('fixture-only')")
        assert not p.evaluate("async()=>JSON.stringify(await (await import('./storage.js')).get(location.hash.split('/')[1])).includes('fixture-only')")
        p.reload()
        q('dialog input[type=password]').wait_for()
        p.keyboard.press('Escape')
        expect(q('.pdf-error')).to_be_visible()
        q('.pdf-error button').first.click()
        q('dialog input').fill('fixture-only')
        q('dialog input').press('Enter')
        ready(1)
        home()
        doc = PdfWriter()
        for _ in range(30):
            doc.add_blank_page(width=595, height=842)
        data = io.BytesIO()
        doc.write(data)
        load(data.getvalue())
        ready(1)
        expect(q('.pdf-status')).to_contain_text('Không có lớp chữ')
        convert('1',False)
        expect(q('.dialog-body .bad')).to_contain_text('Không có lớp chữ')
        p.keyboard.press('Escape')
        q('.pdf-more').click()
        q('.pdf-thumbs button').last.click()
        ready(30)
        q('.pdf-search').click()
        query.fill('hình')
        expect(q('.pdf-find output')).to_have_text('Không có lớp chữ')
        home()
        print('PASS protected PDF retry and cancel, password not persisted, 30 pages without text')
    q('#top .settings-button').click()
    q('.offline-action').click()
    expect(q('#notice')).to_contain_text('Đã lưu ứng dụng', timeout=45000)
    p.keyboard.press('Escape')
    ctx.set_offline(True)
    p.reload()
    q('.tile.pdf').wait_for()
    load(original)
    ready(1)
    p.reload()
    ready(1)
    assert download('Tải bản gốc') == original
    assert not errors, errors
    print('PASS offline PDF reader, reopen and original bytes without third-party requests')
    browser.close()
