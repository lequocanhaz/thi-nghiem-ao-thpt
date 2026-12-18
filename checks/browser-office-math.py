"""Run python -B checks/browser-office-math.py [CHROME_PATH] [--word] with Playwright."""
import argparse
from base64 import b64decode, b64encode
from pathlib import Path
import json
import runpy
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks/browser-horizontal-v144.py'))['serve']
data = json.loads(subprocess.check_output(['node', str(root / 'checks/office-math.mjs'), '--cases']))
parser = argparse.ArgumentParser()
parser.add_argument('chrome', nargs='?')
parser.add_argument('--word', action='store_true', help='Check the XML produced by Microsoft Word on Windows')
options = parser.parse_args()

with serve('local') as base, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=options.chrome, args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1120, 'height': 740})
    page.goto(base + '/office/index.html', wait_until='domcontentloaded')
    page.add_script_tag(url=base + '/vendor/katex/katex.min.js')
    page.add_style_tag(url=base + '/vendor/katex/katex.min.css')
    # No editor snapshot. Even on a machine without Word this must exercise
    # the actual ZIP reader, XML importer, document model and DOCX exporter.
    data['docx'] = page.evaluate("""async fixtures=>{
        const {equation}=await import('./math.js');
        const {writeDocxParts}=await import('./ooxml.js');
        const body=fixtures.map(([source],i)=>
            '<w:p><w:r><w:t>'+(i+1)+'</w:t></w:r>'+equation(source).omml+'</w:p>').join('');
        const blob=await writeDocxParts(body);
        return new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.onerror=reject;
            reader.readAsDataURL(blob);
        });
    }""", data['fixtures'])
    if options.word:
        io = runpy.run_path(str(root / 'checks/browser-office-io.py'))
        original = b64decode(data['docx'])
        parts = io['xmlparts'](original)
        parts['word/document.xml'] = io['ms_word'](original, math_xml=True)
        data['docx'] = b64encode(io['pack'](parts)).decode('ascii')
    result = page.evaluate(r"""async ({fixtures, invalid, unsupported, docx})=>{
        const {equation} = await import('./math.js');
        const parse=(xml)=>{
            const tree=new DOMParser().parseFromString(xml,'application/xml');
            if(tree.querySelector('parsererror'))throw Error('Invalid XML');
            return tree.documentElement;
        };
        const assert=(ok,s)=>{ if(!ok)throw Error(s) };
        const box=document.createElement('section');
        document.body.append(box);
        const ns='http://schemas.openxmlformats.org/officeDocument/2006/math';
        const {importWord}=await import('./word-import.js');
        const read=omml=>importWord(parse('<body><p>'+omml+'</p></body>'),{}).blocks[0].kids[0].tex;
        // Run boundaries and insignificant space can change, math structure cannot.
        function shape(el){
            const tag=el.localName;
            if(tag==='t')return el.textContent.replace(/\s/g,'');
            if(tag==='rPr')return '';
            const text=Array.from(el.children,shape).join('');
            if(tag==='r'||tag==='oMath')return text;
            return tag+[...el.attributes].map(a=>a.value).join('')+'('+text+')';
        }
        // Word combines letters and delimiters into a single styled run on save.
        const wrap=body=>'<m:oMath xmlns:m="'+ns+'">'+body+'</m:oMath>';
        const run=(s,props='')=>'<m:r><m:rPr>'+props+'</m:rPr><m:t>'+s+'</m:t></m:r>';
        const plain='<m:sty m:val="p"/>';
        assert(read(wrap(run('ln10',plain)+run('cos(',plain)))==='\\ln 10\\cos (','Merged operators');
        assert(read(wrap(run('R∖','<m:scr m:val="double-struck"/>')))==='\\mathbb{R}\\setminus','Set difference');
        assert(read(wrap(run('Vận tốc','<m:nor/>')))==='\\text{Vận tốc}','NFC text');
        const literal=s=>run(s,'<m:nor/>');
        assert(read(wrap(literal('Chi')+literal('ề')+literal('u dài')+run('=')+literal('sin')))==='\\text{Chiều dài}=\\text{sin}','Split literal text');
        for(const label of ['sin','Chiều dài dây','Vận tốc (m/s)','tốc độ của vật']){
            const tex='\\text{'+label+'}';
            assert(read(equation(tex).omml)===tex,'Literal text label: '+label);
        }
        const x='<m:e>'+run('x')+'</m:e>';
        const integral=read(wrap(run('Z=')+run('∬',plain)+run('e')+run('dΓ')));
        assert(integral.includes('\\iint ')&&equation(integral).omml.includes('val="∬"'),'Literal double integral');
        const {naryCommands}=await import('./math.js');
        for(const [symbol,cmd] of naryCommands){
            const tex=read(wrap(run(symbol,plain)+run('x')));
            assert(tex.startsWith('\\'+cmd+' ')&&equation(tex).omml.includes('val="'+symbol+'"'),'Literal '+symbol);
        }
        for(const glyphs of ['𝑥=½𝑎𝑡²','𝐅=𝑚𝐚','H₂O','𝛼+𝛽=π','ϱ≈𝜌','∯E⋅dS','∇×B','T=20℃','ϰ⋯Δ','〈x〉','µΩ','∅≠ℝ']){
            try{assert(equation(read(wrap(run(glyphs)))).omml,'not editable')}
            catch(e){throw Error('Unicode input: '+glyphs+' '+e.message)}
        }
        const {symbolSets}=await import('./math-tools.js');
        for(const [,set] of symbolSets())for(const source of set){
            const {omml}=equation(source);
            try{assert(omml&&equation(read(omml)).omml,'not editable')}
            catch(e){throw Error('Symbol palette: '+source+' '+e.message)}
        }
        assert(read(wrap('<m:sSup>'+x+'<m:sup>'+run("'")+'</m:sup></m:sSup>')).includes('\\prime'),'Derivative');
        assert(read(wrap('<m:bar><m:barPr/>'+x+'</m:bar>'))==='\\underline{x}','Word underbar');
        assert(read(wrap('<m:groupChr>'+x+'</m:groupChr>'))==='\\underbrace{x}','Word default grouping');
        const legacy='<m:limLow>'+x+'<m:lim>'+run('⏟',plain)+'</m:lim></m:limLow>';
        assert(read(wrap(legacy))==='\\underbrace{x}','Legacy underbrace');
        let unknown=false;
        try{read(wrap('<m:groupChr><m:groupChrPr><m:chr m:val="?"/></m:groupChrPr>'+x+'</m:groupChr>'))}catch{unknown=true}
        assert(unknown,'Unknown grouping character');
        const rows=read(wrap('<m:eqArr>'+x+'<m:e>'+run('[y]')+'</m:e></m:eqArr>'));
        const matrix=equation(rows).omml;
        assert(parse(matrix).getElementsByTagNameNS(ns,'mr').length===2,'Equation rows');
        assert(parse(equation(read(matrix)).omml).textContent==='x[y]','Brackets after row break');
        let rejected=false;
        try{read(wrap(run('\\href{https://example.invalid}{x}','<m:nor/>')))}catch{rejected=true}
        assert(rejected,'Untrusted Word commands');
        const {readDoc,forWord}=await import('./document.js');
        const {readDocxXml}=await import('./ooxml.js');
        const file=new Blob([Uint8Array.from(atob(docx),c=>c.charCodeAt(0))]);
        const {doc,full}=await readDoc(file);
        const exported=forWord(doc);
        assert(!full&&!exported.unsupported,'Expected native Word math');
        const xml=parse(await readDocxXml(await exported.make()));
        const saved=xml.getElementsByTagNameNS(ns,'oMath');
        assert(saved.length===fixtures.length,'DOCX equation count: '+saved.length);
        for(const [i,[source,element,expected]] of fixtures.entries()){
            if(source==='\\text{sin}'||source==='\\text{Chiều dài dây}'){
                assert(doc.blocks[i].kids.find(k=>k.tag==='math').tex===source,'Editable label: '+source);
            }
            const {html,mathml,omml}=equation(source);
            assert(omml,source);
            const mm=parse(mathml),office=parse(omml);
            assert(mm.localName==='math'&&mm.querySelector('annotation').textContent===source,source);
            assert(office.localName==='oMath'&&office.namespaceURI===ns,source);
            assert(office.getElementsByTagNameNS(ns,element).length,source);
            assert(office.textContent.replace(/\s+/g,'').includes(expected),source);
            const again=equation(read(omml)).omml;
            assert(again&&shape(office)===shape(parse(again)),'Word round trip: '+source);
            assert(shape(office)===shape(saved[i]),'DOCX '+(i+1)+': '+source+' → '+shape(saved[i]));
            const panel=document.createElement('div');
            panel.innerHTML=html;
            box.append(panel);
            assert(panel.querySelector('.katex-html')&&!panel.querySelector('script,img,a,iframe,object,link'),source);
        }
        await document.fonts.ready;
        for(const node of box.querySelectorAll('.katex-html')){
            const rect=node.getBoundingClientRect();
            assert(rect.height>0&&rect.width>0,'Blank renderer');
        }
        for(const s of invalid){
            let thrown=false;
            try{equation(s)}catch{thrown=true}
            assert(thrown,'Rejected source accepted');
        }
        for(const s of unsupported)assert(equation(s).omml===null,s);
        const attack=equation('\\text{<img src=x>}');
        assert(!attack.html.includes('<img')&&!attack.omml.includes('<img'),'Unsafe text');
        box.remove();
        return [fixtures.length,invalid.length,unsupported.length];
    }""", data)
    print('PASS Office math', Path(options.chrome or 'Chromium').name, '· formulas, Word round trips, invalid input and unsupported cases', result)
    browser.close()
