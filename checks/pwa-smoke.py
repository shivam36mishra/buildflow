"""Optional browser test against the local synthetic-data fixture, not Atlas."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("PWA_TEST_BASE_URL", "http://localhost:5000").rstrip("/")
ignore_https = os.getenv("PWA_TEST_IGNORE_HTTPS_ERRORS") == "1"
with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE") or None,
        headless=True,
        args=["--ignore-certificate-errors"] if ignore_https else [],
    )

    def open_app(device):
        ctx = browser.new_context(
            **device, ignore_https_errors=ignore_https
        )
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(
            (base + "/", "data:", "blob:")
        ) else r.abort())
        page = ctx.new_page()
        page.set_default_timeout(20000)
        page.goto(base + "/")
        expect(page.get_by_role("heading", name="Every site. Every detail. One workspace.")).to_be_visible()
        page.wait_for_function("Boolean(navigator.serviceWorker.controller)")
        assert page.evaluate("window.isSecureContext")
        scope = page.evaluate("navigator.serviceWorker.ready.then(r => r.scope)")
        assert scope == base + "/", scope
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
        manifest = page.request.get(base + "/manifest.webmanifest")
        assert manifest.ok
        assert "application/manifest+json" in manifest.headers["content-type"]
        assert manifest.json()["display"] == "standalone"
        for icon in manifest.json()["icons"]:
            response = page.request.get(base + icon["src"])
            assert response.ok and response.headers["content-type"].startswith("image/png")
        return ctx, page

    ctx, page = open_app({"viewport": {"width": 1440, "height": 900}})
    cdp = ctx.new_cdp_session(page)
    errors = cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
    assert not errors, errors
    print("PASS: desktop Chromium manifest, icons, installability and active service worker", flush=True)

    page.goto(base + "/login")
    page.locator("#login-email").fill("first@example.test")
    page.locator("#login-password").fill("TestingPass123")
    page.locator("form").get_by_role("button", name="Sign In", exact=True).click()
    page.wait_for_url("**/dashboard")
    expect(page.get_by_text("Active Projects", exact=True)).to_be_visible()
    page.goto(base + "/projects")
    expect(page.get_by_role("heading", name="Projects", exact=True)).to_be_visible()
    page.reload()
    expect(page.get_by_role("heading", name="Projects", exact=True)).to_be_visible()
    api = page.request.get(base + "/api/projects")
    assert api.ok and api.headers["cache-control"] == "no-store"

    ctx.set_offline(True)
    assert page.evaluate("fetch('/api/auth/me',{cache:'no-store'}).then(r => false, () => true)")
    response = page.goto(base + "/projects", wait_until="domcontentloaded")
    assert response.status == 503
    expect(page.get_by_role("heading", name="You're offline")).to_be_visible()
    assert page.evaluate("caches.keys()") == []
    ctx.set_offline(False)
    page.get_by_role("link", name="Try again").click()
    page.wait_for_url("**/dashboard")
    expect(page.get_by_text("Active Projects", exact=True)).to_be_visible()
    print("PASS: online login, navigation and refresh, offline notice, no private API cache, reconnect", flush=True)
    ctx.close()

    for device in ("Pixel 7", "iPhone 13"):
        # Chromium emulation checks the existing responsive layout and PWA
        # resources. It is not a physical Android or iOS Safari install test.
        mobile, mobile_page = open_app({key: value for key, value in p.devices[device].items() if key != "default_browser_type"})
        print(f"PASS: {device} viewport and touch emulation, manifest and service worker", flush=True)
        mobile.close()

    browser.close()
