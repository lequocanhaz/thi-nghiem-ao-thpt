"""Verify XLSX projection of dates, formulas, errors and hidden worksheets."""
import base64, io, runpy, sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from playwright.sync_api import sync_playwright

def fixture():
    parts = {
        '[Content_Types].xml': '''<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>''',
        '_rels/.rels': '''<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>''',
        'xl/workbook.xml': '''<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><workbookPr date1904="0"/><sheets><sheet name="Dữ liệu" sheetId="1" r:id="rId1"/><sheet name="Ẩn" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>''',
        'xl/_rels/workbook.xml.rels': '''<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>''',
        'xl/styles.xml': '''<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="165" formatCode="yyyy-mm-dd hh:mm"/></numFmts><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="165"/></cellXfs></styleSheet>''',
        'xl/worksheets/sheet1.xml': '''<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Tên</t></is></c><c r="B1" t="inlineStr"><is><t>Giá trị</t></is></c><c r="C1" t="inlineStr"><is><t>Lỗi</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>Thí nghiệm</t></is></c><c r="B2" s="1"><v>46375.3541666667</v></c><c r="C2" t="e"><v>#DIV/0!</v></c></row><row r="3"><c r="A3"><f>1+1</f></c><c r="B3" t="b"><v>1</v></c></row></sheetData></worksheet>''',
        'xl/worksheets/sheet2.xml': '''<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>không nhập</t></is></c></row></sheetData></worksheet>''',
    }
    buf = io.BytesIO()
    with ZipFile(buf, 'w', ZIP_DEFLATED) as z:
        for name, text in parts.items(): z.writestr(name, text)
    return base64.b64encode(buf.getvalue()).decode()

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks' / 'browser-horizontal-v144.py'))['serve']
html = '<!doctype html><meta charset="utf-8"><main id="app"></main>'
with serve('local') as base, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else None, args=['--mute-audio'])
    page = browser.new_page()
    page.goto(base + '/office/')
    result = page.evaluate('''async b64 => {
      const raw=atob(b64), bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
      const {readWorkbook}=await import('./ooxml.js');
      const got=await readWorkbook(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      return got;
    }''', fixture())
    assert len(result['sheets']) == 1
    rows = result['rows']
    assert rows[1][1].startswith('2026-12-19 08:30'), rows
    assert rows[1][2] == '#DIV/0!', rows
    assert rows[2][0] == '=1+1' and rows[2][1] == 'TRUE', rows
    assert result['sheets'][0]['name'] == 'Dữ liệu'
    print('PASS XLSX dates, formulas, errors, booleans, Unicode, sparse cells and hidden sheets', flush=True)
