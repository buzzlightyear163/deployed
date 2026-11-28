# X graphics for DEPLOYED, coded (no image models): pfp options and the banner.
# python3 scripts/graphics.py  ->  grafik/pfp-pixel.png, grafik/pfp-mark.png, grafik/banner.png
import os
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "grafik")
NM = os.path.join(ROOT, "node_modules")
os.makedirs(OUT, exist_ok=True)

BG = "#05070c"
INK = "#e8ecf5"
BLUE = "#5b8cff"
BLUE_HI = "#9db8ff"
BLUE_LO = "#3d6bff"


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


# ---------- Pixel mark: the box with the check leaving through the open corner, on a 24 grid ----------
def pixel_mark():
    n = 24
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = hexrgb(INK) + (255,)
    # box, open at the top right: top edge stops short, right edge starts low
    d.rectangle([2, 5, 13, 6], fill=ink)  # top
    d.rectangle([2, 5, 3, 21], fill=ink)  # left
    d.rectangle([2, 20, 18, 21], fill=ink)  # bottom
    d.rectangle([17, 12, 18, 21], fill=ink)  # right
    for x, y in [(2, 5), (2, 21), (18, 21)]:  # rounded corners
        img.putpixel((x, y), (0, 0, 0, 0))
    blue = hexrgb(BLUE) + (255,)
    hi = hexrgb(BLUE_HI) + (255,)
    # check: short arm down, long arm up and out through the gap
    short = [(6, 12), (7, 13), (8, 14), (9, 15)]
    long_ = [(10, 14), (11, 13), (12, 12), (13, 11), (14, 10), (15, 9), (16, 8), (17, 7), (18, 6)]
    for x, y in short + long_:
        d.rectangle([x, y, x + 1, y + 1], fill=blue)
    for x, y in long_[2:]:
        img.putpixel((x, y), hi)  # light edge on the long arm
    # arrowhead at the open corner, joined to the end of the long arm
    head = [(19, 5), (20, 6), (19, 6), (17, 2), (18, 2), (19, 2), (20, 2), (21, 2), (21, 3), (21, 4), (21, 5), (21, 6),
            (18, 3), (19, 3), (20, 3), (20, 4), (20, 5), (19, 4)]
    for x, y in head:
        img.putpixel((x, y), blue)
    for x, y in [(17, 2), (18, 2), (19, 2), (20, 2), (21, 2)]:
        img.putpixel((x, y), hi)
    return img


def pfp_pixel(size=1000):
    bg = Image.new("RGB", (size, size), hexrgb(BG))
    d = ImageDraw.Draw(bg)
    # faint pixel grid and a cobalt glow behind the mark
    cell = size // 40
    for i in range(0, size, cell):
        d.line([(i, 0), (i, size)], fill=(14, 19, 32))
        d.line([(0, i), (size, i)], fill=(14, 19, 32))
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(330, 0, -6):
        a = int(46 * (1 - r / 330) ** 1.6)
        gd.ellipse([size / 2 - r, size / 2 - r, size / 2 + r, size / 2 + r], fill=(91, 140, 255, a))
    bg = Image.alpha_composite(bg.convert("RGBA"), glow)
    mark = pixel_mark().resize((24 * 24, 24 * 24), Image.NEAREST)
    off = ((size - mark.width) // 2 + 6, (size - mark.height) // 2)
    bg.alpha_composite(mark, off)
    bg.convert("RGB").save(os.path.join(OUT, "pfp-pixel.png"))


def fonts():
    fd = os.path.join(NM, "@fontsource-variable", "funnel-display", "files", "funnel-display-latin-wght-normal.woff2")
    fs = os.path.join(NM, "@fontsource-variable", "funnel-sans", "files", "funnel-sans-latin-wght-normal.woff2")
    m4 = os.path.join(NM, "@fontsource", "commit-mono", "files", "commit-mono-latin-400-normal.woff2")
    m6 = os.path.join(NM, "@fontsource", "commit-mono", "files", "commit-mono-latin-600-normal.woff2")
    return f'''@font-face{{font-family:FD;src:url(file://{fd}) format("woff2-variations");font-weight:300 800}}
@font-face{{font-family:FS;src:url(file://{fs}) format("woff2-variations");font-weight:300 800}}
@font-face{{font-family:CM;src:url(file://{m4}) format("woff2");font-weight:400}}
@font-face{{font-family:CM;src:url(file://{m6}) format("woff2");font-weight:600}}'''


GLYPH = '''<path d="M36 9H20A11 11 0 0 0 9 20v24a11 11 0 0 0 11 11h24a11 11 0 0 0 11-11V30" fill="none" stroke="{ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M20 31.5 28.5 40 49 15.5" fill="none" stroke="{blue}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M41.5 8.5 57 6.8 55.3 22.3Z" fill="{blue}"/>'''

PFP_MARK = """<html><head><style>{ff}
*{{margin:0}} body{{width:1000px;height:1000px;background:{bg};overflow:hidden;position:relative}}
body::before{{content:"";position:absolute;inset:0;background:radial-gradient(420px 420px at 50% 50%,rgba(91,140,255,.22),transparent 70%),linear-gradient(rgba(200,214,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(200,214,255,.05) 1px,transparent 1px);background-size:auto,50px 50px,50px 50px}}
svg{{position:absolute;left:50%;top:50%;width:560px;height:560px;transform:translate(-48%,-50%);filter:drop-shadow(0 0 40px rgba(91,140,255,.45))}}
</style></head><body><svg viewBox="0 0 64 64">{g}</svg></body></html>"""

BANNER = """<html><head><style>{ff}
*{{margin:0;box-sizing:border-box}}
body{{width:1500px;height:500px;background:{bg};color:{ink};font-family:FS;overflow:hidden;position:relative}}
body::before{{content:"";position:absolute;inset:0;background:radial-gradient(700px 380px at 78% 52%,rgba(91,140,255,.16),transparent 70%),linear-gradient(rgba(200,214,255,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(200,214,255,.055) 1px,transparent 1px);background-size:auto,50px 50px,50px 50px}}
.h{{position:absolute;left:96px;top:92px;font-family:FD;font-weight:760;font-size:118px;line-height:.9;letter-spacing:-.055em}}
.h em{{font-style:normal;color:{blue};text-shadow:0 0 44px rgba(91,140,255,.45)}}
.sub{{position:absolute;left:100px;top:326px;font-family:CM;font-size:19px;color:#7d879c;letter-spacing:.01em}}
.sub b{{color:#b4bdd0;font-weight:400}}
.con{{position:absolute;right:84px;top:64px;width:600px;border:1px solid rgba(200,214,255,.16);border-radius:16px;background:linear-gradient(180deg,#10151f,#080b12);box-shadow:0 40px 90px -30px #000,0 0 0 1px rgba(0,0,0,.6);overflow:hidden;font-family:CM}}
.bar{{display:flex;align-items:center;gap:12px;height:48px;padding:0 18px;border-bottom:1px solid rgba(200,214,255,.08);font-size:15px;color:#b4bdd0}}
.tab{{padding:5px 12px;border-radius:8px;background:#161c29;border:1px solid rgba(200,214,255,.13);color:{ink}}}
.dot{{width:9px;height:9px;border-radius:50%;background:{blue};box-shadow:0 0 10px {blue}}}
.cmd{{padding:16px 20px 6px;font-size:15px;color:#b4bdd0}} .cmd i{{font-style:normal;color:{blue}}} .cmd s{{text-decoration:none;color:#525b70}}
.ln{{display:grid;grid-template-columns:104px 1fr auto 26px;gap:12px;align-items:center;padding:12px 20px;border-top:1px dashed rgba(200,214,255,.12);font-size:15.5px}}
.k{{color:#7d879c}} .v{{color:#c3d3ff}} .r{{color:#7d879c;font-size:13.5px}}
.ok{{width:24px;height:24px;border-radius:6px;background:rgba(91,140,255,.16);color:{blue};display:grid;place-items:center;font-weight:600}}
.tag{{font-size:12px;padding:3px 9px;border-radius:99px;background:{blue_lo};color:#fff}}
.res{{margin:4px 20px 18px;padding:13px 16px;border-radius:9px;background:rgba(91,140,255,.08);border:1px solid rgba(91,140,255,.32);color:#c3d3ff;font-size:15.5px;display:flex;gap:12px;align-items:center}}
.res i{{width:8px;height:8px;border-radius:2px;background:#c3d3ff;box-shadow:0 0 10px #c3d3ff}}
</style></head><body>
<div class="h">No <em>deploy</em>,<br>no coin.</div>
<div class="sub"><b>program</b> · <b>repo</b> · <b>app</b> — checked before the coin exists</div>
<div class="con">
  <div class="bar"><span class="tab">deployed verify</span><span class="dot"></span>build passed</div>
  <div class="cmd"><i>$</i> deployed verify <s>--program</s> &lt;id&gt; <s>--repo</s> &lt;repo&gt; <s>--app</s> &lt;url&gt;</div>
  <div class="ln"><span class="k">program</span><span class="v">executable · on mainnet</span><span class="r">deployed</span><span class="ok"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
  <div class="ln"><span class="k">authority</span><span class="v">= launching wallet</span><span class="tag">dev-verified</span><span class="ok"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
  <div class="ln"><span class="k">repo</span><span class="v">public · commits in 14d</span><span class="r">head pushed</span><span class="ok"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
  <div class="ln"><span class="k">app</span><span class="v">https · answering</span><span class="r">200</span><span class="ok"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
  <div class="res"><i></i>build passed · coin live on the curve</div>
</div>
</body></html>"""


def render(html, w, h, name):
    path = os.path.join(OUT, f"_{name}.html")
    open(path, "w").write(html)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.goto(f"file://{path}")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, f"{name}.png"))
        b.close()
    os.remove(path)


if __name__ == "__main__":
    pfp_pixel()
    kw = dict(ff=fonts(), bg=BG, ink=INK, blue=BLUE, blue_lo=BLUE_LO)
    render(PFP_MARK.format(g=GLYPH.format(ink=INK, blue=BLUE), **kw), 1000, 1000, "pfp-mark")
    render(BANNER.format(**kw), 1500, 500, "banner")
    print("graphics ok")
