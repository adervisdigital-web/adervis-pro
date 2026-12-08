# Картинки превью ссылок (og) и favicon.ico для adervis.pro. Рисует HTML-ом в Edge через Playwright, как check.py.
#   assets/og.jpg            — общее превью 1200×630: логотип ADERVIS Web, заголовок первого экрана, свечение. Без работ клиентов.
#   assets/og/<кейс>.jpg     — превью страницы кейса: обложка кейса и название (данные — из карточек src/cases/index.html).
#   favicon.ico              — 16/32/48 px из favicon.svg.
# Запуск из корня проекта: python tools/images.py   (потом python tools/build.py)
import os, sys, re, io, html, asyncio, threading, functools, http.server, socketserver
from playwright.async_api import async_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}"

STYLE = """
@font-face { font-family: "Golos Text"; font-weight: 400; src: url("/fonts/golostext-400.woff2") format("woff2"); }
@font-face { font-family: "Golos Text"; font-weight: 500; src: url("/fonts/golostext-500.woff2") format("woff2"); }
@font-face { font-family: "Golos Text"; font-weight: 600; src: url("/fonts/golostext-600.woff2") format("woff2"); }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #000; color: #f5f5f7; font-family: "Golos Text", sans-serif; -webkit-font-smoothing: antialiased; }
.c { position: relative; width: 1200px; height: 630px; overflow: hidden; }
.halo i { position: absolute; border-radius: 50%; filter: blur(90px); }
.logo { position: absolute; left: 72px; top: 64px; height: 30px; width: auto; }
.mono { font: 400 22px/1.2 ui-monospace, "Cascadia Code", Consolas, monospace; color: #8b949e; }
"""

GENERAL = """<!doctype html><meta charset="utf-8"><style>""" + STYLE + """
.halo i:nth-child(1) { width: 620px; height: 620px; left: 520px; top: 170px; background: rgba(45, 212, 191, .34); }
.halo i:nth-child(2) { width: 560px; height: 560px; left: 800px; top: -60px; background: rgba(59, 130, 246, .4); }
.halo i:nth-child(3) { width: 420px; height: 420px; left: 160px; top: 430px; background: rgba(139, 92, 246, .2); }
h1 { position: absolute; left: 72px; top: 170px; width: 900px; font: 600 92px/1.02 "Golos Text"; letter-spacing: -.045em; text-wrap: balance; }
h1 .str { color: #5eead4; }
.foot { position: absolute; left: 72px; bottom: 60px; right: 72px; display: flex; justify-content: space-between; align-items: baseline; }
.foot p { font: 500 26px/1.3 "Golos Text"; color: #a1a1a6; letter-spacing: -.02em; }
.foot .mono { color: #79c0ff; }
</style><div class="c"><div class="halo"><i></i><i></i><i></i></div>
<img class="logo" src="/assets/brand/web-logo.svg" alt="">
<h1>Разрабатываем сайты и&nbsp;CRM для&nbsp;бизнеса</h1>
<div class="foot"><p>Онлайн-запись, оплата и&nbsp;приложения для&nbsp;клиентов</p><span class="mono">adervis.pro</span></div></div>"""

CASE = """<!doctype html><meta charset="utf-8"><style>""" + STYLE + """
.halo i:nth-child(1) { width: 640px; height: 640px; left: 600px; top: 120px; background: {glow}; }
.halo i:nth-child(2) { width: 460px; height: 460px; left: 940px; top: -120px; background: rgba(59, 130, 246, .3); }
.txt { position: absolute; left: 72px; top: 150px; width: 470px; }
.txt .mono { display: block; margin-bottom: 22px; }
h1 { font: 600 {size}px/1.04 "Golos Text"; letter-spacing: -.045em; text-wrap: balance; }
.txt p { margin-top: 22px; font: 500 26px/1.3 "Golos Text"; color: #a1a1a6; letter-spacing: -.02em; text-wrap: balance; }
.shot { position: absolute; left: 600px; top: 120px; width: 760px; border-radius: 22px; overflow: hidden; border: 1px solid rgba(255, 255, 255, .18); box-shadow: 0 -30px 120px -40px rgba(94, 234, 212, .45), inset 0 1px 0 rgba(255, 255, 255, .25); background: #000; }
.shot img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; object-position: top; }
.foot { position: absolute; left: 72px; bottom: 60px; }
.foot .mono { color: #79c0ff; }
</style><div class="c"><div class="halo"><i></i><i></i></div>
<img class="logo" src="/assets/brand/web-logo.svg" alt="">
<div class="txt"><span class="mono">// кейс</span><h1>{name}</h1><p>{kicker}</p></div>
<div class="shot"><img src="{cover}" alt=""></div>
<div class="foot"><span class="mono">adervis.pro/cases/{slug}/</span></div></div>"""

FAV = """<!doctype html><style>html,body{margin:0;background:transparent}img{display:block;width:256px;height:256px}</style><img src="/favicon.svg" alt="">"""

def cases():
    """Кейсы из карточек страницы «Кейсы»: адрес, название, подпись, обложка, цвет свечения."""
    src = open(os.path.join(ROOT, "src", "cases", "index.html"), encoding="utf-8").read()
    out = []
    for li in re.findall(r'<li class="cc spot"(.*?)</li>', src, re.S):
        slug = re.search(r'href="/cases/([a-z0-9-]+)/"', li).group(1)
        name = re.search(r'<h2><a [^>]*>(.*?)</a></h2>', li).group(1)
        kicker = re.search(r'<p class="cc__k">(.*?)</p>', li).group(1)
        cover = re.search(r'<img src="([^"]+)"', li).group(1)
        c = re.search(r'--c:(rgba\([^)]+\))', li)
        glow = re.sub(r",\s*\.\d+\)$", ", .38)", c.group(1)) if c else "rgba(45, 212, 191, .34)"
        out.append(dict(slug=slug, name=name, kicker=kicker, cover=cover, glow=glow))
    return out

async def render(pg, doc, path, size=(1200, 630), quality=88):
    await pg.set_viewport_size({"width": size[0], "height": size[1]})
    name = "_og_tmp_" + re.sub(r"\W", "", os.path.basename(path)) + ".html"   # своё имя на каждую картинку — без кэша браузера
    tmp = os.path.join(ROOT, name)
    open(tmp, "w", encoding="utf-8").write(doc)
    try:
        await pg.goto(BASE + "/" + name, wait_until="load"); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(300)
        png = await pg.screenshot(type="png", omit_background=path.endswith(".ico"))
    finally:
        os.remove(tmp)
    img = Image.open(io.BytesIO(png))
    if path.endswith(".ico"):
        img.convert("RGBA").save(path, sizes=[(16, 16), (32, 32), (48, 48)])
    else:
        img.convert("RGB").save(path, "JPEG", quality=quality, optimize=True, progressive=True)
    print("готово:", os.path.relpath(path, ROOT))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(reduced_motion="reduce"); pg = await ctx.new_page()
        only = [a for a in sys.argv[1:] if not a.startswith("-")]   # python tools/images.py platforma — только превью этого кейса
        if not only: await render(pg, GENERAL, os.path.join(ROOT, "assets", "og.jpg"))
        os.makedirs(os.path.join(ROOT, "assets", "og"), exist_ok=True)
        for c in cases():
            if only and c["slug"] not in only: continue
            plain = html.unescape(re.sub(r"<[^>]+>", "", c["name"]))
            doc = CASE.replace("{glow}", c["glow"]).replace("{size}", "72" if len(plain) <= 14 else "60" if len(plain) <= 20 else "50").replace("{name}", c["name"]) \
                      .replace("{kicker}", c["kicker"]).replace("{cover}", c["cover"]).replace("{slug}", c["slug"])
            await render(pg, doc, os.path.join(ROOT, "assets", "og", c["slug"] + ".jpg"))
        if not only: await render(pg, FAV, os.path.join(ROOT, "favicon.ico"), size=(256, 256))
        await b.close()
    srv.shutdown()

asyncio.run(main())
