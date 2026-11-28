# DEPLOYED launch video, 1920x1080 at 30 fps, drawn in a page and encoded per scene.
# python3 scripts/launch_video.py [--still t1,t2,...]  ->  grafik/launch-video.mp4 (or stills in qa/)
import os, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from graphics import fonts, GLYPH, BG, INK, BLUE, BLUE_LO  # noqa: E402

W, H, FPS = 1920, 1080, 30
SCENES = [("a-console", 0.0, 7.0), ("b-headline", 7.0, 10.4), ("c-end", 10.4, 14.0)]

CHECK = '<svg viewBox="0 0 16 16" width="20" height="20"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

HTML = """<html><head><style>{ff}
*{{margin:0;box-sizing:border-box}}
body{{width:1920px;height:1080px;background:{bg};color:{ink};font-family:FS;overflow:hidden;position:relative}}
.bgl{{position:absolute;inset:0;background:radial-gradient(900px 560px at 50% 52%,rgba(91,140,255,.15),transparent 70%),linear-gradient(rgba(200,214,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(200,214,255,.05) 1px,transparent 1px);background-size:auto,64px 64px,64px 64px}}
.top{{position:absolute;left:72px;top:58px;display:flex;align-items:center;gap:14px;font-family:FD;font-weight:750;font-size:34px;letter-spacing:-.035em}}
.live{{position:absolute;right:72px;top:62px;display:flex;align-items:center;gap:12px;font-family:CM;font-size:20px;color:#b4bdd0;padding:9px 18px;border:1px solid rgba(200,214,255,.16);border-radius:99px}}
.live i{{width:11px;height:11px;border-radius:50%;background:{blue};box-shadow:0 0 14px {blue}}}
#con{{position:absolute;left:50%;top:50%;width:1300px;border:1px solid rgba(200,214,255,.16);border-radius:22px;background:linear-gradient(180deg,#10151f,#080b12);box-shadow:0 60px 140px -40px #000;overflow:hidden;font-family:CM}}
.bar{{display:flex;align-items:center;gap:16px;height:68px;padding:0 26px;border-bottom:1px solid rgba(200,214,255,.08);font-size:21px;color:#b4bdd0}}
.tab{{padding:7px 16px;border-radius:10px;background:#161c29;border:1px solid rgba(200,214,255,.13);color:{ink}}}
.sd{{width:12px;height:12px;border-radius:50%;background:#f3cd4e;box-shadow:0 0 14px #f3cd4e}}
.sd.ok{{background:{blue};box-shadow:0 0 14px {blue}}}
.cmd{{padding:28px 32px 14px;font-size:27px;color:#b4bdd0;white-space:nowrap;min-height:78px}} .cmd i{{font-style:normal;color:{blue}}} .cmd s{{text-decoration:none;color:#525b70}}
.car{{display:inline-block;width:14px;height:28px;background:{blue};vertical-align:-4px;margin-left:4px}}
.ln{{display:grid;grid-template-columns:170px 1fr auto 40px;gap:18px;align-items:center;padding:20px 32px;border-top:1px dashed rgba(200,214,255,.12);font-size:27px;opacity:.15}}
.ln.on{{opacity:1}}
.k{{color:#7d879c}} .v{{color:{ink}}} .ln.ok .v{{color:#c3d3ff}} .r{{color:#7d879c;font-size:22px}}
.ok-i{{width:38px;height:38px;border-radius:9px;background:rgba(91,140,255,.16);color:{blue};display:grid;place-items:center;opacity:0}}
.ln.ok .ok-i{{opacity:1}}
.st{{position:relative;width:38px;height:38px;display:grid;place-items:center}}
.st > *{{grid-area:1/1}}
.spin{{width:24px;height:24px;border-radius:50%;border:3px solid #f3cd4e;border-right-color:transparent;opacity:0}}
.ln.on:not(.ok) .spin{{opacity:1}}
.tag{{font-size:19px;padding:5px 14px;border-radius:99px;background:{blue_lo};color:#fff;opacity:0}}
.ln.ok .tag{{opacity:1}}
.res{{margin:8px 32px 30px;padding:22px 24px;border-radius:12px;background:rgba(91,140,255,.09);border:1px solid rgba(91,140,255,.35);color:#c3d3ff;font-size:27px;display:flex;gap:18px;align-items:center;opacity:0}}
.res b{{width:12px;height:12px;border-radius:3px;background:#c3d3ff;box-shadow:0 0 14px #c3d3ff}}
#hl{{position:absolute;left:0;right:0;top:50%;text-align:center;font-family:FD;font-weight:760;font-size:220px;line-height:.9;letter-spacing:-.055em}}
#hl span{{display:block}}
#hl em{{font-style:normal;color:{blue};text-shadow:0 0 70px rgba(91,140,255,.5)}}
#end{{position:absolute;left:0;right:0;top:50%;display:flex;flex-direction:column;align-items:center;text-align:center}}
#end svg{{width:170px;height:170px;filter:drop-shadow(0 0 40px rgba(91,140,255,.5));margin-bottom:34px}}
.e1{{font-family:FD;font-weight:760;font-size:120px;letter-spacing:-.05em;line-height:1}}
.e1 em{{font-style:normal;color:{blue}}}
.e2{{margin-top:28px;font-size:34px;color:#b4bdd0}}
.e3{{margin-top:34px;font-family:CM;font-size:22px;color:#7d879c;display:flex;gap:16px;align-items:center}}
.e3 i{{width:10px;height:10px;border-radius:50%;background:{blue};box-shadow:0 0 12px {blue}}}
</style></head><body>
<div class="bgl"></div>
<div class="top"><svg width="44" height="44" viewBox="0 0 64 64">{g}</svg>deployed</div>
<div class="live"><i></i>Live on Solana</div>
<div id="con">
  <div class="bar"><span class="tab">deployed verify</span><span class="sd" id="sd"></span><span id="st">checking</span></div>
  <div class="cmd" id="cmd"></div>
  <div class="ln" id="l0"><span class="k">program</span><span class="v">executable · on mainnet</span><span class="r">deployed</span><span class="st"><span class="spin"></span><span class="ok-i">{check}</span></span></div>
  <div class="ln" id="l1"><span class="k">authority</span><span class="v">= launching wallet</span><span class="tag">dev-verified</span><span class="st"><span class="spin"></span><span class="ok-i">{check}</span></span></div>
  <div class="ln" id="l2"><span class="k">repo</span><span class="v">public · commits in 14 days</span><span class="r">head pushed</span><span class="st"><span class="spin"></span><span class="ok-i">{check}</span></span></div>
  <div class="ln" id="l3"><span class="k">app</span><span class="v">https · answering</span><span class="r">200</span><span class="st"><span class="spin"></span><span class="ok-i">{check}</span></span></div>
  <div class="res" id="res"><b></b>build passed · coin live on the curve</div>
</div>
<div id="hl"><span id="h1">No <em>deploy</em>,</span><span id="h2">no coin.</span></div>
<div id="end"><svg viewBox="0 0 64 64">{g}</svg><div class="e1">$DEPLOYED is <em>live</em>.</div><div class="e2">A launchpad that only opens for teams that shipped.</div><div class="e3"><i></i>Program · repo · app, checked before the coin exists</div></div>
<script>
"""

JS = r"""const CMD = '<i>$</i> deployed verify <s>--program</s> &lt;id&gt; <s>--repo</s> &lt;owner/name&gt; <s>--app</s> &lt;url&gt;';
const PLAIN = '$ deployed verify --program <id> --repo <owner/name> --app <url>';
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
const seg = (t, a, b) => ease((t - a) / (b - a));
function typed(n) {
  // reveal the first n plain characters of the highlighted command
  let out = '', count = 0, i = 0;
  while (i < CMD.length && count < n) {
    if (CMD[i] === '<') { const j = CMD.indexOf('>', i); out += CMD.slice(i, j + 1); i = j + 1; continue; }
    if (CMD[i] === '&') { const j = CMD.indexOf(';', i); out += CMD.slice(i, j + 1); i = j + 1; count++; continue; }
    out += CMD[i]; i++; count++;
  }
  if (out.includes('<i>') && !out.includes('</i>')) out += '</i>';
  if ((out.match(/<s>/g) || []).length > (out.match(/<\/s>/g) || []).length) out += '</s>';
  return out;
}
function draw(t) {
  const con = document.getElementById('con');
  const cin = seg(t, 0, 0.5), cout = seg(t, 6.8, 7.4);
  con.style.opacity = cin * (1 - cout);
  con.style.transform = `translate(-50%, calc(-50% + ${(1 - cin) * 30}px)) scale(${1 - cout * 0.05})`;
  const n = Math.floor(clamp((t - 0.55) / 1.5) * PLAIN.length);
  const caret = t < 2.4 && Math.floor(t * 2) % 2 === 0 ? '<span class="car"></span>' : (t < 2.1 ? '<span class="car"></span>' : '');
  document.getElementById('cmd').innerHTML = typed(n) + caret;
  const starts = [2.3, 2.95, 3.6, 4.25];
  starts.forEach((s, k) => {
    const el = document.getElementById('l' + k);
    el.classList.toggle('on', t >= s);
    el.classList.toggle('ok', t >= s + 0.5);
    const sp = el.querySelector('.spin');
    sp.style.transform = `rotate(${t * 720}deg)`;
  });
  const done = t >= 4.95;
  const res = document.getElementById('res');
  const r = seg(t, 4.95, 5.35);
  res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 10}px)`;
  document.getElementById('sd').classList.toggle('ok', done);
  document.getElementById('st').textContent = done ? 'build passed' : 'checking';
  const hl = document.getElementById('hl');
  const hin1 = seg(t, 7.1, 7.6), hin2 = seg(t, 7.55, 8.05), hout = seg(t, 10.0, 10.5);
  hl.style.transform = `translateY(-50%) scale(${1 - hout * 0.04})`;
  hl.style.opacity = 1 - hout;
  const h1 = document.getElementById('h1'), h2 = document.getElementById('h2');
  h1.style.opacity = hin1; h1.style.transform = `translateY(${(1 - hin1) * 40}px)`;
  h2.style.opacity = hin2; h2.style.transform = `translateY(${(1 - hin2) * 40}px)`;
  const end = document.getElementById('end');
  const ein = seg(t, 10.35, 10.95);
  end.style.opacity = ein; end.style.transform = `translateY(calc(-50% + ${(1 - ein) * 30}px))`;
}
draw(0);
"""

TAIL = """</script>
</body></html>"""


def main():
    out_dir = os.path.join(ROOT, "grafik")
    qa = os.path.join(ROOT, "qa")
    os.makedirs(qa, exist_ok=True)
    page_path = os.path.join(qa, "_video.html")
    open(page_path, "w").write(HTML.format(ff=fonts(), g=GLYPH.format(ink=INK, blue=BLUE), bg=BG, ink=INK, blue=BLUE, blue_lo=BLUE_LO, check=CHECK) + JS + TAIL)
    stills = None
    if "--still" in sys.argv:
        stills = [float(x) for x in sys.argv[sys.argv.index("--still") + 1].split(",")]
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H})
        pg.goto(f"file://{page_path}")
        pg.wait_for_timeout(600)
        if stills:
            for t in stills:
                pg.evaluate(f"draw({t})")
                pg.screenshot(path=os.path.join(qa, f"video-{t:.1f}.jpg"), type="jpeg", quality=92)
            b.close()
            print("stills ok")
            return
        parts = []
        for name, a, z in SCENES:
            tmp = os.path.join(qa, f"_scene-{name}.tmp.mp4")
            final = os.path.join(qa, f"_scene-{name}.mp4")
            ff = subprocess.Popen(
                ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                 "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS), tmp],
                stdin=subprocess.PIPE,
            )
            frames = round((z - a) * FPS)
            for i in range(frames):
                pg.evaluate(f"draw({a + i / FPS})")
                ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
            ff.stdin.close()
            if ff.wait() != 0:
                raise SystemExit(f"ffmpeg failed on {name}")
            os.replace(tmp, final)
            parts.append(final)
        b.close()
    lst = os.path.join(qa, "_scenes.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    tmp = os.path.join(out_dir, "launch-video.tmp.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, os.path.join(out_dir, "launch-video.mp4"))
    os.remove(page_path)
    print("video ok")


if __name__ == "__main__":
    main()
