/* adervis.pro: меню, появление блоков, форма заявки. */
document.documentElement.classList.add('js');

/* Мобильное меню */
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Открыть меню'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Открыть меню'); btn.focus(); } });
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

/* Форма заявки: основной канал — прокси в Telegram студии, копия — в Hub ADERVIS */
(function () {
  var form = document.getElementById('briefForm');
  if (!form) return;
  var LEAD = 'https://adervis-lead-proxy.adervis-digital.workers.dev/';
  var HUB = 'https://mlsmybtspqqpsvbukbcj.supabase.co/functions/v1/site-lead';
  var status = document.getElementById('briefStatus'), btn = form.querySelector('button[type=submit]');
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  function setErr(name, msg) {
    var f = form.elements[name], box = document.getElementById(name + 'Err');
    if (f && f.setAttribute && f.type !== 'radio') f.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  }
  function check() {
    var ok = true, first = null;
    var name = form.elements.name.value.trim(), contact = form.elements.contact.value.trim();
    setErr('name', ''); setErr('contact', ''); setErr('agree', '');
    if (name.length < 2) { setErr('name', 'Напишите, как к вам обращаться.'); ok = false; first = first || form.elements.name; }
    var digits = contact.replace(/\D/g, '');
    if (!(digits.length >= 10 || /^@?[A-Za-z0-9_]{4,}$/.test(contact) || /@.+\./.test(contact))) {
      setErr('contact', 'Укажите телефон, ник в Telegram (например, @name) или почту.'); ok = false; first = first || form.elements.contact;
    }
    if (!form.elements.agree.checked) { setErr('agree', 'Без согласия на обработку данных мы не можем принять заявку.'); ok = false; first = first || form.elements.agree; }
    if (first) first.focus();
    return ok;
  }
  function source() {
    var lines = ['———', 'Сайт: adervis.pro', 'Страница: ' + (location.pathname || '/')];
    try {
      var q = new URLSearchParams(location.search), utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].filter(function (k) { return q.get(k); }).map(function (k) { return k.replace('utm_', '') + '=' + q.get(k); });
      if (utm.length) lines.push('UTM · ' + utm.join(' · '));
      if (document.referrer) lines.push('Переход с: ' + document.referrer);
    } catch (e) {}
    return lines.join('\n');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.elements.website && form.elements.website.value) return;   // ловушка для роботов
    if (!check()) return;
    var kind = (form.querySelector('input[name=kind]:checked') || {}).value || 'не выбрано';
    var text = '<b>Заявка с adervis.pro</b>\n'
      + 'Имя: ' + esc(form.elements.name.value.trim()) + '\n'
      + 'Контакт: ' + esc(form.elements.contact.value.trim()) + '\n'
      + 'Что нужно: ' + esc(kind) + '\n'
      + (form.elements.task.value.trim() ? 'Задача: ' + esc(form.elements.task.value.trim()) + '\n' : '')
      + '\n' + esc(source());
    btn.disabled = true; status.className = 'form__status'; status.textContent = 'Отправляем…';
    try { fetch(HUB, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text }) }).catch(function () {}); } catch (e2) {}
    fetch(LEAD, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text }) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error('lead');
        form.reset(); status.className = 'form__status is-ok';
        status.textContent = 'Заявка отправлена. Ответим в рабочее время в течение дня.';
        try { if (window.ym && window.YM_ID) window.ym(window.YM_ID, 'reachGoal', 'brief_sent'); } catch (e3) {}
      })
      .catch(function () {
        // заявка не теряется: тот же текст уходит в Telegram или почту одним нажатием
        var plain = text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        var tg = 'https://t.me/adervis_manager?text=' + encodeURIComponent(plain);
        var mail = 'mailto:adervis.digital@gmail.com?subject=' + encodeURIComponent('Заявка с adervis.pro') + '&body=' + encodeURIComponent(plain);
        status.className = 'form__status is-err';
        status.innerHTML = 'Не получилось отправить с сайта. Отправьте ту же заявку одним нажатием: <a href="' + tg + '">в Telegram</a> или <a href="' + mail + '">на почту</a>. Или позвоните: <a href="tel:+79223018880">+7 922 301-88-80</a>.';
      })
      .then(function () { btn.disabled = false; });
  });
}());
