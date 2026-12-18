"""python -B checks/browser-office-ribbon.py CHROME

Generate a small external Word document in memory. Never use a user's files.
"""
from base64 import b64encode
from io import BytesIO
from pathlib import Path
import runpy
import sys
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
M = 'http://schemas.openxmlformats.org/officeDocument/2006/math'


def docx(equation):
    body = f'''<w:document xmlns:w="{W}" xmlns:m="{M}"><w:body>
      <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Ví dụ</w:t></w:r></w:p>
      <w:tbl><w:tblGrid><w:gridCol w:w="4200"/><w:gridCol w:w="1800"/></w:tblGrid>
        <w:tr><w:trPr><w:tblHeader/></w:trPr>
          <w:tc><w:tcPr><w:shd w:fill="DDEEFF"/></w:tcPr><w:p><w:r><w:t>Công thức</w:t></w:r></w:p></w:tc>
          <w:tc><w:p><w:r><w:t>Ghi chú</w:t></w:r></w:p></w:tc></w:tr>
        <w:tr><w:tc><w:p>{equation}</w:p></w:tc>
          <w:tc><w:p><w:r><w:t>A</w:t></w:r></w:p></w:tc></w:tr>
      </w:tbl></w:body></w:document>'''
    buffer = BytesIO()
    with ZipFile(buffer, 'w', ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                   '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        z.writestr('word/document.xml', body)
    return buffer.getvalue()


def expression():
    return '''<m:oMathPara><m:oMath>
      <m:nary><m:naryPr><m:chr m:val="∫"/></m:naryPr>
        <m:sub><m:r><m:t>0</m:t></m:r></m:sub><m:sup><m:r><m:t>∞</m:t></m:r></m:sup>
        <m:e><m:sSubSup><m:e><m:r><m:t>x</m:t></m:r></m:e>
          <m:sub><m:r><m:t>i</m:t></m:r></m:sub><m:sup><m:r><m:t>2</m:t></m:r></m:sup>
        </m:sSubSup></m:e></m:nary><m:r><m:t>dx</m:t></m:r>
      </m:oMath><m:oMath>
        <m:f><m:fPr><m:type m:val="skw"/></m:fPr>
          <m:num><m:r><m:t>a+b</m:t></m:r></m:num>
          <m:den><m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>
          <m:e><m:r><m:t>α+β</m:t></m:r></m:e></m:rad></m:den>
        </m:f></m:oMath></m:oMathPara>'''


def check(page):
    q = page.locator
    tab = lambda name: page.get_by_role('tab', name=name, exact=True).click()
    button = lambda name: page.get_by_role('button', name=name, exact=True).click()
    home = lambda: q('#top .back').click()
    label = lambda name: page.get_by_label(name, exact=True)

    def load(data, ext='docx'):
        q('.tile.docx').wait_for()
        q('#picker').set_input_files(dict(name='Test.' + ext, buffer=data, mimeType='application/octet-stream'))

    def create(ext):
        q('.tile.' + ext).click()
        q('#popup input').fill('Test ' + ext)
        q('#popup .primary').click()

    def save_reload():
        q('#top .save-now').click()
        expect(q('#top .save')).to_have_text('Đã lưu trên máy')
        page.reload()

    def download(name):
        q('#top .export-file').click()
        with page.expect_download() as item:
            button(name)
        return item.value.path().read_bytes()

    for unsupported in ['<m:oMath><m:phant><m:e/></m:phant></m:oMath>',
                        '<w:r><w:instrText> EQ (a,b) </w:instrText></w:r>',
                        '<w:object><o:OLEObject xmlns:o="urn:schemas-microsoft-com:office:office" ProgID="Equation.3"/></w:object>']:
        load(docx(unsupported))
        expect(q('#notice.bad')).to_be_visible()
        expect(q('#notice.bad')).to_contain_text('công thức')
        assert page.evaluate("async()=> (await (await import('./storage.js')).list()).length") == 0
        button('Đóng thông báo')
        expect(q('#notice')).to_be_hidden()
    # One unsupported object must not hide any of its neighbours or silently
    # become guessed text in an exported document. Recovery is explicit.
    good='<m:oMath><m:r><m:t>x</m:t></m:r></m:oMath>'
    bad='<m:oMath><m:phant><m:e><m:r><m:t>unknown</m:t></m:r></m:e></m:phant></m:oMath>'
    problem=docx(good*19+bad+'<m:oMath><m:r><m:t>∬y</m:t></m:r></m:oMath>')
    load(problem)
    expect(q('#notice.bad')).to_contain_text('số 20')
    assert page.evaluate("async()=> (await (await import('./storage.js')).list()).length") == 0
    button('Mở bản có đánh dấu')
    expect(q('#paper .eq')).to_have_count(20)
    expect(q('#paper .eq-review')).to_have_attribute('data-index','20')
    assert download('Tải bản gốc') == problem
    save_reload()
    expect(q('#paper .eq-review')).to_have_count(1)
    q('#top .export-file').click()
    expect(q('#popup .bad')).to_contain_text('1 công thức')
    page.once('dialog', lambda dialog: dialog.dismiss())
    button('Word · DOCX')
    q('.busy').wait_for(state='hidden')
    page.once('dialog', lambda dialog: dialog.accept())
    with ZipFile(BytesIO(download('Word · DOCX'))) as z:
        xml=ET.fromstring(z.read('word/document.xml'))
        assert len(xml.findall('.//{*}oMath')) == 20
        assert 'Công thức Word số 20' in ''.join(xml.itertext()) and not xml.findall('.//{*}phant')
    q('.eq-count').click()
    expect(q('.eq-index-row')).to_have_count(21)
    q('.eq-index input[type=search]').fill('∬')
    expect(q('.eq-index-row')).to_have_count(1)
    q('.eq-index input[type=search]').fill('20')
    expect(q('.eq-index-row')).to_have_count(1)
    q('.eq-index input[type=search]').fill('')
    q('.eq-filter input').check()
    expect(q('.eq-index-row')).to_have_count(1)
    button('Sửa mục 20')
    q('.eq-symbols').select_option('2')
    q('.eq-samples').get_by_role('button',name=r'\iint',exact=True).click()
    expect(label('LaTeX')).to_have_value(r'\iint')
    label('LaTeX').fill(r'\iint_D f(x,y)\,dx\,dy')
    label('LaTeX').press('Control+Enter')
    expect(q('#paper .eq-review')).to_have_count(0)
    expect(q('#paper .eq')).to_have_count(21)
    button('Hoàn tác')
    expect(q('#paper .eq-review')).to_have_count(1)
    button('Làm lại')
    save_reload()
    expect(q('#paper .eq')).to_have_count(21)
    expect(q('#paper .eq-review')).to_have_count(0)
    assert download('Tải bản gốc') == problem
    with ZipFile(BytesIO(download('Word · DOCX'))) as z:
        xml=ET.fromstring(z.read('word/document.xml'))
        assert len(xml.findall('.//{*}oMath')) == 21 and len(xml.findall('.//{*}nary')) == 2
    home()
    print('PASS opt-in recovery of equation 20/21, edit, marker warning, native export and original bytes')
    original = docx(expression())
    load(original)
    expect(q('#paper h1')).to_have_text('Ví dụ')
    expect(q('#paper th')).to_have_count(2)
    expect(q('#paper td .eq')).to_have_count(2)
    expect(q('#paper td mfrac msqrt')).to_have_count(1)
    expect(q('#paper td msubsup')).to_have_count(2)
    assert download('Tải bản gốc') == original
    with ZipFile(BytesIO(download('Word · DOCX'))) as z:
        xml = ET.fromstring(z.read('word/document.xml'))
        assert len(xml.findall('.//{*}tc//{*}oMath')) == 2
        assert xml.find('.//{*}f/{*}den/{*}rad') is not None
        assert xml.find('.//{*}nary/{*}sub/{*}r/{*}t').text == '0'
        assert xml.find('.//{*}nary/{*}sup/{*}r/{*}t').text == '∞'
        assert xml.find('.//{*}nary/{*}e/{*}sSubSup') is not None
        assert xml.find('.//{*}tblHeader') is not None
    for width in [320, 390, 905, 1366]:
        page.set_viewport_size({'width': width, 'height': 820})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert q('#paper .eq').evaluate_all('list=>list.every(e=>e.scrollWidth<=e.clientWidth+1)')
    eq = q('#paper .eq').last
    original_tex = eq.get_attribute('data-tex')
    source = label('LaTeX')
    eq.click()
    assert source.evaluate('e=>e.selectionStart===e.value.length')
    q('.eq-samples button').first.click()
    expect(source).to_have_value(original_tex + r'\frac{a}{b}')
    button('Khôi phục')
    expect(source).to_have_value(original_tex)
    # Use an isolated in-memory clipboard. Never touch the system clipboard.
    page.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
        writeText:async value=>{window.copied=value}
    }})&&true""")
    button('Chép LaTeX')
    expect(q('#popup #notice')).to_contain_text('LaTeX')
    assert page.evaluate('window.copied') == original_tex
    button('Đóng thông báo')
    button('Chép MathML')
    expect(q('#popup #notice')).to_contain_text('MathML')
    copied = ET.fromstring(page.evaluate('window.copied'))
    assert copied.find('.//{*}annotation').text == original_tex
    button('Đóng thông báo')
    page.evaluate("""()=>{navigator.clipboard.writeText=async()=>{throw new DOMException('Blocked','NotAllowedError')}}""")
    button('Chép MathML')
    fallback = q('.eq-copy')
    expect(fallback).to_be_focused()
    assert fallback.evaluate('e=>e.value===window.copied&&e.selectionStart===0&&e.selectionEnd===e.value.length')
    expect(source).to_have_value(original_tex)
    page.evaluate("delete navigator.clipboard")
    source.fill('x')
    expect(fallback).to_be_hidden()
    button('Khôi phục')
    for width, height in [(320,640), (375,812), (667,375), (844,390)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.evaluate("""()=>{
          document.documentElement.style.setProperty('--text-scale','1.15');
          document.documentElement.dataset.theme='dark';
        }""")
        button('Giải tích')
        page.evaluate('document.fonts.ready')
        assert q('#popup').evaluate('''d=>{
          d.scrollTop=0;
          const box=d.getBoundingClientRect();
          const fits=el=>{
            const r=el.getBoundingClientRect();
            return r.top>=box.top && r.bottom<=box.bottom+1 && r.left>=box.left && r.right<=box.right+1;
          };
          return d.scrollWidth<=d.clientWidth+1 &&
            [...d.querySelectorAll('.eq-preview,textarea,.eq-actions button')].every(fits);
        }'''), (width,height)
    page.evaluate("document.documentElement.style.setProperty('--text-scale','1')")
    for width in [320, 390, 905, 1366]:
        page.set_viewport_size({'width': width, 'height': 780})
        page.evaluate("theme=>document.documentElement.dataset.theme=theme", 'dark' if width == 320 else 'light')
        for category in ['Cơ bản', 'Giải tích', 'Ma trận', 'Khoa học']:
            button(category)
            assert q('.eq-samples button').evaluate_all(
                'list=>list.length>=4&&list.every(e=>e.scrollWidth<=e.clientWidth+1)')
        source.fill('+'.join(['x']*60))
        assert q('#popup').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert q('.eq-preview').evaluate('''e=>{
          const text=e.querySelector('.katex-display');
          e.scrollLeft=0;
          const left=text.getBoundingClientRect().left>=e.getBoundingClientRect().left;
          e.scrollLeft=e.scrollWidth;
          return left&&e.scrollLeft>0&&text.getBoundingClientRect().right<=e.getBoundingClientRect().right+1;
        }''')
    source.fill(r'\sqrt{')
    expect(source).to_have_attribute('aria-invalid','true')
    expect(q('.eq-actions .primary')).to_be_disabled()
    expect(q('.eq-note.warning')).to_be_visible()
    source.press('Control+Enter')
    expect(q('#popup')).to_be_visible()
    button('Khôi phục')
    expect(source).not_to_have_attribute('aria-invalid','true')
    button('Áp dụng')
    expect(eq).to_have_attribute('data-tex', original_tex)
    # Editing an existing equation must not add spaces or duplicate nodes.
    extra_text = "e=>{const x=e.cloneNode(true);x.querySelectorAll('.eq').forEach(m=>m.remove());return x.textContent}"
    surrounding = q('#paper').evaluate(extra_text)
    eq.press('Space')
    expect(source).to_have_value(original_tex)
    source.press('Escape')
    expect(eq).to_be_focused()
    eq.press('Enter')
    expect(source).to_have_value(original_tex)
    source.fill(r'\sin^2 x')
    source.press('Control+Enter')
    expect(eq).to_have_attribute('data-tex', r'\sin^2 x')
    assert q('#paper').evaluate(extra_text) == surrounding
    eq.click()
    source.fill(r'\frac{7}{\sqrt{3}}')
    button('Áp dụng')
    assert q('#paper').evaluate(extra_text) == surrounding
    save_reload()
    expect(q('#paper .eq').last).to_have_attribute('data-tex', r'\frac{7}{\sqrt{3}}')
    expect(q('#paper td')).to_have_count(2)
    tab('Bố cục')
    q('.doc-preset:visible').first.click()
    page.get_by_role('tab', name='Xem', exact=True).click()
    expect(page.get_by_role('tab', name='Xem', exact=True)).to_have_attribute('aria-selected', 'true')
    button('125%')
    expect(q('.zoom-value')).to_have_text('125%')
    tab('Chèn')
    q('.doc-math-example').first.click()
    expect(q('#paper .eq')).to_have_count(3)
    home()
    q('.tile.docx').wait_for()
    old, edited = page.evaluate("""async base64=>{
      const db=await import('./storage.js'), doc=await import('./document.js'), io=await import('./ooxml.js');
      const src=new File([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],'Test.docx');
      const plain=doc.sanitize(doc.plain((await io.readOffice(src,'docx')).text));
      const a=await db.create('a','docx',plain,src);
      plain.blocks[0].kids=['Edited'];
      const b=await db.create('b','docx',plain,src);
      return [a.id,b.id];
    }""", b64encode(original).decode())
    base = page.url.split('#')[0] + '#docs/'
    page.goto(base + old)
    expect(q('#paper .eq')).to_have_count(2)
    page.goto(base + edited)
    expect(q('#paper')).to_contain_text('Edited')
    expect(q('#paper .eq')).to_have_count(0)
    q('#top .export-file').click()
    button('Mở bản gốc thành bản sao')
    expect(q('#paper .eq')).to_have_count(2)
    assert page.url != base + edited
    page.goto(base + edited)
    expect(q('#paper')).to_contain_text('Edited')
    home()
    print('PASS Word OMML, tables, edit/reload, native XML, legacy recovery, fail closed')

    create('xlsx')
    for cell, value in [('A1','Cột'), ('A2','10'), ('A3','3')]:
        label(cell).fill(value)
    tab('Dữ liệu')
    button('Tăng dần')
    expect(label('A2')).to_have_value('3')
    q('.oe-entry button').click()
    label('Địa chỉ ô').fill('AZ500')
    label('Địa chỉ ô').press('Enter')
    expect(label('AZ500')).to_be_focused()
    tab('Xem')
    button('Đường lưới')
    expect(q('.oe-no-lines')).to_be_visible()
    save_reload()
    expect(label('A2')).to_have_value('3')
    rows = page.evaluate("async()=> (await (await import('./storage.js')).body(location.hash.split('/')[1])).rows")
    assert rows == [['Cột'], ['3'], ['10']], 'Visiting an empty cell must not change saved data'
    home()

    create('pptx')
    title = label('Tiêu đề trang chiếu')
    title.fill('A')
    button('+ Trang chiếu')
    title.fill('B')
    button('Lên trước')
    tab('Thiết kế')
    q('[data-theme-key=orbit]').click()
    tab('Trình chiếu')
    button('Từ đầu')
    expect(q('.oe-show')).to_contain_text('B')
    page.keyboard.press('End')
    expect(q('.oe-show')).to_contain_text('A')
    page.keyboard.press('Escape')
    save_reload()
    expect(title).to_have_value('B')
    tab('Thiết kế')
    expect(q('[data-theme-key=orbit]')).to_have_attribute('aria-pressed', 'true')
    result = download('PPTX')
    with ZipFile(BytesIO(result)) as z:
        assert b'162344' in z.read('ppt/slideMasters/slideMaster1.xml')
    home()
    load(result, 'pptx')
    tab('Thiết kế')
    expect(q('[data-theme-key=orbit]')).to_have_attribute('aria-pressed', 'true')
    q('#top .export-file').click()
    expect(q('#export-advice')).to_have_count(0)
    page.keyboard.press('Escape')
    multiline = 'Động năng\nLớp 10'
    title.fill(multiline)
    dense = '\n'.join('Quan sát thí nghiệm số ' + str(i) for i in range(1, 26))
    label('Nội dung trang chiếu').fill(dense)
    q('#top .export-file').click()
    expect(q('#export-advice')).to_contain_text('Trang 1 có nhiều chữ')
    expect(page.get_by_role('button', name='PPTX', exact=True)).to_have_attribute('aria-describedby', 'export-advice')
    page.keyboard.press('Escape')
    result = download('PPTX')
    with ZipFile(BytesIO(result)) as z:
        slide = ET.fromstring(z.read('ppt/slides/slide1.xml'))
        body = slide.findall('.//{*}sp')[1]
        assert int(body.find('.//{*}defRPr').get('sz')) < 1800
        assert '\n'.join(s.text for s in body.findall('.//{*}t')) == dense
    home()
    load(result, 'pptx')
    expect(title).to_have_value(multiline)
    expect(label('Nội dung trang chiếu')).to_have_value(dense)
    label('Nội dung trang chiếu').fill('Bài tập mới')
    save_reload()
    expect(title).to_have_value(multiline)
    expect(label('Nội dung trang chiếu')).to_have_value('Bài tập mới')
    print('PASS Sheets virtual cells and sorting, Slides reorder, theme, play, PPTX')


if __name__ == '__main__':
    with serve('local') as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--mute-audio'])
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(15000)
        page.set_default_navigation_timeout(30000)
        page.goto(origin + '/office/')
        check(page)
        assert not errors, errors
        browser.close()
