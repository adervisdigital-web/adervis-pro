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
    """Первый экран со слоями, плитки, лента кейсов, схема системы, конфигуратор, кейсы, подвал — на главной, с включённым движением."""
    for w, h in [(1440, 900), (1280, 650), (390, 844), (360, 640)]:
        ctx = await b.new_context(viewport={"width": w, "height": h}); pg = await ctx.new_page(); pg.set_default_timeout(5000); tag = f"/ главная @{w}x{h}"
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "/", wait_until="load"); await pg.wait_for_timeout(500)
        def bad(msg): fails.append(f"{tag}: {msg}")
        price = lambda: pg.locator("#buildPrice").inner_text()
        try:
            hb = await pg.evaluate("() => { const h = document.querySelector('#heroTitle').getBoundingClientRect(); return h.height > 0 && h.bottom < innerHeight; }")
            if not hb: bad("заголовок первого экрана не виден")
            if await pg.locator("#stack .layer").count() != 3: bad("в первом экране не 3 слоя")
            if await pg.locator(".caps .cap").count() != 3: bad("не 3 подписи слоёв")
            # слои в разведённом состоянии не наезжают на подписи и не уходят под меню
            await pg.evaluate("() => { const ex = document.querySelector('.explode'); scrollTo(0, ex.offsetTop + (ex.offsetHeight - innerHeight) * 0.78); }"); await pg.wait_for_timeout(500)
            g = await pg.evaluate("""() => { const r = e => e.getBoundingClientRect(); const L = [...document.querySelectorAll('#stack .layer')].map(r); const c = r(document.querySelector('.caps'));
              const hdr = r(document.querySelector('.site-header')).bottom; return { top: Math.min(...L.map(b => b.top)), bot: Math.max(...L.map(b => b.bottom)), caps: c.top, hdr }; }""")
            if g["bot"] > g["caps"] + 4: bad(f"слои наезжают на подписи ({round(g['bot'])} > {round(g['caps'])})")
            if g["top"] < g["hdr"] - 2: bad("верхний слой уходит под меню")
            await pg.evaluate("scrollTo(0,0)")
            if await pg.locator(".vers li").count() != 4: bad("в плитке не 4 версии")
            mg = pg.locator(".mg"); await mg.scroll_into_view_if_needed(); await pg.evaluate("() => { const m = document.querySelector('.merge'); scrollTo(0, m.offsetTop + .68 * (m.offsetHeight + innerHeight) - innerHeight); }"); await pg.wait_for_timeout(500)
            mo = await pg.evaluate("""() => { const b = [...document.querySelectorAll('.mg__c, .mg__core')].map(e => e.getBoundingClientRect()); const W = document.documentElement.clientWidth;
              if (b.some(r => r.left < 0 || r.right > W)) return 'за краем экрана';
              for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const a = b[i], c = b[j]; if (a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2) return 'плашки наезжают друг на друга'; } return ''; }""")
            if await pg.locator(".mg__c").count() != 7: bad("в блоке «по отдельности» не 7 плашек")
            if mo: bad("блок «по отдельности»: " + mo)
            nx = pg.locator("#rNext"); await nx.scroll_into_view_if_needed(); x0 = await pg.evaluate("document.getElementById('rail').scrollLeft")
            await nx.click(); await pg.wait_for_timeout(700)
            if await pg.evaluate("document.getElementById('rail').scrollLeft") <= x0: bad("лента кейсов не листается кнопкой")
            if await pg.locator("#rPrev").get_attribute("aria-disabled") != "false": bad("кнопка «назад» не включилась")
            sysn = pg.locator("#sys button.node")
            if await sysn.count() != 6: bad("в схеме не 6 кнопок-модулей")
            await pg.locator("#sys").scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
            if w >= 1280 and await pg.locator("#sysLines path").count() != 6: bad("в схеме не 6 линий")
            ov = await pg.evaluate("() => { const n = [...document.querySelectorAll('#sys button.node, #sysCore')].map(e => e.getBoundingClientRect()); for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) { const a = n[i], c = n[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) return true; } return false; }")
            if ov: bad("карточки схемы наезжают друг на друга")
            await sysn.nth(3).click()
            if await sysn.nth(3).get_attribute("aria-pressed") != "true": bad("модуль схемы не выбирается")
            if "воронке" not in await pg.locator("#sysDetail").inner_text(): bad("в ядре не появилось описание модуля")
            if not await pg.locator("#sysPrinciples").is_hidden(): bad("принципы не скрываются при выборе модуля")
            await sysn.nth(3).click()
            if await pg.locator("#sysPrinciples").is_hidden(): bad("повторное нажатие не возвращает принципы")
            await pg.locator("button.sol__calc[data-base=platform]").click(); await pg.wait_for_timeout(300)
            if not await pg.locator("#baseOpts input[value=platform]").is_checked(): bad("«Рассчитать» не выставил основу")
            await pg.locator("#baseOpts label:has(input[value=site])").click()
            if await pg.locator("#baseOpts input[name=base]").count() != 5: bad("не 5 вариантов основы")
            if not ("270" in await price() and "650" in await price()): bad(f"стартовый расчёт = «{await price()}»")
            await pg.locator("#baseOpts label:has(input[value=landing])").click()
            if not ("180" in await price() and "450" in await price()): bad(f"лендинг + оплата + кабинет = «{await price()}»")
            await pg.locator("#modList label:has(input[value=pwa])").click()
            if not ("300" in await price() and "750" in await price()): bad(f"после приложения = «{await price()}»")
            sw = pg.locator("#modList input[value=pay]"); await sw.focus(); await pg.keyboard.press("Space")
            if await sw.is_checked(): bad("переключатель не выключается пробелом")
            if await pg.locator("#buildLines li").count() != 3: bad("состав расчёта не обновился")
            if await pg.locator("#modList input[value=ai]").get_attribute("role") != "switch": bad("у переключателя нет role=switch")
            if await pg.locator("#buildResult").get_attribute("aria-live") != "polite": bad("итог без aria-live")
            await pg.locator("#buildSend").click(); await pg.wait_for_timeout(200)
            if "Лендинг" not in await pg.locator("#fTask").input_value(): bad("расчёт не попал в заявку")
            if "добавлен" not in await pg.locator("#calcAdded").inner_text(): bad("нет сообщения о переносе расчёта")
            if await pg.evaluate("document.activeElement && document.activeElement.id") != "fName": bad("после переноса фокус не на имени")
            await pg.locator("#baseOpts label:has(input[value=system])").click(); await pg.locator("#buildSend").click(); await pg.wait_for_timeout(200)
            if not await pg.locator("#briefForm input[value='CRM и учёт']").is_checked(): bad("для CRM в заявке не выбран тип «CRM и учёт»")
            if await pg.locator(".rc .rc__ba dt").count() != 8: bad("в кейсах нет «Было/Стало» в каждой карточке")
            if await pg.locator(".rc h3 a[href^='/cases/']").count() != 4: bad("не у всех кейсов ссылка на страницу")
            order = await pg.evaluate("() => { const els = ['heroTitle', 'sys', 'baseOpts', 'modList', 'buildSend', 'briefForm'].map(i => document.getElementById(i)); return els.every((e, k) => !k || (els[k-1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); }")
            if not order: bad("порядок в коде не совпадает с экраном")
            if "Пермь" in await pg.locator(".site-footer").inner_text(): bad("в подвале осталась Пермь")
            skip = await pg.evaluate("() => { const l = [...document.querySelectorAll('main h1,main h2,main h3,main h4')].map(h => +h.tagName[1]); return l.some((v, i) => i && v - l[i-1] > 1); }")
            if skip: bad("заголовки перескакивают уровень")
            if w < 900:
                await pg.evaluate("scrollTo(0,0)"); mb = pg.locator(".menu-btn"); await mb.click()
                if not await pg.locator("#nav").is_visible(): bad("мобильное меню не открывается")
                await pg.keyboard.press("Escape")
                if await pg.locator("#nav").is_visible(): bad("меню не закрывается по Esc")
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
    print("ВСЁ ЗЕЛЁНОЕ:", len(PAGES), "страниц x", len(WIDTHS), "ширины")

asyncio.run(main())
