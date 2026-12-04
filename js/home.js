/* adervis.pro, главная: живое окно продуктов, объёмный знак, подсветка плиток, калькулятор проекта. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ── Живое окно: вкладки, автосмена, демо-сценарии ── */
  (function demo() {
    var root = document.getElementById('demo');
    if (!root) return;
    var tabs = [].slice.call(root.querySelectorAll('[role=tab]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var pause = document.getElementById('demoPause'), bar = root.querySelector('.demo__progress i');
    var cur = 0, elapsed = 0, STEP = 8000, hover = false;
    var live = document.getElementById('demoStatus');
    function say(el, text) { el.textContent = text; live.textContent = text; }

    function select(i, focus) {
      cur = (i + tabs.length) % tabs.length; elapsed = 0;
      tabs.forEach(function (t, k) {
        var on = k === cur;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      if (focus) tabs[cur].focus();
    }
    tabs.forEach(function (t, k) { t.addEventListener('click', function () { select(k); }); });
    root.querySelector('[role=tablist]').addEventListener('keydown', function (e) {
      var k = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault(); select(k, true);
    });

    // Автосмена: курсор над окном — ждёт; человек начал пользоваться окном — останавливается насовсем
    // (снова включить можно кнопкой «Пауза»); при «уменьшить движение» выключена сразу.
    function setPaused(p) { pause.setAttribute('aria-pressed', p ? 'true' : 'false'); root.classList.toggle('is-paused', p); }
    setPaused(reduce.matches);
    if (reduce.addEventListener) reduce.addEventListener('change', function (e) { if (e.matches) setPaused(true); });
    pause.addEventListener('click', function () { setPaused(pause.getAttribute('aria-pressed') !== 'true'); });
    root.addEventListener('mouseenter', function () { hover = true; });
    root.addEventListener('mouseleave', function () { hover = false; });
    ['focusin', 'pointerdown', 'keydown'].forEach(function (ev) {
      root.addEventListener(ev, function (e) { if (!pause.contains(e.target)) setPaused(true); });
    });
    setInterval(function () {
      var held = pause.getAttribute('aria-pressed') === 'true' || hover || document.hidden;
      if (held) return;
      elapsed += 100;
      if (bar) bar.style.transform = 'scaleX(' + Math.min(elapsed / STEP, 1) + ')';
      if (elapsed >= STEP) { resets[(cur + 1) % tabs.length](); select(cur + 1); }
    }, 100);

    // Бронь
    var slots = [].slice.call(document.querySelectorAll('#demoBook [data-slot]'));
    var bookStatus = document.getElementById('demoBookStatus'), chosen = null;
    slots.forEach(function (s) {
      s.addEventListener('click', function () {
        chosen = s.getAttribute('data-slot');
        slots.forEach(function (o) { o.setAttribute('aria-pressed', o === s ? 'true' : 'false'); });
        say(bookStatus, 'Выбрано ' + chosen + '. Нажмите «Забронировать»');
      });
    });
    document.getElementById('demoBookGo').addEventListener('click', function () {
      if (!chosen) { say(bookStatus, 'Сначала выберите время'); return; }
      say(bookStatus, 'Бронь подтверждена: ' + chosen + ', зал «Сцена». Гостю ушло уведомление');
      bookStatus.classList.add('is-ok');
    });
    function resetBook() { chosen = null; slots.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); }); bookStatus.textContent = 'Выберите время'; bookStatus.classList.remove('is-ok'); }

    // CRM
    var deal = document.getElementById('crmDeal'), cols = [].slice.call(document.querySelectorAll('#demoCrm .kanban__col'));
    var crmGo = document.getElementById('demoCrmGo'), crmStatus = document.getElementById('demoCrmStatus'), stage = 0;
    var STAGES = ['Заявка', 'КП отправлено', 'Аванс получен'];
    function putDeal() {
      cols[stage].appendChild(deal);
      deal.classList.toggle('is-paid', stage === 2);
      crmGo.textContent = stage === 2 ? 'Начать заново' : 'Перевести дальше';
    }
    crmGo.addEventListener('click', function () {
      stage = stage === 2 ? 0 : stage + 1; putDeal();
      say(crmStatus, stage === 2 ? 'Аванс получен — сделка ушла в работу. Кнопка теперь «Начать заново»' : 'Сделка на этапе «' + STAGES[stage] + '»');
    });
    function resetCrm() { stage = 0; putDeal(); crmStatus.textContent = 'Сделка на этапе «Заявка»'; }

    // Склад
    var left = 5, leftCell = document.getElementById('stockLeft');
    var stockGo = document.getElementById('demoStockGo'), stockStatus = document.getElementById('demoStockStatus');
    function drawStock() {
      leftCell.textContent = left + ' шт.';
      leftCell.classList.toggle('is-low', left <= 2);
      stockGo.textContent = left === 0 ? 'Пополнить склад' : 'Отгрузить 1 кг кофе';
    }
    stockGo.addEventListener('click', function () {
      if (left === 0) { left = 5; say(stockStatus, 'Склад пополнен: 5 шт.'); }
      else { left -= 1; say(stockStatus, left === 0 ? 'Кофе закончился — система напомнит о закупке. Кнопка теперь «Пополнить склад»' : left <= 2 ? 'Осталось ' + left + ' шт. — пора заказать' : 'Отгружено. Остаток ' + left + ' шт.'); }
      drawStock();
    });
    function resetStock() { left = 5; drawStock(); stockStatus.textContent = 'Остаток обновляется сразу'; }

    var resets = [resetBook, resetCrm, resetStock];
  }());

  /* ── Объёмный знак: поворачивается за курсором ── */
  (function sign() {
    var el = document.querySelector('.sign3d'), hero = document.querySelector('.hero');
    if (!el || !hero || reduce.matches || !fine.matches) return;
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function loop() {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      el.style.setProperty('--ry', x.toFixed(2) + 'deg'); el.style.setProperty('--rx', y.toFixed(2) + 'deg');
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(loop) : 0;
    }
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 36; ty = -((e.clientY - r.top) / r.height - 0.5) * 24;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
    el.classList.add('is-live');
  }());

  /* ── Подсветка рамки плитки под курсором ── */
  (function spotlight() {
    if (!fine.matches) return;
    [].forEach.call(document.querySelectorAll('.tile'), function (t) {
      t.addEventListener('pointermove', function (e) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }());

  /* ── Калькулятор проекта ── */
  (function calc() {
    var P = window.ADV_PRICES, box = document.getElementById('calc');
    if (!P || !box) return;
    var bases = document.getElementById('calcBases'), adds = document.getElementById('calcAddons');
    var price = document.getElementById('calcPrice'), term = document.getElementById('calcTerm');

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
    function option(type, item, extra) {
      return '<label class="opt"><input type="' + type + '" name="' + (type === 'radio' ? 'base' : 'addon') + '" value="' + item.id + '">' +
        '<span class="opt__body"><b>' + item.name + '</b>' + (extra ? '<small>' + extra + '</small>' : '') +
        '<span class="opt__price">' + (type === 'radio' ? range(item.from, item.to) : '+' + range(item.from, item.to)) + '</span></span></label>';
    }
    price.classList.add('is-empty');
    bases.innerHTML = P.bases.map(function (b) { return option('radio', b, b.note); }).join('');
    adds.innerHTML = P.addons.map(function (a) { return option('checkbox', a); }).join('');

    function picked() {
      var b = box.querySelector('input[name=base]:checked');
      return { base: b && P.bases.filter(function (x) { return x.id === b.value; })[0],
               adds: [].map.call(box.querySelectorAll('input[name=addon]:checked'), function (c) { return P.addons.filter(function (x) { return x.id === c.value; })[0]; }) };
    }
    function update() {
      var s = picked();
      price.classList.toggle('is-empty', !s.base);
      if (!s.base) { price.textContent = 'Выберите, что делаем'; term.textContent = ''; return null; }
      var all = [s.base].concat(s.adds), sum = function (k) { return all.reduce(function (t, x) { return t + x[k]; }, 0); };
      var res = { names: all.map(function (x) { return x.name; }), price: range(sum('from'), sum('to')), term: weeks(sum('wFrom'), sum('wTo')), base: s.base.id };
      price.textContent = res.price; term.textContent = 'Срок: ' + res.term;
      return res;
    }
    box.addEventListener('change', update);

    document.getElementById('calcSend').addEventListener('click', function () {
      var r = update();
      if (!r) { price.textContent = 'Сначала выберите, что делаем'; box.querySelector('input[name=base]').focus(); return; }
      var task = document.getElementById('fTask'), line = 'Расчёт с сайта: ' + r.names.join(' + ') + '. Ориентир ' + r.price + ', ' + r.term + '.';
      task.value = (line + '\n' + task.value.replace(/^Расчёт с сайта:.*\n?/, '')).trim();
      var kind = /^(platform|system)$/.test(r.base) ? 'Веб-платформа' : 'Сайт или лендинг';
      var radio = document.querySelector('#briefForm input[name=kind][value="' + kind + '"]');
      if (radio) radio.checked = true;
      document.getElementById('calcAdded').textContent = 'Расчёт добавлен в заявку: ' + r.names.join(' + ') + ', ' + r.price + '. Осталось имя и контакт.';
      document.getElementById('fName').focus();
    });
  }());
}());
