/* Цены конструктора adervis.pro. Суммы — тысячи рублей, сроки — недели.
   Меняйте цифры здесь: конструктор на главной пересчитает всё сам.
   Если меняете цены — поправьте и ответы в разделе «Вопросы» (src/index.html). */
window.ADV_PRICES = {
  bases: [
    { id: 'landing',  name: 'Лендинг',                    short: 'Лендинг',     note: 'одна страница под рекламу или продукт',    from: 60,  to: 150,  wFrom: 2, wTo: 3 },
    { id: 'site',     name: 'Сайт компании',              short: 'Сайт',        note: 'до 30 страниц, заявки в Telegram и CRM',   from: 150, to: 350,  wFrom: 4, wTo: 6 },
    { id: 'shop',     name: 'Интернет-магазин',           short: 'Магазин',     note: 'каталог, корзина, заказы, доставка',       from: 250, to: 600,  wFrom: 6, wTo: 10 },
    { id: 'platform', name: 'Платформа: запись и бронь',  short: 'Платформа',   note: 'как «Чёрный пистолет»',                    from: 300, to: 700,  wFrom: 6, wTo: 10 },
    { id: 'system',   name: 'CRM, склад или учёт',        short: 'CRM и учёт',  note: 'под процессы вашей компании',              from: 500, to: 1500, wFrom: 8, wTo: 16 }
  ],
  addons: [
    { id: 'pwa',  name: 'Приложение для телефона', icon: '▯', color: 'yellow', from: 120, to: 300, wFrom: 2, wTo: 3 },
    { id: 'pay',  name: 'Оплата СБП и картой',     icon: '₽', color: 'mint',   from: 40,  to: 100, wFrom: 1, wTo: 1 },
    { id: 'cab',  name: 'Личный кабинет',          icon: '◉', color: 'pink',   from: 80,  to: 200, wFrom: 1, wTo: 2 },
    { id: 'int',  name: 'Связка с CRM или складом', icon: '⇄', color: 'lilac',  from: 60,  to: 150, wFrom: 1, wTo: 2 },
    { id: 'ai',   name: 'ИИ-помощник',             icon: '✦', color: 'sky',    from: 80,  to: 200, wFrom: 1, wTo: 2 },
    { id: 'lang', name: 'Второй язык',             icon: 'Aa', color: 'orange', from: 40,  to: 100, wFrom: 1, wTo: 1 }
  ],
  start: { base: 'site', addons: ['pay', 'cab'] },
  support: 25
};
