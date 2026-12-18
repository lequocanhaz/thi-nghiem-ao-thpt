"""Offline import/reopen tests with generated fixtures only. Optional --readers uses Python libraries."""
import io
import base64
import json
import runpy
import subprocess
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright,expect

serve=runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
math='<math xmlns="http://www.w3.org/1998/Math/MathML"><mfrac><msup><mi>x</mi><mn>2</mn></msup><mn>2</mn></mfrac></math>'
def zip_parts(parts):
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w',zipfile.ZIP_DEFLATED) as z:
        for name,value in parts.items():
            z.writestr(name,value)
    return stream.getvalue()

def odf(kind,parts,flat=False):
    ns=' '.join(f'xmlns:{x}="urn:oasis:names:tc:opendocument:xmlns:{x}:1.0"' for x in ['office','text','table','drawing'])
    root='document' if flat else 'document-content'
    body=f'<office:{root} {ns}><office:body><office:{kind}>{parts}</office:{kind}></office:body></office:{root}>'
    if flat:return body.encode()
    return zip_parts({'mimetype':'application/vnd.oasis.opendocument.'+kind,'content.xml':body})

def epub():
    container='''<?xml version="1.0"?><container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>'''
    opf='''<package><manifest><item media-type="application/xhtml+xml" href="ch1.xhtml" id="ch1"/><item href="ch2.xhtml" id="ch2" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="ch1"/><itemref idref="ch2"/></spine></package>'''
    ch1='<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Cơ học</h1><p>Vận tốc $v=\\frac{s}{t}$</p><table><tr><th>Đại lượng</th><th>Kí hiệu</th></tr><tr><td>Quãng đường</td><td>s</td></tr></table><script>bad()</script></body></html>'
    ch2='<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Nhiệt học</h1><p>Công thức $Q=mc\\Delta t$</p></body></html>'
    return zip_parts({'mimetype':'application/epub+zip','META-INF/container.xml':container,'OEBPS/content.opf':opf,
                      'OEBPS/ch1.xhtml':ch1,'OEBPS/ch2.xhtml':ch2})

def epub_protected(part):
    base=epub()
    stream=io.BytesIO(base)
    out=io.BytesIO()
    with zipfile.ZipFile(stream) as src, zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
        for info in src.infolist(): dst.writestr(info,src.read(info.filename))
        dst.writestr('META-INF/'+part,'<protected/>')
    return out.getvalue()

def workbook():
    book='<workbook xmlns:r="urn:relationships"><sheets><sheet name="Vận tốc" r:id="a"/><sheet name="Lực" r:id="b"/><sheet name="Ẩn" state="hidden" r:id="c"/></sheets></workbook>'
    rels='<Relationships>'+''.join(f'<Relationship Id="{key}" Target="worksheets/{key}.xml" Type="urn:office/worksheet"/>' for key in 'abc')+'</Relationships>'
    def sheet(text):
        return '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>'+text+'</t></is></c></row><row r="2"><c r="A2"><v>2</v></c><c r="B2"><f>A2+3</f><v>5</v></c><c r="C2"><f>A2+6</f></c></row></sheetData></worksheet>'
    return zip_parts({'xl/workbook.xml':book,'xl/_rels/workbook.xml.rels':rels,'[Content_Types].xml':'<Types/>',
        'xl/worksheets/a.xml':sheet('Tốc độ'),'xl/worksheets/b.xml':sheet('F (N)'),'xl/worksheets/c.xml':sheet('Hidden')})

with serve('local') as base, sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--mute-audio'])
    p=b.new_page(viewport={'width':1280,'height':850},reduced_motion='reduce')
    p.set_default_timeout(20000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append('external request') if r.url.startswith('http') and not r.url.startswith(base+'/') else None)
    p.goto(base+'/office/')
    q=p.locator
    label=lambda n:p.get_by_label(n,exact=True)
    def home():
        q('#top .back').click()
        q('.tile.pdf').wait_for()
    def open_file(name,blob):
        q('.tile.docx').wait_for()
        q('#picker').set_input_files(dict(name=name,mimeType='application/octet-stream',buffer=blob))
    def get(name):
        q('.export-file').click()
        with p.expect_download() as result:
            q('#popup').get_by_role('button',name=name,exact=True).click()
        return result.value.path().read_bytes()
    def reject(name,blob):
        open_file(name,blob)
        expect(q('#notice.bad')).to_be_visible()
        assert not q('#editor').count()
        q('.notice-close').click()
    def reopen():
        q('.save-now').click()
        expect(q('#top .save')).to_have_text('Đã lưu trên máy')
        p.reload()
    open_file('numbers.txt','Quang học\nĐơn vị µm'.encode('utf-16'))
    expect(q('#paper')).to_contain_text('Quang học')
    home()
    open_file('bai-hoc.khac','<script>window.bad=1</script>\n∬'.encode())
    expect(q('dialog textarea')).to_have_value('<script>window.bad=1</script>\n∬')
    q('#popup .primary').click()
    expect(q('#paper')).to_contain_text('∬')
    assert not q('#paper script').count()
    home()
    open_file('markdown.md',r"""# Động năng
**Kết quả** \(E=\frac{mv^2}{2}\)
| Tên | Kí hiệu |
| --- | --- |
| Công | $A=Fs$ |
$$\iint_D f(x,y)\,dx\,dy$$
$\invalid{abc}$""".encode())
    expect(q('#paper h1')).to_have_text('Động năng')
    expect(q('#paper strong')).to_have_text('Kết quả')
    expect(q('#paper .eq')).to_have_count(3)
    expect(q('#paper td .eq')).to_have_count(1)
    expect(q('#paper')).to_contain_text(r'\invalid{abc}')
    with zipfile.ZipFile(io.BytesIO(get('Word · DOCX'))) as z:
        doc=ET.fromstring(z.read('word/document.xml'))
        assert len(doc.findall('.//{*}oMath'))==3 and len(doc.findall('.//{*}tbl'))==1
    home()
    open_file('equation.tex',rb'\sqrt{2}')
    expect(q('#paper msqrt')).to_have_count(1)
    home()
    open_file('equation.xml',math.encode())
    expect(q('#paper mfrac msup')).to_have_count(1)
    home()
    open_file('doc.rtf',rb"{\rtf1\ansi\ansicpg1252{\fonttbl{\f0 Arial;}}V\u7853?t l\'ed\par Trang 2{\object HIDDEN}{\*\fldinst HIDDEN}}")
    expect(q('#paper p')).to_have_text(['Vật lí','Trang 2'])
    home()
    reject('broken.pdf',b'abc')
    reject('broken.docx',b'bad zip')
    reject('bad.rtf',rb'{\rtf1 \bin999 x}')
    reject('bad.ods',zip_parts({'mimetype':'application/vnd.oasis.opendocument.spreadsheet','content.xml':'<!DOCTYPE root><root/>','Basic/a':'unknown'}))
    reject('bad.bin',b'\x00\x01\xff')
    print('PASS UTF-16, inert unknown text, Markdown tables and math, TeX, MathML, RTF, invalid formats',flush=True)
    open_file('data.csv','sep=;\r\nTên;Số;Ghi chú\r\n"An; Bình";2,5;"dòng 1\r\ndòng ""2"""\r\nX;=2+2;-12\r\n'.encode('utf-8-sig'))
    expect(label('A2')).to_have_value('An; Bình')
    expect(label('B2')).to_have_value('2,5')
    expect(label('C2')).to_have_value('dòng 1\ndòng "2"')
    expect(label('B3')).to_have_value('=2+2')
    p.once('dialog',lambda d:d.accept())
    csv=get('CSV').decode('utf-8-sig')
    assert '"\'=2+2"' in csv and '"-12"' in csv
    home()
    open_file('sample.tsv','Đo\tTốc độ\n1\t2.0\n'.encode())
    expect(label('B1')).to_have_value('Tốc độ')
    assert '\t' in get('TSV').decode()
    home()
    reject('bad.csv',b'a,"not closed')
    reject('wide.tsv',b'a\t'*52+b'b')
    reject('long.csv',b'a,b\n'*501)
    src=workbook()
    open_file('workbook.dat',src)
    expect(label('A1')).to_have_value('Tốc độ')
    expect(q('.oe-sheet-tab option')).to_have_count(2)
    label('B2').focus()
    expect(q('.oe-formula-original')).to_contain_text('=A2+3')
    expect(label('B2')).to_have_value('5')
    expect(label('C2')).to_have_value('=A2+6')
    q('.oe-sheet-tab').select_option('1')
    expect(label('A1')).to_have_value('F (N)')
    label('A2').fill('9')
    p.get_by_role('button',name='Thêm trang tính').click()
    q('dialog input').fill('Vận tốc')
    q('dialog .primary').click()
    expect(q('dialog .bad')).to_contain_text('đã dùng')
    q('dialog input').fill('Kết quả')
    q('dialog .primary').click()
    label('A1').fill('Lực điện')
    reopen()
    expect(label('A1')).to_have_value('Tốc độ')
    expect(q('.oe-sheet-tab option')).to_have_count(3)
    q('.oe-sheet-tab').select_option('1')
    expect(label('A2')).to_have_value('9')
    q('.oe-sheet-tab').select_option('2')
    expect(label('A1')).to_have_value('Lực điện')
    assert get('Tải bản gốc')==src
    xlsx=get('XLSX')
    with zipfile.ZipFile(io.BytesIO(xlsx)) as z:
        for i in range(3):
            xml=ET.fromstring(z.read(f'xl/worksheets/sheet{i+1}.xml'))
            assert not xml.findall('.//{*}f')
    home()
    open_file('again.xlsx',xlsx)
    expect(q('.oe-sheet-tab option')).to_have_count(3)
    q('.oe-sheet-tab').select_option('2')
    expect(label('A1')).to_have_value('Lực điện')
    home()
    print('PASS CSV/TSV quoting, formula protection, content detection, multiple visible worksheets, cached values and literal export',flush=True)
    for flat in [False,True]:
        text='<text:h text:outline-level="1">Chương 4</text:h><text:p>Công thức '+math+'</text:p>'
        open_file('physics.fodt' if flat else 'physics.odt',odf('text',text,flat))
        expect(q('#paper h1')).to_have_text('Chương 4')
        expect(q('#paper mfrac')).to_have_count(1)
        home()
        def table(name):
            return f'<table:table table:name="{name}"><table:table-row><table:table-cell><text:p>{name}</text:p></table:table-cell><table:table-cell table:number-columns-repeated="1023"/></table:table-row><table:table-row table:number-rows-repeated="1048575"><table:table-cell/></table:table-row></table:table>'
        open_file('physics.fods' if flat else 'physics.ods',odf('spreadsheet',table('Lực')+table('Gia tốc'),flat))
        expect(label('A1')).to_have_value('Lực')
        q('.oe-sheet-tab').select_option('1')
        expect(label('A1')).to_have_value('Gia tốc')
        home()
        page='<drawing:page><drawing:frame><text:p>Điện từ</text:p><text:p>Ví dụ</text:p></drawing:frame></drawing:page>'
        open_file('physics.fodp' if flat else 'physics.odp',odf('presentation',page*2,flat))
        expect(label('Tiêu đề trang chiếu')).to_have_value('Điện từ')
        expect(q('.oe-count')).to_have_text('1 / 2')
        home()
    print('PASS ODT/ODS/ODP and flat XML variants, formula, spreadsheet repetition bounds and slides',flush=True)
    book=epub()
    open_file('physics.epub',book)
    expect(q('#paper h1')).to_have_text('Cơ học')
    expect(q('#paper .eq')).to_have_count(1)
    expect(q('#paper td')).to_have_count(2)
    assert not q('#paper script').count()
    assert get('Tải bản gốc')==book
    q('.export-file').click()
    q('#popup').get_by_role('button',name='Chọn chương khác',exact=True).click()
    expect(q('.section-pick')).to_have_count(2)
    q('.section-pick').nth(1).click()
    expect(q('#paper h1')).to_have_text('Nhiệt học')
    expect(q('#paper .eq')).to_have_count(1)
    assert get('Tải bản gốc')==book
    home()
    reject('encrypted.epub',epub_protected('encryption.xml'))
    reject('rights.epub',epub_protected('rights.xml'))
    print('PASS EPUB spine chapters, tables, math, inert scripts and original bytes',flush=True)
    samples=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('office-legacy.mjs')),'--cases']))
    samples={k:base64.b64decode(v) for k,v in samples.items()}
    open_file('old.dat',samples['word'])
    expect(q('#paper')).to_contain_text('Vật lí α')
    expect(q('#paper')).to_contain_text('Đo giá trị')
    expect(q('#paper')).to_contain_text('Test Thử nghiệm')
    expect(q('#paper')).not_to_contain_text('PRIVATE')
    assert get('Tải bản gốc')==samples['word']
    with zipfile.ZipFile(io.BytesIO(get('Word · DOCX'))) as z:
        assert 'PRIVATE' not in z.read('word/document.xml').decode()
    home()
    open_file('old.xls',samples['sheet'])
    expect(label('A1')).to_have_value('Gia tốc')
    expect(label('B2')).to_have_value('-12')
    expect(label('A3')).to_have_value('Kết quả')
    with zipfile.ZipFile(io.BytesIO(get('XLSX'))) as z:
        assert all(b'PRIVATE' not in z.read(n) for n in z.namelist())
    home()
    open_file('old.ppt',samples['deck'])
    expect(label('Tiêu đề trang chiếu')).to_have_value('Cơ học 2')
    expect(q('.oe-count')).to_have_text('1 / 2')
    with zipfile.ZipFile(io.BytesIO(get('PPTX'))) as z:
        assert 'Đơn vị m/s' in z.read('ppt/slides/slide1.xml').decode()
        assert all(b'PRIVATE' not in z.read(n) for n in z.namelist())
    home()
    for key in ['encrypted','macro','cycle']:reject('invalid.doc',samples[key])
    print('PASS DOC, XLS and PPT import and export, no private parts, protected structures rejected',flush=True)
    def file(name,raw):
        return dict(name=name,mimeType='application/octet-stream',buffer=raw)
    items=[file('nhom.txt',b'one'),file('loi.docx',b'bad'),file('nhom.txt',b'two'),
        file('doc.data',b'preview'),file('ignore.txt',b'ignored')]
    p.set_viewport_size({'width':320,'height':700})
    q('#picker').set_input_files(items)
    q('.batch-list input').last.uncheck()
    expect(q('.batch-status')).to_have_text('Đã chọn 4 / 5')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
    q('.batch-import .primary').click()
    expect(q('.batch-status')).to_have_text('Đã lưu 2 / 4 tệp',timeout=25000)
    expect(q('.batch-list a')).to_have_count(2)
    expect(q('.batch-list .bad')).to_have_count(2)
    stored=p.evaluate("""async()=>{
        const db=await import('./storage.js');
        const files=await db.list();
        return Promise.all(files.filter(m=>['nhom','ignore','doc','loi'].includes(m.name)&&m.name!=='doc')
          .map(async m=>(await db.get(m.id)).source.text()));
    }""")
    assert sorted(stored)==['one','two'],stored
    q('.batch-retry').last.click()
    expect(q('#popup textarea')).to_have_value('preview')
    p.keyboard.press('Escape')
    p.set_viewport_size({'width':1280,'height':800})
    print('PASS batch selection, narrow dialog, separate originals with matching names, errors and deferred preview')
    w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
    m='http://schemas.openxmlformats.org/officeDocument/2006/math'
    body=''.join(f'<w:p><m:oMath><m:r><m:t>x+{n}</m:t></m:r></m:oMath></w:p>' for n in range(1,201))
    body+='<w:p><m:oMath><m:phant><m:e/></m:phant></m:oMath></w:p><w:p><m:oMath><m:r><m:t>∫x</m:t></m:r></m:oMath></w:p>'
    big=zip_parts({'[Content_Types].xml':'<Types/>','word/document.xml':f'<w:document xmlns:w="{w}" xmlns:m="{m}"><w:body>{body}</w:body></w:document>'})
    open_file('long.docx',big)
    expect(q('.section-pick')).to_have_count(2)
    expect(q('.section-pick').last).to_contain_text('201–202')
    q('.section-pick').last.click()
    expect(q('#notice.bad')).to_contain_text('số 201')
    q('.notice-action').click()
    expect(q('#paper .eq-review')).to_have_attribute('data-index','201')
    expect(q('#paper .eq')).to_have_count(1)
    assert get('Tải bản gốc')==big
    q('.export-file').click()
    p.get_by_role('button',name='Mở bản gốc thành bản sao').click()
    q('.section-pick').first.click()
    expect(q('#paper .eq')).to_have_count(200,timeout=30000)
    expect(q('.filename')).to_have_value('long · Phần 1')
    assert get('Tải bản gốc')==big
    home()
    print('PASS DOCX 202 expressions, separate choice, marker 201, source bytes and other section')
    if '--readers' in sys.argv:
        from docx import Document
        from docx.oxml import OxmlElement
        from docx.oxml.ns import qn
        from copy import deepcopy
        from openpyxl import load_workbook
        from PIL import Image
        book=load_workbook(io.BytesIO(xlsx))
        assert book.sheetnames==['Vận tốc','Lực','Kết quả']
        assert book.worksheets[0]['C2'].data_type=='s' and book.worksheets[1]['A2'].value=='9'
        for ext in ('bmp','gif','png','webp','jpeg'):
            raw=io.BytesIO()
            Image.new('RGB',(90,60),'orange').save(raw,format=ext)
            open_file('picture.unknown',raw.getvalue())
            expect(q('.oe-count')).to_have_text('90 × 60 px')
            assert get('Tải bản gốc')==raw.getvalue()
            home()
        print('PASS independent XLSX, GIF, BMP, PNG, WebP, JPEG signature detection')
        doc=Document()
        para=doc.add_paragraph('Ký hiệu ')
        for code in ['F061','F0E5','F0F2','F0B1','F057']:
            sym=OxmlElement('w:sym')
            sym.set(qn('w:font'),'Symbol')
            sym.set(qn('w:char'),code)
            para.add_run()._r.append(sym)
        om=OxmlElement('m:oMath')
        mt=OxmlElement('m:t')
        mt.text='∬x'
        mr=OxmlElement('m:r')
        mr.append(mt)
        om.append(mr)
        para._p.append(om)
        for fmt in ['PNG','JPEG']:
            raw=io.BytesIO()
            Image.new('RGB',(127,78),'green').save(raw,format=fmt)
            doc.add_picture(raw)
        copy=deepcopy(doc.paragraphs[-1]._p)
        copy.find('.//'+qn('a:blip')).set(qn('r:embed'),'rExternal')
        doc.add_paragraph('Ánh sáng')._p.addnext(copy)
        source=io.BytesIO()
        doc.save(source)
        rel='word/_rels/document.xml.rels'
        with zipfile.ZipFile(source) as z:
            parts={path:z.read(path) for path in z.namelist()}
        link=b'<Relationship Id="rExternal" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" TargetMode="External" Target="https://example.invalid/never.png"/>'
        parts[rel]=parts[rel].replace(b'</Relationships>',link+b'</Relationships>')
        # Unrelated customXml and an unreferenced part exceeding the picture cap.
        parts['customXml/item1.xml']=b'<metadata/>'
        parts['word/media/image3.png']=b'0'*(4*1024*1024+1)
        source=zip_parts(parts)
        open_file('science.unknown',source)
        expect(q('#paper')).to_contain_text('Ký hiệu α∑∫±Ω')
        expect(q('#paper')).to_contain_text('Ánh sáng')
        expect(q('#paper')).to_contain_text('[Xem hình trong bản gốc]')
        expect(q('#paper .eq')).to_have_count(1)
        expect(q('#paper img')).to_have_count(2)
        assert q('#paper img').evaluate_all('async a=>{await Promise.all(a.map(i=>i.decode()));return a.every(i=>i.naturalWidth===127&&i.naturalHeight===78)}')
        assert get('Tải bản gốc')==source
        result=get('Word · DOCX')
        assert len(Document(io.BytesIO(result)).inline_shapes)==2
        q('.export-file').click()
        q('#popup').get_by_role('button',name='Mở bản gốc thành bản sao',exact=True).click()
        expect(q('.filename')).to_have_value('science (từ bản gốc)')
        expect(q('#paper img')).to_have_count(2)
        home()
        open_file('round-trip.docx',result)
        expect(q('#paper img')).to_have_count(2)
        expect(q('#paper .eq')).to_have_count(1)
        expect(q('#paper')).to_contain_text('Ký hiệu α∑∫±Ω')
        home()
        print('PASS python-docx pictures, external image marker, Symbol, OMML, original and round-trip')
    assert not errors,errors
    b.close()
