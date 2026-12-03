/* ===========================================
   ALANIA KIDS — список товаров
   Файл: js/products.js

   Как устроен товар:
   id          — уникальный код (латиницей, без пробелов)
   title       — название
   cats        — категории: girls, boys, baby, outerwear,
                 dresses, sets, shoes, accessories
   price       — цена сейчас, в рублях
   oldPrice    — старая цена (если есть скидка), иначе null
   isNew       — true, если это новинка
   sizes       — размеры и сколько штук в наличии (0 = нет)
   colors      — цвета: название и код цвета
   photos      — фотографии (ссылки)
   details     — характеристики (состав, сезон и т.д.)
   description — описание

   Скидка и «Новинки» определяются сами:
   есть oldPrice → товар в «Скидках»,
   isNew: true   → товар в «Новинках».
   =========================================== */

/* Временная картинка вместо фото: цветной фон и рисунок */
function placeholderPhoto(emoji, bg) {
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">' +
      '<rect width="300" height="400" fill="' + bg + '"/>' +
      '<text x="150" y="200" font-size="130" text-anchor="middle" dominant-baseline="middle">' + emoji + '</text>' +
      '<text x="150" y="360" font-size="18" font-family="Arial" fill="#2F6B5E" text-anchor="middle" opacity="0.55">фото скоро</text>' +
    '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

window.ALANIA_PRODUCTS = [
  {
    id: 'dress-romashka',
    title: 'Платье «Ромашка» из хлопка',
    cats: ['girls', 'dresses'],
    price: 1890,
    oldPrice: 2490,
    isNew: false,
    sizes: [
      { size: '98', stock: 2 },
      { size: '104', stock: 3 },
      { size: '110', stock: 1 },
      { size: '116', stock: 0 },
      { size: '122', stock: 2 }
    ],
    colors: [
      { name: 'Белый', hex: '#FFFFFF' },
      { name: 'Жёлтый', hex: '#F7D774' }
    ],
    photos: [
      placeholderPhoto('👗', '#FDE3D9'),
      placeholderPhoto('🌼', '#FFF3C9')
    ],
    details: {
      'Состав': '100% хлопок',
      'Сезон': 'Лето',
      'Возраст': '3–7 лет',
      'Страна': 'Россия'
    },
    description: 'Лёгкое платье с цветочным принтом.\nМягкая ткань не колется и хорошо пропускает воздух.\nСтирка при 30 °C.'
  },
  {
    id: 'overall-snezhok',
    title: 'Зимний комбинезон «Снежок»',
    cats: ['baby', 'outerwear'],
    price: 5990,
    oldPrice: null,
    isNew: true,
    sizes: [
      { size: '74', stock: 2 },
      { size: '80', stock: 3 },
      { size: '86', stock: 2 },
      { size: '92', stock: 1 }
    ],
    colors: [
      { name: 'Мятный', hex: '#A8D8C8' },
      { name: 'Бежевый', hex: '#E8D5B9' }
    ],
    photos: [
      placeholderPhoto('⛄', '#E3F0EC')
    ],
    details: {
      'Верх': 'Мембрана, не промокает',
      'Утеплитель': 'Холлофайбер 250 г',
      'Сезон': 'Зима, до −25 °C',
      'Возраст': '6 мес – 2 года',
      'Страна': 'Россия'
    },
    description: 'Тёплый комбинезон с капюшоном и съёмными варежками.\nМолния до самого низа, удобно надевать.'
  },
  {
    id: 'sport-bars',
    title: 'Спортивный костюм «Барс»',
    cats: ['boys', 'sets'],
    price: 2490,
    oldPrice: 3190,
    isNew: false,
    sizes: [
      { size: '110', stock: 2 },
      { size: '116', stock: 2 },
      { size: '122', stock: 3 },
      { size: '128', stock: 1 },
      { size: '134', stock: 0 }
    ],
    colors: [
      { name: 'Серый', hex: '#9A9A9A' },
      { name: 'Тёмно-синий', hex: '#2C3E66' }
    ],
    photos: [
      placeholderPhoto('🐆', '#E6E9F0')
    ],
    details: {
      'Состав': '80% хлопок, 20% полиэстер',
      'Комплект': 'Кофта на молнии и брюки',
      'Сезон': 'Весна–осень',
      'Возраст': '5–9 лет',
      'Страна': 'Турция'
    },
    description: 'Удобный костюм для школы, прогулок и секций.\nТкань с начёсом внутри.'
  },
  {
    id: 'body-set-3',
    title: 'Набор боди для малышей, 3 шт.',
    cats: ['baby'],
    price: 1290,
    oldPrice: null,
    isNew: true,
    sizes: [
      { size: '56', stock: 3 },
      { size: '62', stock: 4 },
      { size: '68', stock: 2 },
      { size: '74', stock: 2 }
    ],
    colors: [
      { name: 'Молочный', hex: '#FFF4E6' }
    ],
    photos: [
      placeholderPhoto('🍼', '#FFF4E6')
    ],
    details: {
      'Состав': '100% хлопок (интерлок)',
      'Застёжка': 'Кнопки снизу',
      'Возраст': '0–9 мес',
      'Страна': 'Узбекистан'
    },
    description: 'Три боди с длинным рукавом.\nШвы наружу, чтобы не натирали нежную кожу.'
  },
  {
    id: 'jacket-veter',
    title: 'Демисезонная куртка «Ветер»',
    cats: ['boys', 'outerwear'],
    price: 3890,
    oldPrice: null,
    isNew: false,
    sizes: [
      { size: '104', stock: 1 },
      { size: '110', stock: 2 },
      { size: '116', stock: 2 },
      { size: '122', stock: 1 }
    ],
    colors: [
      { name: 'Хаки', hex: '#7A8450' },
      { name: 'Синий', hex: '#3B6FB6' }
    ],
    photos: [
      placeholderPhoto('🧥', '#EEF1E3')
    ],
    details: {
      'Верх': 'Ветрозащитная ткань',
      'Утеплитель': 'Синтепон 100 г',
      'Сезон': 'Весна, осень',
      'Возраст': '4–7 лет',
      'Страна': 'Россия'
    },
    description: 'Лёгкая куртка с капюшоном и светоотражающими полосками.'
  },
  {
    id: 'kedy-raduga',
    title: 'Кеды «Радуга»',
    cats: ['girls', 'boys', 'shoes'],
    price: 1590,
    oldPrice: 1990,
    isNew: false,
    sizes: [
      { size: '25', stock: 1 },
      { size: '26', stock: 2 },
      { size: '27', stock: 2 },
      { size: '28', stock: 0 },
      { size: '29', stock: 1 },
      { size: '30', stock: 1 }
    ],
    colors: [
      { name: 'Белый', hex: '#FFFFFF' },
      { name: 'Розовый', hex: '#F4B6C2' }
    ],
    photos: [
      placeholderPhoto('👟', '#F4F0FA')
    ],
    details: {
      'Верх': 'Текстиль',
      'Подошва': 'Резина, не скользит',
      'Застёжка': 'Липучка',
      'Страна': 'Китай'
    },
    description: 'Лёгкие кеды на липучке, ребёнок обуется сам.'
  },
  {
    id: 'hat-pompon',
    title: 'Вязаная шапка с помпоном',
    cats: ['accessories', 'girls', 'boys'],
    price: 690,
    oldPrice: null,
    isNew: true,
    sizes: [
      { size: '48–50', stock: 3 },
      { size: '50–52', stock: 2 },
      { size: '52–54', stock: 2 }
    ],
    colors: [
      { name: 'Коралловый', hex: '#E8735A' },
      { name: 'Серый', hex: '#B5B5B5' },
      { name: 'Зелёный', hex: '#2F6B5E' }
    ],
    photos: [
      placeholderPhoto('🧶', '#FDE3D9')
    ],
    details: {
      'Состав': '50% шерсть, 50% акрил',
      'Подкладка': 'Флис',
      'Сезон': 'Осень, зима',
      'Страна': 'Россия'
    },
    description: 'Тёплая шапка с мягкой подкладкой, не колется.'
  },
  {
    id: 'pajama-stars',
    title: 'Пижама «Звёздочки»',
    cats: ['girls'],
    price: 1490,
    oldPrice: null,
    isNew: false,
    sizes: [
      { size: '98', stock: 2 },
      { size: '104', stock: 2 },
      { size: '110', stock: 0 },
      { size: '116', stock: 1 }
    ],
    colors: [
      { name: 'Лавандовый', hex: '#C9B8E6' }
    ],
    photos: [
      placeholderPhoto('⭐', '#EFE8FA')
    ],
    details: {
      'Состав': '100% хлопок',
      'Комплект': 'Кофта и штаны',
      'Возраст': '3–6 лет',
      'Страна': 'Россия'
    },
    description: 'Мягкая пижама для спокойного сна.'
  }
];
/* конец файла products.js */
