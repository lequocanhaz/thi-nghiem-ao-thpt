"""python -B checks/browser-office-io.py CHROME [--readers] [--word]

Run only against local dist. Playwright drives the actual Worker and DOMParser.
Optional checks use preinstalled python-docx, openpyxl, python-pptx or Word.
Never upload content. Only newly generated fixtures may be passed to Word.
"""
import argparse
from base64 import b64encode, b64decode
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZIP_DEFLATED
import runpy
import subprocess

from playwright.sync_api import sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name("browser-horizontal-v144.py")))["serve"]
WORD = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
MATH = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"
SHEET = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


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
    import openpyxl
    import pptx

    doc = docx.Document()
    doc.add_paragraph("Một").add_run(" hai").bold = True
    doc.add_paragraph("Ba")
    book = openpyxl.Workbook()
    book.active["C2"] = "Dữ liệu"
    book.active["A3"] = 20
    book.active["B3"] = "=A3+1"  # No cached result, no evaluation.
    book.create_sheet()["A1"] = "discard"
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


def ms_word(data):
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
        if(!$doc.ReadOnly -or $doc.OMaths.Count -lt 1 -or $doc.InlineShapes.Count -ne 1 -or $doc.Tables.Count -ne 1){throw 'Unexpected Word content'}
        $pages=$doc.ComputeStatistics(2)
        if($pages -lt 2){throw 'Expected multiple pages'}
        Write-Output "PASS Word $($app.Version), $pages pages, $($doc.OMaths.Count) equations, one table, one image"
    } finally{
        $save=0
        if($doc){$doc.Close([ref]$save)}
        if($app -and !$app.Visible -and $app.Documents.Count -eq 0){$app.Quit([ref]$save)}
    }
    """
    with TemporaryDirectory() as work:
        Path(work, "test-office.docx").write_bytes(data["rich"])
        subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden",
                        "-Command", ps], cwd=work, check=True, timeout=60)


def test(page, readers):
    page.add_script_tag(url="/vendor/katex/katex.min.js")
    exported = page.evaluate(r"""async () => {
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
        return files;
    }""")
    data = {key: b64decode(content) for key, content in exported.items()}
    parts = {key: xmlparts(content) for key, content in data.items()}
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
        const blob=s=>new Blob([Uint8Array.from(atob(s),ch=>ch.charCodeAt(0))]);
        const ok=(truth,message)=>{if(!truth)throw Error(message)};
        for(const [i,data] of broken.entries()){
            let failed=false;
            try{await readOffice(blob(data),'docx')}catch{failed=true}
            ok(failed,'unexpected success '+i);
        }
        ok((await readSnapshot(blob(stale)))===null,'stale document');
        ok((await readSnapshot(blob(compressed.rich))).images.length===1,'compressed images');
        for(const kind of ['docx','xlsx','pptx']){
            await readOffice(blob(compressed[kind]),kind);
            if(!external)continue;
            const got=await readOffice(blob(external[kind]),kind);
            if(kind==='docx')ok(got.text==='Một hai\\nBa',kind);
            if(kind==='xlsx')ok(got.rows[1][2]==='Dữ liệu'&&got.rows[2][0]==='20'&&!got.rows[2][1],kind);
            if(kind==='pptx')ok(got.slides.length===2&&got.slides[1].body==='Bài học\\nVật lí',kind);
        }
    }""", {"broken": [b64(item) for item in errors], "stale": b64(pack(mutated)), "compressed": compressed,
           "external": external_samples() if readers else None})
    print("PASS Chrome OOXML workers, XML and ZIP envelopes, re-import, OMML, invalid data, stale snapshot, abort", flush=True)
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("chrome")
    parser.add_argument("--readers", action="store_true")
    parser.add_argument("--word", action="store_true")
    options = parser.parse_args()
    with serve("local") as origin, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=options.chrome, headless=True)
        try:
            page = browser.new_page()
            page.goto(origin + "/office/index.html", wait_until="domcontentloaded")
            result = test(page, options.readers)
        finally:
            browser.close()
    if options.readers:
        independent_readers(result)
    if options.word:
        ms_word(result)
