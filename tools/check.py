# Проверка страниц adervis.pro: загрузка, ошибки, прокрутка вбок, заголовки, alt, подписи полей, внутренние ссылки.
# Запуск из корня проекта: python tools/check.py [--shots папка]
import sys, os, asyncio, threading, functools, http.server, socketserver, urllib.request
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["/", "/cases/", "/cases/chp-booking/", "/cases/zagadkino/", "/cases/ferma/", "/cases/platforma/", "/cases/adervis-crm/", "/cases/adervis-stock/", "/cases/adervis-ru/", "/privacy/", "/consent/", "/404.html"]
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
    for w, h in [(1440, 900), (1366, 768), (1280, 650), (390, 844), (360, 640)]:
        ctx = await b.new_context(viewport={"width": w, "height": h}); pg = await ctx.new_page(); pg.set_default_timeout(5000); tag = f"/ главная @{w}x{h}"
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "/", wait_until="load"); await pg.wait_for_timeout(500)
        def bad(msg): fails.append(f"{tag}: {msg}")
        price = lambda: pg.locator("#buildPrice").inner_text()
        try:
            hb = await pg.evaluate("() => { const h = document.querySelector('#heroTitle').getBoundingClientRect(); return h.height > 0 && h.bottom < innerHeight; }")
            if not hb: bad("заголовок первого экрана не виден")
            if (w, h) in [(1440, 900), (1366, 768), (390, 844)]:
                lo = await pg.evaluate("() => Math.max(...['.htxt .sub', '.acts .btn', '.acts .link'].map(q => document.querySelector(q).getBoundingClientRect().bottom))")
                if lo > h: bad(f"подзаголовок или кнопки первого экрана не помещаются в окно ({round(lo)} > {h})")
            exh = await pg.evaluate("() => document.querySelector('.explode').offsetHeight / innerHeight")
            if exh > 1.55: bad(f"первый экран со слоями длиннее 150 % окна ({exh:.2f})")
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
            if await pg.locator(".ba__c").count() != 2 or await pg.locator(".ba__c li").count() != 8: bad("в «До и после» не 2 карточки по 4 строки")
            # витрина кейсов: вкладки WAI-ARIA, стрелки, Home/End, высота не прыгает
            tabs = pg.locator("#cv [role=tab]")
            if await tabs.count() != 7: bad("в витрине кейсов не 7 вкладок")
            if await pg.locator("#cv [role=tablist]").count() != 1: bad("нет tablist у витрины")
            if await pg.locator("#cv [role=tabpanel]").count() != 7: bad("не 7 панелей кейсов")
            await pg.locator("#cases").scroll_into_view_if_needed(); await tabs.nth(0).click(); await pg.wait_for_timeout(450)
            hh = lambda: pg.evaluate("document.querySelector('#cv .cv__panels').offsetHeight")
            h0 = await hh()
            await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(450)
            if await tabs.nth(1).get_attribute("aria-selected") != "true": bad("стрелка вправо не переключает кейс")
            if await pg.evaluate("document.activeElement && document.activeElement.id") != "cv-stock-tab": bad("фокус не перешёл на новую вкладку")
            if await pg.locator("#cv-stock .cv__bd h3").is_hidden(): bad("панель выбранного кейса не видна")
            if not await pg.locator("#cv-crm .cv__bd h3").is_hidden(): bad("панель прошлого кейса не скрылась")
            if await tabs.nth(0).get_attribute("tabindex") != "-1": bad("у невыбранной вкладки tabindex не -1")
            await pg.keyboard.press("End"); await pg.wait_for_timeout(450)
            if await tabs.nth(6).get_attribute("aria-selected") != "true": bad("End не выбирает последний кейс")
            await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(100)
            if await tabs.nth(0).get_attribute("aria-selected") != "true": bad("стрелка с последней вкладки не идёт на первую")
            await pg.keyboard.press("ArrowLeft"); await pg.keyboard.press("Home"); await pg.wait_for_timeout(450)
            if await tabs.nth(0).get_attribute("aria-selected") != "true": bad("Home не выбирает первый кейс")
            if abs(await hh() - h0) > 1: bad("высота витрины меняется при переключении")
            if w >= 1000 and h >= 768:
                ch = await pg.evaluate("() => { const s = document.getElementById('cases'), a = s.querySelector('h2').getBoundingClientRect().top, b = s.querySelector('.cv__panels').getBoundingClientRect().bottom; return b - a; }")
                if ch > h - 54: bad(f"витрина кейсов не помещается в экран ({round(ch)} > {h - 54})")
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
            if await pg.locator("#cv .cv__acts a.btn[href^='/cases/']").count() != 7: bad("не у всех кейсов ссылка «Подробнее»")
            if await pg.locator("#cv .cv__acts a[href='/cases/']").count() != 7: bad("не у всех кейсов ссылка «Все кейсы»")
            if w >= 1000:
                await pg.evaluate("document.getElementById('price').scrollIntoView()"); await pg.wait_for_timeout(400)
                if await pg.locator("#nav a[href='/#price']").get_attribute("aria-current") != "location": bad("пункт «Цены» не подсвечен при прокрутке к ценам")
                if await pg.locator("#nav a[aria-current]").count() != 1: bad("подсвечено больше одного пункта меню")
            await pg.evaluate("scrollTo(0, document.body.scrollHeight)"); await pg.wait_for_timeout(300)
            if not await pg.locator("#toTop").is_visible(): bad("кнопка «Наверх» не появилась внизу страницы")
            await pg.locator("#toTop").focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(1500)
            if await pg.evaluate("scrollY") > 5: bad("«Наверх» не вернул к началу")
            if await pg.evaluate("document.activeElement && document.activeElement.classList.contains('brandname')") is not True: bad("после «Наверх» с клавиатуры фокус не на логотипе")
            await pg.wait_for_timeout(300)
            if await pg.locator("#toTop").is_visible(): bad("«Наверх» видна в начале страницы")
            order = await pg.evaluate("() => { const els = ['heroTitle', 'sys', 'baseOpts', 'modList', 'buildSend', 'briefForm'].map(i => document.getElementById(i)); return els.every((e, k) => !k || (els[k-1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); }")
            if not order: bad("порядок в коде не совпадает с экраном")
            if "Пермь" in await pg.locator(".site-footer").inner_text(): bad("в подвале осталась Пермь")
            skip = await pg.evaluate("() => { const l = [...document.querySelectorAll('main h1,main h2,main h3,main h4')].map(h => +h.tagName[1]); return l.some((v, i) => i && v - l[i-1] > 1); }")
            if skip: bad("заголовки перескакивают уровень")
            if w < 900:
                await pg.evaluate("scrollTo(0,0)"); mb = pg.locator(".menu-btn"); await mb.click()
                if not await pg.locator("#nav").is_visible(): bad("мобильное меню не открывается")
                for q, what in [("#nav .nav__cta a.btn[href='/#brief']", "кнопки «Обсудить проект»"), ("#nav a[href^='https://t.me/']", "Telegram"), ("#nav a[href^='tel:']", "телефона")]:
                    el = pg.locator(q)
                    if not await el.is_visible() or (await el.bounding_box())["y"] + 20 > h: bad(f"в меню телефона не видно {what} без прокрутки")
                await pg.keyboard.press("Escape")
                if await pg.locator("#nav").is_visible(): bad("меню не закрывается по Esc")
        except Exception as e: bad("ошибка проверки: " + str(e)[:160])
        if errs: bad(f"ошибки JS {errs[:2]}")
        await ctx.close()

async def calc_and_nojs(b, fails):
    """Ссылка на расчёт восстанавливает конструктор; без JS кейсы видны списком."""
    ctx = await b.new_context(viewport={"width": 1440, "height": 900}); pg = await ctx.new_page(); pg.set_default_timeout(5000)
    try:
        await pg.goto(BASE + "/?calc=landing,pwa#price", wait_until="load"); await pg.wait_for_timeout(300)
        if not await pg.locator("#baseOpts input[value=landing]").is_checked(): fails.append("ссылка на расчёт: основа не восстановилась")
        if not await pg.locator("#modList input[value=pwa]").is_checked() or await pg.locator("#modList input[value=pay]").is_checked(): fails.append("ссылка на расчёт: модули не восстановились")
        pr = await pg.locator("#buildPrice").inner_text()
        if not ("180" in pr and "450" in pr): fails.append(f"ссылка на расчёт: итог «{pr}»")
        await pg.locator("#modList label:has(input[value=ai])").click(); await pg.wait_for_timeout(100)
        if "calc=landing,pwa,ai" not in pg.url: fails.append(f"расчёт не записался в адрес: {pg.url}")
        await pg.locator("#buildShare").click(); await pg.wait_for_timeout(300)
        if "calc=landing,pwa,ai" not in await pg.locator("#shareStatus").inner_text() and "скопирована" not in await pg.locator("#shareStatus").inner_text(): fails.append("кнопка «Скопировать ссылку на расчёт» молчит")
        await pg.goto(BASE + "/?calc=bad,<x>", wait_until="load")
        if not await pg.locator("#baseOpts input[value=site]").is_checked(): fails.append("неверная ссылка на расчёт ломает конструктор")
    except Exception as e: fails.append("ошибка проверки расчёта: " + str(e)[:160])
    await ctx.close()
    ctx = await b.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False); pg = await ctx.new_page()
    await pg.goto(BASE + "/", wait_until="load")
    vis = await pg.locator("#cv .cv__p h3").evaluate_all("els => els.filter(e => e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== 'hidden').length")
    if vis != 7: fails.append(f"без JS видно кейсов: {vis} из 7")
    await pg.goto(BASE + "/cases/", wait_until="load")
    if await pg.locator(".cases-grid .cc h2 a").count() != 7: fails.append("на странице «Кейсы» не 7 карточек")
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
        await calc_and_nojs(b, fails)
        await b.close()
    srv.shutdown()
    if fails:
        print("ПРОВАЛ:"); [print(" -", f) for f in fails]; sys.exit(1)
    print("ВСЁ ЗЕЛЁНОЕ:", len(PAGES), "страниц x", len(WIDTHS), "ширины")

asyncio.run(main())
