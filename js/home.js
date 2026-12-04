/* adervis.pro, главная: схема «цифровой системы», конфигуратор проекта, рентген в кейсах. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var NS = 'http://www.w3.org/2000/svg';

  /* ── Схема: линии от модулей к ядру; точки данных бегут 5 секунд после загрузки и пока курсор над схемой ── */
  (function system() {
    var sys = document.getElementById('sys'), svg = document.getElementById('sysLines'), core = document.getElementById('sysCore');
    if (!sys || !svg || !core) return;
    var nodes = [].slice.call(sys.querySelectorAll('.node')), dots = [], t0 = 0, hover = false, raf = 0;

    function layout() {
      svg.innerHTML = ''; dots = [];
      if (getComputedStyle(svg).display === 'none') return;
      var b = sys.getBoundingClientRect(), c = core.getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
      nodes.forEach(function (n, i) {
        var r = n.getBoundingClientRect(), left = n.getAttribute('data-side') === 'l';
        var x1 = (left ? r.right : r.left) - b.left, y1 = r.top + r.height / 2 - b.top;
        var x2 = (left ? c.left : c.right) - b.left, y2 = c.top + c.height / 2 - b.top + (i % 3 - 1) * 22;
        var mx = (x1 + x2) / 2;
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + x2 + ' ' + y2);
        svg.appendChild(p);
        var d = document.createElementNS(NS, 'circle'); d.setAttribute('r', '3.5'); d.setAttribute('class', 'dot');
        svg.appendChild(d); dots.push({ el: d, path: p, len: p.getTotalLength(), speed: 0.28 + (i % 3) * 0.06, phase: i * 0.17, back: !left });
      });
      place(0);
    }
    function place(time) {
      dots.forEach(function (d) {
        var k = ((time / 1000) * d.speed + d.phase) % 1; if (d.back) k = 1 - k;
        var pt = d.path.getPointAtLength(k * d.len);
        d.el.setAttribute('cx', pt.x); d.el.setAttribute('cy', pt.y);
      });
    }
    function tick(now) {
      if (!t0) t0 = now;
      place(now - t0);
      raf = (now - t0 < 5000 || hover) ? requestAnimationFrame(tick) : 0;
    }
    function start() { if (!reduce.matches && !raf) raf = requestAnimationFrame(tick); }
    layout(); start();
    sys.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; start(); } });
    sys.addEventListener('pointerleave', function () { hover = false; });
    if (reduce.addEventListener) reduce.addEventListener('change', function (e) { if (e.matches && raf) { cancelAnimationFrame(raf); raf = 0; } });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  }());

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
