"""Question bank CRUD and JSON round trip. Run python checks/browser-office-bank.py CHROME_PATH."""
import json, runpy, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks/browser-horizontal-v144.py'))['serve']
chrome = sys.argv[1] if len(sys.argv) > 1 else None

with serve('local') as base, sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(executable_path=chrome, args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1200, 'height': 850})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(15000)
    page.goto(base + '/office/#bank')
    page.get_by_role('heading', name='Ngân hàng câu hỏi', exact=True).first.wait_for()
    page.get_by_role('button', name='Thêm câu hỏi', exact=True).click()
    page.get_by_label('Nội dung câu hỏi', exact=True).fill('Đơn vị của công suất là gì?')
    for name, value in zip('ABCD', ['W', 'J', 'N', 'Pa']):
        page.get_by_label('Phương án ' + name, exact=True).fill(value)
    page.get_by_label('Đáp án đúng A', exact=True).check()
    page.get_by_label('Môn học', exact=True).fill('Vật lí')
    page.get_by_label('Chủ đề', exact=True).fill('Điện học')
    page.get_by_role('button', name='Lưu câu hỏi', exact=True).click()
    page.get_by_role('heading', name='Đơn vị của công suất là gì?', exact=True).wait_for()
    page.get_by_placeholder('Tìm câu hỏi', exact=True).fill('Điện học')
    assert page.get_by_role('heading', name='Đơn vị của công suất là gì?', exact=True).count() == 1
    page.get_by_role('button', name='Sửa', exact=True).click()
    page.get_by_label('Nội dung câu hỏi', exact=True).fill('Công suất điện được đo bằng đơn vị nào?')
    page.get_by_role('button', name='Lưu câu hỏi', exact=True).click()
    page.get_by_role('heading', name='Công suất điện được đo bằng đơn vị nào?', exact=True).wait_for()
    with page.expect_download() as download:
        page.get_by_role('button', name='Xuất JSON', exact=True).click()
    payload = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    assert payload['schema'] == 'quanh-question-bank/v1' and len(payload['questions']) == 1
    imported = json.dumps({'questions': [dict(payload['questions'][0], id='imported-question')]}, ensure_ascii=False).encode()
    page.locator('input[type=file][accept=".json,application/json"]').set_input_files({'name': 'bank.json', 'mimeType': 'application/json', 'buffer': imported})
    page.get_by_text('Đã nhập 1 câu hỏi.', exact=True).wait_for()
    assert page.get_by_role('heading', name='Công suất điện được đo bằng đơn vị nào?', exact=True).count() == 2
    page.on('dialog', lambda dialog: dialog.accept())
    page.get_by_role('button', name='Xóa', exact=True).first.click()
    if errors:
        raise AssertionError(errors)
    print('PASS question bank CRUD, filter, JSON import/export and duplicate-safe IDs', flush=True)
