"""Quanh Office browser integration. Optional args: Chrome path, then viewport widths."""
import base64
import json
from pathlib import Path
import runpy
import struct
import sys
import zipfile
import xml.etree.ElementTree as ET

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks/browser-horizontal-v144.py'))['serve']
chrome = sys.argv[1] if len(sys.argv) > 1 else None
widths = [int(s) for s in sys.argv[2:]] or [1280,320,390]


def exercise(page,base,width):
    q=page.locator
    page.set_default_timeout(4500)
    page.goto(base+'/office/')
    if width<600:
        q('#top .theme').tap()
        expect(q('html')).to_have_attribute('data-theme','dark')
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))

    def check_layout():
        expect(q('.office-editor')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,page.url)
        assert not errors,errors

    def press(label):
        b=page.get_by_role('button',name=label,exact=True)
        if width<600:
            b.tap()
        else:
            b.click()

    def create(kind):
        q('button.tile.'+kind).click()
        q('#popup input').fill('Quanh '+kind)
        q('#popup .primary').click()
        check_layout()

    def reopen():
        press('Lưu')
        expect(q('#top .save')).to_have_text('Đã lưu trên máy')
        page.reload()
        check_layout()

    def download(label,extension):
        press('Tải xuống')
        with page.expect_download() as info:
            press(label)
        assert info.value.suggested_filename.endswith('.'+extension)
        return info.value.path()

    def home():
        q('#top .back').click()
        expect(q('button.tile.xlsx')).to_be_visible()

    def upload(data,kind,ext=None):
        with page.expect_file_chooser() as fc:
            q('aside button.primary').click()
        fc.value.set_files({'name':'Roundtrip.'+(ext or kind),'buffer':data,'mimeType':'application/octet-stream'})
        check_layout()
        expect(q('.oe-'+kind)).to_be_visible()

    create('xlsx')
    cell=lambda s:page.get_by_label(s,exact=True)
    cell('A1').fill('Họ tên')
    press('+ Hàng')
    cell('A2').fill('<b>Nguyễn An</b>')
    press('+ Cột')
    cell('B2').fill('2,5')
    cell('B1').fill('3.5')
    bar = cell('Nội dung ô')
    expect(bar).to_have_value('3.5')
    expect(q('.oe-entry button')).to_have_text('B1')
    expect(q('.oe-grid .oe-current')).to_have_count(3)
    bar.fill('5')
    expect(cell('B1')).to_have_value('5')
    expect(q('.oe-caption')).to_contain_text('Cột B · 2 ô số · Tổng 7,5')
    expect(q('.oe-caption')).to_contain_text('Trung bình 3,75')
    bar.fill('3.5')
    bar.press('Enter')
    expect(cell('B1')).to_be_focused()
    expect(q('.oe-caption')).to_contain_text('Cột B · 2 ô số · Tổng 6')
    expect(q('.oe-caption')).to_contain_text('Nhỏ nhất 2,5 · Lớn nhất 3,5')
    def paste(text):
        cell('A1').evaluate("""(el,text)=>{
           el.focus();const data=new DataTransfer();data.setData('text/plain',text);
           el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
        }""",text)
    paste('Tiêu đề\tĐo\tGhi chú\r\nAn\t2,5\t=2+3\r\nBình\t3.5\t<em>OK</em>\r\n')
    expect(cell('C2')).to_have_value('=2+3')
    expect(cell('C3')).to_have_value('<em>OK</em>')
    paste('x\t'*52+'x')
    expect(q('.oe-msg')).to_contain_text('Vượt giới hạn')
    expect(cell('A1')).to_have_value('Tiêu đề')
    reopen()
    expect(cell('A3')).to_have_value('Bình')
    sheet=download('XLSX','xlsx')
    with zipfile.ZipFile(sheet) as z:
        xml=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        assert not list(xml.iterfind('.//{*}f'))
        assert '=2+3' in ''.join(xml.itertext())
    home()
    upload(sheet.read_bytes(),'xlsx')
    expect(cell('A3')).to_have_value('Bình')
    expect(cell('C2')).to_have_value('=2+3')
    assert download('Tải bản gốc','xlsx').read_bytes()==sheet.read_bytes()
    measurement={
        'schema':'quanh.measurements/1',
        'datasetId':'browser-measurements-01',
        'source':{'type':'simulation','labId':'pendulum'},
        'columns':[
            {'key':'lengthM','label':'Chiều dài','unit':'m'},
            {'key':'periodS','label':'Chu kì','unit':'s'}
        ],
        'rows':[
            {'id':'r1','recordedAt':'2026-12-22T00:00:00.000Z','values':{'lengthM':'0.40','periodS':'1.27'}},
            {'id':'r2','recordedAt':None,'values':{'lengthM':'0.60','periodS':'1.55'}}
        ]
    }
    home()
    measurement_bytes=json.dumps(measurement,ensure_ascii=False).encode()
    upload(measurement_bytes,'xlsx','json')
    expect(cell('A1')).to_have_value('Chiều dài (m)')
    expect(cell('B2')).to_have_value('1.27')
    expect(q('#notice')).to_contain_text('Đã nhập 2 số đo')
    assert download('Tải bản gốc','json').read_bytes()==measurement_bytes
    home()
    create('xlsx')
    paste('\n'.join('row '+str(i) for i in range(1,30)))
    press('Nhóm hàng sau')
    expect(cell('A29')).to_have_value('row 29')
    press('Nhóm hàng trước')
    expect(cell('A1')).to_have_value('row 1')
    home()

    create('pptx')
    title=cell('Tiêu đề trang chiếu')
    body=cell('Nội dung trang chiếu')
    title.fill('Vật lí')
    body.fill('Đo tốc độ\nv = s / t')
    press('Nhân bản')
    expect(title).to_have_value('Vật lí')
    expect(body).to_have_value('Đo tốc độ\nv = s / t')
    title.fill('Bản sao')
    page.once('dialog',lambda d:d.accept())
    press('Xóa trang')
    expect(title).to_have_value('Vật lí')
    press('+ Trang chiếu')
    title.fill('Ví dụ')
    body.fill('<em>Quan sát</em>')
    thumbs = q('.oe-rail button')
    expect(thumbs).to_have_count(2)
    expect(thumbs.last).to_contain_text('<em>Quan sát</em>')
    expect(q('.oe-mini em')).to_have_count(0)
    thumbs.last.press('ArrowLeft')
    expect(thumbs.first).to_have_attribute('aria-current','true')
    expect(title).to_have_value('Vật lí')
    thumbs.first.press('ArrowRight')
    expect(thumbs.last).to_have_attribute('aria-current','true')
    press('Trình chiếu')
    expect(q('.oe-show h2')).to_have_text('Ví dụ')
    expect(q('.oe-show em')).to_have_count(0)
    press('Trước')
    expect(q('.oe-show h2')).to_have_text('Vật lí')
    press('Sau')
    press('Đóng')
    reopen()
    expect(title).to_have_value('Vật lí')
    expect(body).to_have_value('Đo tốc độ\nv = s / t')
    slides=download('PPTX','pptx')
    with zipfile.ZipFile(slides) as z:
        slide=ET.fromstring(z.read('ppt/slides/slide2.xml'))
        assert '<em>Quan sát</em>' in ''.join(slide.itertext())
    home()
    upload(slides.read_bytes(),'pptx')
    expect(body).to_have_value('Đo tốc độ\nv = s / t')
    q('.oe-rail button').nth(1).click()
    expect(title).to_have_value('Ví dụ')
    expect(body).to_have_value('<em>Quan sát</em>')
    press('+ Trang chiếu')
    press('Xóa trang')
    expect(q('.oe-count')).to_have_text('2 / 2')
    home()

    for ext in ['png','jpeg','webp']:
        data=page.evaluate("""ext=>{
          const c=document.createElement('canvas');c.width=640;c.height=320;
          const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,320,320);
          ctx.fillStyle='blue';ctx.fillRect(320,0,320,320);
          return c.toDataURL('image/'+ext).split(',')[1]
        }""",ext)
        raw=base64.b64decode(data)
        upload(raw,'image',ext)
        expect(q('.oe-count')).to_have_text('640 × 320 px')
        press('Xoay 90°')
        expect(q('.oe-count')).to_have_text('320 × 640 px')
        size=cell('Rộng (px)')
        size.fill('9000')
        size.blur()
        expect(q('.oe-msg')).to_contain_text('16 triệu')
        size.fill('80')
        size.blur()
        expect(q('.oe-count')).to_have_text('80 × 160 px')
        reopen()
        expect(q('.oe-count')).to_have_text('80 × 160 px')
        assert download('Tải bản gốc',ext).read_bytes()==raw
        img=download('PNG','png').read_bytes()
        assert img[:8]==b'\x89PNG\r\n\x1a\n'
        assert struct.unpack('>II',img[16:24])==(80,160)
        press('Ảnh gốc')
        expect(q('.oe-count')).to_have_text('640 × 320 px')
        home()
        upload(img,'image','png')
        expect(q('.oe-count')).to_have_text('80 × 160 px')
        assert page.evaluate("""()=>{
          const ctx=document.querySelector('.oe-picture canvas').getContext('2d');
          return ctx.getImageData(40,40,1,1).data[0]>235 && ctx.getImageData(40,120,1,1).data[2]>235;
        }""")
        home()
    assert not errors,errors
    print('PASS',width,'Sheets, Slides, PNG/JPEG/WebP, autosave, reopen, roundtrip, original',flush=True)


with serve('local') as base, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,args=['--mute-audio'])
    for w in widths:
        page=browser.new_page(viewport={'width':w,'height':810},is_mobile=w<600,has_touch=w<600)
        try:
            exercise(page,base,w)
        except Exception:
            print(page.url,page.locator('#notice').text_content())
            raise
        finally:
            page.close()
    browser.close()
