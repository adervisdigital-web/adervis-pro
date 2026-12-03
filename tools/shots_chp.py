# Снимки демо-версии «Чёрного пистолета» для кейса (только демо-база, не рабочий сайт).
# Запуск: python tools/shots_chp.py <папка платформы> <демо-база> <файл с паролем демо-админа> <куда сохранить>
import sys, os, subprocess, time, asyncio
from playwright.async_api import async_playwright
PLAT, DB, PWF, OUT = sys.argv[1:5]
PW = open(PWF, encoding="utf-8").read().strip()
srv = subprocess.Popen(["node", "server.mjs"], cwd=PLAT, env=dict(os.environ, DB_PATH=DB, PORT="8098"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(4)
U = "http://127.0.0.1:8098"
import json, urllib.request, sqlite3, datetime
def api(path, data=None):
    req = urllib.request.Request(U + path, data=json.dumps(data).encode() if data is not None else None, headers={"Content-Type": "application/json"}, method="POST" if data is not None else "GET")
    try: return json.loads(urllib.request.urlopen(req).read())
    except Exception as e: return {"err": str(e)}
cfg = api("/api/public/config"); today = datetime.date.fromisoformat(cfg["today"]); day = (today + datetime.timedelta(days=1)).isoformat()
halls = [h["slug"] for h in cfg["halls"]]
demo = [("Алексей", 0, 12, 3, 6), ("Марина", 1, 14, 2, 4), ("Игорь", 2, 16, 3, 10), ("Ольга", 3, 18, 2, 5), ("Дмитрий", 4, 20, 4, 8), ("Светлана", 5, 12, 2, 3), ("Никита", 6, 22, 3, 12), ("Анна", 7, 16, 2, 6)]
made = []
for i, (nm, hi, st, n, g) in enumerate(demo):
    r = api("/api/public/requests", {"hall": halls[hi % len(halls)], "date": day, "start": st, "hours": n, "name": nm, "phone": f"+7 900 000-00-{10 + i}", "guests": g, "comment": "", "consent": True, "website": ""})
    made.append(r.get("token") or r.get("err"))
con = sqlite3.connect(DB); con.execute("UPDATE bookings SET status='confirmed' WHERE phone IN ('79000000010','79000000012','79000000013','79000000014','79000000016')"); con.commit(); con.close()
print("демо-брони на", day, ":", sum(1 for m in made if m and len(str(m)) > 20), "из", len(made), made[:2])

async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5); pg = await ctx.new_page()
        await pg.goto(U + "/", wait_until="load"); await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f"{OUT}/home-1440.png")
        # окно зала
        h = pg.locator("button.hlimg[data-more]").first
        try:
            await h.scroll_into_view_if_needed(); await pg.wait_for_timeout(600); await pg.screenshot(path=f"{OUT}/halls-1440.png")
            await h.click(); await pg.wait_for_timeout(1800); await pg.screenshot(path=f"{OUT}/hall-1440.png")
            nxt = pg.get_by_text("Выбрать время", exact=False).first
            if await nxt.count(): await nxt.click(); await pg.wait_for_timeout(1800); await pg.screenshot(path=f"{OUT}/book-1440.png")
        except Exception as e: print("зал:", e)
        await ctx.close()
        ph = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True); pg = await ph.new_page()
        await pg.goto(U + "/", wait_until="load"); await pg.wait_for_timeout(3500); await pg.screenshot(path=f"{OUT}/home-390.png")
        h = pg.locator("button.hlimg[data-more]").first
        try:
            await h.scroll_into_view_if_needed(); await pg.wait_for_timeout(500); await h.click(); await pg.wait_for_timeout(1800); await pg.screenshot(path=f"{OUT}/hall-390.png")
        except Exception as e: print("зал телефон:", e)
        await ph.close()
        for w, hgt, scale, name in ((1440, 900, 1.5, "admin-1440"), (390, 844, 2, "admin-390")):
            c = await b.new_context(viewport={"width": w, "height": hgt}, device_scale_factor=scale, is_mobile=w < 500); pg = await c.new_page()
            await pg.goto(U + "/admin/", wait_until="load"); await pg.wait_for_timeout(1200)
            await pg.fill("#lLogin", "shots@example.com"); await pg.fill("#lPass", PW); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(3500)
            for sel in ('[data-tour="skip"]', '#pNagX'):
                b2 = pg.locator(sel).first
                if await b2.count() and await b2.is_visible(): await b2.click(); await pg.wait_for_timeout(500)
            tm = pg.get_by_text("завтра", exact=True).first
            if await tm.count(): await tm.click(); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f"{OUT}/{name}.png"); await c.close()
        await b.close()
try: asyncio.run(run())
finally: srv.terminate()
print(sorted(os.listdir(OUT)))
