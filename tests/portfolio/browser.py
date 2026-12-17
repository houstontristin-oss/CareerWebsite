"""Run with the portfolio served from 127.0.0.1:8080."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = "http://127.0.0.1:8080"
pages = ["index.html", "about.html", "projects.html"]
pages.extend(str(p) for p in sorted(Path("projects").glob("*.html")))
errors = []
posts = []


def intercept(route):
    request = route.request
    if request.url.startswith(ROOT + "/") and request.method == "GET":
        route.continue_()
    elif request.url == "http://localhost:3000/api/contact":
        headers = {"Access-Control-Allow-Origin": ROOT,
                   "Access-Control-Allow-Headers": "Content-Type",
                   "Access-Control-Allow-Methods": "POST, OPTIONS"}
        if request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
            return
        posts.append(request.post_data_json)
        if result == 0:
            route.abort()
        else:
            route.fulfill(status=result, headers=headers, json={"message": "Sent"})
    else:
        route.abort()  # Never deliver email or contact external services.


with sync_playwright() as engine:
    browser = engine.chromium.launch(channel="chrome")
    page = browser.new_page(reduced_motion="reduce", service_workers="block")
    page.route("**/*", intercept)
    page.on("pageerror", lambda error: errors.append(str(error)))
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 850})
        for path in pages:
            page.goto(f"{ROOT}/{path}")
            expect(page.locator("h1")).to_have_count(1)
            if page.locator(".bench").count():
                expect(page.locator(".bench")).to_be_visible()
            overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert overflow <= 1, (path, width, overflow)
            if path == "projects.html":
                first = page.locator(".project-image img").first
                expect(first).to_have_attribute("fetchpriority", "high")
                assert first.evaluate("img => img.complete && img.naturalWidth > 0")
                if width == 320:
                    assert first.evaluate("img => img.currentSrc.endsWith('-480.webp')")
            if path == "about.html":
                page.keyboard.press("Tab")
                expect(page.locator(".skip")).to_be_focused()
                page.keyboard.press("Enter")
                expect(page.locator("main")).to_be_focused()
                menu = page.locator(".menu-toggle")
                if width <= 860:
                    menu.focus()
                    page.keyboard.press("Enter")
                    expect(menu).to_have_attribute("aria-expanded", "true")
                    page.keyboard.press("Tab")
                    expect(page.locator(".nav-links a").first).to_be_focused()
                    page.keyboard.press("Escape")
                    expect(menu).to_be_focused()
                    expect(page.locator(".nav-links")).to_be_hidden()
                else:
                    expect(page.locator(".nav-links")).to_be_visible()
        print("Layout checked at", width)
    page.goto(ROOT + "/")
    page.locator("#contact-form-toggle").click()
    expect(page.locator("#contact-name")).to_be_focused()
    submit = page.locator("#contact-submit")
    submit.click()
    assert not posts
    page.fill("#contact-name", "Portfolio Test")
    page.fill("#contact-email", "test@example.com")
    page.fill("#contact-message", "Testing the contact form.")
    for result, expected in [(429, "Too many"), (500, "Something went wrong"),
                             (0, "Something went wrong"), (200, "✓ Sent")]:
        count = len(posts)
        submit.click()
        expect(page.locator("#contact-status")).to_contain_text(expected)
        expect(submit).to_be_enabled()
        assert len(posts) == count + 1 and posts[-1]["email"] == "test@example.com"
        expect(page.locator("#contact-message")).to_have_value(
            "" if result == 200 else "Testing the contact form.")
    assert not errors, errors
    browser.close()
