from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os
base = 'http://localhost:5173'
def button(page,name):
    return page.get_by_role('button',name=name,exact=True)
def go(page,path,heading):
    page.goto(base+path,wait_until='domcontentloaded')
    expect(page.get_by_role('heading',name=heading,exact=True)).to_be_visible(timeout=20000)
def login(page,email,password):
    page.goto(base+'/login')
    page.locator('#login-email').fill(email)
    page.locator('#login-password').fill(password)
    page.locator('form').get_by_role('button',name='Sign In',exact=True).click()
    page.wait_for_url('**/dashboard',timeout=20000)
def logout(page):
    page.goto(base+'/logout')
    button(page,'Sign out').click()
    page.wait_for_url('**/login')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None,headless=True)
    c=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
    c.route('**/*',lambda r: r.continue_() if r.request.url.startswith(('http://localhost:','ws://localhost:','data:','blob:')) else r.abort())
    page=c.new_page(); page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(base+'/projects')
    page.wait_for_url('**/login')
    login(page,'first@example.test','TestingPass123')
    print('PASS: unauthenticated redirect and login through Vite proxy',flush=True)
    cookie=[x for x in c.cookies() if x['name']=='buildflow_session'][0]
    assert cookie['httpOnly'] and cookie['sameSite']=='Lax'
    assert 'buildflow_session' not in page.evaluate('document.cookie')
    assert not page.evaluate("localStorage.getItem('buildflow-token') || sessionStorage.getItem('buildflow-session-token')")
    page.reload(); page.wait_for_url('**/dashboard')
    expect(page.get_by_text('Active Projects',exact=True)).to_be_visible()
    print('PASS: session retained after refresh; cookie inaccessible to page JavaScript',flush=True)

    go(page,'/projects','Projects')
    button(page,'New Project').click()
    form=page.locator('form')
    form.get_by_placeholder('e.g. Sunrise Apartments').fill('Security Test Project')
    form.get_by_placeholder('e.g. Delhi, India').fill('Delhi')
    form.get_by_placeholder('e.g. ₹2.5 Cr').fill('₹2 Cr')
    form.locator('input[type=number]').fill('25')
    form.get_by_placeholder('e.g. Jan 2027 – Dec 2027').fill('2027')
    button(page,'Create Project').click()
    expect(page.get_by_text('Security Test Project',exact=True)).to_be_visible()
    page.reload()
    expect(page.get_by_text('Security Test Project',exact=True)).to_be_visible()
    print('PASS: project create and refresh',flush=True)

    go(page,'/workers','Workers')
    button(page,'Add Worker').click()
    form=page.locator('form')
    form.get_by_placeholder('e.g. Rahul Sharma').fill('Security Test Worker')
    form.get_by_placeholder('+91 98765 43210').fill('1234567890')
    form.get_by_placeholder('e.g. Noida, UP').fill('Delhi')
    form.locator('select').nth(1).select_option(label='Security Test Project · Delhi')
    button(page,'Save Worker').click()
    expect(page.get_by_text('Security Test Worker',exact=True)).to_be_visible()
    print('PASS: worker create and owner-linked project dropdown',flush=True)
    
    go(page,'/schedule','Schedule')
    button(page,'Add Schedule').click()
    form=page.locator('form')
    form.locator('select').nth(0).select_option(label='Security Test Project · Delhi')
    form.get_by_placeholder('e.g. Foundation Work').fill('Security Test Task')
    form.locator('select').nth(1).select_option(label='Security Test Worker - Site Engineer')
    form.locator('input[type=date]').fill('2027-01-15')
    form.locator('input[type=time]').fill('09:30')
    form.get_by_role('button',name='Add Schedule',exact=True).click()
    expect(page.get_by_text('Security Test Task',exact=True)).to_be_visible()
    print('PASS: schedule create and real project/worker assignments',flush=True)

    go(page,'/budget','Project Budget')
    button(page,'Add Expense').click()
    form=page.locator('form')
    form.get_by_placeholder('e.g. Cement purchase').fill('Security Test Expense')
    form.get_by_placeholder('Enter amount').fill('1500.50')
    form.get_by_role('button',name='Add Expense',exact=True).click()
    expect(page.get_by_text('Security Test Expense',exact=True)).to_be_visible()
    print('PASS: expense create',flush=True)

    page.goto(base+'/reports')
    expect(page.get_by_role('heading',name='Reports & analytics')).to_be_visible()
    expect(page.get_by_text('Security Test Project',exact=True).first).to_be_visible()
    with page.expect_download() as download:
        page.get_by_role('button',name='Export full report').click()
    csv=Path(download.value.path()).read_text(encoding='utf-8-sig')
    for value in ['Security Test Project','Security Test Worker','Security Test Task','Security Test Expense']:
        assert value in csv, value
    print('PASS: reports derived from real fixture records and CSV download',flush=True)

    go(page,'/settings','Settings')
    page.locator('#fullName').fill('Security Review User')
    button(page,'Save Changes').click()
    expect(button(page,'Saved Successfully')).to_be_visible()
    go(page,'/profile','My Profile')
    expect(page.get_by_text('Security Review User',exact=True).first).to_be_visible()
    print('PASS: settings and profile persistence',flush=True)
    
    page.set_viewport_size({'width':390,'height':844})
    for path in ['/dashboard','/projects','/workers','/schedule','/budget','/reports','/settings','/profile']:
        page.goto(base+path,wait_until='domcontentloaded')
        expect(page.locator('main')).to_be_visible()
        page.wait_for_timeout(450)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'),path
    print('PASS: mobile viewport across eight pages; no document-level horizontal overflow',flush=True)
    page.set_viewport_size({'width':1440,'height':900})
    logout(page)
    assert not [x for x in c.cookies() if x['name']=='buildflow_session']
    login(page,'second@example.test','TestingPass123')
    go(page,'/projects','Projects')
    expect(page.get_by_text('No projects yet.',exact=False)).to_be_visible()
    assert not page.get_by_text('Security Test Project',exact=True).count()
    print('PASS: sign-out, second account data isolation',flush=True)
    logout(page)
    # Built frontend is served directly from Express. Validate CSP and same-origin cookie flow.
    base='http://localhost:5000'
    login(page,'first@example.test','TestingPass123')
    go(page,'/projects','Projects')
    expect(page.get_by_text('Security Test Project',exact=True)).to_be_visible()
    logout(page)
    print('PASS: production bundle served by Express with same-origin API',flush=True)
    assert not errors, errors
    print('PASS: no uncaught browser page errors',flush=True)
    browser.close()
