/* adervis.pro: меню, появление блоков, форма заявки. */
document.documentElement.classList.add('js');

/* Мобильное меню: подпись кнопки всегда «Меню», состояние — в aria-expanded.
   Закрывается по Esc, по ссылке, по нажатию вне меню и когда фокус уходит из шапки. */
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav'), head = document.querySelector('.site-header');
  if (!btn || !nav) return;
  var under = [document.getElementById('main'), document.querySelector('.site-footer')].filter(Boolean);
  function cover(on) { if (getComputedStyle(btn).display === 'none') on = false; under.forEach(function (el) { el.inert = on; }); }
  function close(back) {
    if (!nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); cover(false);
    if (back) btn.focus();
  }
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false'); cover(open);
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) close(true); });
  // страница под меню закрыта от чтецов (inert), поэтому Tab с последнего элемента шапки сначала закрывает меню — фокус уходит в страницу
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || e.shiftKey || !nav.classList.contains('is-open') || !head) return;
    var all = head.querySelectorAll('a[href], button');
    if (document.activeElement === all[all.length - 1]) close(false);
  });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target) && !btn.contains(e.target)) close(false); });
  (head || nav).addEventListener('focusout', function (e) { if (e.relatedTarget && !(head || nav).contains(e.relatedTarget)) close(false); });
}());

/* Текущий раздел главной подсвечивается в меню (aria-current="location"). Раздел без своего пункта может указать его в data-nav. */
(function () {
  if (!/^\/(index\.html)?$/.test(location.pathname) || !('IntersectionObserver' in window)) return;
  var links = {};
  [].forEach.call(document.querySelectorAll('#nav > a[href^="/#"]'), function (a) { links[a.getAttribute('href').slice(2)] = a; });
  var secs = [].slice.call(document.querySelectorAll('main section'));
  var seen = [], cur;
  function set(key) {
    if (key === cur) return; cur = key;
    Object.keys(links).forEach(function (k) { if (k === key) links[k].setAttribute('aria-current', 'location'); else links[k].removeAttribute('aria-current'); });
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); if (!e.isIntersecting && i >= 0) seen.splice(i, 1); });
    var s = secs.filter(function (x) { return seen.indexOf(x) >= 0; })[0];
    var key = s ? (s.getAttribute('data-nav') || s.id) : '';
    set(links[key] ? key : '');
  }, { rootMargin: '-30% 0px -65% 0px' });   // раздел считается текущим, когда пересекает полосу на трети высоты окна
  secs.forEach(function (x) { io.observe(x); });
}());

/* Кнопка «Наверх»: видна после 2,5 экрана прокрутки. После нажатия фокус уходит на логотип в шапке. */
(function () {
  var b = document.getElementById('toTop');
  if (!b) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)'), tick = false;
  function upd() { tick = false; var show = window.scrollY > innerHeight * 2.5; if (b.hidden === show) b.hidden = !show; }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
  b.addEventListener('click', function (e) {
    window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
    var logo = document.querySelector('.site-header .brandname'); if (logo) logo.focus({ preventScroll: true });   // фокус не остаётся на спрятанной кнопке
  });
}());

/* Последний открытый кейс — чтобы заявка с главной знала, после какого кейса пришёл человек */
(function () {
  var m = location.pathname.match(/^\/cases\/([a-z0-9-]+)\/?$/);
  if (!m) return;
  try { sessionStorage.setItem('adv_case', JSON.stringify({ slug: m[1], name: ((document.querySelector('.crumbs [aria-current]') || {}).textContent || m[1]).trim() })); } catch (e) {}
}());

/* Появление блоков при прокрутке (при «уменьшить движение» стили анимацию не включают) */
(function () {
  var els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { io.observe(el); });
}());

/* Форма заявки: основной канал — прокси в Telegram студии, копия — в Hub ADERVIS.
   Если с сайта отправить не вышло — спокойный запасной блок: Telegram, копирование текста, почта. */
(function () {
  var form = document.getElementById('briefForm');
  if (!form) return;
  var LEAD = 'https://adervis-lead-proxy.adervis-digital.workers.dev/';
  var HUB = 'https://mlsmybtspqqpsvbukbcj.supabase.co/functions/v1/site-lead';
  var status = document.getElementById('briefStatus'), btn = form.querySelector('button[type=submit]');
  var alt = document.getElementById('briefAlt'), altTg = document.getElementById('altTg'), altMail = document.getElementById('altMail');
  var altCopy = document.getElementById('altCopy'), altCopied = document.getElementById('altCopied');
  var sending = false, fallback = false;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var goal = function (g) { try { if (window.ym && window.YM_ID) window.ym(window.YM_ID, 'reachGoal', g); } catch (e) {} };

  /* Проверка полей: каждая возвращает текст ошибки или пустую строку */
  var RULES = {
    name: function () { return form.elements.name.value.trim().length < 2 ? 'Напишите, как к вам обращаться.' : ''; },
    contact: function () {
      var c = form.elements.contact.value.trim(), digits = c.replace(/\D/g, '');
      return digits.length >= 10 || /^@?[A-Za-z0-9_]{4,}$/.test(c) || /@.+\./.test(c) ? '' : 'Укажите телефон, ник в Telegram (например, @name) или почту.';
    },
    agree: function () { return form.elements.agree.checked ? '' : 'Без согласия на обработку данных мы не можем принять заявку.'; }
  };
  function setErr(name, msg) {
    var f = form.elements[name], box = document.getElementById(name + 'Err');
    if (f && f.setAttribute) f.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  }
  function check() {
    var first = null;
    ['name', 'contact', 'agree'].forEach(function (k) { var msg = RULES[k](); setErr(k, msg); if (msg && !first) first = form.elements[k]; });
    if (first) first.focus();
    return !first;
  }
  // ошибка поля перепроверяется, пока человек его исправляет
  function recheck(e) {
    var k = e.target && e.target.name;
    if (RULES[k] && e.target.getAttribute('aria-invalid') === 'true') setErr(k, RULES[k]());
    if (fallback) fillAlt();
  }
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);

  function caseLine() {
    var slug = '', name = '';
    try {
      slug = new URLSearchParams(location.search).get('from') || '';
      if (!/^[a-z0-9-]{2,40}$/.test(slug)) slug = '';
      if (slug) { var a = document.querySelector('a[href="/cases/' + slug + '/"]'); name = a ? a.textContent.trim() : slug; }
      else { var last = JSON.parse(sessionStorage.getItem('adv_case') || 'null'); if (last && last.slug) { slug = last.slug; name = 'смотрел(а) ' + last.name; } }
    } catch (e) {}
    return slug ? 'Кейс: ' + name + ' (adervis.pro/cases/' + slug + '/)' : '';
  }
  function source() {
    var lines = ['———', 'Сайт: adervis.pro', 'Страница: ' + (location.pathname || '/')], c = caseLine();
    if (c) lines.push(c);
    try {
      var q = new URLSearchParams(location.search), utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].filter(function (k) { return q.get(k); }).map(function (k) { return k.replace('utm_', '') + '=' + q.get(k); });
      if (utm.length) lines.push('UTM · ' + utm.join(' · '));
      if (document.referrer) lines.push('Переход с: ' + document.referrer);
    } catch (e) {}
    return lines.join('\n');
  }
  function message() {
    var kind = (form.querySelector('input[name=kind]:checked') || {}).value || 'не выбрано';
    return '<b>Заявка с adervis.pro</b>\n'
      + 'Имя: ' + esc(form.elements.name.value.trim()) + '\n'
      + 'Контакт: ' + esc(form.elements.contact.value.trim()) + '\n'
      + 'Что нужно: ' + esc(kind) + '\n'
      + (form.elements.task.value.trim() ? 'Задача: ' + esc(form.elements.task.value.trim()) + '\n' : '')
      + '\n' + esc(source());
  }
  function plain() { return message().replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }

  /* Запасной блок: ссылки всегда с текущим текстом заявки */
  function fillAlt() {
    var t = plain();
    altTg.href = 'https://t.me/adervis_manager?text=' + encodeURIComponent(t);
    altMail.href = 'mailto:adervis.digital@gmail.com?subject=' + encodeURIComponent('Заявка с adervis.pro') + '&body=' + encodeURIComponent(t);
  }
  function showAlt() {
    fillAlt();
    if (fallback) {   // повторный сбой — не объявлять ошибку заново: короткая подсказка и фокус на способы отправки
      altCopied.textContent = '';
      setTimeout(function () { altCopied.textContent = 'С сайта снова не ушло — выберите способ ниже.'; }, 50);
      altTg.focus(); return;
    }
    fallback = true; altCopied.textContent = '';
    status.className = 'form__status is-alt';
    status.textContent = 'С сайта заявка не ушла. Отправьте её удобным способом — текст уже готов.';
    alt.hidden = false;
    btn.classList.replace('btn--gold', 'btn--ghost');   // главной становится кнопка Telegram
  }
  altTg.addEventListener('click', function () { goal('brief_fallback_tg'); });
  altMail.addEventListener('click', function () { goal('brief_fallback_mail'); });
  altCopy.addEventListener('click', function () {
    var t = plain();
    function done(ok) {
      altCopied.textContent = '';
      setTimeout(function () { altCopied.textContent = ok ? 'Скопировано. Вставьте текст в мессенджер или письмо.' : 'Не получилось скопировать. Отправьте заявку в Telegram или на почту.'; }, 50);
      if (ok) goal('brief_fallback_copy');
    }
    function legacy() {
      var ta = document.createElement('textarea'), ok = false, back = document.activeElement;
      ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); if (back && back.focus) back.focus();
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { done(true); }, legacy);
    else legacy();
  });

  function busy(on) {
    sending = on;
    if (on) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    if (form.elements.website && form.elements.website.value) return;   // ловушка для роботов
    if (!check()) return;
    var text = message();
    busy(true);
    if (!fallback) { status.className = 'form__status'; status.textContent = 'Отправляем…'; }
    try { fetch(HUB, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text }) }).catch(function () {}); } catch (e2) {}
    fetch(LEAD, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text }) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error('lead');
        form.reset(); fallback = false; alt.hidden = true; altCopied.textContent = ''; btn.classList.replace('btn--ghost', 'btn--gold');
        var ca = document.getElementById('calcAdded'); if (ca) ca.textContent = '';
        ['name', 'contact', 'agree'].forEach(function (k) { setErr(k, ''); });
        status.className = 'form__status is-ok';
        status.textContent = 'Заявка отправлена. Ответим в рабочее время в течение дня.';
        goal('brief_sent');
      })
      .catch(function () { showAlt(); goal('brief_error'); })   // введённое не стирается
      .then(function () { busy(false); });
  });
}());
