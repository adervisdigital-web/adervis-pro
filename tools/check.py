# Проверка страниц adervis.pro: загрузка, ошибки, прокрутка вбок, заголовки, alt, подписи полей, внутренние ссылки.
# Запуск из корня проекта: python tools/check.py [--shots папка]
import sys, os, asyncio, threading, functools, http.server, socketserver, urllib.request
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["/", "/cases/chp-booking/", "/cases/adervis-crm/", "/cases/adervis-stock/", "/cases/adervis-ru/", "/privacy/", "/consent/", "/404.html"]
WIDTHS = [(320, 700), (390, 844), (1440, 900)]
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else None

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}"

def status(path):
    try: return urllib.request.urlopen(BASE + path.split("#")[0]).status
    except Exception as e: return getattr(e, "code", 0)

async def home_checks(b, fails):
    """Конструктор блоков, рентген, подвал — на главной, с включённым движением."""
    for w, h in [(1440, 900), (390, 844)]:
        ctx = await b.new_context(viewport={"width": w, "height": h}); pg = await ctx.new_page(); pg.set_default_timeout(5000); tag = f"/ главная @{w}"
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "/", wait_until="load"); await pg.wait_for_timeout(300)
        def bad(msg): fails.append(f"{tag}: {msg}")
        price = lambda: pg.locator("#buildPrice").inner_text()
        try:
            if await pg.locator("#baseOpts input[name=base]").count() != 5: bad("не 5 вариантов основы")
            if not ("270" in await price() and "650" in await price()): bad(f"стартовая сборка = «{await price()}»")
            await pg.locator("#baseOpts label:has(input[value=landing])").click()
            if not ("180" in await price() and "450" in await price()): bad(f"лендинг + оплата + кабинет = «{await price()}»")
            chip = pg.locator("#tray .chip[data-id=pwa]")
            await chip.click()
            if await chip.get_attribute("aria-pressed") != "true": bad("блок не отмечается нажатием")
            if await pg.locator("#boardList > li").count() != 4: bad("блок не попал на доску")
            if not ("300" in await price() and "750" in await price()): bad(f"после приложения = «{await price()}»")
            await pg.locator("#boardList .blk__x[data-id=pay]").click()
            if await pg.locator("#boardList > li").count() != 3: bad("кнопка «Убрать» не убирает блок")
            if await pg.evaluate("document.activeElement === document.body"): bad("после «Убрать» фокус потерян")
            ai = pg.locator("#tray .chip[data-id=ai]"); await ai.focus(); await pg.keyboard.press("Enter")
            if await ai.get_attribute("aria-pressed") != "true": bad("блок не добавляется с клавиатуры")
            if w == 1440:
                lang = pg.locator("#tray .chip[data-id=lang]"); await lang.scroll_into_view_if_needed()
                bx = await lang.bounding_box(); bd = await pg.locator("#board").bounding_box()
                await pg.mouse.move(bx["x"] + 20, bx["y"] + 15); await pg.mouse.down()
                await pg.mouse.move(bd["x"] + bd["width"] / 2, bd["y"] + bd["height"] / 2, steps=12); await pg.mouse.up()
                if await lang.get_attribute("aria-pressed") != "true": bad("перетаскивание на доску не добавляет блок")
            if await pg.locator("#buildResult").get_attribute("aria-live") != "polite": bad("итог без aria-live")
            await pg.locator("#buildSend").click(); await pg.wait_for_timeout(200)
            if "Лендинг" not in await pg.locator("#fTask").input_value(): bad("сборка не попала в заявку")
            if "добавлена" not in await pg.locator("#calcAdded").inner_text(): bad("нет сообщения о переносе сборки")
            if await pg.evaluate("document.activeElement && document.activeElement.id") != "fName": bad("после переноса фокус не на имени")
            xb = pg.locator(".xray__btn").first; await xb.scroll_into_view_if_needed(); await xb.click()
            if await xb.get_attribute("aria-pressed") != "true": bad("кнопка «Рентген» не включается")
            if await pg.locator(".xray__code").first.get_attribute("aria-hidden") is not None: bad("включённый рентген скрыт от чтеца")
            order = await pg.evaluate("() => { const ids = ['baseOpts', 'tray', 'boardList', 'buildSend']; const els = ids.map(i => document.getElementById(i)); return els.every((e, k) => !k || (els[k-1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); }")
            if not order: bad("порядок в коде не совпадает с экраном: основа → блоки → доска → итог")
            if "✓" in (await pg.locator("#tray .chip[data-id=ai]").get_attribute("aria-label") or ""): bad("галочка в имени кнопки")
            if "Пермь" in await pg.locator(".site-footer").inner_text(): bad("в подвале осталась Пермь")
            skip = await pg.evaluate("() => { const l = [...document.querySelectorAll('main h1,main h2,main h3,main h4')].map(h => +h.tagName[1]); return l.some((v, i) => i && v - l[i-1] > 1); }")
            if skip: bad("заголовки перескакивают уровень")
        except Exception as e: bad("ошибка проверки: " + str(e)[:160])
        if errs: bad(f"ошибки JS {errs[:2]}")
        await ctx.close()

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        for path in PAGES:
            if status(path) != 200: fails.append(f"{path}: страница не отвечает ({status(path)})"); continue
            for w, h in WIDTHS:
                ctx = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce"); pg = await ctx.new_page(); errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "127.0.0.1" in (m.location or {}).get("url", "127.0.0.1") else None)
                await pg.goto(BASE + path, wait_until="load")
                await pg.evaluate("async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * .8) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); }"); await pg.wait_for_timeout(700)
                r = await pg.evaluate("""() => ({
                  over: document.documentElement.scrollWidth > innerWidth + 1,
                  h1: document.querySelectorAll('h1').length,
                  title: document.title.trim(),
                  desc: (document.querySelector('meta[name=description]') || {}).content || '',
                  noalt: [...document.images].filter(i => !i.hasAttribute('alt')).map(i => i.getAttribute('src')),
                  nolabel: [...document.querySelectorAll('input,textarea,select')].filter(f => f.type !== 'hidden' && !f.closest('[aria-hidden=true]') && !(f.labels && f.labels.length) && !f.getAttribute('aria-label') && !f.getAttribute('aria-labelledby')).map(f => f.name || f.id),
                  links: [...new Set([...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')))]
                })""")
                tag = f"{path} @{w}"
                if errs: fails.append(f"{tag}: ошибки {errs[:2]}")
                if r["over"]: fails.append(f"{tag}: прокрутка вбок")
                if r["h1"] != 1: fails.append(f"{tag}: h1 = {r['h1']}")
                if not r["title"]: fails.append(f"{tag}: нет title")
                if path != "/404.html" and len(r["desc"]) < 50: fails.append(f"{tag}: короткий description")
                if r["noalt"]: fails.append(f"{tag}: img без alt {r['noalt'][:3]}")
                if r["nolabel"]: fails.append(f"{tag}: поле без подписи {r['nolabel']}")
                if w == 1440:
                    for l in r["links"]:
                        if status(l) != 200: fails.append(f"{tag}: битая ссылка {l}")
                if SHOTS:
                    os.makedirs(SHOTS, exist_ok=True)
                    await pg.screenshot(path=os.path.join(SHOTS, (path.strip("/").replace("/", "_") or "home") + f"_{w}.png"), full_page=True)
                await ctx.close()
        await home_checks(b, fails)
        await b.close()
    srv.shutdown()
    if fails:
        print("ПРОВАЛ:"); [print(" -", f) for f in fails]; sys.exit(1)
    print("ВСЁ ЗЕЛЁНОЕ:", len(PAGES), "страниц ×", len(WIDTHS), "ширины")

asyncio.run(main())
