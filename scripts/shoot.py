# Screenshots with sample data: python3 scripts/shoot.py [path ...]
import json, subprocess, sys, time, os, signal, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
import fixtures
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 5199

def serve():
    p = subprocess.Popen(["npx", "vite", "--port", str(PORT), "--strictPort"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, preexec_fn=os.setsid)
    for _ in range(80):
        try:
            urllib.request.urlopen(f"http://localhost:{PORT}/", timeout=1); return p
        except Exception: time.sleep(0.25)
    raise SystemExit("vite did not start")

def routes(page):
    def api(route):
        url = route.request.url
        path = url.split("/api/")[1].split("?")[0]
        data = fixtures.handle(path, url)
        if data is None:
            route.fulfill(status=404, content_type="application/json", body=json.dumps({"error": "fixture missing"}))
            return
        route.fulfill(status=200, content_type="application/json", body=json.dumps(data))
    page.route("**/api/**", api)

def main():
    args = sys.argv[1:]
    fold = "--fold" in args  # first screen only
    shots = [a for a in args if not a.startswith("--")] or ["/"]
    p = serve()
    errors = []
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch()
            for vw, vh, tag in [(1440, 900, "desktop"), (390, 844, "mobile")]:
                ctx = b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if tag == "mobile" else 1, reduced_motion="reduce" if os.environ.get("REDUCE") else "no-preference")
                page = ctx.new_page()
                page.on("pageerror", lambda e: errors.append(str(e)))
                routes(page)
                for path in shots:
                    page.goto(f"http://localhost:{PORT}{path}", wait_until="networkidle")
                    page.wait_for_timeout(int(os.environ.get("WAIT", "1600")))
                    name = (path.strip("/").replace("/", "-") or "home") + f"-{tag}"
                    page.screenshot(path=os.path.join(ROOT, "qa", f"{name}.png"))
                    if not fold:
                        page.screenshot(path=os.path.join(ROOT, "qa", f"{name}-full.png"), full_page=True)
                    if page.query_selector("vite-error-overlay"):
                        errors.append(f"{path} {tag}: vite error overlay")
                    ow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                    if ow > 1: errors.append(f"{path} {tag}: horizontal overflow {ow}px")
                ctx.close()
            b.close()
    finally:
        os.killpg(os.getpgid(p.pid), signal.SIGTERM)
    print("\n".join(errors) if errors else "SHOTS OK")

if __name__ == "__main__":
    main()
