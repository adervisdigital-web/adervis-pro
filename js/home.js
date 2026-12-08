/* adervis.pro, главная: слои первого экрана, плитки, лента кейсов, схема «Одна система», конфигуратор. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var NS = 'http://www.w3.org/2000/svg';

  /* ── Первый экран: слои подстраиваются под размер экрана (масштаб --s) ── */
  (function fit() {
    var st = document.getElementById('stack');
    if (!st) return;
    function run() {
      var d = innerWidth > 900;
      st.style.setProperty('--s', Math.min(1, (innerHeight - 54) / (d ? 880 : 800), d ? innerWidth * .5 / 570 : 1).toFixed(3));
    }
    run(); window.addEventListener('resize', run);
  }());

  /* ── «Главное»: полосы недели и версии по неделям появляются, когда плитка в кадре ── */
  (function tiles() {
    var els = document.querySelectorAll('.io');
    if (!('IntersectionObserver' in window)) { [].forEach.call(els, function (e) { e.classList.add('on'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .45 });
    [].forEach.call(els, function (e) { io.observe(e); });
  }());

  /* ── Мягкий свет под курсором на плитках ── */
  if (fine.matches) [].forEach.call(document.querySelectorAll('.spot'), function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ── Кейсы: витрина со вкладками (WAI-ARIA tabs). Без JS все кейсы видны списком.
     Панели лежат в одной ячейке сетки: высота блока не прыгает при переключении. ── */
  (function showcase() {
    var cv = document.getElementById('cv');
    if (!cv) return;
    var box = cv.querySelector('.cv__panels'), panels = [].slice.call(cv.querySelectorAll('.cv__p'));
    if (!box || panels.length < 2) return;
    var list = document.createElement('div');
    list.className = 'cv__tabs'; list.setAttribute('role', 'tablist'); list.setAttribute('aria-labelledby', 'casesTitle');
    var tabs = panels.map(function (p) {
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'cv__tab'; t.id = p.id + '-tab';
      t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', p.id);
      t.textContent = p.getAttribute('data-tab');
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id);
      list.appendChild(t); return t;
    });
    cv.insertBefore(list, box); cv.classList.add('is-tabs');
    function show(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle('is-off', !on); panels[k].tabIndex = on ? 0 : -1;
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      var r = tabs[i].getBoundingClientRect(), b = list.getBoundingClientRect();   // выбранная вкладка не уходит за край полосы на телефоне
      if (r.left < b.left + 20 || r.right > b.right - 40) list.scrollBy({ left: r.left - b.left - 20, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { show(i, false); }); });
    list.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n === null) return;
      e.preventDefault(); show((n + tabs.length) % tabs.length, true);
    });
    show(0, false);
  }());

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
      { t: 'Склад и отчёты', d: 'Остатки, заказы и деньги сходятся в одном месте, отчёты собираются сами.', l: [3, 4, 2], f: ['Учёт товаров и заказов', 'Остатки в реальном времени', 'Отчёты для владельца'] }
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
      document.getElementById('cfg').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
      base.focus({ preventScroll: true });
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
    var noteEl = document.getElementById('baseNote'), shareBtn = document.getElementById('buildShare'), shareSt = document.getElementById('shareStatus');

    /* Расчёт в адресе: ?calc=основа,модуль,модуль — ссылку можно переслать, расчёт откроется таким же */
    function param() { return [state.base].concat(state.addons).join(','); }
    (function readURL() {
      try {
        var c = new URLSearchParams(location.search).get('calc');
        if (!c) return;
        var ids = c.split(/[\s,.]+/).filter(Boolean), b = byId(P.bases, ids[0]);
        if (!b) return;
        state.base = b.id;
        state.addons = ids.slice(1).filter(function (id, k, a) { return byId(P.addons, id) && a.indexOf(id) === k; });
      } catch (e) {}
    }());
    function writeURL() {
      try {
        var q = new URLSearchParams(location.search); q.set('calc', param());
        history.replaceState(history.state, '', location.pathname + '?' + q.toString().replace(/%2C/gi, ',') + location.hash);
      } catch (e) {}
    }
    function shareURL() { return location.origin + '/?calc=' + param() + '#price'; }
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
      if (noteEl) noteEl.textContent = base.name + ': ' + base.note + '. ' + range(base.from, base.to) + ', ' + weeks(base.wFrom, base.wTo) + '.';
      linesEl.innerHTML = all.map(function (x) { return '<li><span>' + esc(x.name) + '</span><code>' + x.from + '–' + x.to + '<span class="sr-only"> тыс. ₽</span></code></li>'; }).join('');
    }
    document.getElementById('cfg').addEventListener('change', function (e) {
      if (e.target.name === 'base') state.base = e.target.value;
      if (e.target.name === 'addon') {
        var id = e.target.value, i = state.addons.indexOf(id);
        if (e.target.checked && i < 0) state.addons.push(id);
        if (!e.target.checked && i >= 0) state.addons.splice(i, 1);
      }
      draw(); writeURL();
      if (shareSt) shareSt.textContent = '';
    });
    if (shareBtn) shareBtn.addEventListener('click', function () {
      var url = shareURL();
      function done(ok) {
        shareSt.textContent = '';
        setTimeout(function () { shareSt.textContent = ok ? 'Ссылка на расчёт скопирована. Отправьте её коллеге: расчёт откроется таким же.' : 'Не получилось скопировать. Ссылка на расчёт: ' + url; }, 50);
      }
      function legacy() {
        var ta = document.createElement('textarea'), ok = false;
        ta.value = url; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta); shareBtn.focus();
        done(ok);
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(function () { done(true); }, legacy);
      else legacy();
    });
    draw();
    document.getElementById('buildResult').setAttribute('aria-live', 'polite');   // после первой отрисовки

    document.getElementById('buildSend').addEventListener('click', function () {
      var base = byId(P.bases, state.base), names = [base.name].concat(state.addons.map(function (id) { return byId(P.addons, id).name; })).join(' + ');
      var line = 'Расчёт с сайта: ' + names + '. Ориентир ' + priceEl.textContent + ', ' + termEl.textContent.replace('Срок: ', '').replace(' · фиксируем в договоре', '').replace(/\.$/, '') + '.';
      var task = document.getElementById('fTask');
      task.value = (line + '\n' + task.value.replace(/^Расчёт с сайта:.*\n?/, '')).trim();
      var kind = state.base === 'system' ? 'CRM и учёт' : state.base === 'platform' ? 'Веб-платформа' : state.addons.indexOf('pwa') >= 0 ? 'Приложение для телефона' : 'Сайт или лендинг';
      var radio = document.querySelector('#briefForm input[name=kind][value="' + kind + '"]');
      if (radio) radio.checked = true;
      var msg = document.getElementById('calcAdded');
      msg.textContent = '';
      requestAnimationFrame(function () { msg.textContent = 'Расчёт добавлен в заявку: ' + names + ', ' + priceEl.textContent + '. Тип: ' + kind + '. Осталось имя и контакт.'; });
      document.getElementById('fName').focus();
    });
  }());

}());
