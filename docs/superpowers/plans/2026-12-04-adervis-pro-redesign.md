# adervis.pro — редизайн: план работ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Новая главная adervis.pro по концепции `docs/superpowers/specs/2026-12-04-adervis-pro-redesign-design.md`: инженерный стиль, объёмный знак, живое окно продуктов, бенто возможностей, калькулятор с ценами, процесс, гарантии, вопросы.

**Architecture:** Статический сайт без библиотек. Страницы — `src/*.html`, собираются `tools/build.py`. Стили — один `css/site.css`. Скрипты: `js/site.js` (меню, появление, форма) + новые `js/prices.js` (данные цен) и `js/home.js` (окно продуктов, знак, подсветка, калькулятор; подключается только на главной). Проверка — `tools/check.py` (Edge через Playwright).

**Tech Stack:** HTML, CSS (3D-трансформации, градиенты), ванильный JS, Python 3 + Playwright для проверки.

---

## Файлы

- Modify `tools/check.py` — новые проверки главной (окно, калькулятор, знак, клавиатура) — пишутся первыми и падают.
- Modify `tools/build.py` — подвал без Перми, меню: Возможности · Кейсы · Цены · Как работаем; поддержка `<!-- scripts: … -->` для доп. скриптов страницы.
- Create `js/prices.js` — `window.ADV_PRICES = { bases: [...], addons: [...], support: ... }`.
- Create `js/home.js` — модули `demo()`, `sign()`, `spotlight()`, `calc()`.
- Modify `js/site.js` — форма берёт расчёт из `#calcSummary` (скрытое поле `calc`) и добавляет его в текст заявки.
- Modify `src/index.html` — новая главная.
- Modify `css/site.css` — зерно, сетка, моно-метки, знак, окно, бегущая строка, бенто, калькулятор, процесс, гарантии, вопросы.

## Task 1: Проверки, которые сначала падают

**Files:** Modify `tools/check.py`

- [ ] Добавить в `check.py` после основного цикла функцию `home_checks(b)` (ширина 1440 и 390, `reduced_motion="no-preference"`):
  - `#demo [role=tablist]` содержит 3 `[role=tab]`; стрелка вправо по фокусированной вкладке переводит `aria-selected` на следующую; кнопка `#demoPause` есть и меняет `aria-pressed`.
  - Нажатие «Выбрать зал» в демо брони меняет текст статуса на «Бронь подтверждена».
  - Калькулятор: выбрать `input[name=base][value=landing]` → `#calcPrice` содержит «60» и «150»; отметить `input[name=addon][value=pwa]` → содержит «180» и «450»; `#calcTerm` не пустой; `#calcResult` имеет `aria-live=polite`.
  - «Отправить расчёт» → фокус и прокрутка к `#brief`, поле `#fTask` содержит «Лендинг».
  - `.sign3d` существует, у него `aria-hidden=true`.
  - Текст подвала не содержит «Пермь».
  - Один `h1`; заголовки не прыгают через уровень (h2→h4).
- [ ] Запустить `python tools/check.py` — ожидаем ПРОВАЛ по новым пунктам.
- [ ] Коммит «Проверки новой главной (пока падают)».

## Task 2: Сборка — подвал, меню, доп. скрипты

**Files:** Modify `tools/build.py:36-41,54-60,71,74`

- [ ] Меню и подвал: `/#can` «Возможности», `/#cases` «Кейсы», `/#price` «Цены», `/#process` «Как работаем», кнопка «Обсудить проект».
- [ ] Подвал: `© {year} ADERVIS. Работаем удалённо с клиентами из любого города и страны.`
- [ ] Метастрока `<!-- scripts: /js/prices.js /js/home.js -->` → перед `site.js` вставляются `<script src="…?v={ver}" defer>`.
- [ ] `python tools/build.py` → «собрано страниц: 8».

## Task 3: Данные цен и расчёт

**Files:** Create `js/prices.js`

Данные из спецификации (тыс. ₽, недели):

```js
window.ADV_PRICES = {
  bases: [
    { id: 'landing',  name: 'Лендинг',                              from: 60,  to: 150,  wFrom: 2, wTo: 3 },
    { id: 'site',     name: 'Сайт компании или каталог',            from: 150, to: 350,  wFrom: 4, wTo: 6 },
    { id: 'shop',     name: 'Интернет-магазин',                     from: 250, to: 600,  wFrom: 6, wTo: 10 },
    { id: 'platform', name: 'Платформа: запись, бронь, кабинет',    from: 300, to: 700,  wFrom: 6, wTo: 10 },
    { id: 'system',   name: 'CRM, склад, учёт под процессы',        from: 500, to: 1500, wFrom: 8, wTo: 16 }
  ],
  addons: [
    { id: 'pwa',  name: 'Приложение для телефона', from: 120, to: 300, wFrom: 2, wTo: 3 },
    { id: 'pay',  name: 'Онлайн-оплата (ЮKassa, СБП)', from: 40, to: 100, wFrom: 1, wTo: 1 },
    { id: 'int',  name: 'Связка с 1С, МойСклад или CRM', from: 60, to: 150, wFrom: 1, wTo: 2 },
    { id: 'cab',  name: 'Личный кабинет клиента', from: 80, to: 200, wFrom: 1, wTo: 2 },
    { id: 'ai',   name: 'ИИ-помощник', from: 80, to: 200, wFrom: 1, wTo: 2 },
    { id: 'lang', name: 'Второй язык', from: 40, to: 100, wFrom: 1, wTo: 1 }
  ],
  support: 25
};
```

Расчёт: цена = сумма `from` … сумма `to`; срок = сумма `wFrom` … сумма `wTo` недель (свыше 8 недель — показывать в месяцах, округление до 0,5). Формат: «180–450 тыс. ₽», ≥1000 → «1,2 млн ₽».

## Task 4: Новая главная (HTML)

**Files:** Modify `src/index.html` (полностью)

Порядок секций и id: `.hero` (знак + окно `#demo`) → `.ticker` → `#can` (бенто, 6 групп) → `#cases` (4 карточки, на каждой цифра результата) → `#price` (калькулятор `#calc`, fieldset «Что делаем» с радио `base`, fieldset «Что добавить» с чекбоксами `addon`, результат `#calcResult` aria-live, кнопка `#calcSend`) → `#process` (неделя 1 по дням + этапы, закреплённый заголовок) → `#guarantees` (4 пункта) → `#faq` (6 вопросов, `dl` в две колонки) → `#brief` (форма). Блок «Свои продукты» убирается: CRM и Stock показаны в окне и в кейсах, ссылки на сервисы — в карточках кейсов.

Живое окно: `div#demo.demo` → `.demo__bar` (точки окна, адрес «app.adervis.pro», кнопка паузы `#demoPause aria-pressed`) → `div[role=tablist][aria-label="Наши продукты"]` с 3 `button[role=tab]` (`aria-controls`, `aria-selected`, `tabindex` 0/-1) → 3 `div[role=tabpanel]` (`aria-labelledby`, `tabindex=0`, `hidden` у неактивных). Данные в окне вымышленные.

Знак: `div.sign3d[aria-hidden=true]` с 16 `img` слоями `/assets/brand/sign.svg` (alt=""), CSS переменная `--i` на каждом слое.

## Task 5: Стили

**Files:** Modify `css/site.css`

Новые блоки: `.grain` (fixed, SVG-шум data-URI, opacity .035, pointer-events none), `.mono` метки (`ui-monospace, "Cascadia Code", Consolas`), `.sign3d` (perspective, слои translateZ(calc(var(--i) * 2px)), поворот через `--rx/--ry`), `.demo*`, `.ticker` (анимация translateX, пауза при hover/reduced-motion), `.bento` (grid 6 колонок на ≥1024, 2 на ≥640, 1 на телефоне; `.tile--wide`, `.tile--tall`), `.tile` spotlight через `--mx/--my` только `@media (hover:hover) and (pointer:fine)`, `.calc*`, `.process` (sticky колонка ≥960), `.guarantees`, `.faq`. Удалить стили `.devices`, `.device-*`, `.grid-3`, `.products`, `.product*` если больше не используются.

## Task 6: Скрипты главной

**Files:** Create `js/home.js`, modify `js/site.js`

- `demo()`: вкладки (клик, стрелки, Home/End), автосмена 8 с только при `prefers-reduced-motion: no-preference`, стоп при наведении/фокусе внутри и при паузе; демо-сценарии кнопками (бронь: выбрать слот → «Бронь подтверждена»; CRM: «Перевести дальше» двигает сделку по 3 этапам; склад: «Отгрузить 1» уменьшает остаток, на 0 кнопка disabled).
- `sign()`: pointermove по `.hero` → `--rx/--ry` (±14°) через rAF; без движения при reduced-motion; на тач — CSS-покачивание.
- `spotlight()`: pointermove по `.tile` → `--mx/--my`.
- `calc()`: читает `ADV_PRICES`, рисует радио и чекбоксы, считает, `#calcSend` пишет расчёт в `#fTask` (в начало, не стирая текст) и переводит фокус на `#fName`.

## Task 7: Проверка, ревью, коммит

- [ ] `python tools/build.py && python tools/check.py --shots <scratchpad>/shots` → «ВСЁ ЗЕЛЁНОЕ».
- [ ] Посмотреть скриншоты 320/390/1440.
- [ ] Ревью accessibility-lead по изменённым файлам; исправить блокеры, повторить проверку.
- [ ] Коммит. Выкладка (push) — только после «выкладывай» от Артёма.
