"""Run python -B checks/browser-office-math.py [CHROME_PATH] with Playwright."""
from pathlib import Path
import json
import runpy
import subprocess
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks/browser-horizontal-v144.py'))['serve']
data = json.loads(subprocess.check_output(['node', str(root / 'checks/office-math.mjs'), '--cases']))
chrome = sys.argv[1] if len(sys.argv) > 1 else None

with serve('local') as base, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=chrome, args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1120, 'height': 740})
    page.goto(base + '/office/index.html', wait_until='domcontentloaded')
    page.add_script_tag(url=base + '/vendor/katex/katex.min.js')
    page.add_style_tag(url=base + '/vendor/katex/katex.min.css')
    result = page.evaluate(r"""async ({fixtures, invalid, unsupported})=>{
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
        for(const [source,element,expected] of fixtures){
            const {html,mathml,omml}=equation(source);
            assert(omml,source);
            const mm=parse(mathml),office=parse(omml);
            assert(mm.localName==='math'&&mm.querySelector('annotation').textContent===source,source);
            assert(office.localName==='oMath'&&office.namespaceURI===ns,source);
            assert(office.getElementsByTagNameNS(ns,element).length,source);
            assert(office.textContent.replace(/\s+/g,'').includes(expected),source);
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
    print('PASS Office math Chrome · formulas, XML, invalid input and unsupported cases', result)
    browser.close()
