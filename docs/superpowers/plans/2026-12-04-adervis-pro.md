# adervis.pro — план работ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Статический сайт adervis.pro (главная, 4 кейса, политика, согласие, 404) по документу `docs/superpowers/specs/2026-12-04-adervis-pro-design.md`, выложенный на GitHub Pages.

**Architecture:** Чистые HTML-страницы с общими `css/site.css` и `js/site.js`; шапка и подвал повторяются в каждом HTML (страниц 8 — сборщик не нужен). Заявки уходят POST `{text}` в прокси `adervis-lead-proxy` (Telegram) и копией в Hub (`site-lead`), оба принимают adervis.pro после правки списков разрешённых адресов.

**Tech Stack:** HTML, CSS, ванильный JS; шрифты Unbounded/Golos Text (woff2 с adervis.ru); проверки — Python + Playwright (системный Edge) в `tools/check.py`; GitHub Pages; DNS рег.ру.

Корень проекта: `C:\Users\User\Desktop\Claude\Сайт ADERVIS PRO\adervis-pro` (далее `./`).

---

## Файлы

| Файл | За что отвечает |
|---|---|
| `tools/check.py` | Проверка всех страниц: загрузка, нет ошибок консоли, нет горизонтальной прокрутки на 320/390/1440, есть `<h1>`, `<title>`, `meta description`, у картинок есть `alt`, у полей формы есть подпись, внутренние ссылки отвечают 200 |
| `tools/shots.py` | Снимки экранов для кейсов (демо «Чёрного пистолета», adervis.ru) в `assets/cases/<кейс>/` |
| `css/site.css` | Токены (цвета, отступы, шрифты), шапка, подвал, кнопки, карточки, секции, форма, рамки телефона/ноутбука, `prefers-reduced-motion` |
| `js/site.js` | Мобильное меню, появление блоков при прокрутке (без анимации при «уменьшить движение»), отправка формы |
| `index.html` | Главная (8 блоков из документа) |
| `cases/<slug>/index.html` | 4 кейса по одной схеме |
| `privacy/index.html`, `consent/index.html` | Политика и согласие (оператор как на adervis.ru) |
| `404.html`, `robots.txt`, `sitemap.xml`, `CNAME`, `favicon.svg` | Служебные |
| `fonts/*.woff2` | Копия нужных начертаний с adervis.ru |

---

### Task 1: Проверка страниц (сначала тест)

**Files:** Create `tools/check.py`

- [ ] **Step 1: Написать проверку.** Скрипт поднимает `http.server` в потоке на свободном порту, открывает каждую страницу из списка `PAGES` в Edge (`channel="msedge"`) на ширинах 320, 390, 1440 и проверяет:
  `pageerror`/`console.error` пусты (кроме внешних ресурсов), `scrollWidth <= innerWidth`, есть `h1`, непустой `title`, `meta[name=description]`, у всех `img` есть атрибут `alt`, у всех `input/textarea/select` (кроме hidden) есть `label` или `aria-label`, все `a[href^="/"]` отвечают 200. Выход с кодом 1 и списком ошибок, если хоть одна проверка не прошла.
- [ ] **Step 2: Запустить — должна упасть** (страниц ещё нет): `python tools/check.py` → FAIL, «404 /».
- [ ] **Step 3: Commit** `git add tools/check.py && git commit -m "Проверка страниц"`.

### Task 2: Основа — шрифты, стили, скрипты, служебные файлы

**Files:** Create `css/site.css`, `js/site.js`, `fonts/`, `CNAME`, `robots.txt`, `favicon.svg`, `404.html`

- [ ] **Step 1:** Скопировать с adervis.ru `fonts/unbounded-{500,700}-{cyrillic,latin}.woff2`, `fonts/golostext-{400,500}-{cyrillic,latin}.woff2` (+600 если есть).
- [ ] **Step 2:** `css/site.css`: токены `--bg:#141414; --bg2:#1b1b1b; --line:#2a2a2a; --text:#f2f2f2; --muted:#a3a3a3; --gold:#f6bd3a; --web:#3b82f6; --web2:#60a5fa;` (контраст текста на фоне ≥ 4.5:1 — проверить), `@font-face`, контейнер `max-width:1200px; padding:0 16px`, шапка (логотип, «Кейсы», «Продукты», «Как работаем», кнопка «Обсудить проект»), подвал, `.btn`/`.btn--gold`/`.btn--ghost` (высота ≥ 44px, `:focus-visible` обводка), секции, карточки, `.device-phone`/`.device-laptop` (рамки для скриншотов), форма, `.reveal` + `@media (prefers-reduced-motion: reduce)` без анимаций.
- [ ] **Step 3:** `js/site.js`: меню на ≤ 860px (`aria-expanded`), `IntersectionObserver` для `.reveal`, форма (Task 6).
- [ ] **Step 4:** `CNAME` = `adervis.pro`; `robots.txt` с `Sitemap: https://adervis.pro/sitemap.xml`; `favicon.svg` — знак ADERVIS (золото); `404.html` со ссылкой на главную.
- [ ] **Step 5: Commit.**

### Task 3: Снимки экранов для кейсов

**Files:** Create `tools/shots.py`, `assets/cases/*`

- [ ] **Step 1:** «Чёрный пистолет»: локальный сервер платформы на копии демо-базы `C:\tmp\chp\demo.db` (PORT 8098), снимки: главная (1440 и 390), окно зала, шаг брони, «Ваши брони», кабинет администратора (демо-вход, пароль из `C:\tmp\chp\demo_mail_pw.txt`). Только демо-данные.
- [ ] **Step 2:** adervis.ru: локальный сервер репозитория сайта, снимки главной, /design/, кейса (1440, 390).
- [ ] **Step 3:** Adervis CRM и Stock: постеры/кадры из `Сайт ADERVIS/Adervis-website/assets/video/crm/*.webp`, логотипы `assets/brand/crm-mark.svg`, `stock-logo-on-dark.svg`; снимок stock.adervis.ru, если открывается.
- [ ] **Step 4:** Перевести в WebP (качество 80, ширина ≤ 1600), проверить глазами, что нет настоящих имён/телефонов. **Commit.**

### Task 4: Главная

**Files:** Create `index.html`

- [ ] **Step 1:** 8 блоков по документу: первый экран (h1 «Сайты, веб-платформы и приложения под задачи бизнеса», экраны в рамках), «Что делаем» (3 карточки), «Кейсы» (4 карточки-ссылки), «Свои продукты», «Как работаем» (6 шагов), «Надёжность» (факты), форма `#brief`, подвал. Тексты — по правилам `product-marketing.md`.
- [ ] **Step 2:** `<head>`: title, description, Open Graph (картинка `assets/og.jpg` 1200×630), `link rel=preload` шрифта заголовков, `lang="ru"`.
- [ ] **Step 3:** `python tools/check.py` — главная проходит. **Commit.**

### Task 5: Страницы кейсов

**Files:** Create `cases/chp-booking/index.html`, `cases/adervis-crm/index.html`, `cases/adervis-stock/index.html`, `cases/adervis-ru/index.html`

- [ ] **Step 1:** Схема: шапка кейса → задача → что сделали (3–5 блоков со снимками) → цифры (только из заметок проектов: `Заявки/Чёрный пистолет/ИТОГИ…md`, `Сайт ADERVIS/Adervis-website/PROJECT_LOG.md`, страница /crm/) → технологии и запуск → следующий кейс + «Обсудить похожий проект».
- [ ] **Step 2:** `python tools/check.py` — все кейсы проходят. **Commit.**

### Task 6: Форма заявки и приём на стороне прокси и Hub

**Files:** Modify `js/site.js`; Modify `Сайт ADERVIS/Adervis-website/serverless/telegram-proxy/worker.js`; Modify `Adervis Intelligence/intel/supabase/functions/site-lead/index.ts`

- [ ] **Step 1:** В форме: имя, контакт (телефон или @мессенджер), что нужно (radio: сайт / платформа / приложение), задача (textarea), согласие (checkbox, ссылка на /consent/), скрытое поле-ловушка. Проверка полей с понятными сообщениями под полями (`aria-describedby`), статус отправки в `role="status"`.
- [ ] **Step 2:** Отправка: POST `{text}` на `https://adervis-lead-proxy.adervis-digital.workers.dev/` (успех = `ok:true`) и копия на `https://mlsmybtspqqpsvbukbcj.supabase.co/functions/v1/site-lead`. Текст: «Заявка с adervis.pro», поля, страница, UTM. При ошибке — сообщение и запасные ссылки: Telegram `https://t.me/adervis_manager`, телефон `+7 922 301-88-80`, почта.
- [ ] **Step 3:** Прокси: `ALLOWED_ORIGIN` → список (`https://adervis.ru`, `https://www.adervis.ru`, `https://adervis.pro`, `https://www.adervis.pro`). Hub: добавить те же адреса в `ORIGINS`. Выложить (wrangler / supabase CLI). Если доступа к выкладке нет — оставить правки в коде, написать Артёму, форма до этого работает через запасные ссылки.
- [ ] **Step 4:** Проверить OPTIONS-запросом с `Origin: https://adervis.pro` → `Access-Control-Allow-Origin: https://adervis.pro`. **Commit** в каждом репозитории.

### Task 7: Политика, согласие, карта сайта

**Files:** Create `privacy/index.html`, `consent/index.html`, `sitemap.xml`

- [ ] **Step 1:** Текст политики — с adervis.ru `/docs/#docs-privacy` (тот же оператор), цели и состав данных — под форму adervis.pro. Согласие — отдельный документ (требование с 01.09.2025).
- [ ] **Step 2:** `sitemap.xml` со всеми 7 страницами. `python tools/check.py`. **Commit.**

### Task 8: Доступность и выкладка

- [ ] **Step 1:** Ревью accessibility-lead; исправить блокирующее.
- [ ] **Step 2:** `python tools/check.py` — всё зелёное; глазами снимки 320/390/1440.
- [ ] **Step 3:** `gh repo create adervisdigital-web/adervis-pro --public --source . --push`; включить Pages из `main` (корень), домен adervis.pro.
- [ ] **Step 4:** Дать Артёму записи DNS для рег.ру: A `@` → 185.199.108.153 / .109.153 / .110.153 / .111.153; CNAME `www` → `adervisdigital-web.github.io`. После того как домен откроется — включить «Enforce HTTPS».
- [ ] **Step 5:** Проверить https://adervis.pro: главная, кейсы, форма (тестовая заявка с пометкой «ТЕСТ»).
