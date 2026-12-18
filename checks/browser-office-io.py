"""python -B checks/browser-office-io.py CHROMIUM_PATH [--readers] [--word] [--excel-powerpoint]

Run only against local dist. Playwright drives the actual Worker and DOMParser.
Optional checks use preinstalled Python readers or desktop Office on Windows.
Never upload content. Only newly generated fixtures may be passed to Office.
"""
import argparse
from base64 import b64encode, b64decode
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZIP_DEFLATED
import os
import runpy
import subprocess

from playwright.sync_api import sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name("browser-horizontal-v144.py")))["serve"]
WORD = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
MATH = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"
SHEET = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
THEMES = {"sunrise": ("FFFFFF", "E3642B"), "lagoon": ("F0FBFA", "07847D"),
          "orbit": ("162344", "8BBFFF"), "paper": ("FFFFFF", None)}


def b64(content):
    return b64encode(content).decode("ascii")


def pack(parts):
    buffer = BytesIO()
    with ZipFile(buffer, "w", compression=ZIP_DEFLATED) as file:
        for path, content in parts.items():
            file.writestr(path, content)
    return buffer.getvalue()


def xmlparts(data):
    with ZipFile(BytesIO(data)) as file:
        assert not file.testzip()
        parts = {path: file.read(path) for path in file.namelist()}
    for path, content in parts.items():
        if path.endswith((".xml", ".rels")):
            ET.fromstring(content)
    return parts


def external_samples():
    # Optional independent implementations, used by tests only.
    import docx
    from datetime import datetime
    import openpyxl
    import pptx

    doc = docx.Document()
    doc.add_paragraph("Một").add_run(" hai").bold = True
    doc.add_paragraph("Ba")
    book = openpyxl.Workbook()
    book.active["C2"] = "Dữ liệu"
    book.active["D2"] = datetime(2026, 12, 19, 8, 30)
    book.active["D2"].number_format = "yyyy-mm-dd hh:mm"
    book.active["A3"] = 20
    book.active["B3"] = "=A3+1"  # No cached result, no evaluation.
    hidden = book.create_sheet()
    hidden.title = "Ẩn"
    hidden.sheet_state = "hidden"
    hidden["A1"] = "discard"
    slide_deck = pptx.Presentation()
    for i in range(2):
        slide = slide_deck.slides.add_slide(slide_deck.slide_layouts[1])
        slide.shapes.title.text = "Trang " + str(i + 1)
        slide.placeholders[1].text = "Bài học\nVật lí"
    samples = {}
    for kind, item in (("docx", doc), ("xlsx", book), ("pptx", slide_deck)):
        stream = BytesIO()
        item.save(stream)
        samples[kind] = b64(stream.getvalue())
    return samples


def independent_readers(data):
    import docx
    import openpyxl
    import pptx

    doc = docx.Document(BytesIO(data["rich"]))
    assert len(doc.inline_shapes) == 1
    assert len(doc.tables) == 1 and doc.tables[0].cell(0, 0).text == "Nhiệt độ"
    assert "Tài liệu" in doc.paragraphs[0].text
    assert "Thực hành" in doc.sections[0].header.paragraphs[0].text
    book = openpyxl.load_workbook(BytesIO(data["xlsx"]))
    assert book.active["B1"].data_type == "s" and book.active["B1"].value == "=2+2"
    assert book.active["C3"].value == "Điện áp"
    slides = pptx.Presentation(BytesIO(data["pptx"])).slides
    assert len(slides) == 2
    assert slides[0].shapes.title.text == "Chương 1"
    assert slides[1].shapes[1].text == "Tốc độ\nGia tốc"
    print("PASS python-docx, openpyxl, python-pptx")


def ms_word(content, *, math_xml=False):
    # Opt-in local QA only, no file from an outside source. Never reuse or quit
    # an existing Word session. Do not change licensing or security preferences.
    ps = r"""
    $ErrorActionPreference='Stop'
    if(Get-Process -Name WINWORD -ErrorAction SilentlyContinue){throw 'Skip: existing Word session'}
    $app=$null
    $doc=$null
    try{
        $app=New-Object -ComObject Word.Application
        $app.Visible=$false
        $app.DisplayAlerts=0
        $file=Join-Path (Get-Location).Path 'test-office.docx'
        $doc=$app.Documents.Open($file,$false,$true,$false)
        if(!$doc.ReadOnly -or $doc.OMaths.Count -lt 1){throw 'Expected read-only document with equations'}
        if($mathXml){
            # Read Word's serialization without saving, opening dialogs or touching recent files.
            $output=Join-Path (Get-Location).Path 'word.xml'
            [IO.File]::WriteAllText($output,$doc.WordOpenXML)
            Write-Output "Word $($app.Version) serialized $($doc.OMaths.Count) equations"
        }else{
            if($doc.InlineShapes.Count -ne 1 -or $doc.Tables.Count -ne 1){throw 'Unexpected Word content'}
            $pages=$doc.ComputeStatistics(2)
            if($pages -lt 2){throw 'Expected multiple pages'}
            Write-Output "PASS Word $($app.Version), $pages pages, $($doc.OMaths.Count) equations, one table, one image"
        }
    } finally{
        $save=0
        if($doc){$doc.Close([ref]$save)}
        if($app -and !$app.Visible -and $app.Documents.Count -eq 0){$app.Quit([ref]$save)}
    }
    """
    with TemporaryDirectory() as work:
        Path(work, "test-office.docx").write_bytes(content)
        mode = "$mathXml=$true" if math_xml else "$mathXml=$false"
        subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden",
                        "-Command", mode + "\n" + ps], cwd=work, check=True, timeout=60)
        if math_xml:
            package = ET.parse(Path(work, "word.xml"))
            document = package.find(".//" + WORD + "document")
            assert document is not None
            return ET.tostring(document, encoding="utf-8")


def slide_layout(parts, key):
    """A master accent must clear the heading. Body lines are plain text."""
    master = ET.fromstring(parts["ppt/slideMasters/slideMaster1.xml"])
    paper, accent = THEMES[key]
    assert master.find(".//{*}bg//{*}srgbClr").get("val") == paper
    artwork = master.findall(".//{*}sp")
    assert len(artwork) == (4 if accent else 0)

    def vertical(shape):
        transform = shape.find(".//{*}xfrm")
        top = int(transform.find("{*}off").get("y"))
        return top, top + int(transform.find("{*}ext").get("cy"))

    for i in [1, 2]:
        slide = ET.fromstring(parts[f"ppt/slides/slide{i}.xml"])
        title, body = slide.findall(".//{*}sp")
        if accent:
            assert artwork[0].find(".//{*}srgbClr").get("val") == accent
            assert vertical(artwork[0])[1] + 10 * 12700 <= vertical(title)[0]
        assert vertical(title)[1] < vertical(body)[0] < vertical(body)[1] <= 540 * 12700
        for box in (title, body):
            assert box.find(".//{*}lvl1pPr/{*}buNone") is not None
            assert box.find(".//{*}buChar") is None
            assert box.find(".//{*}defRPr/{*}latin").get("typeface") == "Arial"


def excel_powerpoint(data):
    # Do not attach to any running session. Suppress Excel link updates and
    # open the generated workbooks and presentations read-only, without UI.
    ps = r"""
    $ErrorActionPreference='Stop'
    if(Get-Process -Name EXCEL,POWERPNT -ErrorAction SilentlyContinue){throw 'Existing Excel/PowerPoint session'}
    $here=(Get-Location).Path
    $excel=$book=$null
    try {
        $excel=New-Object -ComObject Excel.Application
        $excel.Visible=$false
        $excel.DisplayAlerts=$false
        $book=$excel.Workbooks.Open((Join-Path $here 'sheet.xlsx'),0,$true)
        if(!$book.ReadOnly -or $book.Worksheets.Count -ne 1){throw 'Unexpected workbook'}
        $sheet=$book.Worksheets.Item(1)
        if($sheet.Range('B1').HasFormula -or $sheet.Range('B1').Value2 -cne '=2+2' -or
           $sheet.Range('B3').Value2 -cne '_x000D_' -or $sheet.Range('C3').Value2 -cne 'Điện áp'){
            throw 'Unexpected cell text or active formula'
        }
        Write-Output "PASS Excel $($excel.Version), literal formula, escaped text and Vietnamese"
    } finally {
        if($book){$book.Close($false)}
        if($excel -and !$excel.Visible -and $excel.Workbooks.Count -eq 0){$excel.Quit()}
    }
    if(Get-Process -Name POWERPNT -ErrorAction SilentlyContinue){throw 'Existing PowerPoint session'}
    $app=$null
    try {
        $app=New-Object -ComObject PowerPoint.Application
        foreach($file in Get-ChildItem -LiteralPath $here -Filter '*.pptx'){
            $deck=$null
            try {
                $deck=$app.Presentations.Open($file.FullName,-1,0,0)
                if(!$deck.ReadOnly -or $deck.Slides.Count -ne 2){throw 'Unexpected slide count'}
                $texts=@()
                for($i=1;$i -le $deck.Slides.Count;$i++){
                    $slide=$deck.Slides.Item($i)
                    if($slide.Shapes.Count -ne 2){throw 'Expected two editable placeholders'}
                    $heading=$slide.Shapes.Item(1).TextFrame.TextRange
                    $body=$slide.Shapes.Item(2).TextFrame.TextRange
                    $texts+=$heading.Text,$body.Text
                    if($env:OFFICE_OUT){$slide.Export((Join-Path $here "$($file.BaseName)-$i.png"),'PNG',960,540)}
                    if($heading.BoundTop -lt 55 -or $heading.BoundTop+$heading.BoundHeight -ge $body.BoundTop -or
                       $body.BoundTop+$body.BoundHeight -gt 540 -or $body.ParagraphFormat.Bullet.Visible){
                        throw "Overlapping or bulleted text in $($file.Name) slide $i"
                    }
                }
                $expected=if($file.BaseName -eq 'slides'){'Chương 1\s+Cơ học\s+Chương 2\s+Tốc độ\s+Gia tốc'}
                          else{'Chương 2\s+Tốc độ\s+Gia tốc\s+Khảo sát [\s\S]+Phân tích'}
                if(($texts -join ' ') -notmatch $expected){throw 'Unexpected presentation text'}
                Write-Output "PASS PowerPoint $($app.Version), $($file.Name), two editable slides, Vietnamese and bounds"
            } finally {if($deck){$deck.Close()}}
        }
    } finally {
        if($app -and $app.Presentations.Count -eq 0 -and $app.Windows.Count -eq 0){$app.Quit()}
    }
    """
    with TemporaryDirectory() as work:
        Path(work, "sheet.xlsx").write_bytes(data["xlsx"])
        Path(work, "slides.pptx").write_bytes(data["pptx"])
        for key in THEMES:
            Path(work, key + ".pptx").write_bytes(data[key])
        try:
            subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden",
                            "-Command", ps], cwd=work, check=True, timeout=90)
        finally:
            if os.environ.get("OFFICE_OUT"):
                out = Path(os.environ["OFFICE_OUT"], "native")
                out.mkdir(parents=True, exist_ok=True)
                for f in Path(work).iterdir():
                    if f.suffix in (".png", ".xlsx", ".pptx") and not f.name.startswith("~"):
                        (out / f.name).write_bytes(f.read_bytes())


def test(page, readers):
    page.add_script_tag(url="/vendor/katex/katex.min.js")
    exported = page.evaluate(r"""async themes => {
        const api=await import('./ooxml.js');
        const doc=await import('./document.js');
        const ok=(truth,message)=>{if(!truth)throw Error(message)};
        const to64=blob=>new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.onerror=reject;
            reader.readAsDataURL(blob);
        });
        const files={};
        const matrix=[
            ['docx',{text:'Định luật Ohm & lực <A> ⚡ 🧪 <img onload="bad()">\nA\tB\tC\n'}],
            ['xlsx',{rows:[['Lực','=2+2',''],['','',''],['123','_x000D_','Điện áp']]}],
            ['pptx',{slides:[{title:'Chương 1',body:'Cơ học'},{title:'Chương 2',body:'Tốc độ\nGia tốc'}]}]
        ];
        for(const [kind,content] of matrix){
            const blob=await api.writeOffice(kind,content);
            const got=await api.readOffice(blob,kind);
            ok(JSON.stringify(content)===JSON.stringify(got),kind+': '+JSON.stringify(got));
            files[kind]=await to64(blob);
        }
        for(const theme of themes){
            const content={slides:[matrix[2][1].slides[1],{
                title:'Khảo sát mối quan hệ giữa cường độ dòng điện và hiệu điện thế của điện trở trong thí nghiệm thực hành ở nhiệt độ không đổi',
                body:Array.from({length:14},(_,i)=>'Lần '+(i+1)+' · Ghi điện áp và cường độ dòng điện.').join('\n')+'\nPhân tích'
            }],theme};
            const blob=await api.writeOffice('pptx',content);
            const got=await api.readOffice(blob,'pptx');
            ok(JSON.stringify(got)===JSON.stringify(content),theme);
            files[theme]=await to64(blob);
        }
        const canvas=document.createElement('canvas');
        canvas.width=160;canvas.height=60;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#1768db';ctx.fillRect(0,0,160,60);
        const image=canvas.toDataURL('image/png');
        const rich=doc.plain();
        Object.assign(rich.page,{header:'Thực hành',footer:'Vật lí',numbers:true});
        rich.blocks=[
          {tag:'h1',kids:['Tài liệu thử']},
          {tag:'p',kids:[{tag:'b',kids:['Đo đạc']},{tag:'math',tex:'\\frac{F_1}{S_1}=\\frac{F_2}{S_2}'}]},
          {tag:'p',kids:[{tag:'img',src:image,w:160,h:60}]},
          {tag:'hr'},
          {tag:'table',kids:[{tag:'tr',kids:[{tag:'td',kids:['Nhiệt độ']},{tag:'td',kids:['25 °C']}]}]},
          {tag:'ol',kids:[{tag:'li',kids:['Bài 1']},{tag:'li',kids:['Bài 2']}]}
        ];
        const prepared=doc.forWord(rich);
        ok(prepared.withCopy&&prepared.unsupported===0,'OMML');
        const blob=await prepared.make();
        const restored=await doc.readDoc(blob);
        ok(restored.full&&restored.doc.blocks[2].kids[0].src===image,'rich');
        ok(restored.doc.blocks[1].kids[1].tex===rich.blocks[1].kids[1].tex,'equation');
        ok((await api.readDocxXml(blob)).includes('<m:oMath'),'office XML');
        files.rich=await to64(blob);
        const jpg=canvas.toDataURL('image/jpeg');
        const jpegDoc=doc.forWord({...rich,blocks:[{tag:'p',kids:[{tag:'img',src:jpg,w:160,h:60}]}]});
        ok((await api.readSnapshot(await jpegDoc.make())).images[0].type==='image/jpeg','JPEG');
        const raw=Uint8Array.from(atob(image.split(',')[1]),ch=>ch.charCodeAt(0));
        new DataView(raw.buffer).setUint32(16,100000);
        const {crc32}=await import('./zip.js');
        new DataView(raw.buffer).setUint32(29,crc32(raw.subarray(12,29)));
        const fragment='<w:p><w:r><w:drawing><a:blip r:embed="rIdImage1"/></w:drawing></w:r></w:p>';
        for(const [i,task] of [
            ()=>api.writeDocxParts(fragment,[{extension:'png',bytes:raw}]),
            ()=>api.writeDocxParts('<w:p><w:instrText>bad</w:instrText></w:p>'),
            ()=>api.writeOffice('docx',{text:'\ud800'}),
            ()=>api.writeOffice('xlsx',{rows:[['a'.repeat(4097)]]}),
            ()=>api.writeOffice('pptx',{slides:Array(81).fill({title:'x',body:''})})
        ].entries()){
            let failed=false;
            try{await task()}catch{failed=true}
            ok(failed,'invalid export accepted '+i);
        }
        const controller=new AbortController();
        const pending=api.readOffice(blob,'docx',controller.signal);
        controller.abort();
        let aborted=false;
        try{await pending}catch(e){aborted=e.name==='AbortError'}
        ok(aborted,'cancel');
        const dense={slides:Array(80).fill({title:'T\n'.repeat(124),body:Array(300).fill('Đo N').join('\n')})};
        const packed=await api.writeOffice('pptx',dense);
        ok(JSON.stringify(await api.readOffice(packed,'pptx'))===JSON.stringify(dense),'large deck lost lines');
        return files;
    }""", list(THEMES))
    data = {key: b64decode(content) for key, content in exported.items()}
    parts = {key: xmlparts(content) for key, content in data.items()}
    for key in THEMES:
        slide_layout(parts[key], key)
    print("PASS four PPTX themes, text-only import, accent and placeholder bounds", flush=True)
    word = ET.fromstring(parts["rich"]["word/document.xml"])
    for ns, tag in [(WORD, "tbl"), (WORD, "drawing"), (MATH, "oMath"), (MATH, "f")]:
        assert word.find(".//"+ns+tag) is not None, tag
    assert "word/header1.xml" in parts["rich"] and "word/footer1.xml" in parts["rich"]
    assert b'PAGE' in parts["rich"]["word/footer1.xml"]
    assert not ET.fromstring(parts["xlsx"]["xl/worksheets/sheet1.xml"]).findall(".//"+SHEET+"f")
    mutated = dict(parts["rich"])
    docpath = "word/document.xml"
    mutated[docpath] = mutated[docpath].replace("Tài liệu".encode(), b"New")
    errors = [b"bad", pack({**mutated, "../bad": b"evil"}), pack({**mutated, "word/vbaProject.bin": b"ignored"}),
              pack({**mutated, docpath: b'<!DOCTYPE a><a/>'}), pack({**mutated, docpath: b'<invalid>'}),
              pack({**mutated, docpath: b' ' * (4 * 1024**2 + 1)})]
    bad_crc = bytearray(data["rich"])
    bad_crc[bad_crc.index(b"<w:body>") + 2] ^= 1
    errors.append(bad_crc)
    compressed = {kind: b64(pack(groups)) for kind, groups in parts.items()}
    page.evaluate("""async ({broken,stale,compressed,external})=>{
        const {readOffice,readSnapshot}=await import('./ooxml.js');
        const {readDoc}=await import('./document.js');
        const blob=s=>new Blob([Uint8Array.from(atob(s),ch=>ch.charCodeAt(0))]);
        const ok=(truth,message)=>{if(!truth)throw Error(message)};
        for(const [i,data] of broken.entries()){
            let failed=false;
            try{await readOffice(blob(data),'docx')}catch{failed=true}
            ok(failed,'unexpected success '+i);
        }
        ok((await readSnapshot(blob(stale)))===null,'stale document');
        const imported=await readDoc(blob(stale));
        ok(!imported.full&&JSON.stringify(imported.doc).includes('data:image/png;base64,'),'External drawing import');
        ok((await readSnapshot(blob(compressed.rich))).images.length===1,'compressed images');
        for(const kind of ['docx','xlsx','pptx']){
            await readOffice(blob(compressed[kind]),kind);
            if(!external)continue;
            const got=await readOffice(blob(external[kind]),kind);
            if(kind==='docx')ok(got.text==='Một hai\\nBa',kind);
            if(kind==='xlsx')ok(got.rows[1][2]==='Dữ liệu'&&got.rows[1][3].startsWith('2026-12-19 08:30')&&got.rows[2][0]==='20'&&!got.rows[2][1]&&got.sheets.length===1,kind);
            if(kind==='pptx')ok(got.slides.length===2&&got.slides[1].body==='Bài học\\nVật lí',kind);
        }
    }""", {"broken": [b64(item) for item in errors], "stale": b64(pack(mutated)), "compressed": compressed,
           "external": external_samples() if readers else None})
    print("PASS OOXML workers, XML and ZIP envelopes, re-import, OMML, invalid data, stale snapshot, abort", flush=True)
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("chrome")
    parser.add_argument("--readers", action="store_true")
    parser.add_argument("--word", action="store_true")
    parser.add_argument("--excel-powerpoint", action="store_true", help="Test generated files in desktop Excel and PowerPoint on Windows")
    options = parser.parse_args()
    with serve("local") as origin, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=options.chrome, headless=True)
        print(Path(options.chrome).name, browser.version, flush=True)
        try:
            page = browser.new_page()
            page.goto(origin + "/office/index.html", wait_until="domcontentloaded")
            result = test(page, options.readers)
        finally:
            browser.close()
    if options.readers:
        independent_readers(result)
    if options.word:
        ms_word(result["rich"])
    if options.excel_powerpoint:
        excel_powerpoint(result)
