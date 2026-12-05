# Сборка страниц adervis.pro: src/<путь>.html (только содержимое <main>) + общая шапка и подвал → готовые HTML в корне.
# В начале исходника — служебные строки:  <!-- title: … -->  <!-- description: … -->  <!-- out: cases/x/index.html -->  <!-- og: /assets/og.jpg -->
# Запуск из корня проекта: python tools/build.py
import os, re, glob, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://adervis.pro"

HEAD = """<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="ADERVIS · веб-разработка">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{og}">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/golostext-600-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v={ver}">
{styles}{robots}</head>
<body>
<a class="skip" href="#main">Перейти к содержимому</a>
<nav class="gbar" aria-label="Направления ADERVIS">
  <div class="container">
    <a class="gbar__logo" href="https://adervis.ru/" aria-label="ADERVIS — сайт студии"><img src="/assets/brand/logo.svg" alt="" width="92" height="22"></a>
    <div class="gbar__nav">
      <a href="https://adervis.ru/video/">Видео</a><a href="https://adervis.ru/design/">Дизайн</a><a href="https://adervis.ru/photo/">Фото</a><a href="https://adervis.ru/ai/">ИИ-контент</a><a href="/" aria-current="true">Веб</a>
    </div>
  </div>
</nav>
<header class="site-header">
  <div class="container">
    <a class="brandname" href="/" aria-label="ADERVIS Web — веб-разработка, на главную">ADERVIS <span>Web</span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Открыть меню"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg></button>
    <nav class="nav" id="nav" aria-label="Основное меню">
      <a href="/#solutions">Решения</a>
      <a href="/#price">Цены</a>
      <a href="/#cases"{cur_cases}>Кейсы</a>
      <a href="/#process">Как работаем</a>
      <a href="/#faq">Вопросы</a>
      <span class="nav__dirs" role="group" aria-labelledby="dirsT"><span class="nav__dirs-t" id="dirsT">Другие направления ADERVIS</span><a href="https://adervis.ru/video/">Видео</a><a href="https://adervis.ru/design/">Дизайн</a><a href="https://adervis.ru/photo/">Фото</a><a href="https://adervis.ru/ai/">ИИ-контент</a></span>
    </nav>
    <a class="btn btn--gold btn--sm" href="/#brief">Обсудить</a>
  </div>
</header>
<main id="main">
"""

FOOT = """</main>
<footer class="site-footer">
  <div class="container">
    <div>
      <a class="brandname" href="/" aria-label="ADERVIS Web — веб-разработка, на главную">ADERVIS <span>Web</span></a>
      <p style="margin-top:16px;max-width:42ch">Веб-направление ADERVIS: сайты, веб-платформы и приложения. Видео, дизайн, фото и ИИ-контент — на <a href="https://adervis.ru/">adervis.ru</a>.</p>
    </div>
    <nav aria-label="Разделы">
      <ul>
        <li><a href="/#solutions">Решения</a></li>
        <li><a href="/#price">Цены и расчёт</a></li>
        <li><a href="/#cases">Кейсы</a></li>
        <li><a href="/#process">Как работаем</a></li>
        <li><a href="/#brief">Обсудить проект</a></li>
      </ul>
    </nav>
    <div>
      <ul>
        <li><a href="https://t.me/adervis_manager">Telegram: @adervis_manager</a></li>
        <li><a href="tel:+79223018880">+7 922 301-88-80</a></li>
        <li><a href="mailto:adervis.digital@gmail.com">adervis.digital@gmail.com</a></li>
        <li><a href="/privacy/">Политика обработки данных</a></li>
        <li><a href="/consent/">Согласие на обработку данных</a></li>
      </ul>
    </div>
    <p class="footer__copy">© {year} ADERVIS. Работаем удалённо с клиентами из любого города и страны.</p>
  </div>
</footer>
{scripts}<script src="/js/site.js?v={ver}" defer></script>
</body>
</html>
"""

def meta(src, key, default=""):
    m = re.search(r"<!--\s*" + key + r":\s*(.*?)\s*-->", src)
    return m.group(1) if m else default

ICONS = os.path.join(ROOT, "assets", "icons")
def icons(html):
    """<!--i:code--> → встроенная SVG-иконка Phosphor (MIT), скрытая от экранного чтеца."""
    def rep(m):
        f = os.path.join(ICONS, m.group(1) + ".svg")
        svg = open(f, encoding="utf-8").read().strip()
        return svg.replace("<svg ", '<svg class="ic" aria-hidden="true" focusable="false" ', 1)
    return re.sub(r"<!--i:([a-z0-9-]+)-->", rep, html)

def build():
    ver = datetime.datetime.now().strftime("%Y%m%d%H%M")
    pages = []
    for f in sorted(glob.glob(os.path.join(ROOT, "src", "**", "*.html"), recursive=True)):
        src = open(f, encoding="utf-8").read()
        out = meta(src, "out"); title = meta(src, "title"); desc = meta(src, "description")
        assert out and title and desc, "нет out/title/description в " + f
        path = "/" + out.replace("index.html", "").replace("\\", "/")
        body = re.sub(r"<!--\s*(title|description|out|og|nav|robots|scripts|styles):.*?-->\n?", "", src)
        styles = "".join(f'<link rel="stylesheet" href="{s}?v={ver}">\n' for s in meta(src, "styles").split())
        scripts = "".join(f'<script src="{s}?v={ver}" defer></script>\n' for s in meta(src, "scripts").split())
        html = HEAD.format(title=title, description=desc, url=SITE + (path if path != "/404.html" else "/"), og=meta(src, "og", "/assets/og.jpg"), SITE=SITE, ver=ver, styles=styles,
                           robots='<meta name="robots" content="noindex">\n' if meta(src, "robots") == "noindex" else "",
                           cur_cases=' aria-current="true"' if meta(src, "nav") == "cases" else "") + body + FOOT.format(year=datetime.date.today().year, ver=ver, scripts=scripts)
        html = icons(html)
        dst = os.path.join(ROOT, out); os.makedirs(os.path.dirname(dst) or ROOT, exist_ok=True)
        open(dst, "w", encoding="utf-8", newline="\n").write(html)
        if meta(src, "robots") != "noindex": pages.append(path)
    today = datetime.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{SITE}{p}</loc><lastmod>{today}</lastmod></url>" for p in pages]
    sm.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n").write("\n".join(sm) + "\n")
    print("собрано страниц:", len(pages) + (1 if os.path.exists(os.path.join(ROOT, "404.html")) else 0), "| в карте сайта:", len(pages))

if __name__ == "__main__":
    build()
