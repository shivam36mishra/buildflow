import os
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None,headless=True)
    c=b.new_context(ignore_https_errors=True,viewport={'width':1280,'height':900})
    c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('https://localhost:','blob:','data:')) else r.abort())
    a=c.new_page()
    a.goto('https://localhost:5443/login')
    a.locator('#login-email').fill('first@example.test')
    a.locator('#login-password').fill('TestingPass123')
    a.get_by_label('Remember me').check()
    a.locator('form').get_by_role('button',name='Sign In',exact=True).click()
    a.wait_for_url('**/dashboard',timeout=20000)
    cookie=[x for x in c.cookies() if x['name']=='__Host-buildflow_session'][0]
    assert cookie['httpOnly'] and cookie['secure'] and cookie['sameSite']=='Lax' and cookie['expires']>0
    assert '__Host-buildflow_session' not in a.evaluate('document.cookie')
    second=c.new_page();second.goto('https://localhost:5443/projects')
    expect(second.get_by_role('heading',name='Projects',exact=True)).to_be_visible()
    a.goto('https://localhost:5443/logout')
    a.get_by_role('button',name='Sign out',exact=True).click()
    a.wait_for_url('**/login')
    second.wait_for_url('**/login',timeout=20000)
    assert not [x for x in c.cookies() if x['name']=='__Host-buildflow_session']
    print('PASS: HTTPS production Secure/HttpOnly/host-only persistent cookie, same-origin bundle, logout and cross-tab invalidation')
    b.close()
