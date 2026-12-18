"""Isolated local Quanh Exam editor and answer mapping checks. Optional argument is Chrome's path."""
from pathlib import Path
import io
import json
import zipfile
from xml.etree import ElementTree as ET
import runpy
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks/browser-horizontal-v144.py'))['serve']
chrome = sys.argv[1] if len(sys.argv) > 1 else None
html = '''<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="exam.css"><div id="host"></div><div id="notice"></div></html>'''

with serve('local') as base, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=chrome, args=['--mute-audio'])
    page = browser.new_page(viewport={'width':1200,'height':800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(15000)
    page.set_default_navigation_timeout(30000)
    page.route('**/office/test-exam.html', lambda r: r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
    page.goto(base+'/office/test-exam.html')
    page.evaluate(r"""async ()=>{
      const {mountExam}=await import('./exam.js');
      const {sanitize}=await import('./document.js');
      window.data={questions:[]};window.outputs=[];window.changes=0;
      window.mount=()=>window.view=mountExam(document.querySelector('#host'),data,()=>changes++,async(name,doc)=>{
        outputs.push({name,doc:sanitize(doc)});return '#docs/doc-'+outputs.length;
      });
      mount();
    }""")
    button = lambda s: page.get_by_role('button',name=s,exact=True)
    entry = lambda s: page.get_by_label(s,exact=True)
    add = button('+ Thêm câu')
    generate = button('Tạo đề và đáp án')
    assert generate.is_disabled()
    entry('Tên đề').fill('Đề mẫu')
    add.click()
    generate.click()
    assert 'Nhập nội dung' in page.locator('.qe-alert').inner_text()
    for i in range(1,4):
        if i>1:
            add.click()
        entry('Môn học').fill('Vật lí')
        entry('Chủ đề').fill('Cơ học' if i<3 else 'Quang học')
        page.get_by_label('Mức độ').select_option(str(i))
        entry('Nội dung câu hỏi').fill(f'PROMPT{i} <img src=x>')
        for j in range(4):
            entry('Phương án '+'ABCD'[j]).fill(f'OPT{i}{j}')
        entry('Đáp án đúng '+'ABCD'[i]).check()
        entry('Lời giải dành cho giáo viên').fill(f'PRIVATE{i}')
    assert page.locator('tbody tr').count()==2
    assert page.locator('tfoot tr td').all_text_contents()==['0','1','1','1','3','10','100']
    entry('Phương án A').fill(' OPT31 ')
    generate.click()
    assert 'trùng nhau' in page.locator('.qe-alert').inner_text()
    entry('Phương án A').fill('OPT30')
    entry('Nội dung câu hỏi').fill(' PROMPT1    <img src=x>')
    generate.click()
    assert 'Trùng' in page.locator('.qe-alert').inner_text()
    assert page.evaluate('outputs.length')==0
    page.locator('.qe-nav button').nth(2).click()
    entry('Nội dung câu hỏi').fill('PROMPT3 <img src=x>')
    assert page.locator('img').count()==0
    before=page.evaluate('JSON.stringify(data)')
    for repeat in range(6):
        generate.click()
        page.wait_for_function('n=>outputs.length===n',arg=2*(repeat+1))
    assert page.evaluate('JSON.stringify(data)')==before
    assert page.locator('.qe-result a').count()==2
    assert page.locator('.qe-result a').last.get_attribute('href')=='#docs/doc-12'
    page.evaluate(r"""()=>{
      for(let i=0;i<outputs.length;i+=2){
        const lines=o=>o.doc.blocks.map(b=>b.kids[0]).filter(k=>typeof k==='string');
        const exam=lines(outputs[i]),key=lines(outputs[i+1]);
        if(JSON.stringify(outputs[i]).includes('PRIVATE')||!key[0].includes(exam[0]))throw Error('Key leaked or wrong version');
        for(let j=0;j<3;j++){
          const stem=exam[4+j*5], src=Number(stem.match(/PROMPT(\d)/)[1]);
          const answer=key[2+j*2].match(/^Câu (\d)\. ([ABCD]) — OPT(\d)(\d)$/);
          const opt=exam[5+j*5+'ABCD'.indexOf(answer[2])];
          if(Number(answer[1])!==j+1||opt!==answer[2]+'. OPT'+src+src||key[3+j*2]!=='PRIVATE'+src)throw Error('Shifted answer');
        }
      }
      view.destroy();document.documentElement.lang='en';document.documentElement.dataset.theme='dark';mount();
    }""")
    assert entry('Correct answer B').is_checked()
    assert entry('Subject').input_value()=='Vật lí'
    for w in [320,390,1024]:
        page.set_viewport_size({'width':w,'height':810})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    page.on('dialog',lambda dialog: dialog.accept())
    button('Delete question').click()
    assert page.evaluate('data.questions.length')==2
    entry('Shuffle questions').uncheck()
    entry('Shuffle choices').uncheck()
    button('Create test and key').click()
    assert page.evaluate("outputs[12].doc.blocks[5].kids[0].includes('PROMPT2')")
    assert page.evaluate("outputs[13].doc.blocks[3].kids[0].includes('C — OPT22')")
    assert page.evaluate('changes')>20
    page.evaluate("""()=>{
      view.destroy();data.questions=[];mount();
      for(let i=0;i<61;i++)document.querySelector('.qe-add').click();
    }""")
    assert page.evaluate('data.questions.length')==60
    assert page.locator('.qe-add').is_disabled()
    assert not errors,errors
    assert page.locator('#notice').text_content()==''
    print('PASS Quanh Exam: edit, validation, matrix, 6 shuffled pairs, separate keys, remount, English, 320/390, delete, fixed order, 60 limit')
    page.close()
    page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    page.set_default_timeout(16000)
    page.set_default_navigation_timeout(45000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/office/',wait_until='domcontentloaded')
    q=page.locator
    def export(label):
        q('.export-file').click()
        with page.expect_download() as d:
            button(label).click()
        return d.value.path().read_bytes()
    def upload(src):
        q('.tile.exam').wait_for()
        q('#picker').set_input_files(dict(name='backup.json',mimeType='application/json',buffer=src))
    q('.tile.exam').click()
    q('dialog .primary').click()
    button('+ Thêm câu').click()
    prompt=entry('Nội dung câu hỏi')
    prompt.fill('Tính ')
    prompt.press('Alt+=')
    entry('LaTeX').fill(r'\frac{a}{b}')
    entry('LaTeX').press('Control+Enter')
    q('.qe-preview .katex').wait_for()
    q('.qe-formula').click()
    assert entry('LaTeX').input_value()==r'\frac{a}{b}'
    entry('LaTeX').fill(r'\iint_D x\,dx\,dy')
    button('Áp dụng').click()
    assert prompt.input_value()==r'Tính \(\iint_D x\,dx\,dy\)'
    for i,s in enumerate('ABCD'):
        entry('Phương án '+s).fill('$'+str(i+1)+'^2$')
    entry('Đáp án đúng C').check()
    entry('Lời giải dành cho giáo viên').fill(r'PRIVATE $3^2=9$')
    button('Công thức · Phương án B').click()
    entry('LaTeX').fill('a'*241)
    assert q('#popup .primary').is_disabled()
    button('Đóng').click()
    for w in [320,390,1024]:
        page.set_viewport_size({'width':w,'height':816})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    backup=export('Sao lưu đề và đáp án · JSON')
    data=json.loads(backup)
    assert data['questions'][0]['choices'][2]['id']==data['questions'][0]['answer']
    q('#top .back').click()
    data['questions'][0]['answer']='unknown'
    upload(json.dumps(data).encode())
    q('#notice.bad').wait_for()
    upload(backup)
    q('.qe-choices').wait_for()
    assert entry('Đáp án đúng C').is_checked()
    assert entry('Lời giải dành cho giáo viên').input_value()==r'PRIVATE $3^2=9$'
    assert export('Tải bản gốc')==backup
    button('Tạo đề và đáp án').click()
    q('.qe-result a').last.wait_for()
    urls=q('.qe-result a').evaluate_all('a=>a.map(b=>b.href)')
    assert len(urls)==2
    outputs=[]
    for i,url in enumerate(urls):
        page.goto(url)
        q('#paper .eq').first.wait_for()
        assert q('#paper .eq').count()==[5,2][i]
        with zipfile.ZipFile(io.BytesIO(export('Word · DOCX'))) as z:
            tree=ET.fromstring(z.read('word/document.xml'))
            assert len(tree.findall('.//{*}oMath'))==[5,2][i]
            if not i:assert all(b'PRIVATE' not in z.read(n) for n in z.namelist())
            outputs.append([''.join(p.itertext()) for p in tree.findall('.//{*}p')])
    correct=next(line[0] for line in outputs[0] if line.strip().endswith('32'))
    assert any('PRIVATE' in line for line in outputs[1])
    assert any('Câu 1. '+correct+' — 32' in line for line in outputs[1]),outputs
    assert not errors,errors
    print('PASS Exam equation editor, mobile previews, answer IDs after JSON restore, OMML in shuffled test and separate key')
    browser.close()
