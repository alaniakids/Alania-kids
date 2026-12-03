/* ===========================================
   ALANIA KIDS — работа админки
   Файл: js/admin.js
   =========================================== */
(function () {
  'use strict';

  /* ---------- НАСТРОЙКИ ---------- */
  var PRODUCTS_FILE = 'js/products.js';   // файл с товарами
  var PHOTOS_DIR = 'images/products';     // папка для новых фото
  var PHOTO_MAX = 1200;                   // максимальная сторона фото, px
  var PHOTO_QUALITY = 0.82;               // качество JPEG

  var CAT_NAMES = {
    girls: 'Девочки', boys: 'Мальчики', baby: 'Малыши', outerwear: 'Верхняя одежда',
    dresses: 'Платья', sets: 'Костюмы', shoes: 'Обувь', accessories: 'Аксессуары'
  };

  /* ---------- ПОМОЩНИКИ ---------- */
  function $(id) { return document.getElementById(id); }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(n) { return Number(n || 0).toLocaleString('ru-RU') + ' ₽'; }

  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function loading(on, text) {
    var el = $('loading');
    var label = el ? el.querySelector('div:last-child') : null;
    if (label) label.textContent = text || 'Загрузка…';
    if (el) el.classList.toggle('hidden', !on);
  }

  // текст ⇄ base64 с поддержкой русских букв
  function toB64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function fromB64(b64) { return decodeURIComponent(escape(atob(b64.replace(/\s/g, '')))); }

  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* ---------- СОСТОЯНИЕ ---------- */
  var auth = JSON.parse(localStorage.getItem('alania_admin') || 'null');
  var products = [];
  var dirty = false;
  var draft = null;      // товар, который сейчас редактируется
  var draftIsNew = false;

  function setDirty(v) {
    dirty = v;
    $('unsaved-badge').classList.toggle('hidden', !v);
    $('publish-btn').disabled = !v;
  }

  window.addEventListener('beforeunload', function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- GITHUB ---------- */
  async function api(path, method, body) {
    var res = await fetch('https://api.github.com/repos/' + auth.owner + '/' + auth.repo + path, {
      method: method || 'GET',
      headers: {
        'Authorization': 'Bearer ' + auth.token,
        'Accept': 'application/vnd.github+json'
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });
    if (res.status === 404 && (!method || method === 'GET')) return null;
    if (!res.ok) {
      var msg = 'Ошибка GitHub (' + res.status + ')';
      if (res.status === 401) msg = 'Неверный или просроченный ключ доступа';
      if (res.status === 403) msg = 'У ключа нет прав на запись (нужно Contents: Read and write)';
      if (res.status === 409) msg = 'Файл изменился на сервере. Обновите страницу и повторите';
      throw new Error(msg);
    }
    return res.status === 204 ? null : res.json();
  }

  async function getFile(path) {
    return api('/contents/' + path + '?t=' + Date.now());
  }

  async function putFile(path, b64, message) {
    var old = await getFile(path);
    return api('/contents/' + path, 'PUT', {
      message: message,
      content: b64,
      sha: old ? old.sha : undefined
    });
  }

  /* ---------- ВХОД ---------- */
  $('login-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    auth = {
      owner: $('gh-owner').value.trim(),
      repo: $('gh-repo').value.trim(),
      token: $('gh-token').value.trim()
    };
    $('login-error').classList.add('hidden');
    loading(true, 'Проверяем доступ…');
    try {
      var repo = await api('');
      if (!repo) throw new Error('Хранилище не найдено. Проверьте имя пользователя и название');
      if (repo.permissions && !repo.permissions.push) throw new Error('У ключа нет прав на запись');
      localStorage.setItem('alania_admin', JSON.stringify(auth));
      await startApp();
    } catch (err) {
      auth = null;
      $('login-error').textContent = err.message;
      $('login-error').classList.remove('hidden');
    }
    loading(false);
  });

  $('logout-btn').addEventListener('click', function () {
    if (dirty && !confirm('Есть несохранённые изменения. Всё равно выйти?')) return;
    localStorage.removeItem('alania_admin');
    setDirty(false);
    location.reload();
  });

  async function startApp() {
    loading(true, 'Загружаем товары…');
    var file = await getFile(PRODUCTS_FILE);
    if (!file) throw new Error('Не найден файл ' + PRODUCTS_FILE);
    var code = fromB64(file.content);
    var fakeWindow = {};
    new Function('window', code)(fakeWindow);
    products = fakeWindow.ALANIA_PRODUCTS || [];
    $('login-screen').classList.add('hidden');
    $('admin-screen').classList.remove('hidden');
    setDirty(false);
    renderList();
    loading(false);
  }

  /* ---------- СПИСОК ТОВАРОВ ---------- */
  function totalStock(p) {
    return (p.sizes || []).reduce(function (s, x) { return s + (+x.stock || 0); }, 0);
  }

  function renderList() {
    var q = $('search').value.trim().toLowerCase();
    var list = products.filter(function (p) {
      return !q || (p.title || '').toLowerCase().indexOf(q) !== -1;
    });
    $('product-list').innerHTML = list.map(function (p) {
      var tags = '';
      if (p.oldPrice && p.oldPrice > p.price) tags += '<span class="tag tag-sale">Скидка</span>';
      if (p.isNew) tags += '<span class="tag tag-new">Новинка</span>';
      if (!totalStock(p)) tags += '<span class="tag tag-out">Нет в наличии</span>';
      var cats = (p.cats || []).map(function (c) { return CAT_NAMES[c] || c; }).join(', ');
      return '<div class="item" data-edit="' + esc(p.id) + '">' +
        '<img src="' + esc((p.photos || [])[0] || '') + '" alt="">' +
        '<div class="item__info">' +
          '<div class="item__title">' + esc(p.title) + '</div>' +
          '<div class="item__price">' + money(p.price) +
            (p.oldPrice && p.oldPrice > p.price ? '<s>' + money(p.oldPrice) + '</s>' : '') + '</div>' +
          '<div class="item__meta">' + tags + esc(cats) + ' · остаток: ' + totalStock(p) + ' шт.</div>' +
        '</div>' +
      '</div>';
    }).join('');

    $('list-empty').classList.toggle('hidden', list.length > 0);
  }

  $('search').addEventListener('input', renderList);
  $('product-list').addEventListener('click', function (e) {
    var item = e.target.closest('[data-edit]');
    if (item) openEditor(item.getAttribute('data-edit'));
  });
  $('add-product').addEventListener('click', function () { openEditor(null); });

  /* ---------- РЕДАКТОР ---------- */
  function openEditor(id) {
    var p = id ? products.filter(function (x) { return x.id === id; })[0] : null;
    draftIsNew = !p;
    draft = p ? JSON.parse(JSON.stringify(p)) : {
      id: newId(), title: '', price: 0, oldPrice: null, isNew: true,
      cats: [], photos: [], sizes: [{ size: '', stock: 1 }],
      colors: [], details: {}, description: ''
    };
    $('editor-title').textContent = draftIsNew ? 'Новый товар' : 'Редактирование';
    $('delete-product').classList.toggle('hidden', draftIsNew);
    $('f-title').value = draft.title || '';
    $('f-price').value = draft.price || '';
    $('f-oldprice').value = draft.oldPrice || '';
    $('f-isnew').checked = !!draft.isNew;
    $('f-description').value = draft.description || '';
    document.querySelectorAll('#f-cats input').forEach(function (c) {
      c.checked = (draft.cats || []).indexOf(c.value) !== -1;
    });
    renderPhotos();
    renderSizes(draft.sizes || []);
    renderColors(draft.colors || []);
    renderDetails(Object.keys(draft.details || {}).map(function (k) { return [k, draft.details[k]]; }));

    $('editor-modal').classList.remove('hidden');
    $('editor-modal').scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }

  function closeEditor() {
    $('editor-modal').classList.add('hidden');
    document.body.style.overflow = '';
    draft = null;
  }

  $('editor-modal').addEventListener('click', function (e) {
    if (e.target === $('editor-modal') || e.target.closest('[data-close]')) closeEditor();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && draft) closeEditor();
  });

  /* ----- фото ----- */
  function renderPhotos() {
    var box = $('photos-list');
    var uploadLabel = box.querySelector('label.upload');
    var cards = (draft.photos || []).map(function (src, idx) {
      return '<div class="photo">' +
        '<img src="' + esc(src) + '" alt="">' +
        (idx === 0 ? '<span class="photo__first">Главное</span>' : '') +
        '<div class="photo__btns">' +
          '<button type="button" data-photo-move="' + idx + ',-1" title="Влево">←</button>' +
          '<button type="button" data-photo-move="' + idx + ',1" title="Вправо">→</button>' +
          '<button type="button" data-photo-del="' + idx + '" title="Удалить">✕</button>' +
        '</div>' +
      '</div>';
    }).join('');
    box.innerHTML = cards;
    box.appendChild(uploadLabel);
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var w = img.width;
          var h = img.height;
          if (w > PHOTO_MAX || h > PHOTO_MAX) {
            if (w >= h) { h = Math.round(h * PHOTO_MAX / w); w = PHOTO_MAX; }
            else { w = Math.round(w * PHOTO_MAX / h); h = PHOTO_MAX; }
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  $('photo-input').addEventListener('change', async function () {
    var files = [].slice.call(this.files || []);
    this.value = '';
    if (!files.length || !draft) return;
    loading(true, 'Обрабатываем фото…');
    try {
      for (var i = 0; i < files.length; i++) {
        var dataUrl = await compressImage(files[i]);
        draft.photos.push(dataUrl);
      }
      renderPhotos();
    } catch (err) {
      toast('Не удалось обработать фото');
    }
    loading(false);
  });

  $('photos-list').addEventListener('click', function (e) {
    if (!draft) return;
    var delBtn = e.target.closest('[data-photo-del]');
    if (delBtn) {
      var idx = parseInt(delBtn.getAttribute('data-photo-del'), 10);
      draft.photos.splice(idx, 1);
      renderPhotos();
      return;
    }
    var moveBtn = e.target.closest('[data-photo-move]');
    if (moveBtn) {
      var parts = moveBtn.getAttribute('data-photo-move').split(',');
      var from = parseInt(parts[0], 10);
      var to = from + parseInt(parts[1], 10);
      if (to < 0 || to >= draft.photos.length) return;
      var tmp = draft.photos[from];
      draft.photos[from] = draft.photos[to];
      draft.photos[to] = tmp;
      renderPhotos();
    }
  });

  /* ----- строки: размеры, цвета, характеристики ----- */
  function rowHTML(inner) {
    return '<div class="row">' + inner +
      '<button type="button" class="btn btn-icon" data-remove-row title="Удалить строку">✕</button>' +
    '</div>';
  }

  function sizeRowHTML(size, stock) {
    return rowHTML(
      '<input type="text" class="s-size" value="' + esc(size) + '" placeholder="Размер (например, 98-104)">' +
      '<input type="number" class="s-stock" min="0" step="1" value="' + esc(stock == null ? 0 : stock) + '" placeholder="Остаток">'
    );
  }

  function colorRowHTML(name, hex) {
    return rowHTML(
      '<input type="text" class="c-name" value="' + esc(name) + '" placeholder="Название цвета">' +
      '<input type="color" class="c-hex" value="' + esc(hex || '#2F6B5E') + '">'
    );
  }

  function detailRowHTML(key, val) {
    return rowHTML(
      '<input type="text" class="d-key" value="' + esc(key) + '" placeholder="Характеристика (например, Состав)">' +
      '<input type="text" class="d-val" value="' + esc(val) + '" placeholder="Значение (например, 100% хлопок)">'
    );
  }

  function renderSizes(list) {
    $('sizes-list').innerHTML = list.map(function (s) {
      return sizeRowHTML(s.size, s.stock);
    }).join('');
  }

  function renderColors(list) {
    $('colors-list').innerHTML = list.map(function (c) {
      return colorRowHTML(c.name, c.hex);
    }).join('');
  }

  function renderDetails(list) {
    $('details-list').innerHTML = list.map(function (d) {
      return detailRowHTML(d[0], d[1]);
    }).join('');
  }

  function readSizes() {
    return [].map.call(document.querySelectorAll('#sizes-list .row'), function (r) {
      return {
        size: r.querySelector('.s-size').value.trim(),
        stock: Math.max(0, parseInt(r.querySelector('.s-stock').value, 10) || 0)
      };
    }).filter(function (s) { return s.size; });
  }

  function readColors() {
    return [].map.call(document.querySelectorAll('#colors-list .row'), function (r) {
      return {
        name: r.querySelector('.c-name').value.trim(),
        hex: r.querySelector('.c-hex').value
      };
    }).filter(function (c) { return c.name; });
  }

  function readDetails() {
    var obj = {};
    document.querySelectorAll('#details-list .row').forEach(function (r) {
      var k = r.querySelector('.d-key').value.trim();
      var v = r.querySelector('.d-val').value.trim();
      if (k && v) obj[k] = v;
    });
    return obj;
  }

  function addRow(boxId, html) {
    $(boxId).insertAdjacentHTML('beforeend', html);
    var inputs = $(boxId).lastElementChild.querySelectorAll('input');
    if (inputs[0]) inputs[0].focus();
  }

  $('add-size').addEventListener('click', function () { addRow('sizes-list', sizeRowHTML('', 1)); });
  $('add-color').addEventListener('click', function () { addRow('colors-list', colorRowHTML('', '#2F6B5E')); });
  $('add-detail').addEventListener('click', function () { addRow('details-list', detailRowHTML('', '')); });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-remove-row]');
    if (btn && btn.closest('.row')) btn.closest('.row').remove();
  });

  /* ----- сохранение товара в списке ----- */
  $('editor-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!draft) return;

    var price = parseInt($('f-price').value, 10) || 0;
    var oldPrice = $('f-oldprice').value ? (parseInt($('f-oldprice').value, 10) || 0) : null;
    var cats = [].filter.call(document.querySelectorAll('#f-cats input'), function (c) {
      return c.checked;
    }).map(function (c) { return c.value; });
    var sizes = readSizes();

    if (!price) { toast('Укажите цену'); return; }
    if (oldPrice && oldPrice <= price) { toast('Старая цена должна быть больше новой'); return; }
    if (!cats.length) { toast('Выберите хотя бы одну категорию'); return; }
    if (!sizes.length) { toast('Добавьте хотя бы один размер'); return; }
    if (!draft.photos.length) { toast('Добавьте хотя бы одно фото'); return; }

    draft.title = $('f-title').value.trim();
    draft.price = price;
    draft.oldPrice = oldPrice || null;
    draft.isNew = $('f-isnew').checked;
    draft.cats = cats;
    draft.sizes = sizes;
    draft.colors = readColors();
    draft.details = readDetails();
    draft.description = $('f-description').value.trim();

    if (draftIsNew) {
      products.unshift(draft);
    } else {
      for (var i = 0; i < products.length; i++) {
        if (products[i].id === draft.id) { products[i] = draft; break; }
      }
    }
    setDirty(true);
    closeEditor();
    renderList();
    toast('Готово. Не забудьте «Опубликовать»');
  });

  $('delete-product').addEventListener('click', function () {
    if (!draft) return;
    if (!confirm('Удалить товар «' + draft.title + '»?')) return;
    var id = draft.id;
    products = products.filter(function (p) { return p.id !== id; });
    setDirty(true);
    closeEditor();
    renderList();
    toast('Товар удалён. Не забудьте «Опубликовать»');
  });

  /* ---------- СОХРАНИТЬ НА САЙТ ---------- */
  $('publish-btn').addEventListener('click', async function () {
    if (!dirty) { toast('Изменений нет'); return; }
    var btn = this;
    btn.disabled = true;
    try {
      // 1. загружаем новые фото
      var pending = [];
      products.forEach(function (p) {
        (p.photos || []).forEach(function (src, i) {
          if (src.indexOf('data:') === 0) pending.push({ p: p, i: i });
        });
      });

      for (var n = 0; n < pending.length; n++) {
        loading(true, 'Загружаем фото ' + (n + 1) + ' из ' + pending.length + '…');
        var item = pending[n];
        var path = PHOTOS_DIR + '/' + item.p.id + '-' + Date.now().toString(36) + n + '.jpg';
        await putFile(path, item.p.photos[item.i].split(',')[1], 'Фото: ' + item.p.title);
        item.p.photos[item.i] = path;
      }

      // 2. сохраняем список товаров
      loading(true, 'Сохраняем товары…');
      var code =
        '/* ===========================================\n' +
        '   ALANIA KIDS — товары\n' +
        '   Файл: ' + PRODUCTS_FILE + '\n' +
        '   Изменяется через админку (admin.html)\n' +
        '   ========================================== */\n' +
        'window.ALANIA_PRODUCTS = ' + JSON.stringify(products, null, 2) + ';\n';
      await putFile(PRODUCTS_FILE, toB64(code), 'Обновление товаров через админку');

      setDirty(false);
      renderList();
      $('status-bar').textContent = 'Сохранено в ' +
        new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) +
        '. На сайте изменения появятся через 1–2 минуты.';
      toast('Сохранено ✅');
    } catch (err) {
      toast(err.message);
      $('status-bar').textContent = 'Не сохранилось: ' + err.message;
    }

    loading(false);
    btn.disabled = dirty;
  });

  /* ---------- ЗАПУСК ---------- */
  if (auth) {
    $('gh-owner').value = auth.owner;
    $('gh-repo').value = auth.repo;
    startApp().catch(function (err) {
      loading(false);
      $('login-error').textContent = err.message;
      $('login-error').classList.remove('hidden');
    });
  }
})();
/* конец файла js/admin.js */
