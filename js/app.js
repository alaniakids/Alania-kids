/* ===========================================
   ALANIA KIDS — работа сайта
   Файл: js/app.js
   =========================================== */
(function () {
  'use strict';

  /* ---------- НАСТРОЙКИ МАГАЗИНА ---------- */
  var SHOP = {
    whatsapp: '79890388543',
    phone: '+79284977870',
    address: 'г. Владикавказ, ул. Весенняя, 7/10'
  };

  var CAT_NAMES = {
    all: 'Каталог',
    sale: '🔥 Скидки',
    'new': '✨ Новинки',
    girls: 'Девочки',
    boys: 'Мальчики',
    baby: 'Малыши',
    outerwear: 'Верхняя одежда',
    dresses: 'Платья',
    sets: 'Костюмы',
    shoes: 'Обувь',
    accessories: 'Аксессуары'
  };

  var PRODUCTS = window.ALANIA_PRODUCTS || [];

  /* ---------- ПОМОЩНИКИ ---------- */
  function $(id) { return document.getElementById(id); }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(n) {
    return Number(n || 0).toLocaleString('ru-RU') + ' ₽';
  }

  function load(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function findProduct(id) {
    for (var i = 0; i < PRODUCTS.length; i++) {
      if (PRODUCTS[i].id === id) return PRODUCTS[i];
    }
    return null;
  }

  function discount(p) {
    if (!p.oldPrice || p.oldPrice <= p.price) return 0;
    return Math.round((1 - p.price / p.oldPrice) * 100);
  }

  function stockOf(p, size) {
    for (var i = 0; i < (p.sizes || []).length; i++) {
      if (p.sizes[i].size === size) return p.sizes[i].stock;
    }
    return 0;
  }

  function inStock(p) {
    return (p.sizes || []).some(function (s) { return s.stock > 0; });
  }

  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function ensureDrawerOverlay() {
    var ov = $('drawer-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'drawer-overlay';
      ov.className = 'drawer-overlay';
      document.body.appendChild(ov);
    }
    return ov;
  }

  /* ---------- СОСТОЯНИЕ ---------- */
  var cart = load('alania_cart', []);       // [{id, size, color, qty}]
  var favs = load('alania_favs', []);       // [id, id...]
  var reviews = load('alania_reviews', []); // [{name, text, stars, date}]
  var currentCat = 'all';
  var drawerMode = 'cart';                  // 'cart' или 'favs'

  // убираем из корзины товары, которых уже нет в каталоге
  cart = cart.filter(function (c) { return findProduct(c.id); });

  function saveCart() { save('alania_cart', cart); updateCounters(); }
  function saveFavs() { save('alania_favs', favs); updateCounters(); }

  function updateCounters() {
    var qty = cart.reduce(function (s, c) { return s + c.qty; }, 0);
    setBadge($('cart-count'), qty);
    setBadge($('fav-count'), favs.length);
  }

  function setBadge(el, n) {
    if (!el) return;
    el.setAttribute('data-count', n);
    el.textContent = n > 0 ? n : '';
    el.style.display = n > 0 ? '' : 'none';
  }

  function isFav(id) { return favs.indexOf(id) !== -1; }

  function toggleFav(id) {
    if (isFav(id)) {
      favs = favs.filter(function (f) { return f !== id; });
      toast('Убрано из избранного');
    } else {
      favs.push(id);
      toast('Добавлено в избранное ❤️');
    }
    saveFavs();
    renderProducts();
    if (drawerMode === 'favs' && $('cart-drawer').classList.contains('open')) renderDrawer();
  }

  /* ---------- КАТАЛОГ ---------- */
  function filtered() {
    return PRODUCTS.filter(function (p) {
      if (currentCat === 'all') return true;
      if (currentCat === 'sale') return discount(p) > 0;
      if (currentCat === 'new') return !!p.isNew;
      return (p.cats || []).indexOf(currentCat) !== -1;
    });
  }

  function cardHTML(p) {
    var d = discount(p);
    var badges = '';
    if (d) badges += '<span class="badge badge-sale">−' + d + '%</span>';
    if (p.isNew) badges += '<span class="badge badge-new">Новинка</span>';
    if (!inStock(p)) badges += '<span class="badge badge-out">Нет в наличии</span>';

    return '' +
      '<article class="product-card" data-open="' + esc(p.id) + '">' +
        '<div class="product-photo">' +
          '<img src="' + esc((p.photos || [])[0] || '') + '" alt="' + esc(p.title) + '" loading="lazy">' +
          '<div class="product-badges">' + badges + '</div>' +
          '<button class="fav-btn' + (isFav(p.id) ? ' active' : '') + '" data-fav="' + esc(p.id) + '" aria-label="В избранное">' +
            '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="product-info">' +
          '<div class="product-price">' +
            '<span class="price' + (d ? ' price-sale' : '') + '">' + money(p.price) + '</span>' +
            (d ? '<span class="old-price">' + money(p.oldPrice) + '</span>' : '') +
          '</div>' +
          '<h3 class="product-title">' + esc(p.title) + '</h3>' +
        '</div>' +
      '</article>';
  }

  function renderProducts() {
    var list = filtered();
    $('catalog-title').textContent = CAT_NAMES[currentCat] || 'Каталог';
    $('products').innerHTML = list.map(cardHTML).join('');
    $('products-empty').classList.toggle('hidden', list.length > 0);
  }

  $('categories').addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    document.querySelectorAll('#categories .chip').forEach(function (c) {
      c.classList.toggle('active', c === chip);
    });
    currentCat = chip.getAttribute('data-cat');
    renderProducts();
    $('catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('products').addEventListener('click', function (e) {
    var fav = e.target.closest('[data-fav]');
    if (fav) {
      e.stopPropagation();
      toggleFav(fav.getAttribute('data-fav'));
      return;
    }
    var card = e.target.closest('[data-open]');
    if (card) openProduct(card.getAttribute('data-open'));
  });

  /* ---------- ОКНА (МОДАЛКИ) ---------- */
  function openModal(id) {
    var m = $(id);
    if (!m) return;
    m.classList.remove('hidden');
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(m) {
    if (!m) return;
    m.classList.remove('open');
    m.classList.add('hidden');
    m.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.open') && !$('cart-drawer').classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  document.querySelectorAll('.modal').forEach(function (m) {
    m.addEventListener('click', function (e) {
      if (e.target === m || e.target.closest('[data-close]')) closeModal(m);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.modal.open').forEach(closeModal);
    closeDrawer();
  });

  /* ---------- ОКНО ТОВАРА ---------- */
  var sel = { id: null, size: null, color: null, photo: 0 };

  function openProduct(id) {
    var p = findProduct(id);
    if (!p) return;
    sel = {
      id: id,
      size: null,
      color: (p.colors && p.colors.length === 1) ? p.colors[0].name : null,
      photo: 0
    };
    renderProductModal();
    openModal('product-modal');
  }

  function renderProductModal() {
    var p = findProduct(sel.id);
    if (!p) return;
    var d = discount(p);
    var photos = p.photos || [];

    var thumbs = photos.length > 1 ? '<div class="gallery-thumbs">' + photos.map(function (src, i) {
      return '<button class="thumb' + (i === sel.photo ? ' active' : '') + '" data-photo="' + i + '">' +
        '<img src="' + esc(src) + '" alt=""></button>';
    }).join('') + '</div>' : '';

    var sizes = (p.sizes || []).map(function (s) {
      var off = s.stock <= 0;
      return '<button class="size-btn' + (sel.size === s.size ? ' active' : '') + (off ? ' disabled' : '') + '"' +
        (off ? ' disabled' : '') + ' data-size="' + esc(s.size) + '">' + esc(s.size) + '</button>';
    }).join('');

    var colors = (p.colors || []).map(function (c) {
      return '<button class="color-btn' + (sel.color === c.name ? ' active' : '') + '" data-color="' + esc(c.name) + '"' +
        ' title="' + esc(c.name) + '" style="background:' + esc(c.hex) + '"></button>';
    }).join('');

    var details = Object.keys(p.details || {}).map(function (k) {
      return '<tr><td>' + esc(k) + '</td><td>' + esc(p.details[k]) + '</td></tr>';
    }).join('');

    var stockNote = '';
    if (sel.size) {
      var st = stockOf(p, sel.size);
      stockNote = st <= 2 ? '<p class="stock-note">Осталось: ' + st + ' шт.</p>' : '';
    }

    var box = $('product-modal-body') || $('product-modal-content');
    box.innerHTML = '' +
      '<button class="modal__close" data-close aria-label="Закрыть">✕</button>' +
      '<div class="gallery">' +
        '<img class="gallery-main" src="' + esc(photos[sel.photo] || '') + '" alt="' + esc(p.title) + '">' +
        thumbs +
      '</div>' +
      '<div class="modal__body">' +
        '<h3 class="modal__title" id="modal-title">' + esc(p.title) + '</h3>' +
        '<div class="product-price" style="margin:8px 0 16px">' +
          '<span class="price' + (d ? ' price-sale' : '') + '" style="font-size:24px">' + money(p.price) + '</span>' +
          (d ? '<span class="old-price">' + money(p.oldPrice) + '</span><span class="badge badge-sale">−' + d + '%</span>' : '') +
        '</div>' +
        (colors ? '<div class="field"><label>Цвет' + (sel.color ? ': <b>' + esc(sel.color) + '</b>' : '') + '</label><div class="colors">' + colors + '</div></div>' : '') +
        '<div class="field"><label>Размер</label><div class="sizes">' + sizes + '</div>' + stockNote + '</div>' +
        '<div class="modal-actions" style="display:flex;gap:10px;margin:16px 0">' +
          (inStock(p)
            ? '<button class="btn" style="flex:1" id="add-to-cart">В корзину</button>'
            : '<button class="btn" style="flex:1" disabled>Нет в наличии</button>') +
          '<button class="btn btn-outline" id="modal-fav" aria-label="В избранное">' + (isFav(p.id) ? '❤️' : '🤍') + '</button>' +
        '</div>' +
        (details ? '<table class="details">' + details + '</table>' : '') +
        (p.description ? '<p class="description">' + esc(p.description).replace(/\n/g, '<br>') + '</p>' : '') +
      '</div>';
  }

  var productBox = $('product-modal-body') || $('product-modal-content');
  productBox.addEventListener('click', function (e) {
    var p = findProduct(sel.id);
    if (!p) return;
    var t;
    if ((t = e.target.closest('[data-photo]'))) {
      sel.photo = +t.getAttribute('data-photo');
      renderProductModal();
    } else if ((t = e.target.closest('[data-size]'))) {
      if (t.disabled) return;
      sel.size = t.getAttribute('data-size');
      renderProductModal();
    } else if ((t = e.target.closest('[data-color]'))) {
      sel.color = t.getAttribute('data-color');
      renderProductModal();
    } else if (e.target.closest('#modal-fav')) {
      toggleFav(p.id);
      renderProductModal();
    } else if (e.target.closest('#add-to-cart')) {
      if (!sel.size) { toast('Выберите размер'); return; }
      if (p.colors && p.colors.length > 1 && !sel.color) { toast('Выберите цвет'); return; }
      var maxStock = stockOf(p, sel.size);
      var existing = null;
      for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === p.id && cart[i].size === sel.size && cart[i].color === sel.color) {
          existing = cart[i];
          break;
        }
      }
      var nextQty = (existing ? existing.qty : 0) + 1;
      if (nextQty > maxStock) {
        toast('Больше нет в наличии (' + maxStock + ' шт.)');
        return;
      }
      if (existing) {
        existing.qty = nextQty;
      } else {
        cart.push({ id: p.id, size: sel.size, color: sel.color, qty: 1 });
      }
      saveCart();
      closeModal($('product-modal'));
      toast('Добавлено в корзину 🛍');
    }
  });

  /* ---------- КОРЗИНА И ИЗБРАННОЕ ---------- */
  function cartTotals() {
    var total = 0;
    var count = 0;
    cart.forEach(function (c) {
      var p = findProduct(c.id);
      if (!p) return;
      total += p.price * c.qty;
      count += c.qty;
    });
    return { total: total, count: count };
  }

  function renderDrawer() {
    var drawer = $('cart-drawer');
    var titleEl = drawer.querySelector('.drawer__header h3');
    var bodyEl = $('cart-items');
    var footerEl = drawer.querySelector('.drawer__footer');

    if (drawerMode === 'favs') {
      if (titleEl) titleEl.textContent = 'Избранное';
      if (footerEl) footerEl.style.display = 'none';
      if (!favs.length) {
        bodyEl.innerHTML = '<div class="empty"><div class="empty-icon">🤍</div><p>В избранном пока пусто</p></div>';
        return;
      }
      bodyEl.innerHTML = favs.map(function (id) {
        var p = findProduct(id);
        if (!p) return '';
        return '' +
          '<div class="drawer-item">' +
            '<img src="' + esc((p.photos || [])[0] || '') + '" alt="' + esc(p.title) + '">' +
            '<div class="drawer-item__info">' +
              '<div class="drawer-item__title" data-open-fav="' + esc(p.id) + '">' + esc(p.title) + '</div>' +
              '<div class="drawer-item__price">' + money(p.price) + '</div>' +
              '<div class="drawer-item__actions">' +
                '<button class="btn btn-outline btn-sm" data-open-fav="' + esc(p.id) + '">Открыть</button>' +
                '<button class="btn btn-outline btn-sm" data-unfav="' + esc(p.id) + '">Убрать</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      }).join('');
      return;
    }

    if (titleEl) titleEl.textContent = 'Корзина';
    if (footerEl) footerEl.style.display = '';

    if (!cart.length) {
      bodyEl.innerHTML = '<div class="empty"><div class="empty-icon">🛍</div><p>Корзина пока пуста</p></div>';
      if ($('cart-total')) $('cart-total').textContent = money(0);
      return;
    }

    bodyEl.innerHTML = cart.map(function (c, idx) {
      var p = findProduct(c.id);
      if (!p) return '';
      return '' +
        '<div class="drawer-item">' +
          '<img src="' + esc((p.photos || [])[0] || '') + '" alt="' + esc(p.title) + '">' +
          '<div class="drawer-item__info">' +
            '<div class="drawer-item__title">' + esc(p.title) + '</div>' +
            '<div class="drawer-item__meta">Размер: ' + esc(c.size) + (c.color ? ', цвет: ' + esc(c.color) : '') + '</div>' +
            '<div class="drawer-item__price">' + money(p.price * c.qty) + '</div>' +
            '<div class="qty-box">' +
              '<button type="button" data-minus="' + idx + '" aria-label="Уменьшить">−</button>' +
              '<span>' + c.qty + '</span>' +
              '<button type="button" data-plus="' + idx + '" aria-label="Увеличить">+</button>' +
              '<button type="button" class="remove-btn" data-remove="' + idx + '" aria-label="Удалить">✕</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }).join('');

    if ($('cart-total')) $('cart-total').textContent = money(cartTotals().total);
  }

  $('cart-items').addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-plus]'))) {
      var idxPlus = +t.getAttribute('data-plus');
      var itemPlus = cart[idxPlus];
      if (!itemPlus) return;
      var pPlus = findProduct(itemPlus.id);
      var maxPlus = pPlus ? stockOf(pPlus, itemPlus.size) : 99;
      if (itemPlus.qty + 1 > maxPlus) {
        toast('Больше нет в наличии (' + maxPlus + ' шт.)');
        return;
      }
      itemPlus.qty++;
    } else if ((t = e.target.closest('[data-minus]'))) {
      var idxMinus = +t.getAttribute('data-minus');
      var itemMinus = cart[idxMinus];
      if (!itemMinus) return;
      if (itemMinus.qty > 1) itemMinus.qty--;
      else cart.splice(idxMinus, 1);
    } else if ((t = e.target.closest('[data-remove]'))) {
      cart.splice(+t.getAttribute('data-remove'), 1);
    } else if ((t = e.target.closest('[data-unfav]'))) {
      toggleFav(t.getAttribute('data-unfav'));
      return;
    } else if ((t = e.target.closest('[data-open-fav]'))) {
      closeDrawer();
      openProduct(t.getAttribute('data-open-fav'));
      return;
    } else {
      return;
    }
    saveCart();
    renderDrawer();
  });

  function openDrawer(mode) {
    drawerMode = mode;
    renderDrawer();
    $('cart-drawer').classList.add('open');
    ensureDrawerOverlay().classList.add('open');
    $('cart-drawer').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    $('cart-drawer').classList.remove('open');
    ensureDrawerOverlay().classList.remove('open');
    $('cart-drawer').setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.open')) document.body.style.overflow = '';
  }

  $('open-cart').addEventListener('click', function () { openDrawer('cart'); });
  $('open-favorites').addEventListener('click', function () { openDrawer('favs'); });
  if ($('close-drawer')) $('close-drawer').addEventListener('click', closeDrawer);
  if ($('close-cart')) $('close-cart').addEventListener('click', closeDrawer);
  ensureDrawerOverlay().addEventListener('click', closeDrawer);

  /* ---------- ОФОРМЛЕНИЕ ЗАКАЗА ---------- */
  function ensureCheckoutForm() {
    var box = $('checkout-modal-body');
    if (!box) return null;
    var form = $('checkout-form');
    if (!form) {
      box.innerHTML = '' +
        '<button class="modal__close" data-close aria-label="Закрыть">✕</button>' +
        '<h3 id="checkout-modal-title">Оформление заказа</h3>' +
        '<form id="checkout-form">' +
          '<div class="field"><label>Ваше имя</label><input type="text" name="name" required placeholder="Например, Мадина"></div>' +
          '<div class="field"><label>Телефон</label><input type="tel" name="phone" required placeholder="+7 928 ..."></div>' +
          '<div class="field"><label>Способ получения</label>' +
            '<select name="delivery">' +
              '<option value="Самовывоз (' + esc(SHOP.address) + ')">Самовывоз (' + esc(SHOP.address) + ')</option>' +
              '<option value="Доставка по Владикавказу">Доставка по Владикавказу</option>' +
              '<option value="Доставка по России">Доставка по России</option>' +
            '</select>' +
          '</div>' +
          '<div class="field"><label>Адрес доставки</label><input type="text" name="address" placeholder="Улица, дом, квартира"></div>' +
          '<div class="field"><label>Комментарий</label><textarea name="comment" rows="2" placeholder="Пожелания к заказу"></textarea></div>' +
          '<p style="margin:12px 0">Итого к оплате: <strong id="checkout-total">0 ₽</strong></p>' +
          '<button type="submit" class="btn btn-primary btn-block">Отправить в WhatsApp</button>' +
        '</form>';
      form = $('checkout-form');
    }
    return form;
  }

  var checkoutBtn = $('checkout-btn') || $('open-checkout');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function () {
      if (!cart.length) { toast('Корзина пуста'); return; }
      ensureCheckoutForm();
      if ($('checkout-total')) $('checkout-total').textContent = money(cartTotals().total);
      closeDrawer();
      openModal('checkout-modal');
    });
  }

  ensureCheckoutForm();
  if ($('checkout-form')) {
    $('checkout-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var name = f.name.value.trim();
      var phone = f.phone.value.trim();
      var delivery = f.delivery.value;
      var address = f.address.value.trim();
      var comment = f.comment.value.trim();

      if (phone.replace(/\D/g, '').length < 10) { toast('Проверьте номер телефона'); return; }
      if (delivery.indexOf('Доставка') === 0 && !address) { toast('Укажите адрес доставки'); return; }

      var lines = cart.map(function (c, i) {
        var p = findProduct(c.id);
        return (i + 1) + '. ' + p.title +
          '\n   Размер: ' + c.size + (c.color ? ', цвет: ' + c.color : '') +
          '\n   ' + c.qty + ' шт. × ' + money(p.price) + ' = ' + money(p.price * c.qty);
      });

      var text =
        '🛍 Новый заказ с сайта Alania Kids\n\n' +
        lines.join('\n\n') +
        '\n\n💰 Итого: ' + money(cartTotals().total) +
        '\n\n👤 Имя: ' + name +
        '\n📞 Телефон: ' + phone +
        '\n🚚 Получение: ' + delivery +
        (address ? '\n📍 Адрес: ' + address : '') +
        (comment ? '\n💬 Комментарий: ' + comment : '');

      window.open('https://wa.me/' + SHOP.whatsapp + '?text=' + encodeURIComponent(text), '_blank');

      cart = [];
      saveCart();
      f.reset();
      closeModal($('checkout-modal'));
      toast('Спасибо! Отправьте сообщение в WhatsApp ✅');
    });
  }

  /* ---------- ОТЗЫВЫ ---------- */
  var reviewStars = 5;

  function ensureReviewForm() {
    var box = $('review-modal-body');
    if (!box) return null;
    var form = $('review-form');
    if (!form) {
      box.innerHTML = '' +
        '<button class="modal__close" data-close aria-label="Закрыть">✕</button>' +
        '<h3 id="review-modal-title">Ваш отзыв</h3>' +
        '<form id="review-form">' +
          '<div class="field"><label>Ваше имя</label><input type="text" name="name" required placeholder="Например, Зарема"></div>' +
          '<div class="field"><label>Оценка</label>' +
            '<div class="star-input" id="star-input">' +
              '<button type="button" data-star="1">★</button>' +
              '<button type="button" data-star="2">★</button>' +
              '<button type="button" data-star="3">★</button>' +
              '<button type="button" data-star="4">★</button>' +
              '<button type="button" data-star="5">★</button>' +
            '</div>' +
          '</div>' +
          '<div class="field"><label>Отзыв</label><textarea name="text" rows="3" required placeholder="Поделитесь впечатлением о заказе"></textarea></div>' +
          '<button type="submit" class="btn btn-primary btn-block">Опубликовать</button>' +
        '</form>';
      form = $('review-form');
    }
    return form;
  }

  function starsHTML(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆';
    return '<span class="stars">' + s + '</span>';
  }

  function renderReviews() {
    var box = $('reviews');
    if (!box) return;
    if (!reviews.length) {
      box.innerHTML = '<div class="empty"><div class="empty-icon">💬</div><p>Отзывов пока нет. Будьте первым!</p></div>';
      return;
    }
    box.innerHTML = reviews.slice().reverse().map(function (r) {
      return '' +
        '<article class="review-card">' +
          '<div class="review-top">' +
            '<b>' + esc(r.name) + '</b>' +
            starsHTML(r.stars) +
          '</div>' +
          '<p class="review-text">' + esc(r.text) + '</p>' +
          '<div class="review-date">' + esc(r.date) + '</div>' +
        '</article>';
    }).join('');
  }

  function paintStars() {
    document.querySelectorAll('#star-input button').forEach(function (b) {
      b.classList.toggle('active', +b.getAttribute('data-star') <= reviewStars);
    });
  }

  ensureReviewForm();
  if ($('star-input')) {
    $('star-input').addEventListener('click', function (e) {
      var b = e.target.closest('[data-star]');
      if (!b) return;
      reviewStars = +b.getAttribute('data-star');
      paintStars();
    });
  }

  $('open-review').addEventListener('click', function () {
    ensureReviewForm();
    reviewStars = 5;
    paintStars();
    openModal('review-modal');
  });

  if ($('review-form')) {
    $('review-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      reviews.push({
        name: f.name.value.trim(),
        text: f.text.value.trim(),
        stars: reviewStars,
        date: new Date().toLocaleDateString('ru-RU')
      });
      save('alania_reviews', reviews);
      renderReviews();
      f.reset();
      closeModal($('review-modal'));
      toast('Спасибо за отзыв! 💚');
    });
  }

  /* ---------- ЛИЧНЫЙ КАБИНЕТ (Этап 2) ---------- */
  $('open-account').addEventListener('click', function () {
    toast('Личный кабинет скоро появится');
  });

  /* ---------- КНОПКА СВЯЗИ ---------- */
  $('contact-fab').addEventListener('click', function (e) {
    e.stopPropagation();
    $('contact-menu').classList.toggle('open');
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('#contact-menu') && !e.target.closest('#contact-fab')) {
      $('contact-menu').classList.remove('open');
    }
  });

  if ($('contact-address')) {
    $('contact-address').addEventListener('click', function () {
      $('contact-menu').classList.remove('open');
    });
  }

  /* ---------- ЗАПУСК ---------- */
  if ($('year')) $('year').textContent = new Date().getFullYear();
  updateCounters();
  renderProducts();
  renderReviews();
})();
/* конец файла app.js */
