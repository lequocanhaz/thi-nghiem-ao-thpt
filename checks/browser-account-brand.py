"""Local Chrome sign-in regression. Run python checks/browser-account-brand.py CHROME_PATH.

Intercept the Firebase SDK and block non-local requests. No account or live OAuth required.
"""
import ast
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

checks = Path(__file__).resolve().parent
serve = runpy.run_path(str(checks / 'browser-horizontal-v144.py'))['serve']
# Read the shared fixture without running the original script's top-level browser tests.
fixture = ast.parse((checks / 'browser-account-profile-v78.py').read_text(encoding='utf-8'))
sdk = next(ast.literal_eval(n.value) for n in fixture.body
           if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', None) == 'SDK')
sdk = sdk.replace('async function signInWithPopup(){', '''async function signInWithPopup(){
    if (window.cancelNextPopup) {
        window.cancelNextPopup = false;
        throw Object.assign(new Error("fixture"), {code:"auth/popup-closed-by-user"});
    }
''')


def trial(browser, base, path, width, theme, locale):
    ctx = browser.new_context(viewport={'width': width, 'height': 760},
                              reduced_motion='reduce', service_workers='block')
    ctx.add_init_script(f"""
        localStorage.setItem('quanh-appearance-v1', '{theme}');
        localStorage.setItem('quanh.locale.v1', '{locale}');
    """)

    def intercept(route):
        url = route.request.url
        if url.split('?')[0] == base + '/vendor/firebase-auth.js':
            route.fulfill(body=sdk, content_type='application/javascript')
        elif url.startswith(base + '/'):
            route.continue_()
        else:
            route.abort()

    ctx.route('**/*', intercept)
    page = ctx.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + path, wait_until='domcontentloaded')
    page.wait_for_function("window.quanhAccountUI?.client.getSnapshot().status==='ready'")
    sel = page.locator
    expect(sel('html')).to_have_attribute('data-appearance', theme)
    expected = page.evaluate("async()=> (await import('/auth-config.js')).authConfig.firebase.authDomain")
    assert expected == 'quanh-lab.firebaseapp.com'
    dialog = sel('#accountDialog')
    sel('#openAccount').click()
    expect(dialog).to_have_attribute('lang', locale)
    expect(sel('#accountForm')).to_have_attribute('aria-busy', 'false')
    page.evaluate('document.fonts.ready')

    def fits(state):
        assert dialog.evaluate("""d => d.scrollWidth <= d.clientWidth &&
            d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().right <= innerWidth
        """), (path, width, theme, locale, state)

    google = sel('#accountGoogle')
    email = sel('#accountEmail')
    help_box = sel('details#accountHelp')
    expect(google).to_be_visible()
    expect(email).to_be_visible()
    expect(sel('.google-symbol')).to_have_css('stroke', 'none')
    fits('signin')
    expect(google).to_have_attribute('aria-describedby', 'accountDomainNote')
    help_box.locator('summary').press('Enter')
    expect(sel('#accountDomain')).to_be_visible()
    expect(sel('#accountDomain')).to_have_text(expected)
    expect(help_box.locator('strong')).to_be_visible()
    expect(help_box.locator('strong')).to_have_text('accounts.google.com')
    fits('help')
    sel('[data-account-mode=signup]').press('Enter')
    expect(sel('#accountPassword')).to_have_attribute('autocomplete', 'new-password')
    expect(email).to_be_visible()
    fits('signup')
    sel('.account-modes [data-account-mode=signin]').press('Enter')
    sel('#accountReset').press('Enter')
    for item in (google, help_box, sel('#accountPassword')):
        expect(item).to_be_hidden()
    expect(email).to_be_visible()
    fits('reset')
    sel('#accountBack').press('Enter')
    expect(google).to_be_visible()
    expect(help_box).to_be_visible()
    expect(sel('#accountPassword')).to_have_attribute('autocomplete', 'current-password')
    sel('#accountPassword').fill('fixture-only-password')
    page.evaluate('window.cancelNextPopup = true')
    google.click()
    expect(sel('#accountError')).to_be_visible()
    expect(sel('#accountError')).to_contain_text('Google')
    expect(google).to_be_enabled()
    expect(sel('#accountPassword')).to_have_value('')
    fits('cancelled')
    google.click()
    expect(sel('#accountName')).to_have_text('Quốc Anh')
    expect(sel('#accountProvider')).to_contain_text('Google')
    expect(sel('#accountError')).to_be_hidden()
    expect(help_box).to_be_hidden()
    fits('profile')
    page.keyboard.press('Escape')
    expect(dialog).to_be_hidden()
    expect(sel('#openAccount')).to_be_focused()
    sel('#openAccount').click()
    sel('#accountSignOut').click()
    expect(google).to_be_visible()
    sel('#accountSkip').click()
    expect(dialog).to_be_hidden()
    expect(sel('#openAccount')).to_be_focused()
    assert not errors, errors
    ctx.close()
    print('PASS', path, width, theme, locale, flush=True)


if __name__ == '__main__':
    with serve('local') as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--mute-audio'])
        for path in ('/index.html#library', '/books.html'):
            for width in (320, 390, 1366):
                for theme, locale in [('light', 'vi-VN'), ('dark', 'en-US')]:
                    trial(browser, base, path, width, theme, locale)
        browser.close()
