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
    """Живое окно, калькулятор, знак, подвал — на главной, с включённым движением."""
    for w, h in [(1440, 900), (390, 844)]:
        ctx = await b.new_context(viewport={"width": w, "height": h}); pg = await ctx.new_page(); pg.set_default_timeout(5000); tag = f"/ главная @{w}"
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "/", wait_until="load"); await pg.wait_for_timeout(300)
        def bad(msg): fails.append(f"{tag}: {msg}")
        try:
            tabs = pg.locator("#demo [role=tablist] [role=tab]")
            if await tabs.count() != 3: bad(f"во окне продуктов {await tabs.count()} вкладок вместо 3")
            else:
                await tabs.nth(0).focus(); await pg.keyboard.press("ArrowRight")
                if await tabs.nth(1).get_attribute("aria-selected") != "true": bad("стрелка вправо не переключает вкладку")
                await tabs.nth(0).click()
                await pg.locator("#demoBook [data-slot]").first.click(); await pg.locator("#demoBookGo").click()
                if "подтверждена" not in (await pg.locator("#demoBookStatus").inner_text()).lower(): bad("демо брони не подтверждает бронь")
            pause = pg.locator("#demoPause")
            if not await pause.count(): bad("нет кнопки паузы окна")
            else:
                before = await pause.get_attribute("aria-pressed"); await pause.click()
                if await pause.get_attribute("aria-pressed") == before: bad("пауза не меняет aria-pressed")
            await pg.locator("#calc label:has(input[value=landing])").click()
            price = await pg.locator("#calcPrice").inner_text()
            if not ("60" in price and "150" in price): bad(f"калькулятор: лендинг = «{price}»")
            await pg.locator("#calc label:has(input[value=pwa])").click()
            price = await pg.locator("#calcPrice").inner_text()
            if not ("180" in price and "450" in price): bad(f"калькулятор: лендинг + приложение = «{price}»")
            if not (await pg.locator("#calcTerm").inner_text()).strip(): bad("калькулятор: нет срока")
            if await pg.locator("#calcResult").get_attribute("aria-live") != "polite": bad("результат калькулятора без aria-live")
            await pg.locator("#calcSend").click(); await pg.wait_for_timeout(200)
            if "Лендинг" not in await pg.locator("#fTask").input_value(): bad("расчёт не попал в заявку")
            if "добавлен" not in await pg.locator("#calcAdded").inner_text(): bad("нет сообщения о переносе расчёта")
            if await pg.locator("#demoStatus").get_attribute("role") != "status": bad("нет общей области статуса окна")
            if await pg.evaluate("document.activeElement && document.activeElement.id") != "fName": bad("после «Отправить расчёт» фокус не на имени")
            if await pg.locator(".sign3d").get_attribute("aria-hidden") != "true": bad("знак не скрыт от экранных чтецов")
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
