# Снимки adervis.ru (локальная копия репозитория) и stock.adervis.ru (живой сайт) для кейсов.
import sys, os, asyncio, threading, functools, http.server, socketserver
from playwright.async_api import async_playwright
SITE, OUT = sys.argv[1], sys.argv[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=SITE)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        for url, name, w, h, sc in ((f"http://127.0.0.1:{port}/", "ru-home-1440", 1440, 900, 1.5), (f"http://127.0.0.1:{port}/design/", "ru-design-1440", 1440, 900, 1.5),
                                   (f"http://127.0.0.1:{port}/crm/", "ru-crm-1440", 1440, 900, 1.5), (f"http://127.0.0.1:{port}/", "ru-home-390", 390, 844, 2),
                                   ("https://stock.adervis.ru/", "stock-1440", 1440, 900, 1.5), ("https://stock.adervis.ru/", "stock-390", 390, 844, 2)):
            c = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=sc, is_mobile=w < 500, reduced_motion="reduce", color_scheme="dark"); pg = await c.new_page()
            try:
                await pg.goto(url, wait_until="load", timeout=40000); await pg.wait_for_timeout(2000)
                for t in ('Принимаю', 'Принять'):
                    bt = pg.get_by_role('button', name=t).first
                    if await bt.count() and await bt.is_visible(): await bt.click(); await pg.wait_for_timeout(700)
                await pg.screenshot(path=f"{OUT}/{name}.png"); print("ok", name)
            except Exception as e: print("не снялось", name, str(e)[:120])
            await c.close()
        await b.close()
asyncio.run(run()); srv.shutdown()
