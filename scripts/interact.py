# Launch page with the build checked (sample data): python3 scripts/interact.py
import json, os, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import shoot
from playwright.sync_api import sync_playwright

ROOT = shoot.ROOT
p = shoot.serve()
errors = []
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for vw, vh, tag in [(1440, 900, "desktop"), (390, 844, "mobile")]:
            ctx = b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if tag == "mobile" else 1, reduced_motion="reduce")
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            shoot.routes(page)
            page.goto(f"http://localhost:{shoot.PORT}/launch", wait_until="networkidle")
            page.fill("input[placeholder^='Your program']", "4fJKKRdLHmZEsTL4mvEn4p5b62rkDABC4fJKKRdLHmZE")
            page.fill("input[placeholder^='owner/name']", "relaylabs/relay-router")
            page.fill("input[placeholder='https://your.app']", "https://relayswap.app")
            page.click("text=Run the checks")
            page.wait_for_timeout(1200)
            page.screenshot(path=os.path.join(ROOT, "qa", f"launch-checked-{tag}.png"), full_page=True)
            ow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            if ow > 1: errors.append(f"launch-checked {tag}: overflow {ow}px")
            ctx.close()
        b.close()
finally:
    import signal
    os.killpg(os.getpgid(p.pid), signal.SIGTERM)
print("\n".join(errors) if errors else "INTERACT OK")
