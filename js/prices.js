/* Цены калькулятора adervis.pro. Суммы — тысячи рублей, сроки — недели.
   Меняйте цифры здесь: калькулятор на главной пересчитает всё сам. */
window.ADV_PRICES = {
  bases: [
    { id: 'landing',  name: 'Лендинг',                           note: 'одна страница под рекламу или продукт', from: 60,  to: 150,  wFrom: 2, wTo: 3 },
    { id: 'site',     name: 'Сайт компании или каталог',         note: 'до 30 страниц, заявки в Telegram и CRM', from: 150, to: 350,  wFrom: 4, wTo: 6 },
    { id: 'shop',     name: 'Интернет-магазин',                  note: 'каталог, корзина, заказы, доставка',   from: 250, to: 600,  wFrom: 6, wTo: 10 },
    { id: 'platform', name: 'Платформа: запись, бронь, кабинет', note: 'как «Чёрный пистолет»',               from: 300, to: 700,  wFrom: 6, wTo: 10 },
    { id: 'system',   name: 'CRM, склад или учёт',               note: 'под процессы вашей компании',         from: 500, to: 1500, wFrom: 8, wTo: 16 }
  ],
  addons: [
    { id: 'pwa',  name: 'Приложение для телефона',       from: 120, to: 300, wFrom: 2, wTo: 3 },
    { id: 'pay',  name: 'Онлайн-оплата: ЮKassa, СБП',    from: 40,  to: 100, wFrom: 1, wTo: 1 },
    { id: 'int',  name: 'Связка с 1С, МойСклад или CRM', from: 60,  to: 150, wFrom: 1, wTo: 2 },
    { id: 'cab',  name: 'Личный кабинет клиента',        from: 80,  to: 200, wFrom: 1, wTo: 2 },
    { id: 'ai',   name: 'ИИ-помощник',                   from: 80,  to: 200, wFrom: 1, wTo: 2 },
    { id: 'lang', name: 'Второй язык',                   from: 40,  to: 100, wFrom: 1, wTo: 1 }
  ],
  support: 25
};
