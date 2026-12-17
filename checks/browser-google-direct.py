"""Chrome, local dist and fake Firebase/GIS only. Run python checks/browser-google-direct.py CHROME_PATH.

Set the origin in Playwright so the production-only UI branch runs. No request leaves
the fixture router. Block DNS and service workers and use a fresh profile per case.
"""
import runpy
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

checks = Path(__file__).resolve().parent
dist = checks.parent / 'dist'
origin = 'https://physicslab.tech'
gis_url = 'https://accounts.google.com/gsi/client'
sdk = runpy.run_path(str(checks / 'browser-account-brand.py'))['sdk'] + """
GoogleAuthProvider.credential = idToken => ({idToken});
export async function signInWithCredential(auth, credential) {
    if (credential.idToken !== 'test-token') throw new Error('Expected QA credential');
    window.directExchanges++;
    emit({...user});
    return {user:auth.currentUser};
}
"""
sdk = sdk.replace('async function signInWithPopup(){', '''async function signInWithPopup(){
    window.legacyPopupCalls++;
    throw new Error('Legacy popup should not run');
''')
gis = """
window.google = {accounts:{id:{
    initialize(opts) {
        if (!opts.client_id.endsWith('.apps.googleusercontent.com') || typeof opts.callback !== 'function')
            throw new Error('Missing GIS client or callback');
        window.qaCallback = opts.callback;
    },
    renderButton(host, opts) {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.width = opts.width + 'px';
        b.textContent = 'QA Google';
        b.onclick = () => {
            opts.click_listener?.();
            if (!window.deferResponse) window.qaCallback({credential:'test-token'});
        };
        host.replaceChildren(b);
    },
    disableAutoSelect() {}
}}};
"""


def trial(browser, policy, path, width, blocked=False):
    ctx = browser.new_context(viewport={'width': width, 'height': 790},
                              reduced_motion='reduce', service_workers='block')
    ctx.add_init_script('window.directExchanges=0;window.legacyPopupCalls=0')
    requested, errors = [], []

    def intercept(route):
        url = route.request.url
        if url.split('?')[0] == gis_url:
            requested.append(url)
            if blocked and len(requested)==1:
                return route.abort()
            return route.fulfill(content_type='application/javascript', body=gis,
                                 headers={'Access-Control-Allow-Origin': origin})
        if not url.startswith(origin + '/'):
            return route.abort()
        name = unquote(urlsplit(url).path).lstrip('/') or 'index.html'
        if name == 'vendor/firebase-auth.js':
            return route.fulfill(content_type='application/javascript', body=sdk)
        file = (dist / name).resolve()
        if not file.is_relative_to(dist) or not file.is_file():
            return route.fulfill(status=404)
        if file.suffix == '.html':
            return route.fulfill(path=file, content_type='text/html; charset=utf-8',
                                 headers={'Content-Security-Policy': policy})
        return route.fulfill(path=file)

    ctx.route('**/*', intercept)
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(origin + path, wait_until='domcontentloaded')
    page.wait_for_function("window.quanhAccountUI?.client.getSnapshot().status==='ready'")
    assert not requested and page.evaluate("typeof window.qaCallback === 'undefined'")
    sel = page.locator
    sel('#openAccount').click()
    expect(sel('#accountForm')).to_have_attribute('aria-busy', 'false')
    dialog = sel('#accountDialog')
    host = sel('#accountGoogleDirect')
    direct = host.get_by_role('button', name='QA Google')

    def check_direct():
        expect(direct).to_be_visible()
        expect(sel('#accountGoogle')).to_be_hidden()
        expect(sel('#accountHelp')).to_be_hidden()
        assert 'firebaseapp.com' not in dialog.inner_text()
        assert dialog.evaluate('d=>d.scrollWidth<=d.clientWidth')

    if blocked:
        expect(sel('#accountGoogleRetry')).to_be_visible()
        expect(sel('#accountGoogle')).to_be_hidden()
        expect(sel('#accountHelp')).to_be_hidden()
        expect(sel('#accountEmail')).to_be_enabled()
        expect(sel('#accountSubmit')).to_be_enabled()
        expect(direct).to_be_hidden()
        sel('#accountGoogleRetry').click()
        check_direct()
        sel('#accountSkip').click()
        expect(dialog).to_be_hidden()
    else:
        check_direct()
        assert page.evaluate('window.directExchanges') == 0
        # A cancelled popup must never sign the user in after switching to reset
        # or closing and reopening the dialog, even if its callback arrives late.
        page.evaluate('window.deferResponse = true')
        for cancel, resume in [('#accountSkip', '#openAccount'), ('#accountReset', '#accountBack')]:
            direct.click()
            sel(cancel).click()
            expect(host).to_be_hidden()
            expect(sel('#accountGoogle')).to_be_hidden()
            if cancel == '#accountReset':
                expect(sel('#accountEmail')).to_be_visible()
            sel(resume).click()
            check_direct()
            page.evaluate("window.qaCallback({credential:'test-token'})")
            expect(sel('#accountForm')).to_have_attribute('aria-busy', 'false')
            assert page.evaluate('window.directExchanges') == 0
        page.evaluate('window.deferResponse = false')
        sel('#accountPassword').fill('fixture-password')
        direct.click()
        expect(sel('#accountName')).to_have_text('Quốc Anh')
        expect(sel('#accountProvider')).to_contain_text('Google')
        expect(sel('#accountPassword')).to_have_value('')
        expect(host).to_be_hidden()
        assert page.evaluate('window.directExchanges') == 1
        assert page.evaluate("""() => !JSON.stringify([localStorage, sessionStorage,
              document.cookie, quanhAccountUI.client.getSnapshot()]).includes('test-token')""")
        sel('#accountSignOut').click()
        check_direct()
        page.keyboard.press('Escape')
        expect(dialog).to_be_hidden()
    assert page.evaluate('window.legacyPopupCalls') == 0
    assert requested and not errors, (requested, errors)
    ctx.close()
    print('PASS', path, width, 'GIS blocked' if blocked else 'direct GIS fixture', flush=True)


if __name__ == '__main__':
    policy = subprocess.check_output(['node', '--input-type=module', '-e',
        "import {accountPolicy} from './scripts/harden-published-pages.mjs'; process.stdout.write(accountPolicy())"],
        cwd=checks.parent, text=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=sys.argv[1],
                                     args=['--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND'])
        for path in ('/index.html#library', '/books.html'):
            for width in (320, 390, 1366):
                trial(browser, policy, path, width)
            trial(browser, policy, path, 390, blocked=True)
        browser.close()
