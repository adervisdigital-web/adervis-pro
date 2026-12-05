/* adervis.pro, главная: схема «цифровой системы», конфигуратор проекта, рентген в кейсах. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var NS = 'http://www.w3.org/2000/svg';

  /* ── Окно кода: вкладки system.ts / api.ts / app.ts; строки активной вкладки «набираются» (~2 с) ── */
  (function codeTabs() {
    var tabs = [].slice.call(document.querySelectorAll('.win--code [role=tab]'));
    if (!tabs.length) return;
    var timers = [];
    function type(panel) {
      timers.forEach(clearTimeout); timers = [];
      var lines = [].slice.call(panel.querySelectorAll('.l'));
      if (reduce.matches) { lines.forEach(function (l) { l.classList.remove('is-off'); }); return; }
      lines.forEach(function (l) { l.classList.add('is-off'); });
      lines.forEach(function (l, i) { timers.push(setTimeout(function () { l.classList.remove('is-off'); }, 250 + i * 200)); });
    }
    function select(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i, panel = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; panel.hidden = !on;
        if (on) type(panel);
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (k === undefined) return; e.preventDefault(); select((k + tabs.length) % tabs.length, true);
      });
    });
    type(document.getElementById(tabs[0].getAttribute('aria-controls')));
  }());

  /* ── Терминал: «Запустить» — строки публикации появляются по очереди, чтец слышит итог ── */
  (function terminal() {
    var btn = document.getElementById('termRun'), out = document.getElementById('termOut'), st = document.getElementById('termStatus');
    if (!btn || !out) return;
    var lines = [].slice.call(out.querySelectorAll('.tl'));
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-disabled') === 'true') return;   // фокус остаётся на кнопке, без disabled
      btn.setAttribute('aria-disabled', 'true'); st.textContent = '';
      var step = reduce.matches ? 0 : 450;
      lines.forEach(function (l) { l.classList.add('is-off'); });
      lines.forEach(function (l, i) { setTimeout(function () { l.classList.remove('is-off'); }, step ? 300 + i * step : 0); });
      setTimeout(function () { st.textContent = 'Публикация: тесты пройдены, сервер в России, опубликовано.'; btn.removeAttribute('aria-disabled'); }, step ? 300 + lines.length * step : 200);
    });
  }());

  /* ── 3D-объекты первого экрана сдвигаются за мышью (глубина data-depth) ── */
  (function parallax() {
    var hero = document.querySelector('.hero'), fl = [].slice.call(document.querySelectorAll('.float'));
    if (!hero || !fl.length || reduce.matches || !fine.matches) return;
    var raf = 0, mx = 0, my = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0;
        fl.forEach(function (f) { var d = +f.getAttribute('data-depth') || 10; f.style.transform = 'translate(' + (mx * d * 2).toFixed(1) + 'px,' + (my * d * 2).toFixed(1) + 'px) rotate(' + (mx * d * .3).toFixed(1) + 'deg)'; });
      });
    });
    hero.addEventListener('pointerleave', function () { fl.forEach(function (f) { f.style.transform = ''; }); });
  }());

  /* ── Карточки слегка наклоняются под курсором ── */
  if (fine.matches && !reduce.matches) [].forEach.call(document.querySelectorAll('.case, .day, .guar__item, .node, .tile, .sol__row'), function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      var k = el.classList.contains('sol__row') ? 1.2 : 4;
      el.style.transform = 'perspective(900px) rotateX(' + (-y * k).toFixed(2) + 'deg) rotateY(' + (x * k).toFixed(2) + 'deg)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  });

  /* ── «Одна система»: модули вокруг ядра. Нажатие на модуль подсвечивает его связь и показывает, что он делает ── */
  (function system() {
    var sys = document.getElementById('sys'), svg = document.getElementById('sysLines'), core = document.getElementById('sysCore');
    if (!sys || !svg || !core) return;
    var nodes = [].slice.call(sys.querySelectorAll('.node')), detail = document.getElementById('sysDetail'), princ = document.getElementById('sysPrinciples');
    var MODS = [
      { t: 'Сайт и лендинги', d: 'Приводит клиентов и принимает заявки. Каждая заявка сразу попадает в CRM.', l: [3, 4, 2], f: ['Формы и калькуляторы', 'Каталог и карточки', 'Аналитика и цели'] },
      { t: 'Приложение для телефона', d: 'Ставится с сайта, напоминает о себе уведомлениями и возвращает клиентов.', l: [2, 3, 4], f: ['Push-уведомления', 'Повторный заказ в одно касание', 'Работает на слабом интернете'] },
      { t: 'Личный кабинет клиента', d: 'Клиент сам видит заказы, документы и статусы — меньше звонков менеджерам.', l: [0, 4, 5], f: ['История заказов', 'Документы и счета', 'Статусы онлайн'] },
      { t: 'CRM и сделки', d: 'Все заявки в одной воронке: видно, кто что делает, ни одна заявка не теряется.', l: [0, 4, 5], f: ['Воронка под ваши этапы', 'Задачи и напоминания', 'Отчёты по менеджерам'] },
      { t: 'Онлайн-оплата и СБП', d: 'Платежи приходят сами и сразу отмечаются в CRM и учёте — без ручной сверки.', l: [3, 2, 5], f: ['СБП и банковские карты', 'Ссылка на оплату и аванс', 'Онлайн-чеки'] },
      { t: '1С, склад, отчёты', d: 'Остатки, заказы и деньги сходятся в одном месте, отчёты собираются сами.', l: [3, 4, 2], f: ['Обмен с 1С и МойСклад', 'Остатки в реальном времени', 'Отчёты для владельца'] }
    ];
    var dots = [], paths = [], t0 = 0, hover = false, raf = 0, sel = -1;

    function layout() {
      svg.innerHTML = ''; dots = []; paths = [];
      if (getComputedStyle(svg).display === 'none') return;
      var b = sys.getBoundingClientRect(), c = core.getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
      nodes.forEach(function (n, i) {
        var r = n.getBoundingClientRect(), left = n.parentNode.getAttribute('data-side') === 'l';
        var x1 = (left ? r.right : r.left) - b.left, y1 = r.top + r.height / 2 - b.top;
        var x2 = (left ? c.left : c.right) - b.left, y2 = c.top + c.height / 2 - b.top + (i % 3 - 1) * 22;
        var mx = (x1 + x2) / 2, p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + x2 + ' ' + y2);
        if (i === sel) p.setAttribute('class', 'is-on');
        svg.appendChild(p); paths.push(p);
        var d = document.createElementNS(NS, 'circle'); d.setAttribute('r', '3.5'); d.setAttribute('class', 'dot');
        svg.appendChild(d); dots.push({ el: d, path: p, len: p.getTotalLength(), speed: 0.28 + (i % 3) * 0.06, phase: i * 0.17, back: !left });
      });
      place(0);
    }
    function place(time) {
      dots.forEach(function (d, i) {
        var k = ((time / 1000) * d.speed * (i === sel ? 2.2 : 1) + d.phase) % 1; if (d.back) k = 1 - k;
        var pt = d.path.getPointAtLength(k * d.len);
        d.el.setAttribute('cx', pt.x); d.el.setAttribute('cy', pt.y);
      });
    }
    function tick(now) {
      if (!t0) t0 = now;
      place(now - t0);
      raf = (now - t0 < 5000) ? requestAnimationFrame(tick) : 0;
    }
    function start(restart) { if (reduce.matches) return; if (restart) t0 = 0; if (!raf) raf = requestAnimationFrame(tick); }

    function select(i) {
      sel = sel === i ? -1 : i;
      nodes.forEach(function (n, k) {
        n.setAttribute('aria-pressed', k === sel ? 'true' : 'false');
        n.classList.toggle('is-linked', sel >= 0 && MODS[sel].l.indexOf(k) >= 0);
      });
      paths.forEach(function (p, k) { p.setAttribute('class', k === sel ? 'is-on' : (sel >= 0 && MODS[sel].l.indexOf(k) >= 0 ? 'is-linked' : '')); });
      sys.classList.toggle('has-sel', sel >= 0);
      if (sel < 0) { detail.innerHTML = ''; princ.hidden = false; return; }
      var m = MODS[sel];
      princ.hidden = true;
      detail.innerHTML = '<p class="core__t">' + m.t + '</p><p class="core__d">' + m.d + '</p>' +
        '<p class="core__l">Связан с: ' + m.l.map(function (k) { return MODS[k].t; }).join(' · ') + '</p>' +
        '<ul class="core__f">' + m.f.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
      start(true);
      // на телефоне ядро над модулями: если оно ушло за край экрана — подкрутить к нему
      var cr = core.getBoundingClientRect();
      if (cr.top < 70 || cr.bottom > innerHeight) core.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    nodes.forEach(function (n, i) { n.addEventListener('click', function () { select(i); }); });

    layout();
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { start(true); io.disconnect(); } }, { threshold: .4 });
      io.observe(sys);
    } else start(true);
    sys.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !raf) start(true); });
    sys.addEventListener('pointerleave', function () { hover = false; });
    if (reduce.addEventListener) reduce.addEventListener('change', function (e) { if (e.matches && raf) { cancelAnimationFrame(raf); raf = 0; } });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  }());

  /* ── «Рассчитать» в строках решений: выставить основу и модули в конфигураторе ── */
  [].forEach.call(document.querySelectorAll('button.sol__calc'), function (b) {
    b.addEventListener('click', function () {
      var base = document.querySelector('#baseOpts input[value="' + b.getAttribute('data-base') + '"]');
      if (!base) return;
      base.checked = true; base.dispatchEvent(new Event('change', { bubbles: true }));
      var add = (b.getAttribute('data-add') || '').split(',').filter(Boolean);
      [].forEach.call(document.querySelectorAll('#modList input[name=addon]'), function (sw) {
        var on = add.indexOf(sw.value) >= 0;
        if (sw.checked !== on) { sw.checked = on; sw.dispatchEvent(new Event('change', { bubbles: true })); }
      });
      document.getElementById('price').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
      base.focus({ preventScroll: true });
    });
  });

  /* ── Цифры под первым экраном набегают от нуля, когда видны (чтец слышит итоговое значение) ── */
  (function countUp() {
    if (reduce.matches || !('IntersectionObserver' in window)) return;
    var els = [].filter.call(document.querySelectorAll('.metrics b'), function (b) { return /^\d+(?![\d-])/.test(b.textContent); });
    els.forEach(function (b) {
      var full = b.textContent, m = full.match(/^(\d+)(.*)$/);
      b.innerHTML = '<span aria-hidden="true" class="cu">0' + m[2] + '</span><span class="sr-only">' + full + '</span>';
      b.setAttribute('data-n', m[1]); b.setAttribute('data-s', m[2]);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var b = e.target, n = +b.getAttribute('data-n'), suf = b.getAttribute('data-s'), cu = b.querySelector('.cu'), t0 = 0;
        (function step(now) { if (!t0) t0 = now; var k = Math.min((now - t0) / 1200, 1), v = Math.round(n * (1 - Math.pow(1 - k, 3))); cu.textContent = v + suf; if (k < 1) requestAnimationFrame(step); }(performance.now()));
      });
    }, { threshold: .6 });
    els.forEach(function (b) { io.observe(b); });
  }());

  /* ── Подсветка карточек под курсором ── */
  if (fine.matches) [].forEach.call(document.querySelectorAll('.case, .day, .sol__row, .guar__item'), function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ── Конфигуратор ── */
  (function config() {
    var P = window.ADV_PRICES, list = document.getElementById('modList');
    if (!P || !list) return;
    var baseBox = document.getElementById('baseOpts'), linesEl = document.getElementById('buildLines');
    var countEl = document.getElementById('buildCount'), priceEl = document.getElementById('buildPrice'), termEl = document.getElementById('buildTerm');
    var state = { base: P.start.base, addons: P.start.addons.slice() };
    var byId = function (arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; };
    var NOTES = { pwa: 'ставится с сайта, push-уведомления', pay: 'ЮKassa, СБП, банковские карты', cab: 'заказы, документы, статусы', int: 'обмен заказами и остатками', ai: 'ответы по базе знаний, разбор заявок', lang: 'английский или другой язык' };

    function money(n) { return n >= 1000 ? String(Math.round(n / 100) / 10).replace('.', ',') + ' млн' : n + ' тыс.'; }
    function range(a, b) {
      if (a >= 1000) return money(a).replace(' млн', '') + '–' + money(b) + ' ₽';
      if (b >= 1000) return money(a) + ' – ' + money(b) + ' ₽';
      return a + '–' + b + ' тыс. ₽';
    }
    function plural(n, one, few, many) { var m = n % 10, c = n % 100; return m === 1 && c !== 11 ? one : m >= 2 && m <= 4 && (c < 12 || c > 14) ? few : many; }
    function weeks(a, b) {
      if (b <= 8) return a + '–' + b + ' ' + plural(b, 'неделя', 'недели', 'недель');
      var r = function (w) { return String(Math.max(1, Math.round(w / 4.3 * 2) / 2)).replace('.', ','); };
      return r(a) + '–' + r(b) + ' мес.';
    }
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

    baseBox.innerHTML = P.bases.map(function (b) {
      return '<label class="seg__opt"><input type="radio" name="base" value="' + b.id + '"' + (b.id === state.base ? ' checked' : '') + '><span>' + esc(b.short) + '</span></label>';
    }).join('');
    list.innerHTML = P.addons.map(function (a) {
      return '<label class="mod"><span class="mod__name"><b>' + esc(a.name) + '</b><small>' + esc(NOTES[a.id] || '') + '</small></span>' +
        '<span class="mod__price">+' + range(a.from, a.to) + '</span>' +
        '<input class="sw" type="checkbox" role="switch" name="addon" value="' + a.id + '"' + (state.addons.indexOf(a.id) >= 0 ? ' checked' : '') + '></label>';
    }).join('');

    function draw() {
      var base = byId(P.bases, state.base), adds = state.addons.map(function (id) { return byId(P.addons, id); });
      var all = [base].concat(adds), sum = function (k) { return all.reduce(function (t, x) { return t + x[k]; }, 0); };
      countEl.textContent = 'Итог · ' + all.length + ' ' + plural(all.length, 'позиция', 'позиции', 'позиций');
      priceEl.textContent = range(sum('from'), sum('to'));
      termEl.textContent = 'Срок: ' + weeks(sum('wFrom'), sum('wTo')) + ' · фиксируем в договоре';
      linesEl.innerHTML = all.map(function (x) { return '<li><span>' + esc(x.name) + '</span><code>' + x.from + '–' + x.to + '<span class="sr-only"> тыс. ₽</span></code></li>'; }).join('');
    }
    document.getElementById('cfg').addEventListener('change', function (e) {
      if (e.target.name === 'base') state.base = e.target.value;
      if (e.target.name === 'addon') {
        var id = e.target.value, i = state.addons.indexOf(id);
        if (e.target.checked && i < 0) state.addons.push(id);
        if (!e.target.checked && i >= 0) state.addons.splice(i, 1);
      }
      draw();
    });
    draw();
    document.getElementById('buildResult').setAttribute('aria-live', 'polite');   // после первой отрисовки

    document.getElementById('buildSend').addEventListener('click', function () {
      var base = byId(P.bases, state.base), names = [base.name].concat(state.addons.map(function (id) { return byId(P.addons, id).name; })).join(' + ');
      var line = 'Расчёт с сайта: ' + names + '. Ориентир ' + priceEl.textContent + ', ' + termEl.textContent.replace('Срок: ', '').replace(' · фиксируем в договоре', '') + '.';
      var task = document.getElementById('fTask');
      task.value = (line + '\n' + task.value.replace(/^Расчёт с сайта:.*\n?/, '')).trim();
      var kind = /^(platform|system)$/.test(state.base) ? 'Веб-платформа' : state.addons.indexOf('pwa') >= 0 ? 'Приложение для телефона' : 'Сайт или лендинг';
      var radio = document.querySelector('#briefForm input[name=kind][value="' + kind + '"]');
      if (radio) radio.checked = true;
      var msg = document.getElementById('calcAdded');
      msg.textContent = '';
      requestAnimationFrame(function () { msg.textContent = 'Расчёт добавлен в заявку: ' + names + ', ' + priceEl.textContent + '. Тип: ' + kind + '. Осталось имя и контакт.'; });
      document.getElementById('fName').focus();
    });
  }());

  /* ── Рентген: под курсором виден код, кнопкой — показать целиком ── */
  [].forEach.call(document.querySelectorAll('.xray'), function (x) {
    var btn = x.querySelector('.xray__btn'), code = x.querySelector('.xray__code');
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false'); x.classList.toggle('is-on', on);
      code.toggleAttribute('aria-hidden', !on);
    });
    x.addEventListener('keydown', function (e) { if (e.key === 'Escape') x.classList.remove('is-hover'); });
    if (!fine.matches) return;
    x.addEventListener('pointermove', function (e) {
      var r = x.getBoundingClientRect();
      x.style.setProperty('--lx', (e.clientX - r.left) + 'px'); x.style.setProperty('--ly', (e.clientY - r.top) + 'px');
      x.classList.add('is-hover');
    });
    x.addEventListener('pointerleave', function () { x.classList.remove('is-hover'); });
  });
}());
