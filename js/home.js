/* adervis.pro, главная: конструктор «Соберите продукт из блоков» и рентген в кейсах. */
(function () {
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ── Конструктор ── */
  (function builder() {
    var P = window.ADV_PRICES, list = document.getElementById('boardList');
    if (!P || !list) return;
    var baseBox = document.getElementById('baseOpts'), tray = document.getElementById('tray'), board = document.getElementById('board');
    var countEl = document.getElementById('buildCount'), priceEl = document.getElementById('buildPrice'), termEl = document.getElementById('buildTerm');
    var state = { base: P.start.base, addons: P.start.addons.slice() };
    var byId = function (arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; };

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

    // Основа: радиокнопки
    baseBox.innerHTML = P.bases.map(function (b) {
      return '<label class="base"><input type="radio" name="base" value="' + b.id + '"' + (b.id === state.base ? ' checked' : '') + '><span>' + esc(b.short) + '</span></label>';
    }).join('');
    baseBox.addEventListener('change', function (e) { if (e.target.name === 'base') { state.base = e.target.value; draw(); } });

    // Лоток с блоками: кнопки-переключатели
    tray.innerHTML = P.addons.map(function (a) {
      return '<button type="button" class="chip chip--' + a.color + '" data-id="' + a.id + '" aria-pressed="false">' +
        '<span class="chip__icon" aria-hidden="true">' + a.icon + '</span><span class="chip__name"><span class="chip__tick" aria-hidden="true">✓ </span>' + esc(a.name) + '</span>' +
        '<span class="chip__price">+' + range(a.from, a.to) + '</span></button>';
    }).join('');

    function toggle(id, on) {
      var has = state.addons.indexOf(id) >= 0;
      if (on === undefined) on = !has;
      if (on && !has) state.addons.push(id);
      if (!on && has) state.addons.splice(state.addons.indexOf(id), 1);
      var item = byId(P.addons, id);
      draw(on && !has ? id : null, on === has ? '' : (on ? 'Добавлено: ' : 'Убрано: ') + item.name + '.');
    }

    var actionEl = document.getElementById('buildAction');
    function draw(fresh, action) {
      actionEl.textContent = action || '';
      var base = byId(P.bases, state.base), adds = state.addons.map(function (id) { return byId(P.addons, id); });
      list.innerHTML = '<li class="blk blk--base"><span class="blk__name">' + esc(base.name) + '</span><span class="blk__meta">основа · ' + range(base.from, base.to) + '</span></li>' +
        adds.map(function (a) {
          return '<li class="blk blk--' + a.color + (a.id === fresh ? ' is-new' : '') + '"><span class="blk__icon" aria-hidden="true">' + a.icon + '</span>' +
            '<span class="blk__name">' + esc(a.name) + '</span><span class="blk__meta">+' + range(a.from, a.to) + '</span>' +
            '<button type="button" class="blk__x" data-id="' + a.id + '" aria-label="Убрать: ' + esc(a.name) + '">×</button></li>';
        }).join('');
      [].forEach.call(tray.querySelectorAll('.chip'), function (c) { c.setAttribute('aria-pressed', state.addons.indexOf(c.getAttribute('data-id')) >= 0 ? 'true' : 'false'); });
      var all = [base].concat(adds), sum = function (k) { return all.reduce(function (t, x) { return t + x[k]; }, 0); };
      var n = all.length;
      countEl.textContent = 'Собрано ' + n + ' ' + plural(n, 'блок', 'блока', 'блоков');
      priceEl.textContent = range(sum('from'), sum('to'));
      termEl.textContent = 'Срок: ' + weeks(sum('wFrom'), sum('wTo'));
      board.classList.toggle('is-full', adds.length === P.addons.length);
    }

    list.addEventListener('click', function (e) {
      var x = e.target.closest('.blk__x'); if (!x) return;
      var id = x.getAttribute('data-id'), idx = state.addons.indexOf(id);
      toggle(id, false);
      // фокус не теряется: на соседнюю кнопку «убрать» или на блок в лотке
      var xs = list.querySelectorAll('.blk__x');
      (xs[Math.min(idx, xs.length - 1)] || tray.querySelector('[data-id="' + id + '"]')).focus();
    });

    // Нажатие на блок в лотке — добавить/убрать; перетаскивание мышью на доску — добавить
    var drag = null, suppress = false;
    tray.addEventListener('click', function (e) {
      var c = e.target.closest('.chip'); if (!c) return;
      if (suppress) { suppress = false; return; }
      toggle(c.getAttribute('data-id'));
    });
    tray.addEventListener('pointerdown', function (e) {
      var c = e.target.closest('.chip');
      if (!c || e.pointerType === 'touch' || e.button !== 0) return;
      drag = { chip: c, x: e.clientX, y: e.clientY, ghost: null };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (!drag.ghost) {
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 14) return;
        drag.ghost = drag.chip.cloneNode(true);
        drag.ghost.className += ' chip--ghost'; drag.ghost.setAttribute('aria-hidden', 'true'); drag.ghost.inert = true; drag.ghost.tabIndex = -1; drag.ghost.removeAttribute('data-id');
        document.body.appendChild(drag.ghost); drag.chip.classList.add('is-dragging');
      }
      drag.ghost.style.transform = 'translate(' + (e.clientX - 40) + 'px,' + (e.clientY - 24) + 'px) rotate(-4deg)';
      var r = board.getBoundingClientRect();
      board.classList.toggle('is-over', e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom);
    });
    function endDrag(cancel) {
      if (!drag) return;
      if (drag.ghost) {
        if (!cancel && board.classList.contains('is-over')) {
          suppress = true; setTimeout(function () { suppress = false; }, 0);
          toggle(drag.chip.getAttribute('data-id'), true);
        }
        drag.ghost.remove(); drag.chip.classList.remove('is-dragging'); board.classList.remove('is-over');
      }
      drag = null;
    }
    window.addEventListener('pointerup', function () { endDrag(false); });
    window.addEventListener('pointercancel', function () { endDrag(true); });

    draw();
    // живую область включаем после первой отрисовки, чтобы чтец не зачитывал её при загрузке
    document.getElementById('buildResult').setAttribute('aria-live', 'polite');

    // Сборку — в заявку
    document.getElementById('buildSend').addEventListener('click', function () {
      var base = byId(P.bases, state.base), adds = state.addons.map(function (id) { return byId(P.addons, id).name; });
      var names = [base.name].concat(adds).join(' + ');
      var line = 'Сборка с сайта: ' + names + '. Ориентир ' + priceEl.textContent + ', ' + termEl.textContent.replace('Срок: ', '') + '.';
      var task = document.getElementById('fTask');
      task.value = (line + '\n' + task.value.replace(/^Сборка с сайта:.*\n?/, '')).trim();
      var kind = /^(platform|system)$/.test(state.base) ? 'Веб-платформа' : state.addons.indexOf('pwa') >= 0 ? 'Приложение для телефона' : 'Сайт или лендинг';
      var radio = document.querySelector('#briefForm input[name=kind][value="' + kind + '"]');
      if (radio) radio.checked = true;
      var msg = document.getElementById('calcAdded');
      msg.textContent = '';
      requestAnimationFrame(function () { msg.textContent = 'Сборка добавлена в заявку: ' + names + ', ' + priceEl.textContent + '. Тип: ' + kind + '. Осталось имя и контакт.'; });
      document.getElementById('fName').focus();
    });
  }());

  /* ── Рентген: под курсором виден код, кнопкой — показать целиком ── */
  [].forEach.call(document.querySelectorAll('.xray'), function (x) {
    var btn = x.querySelector('.xray__btn'), code = x.querySelector('.xray__code');
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false'); x.classList.toggle('is-on', on);
      code.toggleAttribute('aria-hidden', !on);   // включённый рентген читается и экранным чтецом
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
