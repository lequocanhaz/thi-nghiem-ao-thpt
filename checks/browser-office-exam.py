"""Isolated local Quanh Exam editor and answer mapping checks. Optional argument is Chrome's path."""
from pathlib import Path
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
    page.set_default_timeout(4000)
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
        page.locator('select').select_option(str(i))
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
    browser.close()
    print('PASS Quanh Exam: edit, validation, matrix, 6 shuffled pairs, separate keys, remount, English, 320/390, delete, fixed order, 60 limit')
