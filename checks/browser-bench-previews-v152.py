"""Check that classroom thumbnails and quick views use the same bench image."""
from pathlib import Path
import runpy
import sys
from playwright.sync_api import sync_playwright,expect

serve=runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
queries={
    'isobaric':'Charles','boyle':'Boyle','calorimetry':'nhiệt dung riêng',
    'phasechange':'nóng chảy','vaporization':'hóa hơi riêng','ohm':'định luật ohm',
    'electric':'điện trường','capacitor':'tụ điện','gas':'khí lí tưởng',
    'uniform':'chuyển động thẳng đều','acceleration':'chuyển động biến đổi đều',
    'freefall':'rơi tự do','newton':'định luật II Newton','energy':'cơ năng',
    'projectile':'ném xiên','horizontal':'ném ngang','oscillation':'dao động điều hòa',
    'standing':'sóng dừng','interference':'giao thoa sóng'
}


def check(page,base):
    page.goto(base+'/index.html#main',wait_until='domcontentloaded')
    q=page.locator
    pairs=[]
    for key,query in queries.items():
        version={'boyle':'v151','vaporization':'v150'}.get(key,'v152')
        src=f'previews/{version}/{key}.webp'
        q('#search').fill(query)
        pic=q(f'[data-thumb="{key}"] img')
        expect(pic).to_have_attribute('src',src,timeout=10000)
        pic.scroll_into_view_if_needed()
        expect(pic).to_have_js_property('naturalWidth',640,timeout=12000)
        assert pic.evaluate('i=>i.naturalHeight')==400
        title=q('#card-title-'+key).inner_text()
        q(f'button[data-preview="{key}"]').click()
        opened=q('#dialog .preview-image img')
        expect(opened).to_be_visible()
        expect(opened).to_have_attribute('src',src)
        expect(opened).to_have_js_property('naturalWidth',640)
        if key=='isobaric':expect(q('#dialogTitle')).to_contain_text('Charles')
        pairs.append((title,pic.evaluate('i=>i.src')))
        page.keyboard.press('Escape')
        expect(q('#dialog')).not_to_be_visible()
    print('PASS',len(pairs),'bench thumbnails, quick views and dimensions',flush=True)
    return pairs


if __name__=='__main__':
    with serve(sys.argv[1]) as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=sys.argv[2])
        page=browser.new_page(viewport={'width':1440,'height':980})
        page.set_default_timeout(30000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        pairs=check(page,base)
        assert not errors, errors
        browser.close()
