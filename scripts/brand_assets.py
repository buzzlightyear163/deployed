# favicon.svg, mark-512.png, apple-touch-icon.png and og.png for DEPLOYED.
# The mark is the same glyph as src/components/Mark.tsx: a box with a check leaving through the open corner.
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public")
NM = os.path.join(ROOT, "node_modules")

BG = "#05070c"
INK = "#e8ecf5"
PASS = "#5b8cff"


def glyph(ink=INK, accent=PASS):
    return f'''<path d="M36 9H20A11 11 0 0 0 9 20v24a11 11 0 0 0 11 11h24a11 11 0 0 0 11-11V30" fill="none" stroke="{ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M20 31.5 28.5 40 49 15.5" fill="none" stroke="{accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M41.5 8.5 57 6.8 55.3 22.3Z" fill="{accent}"/>'''


def icon_svg(size=64):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="{BG}"/><g transform="translate(7 8) scale(.78)">{glyph()}</g></svg>'''


def font_face():
    fd = os.path.join(NM, "@fontsource-variable", "funnel-display", "files", "funnel-display-latin-wght-normal.woff2")
    fs = os.path.join(NM, "@fontsource-variable", "funnel-sans", "files", "funnel-sans-latin-wght-normal.woff2")
    m4 = os.path.join(NM, "@fontsource", "commit-mono", "files", "commit-mono-latin-400-normal.woff2")
    m6 = os.path.join(NM, "@fontsource", "commit-mono", "files", "commit-mono-latin-600-normal.woff2")
    return f'''@font-face{{font-family:FD;src:url(file://{fd}) format("woff2-variations");font-weight:300 800}}
@font-face{{font-family:FS;src:url(file://{fs}) format("woff2-variations");font-weight:300 800}}
@font-face{{font-family:CM;src:url(file://{m4}) format("woff2");font-weight:400}}
@font-face{{font-family:CM;src:url(file://{m6}) format("woff2");font-weight:600}}'''


OG = """<html><head><style>{ff}
*{{margin:0;box-sizing:border-box}}
body{{width:1200px;height:630px;background:{bg};color:{ink};font-family:FS;overflow:hidden;position:relative}}
body::before{{content:"";position:absolute;inset:0;background:radial-gradient(560px 360px at 78% 64%,rgba(91,140,255,.16),transparent 70%),linear-gradient(rgba(200,214,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(200,214,255,.06) 1px,transparent 1px);background-size:auto,56px 56px,56px 56px}}
.wm{{position:absolute;left:68px;top:58px;display:flex;align-items:center;gap:14px;font-family:FD;font-weight:750;font-size:34px;letter-spacing:-.035em}}
h1{{position:absolute;left:66px;top:150px;font-family:FD;font-weight:760;font-size:100px;line-height:.9;letter-spacing:-.055em}}
h1 em{{font-style:normal;color:{accent};text-shadow:0 0 40px rgba(91,140,255,.35)}}
.sub{{position:absolute;left:70px;top:378px;width:470px;font-size:23px;line-height:1.4;color:#b4bdd0}}
.foot{{position:absolute;left:70px;bottom:52px;font-family:CM;font-size:17px;color:#7d879c;display:flex;gap:18px;align-items:center}}
.foot i{{width:9px;height:9px;border-radius:50%;background:{accent};box-shadow:0 0 12px {accent};display:inline-block}}
.con{{position:absolute;right:56px;top:150px;width:540px;border:1px solid rgba(200,214,255,.16);border-radius:16px;background:linear-gradient(180deg,#10151f,#080b12);box-shadow:0 40px 90px -30px #000;overflow:hidden;font-family:CM}}
.bar{{display:flex;align-items:center;gap:12px;height:50px;padding:0 18px;border-bottom:1px solid rgba(200,214,255,.08);font-size:15px;color:#b4bdd0}}
.tab{{padding:6px 12px;border-radius:8px;background:#161c29;border:1px solid rgba(200,214,255,.13);color:{ink}}}
.dot{{width:9px;height:9px;border-radius:50%;background:{accent};box-shadow:0 0 10px {accent}}}
.ln{{display:grid;grid-template-columns:110px 1fr 30px;gap:12px;align-items:center;padding:15px 20px;border-top:1px dashed rgba(200,214,255,.12);font-size:16px}}
.ln:first-of-type{{border-top:0}}
.k{{color:#7d879c}} .v{{color:#c3d3ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.ok{{width:26px;height:26px;border-radius:6px;background:rgba(91,140,255,.15);color:{accent};display:grid;place-items:center;font-weight:600}}
.res{{margin:6px 20px 20px;padding:15px 16px;border-radius:9px;background:rgba(91,140,255,.08);border:1px solid rgba(91,140,255,.3);color:#c3d3ff;font-size:16px}}
</style></head><body>
<div class="wm"><svg width="42" height="42" viewBox="0 0 64 64">{g}</svg>deployed</div>
<h1>No <em>deploy</em>,<br>no coin.</h1>
<p class="sub">A launchpad that only opens for teams that shipped. Program, repo and app checked before the coin exists.</p>
<div class="foot"><i></i>Live on Solana · Raydium LaunchLab</div>
<div class="con">
  <div class="bar"><span class="tab">deployed verify</span><span class="dot"></span>passed</div>
  <div class="ln"><span class="k">program</span><span class="v">executable · upgradeable</span><span class="ok">✓</span></div>
  <div class="ln"><span class="k">authority</span><span class="v">= launching wallet</span><span class="ok">✓</span></div>
  <div class="ln"><span class="k">repo</span><span class="v">commits in 14 days</span><span class="ok">✓</span></div>
  <div class="ln"><span class="k">app</span><span class="v">200 · answering</span><span class="ok">✓</span></div>
  <div class="res">build passed · coin launched</div>
</div>
</body></html>"""


def main():
    os.makedirs(PUB, exist_ok=True)
    for f in ("favicon.svg", "mark-512.png", "apple-touch-icon.png", "og.png"):
        p = os.path.join(PUB, f)
        if os.path.exists(p):
            os.remove(p)
    open(os.path.join(PUB, "favicon.svg"), "w").write(icon_svg())
    tmp = os.path.join(ROOT, "qa")
    os.makedirs(tmp, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": 512, "height": 512})
        pg.set_content(f'<html><body style="margin:0;background:transparent">{icon_svg(512)}</body></html>')
        pg.screenshot(path=os.path.join(PUB, "mark-512.png"), omit_background=True, clip={"x": 0, "y": 0, "width": 512, "height": 512})
        pg.set_viewport_size({"width": 180, "height": 180})
        pg.set_content(f'<html><body style="margin:0;background:{BG}">{icon_svg(180).replace("rx=\"14\"", "rx=\"0\"")}</body></html>')
        pg.screenshot(path=os.path.join(PUB, "apple-touch-icon.png"), clip={"x": 0, "y": 0, "width": 180, "height": 180})
        html = os.path.join(tmp, "_og.html")
        open(html, "w").write(OG.format(ff=font_face(), g=glyph(), bg=BG, ink=INK, accent=PASS))
        og = b.new_page(viewport={"width": 1200, "height": 630})
        og.goto(f"file://{html}")
        og.wait_for_timeout(500)
        og.screenshot(path=os.path.join(PUB, "og.png"))
        b.close()
    print("assets ok")


if __name__ == "__main__":
    main()
