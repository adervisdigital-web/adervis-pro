# Сборка страниц adervis.pro: src/<путь>.html (только содержимое <main>) + общая шапка и подвал → готовые HTML в корне.
# В начале исходника — служебные строки:  <!-- title: … -->  <!-- description: … -->  <!-- out: cases/x/index.html -->  <!-- og: /assets/og.jpg -->
# Картинки превью (og) и favicon.ico рисует tools/images.py. Разметка schema.org: на главной Organization + WebSite, на остальных — BreadcrumbList из <nav class="crumbs">.
# Запуск из корня проекта: python tools/build.py
import os, re, glob, datetime, json, subprocess, html as htmllib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://adervis.pro"

HEAD = """<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
{canonical}<meta property="og:type" content="website">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="ADERVIS · веб-разработка">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{og_alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/golostext-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v={ver}">
{styles}{robots}{ld}</head>
<body>
<a class="skip" href="#main">Перейти к содержимому</a>
<header class="site-header">
  <div class="container">
    <a class="brandname" href="/" aria-label="ADERVIS Web — веб-разработка, на главную"><picture><source media="(max-width: 420px)" srcset="/assets/brand/web-logo-stacked.svg?v={ver}" width="137" height="28"><img src="/assets/brand/web-logo.svg?v={ver}" alt="" width="254" height="20"></picture></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Меню"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg></button>
    <nav class="nav" id="nav" aria-label="Основное меню">
      <a href="/#solutions">Решения</a>
      <a href="/#price">Цены</a>
      <a href="{cases_href}"{cur_cases}>Кейсы</a>
      <a href="/#process">Как работаем</a>
      <a href="/#faq">Вопросы</a>
      <div class="nav__cta"><a class="btn btn--gold" href="/#brief">Обсудить проект</a><ul class="nav__contacts" aria-label="Быстрые контакты"><li><a href="https://t.me/adervis_manager"><!--i:telegram-logo-->Telegram: @adervis_manager</a></li><li><a href="tel:+79223018880"><!--i:phone-->+7 922 301-88-80</a></li></ul></div>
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
      <a class="brandname" href="/" aria-label="ADERVIS Web — веб-разработка, на главную"><img src="/assets/brand/web-logo.svg?v={ver}" alt="" width="254" height="20"></a>
      <p style="margin-top:16px;max-width:42ch">Веб-направление ADERVIS: сайты, веб-платформы и приложения. Видео, дизайн, фото и ИИ-контент — на <a href="https://adervis.ru/">adervis.ru</a>.</p>
      <p class="footer__dirs">Другие направления ADERVIS: <a href="https://adervis.ru/video/">Видео</a>, <a href="https://adervis.ru/design/">Дизайн</a>, <a href="https://adervis.ru/photo/">Фото</a>, <a href="https://adervis.ru/ai/">ИИ-контент</a></p>
    </div>
    <nav aria-label="Разделы">
      <ul>
        <li><a href="/#solutions">Решения</a></li>
        <li><a href="/#price">Цены и расчёт</a></li>
        <li><a href="/cases/">Кейсы</a></li>
        <li><a href="/#process">Как работаем</a></li>
        <li><a href="/#brief">Обсудить проект</a></li>
      </ul>
    </nav>
    <div>
      <ul>
        <li><a href="https://t.me/adervis_manager">Telegram: @adervis_manager</a></li>
        <li><a href="tel:+79223018880">Телефон: +7 922 301-88-80</a></li>
        <li><a href="mailto:adervis.digital@gmail.com">adervis.digital@gmail.com</a></li>
        <li><a href="/privacy/">Политика обработки данных</a></li>
        <li><a href="/consent/">Согласие на обработку данных</a></li>
      </ul>
    </div>
    <p class="footer__copy">© {year} ADERVIS. Работаем удалённо с клиентами из любого города и страны.</p>
  </div>
  <button class="totop" type="button" id="toTop" aria-label="Наверх" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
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

ORG = {"@context": "https://schema.org", "@graph": [
    {"@type": "Organization", "@id": SITE + "/#org", "name": "ADERVIS", "alternateName": "ADERVIS Web", "url": SITE + "/",
     "logo": SITE + "/apple-touch-icon.png", "email": "adervis.digital@gmail.com", "telephone": "+7 922 301-88-80",
     "description": "Веб-направление ADERVIS: сайты, веб-платформы, CRM и приложения для бизнеса. Работаем удалённо с клиентами из любого города и страны.",
     "contactPoint": {"@type": "ContactPoint", "contactType": "sales", "telephone": "+7 922 301-88-80", "email": "adervis.digital@gmail.com", "url": "https://t.me/adervis_manager", "availableLanguage": ["ru"]},
     "sameAs": ["https://adervis.ru/", "https://t.me/adervis_manager"]},
    {"@type": "WebSite", "@id": SITE + "/#site", "name": "ADERVIS Web", "url": SITE + "/", "inLanguage": "ru", "publisher": {"@id": SITE + "/#org"}}]}

def text(s):
    return " ".join(htmllib.unescape(re.sub(r"<[^>]+>", "", s)).split())

def jsonld(path, body):
    """Главная — Organization и WebSite; страницы с хлебными крошками — BreadcrumbList по ссылкам из <nav class="crumbs">."""
    if path == "/":
        data = json.loads(json.dumps(ORG)); f = faq(body)
        if f: data["@graph"].append(f)
    else:
        m = re.search(r'<nav class="crumbs"[^>]*>(.*?)</nav>', body, re.S)
        if not m: return ""
        items = [(SITE + h, text(t)) for h, t in re.findall(r'<a href="([^"]+)">(.*?)</a>', m.group(1))]
        cur = re.search(r'<span aria-current="page">(.*?)</span>', m.group(1))
        if cur: items.append((SITE + path, text(cur.group(1))))
        data = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (u, n) in enumerate(items)]}
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False).replace("</", "<\\/") + "</script>\n"

def lastmod(f):
    """Дата для карты сайта: последний коммит исходника, а если в нём есть несохранённые в git правки — сегодня."""
    today = datetime.date.today().isoformat()
    try:
        rel = os.path.relpath(f, ROOT)
        if subprocess.run(["git", "status", "--porcelain", "--", rel], cwd=ROOT, capture_output=True, text=True).stdout.strip(): return today
        d = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return d or today
    except Exception: return today

def faq(body):
    """FAQPage из раскрывающихся вопросов главной: <details><summary>вопрос</summary><p>ответ</p></details>."""
    qa = re.findall(r"<details[^>]*><summary>(.*?)</summary><p>(.*?)</p></details>", body, re.S)
    return {"@type": "FAQPage", "@id": SITE + "/#faq", "mainEntity": [{"@type": "Question", "name": text(q), "acceptedAnswer": {"@type": "Answer", "text": text(a)}} for q, a in qa]} if qa else None

def build():
    ver = datetime.datetime.now().strftime("%Y%m%d%H%M")
    pages = []; built = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "src", "**", "*.html"), recursive=True)):
        src = open(f, encoding="utf-8").read()
        out = meta(src, "out"); title = meta(src, "title"); desc = meta(src, "description")
        assert out and title and desc, "нет out/title/description в " + f
        path = "/" + out.replace("index.html", "").replace("\\", "/")
        body = re.sub(r"<!--\s*(title|description|out|og_alt|og|nav|robots|scripts|styles|sitemap):.*?-->\n?", "", src)
        styles = "".join(f'<link rel="stylesheet" href="{s}?v={ver}">\n' for s in meta(src, "styles").split())
        scripts = "".join(f'<script src="{s}?v={ver}" defer></script>\n' for s in meta(src, "scripts").split())
        og = meta(src, "og", "/assets/og.jpg")
        og_alt = meta(src, "og_alt", "ADERVIS Web: разрабатываем сайты и CRM для бизнеса" if og == "/assets/og.jpg" else title)
        html = HEAD.format(title=title, description=desc, url=SITE + (path if path != "/404.html" else "/"), og=og, og_alt=htmllib.escape(og_alt), SITE=SITE, ver=ver, styles=styles,
                           ld=jsonld(path, body) if meta(src, "robots") != "noindex" else "",
                           canonical="" if path == "/404.html" else f'<link rel="canonical" href="{SITE}{path}">\n',
                           robots='<meta name="robots" content="noindex">\n' if meta(src, "robots") == "noindex" else "",
                           cur_cases=' aria-current="page"' if path == "/cases/" else ' aria-current="true"' if meta(src, "nav") == "cases" else "",
                           cases_href="/cases/" if meta(src, "nav") == "cases" else "/#cases") + body + FOOT.format(year=datetime.date.today().year, ver=ver, scripts=scripts)
        html = icons(html)
        dst = os.path.join(ROOT, out); os.makedirs(os.path.dirname(dst) or ROOT, exist_ok=True)
        open(dst, "w", encoding="utf-8", newline="\n").write(html)
        if meta(src, "robots") != "noindex" and meta(src, "sitemap") != "no": pages.append((path, lastmod(f)))
        built += 1
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{SITE}{p}</loc><lastmod>{d}</lastmod></url>" for p, d in pages]
    sm.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n").write("\n".join(sm) + "\n")
    print("собрано страниц:", built, "| в карте сайта:", len(pages))

if __name__ == "__main__":
    build()
