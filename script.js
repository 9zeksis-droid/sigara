/* ============================================================
   ПРАВКА (v3): единые данные каталога и фонов, звук и тосты.
   Один источник правды для обоих режимов + версионированный
   ключ localStorage.
   ============================================================ */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'ember-studio-v2'; // версия схемы состояния
  var SCHEMA_VERSION = 2;

  // Единая структура продуктов:
  // { id, category: 'pack'|'lighter'|'pod'|'liquid'|'disposable', mode: 'cig'|'ecig',
  //   name, price, meta, ...доп. поля (desc, flavors, volumeMl, fillMl, lighterType, aliases, stub) }
  var PRODUCTS = [
    {
      id: 'marlboro-red', category: 'pack', mode: 'cig', name: 'Marlboro Red',
      price: 190, meta: 'Крепкие · красная пачка', brand: 'Marlboro',
      desc: 'Плотный вкус, красно-белый шеврон и крепкий табак.',
      aliases: ['марлборо', 'мальборо', 'марльборо', 'marlboro', 'red', 'красная', 'крепкие']
    },
    {
      id: 'camel-filters', category: 'pack', mode: 'cig', name: 'Camel Filters',
      price: 180, meta: 'Мягкие · бежевая пачка', brand: 'Camel',
      desc: 'Мягкий вкус с лёгкой сладостью и верблюдом на пачке.',
      aliases: ['camel', 'кэмел', 'кемел', 'верблюд', 'бежевая', 'мягкие']
    },
    {
      id: 'chapman-brown', category: 'pack', mode: 'cig', name: 'Chapman Brown',
      price: 170, meta: 'Браун · тёмный табак', brand: 'Chapman',
      desc: 'Тёмный табак и винтажная графика в коричнево-золотой гамме.',
      aliases: ['чапман', 'chapman', 'браун', 'brown', 'коричневая', 'тёмная']
    },
    {
      id: 'chesterfield-aroma', category: 'pack', mode: 'cig', name: 'Chesterfield Aroma Brown',
      price: 165, meta: 'Арома · коричневая пачка', brand: 'Chesterfield',
      desc: 'Ароматизированный табак, кремовая пачка и золотая фольга.',
      aliases: ['честерфилд', 'chesterfield', 'арома', 'aroma', 'браун']
    },
    {
      id: 'metal', category: 'lighter', mode: 'cig', name: 'Железная зажигалка',
      price: 250, meta: 'Металл · классика', lighterType: 'metal',
      desc: 'Матовая сталь, надёжное колесо и ровное пламя.',
      aliases: ['металл', 'железная', 'сталь', 'metal']
    },
    {
      id: 'plastic', category: 'lighter', mode: 'cig', name: 'Пластиковая зажигалка',
      price: 90, meta: '5 цветов · пластик', lighterType: 'plastic',
      desc: 'Лёгкий корпус и пять цветов на выбор.',
      aliases: ['пластик', 'пластиковая', 'цветная', 'plastic']
    },
    {
      id: 'last-manner', category: 'lighter', mode: 'cig', name: 'Last Manner',
      price: 320, meta: 'Бензиновая · окопная', lighterType: 'petrol',
      desc: 'Бензиновая зажигалка с крупным объёмным пламенем.',
      aliases: ['last manner', 'ласт манер', 'окопная', 'бензиновая', 'petrol']
    },
    {
      id: 'zippo-jd', category: 'lighter', mode: 'cig', name: "Zippo Jack Daniel's",
      price: 1490, meta: 'Бензиновая · латунь', lighterType: 'petrol',
      desc: 'Латунный корпус, гравировка Jack Daniel’s и бензиновое пламя.',
      aliases: ['зиппо', 'zippo', 'jack', 'jack daniels', 'джек', 'дэниелс', 'бензиновая', 'латунь']
    },
    {
      id: 'xros-5', category: 'pod', mode: 'ecig', name: 'XROS 5',
      price: 2990, meta: 'Vaporesso · под-система',
      desc: 'Голубой корпус с волнистой текстурой, тёмный картридж, съёмная дрипка и вертикальный LED-индикатор.',
      aliases: ['xros', 'xros 5', 'xros5', 'вапорессо', 'vaporesso', 'голубой', 'синий', 'подик', 'pod']
    },
    {
      id: 'evil-nun-watermelon-strawberry', category: 'liquid', mode: 'ecig',
      name: 'Злая Монашка — Арбуз Земляника',
      price: 650, meta: 'Жидкость · 30 мл · арбуз и земляника',
      desc: 'Тёмный флакон-капельница с чёрной крышкой; сочный арбуз и спелая земляника.',
      flavors: ['Арбуз', 'Земляника'],
      volumeMl: 30, fillMl: 6, // объём флакона и расход на одну заправку (5 заправок)
      aliases: ['арбуз малина', 'арбуз', 'земляника', 'малина', 'монашка', 'злая монашка', 'evil nun', 'watermelon', 'strawberry', 'жижа', 'жидкость'],
      aliasNote: 'арбуз малина'
    },
    {
      id: 'disposable-soon', category: 'disposable', mode: 'ecig', name: 'Одноразки',
      price: null, meta: 'Скоро · готовые устройства', stub: true,
      desc: 'Раздел готовится: вкусы, затяжки и заряд появятся позже.',
      aliases: ['одноразка', 'одноразки', 'disposable', 'одноразовые', 'скоро']
    }
  ];

  // Пять цветов пластиковой зажигалки (используются в поиске, старте и сцене)
  var PLASTIC_COLORS = [
    { id: 'red', name: 'Красный', hex: '#d93a3a' },
    { id: 'yellow', name: 'Жёлтый', hex: '#e2b93b' },
    { id: 'green', name: 'Зелёный', hex: '#3ea56a' },
    { id: 'black', name: 'Чёрный', hex: '#2a2a2d' },
    { id: 'white', name: 'Белый', hex: '#e8e7e3' }
  ];

  // Готовые атмосферные фоны: id, название, CSS-градиент для превью,
  // класс/переменные акцента. Визуал задаётся в style.css по body[data-bg].
  var BACKGROUNDS = [
    {
      id: 'graphite', name: 'Тёмный графит', desc: 'Глубокий уголь, мягкий тёплый свет',
      className: 'bg-graphite', accent: '#d9b86a', accentRgb: '217,184,106',
      swatch: 'radial-gradient(circle at 28% 22%, #34363e 0%, #16171b 46%, #0b0c0f 100%), linear-gradient(135deg, #d9b86a33, transparent 60%)'
    },
    {
      id: 'neon', name: 'Неон', desc: 'Тёмный фиолет и мягкое неоновое свечение',
      className: 'bg-neon', accent: '#ff8bdc', accentRgb: '255,139,220',
      swatch: 'radial-gradient(circle at 24% 24%, #ff5cd266 0%, transparent 46%), radial-gradient(circle at 78% 72%, #46dcff59 0%, transparent 50%), linear-gradient(135deg, #170a2e 0%, #0b0616 100%)'
    },
    {
      id: 'night-city', name: 'Ночной город', desc: 'Размытые огни и синие сумерки',
      className: 'bg-night-city', accent: '#8fd0ff', accentRgb: '143,208,255',
      swatch: 'radial-gradient(circle at 24% 30%, #ffc06e 0 9%, transparent 12%), radial-gradient(circle at 66% 26%, #ff6eaa 0 7%, transparent 10%), radial-gradient(circle at 74% 72%, #6ee1ff 0 8%, transparent 11%), linear-gradient(160deg, #102a50 0%, #050a16 72%)'
    },
    {
      id: 'warm-lounge', name: 'Тёплый лаунж', desc: 'Дерево, янтарь и мягкий свет лампы',
      className: 'bg-warm-lounge', accent: '#f2b866', accentRgb: '242,184,102',
      swatch: 'radial-gradient(ellipse at 72% 24%, #ffce8c66 0%, transparent 58%), repeating-linear-gradient(92deg, #3c1c0c 0 7px, #2a1208 7px 12px), linear-gradient(180deg, #3f1f0f 0%, #100906 100%)'
    },
    {
      id: 'mist', name: 'Дымчатый градиент', desc: 'Минималистичная прохладная дымка',
      className: 'bg-mist', accent: '#b3cde4', accentRgb: '179,205,228',
      swatch: 'radial-gradient(ellipse at 30% 26%, #dcebfa2e 0%, transparent 64%), radial-gradient(ellipse at 72% 68%, #96b8d62e 0%, transparent 66%), linear-gradient(145deg, #233240 0%, #0b1016 74%)'
    }
  ];

  function normalize(value) {
    return String(value == null ? '' : value).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }
  function getProduct(id) {
    if (!id) return null;
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }
  function productsByCategory(category) {
    return PRODUCTS.filter(function (p) { return p.category === category; });
  }
  function productsForMode(mode) {
    return PRODUCTS.filter(function (p) { return p.mode === mode; });
  }
  function backgroundById(id) {
    for (var i = 0; i < BACKGROUNDS.length; i++) if (BACKGROUNDS[i].id === id) return BACKGROUNDS[i];
    return BACKGROUNDS[0];
  }
  function formatPrice(price) {
    if (price == null) return 'Скоро';
    return String(price).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  global.EmberData = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    PRODUCTS: PRODUCTS,
    PLASTIC_COLORS: PLASTIC_COLORS,
    BACKGROUNDS: BACKGROUNDS,
    normalize: normalize,
    getProduct: getProduct,
    productsByCategory: productsByCategory,
    productsForMode: productsForMode,
    backgroundById: backgroundById,
    formatPrice: formatPrice,
    escapeHtml: escapeHtml
  };

  /* ---- Звук: единое состояние mute (синхронизируется с ключом ember-muted,
     который читают cig-sound.js и vape-sound.js) ---- */
  var muted = false;
  try { muted = localStorage.getItem('ember-muted') === '1'; } catch (e) {}
  var subs = [];
  function notifyAudio(silent) {
    subs.forEach(function (fn) { try { fn(muted, !!silent); } catch (e) {} });
  }
  global.EmberAudio = {
    isMuted: function () { return muted; },
    setMuted: function (value, opts) {
      var next = !!value;
      try { localStorage.setItem('ember-muted', next ? '1' : '0'); } catch (e) {}
      if (next === muted) return;
      muted = next;
      notifyAudio(opts && opts.silent);
    },
    onChange: function (fn) { if (typeof fn === 'function') subs.push(fn); }
  };

  /* ---- Общий тост (элемент #pod-toast используется в обоих режимах) ---- */
  var toastEl = document.getElementById('pod-toast');
  var toastTimer = null;
  function hideToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (!toastEl) return;
    toastEl.hidden = true;
    toastEl.classList.remove('is-visible');
  }
  function toast(text, tone, duration) {
    if (!toastEl) return;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    toastEl.textContent = text;
    toastEl.className = 'pod-toast' + (tone ? ' is-' + tone : '');
    toastEl.setAttribute('role', tone === 'refusal' ? 'alert' : 'status');
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    toastTimer = setTimeout(hideToast, duration || 2600);
  }
  global.EmberUI = { toast: toast, hideToast: hideToast, escapeHtml: escapeHtml };
})(window);

(function () {
  var stage = document.getElementById('stage');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  var mover = document.getElementById('cigarette-mover');
  var cigarette = document.getElementById('cigarette');
  var paper = document.getElementById('cig-paper');
  var paperSeam = document.getElementById('cig-paper-seam');
  var paperHighlight = document.getElementById('cig-paper-highlight');
  var paperClipRect = document.getElementById('paperClipRect');
  var cigShadow = document.getElementById('cig-shadow');
  var cigFilterRect = document.getElementById('cig-filter-rect');
  var cigFilterBand = document.getElementById('cig-filter-band');
  var cigFilterLine = document.getElementById('cig-filter-line');
  var cigFilterDots = document.getElementById('cig-filter-dots');
  var cigFilterHi = document.getElementById('cig-filter-hi');
  var cigFilterSh = document.getElementById('cig-filter-sh');
  var cigFilterBrand = document.getElementById('cig-filter-brand');
  var cigAsh = document.getElementById('cig-ash');
  var cigAshLine = document.getElementById('cig-ash-line');
  var tip = document.getElementById('cig-tip');
  var smoke = document.getElementById('smoke');
  var glow = document.getElementById('glow');
  var emberGlow = document.getElementById('ember-glow');
  var emberCore = document.getElementById('ember-core');
  var emberCrack = document.getElementById('ember-crack');
  var pack = document.getElementById('pack');
  var packMarlboro = document.getElementById('pack-marlboro');
  var packCamel = document.getElementById('pack-camel');
  var packChapman = document.getElementById('pack-chapman');
  var packChesterfield = document.getElementById('pack-chesterfield');
  var counterValue = document.getElementById('counter-value');
  var buyPack = document.getElementById('buy-pack');
  var searchToggle = document.getElementById('search-toggle');
  var soundToggle = document.getElementById('sound-toggle');
  var searchDropdown = document.getElementById('search-dropdown');
  var searchResults = document.getElementById('search-results');
  var searchTabs = Array.prototype.slice.call(document.querySelectorAll('.search-tab'));
  var lighterBodyFill = document.getElementById('lighter-body-fill');
  var lighterBodySheen = document.getElementById('lighter-body-sheen');
  var lighterLidFill = document.getElementById('lighter-lid-fill');
  var lighterLidSheen = document.getElementById('lighter-lid-sheen');
  var lighterTopFill = document.getElementById('lighter-top-fill');
  var lighterMetalTexture = document.getElementById('lighter-metal-texture');
  var lighterPlasticDetails = document.getElementById('lighter-plastic-details');
  var lighterUnit = document.getElementById('lighter');
  var lighterLastManner = document.getElementById('lighter-last-manner');
  var lighterZippo = document.getElementById('lighter-zippo');

  var LIGHTER_MS = 4600;
  var BURN_DELAY = 1400;
  // ПРАВКА (v4): реалистичное горение. PASSIVE_BURN_MS — время пассивного тления без затяжек
  // (90–180 с); затяжка ускоряет расход только на время удержания (до 1 + PUFF_BURN_BOOST раз).
  var PASSIVE_BURN_MS = 120000;
  var PUFF_BURN_BOOST = 2.6;
  var PUFF_MAX_MS = 2400;
  var PUFF_COOLDOWN_MS = 160;
  var EMBER_SAG_FLOOR = 0.58;   // насколько может «просесть» уголёк без затяжек (не гаснет)
  var EMBER_SAG_MS = 26000;     // постоянная времени остывания уголька
  var EMBER_SAG_DELAY_MS = 2500;
  var RESIDUAL_TAIL_MS = 1400;  // остаточный шлейф дыма после отпускания затяжки
  var BURN_CONFIG_MIN_MS = 1500;
  var BURN_CONFIG_MAX_MS = 600000;
  var burnCfg = {
    passiveMs: PASSIVE_BURN_MS,
    puffBoost: PUFF_BURN_BOOST,
    puffMaxMs: PUFF_MAX_MS,
    cooldownMs: PUFF_COOLDOWN_MS,
    sagFloor: EMBER_SAG_FLOOR,
    sagMs: EMBER_SAG_MS,
    sagDelayMs: EMBER_SAG_DELAY_MS,
    residualMs: RESIDUAL_TAIL_MS
  };
  var BUTT_PAUSE = 650;
  var THROW_MS = 850;
  var ENTER_MS = 950;
  var LID_OPEN_MS = 450;
  var PACK_THROW_MS = 900;

  var FULL_TOP = 340;
  var BUTT_TOP = 744;      // догорает до самого фильтра
  var PAPER_BOTTOM = 744;
  var TRAVEL = BUTT_TOP - FULL_TOP;
  var CIG_SCALE = 0.74;
  var CIG_ORIGIN_Y = 856;
  function cigSy(y) { return CIG_ORIGIN_Y + (y - CIG_ORIGIN_Y) * CIG_SCALE; }

  var raf = null;
  var timers = [];
  var busy = false;
  var burning = false;
  var finishGuard = false;   // ПРАВКА (v4): защита от повторного завершения/начисления счётчика
  var burnLoopActive = false;
  var cycleSeq = 0;          // поколение цикла: старые rAF/таймеры игнорируются
  var burnRawP = 0;          // непрерывно интегрированный прогресс сгорания (0..1)
  var burnProgress = 0;
  // ПРАВКА: затяжка сигареты по удержанию (управляет контроллер удержания в конце файла)
  var puffHolding = false;   // идёт удержание
  var puffDepth = 0;         // 0..1 — глубина затяжки по длительности удержания
  var puffBoost = 0;         // сглаженная визуальная интенсивность затяжки
  var puffPower = 0;         // сглаженная сила затяжки для скорости расхода и звука
  var puffCooldownUntil = 0; // антидребезг между затяжками
  var lastPuffAt = 0;        // для «проседания» уголька без затяжек
  var emberHeat = 1;         // 1 — разогрет затяжкой, sagFloor — долго не тянули
  var residualUntil = 0;     // остаточный шлейф дыма после затяжки
  var residualPower = 0;
  var lastResidualWisp = 0;
  var lastSoundSync = 0;
  var cigPuffs = 0;          // сделано затяжек сигаретой (внутренний учёт)
  var count = 20;
  var emberGroup = document.getElementById('ember'); // группа уголька (свечение + ядро + трещинки)
  var emberSpark = document.getElementById('ember-spark'); // ПРАВКА (v4): искра-трещинка внутри уголька — не видна у незажжённой сигареты
  var emberGlowBaseRx = 18;
  var emberCoreBaseRx = 11;
  var emberCoreBaseRy = 4.5;

  // ПРАВКА (v5): явные фазы сигареты.
  // pack_closed (видна только пачка) → unlit (сигарета достана, ждёт клика по ней) → igniting →
  // burning ⇄ puffing (затяжка по всему экрану) → finished → (следующая сигарета) unlit
  var AUTO_NEXT_CIG = true;   // true: после догорания следующая сигарета сама выходит из пачки (unlit); false: возврат в pack_closed
  var cigPhase = 'pack_closed';
  var PHASE_LABELS = {
    pack_closed: 'Открыть пачку', unlit: 'Поджечь сигарету', igniting: 'Поджигаем…',
    burning: 'Затяжка: нажмите или удерживайте', puffing: 'Затяжка: нажмите или удерживайте', finished: 'Сигарета догорела'
  };
  var hintedIgnite = false;
  function setPhase(p) {
    cigPhase = p;
    if (!stage) return;
    stage.setAttribute('data-cig-phase', p);
    if (PHASE_LABELS[p]) stage.setAttribute('aria-label', PHASE_LABELS[p]);
  }
  function hint(text) {
    try { if (window.EmberUI && typeof window.EmberUI.toast === 'function') window.EmberUI.toast(text, 'info', 2600); } catch (e) {}
  }

  function nowMs() {
    return (window.performance && typeof window.performance.now === 'function')
      ? window.performance.now() : Date.now();
  }
  function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---- Звук: cig-sound.js (HTMLAudio из Data URI) + общий mute через EmberAudio ----
  // ПРАВКА: состояние mute синхронизировано с EmberAudio и ключом localStorage 'ember-muted'
  var muted = false;
  try { muted = localStorage.getItem('ember-muted') === '1'; } catch (e) {}

  function audioMuted() {
    return window.EmberAudio && typeof window.EmberAudio.isMuted === 'function'
      ? !!window.EmberAudio.isMuted() : muted;
  }
  function setAudioMuted(value) {
    if (window.EmberAudio && typeof window.EmberAudio.setMuted === 'function') {
      window.EmberAudio.setMuted(!!value);
    } else {
      muted = !!value;
      try { localStorage.setItem('ember-muted', muted ? '1' : '0'); } catch (e) {}
    }
  }

  function cigSound() { return window.EmberCigSound || null; }

  // ПРАВКА (v4): звук тления/затяжки привязан к состоянию idle/burning/puffing/finished.
  // Если cig-sound.js старый (без setState/finish), работают прежние startBurn/stopAll —
  // startBurn вызывается только на старте тления и один раз при входе в затяжку (без наложений).
  var legacyPuffSoundOn = false;
  function currentPuffPower() {
    return puffHolding ? clampNum(0.35 + 0.65 * puffDepth, 0.15, 1) : 0;
  }

  function syncBurnSound(power, force) {
    var sound = cigSound();
    if (!sound || !burning || finishGuard || audioMuted()) return;
    var state = puffHolding ? 'puffing' : 'burning';
    if (typeof sound.setState === 'function') {
      sound.setState(state, typeof power === 'number' ? power : currentPuffPower());
    } else if (state === 'puffing') {
      if (!legacyPuffSoundOn && typeof sound.startBurn === 'function') {
        legacyPuffSoundOn = true;
        sound.startBurn();
      }
    } else if (force && !legacyPuffSoundOn && typeof sound.startBurn === 'function') {
      sound.startBurn();
    }
    if (state !== 'puffing') legacyPuffSoundOn = false;
  }

  function startBurnSound() {
    if (!burning || finishGuard) return;
    syncBurnSound(currentPuffPower(), true);
  }

  function stopBurnSound() {
    var sound = cigSound();
    if (sound && typeof sound.stopBurn === 'function') sound.stopBurn();
  }

  function stopAllCigSound() {
    var sound = cigSound();
    if (sound && typeof sound.stopAll === 'function') sound.stopAll();
  }

  // ПРАВКА (v4): гарантированное завершение звуковых петель (плавный спад + стоп-таймер в cig-sound.js)
  function finishCigSound() {
    var sound = cigSound();
    if (!sound) return;
    if (typeof sound.setState === 'function') {
      sound.setState('finished');
    } else if (typeof sound.finish === 'function') {
      sound.finish();
    } else if (typeof sound.stopAll === 'function') {
      sound.stopAll();
    }
  }

  function applyMuteUI() {
    if (!soundToggle) return;
    var isMuted = audioMuted();
    soundToggle.classList.toggle('is-muted', isMuted);
    soundToggle.setAttribute('aria-pressed', isMuted ? 'false' : 'true');
    soundToggle.setAttribute('aria-label', isMuted ? 'Включить звук' : 'Выключить звук');
    soundToggle.title = isMuted ? 'Включить звук' : 'Выключить звук';
  }

  if (soundToggle) {
    applyMuteUI();
    soundToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var next = !audioMuted();
      setAudioMuted(next);
      applyMuteUI();
      if (next) {
        stopAllCigSound();
        if (window.VapeSound && typeof window.VapeSound.stopAll === 'function') window.VapeSound.stopAll();
      } else if (burning && !finishGuard) {
        syncBurnSound(currentPuffPower(), true);
      }
      notifyPersist();
    });
  }

  function playIgniteSound() {
    var sound = cigSound();
    if (audioMuted() || !sound || typeof sound.playIgnite !== 'function') return;
    sound.playIgnite({ chainBurn: true });
  }

  // ПРАВКА: конфиги берутся из единой структуры EmberData.PRODUCTS
  var DATA = window.EmberData || {};
  var PACKS = (DATA.productsByCategory ? DATA.productsByCategory('pack') : [
    { id: 'marlboro-red', name: 'Marlboro Red', brand: 'Marlboro' },
    { id: 'camel-filters', name: 'Camel Filters', brand: 'Camel' },
    { id: 'chapman-brown', name: 'Chapman Brown', brand: 'Chapman' },
    { id: 'chesterfield-aroma', name: 'Chesterfield Aroma Brown', brand: 'Chesterfield' }
  ]).map(function (p) { return { id: p.id, name: p.name, brand: p.brand || p.name }; });
  var selectedPackId = PACKS[0] ? PACKS[0].id : 'marlboro-red';
  var packCounts = {};
  PACKS.forEach(function (p) { packCounts[p.id] = 20; });

  var LIGHTER_TYPES = (DATA.productsByCategory ? DATA.productsByCategory('lighter') : [
    { id: 'metal', name: 'Железная зажигалка', lighterType: 'metal', meta: 'Металл' },
    { id: 'plastic', name: 'Пластиковая зажигалка', lighterType: 'plastic', meta: '5 цветов' },
    { id: 'last-manner', name: 'Last Manner', lighterType: 'petrol', meta: 'Бензиновая' },
    { id: 'zippo-jd', name: "Zippo Jack Daniel's", lighterType: 'petrol', meta: 'Бензиновая' }
  ]).map(function (p) { return { id: p.id, name: p.name, type: p.lighterType || 'metal', meta: p.meta || '' }; });

  var PLASTIC_COLORS = (DATA.PLASTIC_COLORS || [
    { id: 'red', name: 'Красный', hex: '#d93a3a' },
    { id: 'yellow', name: 'Жёлтый', hex: '#e2b93b' },
    { id: 'green', name: 'Зелёный', hex: '#3ea56a' },
    { id: 'black', name: 'Чёрный', hex: '#2a2a2d' },
    { id: 'white', name: 'Белый', hex: '#e8e7e3' }
  ]).slice();

  var selectedLighter = { id: 'metal', type: 'metal', color: '#d93a3a', colorName: 'Красный' };
  var activeTab = 'packs';

  function saveSoon() { notifyPersist(); }
  function notifyPersist() {
    try { if (window.EmberStudio && typeof window.EmberStudio.persist === 'function') window.EmberStudio.persist(); } catch (e) {}
  }

  function getSelectedPack() {
    return PACKS.find(function (p) { return p.id === selectedPackId; }) || PACKS[0];
  }

  function getPackLid() {
    if (selectedPackId === 'camel-filters') return document.getElementById('pack-camel-lid');
    if (selectedPackId === 'chapman-brown') return document.getElementById('pack-chapman-lid');
    if (selectedPackId === 'chesterfield-aroma') return document.getElementById('pack-chesterfield-lid');
    return document.getElementById('pack-lid');
  }

  function applyPack() {
    var isCamel = selectedPackId === 'camel-filters';
    var isChapman = selectedPackId === 'chapman-brown';
    var isChester = selectedPackId === 'chesterfield-aroma';
    // ПРАВКА: проверяем наличие DOM-узлов перед доступом
    if (packMarlboro) packMarlboro.style.display = (!isCamel && !isChapman && !isChester) ? '' : 'none';
    if (packCamel) packCamel.style.display = isCamel ? '' : 'none';
    if (packChapman) packChapman.style.display = isChapman ? '' : 'none';
    if (packChesterfield) packChesterfield.style.display = isChester ? '' : 'none';
    updateBuyPackIcon();
    applyCigaretteProfile();
  }

  // ПРАВКА (v5): мгновенная остановка текущей сигареты — rAF, все таймеры, дым, уголь, звуки, затяжка
  function abortCigarette() {
    cycleSeq++;                       // таймеры/rAF старого поколения сами себя игнорируют
    clearTimers();                    // setTimeout-ы цикла + requestAnimationFrame
    burnLoopActive = false;
    busy = false;
    burning = false;
    finishGuard = false;
    try { document.dispatchEvent(new Event('ember:cigreset')); } catch (e) {}  // контроллер сбросит удержание и шкалу
    resetCigaretteVisual();           // звуки (cig-sound), EmberSmoke.clear('cig'), свечение уголька, классы сцены
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
  }

  // ПРАВКА (v5): исходное состояние пачки — закрытая пачка, сигарета спрятана внутри
  function showPackClosed() {
    abortCigarette();
    setMoverHome();
    if (mover) mover.style.opacity = '0';
    setPhase('pack_closed');
  }

  // ПРАВКА (v5): клик по пачке — открывается крышка и достаётся сигарета (pack_closed → unlit)
  function openPack() {
    if (document.body.classList.contains('mode-ecig')) return false;
    if (cigPhase !== 'pack_closed' || busy || count <= 0) return false;
    busy = true;
    spawnNewCigarette();
    return true;
  }

  function selectPack(id, opts) {
    var force = !!(opts && opts.force);
    if (!id || !PACKS.some(function (p) { return p.id === id; })) return;
    // ПРАВКА (v5): занятость (busy) больше не блокирует смену пачки — можно менять даже во время курения
    if (!force && id === selectedPackId) return;
    abortCigarette();
    if (id !== selectedPackId) {
      packCounts[selectedPackId] = count;   // недокуренная сигарета НЕ списывается: счётчик меняется только при finished
      selectedPackId = id;
      count = packCounts[id] != null ? packCounts[id] : 20;
    }
    applyPack();
    updateCounter();
    resetPackPosition();
    showPackClosed();
    if (count > 0) {
      hideBuyButton();
      if (pack) {
        pack.style.opacity = '';
        try { pack.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch (e) {}
      }
      if (!force) hint('Нажмите на пачку — достанем сигарету');
    } else {
      if (pack) pack.style.opacity = '0';
      if (mover) mover.style.opacity = '0';
      showBuyButton();
    }
    try { localStorage.setItem('ember-pack', selectedPackId); } catch (e) {}
    notifyPersist();
  }

  function updateBuyPackIcon() {
    var icon = buyPack.querySelector('.buy-pack-icon');
    if (!icon) return;
    if (selectedPackId === 'camel-filters') {
      icon.innerHTML = '<rect x="10" y="20" width="86" height="130" rx="4" fill="#efe3c8" stroke="#8f7f63" stroke-width="2"/>' +
        '<ellipse cx="53" cy="98" rx="28" ry="10" fill="#e6d3ad" opacity=".8"/>' +
        '<path d="M34 106 C38 98, 45 95, 53 96 C58 92, 66 92, 70 98 C74 100, 76 104, 74 108 L70 108 C69 104, 66 102, 62 102 L48 102 C45 105, 42 106, 38 106 Z" fill="#c89a52" stroke="#7a5a2f" stroke-width="1"/>' +
        '<text x="53" y="44" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="6" fill="#6f6758">SINCE 1913</text>' +
        '<text x="53" y="68" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#6f8798" stroke="#2f3f4a" stroke-width=".5">CAMEL</text>' +
        '<text x="53" y="82" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="7" fill="#4f5f6a" letter-spacing="2">FILTERS</text>' +
        '<line x1="10" y1="40" x2="96" y2="40" stroke="#7f7463" stroke-opacity=".35" stroke-width="1.5"/>';
    } else if (selectedPackId === 'chesterfield-aroma') {
      icon.innerHTML = '<rect x="10" y="20" width="86" height="130" rx="4" fill="#efe9dd" stroke="#2a1c10" stroke-width="2"/>' +
        '<rect x="12" y="22" width="82" height="48" fill="#3b2a22"/>' +
        '<ellipse cx="46" cy="42" rx="28" ry="14" fill="#6b6f7a" opacity=".55"/>' +
        '<ellipse cx="72" cy="52" rx="16" ry="9" fill="#8c6a4a" opacity=".55"/>' +
        '<rect x="12" y="70" width="82" height="34" fill="#efe3c8"/>' +
        '<text x="53" y="92" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="11" fill="#a9822f">Chesterfield</text>' +
        '<path d="M12 104 L94 96 L94 150 L12 150 Z" fill="#3a2113"/>' +
        '<text x="28" y="120" text-anchor="middle" font-family="Georgia,serif" font-size="5" fill="#d9b86a">AROMA</text>' +
        '<text x="28" y="127" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="6" fill="#f3ecdd">BROWN</text>' +
        '<text x="70" y="116" text-anchor="middle" font-family="Georgia,serif" font-size="4.5" fill="#d9b86a">SINCE 1896</text>' +
        '<rect x="20" y="132" width="66" height="10" rx="2" fill="#3a2010" stroke="#c9a35a" stroke-width=".5"/>' +
        '<text x="53" y="139" text-anchor="middle" font-family="Georgia,serif" font-size="4.6" fill="#e9d9b0">20 CIGARETTES</text>';
    } else if (selectedPackId === 'chapman-brown') {
      icon.innerHTML = '<rect x="10" y="20" width="86" height="130" rx="4" fill="#3f2614" stroke="#f0eadf" stroke-width="2.5"/>' +
        '<rect x="13" y="23" width="80" height="56" fill="#3a2113"/>' +
        '<ellipse cx="48" cy="46" rx="30" ry="18" fill="#c9a35a" opacity=".7"/>' +
        '<ellipse cx="76" cy="60" rx="16" ry="11" fill="#a97a3a" opacity=".6"/>' +
        '<line x1="13" y1="82" x2="93" y2="82" stroke="#e9dfcc" stroke-width="1.2" opacity=".8"/>' +
        '<text x="53" y="108" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="13" fill="#f3ecdd">CHAPMAN</text>' +
        '<text x="53" y="121" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="7" fill="#f3ecdd" letter-spacing="1">БРАУН</text>' +
        '<rect x="18" y="128" width="26" height="14" fill="#efe9da" stroke="#8a7c62" stroke-width=".6"/>' +
        '<text x="53" y="143" text-anchor="middle" font-family="Arial,sans-serif" font-size="4.4" fill="#e9dfcc">СИГАРЕТЫ С ФИЛЬТРОМ</text>';
    } else {
      icon.innerHTML = '<rect x="10" y="20" width="86" height="130" rx="4" fill="#f4efe7" stroke="#2a2a2a" stroke-width="2"/>' +
        '<path d="M10 76 L53 42 L96 76 L96 150 L10 150 Z" fill="#d11f2a"/>' +
        '<path d="M10 76 L53 42 L96 76" fill="none" stroke="#f4efe7" stroke-width="2.5"/>' +
        '<line x1="10" y1="40" x2="96" y2="40" stroke="#2a2a2a" stroke-opacity=".25" stroke-width="1.5"/>' +
        '<text x="53" y="62" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="13" fill="#1e1e1e">Marlboro</text>' +
        '<rect x="18" y="126" width="70" height="14" rx="2" fill="#f5f3ee"/>' +
        '<text x="53" y="136" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="6.5" fill="#111">КУРЕНИЕ УБИВАЕТ</text>';
    }
  }

  function applyCigaretteProfile() {
    // ПРАВКА: если сцена сигареты неполная — молча пропускаем профиль
    if (!paper || !paperSeam || !paperHighlight || !paperClipRect || !cigShadow || !cigFilterRect ||
        !cigFilterBand || !cigFilterLine || !cigFilterDots || !cigFilterHi || !cigFilterSh ||
        !cigFilterBrand || !cigAsh || !cigAshLine || !emberGlow || !emberCore || !emberCrack || !glow) return;
    var camel = selectedPackId === 'camel-filters';
    var chapman = selectedPackId === 'chapman-brown' || selectedPackId === 'chesterfield-aroma';
    var x = camel ? 337 : 339;
    var w = camel ? 30 : 26;
    var paperX = x;
    var paperW = w;
    var cx = 352;

    // shadow
    cigShadow.setAttribute('rx', camel ? '29' : '26');

    // paper
    paper.setAttribute('x', String(paperX));
    paper.setAttribute('width', String(paperW));
    paper.setAttribute('fill', camel ? '#f7f6f2' : (chapman ? '#4a3423' : 'url(#paperG)'));
    paper.setAttribute('stroke', camel ? '#d8d5cf' : (chapman ? '#2c1d12' : '#d2cdc6'));

    // texture clip
    paperClipRect.setAttribute('x', String(paperX));
    paperClipRect.setAttribute('width', String(paperW));

    // highlight/seam
    paperHighlight.setAttribute('x1', String(x + 4));
    paperHighlight.setAttribute('x2', String(x + 4));
    paperHighlight.setAttribute('stroke-opacity', chapman ? '.22' : '.58');
    paperSeam.setAttribute('x1', String(x + w - 3.5));
    paperSeam.setAttribute('x2', String(x + w - 3.5));

    // filter
    cigFilterRect.setAttribute('x', String(x));
    cigFilterRect.setAttribute('width', String(w));
    cigFilterRect.setAttribute('fill', camel ? '#c98943' : (chapman ? '#efe6d2' : 'url(#filterG)'));
    cigFilterRect.setAttribute('stroke', camel ? '#8b5a2b' : (chapman ? '#cbb98f' : '#8a6438'));
    cigFilterBand.setAttribute('x', String(x));
    cigFilterBand.setAttribute('width', String(w));
    cigFilterBand.setAttribute('fill', camel ? '#e3c27a' : (chapman ? '#c8a24a' : '#d7bb7d'));
    cigFilterBand.setAttribute('stroke', chapman ? '#8a641f' : '#8a6438');
    cigFilterBand.setAttribute('stroke-width', chapman ? '.8' : '.6');
    cigFilterBand.setAttribute('stroke-opacity', chapman ? '.9' : '.45');
    cigFilterLine.setAttribute('x', String(x));
    cigFilterLine.setAttribute('width', String(w));
    cigFilterLine.setAttribute('fill', camel ? '#7a4e24' : (chapman ? '#a8862f' : '#8a6438'));
    cigFilterHi.setAttribute('x', String(x + 2.5));
    cigFilterSh.setAttribute('x', String(x + w - 4.5));

    // надпись на фильтре
    cigFilterBrand.textContent = selectedPackId === 'chesterfield-aroma' ? 'CHESTERFIELD' : 'CHAPMAN';
    cigFilterBrand.setAttribute('opacity', chapman ? '1' : '0');

    // speckles
    if (chapman) {
      cigFilterDots.setAttribute('opacity', '0');
      cigFilterDots.innerHTML = '';
    } else if (camel) {
      cigFilterDots.setAttribute('fill', '#6f4420');
      cigFilterDots.setAttribute('opacity', '.34');
      cigFilterDots.innerHTML = [
        [x+4,756],[x+10,762],[x+18,768],[x+24,774],[x+7,780],[x+15,786],[x+22,792],[x+5,800],
        [x+12,806],[x+20,812],[x+26,818],[x+8,824],[x+16,830],[x+23,836],[x+6,842],[x+14,848]
      ].map(function(p){ return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="0.9"/>'; }).join('') +
      '<circle cx="'+(x+w/2)+'" cy="774" r="1.1" fill="#5d381a" opacity=".35"/>';
    } else {
      cigFilterDots.setAttribute('fill', '#8a6438');
      cigFilterDots.setAttribute('opacity', '.28');
      cigFilterDots.innerHTML = '<circle cx="343" cy="756" r=".9"/><circle cx="350" cy="762" r=".8"/><circle cx="358" cy="770" r=".9"/><circle cx="345" cy="778" r=".8"/>' +
        '<circle cx="354" cy="786" r=".9"/><circle cx="361" cy="794" r=".8"/><circle cx="346" cy="802" r=".8"/><circle cx="355" cy="810" r=".9"/>' +
        '<circle cx="343" cy="818" r=".8"/><circle cx="359" cy="826" r=".8"/><circle cx="349" cy="834" r=".9"/><circle cx="357" cy="844" r=".8"/>';
    }

    // ash/cut line width
    var ashLeft = x;
    var ashRight = x + w;
    var ashMid1 = x + w*0.35;
    var ashMid2 = x + w*0.5;
    var ashMid3 = x + w*0.65;
    cigAsh.setAttribute('d', 'M'+ashLeft+' 342 L'+ashLeft+' 326 C'+(ashLeft+1)+' 321, '+(ashLeft+5)+' 320, '+ashMid1+' 322 C'+ashMid2+' 318, '+(ashMid2+4)+' 319, '+ashMid3+' 322 C'+(ashRight-2)+' 321, '+ashRight+' 324, '+ashRight+' 328 L'+ashRight+' 342 Z');
    cigAshLine.setAttribute('x', String(x));
    cigAshLine.setAttribute('width', String(w));

    // ember size/position slightly follows thickness
    // ПРАВКА (v4): запоминаем базовые радиусы профиля — пульсация/затяжка масштабируют их от базы
    emberGlowBaseRx = camel ? 20 : 18;
    emberCoreBaseRx = camel ? 12.5 : 11;
    emberCoreBaseRy = 4.5;
    emberGlow.setAttribute('cx', String(cx));
    emberCore.setAttribute('cx', String(cx));
    emberGlow.setAttribute('rx', String(emberGlowBaseRx));
    emberCore.setAttribute('rx', String(emberCoreBaseRx));
    emberCore.setAttribute('ry', String(emberCoreBaseRy));

    // smoke position a bit wider spread
    var smokePaths = smoke.querySelectorAll('path');
    if (smokePaths.length >= 5) {
      if (camel) {
        smokePaths[0].setAttribute('d', 'M350 318 C340 294 358 276 346 250 C336 228 350 210 342 188');
        smokePaths[1].setAttribute('d', 'M356 322 C366 298 350 280 362 254 C372 232 358 214 364 194');
        smokePaths[2].setAttribute('d', 'M352 314 C344 290 358 272 348 248 C340 226 354 210 346 190');
        smokePaths[3].setAttribute('d', 'M346 326 C334 302 350 282 340 258 C330 236 344 220 336 200');
        smokePaths[4].setAttribute('d', 'M358 316 C368 292 354 274 364 250 C374 230 362 214 368 196');
      } else {
        smokePaths[0].setAttribute('d', 'M350 318 C342 294 356 276 346 250 C338 228 350 210 344 188');
        smokePaths[1].setAttribute('d', 'M355 322 C364 298 350 280 360 254 C368 232 356 214 362 194');
        smokePaths[2].setAttribute('d', 'M352 314 C346 290 356 272 348 248 C342 226 352 210 346 190');
        smokePaths[3].setAttribute('d', 'M347 326 C336 302 350 282 342 258 C334 236 344 220 338 200');
        smokePaths[4].setAttribute('d', 'M357 316 C366 292 354 274 362 250 C370 230 360 214 366 196');
      }
    }

    // keep paper clip/lines in sync
    setPaper(FULL_TOP + TRAVEL * burnProgress);
  }

  function applyLighter() {
    var isLastManner = selectedLighter.id === 'last-manner';
    var isZippo = selectedLighter.id === 'zippo-jd';
    if (lighterUnit) lighterUnit.style.display = (isLastManner || isZippo) ? 'none' : '';
    if (lighterLastManner) lighterLastManner.style.display = isLastManner ? '' : 'none';
    if (lighterZippo) lighterZippo.style.display = isZippo ? '' : 'none';
    if (isLastManner || isZippo) return;
    if (!lighterBodyFill || !lighterBodySheen || !lighterLidFill || !lighterLidSheen || !lighterTopFill) return;

    if (selectedLighter.type === 'metal') {
      lighterBodyFill.setAttribute('fill', 'url(#lighterBody)');
      lighterBodyFill.setAttribute('stroke', '#6d7075');
      lighterBodySheen.setAttribute('fill', 'url(#lighterMetalVert)');
      lighterBodySheen.setAttribute('opacity', '.35');
      lighterLidFill.setAttribute('fill', 'url(#lighterLidGrad)');
      lighterLidFill.setAttribute('stroke', '#7a7d82');
      lighterLidSheen.setAttribute('fill', 'url(#lighterMetalVert)');
      lighterTopFill.setAttribute('fill', 'url(#lighterBodyDark)');
      lighterTopFill.setAttribute('stroke', '#7a7d82');
      if (lighterMetalTexture) lighterMetalTexture.setAttribute('opacity', '1');
      if (lighterPlasticDetails) lighterPlasticDetails.setAttribute('opacity', '0');
    } else {
      var c = selectedLighter.color || '#d93a3a';
      lighterBodyFill.setAttribute('fill', c);
      lighterBodyFill.setAttribute('stroke', 'rgba(0,0,0,.35)');
      lighterBodySheen.setAttribute('fill', 'url(#lighterMetalVert)');
      lighterBodySheen.setAttribute('opacity', '.22');
      lighterLidFill.setAttribute('fill', c);
      lighterLidFill.setAttribute('stroke', 'rgba(0,0,0,.35)');
      lighterLidSheen.setAttribute('fill', 'url(#lighterMetalVert)');
      lighterTopFill.setAttribute('fill', '#b8bcc2');
      lighterTopFill.setAttribute('stroke', '#8a8d92');
      if (lighterMetalTexture) lighterMetalTexture.setAttribute('opacity', '0');
      if (lighterPlasticDetails) lighterPlasticDetails.setAttribute('opacity', '1');
    }
  }

  // ПРАВКА: выбор зажигалки из единого поиска / стартового экрана / быстрого пикера
  function selectLighter(id, opts) {
    opts = opts || {};
    var item = null;
    for (var i = 0; i < LIGHTER_TYPES.length; i++) if (LIGHTER_TYPES[i].id === id) { item = LIGHTER_TYPES[i]; break; }
    if (!item) return false;
    if (!opts.force && busy) return false;
    stopAllCigSound();
    selectedLighter.id = item.id;
    selectedLighter.type = item.type;
    if (item.type === 'plastic') {
      var color = opts.color || (opts.keepColor !== false && selectedLighter.color) || PLASTIC_COLORS[0].hex;
      var colorName = opts.colorName || '';
      for (var j = 0; j < PLASTIC_COLORS.length; j++) {
        if (PLASTIC_COLORS[j].hex === color) { colorName = colorName || PLASTIC_COLORS[j].name; break; }
      }
      selectedLighter.color = color;
      selectedLighter.colorName = colorName || PLASTIC_COLORS[0].name;
    } else {
      // ПРАВКА: у металлической/бензиновой зажигалки сбрасываем цвет от пластиковой
      selectedLighter.color = opts.color || '#d93a3a';
      selectedLighter.colorName = opts.colorName || 'Красный';
    }
    applyLighter();
    notifyPersist();
    return true;
  }

  function setPlasticColor(hex, name, opts) {
    if (!hex) return false;
    if (!(opts && opts.force) && busy) return false;
    selectedLighter.id = 'plastic';
    selectedLighter.type = 'plastic';
    selectedLighter.color = hex;
    selectedLighter.colorName = name || '';
    for (var i = 0; i < PLASTIC_COLORS.length; i++) {
      if (PLASTIC_COLORS[i].hex === hex && !selectedLighter.colorName) selectedLighter.colorName = PLASTIC_COLORS[i].name;
    }
    stopAllCigSound();
    applyLighter();
    notifyPersist();
    return true;
  }

  // ПРАВКА: старые вкладки поиска заменены единым режимным поиском (window.EmberStudio)
  function renderSearch() {
    if (window.EmberStudio && typeof window.EmberStudio.refreshSearch === 'function') {
      window.EmberStudio.refreshSearch();
    }
  }

  function updateCounter() {
    packCounts[selectedPackId] = count;
    if (counterValue) {
      counterValue.textContent = String(count);
      counterValue.classList.toggle('low', count <= 3);
    }
    notifyPersist(); // ПРАВКА: сохраняем счётчик пачки в версионированное состояние
  }

  function clearTimers() {
    while (timers.length) clearTimeout(timers.pop());
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  function later(fn, ms) {
    var id = setTimeout(function () {
      timers = timers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function setPaper(topY) {
    // ПРАВКА (v4): бумага и clipPath считаются от одной непрерывной величины topY (без «прыжков»)
    if (!paper || !paperHighlight || !paperSeam) return;
    topY = clampNum(topY, FULL_TOP, PAPER_BOTTOM);
    var h = Math.max(0, PAPER_BOTTOM - topY);
    var yStr = topY.toFixed(2);
    var hStr = h.toFixed(2);
    paper.setAttribute('y', yStr);
    paper.setAttribute('height', hStr);
    if (paperClipRect) {
      paperClipRect.setAttribute('y', yStr);
      paperClipRect.setAttribute('height', hStr);
    }
    var lineTop = h < 4 ? PAPER_BOTTOM : topY + 2;
    var lineBottom = h < 4 ? PAPER_BOTTOM : PAPER_BOTTOM - 2;
    paperHighlight.setAttribute('y1', lineTop.toFixed(2));
    paperHighlight.setAttribute('y2', lineBottom.toFixed(2));
    paperSeam.setAttribute('y1', lineTop.toFixed(2));
    paperSeam.setAttribute('y2', lineBottom.toFixed(2));
  }

  // ПРАВКА (v4): ровное тусклое пульсирование уголька; при затяжке — ярче (ядро + ореол + трещинки),
  // без затяжек яркость слегка «проседает» до sagFloor, но уголёк не гаснет.
  function setBurnProgress(p, ts) {
    p = clampNum(p, 0, 1);
    burnProgress = p;
    // ПРАВКА: null-safe доступ к узлам сцены сигареты
    if (!paper || !paperClipRect || !paperHighlight || !paperSeam || !tip || !smoke || !glow ||
        !emberGlow || !emberCore || !emberCrack || !emberSpark) return;
    var travel = TRAVEL * p;
    var topY = FULL_TOP + travel;

    setPaper(topY);
    tip.setAttribute('transform', 'translate(0,' + travel.toFixed(2) + ')');
    smoke.setAttribute('transform', 'translate(0,' + travel.toFixed(2) + ')');
    glow.setAttribute('cy', cigSy(336 + travel).toFixed(2));

    var t = (typeof ts === 'number' ? ts : nowMs()) / 1000;
    var still = reduce.matches; // reduced-motion: та же логика, но без колебаний яркости
    var cool = 1 - p;
    var breath = still ? 0.55 : (0.5 + 0.5 * Math.sin(t * 2.15));
    var flicker = still ? 0.5 : (0.5 + 0.35 * Math.sin(t * 7.3 + 0.8) + 0.15 * Math.sin(t * 13.1 + 1.9));
    var sag = clampNum(emberHeat, 0, 1);
    var sagMul = burnCfg.sagFloor + (1 - burnCfg.sagFloor) * sag; // 0.58..1 — не гаснет полностью
    var puff = clampNum(puffBoost, 0, 1.05);
    var breathe = 0.90 + 0.10 * breath;

    var emberOpacity = (0.55 + 0.38 * cool) * sagMul * breathe;
    var coreOpacity = (0.52 + 0.38 * cool) * sagMul * (0.94 + 0.06 * breath);
    var crackOpacity = (0.36 + 0.48 * cool) * sagMul * (0.82 + 0.18 * flicker);
    var glowOpacity = (0.13 + 0.17 * cool) * sagMul * breathe;
    // Затяжка: уголёк разгорается заметно ярче (ядро + ореол + трещинки)
    emberOpacity = Math.min(1, emberOpacity + 0.32 * puff);
    coreOpacity = Math.min(1, coreOpacity + 0.46 * puff);
    crackOpacity = Math.min(1, crackOpacity + 0.48 * puff);
    glowOpacity = Math.min(0.92, glowOpacity + 0.36 * puff);

    emberGlow.setAttribute('opacity', emberOpacity.toFixed(3));
    emberCore.setAttribute('opacity', coreOpacity.toFixed(3));
    emberCrack.setAttribute('opacity', crackOpacity.toFixed(3));
    emberSpark.setAttribute('opacity', Math.min(1, crackOpacity * 0.86).toFixed(3));
    glow.setAttribute('opacity', glowOpacity.toFixed(3));

    var scale = (0.94 + 0.06 * (0.35 + 0.65 * sag)) * (1 + 0.05 * breath) * (1 + 0.30 * puff);
    emberGlow.setAttribute('rx', (emberGlowBaseRx * 1.16 * scale).toFixed(2));
    emberGlow.setAttribute('ry', (emberGlowBaseRx * 0.78 * (0.95 + 0.05 * breath) * (0.90 + 0.10 * sag) * (1 + 0.24 * puff)).toFixed(2));
    emberCore.setAttribute('rx', (emberCoreBaseRx * (0.92 + 0.08 * sag) * (0.96 + 0.04 * breath) * (1 + 0.22 * puff)).toFixed(2));
    emberCore.setAttribute('ry', (emberCoreBaseRy * (0.94 + 0.06 * breath) * (1 + 0.16 * puff)).toFixed(2));

    // ПРАВКА (v4): при затяжке линия уголька чуть «гуляет» внутри конуса пепла,
    // не разрывая стык с бумагой (пепел и бумага двигаются строго по travel).
    if (emberGroup) {
      var dx = still ? 0 : (0.55 * puff) * (0.6 * Math.sin(t * 10.5) + 0.4 * Math.sin(t * 17.3 + 0.9));
      var dy = -0.35 * puff;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        emberGroup.setAttribute('transform', 'translate(' + dx.toFixed(2) + ',' + dy.toFixed(2) + ')');
      } else {
        emberGroup.removeAttribute('transform');
      }
    }
  }

  function setMoverHome() {
    mover.classList.remove('throwing', 'entering');
    mover.style.transform = '';
    mover.style.opacity = '';
  }

  // ПРАВКА (v4): полный сброс визуала и состояния затяжки/дыма/звука (без «залипания» puffing)
  function resetCigaretteVisual() {
    stopAllCigSound();
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    burnLoopActive = false;
    burning = false;
    finishGuard = false;
    burnRawP = 0;
    puffHolding = false; puffDepth = 0; puffBoost = 0; puffPower = 0;
    puffCooldownUntil = 0; residualUntil = 0; residualPower = 0; lastResidualWisp = 0;
    emberHeat = 1; lastPuffAt = nowMs();
    legacyPuffSoundOn = false;
    if (stage) stage.classList.remove('puffing');
    if (emberGroup) emberGroup.removeAttribute('transform');
    setBurnProgress(0);
    if (glow) glow.setAttribute('opacity', '0');
    if (emberGlow) emberGlow.setAttribute('opacity', '0');
    if (emberCore) emberCore.setAttribute('opacity', '0');
    if (emberCrack) emberCrack.setAttribute('opacity', '0');
    if (emberSpark) emberSpark.setAttribute('opacity', '0');
    if (window.EmberSmoke && typeof window.EmberSmoke.clear === 'function') window.EmberSmoke.clear('cig');
    if (stage) {
      // ПРАВКА: снимаем и 'run' (розжиг), иначе cigaretteBusy() в режиме подика ложно срабатывает
      stage.classList.remove('run', 'burning', 'done');
    }
  }

  function resetCigarette() {
    resetCigaretteVisual();
    setMoverHome();
  }

  function showButt() {
    setBurnProgress(1);
    glow.setAttribute('opacity', '0.10');
    emberGlow.setAttribute('opacity', '0.38');
    emberCore.setAttribute('opacity', '0.30');
    emberCrack.setAttribute('opacity', '0.22');
    if (emberSpark) emberSpark.setAttribute('opacity', '0.18');
  }

  function finishCycle() {
    busy = false;
    burning = false;
    finishGuard = false;
    burnLoopActive = false;
    clearTimers();
    resetCigarette();
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
    setPhase('unlit');   // ПРАВКА (v5): сигарета достана и ждёт клика по ней
    if (!hintedIgnite) { hintedIgnite = true; hint('Нажмите на сигарету, чтобы поджечь'); }
  }

  function showBuyButton() {
    buyPack.hidden = false;
  }

  function hideBuyButton() {
    buyPack.hidden = true;
  }

  function resetPackPosition() {
    pack.classList.remove('pack-throw');
    pack.style.transform = '';
    pack.style.opacity = '';
  }

  function throwEmptyPack() {
    // Пустая пачка улетает за пределы центрального круга
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
    pack.classList.add('pack-throw');
    later(function () {
      pack.style.opacity = '0';
      showBuyButton();
      busy = false;
      burning = false;
      clearTimers();
      // сигарета уже выброшена, сцена ждёт покупки новой пачки
      resetCigaretteVisual();
      setMoverHome();
      mover.style.opacity = '0';
      setPhase('pack_closed');
    }, PACK_THROW_MS);
  }

  function spawnNewCigarette() {
    var _lid = getPackLid(); if (_lid) _lid.classList.add('open');

    later(function () {
      resetCigaretteVisual();
      mover.classList.remove('throwing');
      mover.style.opacity = '0';
      mover.style.transform = 'translate(250px,120px) rotate(10deg) scale(.88)';
      void mover.getBoundingClientRect();
      mover.style.opacity = '';
      mover.style.transform = '';
      mover.classList.add('entering');

      later(function () {
        var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
      }, 520);

      later(function () {
        finishCycle();
      }, ENTER_MS + 260);
    }, LID_OPEN_MS);
  }

  // ПРАВКА (v4): завершение сигареты. Гарантированно останавливает rAF/дым/звук,
  // начисляет счётчик ровно один раз (finishGuard) и только потом запускает анимацию окурка.
  function throwButt() {
    if (finishGuard) return;
    finishGuard = true;
    setPhase('finished');
    burning = false;
    burnLoopActive = false;
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    puffHolding = false; puffDepth = 0; puffBoost = 0; puffPower = 0;
    residualUntil = 0; residualPower = 0; emberHeat = 0;
    if (stage) stage.classList.remove('burning', 'puffing');
    finishCigSound(); // state 'finished': плавный спад + стоп-таймер, без зацикливания
    if (window.EmberSmoke && typeof window.EmberSmoke.clear === 'function') window.EmberSmoke.clear('cig');
    // Сообщаем контроллеру удержания/затяжки: активная затяжка отменяется без выдоха
    try { document.dispatchEvent(new Event('ember:cigfinished')); } catch (e) {}
    if (stage) stage.classList.add('done');
    showButt();

    // Счётчик уменьшается сразу в момент finished — ровно один раз за сигарету
    count = Math.max(0, count - 1);
    updateCounter();

    later(function () {
      glow.setAttribute('opacity', '0');
      mover.classList.remove('entering');
      void mover.getBoundingClientRect();
      mover.classList.add('throwing');

      later(function () {
        mover.classList.remove('throwing');
        mover.style.opacity = '0';

        later(function () {
          if (count <= 0) {
            throwEmptyPack();
          } else if (AUTO_NEXT_CIG) {
            spawnNewCigarette();
          } else {
            showPackClosed();   // ПРАВКА (v5): вернуться к закрытой пачке — следующую достают кликом
          }
        }, 120);
      }, THROW_MS + 40);
    }, BUTT_PAUSE);
  }

  // ПРАВКА: точка выхода дыма — кончик сигареты (экранные координаты)
  function cigTipPoint() {
    var r = emberGlow.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.3 };
  }

  // ПРАВКА (v4): реалистичное тление.
  // — пассивный расход идёт непрерывно с интенсивностью 1 / passiveMs;
  // — затяжка добавляет множитель (1 + puffBoost * puffPower) только пока удерживается;
  // — таймер/прогресс не сбрасываются и не перезапускаются;
  // — без затяжек уголёк медленно «проседает» по яркости (не гаснет).
  function animateBurn() {
    if (burnLoopActive || !burning) return;
    burnLoopActive = true;
    var myCycle = cycleSeq;
    var last = null, lastWisp = 0, lastHoldSound = 0;

    function step(ts) {
      raf = null;
      if (!burnLoopActive || myCycle !== cycleSeq || finishGuard || !burning) {
        burnLoopActive = false;
        return;
      }
      if (last === null) last = ts - 16;
      // ПРАВКА (v4): ограничение скачка после сна вкладки, но не ломаем темп при низком fps (до 4 к/с)
      var dtMs = clampNum(ts - last, 0, 250);
      last = ts;

      // 1) Сила затяжки: быстрый подъём, короткий спад после отпускания (расход)
      //    и чуть более долгий визуальный спад яркости уголька.
      var target = puffHolding ? clampNum(0.35 + 0.65 * puffDepth, 0.2, 1) : 0;
      puffPower += (target - puffPower) * (1 - Math.exp(-dtMs / (puffHolding ? 100 : 120)));
      puffBoost += (target - puffBoost) * (1 - Math.exp(-dtMs / (puffHolding ? 90 : 320)));
      if (!puffHolding && puffPower < 0.002) puffPower = 0;

      // 2) Жар уголька: затяжка разогревает, долгое ожидание плавно «просаживает» яркость
      if (puffHolding) {
        lastPuffAt = ts;
        emberHeat += (1 - emberHeat) * (1 - Math.exp(-dtMs / 220));
      } else {
        var idleFor = Math.max(0, ts - lastPuffAt);
        if (idleFor > burnCfg.sagDelayMs) {
          var floor = burnCfg.sagFloor;
          emberHeat = floor + (1 - floor) * Math.exp(-(idleFor - burnCfg.sagDelayMs) / Math.max(100, burnCfg.sagMs));
        }
      }
      emberHeat = clampNum(emberHeat, burnCfg.sagFloor, 1);

      // 3) Расход: пассивная доля + ускорение только от текущей затяжки
      var passivePerMs = 1 / Math.max(1, burnCfg.passiveMs);
      var rateMul = 1 + burnCfg.puffBoost * puffPower;
      burnRawP = clampNum(burnRawP + dtMs * passivePerMs * rateMul, 0, 1);
      setBurnProgress(burnRawP, ts);

      // 4) Дым: тонкая струйка в покое, плотный направленный поток при затяжке,
      //    плавный остаточный шлейф после отпускания.
      if (window.EmberSmoke) {
        var still = reduce.matches;
        if (puffHolding) {
          if (ts - lastWisp > (still ? 150 : 58)) {
            lastWisp = ts;
            window.EmberSmoke.wisp('cig', cigTipPoint,
              (0.9 + 0.45 * puffDepth) * (still ? 0.55 : 1),
              { dir: -1.18, spreadMul: 0.5, speed: 1.35, rise: 1.4, life: 0.85, wind: 14, scale: 1.15 });
          }
        } else {
          var wispGap = still ? 900 : Math.max(260, 390 - 110 * emberHeat);
          if (ts - lastWisp > wispGap) {
            lastWisp = ts;
            window.EmberSmoke.wisp('cig', cigTipPoint,
              (0.30 + 0.16 * emberHeat) * (still ? 0.5 : 1),
              { dir: -1.52, spreadMul: 0.72, speed: 1.0, rise: 1.25, life: 1.0 });
          }
          if (residualUntil > ts) {
            if (ts - lastResidualWisp > (still ? 170 : 72)) {
              lastResidualWisp = ts;
              var rem = clampNum((residualUntil - ts) / Math.max(1, burnCfg.residualMs), 0, 1);
              window.EmberSmoke.wisp('cig', cigTipPoint,
                (0.55 + 0.35 * residualPower) * (0.3 + 0.7 * rem) * (still ? 0.55 : 1),
                { dir: -1.24, spreadMul: 0.56, speed: 1.3, rise: 1.4, life: 0.9, wind: 10, scale: 1.05 });
            }
          } else {
            residualPower = 0;
          }
        }
      }

      // 5) Звук: интенсивность тления следует за силой затяжки (без перезапуска петли)
      if (puffHolding && ts - lastHoldSound > 75) {
        lastHoldSound = ts;
        syncBurnSound(target);
      }

      if (burnRawP >= 1) {
        burnLoopActive = false;
        raf = null;
        setBurnProgress(1, ts);
        throwButt();
        return;
      }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  }

  function play() {
    // ПРАВКА: в режиме подика клики по сцене обрабатывает блок «Электронные сигареты»
    if (document.body.classList.contains('mode-ecig')) return;
    if (busy || cigPhase !== 'unlit') return;   // ПРАВКА (v5): поджиг возможен только у достанной незажжённой сигареты
    if (count <= 0) return; // пачка пуста — нужна покупка
    busy = true;
    setPhase('igniting');
    burning = false;
    finishGuard = false;
    var myCycle = ++cycleSeq;
    clearTimers();
    burnLoopActive = false;
    burnRawP = 0;
    cigPuffs = 0;
    emberHeat = 1;
    puffCooldownUntil = 0;
    residualUntil = 0; residualPower = 0;
    stage.classList.remove('run', 'done', 'burning', 'puffing');
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
    resetCigarette(); // сбрасывает визуал, состояние затяжки, дым и звук
    lastPuffAt = nowMs();
    playIgniteSound();

    void stage.getBoundingClientRect();

    // ПРАВКА (v4): prefers-reduced-motion больше не «перематывает» сигарету —
    // логика, прогресс и затяжки те же, уменьшается только интенсивность частиц/анимаций.
    stage.classList.add('run');

    later(function () {
      if (myCycle !== cycleSeq || finishGuard) return;
      stage.classList.add('burning');
      burning = true;
      setPhase('burning');
      lastPuffAt = nowMs();
      emberHeat = 1;
      setBurnProgress(0, performance.now());
      startBurnSound();
    }, BURN_DELAY - 180);

    later(function () {
      if (myCycle !== cycleSeq || finishGuard) return;
      animateBurn();
    }, BURN_DELAY);

    later(function () {
      if (myCycle === cycleSeq) stage.classList.remove('run');
    }, LIGHTER_MS + 50);
  }

  function restockPack() {
    if (busy) return;
    hideBuyButton();
    clearTimers();
    count = 20;
    updateCounter();
    resetPackPosition();
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
    showPackClosed();   // ПРАВКА (v5): новая пачка — снова закрытая, сигарета прячется внутри
    // Небольшое появление пачки
    pack.style.opacity = '0';
    pack.style.transform = 'translate(50px,30px) scale(.96)';
    requestAnimationFrame(function () {
      pack.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1), opacity .6s ease';
      pack.style.opacity = '1';
      pack.style.transform = 'translate(0,0) scale(1)';
      setTimeout(function () {
        pack.style.transition = '';
        resetPackPosition();
        busy = false;
      }, 650);
    });
  }

  // ПРАВКА (v5): клик по пустому месту/фону больше не поджигает. Мышь/тач (по #packHit/#cigHit) обрабатывает
  // контроллер нажатий в конце файла; здесь — клавиатура (Enter/Space на сцене).
  stage.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (cigPhase === 'pack_closed') { e.preventDefault(); openPack(); }
    else if (cigPhase === 'unlit') { e.preventDefault(); play(); }
  });

  buyPack.addEventListener('click', function (e) {
    e.stopPropagation();
    restockPack();
  });

  // Кнопка-лупа (компактное меню)
  searchToggle.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = searchDropdown.hidden;
    searchDropdown.hidden = !open;
    searchToggle.setAttribute('aria-expanded', String(open));
    if (open) renderSearch();
  });

  // Закрытие меню по клику вне
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.search-wrap')) {
      searchDropdown.hidden = true;
      searchToggle.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      searchDropdown.hidden = true;
      searchToggle.setAttribute('aria-expanded', 'false');
    }
  });

  // ПРАВКА: полная остановка сигаретного цикла при переключении режима/сбросе
  function stopForSwitch() {
    cycleSeq++;
    clearTimers();
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    burnLoopActive = false;
    busy = false;
    burning = false;
    finishGuard = false;
    burnRawP = 0;
    puffHolding = false;
    puffBoost = 0;
    puffPower = 0;
    puffDepth = 0;
    puffCooldownUntil = 0;
    residualUntil = 0; residualPower = 0;
    emberHeat = 1;
    stopAllCigSound();
    showPackClosed();   // ПРАВКА (v5): после переключения режима пачка снова закрыта
    if (pack) { pack.classList.remove('pack-throw'); pack.style.opacity = ''; pack.style.transform = ''; }
    if (window.EmberSmoke && typeof window.EmberSmoke.clear === 'function') window.EmberSmoke.clear('cig');
    if (count <= 0) { if (pack) pack.style.opacity = '0'; showBuyButton(); } else hideBuyButton();
    notifyPersist();
  }

  function activate() {
    applyPack();
    applyLighter();
    updateCounter();
    resetPackPosition();
    showPackClosed();
    applyMuteUI();
    if (count <= 0) { if (pack) pack.style.opacity = '0'; showBuyButton(); } else hideBuyButton();
  }

  // ПРАВКА: восстановление выбора и счётчиков из версионированного localStorage
  function restore(saved) {
    saved = saved || {};
    if (saved.packCounts && typeof saved.packCounts === 'object') {
      PACKS.forEach(function (p) {
        var v = saved.packCounts[p.id];
        if (typeof v === 'number' && isFinite(v)) packCounts[p.id] = Math.max(0, Math.min(20, Math.round(v)));
      });
    }
    var packFallback = null;
    try { packFallback = localStorage.getItem('ember-pack'); } catch (e) {}
    if (saved.packId && PACKS.some(function (p) { return p.id === saved.packId; })) selectedPackId = saved.packId;
    else if (packFallback && PACKS.some(function (p) { return p.id === packFallback; })) selectedPackId = packFallback; // ПРАВКА (v5): запасной ключ
    if (typeof saved.count === 'number' && isFinite(saved.count)) count = Math.max(0, Math.min(20, Math.round(saved.count)));
    else count = packCounts[selectedPackId] != null ? packCounts[selectedPackId] : 20;
    if (saved.lighter && typeof saved.lighter === 'object') {
      var l = saved.lighter;
      var valid = LIGHTER_TYPES.some(function (it) { return it.id === l.id; });
      if (valid) selectLighter(l.id, { force: true, color: l.color, colorName: l.colorName });
    }
    applyPack();
    applyLighter();
    updateCounter();
    resetPackPosition();
    showPackClosed();
    if (count <= 0) { if (pack) pack.style.opacity = '0'; showBuyButton(); } else hideBuyButton();
  }

  // ПРАВКА (v4): API затяжки сигаретой для контроллера удержания + мост для режимов
  function canPuffNow() {
    if (!burning || finishGuard || document.hidden) return false;
    if (document.body.classList.contains('mode-ecig')) return false;
    if (!mover || mover.classList.contains('throwing') || mover.classList.contains('entering')) return false;
    if (burnRawP >= 0.999 || burnProgress >= 0.999) return false;
    if (nowMs() < puffCooldownUntil) return false; // антидребезг: кулдаун между затяжками
    return true;
  }

  function puffStart() {
    if (!canPuffNow()) return false;
    puffHolding = true;
    puffDepth = 0.15;
    lastPuffAt = nowMs();
    puffBoost = Math.max(puffBoost, 0.18);
    puffPower = Math.max(puffPower, 0.18);
    residualUntil = 0; residualPower = 0; // новая затяжка прерывает остаточный шлейф
    if (stage) stage.classList.add('puffing');
    setPhase('puffing');
    syncBurnSound(currentPuffPower(), true);
    return true;
  }

  function puffUpdate(depth) {
    if (!puffHolding || !burning || finishGuard) return false;
    if (typeof depth === 'number' && isFinite(depth)) puffDepth = clampNum(depth, 0, 1);
    lastPuffAt = nowMs();
    var now = nowMs();
    if (now - lastSoundSync > 70) {
      lastSoundSync = now;
      syncBurnSound(currentPuffPower());
    }
    return true;
  }

  // depth 0..1; opts.cancelled — отмена без выдоха, шлейфа и зачёта затяжки
  function puffEnd(depth, t, opts) {
    opts = opts || {};
    if (opts.cancelled) { puffCancel(); return false; }
    if (!puffHolding) return false;
    var d = (typeof depth === 'number' && isFinite(depth)) ? depth
      : (typeof t === 'number' && isFinite(t) ? t / Math.max(1, burnCfg.puffMaxMs) : 0);
    d = clampNum(d, 0, 1);
    var now = nowMs();
    puffHolding = false;
    puffDepth = d;
    puffCooldownUntil = now + Math.max(0, burnCfg.cooldownMs);
    cigPuffs++;
    lastPuffAt = now;
    if (stage) stage.classList.remove('puffing');
    if (burning && !finishGuard) setPhase('burning');
    if (burning && !finishGuard) {
      // Короткий клик — тоже затяжка: минимальная глубина для видимого направленного выдоха
      var exhaleDepth = Math.max(0.12, d);
      if (window.EmberSmoke) {
        window.EmberSmoke.exhale('cig', exhaleDepth, cigTipPoint, {
          dir: -1.32, spreadMul: 0.7, speedMul: 1.05 + 0.25 * d, sizeMul: 1.02 + 0.12 * d,
          wind: 8 + 14 * d, durMul: 0.9 + 0.2 * d
        });
      }
      residualUntil = now + Math.max(200, burnCfg.residualMs);
      residualPower = 0.35 + 0.65 * d;
      lastResidualWisp = 0;
      syncBurnSound(0, true);
    }
    return true;
  }

  function puffCancel() {
    if (!puffHolding) return;
    puffHolding = false;
    puffDepth = 0;
    puffCooldownUntil = nowMs() + Math.min(120, Math.max(0, burnCfg.cooldownMs));
    if (stage) stage.classList.remove('puffing');
    if (burning && !finishGuard) { setPhase('burning'); syncBurnSound(0, true); }
  }

  // ПРАВКА (v4): настройка параметров горения (используется тестами/отладкой; дефолты — константы выше)
  function configureBurn(opts) {
    if (!opts || typeof opts !== 'object') return getBurnConfig();
    if (typeof opts.passiveMs === 'number' && isFinite(opts.passiveMs)) {
      burnCfg.passiveMs = clampNum(opts.passiveMs, BURN_CONFIG_MIN_MS, BURN_CONFIG_MAX_MS);
    }
    if (typeof opts.puffBoost === 'number' && isFinite(opts.puffBoost)) burnCfg.puffBoost = clampNum(opts.puffBoost, 0, 12);
    if (typeof opts.puffMaxMs === 'number' && isFinite(opts.puffMaxMs)) burnCfg.puffMaxMs = clampNum(opts.puffMaxMs, 400, 10000);
    if (typeof opts.cooldownMs === 'number' && isFinite(opts.cooldownMs)) burnCfg.cooldownMs = clampNum(opts.cooldownMs, 0, 2000);
    if (typeof opts.sagFloor === 'number' && isFinite(opts.sagFloor)) burnCfg.sagFloor = clampNum(opts.sagFloor, 0.2, 1);
    if (typeof opts.sagMs === 'number' && isFinite(opts.sagMs)) burnCfg.sagMs = clampNum(opts.sagMs, 100, 600000);
    if (typeof opts.sagDelayMs === 'number' && isFinite(opts.sagDelayMs)) burnCfg.sagDelayMs = clampNum(opts.sagDelayMs, 0, 120000);
    if (typeof opts.residualMs === 'number' && isFinite(opts.residualMs)) burnCfg.residualMs = clampNum(opts.residualMs, 200, 6000);
    return getBurnConfig();
  }
  function getBurnConfig() {
    return {
      passiveMs: burnCfg.passiveMs, puffBoost: burnCfg.puffBoost, puffMaxMs: burnCfg.puffMaxMs,
      cooldownMs: burnCfg.cooldownMs, sagFloor: burnCfg.sagFloor, sagMs: burnCfg.sagMs,
      sagDelayMs: burnCfg.sagDelayMs, residualMs: burnCfg.residualMs
    };
  }
  function getBurnState() {
    var phase = 'idle';
    if (finishGuard) phase = 'finished';
    else if (puffHolding && burning) phase = 'puffing';
    else if (burning) phase = 'burning';
    else if (busy) phase = 'igniting';
    var smoke = window.EmberSmoke && typeof window.EmberSmoke.stats === 'function' ? window.EmberSmoke.stats('cig') : null;
    return {
      phase: phase, cigPhase: cigPhase, busy: !!busy, burning: !!burning, finishing: !!finishGuard,
      passiveMs: burnCfg.passiveMs, puffBoostCfg: burnCfg.puffBoost, puffMaxMs: burnCfg.puffMaxMs,
      progress: +burnProgress.toFixed(5), rawProgress: +burnRawP.toFixed(5),
      rateMultiplier: +(1 + burnCfg.puffBoost * puffPower).toFixed(3),
      puffing: !!puffHolding, puffDepth: +puffDepth.toFixed(3), puffBoost: +puffBoost.toFixed(3),
      puffPower: +puffPower.toFixed(3), emberHeat: +emberHeat.toFixed(3), puffs: cigPuffs,
      residual: residualUntil > nowMs(), cooldownMs: Math.max(0, Math.round(puffCooldownUntil - nowMs())),
      smoke: smoke
    };
  }

  // При возврате на вкладку cig-sound.js был остановлен — мягко возвращаем звук тления
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (puffHolding) puffCancel();
    } else if (burning && !finishGuard) {
      syncBurnSound(currentPuffPower(), true);
    }
  });

  window.EmberCig = {
    canPuff: canPuffNow,
    puffStart: puffStart,
    puffUpdate: puffUpdate,
    puffEnd: puffEnd,
    puffCancel: puffCancel,
    getPuffMaxMs: function () { return burnCfg.puffMaxMs; },
    configureBurn: configureBurn,
    getBurnConfig: getBurnConfig,
    getBurnState: getBurnState,
    // v3: управление режимом, выбором и сохранением
    selectPack: function (id, opts) { selectPack(id, opts || { force: false }); return true; },
    selectLighter: selectLighter,
    setPlasticColor: setPlasticColor,
    stopForSwitch: stopForSwitch,
    // ПРАВКА (v5): фазы и действия для контроллера нажатий
    ignite: play,
    openPack: openPack,
    abort: abortCigarette,
    getPhase: function () { return cigPhase; },
    activate: activate,
    restore: restore,
    applyMuteUI: applyMuteUI,
    isBusy: function () { return !!busy; },
    getState: function () {
      return {
        packId: selectedPackId, count: count,
        packCounts: PACKS.map(function (p) { return { id: p.id, count: packCounts[p.id] }; })
          .reduce(function (acc, it) { acc[it.id] = it.count; return acc; }, {}),
        lighter: { id: selectedLighter.id, type: selectedLighter.type, color: selectedLighter.color, colorName: selectedLighter.colorName }
      };
    }
  };

  // Начальное состояние
  renderSearch();
  if (searchDropdown) searchDropdown.hidden = true;
  applyPack();
  applyLighter();
  updateCounter();
  showPackClosed();
})();

/* ============================================================
   НОВОЕ: «Электронные сигареты» — каталог, модальное окно и
   игровая сцена подика (XROS 5 + жижа «Злая Монашка»).
   Блок изолирован в собственном IIFE: логика пачек, зажигалок,
   счётчиков и звуков не меняется.
   ============================================================ */
(function () {
  var body = document.body;
  var toggle = document.getElementById('ecig-toggle');
  var modal = document.getElementById('ecig-modal');
  var closeBtn = document.getElementById('ecig-close');
  var backBtn = document.getElementById('ecig-back');
  var titleEl = document.getElementById('ecig-title');
  var subEl = document.getElementById('ecig-sub');
  var crumbsEl = document.getElementById('ecig-crumbs');
  var bodyEl = document.getElementById('ecig-body');
  var noticeEl = document.getElementById('ecig-notice');
  var searchDropdown = document.getElementById('search-dropdown');
  var searchToggle = document.getElementById('search-toggle');
  if (!toggle || !modal || !closeBtn || !backBtn || !titleEl || !subEl || !crumbsEl || !bodyEl) return;

  // Ссылки на сцену подика (разметка добавлена в index.html)
  var stage = document.getElementById('stage');
  var podScene = document.getElementById('pod-scene');
  var podHud = document.getElementById('pod-hud');
  var podHudName = document.getElementById('pod-hud-name');
  var podHudStatus = document.getElementById('pod-hud-status');
  var podHudDot = document.getElementById('pod-hud-dot');
  var podExit = document.getElementById('pod-exit');
  var podToast = document.getElementById('pod-toast');
  var podLiquidLevel = document.getElementById('pod-liquid-level');
  // ПРАВКА: счётчик затяжек, шкала и пилюля остатка флакона
  var puffCounterValue = document.getElementById('puff-counter-value');
  var podHudBottle = document.getElementById('pod-hud-bottle');
  var bottleGaugeFill = document.getElementById('bottle-gauge-fill');
  var cigMover = document.getElementById('cigarette-mover');
  var packEl = document.getElementById('pack');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ПРАВКА: каталог электронных сигарет строится из единого EmberData.PRODUCTS
  var DATA = window.EmberData || {};
  function productsOf(category, includeStub) {
    if (!DATA.productsByCategory) return [];
    return DATA.productsByCategory(category).filter(function (p) { return includeStub || !p.stub; }).map(function (p) {
      var kind = p.category === 'liquid' ? 'liquid' : (p.category === 'pod' ? 'pod' : p.category);
      return {
        id: p.id, kind: kind, name: p.name, meta: p.meta, desc: p.desc,
        flavors: p.flavors || [], aliases: p.aliases || [], aliasNote: p.aliasNote,
        volumeMl: p.volumeMl, fillMl: p.fillMl, price: p.price, stub: !!p.stub
      };
    });
  }
  var CATALOG = {
    pods: {
      title: 'Подики',
      subtitle: 'Устройства и жидкость для заправки',
      sections: [
        {
          id: 'pods-devices',
          title: 'Сами подики',
          subtitle: 'Устройства',
          searchPlaceholder: 'Поиск по подикам: XROS 5…',
          emptyTitle: 'Скоро добавим',
          emptyText: 'Здесь появятся модели подиков: характеристики, цвета и комплектация.',
          items: productsOf('pod', true)
        },
        {
          id: 'pods-liquids',
          title: 'Жижа',
          subtitle: 'Жидкости для заправки',
          searchPlaceholder: 'Поиск по вкусу: арбуз, малина, земляника…',
          emptyTitle: 'Скоро добавим',
          emptyText: 'Здесь появятся вкусы, крепость и объём жидкости для заправки.',
          items: productsOf('liquid', true)
        }
      ]
    },
    disposables: {
      title: 'Одноразки',
      subtitle: 'Готовые устройства с вкусами',
      emptyTitle: 'Скоро добавим',
      emptyText: 'Здесь появятся одноразовые устройства: вкусы, затяжки и заряд.',
      items: productsOf('disposable', false) // заглушка «Скоро» остаётся в поиске, но не товаром
    }
  };

  // Текущий уровень: root → pods → section (pods-devices / pods-liquids) либо root → disposables
  var state = { view: 'root', sectionId: null, query: '' };
  var lastFocus = null;

  // Стейт-машин подика:
  // idle → (выбран подик) pod-only → (выбрана жижа) ready
  // idle → (выбрана жижа) liquid-only → (выбран подик) ready
  // ready → клик по сцене: pouring (заливка) → filled → клик: puffing (затяжка)
  // puffing → filled (остались затяжки) … → ready (жижа закончилась, нужна новая заливка)
  var CART_CAP = 6;          // ПРАВКА: ёмкость картриджа в «единицах» (одна заправка)
  var PUFF_COST_MIN = 0.6;   // ПРАВКА: расход короткой затяжки
  var PUFF_COST_RANGE = 1.4; // ПРАВКА: добавка за глубину (глубокая = 2.0 → ~3 затяжки на заправку)
  var OPEN_MS = 1100;       // ПРАВКА: снятие дрипки + поднос флакона
  var FILL_MS = 1900;       // ПРАВКА: сама заливка (шкала картриджа растёт)
  var CLOSE_MS = 1000;      // ПРАВКА: флакон уходит, дрипка возвращается
  var LIQUID_MAX = 106;     // высота внутренней полости картриджа в SVG
  // ПРАВКА: мост к vape-sound.js (если модуль не подключён/недоступен — тихо пропускаем)
  function vapeCall(name, a, b) {
    try {
      var vs = window.VapeSound;
      if (vs && typeof vs[name] === 'function') vs[name](a, b);
    } catch (e) {}
  }
  function notifyPersist() {
    try { if (window.EmberStudio && typeof window.EmberStudio.persist === 'function') window.EmberStudio.persist(); } catch (e) {}
  }
  var pod = {
    mode: 'cig',            // 'cig' — обычная сцена, 'ecig' — сцена подика
    deviceId: null,
    liquidId: null,
    phase: 'idle',          // idle | liquid-only | pod-only | ready | pouring | filled | puffing
    charge: 0,              // ПРАВКА: остаток в картридже (0..CART_CAP)
    puffsTaken: 0,          // ПРАВКА: сделано затяжек (показывает счётчик в углу)
    puffStage: null,        // hold | exhale (внутри phase 'puffing')
    hold: null,
    stage: null,            // ПРАВКА: open | fill | close (внутри phase 'pouring')
    bottles: {},            // ПРАВКА: остаток жижи по id флакона, мл (нет записи = полный)
    liquidLevel: 0,         // 0..1 — уровень жижи в картридже
    timer: null,
    raf: null,
    toastTimer: null,
    refuseTimer: null
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function plural(n, forms) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }
  function countLabel(n) { return n + ' ' + plural(n, ['позиция', 'позиции', 'позиций']); }
  function puffsLabel(n) { return n + ' ' + plural(n, ['затяжка', 'затяжки', 'затяжек']); }

  function fillsLabel(n) { return n + ' ' + plural(n, ['заправка', 'заправки', 'заправок']); }
  function fmtMl(n) { return String(Math.round(n * 10) / 10); }

  // ПРАВКА: учёт объёма флаконов
  function bottleTotal(item) { return (item && item.volumeMl) || 30; }
  function bottleDose(item) { return (item && item.fillMl) || 6; }
  function bottleMlOf(id) {
    var it = findCatalogItem('liquid', id);
    if (!it) return 0;
    var v = pod.bottles[id];
    return typeof v === 'number' ? v : bottleTotal(it);
  }
  function bottleState(item) {
    var total = bottleTotal(item);
    var ml = bottleMlOf(item.id);
    return { total: total, ml: ml, empty: ml <= 0, fills: Math.ceil(ml / bottleDose(item)) };
  }

  function getSection(id) {
    return CATALOG.pods.sections.find(function (s) { return s.id === id; }) || null;
  }

  function findCatalogItem(kind, id) {
    var section = getSection(kind === 'liquid' ? 'pods-liquids' : 'pods-devices');
    if (!section) return null;
    return section.items.find(function (it) { return it.id === id; }) || null;
  }

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function filterItems(items, query) {
    var q = normalize(query);
    if (!q) return items.slice();
    var tokens = q.split(' ');
    return items.filter(function (item) {
      var hay = normalize([item.name, item.meta, item.desc, (item.flavors || []).join(' '), (item.aliases || []).join(' ')].join(' '));
      return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
    });
  }

  // Миниатюры для каталога (инлайновый SVG, без внешних файлов)
  function podThumbSvg() {
    return '<svg viewBox="0 0 72 108" width="58" height="87" aria-hidden="true">' +
      '<ellipse cx="36" cy="103" rx="13" ry="3.5" fill="#000" opacity=".4"/>' +
      '<rect x="27" y="30" width="18" height="72" rx="8" fill="#7cc6e8" stroke="#2f7ba8" stroke-width="1.4"/>' +
      '<path d="M28.5 42 C31 38 33.5 46 36 42 C38.5 38 41 46 43.5 42" fill="none" stroke="#eaf9ff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M28.5 90 C31 86 33.5 94 36 90 C38.5 86 41 94 43.5 90" fill="none" stroke="#2a7099" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect x="29" y="15" width="14" height="19" rx="5" fill="#232830" stroke="#0c0e11" stroke-width="1.1"/>' +
      '<rect x="31" y="4" width="10" height="14" rx="4.5" fill="#3a424d" stroke="#14171b" stroke-width="1.1"/>' +
      '<rect x="33.8" y="52" width="4.4" height="34" rx="2.2" fill="#0d2637"/>' +
      '<rect x="34.8" y="55" width="2.4" height="7" rx="1.2" fill="#7fe9ff"/>' +
      '<rect x="34.8" y="65.5" width="2.4" height="7" rx="1.2" fill="#7fe9ff"/>' +
      '<rect x="34.8" y="76" width="2.4" height="7" rx="1.2" fill="#7fe9ff"/>' +
      '</svg>';
  }

  function liquidThumbSvg() {
    return '<svg viewBox="0 0 72 108" width="58" height="87" aria-hidden="true">' +
      '<ellipse cx="36" cy="102" rx="23" ry="4" fill="#000" opacity=".4"/>' +
      '<rect x="21" y="36" width="30" height="64" rx="10" fill="#1b1a1f" stroke="#060608" stroke-width="1.4"/>' +
      '<rect x="27" y="25" width="18" height="16" rx="4" fill="#17171a"/>' +
      '<rect x="23" y="19" width="26" height="11" rx="4" fill="#2b2b30" stroke="#050506" stroke-width="1"/>' +
      '<rect x="27" y="5" width="18" height="17" rx="8" fill="#1f1f23" stroke="#050506" stroke-width="1"/>' +
      '<rect x="25" y="49" width="22" height="39" rx="3" fill="#b31924"/>' +
      '<rect x="25" y="57" width="22" height="23" fill="#0d0c0f"/>' +
      '<line x1="26" y1="58" x2="46" y2="58" stroke="#d9b86a" stroke-opacity=".7" stroke-width=".8"/>' +
      '<line x1="26" y1="79.5" x2="46" y2="79.5" stroke="#d9b86a" stroke-opacity=".7" stroke-width=".8"/>' +
      '<circle cx="36" cy="68" r="9" fill="#8f121c"/>' +
      '<path d="M36 60 C31 60 28.5 64 28.5 68 C28.5 72 31 75.5 36 75.5 C41 75.5 43.5 72 43.5 68 C43.5 64 41 60 36 60 Z" fill="#0b0b0d"/>' +
      '<ellipse cx="36" cy="68" rx="3.2" ry="4.2" fill="#f0e9dc"/>' +
      '<path d="M31.5 76 L36 80 L40.5 76" fill="none" stroke="#f0e9dc" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="35.2" y="68.6" width="1.6" height="1.6" fill="#b31924"/>' +
      '</svg>';
  }

  function renderItem(item) {
    var kind = item.kind === 'liquid' ? 'liquid' : (item.kind === 'pod' ? 'pod' : '');
    var selected = (kind === 'pod' && pod.deviceId === item.id) || (kind === 'liquid' && pod.liquidId === item.id);
    var meta = item.meta ? '<span class="ecig-item-meta">' + escapeHtml(item.meta) + '</span>' : '';
    var flavors = (item.flavors && item.flavors.length)
      ? '<span class="ecig-item-flavors">' + item.flavors.map(function (f) { return '<span class="ecig-chip">' + escapeHtml(f) + '</span>'; }).join('') + '</span>'
      : '';
    var alias = item.aliasNote ? '<span class="ecig-item-alias">запрос: «' + escapeHtml(item.aliasNote) + '»</span>' : '';
    var tags = (flavors || alias) ? '<span class="ecig-item-tags">' + flavors + alias + '</span>' : '';
    var desc = item.desc ? '<span class="ecig-item-desc">' + escapeHtml(item.desc) + '</span>' : '';
    // ПРАВКА: остаток во флаконе (мл / заправки) или метка «Закончился»
    var volume = '';
    var emptyBottle = false;
    if (kind === 'liquid') {
      var bs = bottleState(item);
      emptyBottle = bs.empty;
      volume = '<span class="ecig-item-volume' + (bs.empty ? ' is-empty' : '') + '">' +
        (bs.empty ? 'Закончился · 0 / ' + bs.total + ' мл' : 'Флакон: ' + fmtMl(bs.ml) + ' / ' + bs.total + ' мл · ' + fillsLabel(bs.fills)) + '</span>';
    }
    var content = '<span class="ecig-item-body">' +
      '<span class="ecig-item-head"><span class="ecig-item-name">' + escapeHtml(item.name || 'Без названия') + '</span>' + meta + '</span>' +
      desc + tags + volume +
      '</span>';
    if (!kind) {
      return '<li class="ecig-item is-static">' + content + '</li>';
    }
    var preview = '<span class="ecig-item-preview" aria-hidden="true">' + (kind === 'pod' ? podThumbSvg() : liquidThumbSvg()) + '</span>';
    return '<li class="ecig-item' + (selected ? ' is-selected' : '') + '">' +
      '<button class="ecig-item-btn" type="button" data-ecig-select="' + escapeHtml(item.id) + '" data-ecig-kind="' + kind + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        preview + content +
        '<span class="ecig-item-cta">' + (emptyBottle ? 'Взять новый флакон' : (selected ? 'В сцене' : 'Выбрать')) + '<span class="ecig-item-cta-arrow" aria-hidden="true">→</span></span>' +
      '</button></li>';
  }

  function renderItems(items) {
    if (!items || !items.length) return '';
    return '<ul class="ecig-list">' + items.map(renderItem).join('') + '</ul>';
  }

  function renderEmpty(title, text) {
    return '<div class="ecig-empty">' +
      '<span class="ecig-empty-mark" aria-hidden="true">—</span>' +
      '<h3>' + escapeHtml(title) + '</h3>' +
      '<p>' + escapeHtml(text) + '</p>' +
      '</div>';
  }

  function renderSectionList(section, query) {
    var list = filterItems(section.items, query);
    if (list.length) return renderItems(list);
    if (normalize(query)) {
      return renderEmpty('Ничего не найдено', 'По запросу «' + String(query).trim() + '» ничего нет. Измените запрос или вернитесь к списку.');
    }
    return renderEmpty(section.emptyTitle, section.emptyText);
  }

  function countSummary(section, query) {
    var found = filterItems(section.items, query).length;
    return normalize(query) ? 'Найдено: ' + found + ' из ' + section.items.length : countLabel(section.items.length);
  }

  function renderSectionView(section) {
    if (!section.items.length) return renderEmpty(section.emptyTitle, section.emptyText);
    return '<div class="ecig-toolbar">' +
        '<label class="ecig-filter-wrap">' +
          '<svg class="ecig-filter-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><line x1="16.2" y1="16.2" x2="21" y2="21"/></svg>' +
          '<input id="ecig-filter" class="ecig-filter" type="search" autocomplete="off" placeholder="' + escapeHtml(section.searchPlaceholder || 'Поиск по названию или вкусу') + '" aria-label="Поиск по разделу" value="' + escapeHtml(state.query) + '">' +
        '</label>' +
        '<span id="ecig-count" class="ecig-count">' + escapeHtml(countSummary(section, state.query)) + '</span>' +
      '</div>' +
      '<div id="ecig-list-wrap" class="ecig-list-wrap">' + renderSectionList(section, state.query) + '</div>';
  }

  function updateSectionList(section) {
    var wrap = document.getElementById('ecig-list-wrap');
    if (wrap) wrap.innerHTML = renderSectionList(section, state.query);
    var count = document.getElementById('ecig-count');
    if (count) count.textContent = countSummary(section, state.query);
  }

  function card(num, goTarget, title, desc, meta) {
    return '<button class="ecig-card" type="button" data-ecig-go="' + escapeHtml(goTarget) + '">' +
      '<span class="ecig-card-num">' + escapeHtml(num) + '</span>' +
      '<span class="ecig-card-body">' +
        '<span class="ecig-card-title">' + escapeHtml(title) + '</span>' +
        '<span class="ecig-card-desc">' + escapeHtml(desc) + '</span>' +
      '</span>' +
      '<span class="ecig-card-bottom">' +
        '<span class="ecig-card-meta">' + escapeHtml(meta) + '</span>' +
        '<span class="ecig-card-arrow" aria-hidden="true">→</span>' +
      '</span>' +
      '</button>';
  }

  function sectionCard(section, num) {
    var meta = section.items.length ? countLabel(section.items.length) : 'Скоро добавим';
    return '<button class="ecig-card" type="button" data-ecig-section="' + escapeHtml(section.id) + '">' +
      '<span class="ecig-card-num">' + escapeHtml(num) + '</span>' +
      '<span class="ecig-card-body">' +
        '<span class="ecig-card-title">' + escapeHtml(section.title) + '</span>' +
        '<span class="ecig-card-desc">' + escapeHtml(section.subtitle) + '</span>' +
      '</span>' +
      '<span class="ecig-card-bottom">' +
        '<span class="ecig-card-meta">' + escapeHtml(meta) + '</span>' +
        '<span class="ecig-card-arrow" aria-hidden="true">→</span>' +
      '</span>' +
      '</button>';
  }

  function crumbs(parts) {
    return parts.map(function (part, i) {
      var sep = i ? '<span class="ecig-crumb-sep" aria-hidden="true">/</span>' : '';
      if (!part.action) {
        return sep + '<span class="ecig-crumb-current">' + escapeHtml(part.label) + '</span>';
      }
      return sep + '<button class="ecig-crumb" type="button" data-ecig-go="' + escapeHtml(part.action) + '">' + escapeHtml(part.label) + '</button>';
    }).join('');
  }

  function hideNotice() {
    if (!noticeEl) return;
    noticeEl.hidden = true;
    noticeEl.textContent = '';
  }
  function showNotice(text) {
    if (!noticeEl) return;
    noticeEl.textContent = text;
    noticeEl.hidden = false;
  }

  function render() {
    var view = state.view;
    var section = state.sectionId ? getSection(state.sectionId) : null;
    backBtn.hidden = (view === 'root');

    if (view === 'root') {
      var podItems = CATALOG.pods.sections.reduce(function (sum, s) { return sum + s.items.length; }, 0);
      titleEl.textContent = 'Электронные сигареты';
      subEl.textContent = 'Подики, жидкость и готовые решения — в одном разделе.';
      crumbsEl.innerHTML = crumbs([{ label: 'Электронные сигареты' }]);
      bodyEl.innerHTML = '<div class="ecig-grid">' +
        card('01', 'pods', 'Подики', 'Устройства и жидкость для заправки', '2 подраздела · ' + countLabel(podItems)) +
        card('02', 'disposables', 'Одноразки', 'Готовые устройства с вкусами', 'Скоро добавим') +
        '</div>';
    } else if (view === 'pods') {
      titleEl.textContent = 'Подики';
      subEl.textContent = CATALOG.pods.subtitle;
      crumbsEl.innerHTML = crumbs([
        { label: 'Электронные сигареты', action: 'root' },
        { label: 'Подики' }
      ]);
      bodyEl.innerHTML = '<div class="ecig-grid">' +
        CATALOG.pods.sections.map(function (s, i) { return sectionCard(s, '0' + (i + 1)); }).join('') +
        '</div>';
    } else if (view === 'disposables') {
      titleEl.textContent = CATALOG.disposables.title;
      subEl.textContent = CATALOG.disposables.subtitle;
      crumbsEl.innerHTML = crumbs([
        { label: 'Электронные сигареты', action: 'root' },
        { label: CATALOG.disposables.title }
      ]);
      bodyEl.innerHTML = CATALOG.disposables.items.length
        ? renderItems(CATALOG.disposables.items)
        : renderEmpty(CATALOG.disposables.emptyTitle, CATALOG.disposables.emptyText);
    } else if (view === 'section' && section) {
      titleEl.textContent = section.title;
      subEl.textContent = section.subtitle;
      crumbsEl.innerHTML = crumbs([
        { label: 'Электронные сигареты', action: 'root' },
        { label: 'Подики', action: 'pods' },
        { label: section.title }
      ]);
      bodyEl.innerHTML = renderSectionView(section);
      var filterInput = document.getElementById('ecig-filter');
      if (filterInput) {
        filterInput.addEventListener('input', function () {
          state.query = filterInput.value;
          updateSectionList(section);
        });
      }
    } else {
      // Защита от неизвестного состояния — возвращаемся на главный уровень
      state.view = 'root';
      state.sectionId = null;
      state.query = '';
      render();
      return;
    }

    bodyEl.scrollTop = 0;
  }

  function focusView() {
    var firstCard = bodyEl.querySelector('button');
    if (firstCard) { firstCard.focus(); return; }
    if (!backBtn.hidden) { backBtn.focus(); return; }
    closeBtn.focus();
  }

  function go(target) {
    state.query = '';
    hideNotice();
    if (target === 'pods') {
      state.view = 'pods';
      state.sectionId = null;
    } else if (target === 'disposables') {
      state.view = 'disposables';
      state.sectionId = null;
    } else {
      state.view = 'root';
      state.sectionId = null;
    }
    render();
    focusView();
  }

  function goSection(id) {
    if (!getSection(id)) return;
    state.query = '';
    hideNotice();
    state.view = 'section';
    state.sectionId = id;
    render();
    focusView();
  }

  function goBack() {
    state.query = '';
    hideNotice();
    if (state.view === 'section') {
      state.view = 'pods';
      state.sectionId = null;
    } else {
      state.view = 'root';
      state.sectionId = null;
    }
    render();
    focusView();
  }

  function open() {
    lastFocus = document.activeElement;
    state.view = 'root';
    state.sectionId = null;
    state.query = '';
    hideNotice();
    render();
    // Меню поиска не должно оставаться открытым под модальным окном
    if (searchDropdown) searchDropdown.hidden = true;
    if (searchToggle) searchToggle.setAttribute('aria-expanded', 'false');
    modal.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
  }

  function close() {
    if (modal.hidden) return;
    modal.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  // ---- Игровая логика подика ----
  function derivePhase() {
    if (pod.deviceId && pod.liquidId) return 'ready';
    if (pod.deviceId) return 'pod-only';
    if (pod.liquidId) return 'liquid-only';
    return 'idle';
  }

  function syncPodClasses() {
    var active = pod.mode === 'ecig';
    body.classList.toggle('mode-ecig', active);
    body.classList.toggle('has-pod', active && !!pod.deviceId);
    body.classList.toggle('has-liquid', active && !!pod.liquidId);
    body.classList.toggle('pod-ready', active && pod.phase === 'ready');
    body.classList.toggle('pod-filled', active && (pod.phase === 'filled' || pod.phase === 'puffing'));
    body.classList.toggle('pod-pouring', active && pod.phase === 'pouring');
    body.classList.toggle('pod-puffing', active && pod.phase === 'puffing');
    // ПРАВКА: стадии заправки (дрипка / флакон анимируются из CSS)
    ['open', 'fill', 'close'].forEach(function (s) {
      body.classList.toggle('pod-stage-' + s, active && pod.phase === 'pouring' && pod.stage === s);
    });
  }

  function applyLiquidLevel() {
    if (!podLiquidLevel) return;
    var level = Math.max(0, Math.min(1, pod.liquidLevel || 0));
    var height = LIQUID_MAX * level;
    podLiquidLevel.setAttribute('height', height.toFixed(2));
    podLiquidLevel.setAttribute('y', (-26 - height).toFixed(2));
    podLiquidLevel.setAttribute('opacity', level > 0.005 ? '0.94' : '0');
  }

  // ПРАВКА: шкала флакона, пилюля «Флакон N / M мл» и метка «пусто». shown — мл для плавной анимации
  function applyBottle(shown) {
    var item = pod.liquidId ? findCatalogItem('liquid', pod.liquidId) : null;
    var actual = item ? bottleMlOf(item.id) : 0;
    var ml = (typeof shown === 'number') ? shown : actual;
    var total = bottleTotal(item);
    var level = item ? Math.max(0, Math.min(1, ml / total)) : 0;
    if (bottleGaugeFill) {
      var h = 84 * level;
      bottleGaugeFill.setAttribute('height', h.toFixed(2));
      bottleGaugeFill.setAttribute('y', (107 - h).toFixed(2));
    }
    var active = pod.mode === 'ecig';
    var isEmpty = !!item && actual <= 0;
    body.classList.toggle('bottle-empty', active && isEmpty);
    if (podHudBottle) {
      podHudBottle.hidden = !(active && item);
      podHudBottle.classList.toggle('is-empty', isEmpty);
      if (item) podHudBottle.textContent = isEmpty ? 'Флакон пуст' : 'Флакон ' + fmtMl(ml) + ' / ' + total + ' мл';
    }
  }

  function updatePodUI() {
    var phase = pod.phase;
    var active = pod.mode === 'ecig';
    // ПРАВКА: счётчик затяжек в углу (CSS показывает его вместо счётчика сигарет в режиме подика)
    if (puffCounterValue) {
      puffCounterValue.textContent = String(pod.puffsTaken); // затяжка добавляется по завершении удержания
      puffCounterValue.classList.remove('low');
    }
    applyBottle();
    if (podHud) podHud.hidden = !active;
    if (stage) {
      var labels = {
        'idle': 'Сцена с подиком',
        'liquid-only': 'Сначала выбери и залей жижу',
        'pod-only': 'Сначала выбери и залей жижу',
        'ready': 'Заправить подик',
        'pouring': 'Идёт заправка подика',
        'filled': 'Удерживайте для затяжки',
        'puffing': 'Идёт затяжка'
      };
      if (active) stage.setAttribute('aria-label', labels[phase] || 'Сцена с подиком'); // ПРАВКА (v5): подпись режима сигарет ведёт setPhase()
    }
    if (!podHud) return;
    podHud.setAttribute('data-phase', phase);
    var device = pod.deviceId ? findCatalogItem('pod', pod.deviceId) : null;
    if (podHudName) podHudName.textContent = device ? device.name : 'не выбран';
    var statusText = 'Выберите подик и жижу';
    if (phase === 'liquid-only') statusText = 'Сначала выбери подик';
    else if (phase === 'pod-only') statusText = 'Выберите жижу';
    else if (phase === 'ready') statusText = (pod.liquidId && bottleMlOf(pod.liquidId) <= 0) ? 'Флакон пуст — возьмите новый' : 'Нажмите — заправить';
    else if (phase === 'pouring') statusText = pod.stage === 'open' ? 'Снимаем дрипку…' : (pod.stage === 'close' ? 'Возвращаем дрипку…' : 'Заливаем жижу…');
    else if (phase === 'filled') statusText = 'Заправлено · ' + Math.round(pod.charge / CART_CAP * 100) + '%';
    else if (phase === 'puffing') statusText = pod.puffStage === 'exhale' ? 'Выдох…' : 'Затяжка…';
    if (podHudStatus) podHudStatus.textContent = statusText;
    if (podHudDot) podHudDot.className = 'pod-hud-dot is-' + phase;
  }

  function showToast(text, tone, duration) {
    if (!podToast) return;
    if (pod.toastTimer) { clearTimeout(pod.toastTimer); pod.toastTimer = null; }
    podToast.textContent = text;
    podToast.className = 'pod-toast' + (tone ? ' is-' + tone : '');
    podToast.setAttribute('role', tone === 'refusal' ? 'alert' : 'status');
    podToast.hidden = false;
    void podToast.offsetWidth;
    podToast.classList.add('is-visible');
    if (duration) {
      pod.toastTimer = setTimeout(function () {
        podToast.hidden = true;
        podToast.classList.remove('is-visible');
        pod.toastTimer = null;
      }, duration);
    }
  }

  function hideToast() {
    if (pod.toastTimer) { clearTimeout(pod.toastTimer); pod.toastTimer = null; }
    if (!podToast) return;
    podToast.hidden = true;
    podToast.classList.remove('is-visible');
  }

  function refuse(message) {
    showToast(message || 'Сначала выбери и залей жижу', 'refusal', 2800);
    if (!podScene) return;
    podScene.classList.remove('pod-refuse');
    void podScene.getBoundingClientRect();
    podScene.classList.add('pod-refuse');
    if (pod.refuseTimer) clearTimeout(pod.refuseTimer);
    pod.refuseTimer = setTimeout(function () {
      podScene.classList.remove('pod-refuse');
      pod.refuseTimer = null;
    }, 560);
  }

  function clearPodAsync() {
    if (pod.timer) { clearTimeout(pod.timer); pod.timer = null; }
    if (pod.raf) { cancelAnimationFrame(pod.raf); pod.raf = null; }
  }

  function resetCartridge() {
    clearPodAsync();
    pod.charge = 0;
    pod.hold = null;
    pod.puffStage = null;
    pod.liquidLevel = 0;
    pod.phase = derivePhase();
    applyLiquidLevel();
    syncPodClasses();
    updatePodUI();
  }

  function enterEcigMode() {
    if (window.EmberCigSound && typeof window.EmberCigSound.stopAll === 'function') window.EmberCigSound.stopAll();
    vapeCall('stopAll'); // ПРАВКА: не оставляем звук прошлой затяжки/заливки
    pod.mode = 'ecig';
    syncPodClasses();
    updatePodUI();
    notifyPersist();
  }

  function exitEcigMode() {
    if (pod.mode !== 'ecig') return;
    clearPodAsync(); // ПРАВКА: останавливаем таймеры и rAF заправки/затяжки
    vapeCall('stopAll');
    if (window.EmberCigSound && typeof window.EmberCigSound.stopAll === 'function') window.EmberCigSound.stopAll();
    resetLed();
    pod.hold = null;
    if (pod.phase === 'pouring') {
      if (pod.stage === 'close') {            // заливка уже завершена — картридж полный
        pod.phase = 'filled';
        pod.liquidLevel = 1;
      } else {                                // заливка не дошла до конца — ничего не списано
        pod.phase = 'ready';
        pod.charge = 0;
        pod.liquidLevel = 0;
      }
      pod.stage = null;
    } else if (pod.phase === 'puffing') {     // ПРАВКА: прерванная затяжка
      pod.puffStage = null;
      if (pod.charge > 0.02) {
        pod.phase = 'filled';
        pod.liquidLevel = pod.charge / CART_CAP;
      } else {
        pod.phase = 'ready';
        pod.charge = 0;
        pod.liquidLevel = 0;
      }
    }
    if (window.EmberSmoke) window.EmberSmoke.clear('pod');
    pod.mode = 'cig';
    if (pod.refuseTimer) { clearTimeout(pod.refuseTimer); pod.refuseTimer = null; }
    if (podScene) podScene.classList.remove('pod-refuse');
    hideToast();
    syncPodClasses();
    applyLiquidLevel();
    updatePodUI();
    notifyPersist();
  }

  // Не даём включить подик, пока на сцене идёт цикл сигареты
  function cigaretteBusy() {
    if (!stage) return false;
    if (stage.classList.contains('run') || stage.classList.contains('burning') || stage.classList.contains('done')) return true;
    if (cigMover && (cigMover.classList.contains('throwing') || cigMover.classList.contains('entering'))) return true;
    if (packEl && packEl.classList.contains('pack-throw')) return true;
    return false;
  }

  function chooseItem(kind, id) {
    if (kind !== 'pod' && kind !== 'liquid') return;
    var item = findCatalogItem(kind, id);
    if (!item) return;
    if (cigaretteBusy()) {
      showNotice('Сигарета ещё догорает — дождитесь завершения и выберите подик или жижу снова.');
      return;
    }
    if (pod.phase === 'pouring') {
      showNotice('Идёт заправка — дождитесь её окончания.');
      return;
    }
    hideNotice();
    var changed = false;
    var newBottle = false;
    var entering = pod.mode !== 'ecig';
    // ПРАВКА: пустой флакон заменяется новым при повторном выборе («Взять новый флакон»)
    if (kind === 'liquid' && bottleMlOf(id) <= 0) {
      delete pod.bottles[id];
      newBottle = true;
    }
    if (kind === 'pod') {
      if (pod.deviceId !== id) { pod.deviceId = id; changed = true; }
    } else if (pod.liquidId !== id) {
      pod.liquidId = id;
      changed = true;
    }
    if (changed) {
      resetCartridge();
    } else if (pod.phase === 'idle') {
      pod.phase = derivePhase();
      syncPodClasses();
      updatePodUI();
    }
    enterEcigMode();
    close();
    if (newBottle && !changed) {
      showToast('Новый флакон: ' + bottleTotal(item) + ' мл — нажмите на сцену, чтобы заправить подик', 'ok', 3400);
    } else if (changed || entering) {
      if (pod.phase === 'ready') {
        showToast('Готово — нажмите на сцену: снимем дрипку и заправим подик', 'ok', 3400);
      } else if (pod.phase === 'pod-only') {
        showToast('Подик выбран. Теперь выберите жижу в каталоге', 'info', 3200);
      } else if (pod.phase === 'liquid-only') {
        showToast('Жижа выбрана. Теперь выберите подик в каталоге', 'info', 3200);
      } else if (pod.phase === 'filled' && entering) {
        showToast('В картридже ' + Math.round(pod.charge / CART_CAP * 100) + '% — удерживайте нажатие на сцене для затяжки', 'ok', 3200);
      }
    }
  }

  // ПРАВКА: заправка по стадиях open → fill → close (дрипка снимается, флакон подносится, жижа льётся, всё возвращается)
  function startPour() {
    var item = pod.liquidId ? findCatalogItem('liquid', pod.liquidId) : null;
    if (!item) return;
    var startMl = bottleMlOf(item.id);
    if (startMl <= 0) {
      vapeCall('empty'); // ПРАВКА: сухой щелчок «пусто»
      refuse('Флакон закончился — возьмите новый в разделе «Жижа»');
      return;
    }
    var dose = Math.min(bottleDose(item), startMl);
    var liquidId = item.id;
    clearPodAsync();
    vapeCall('dripOff'); // ПРАВКА: щелчок снятия дрипки + звук заправки (vape-sound.js)
    pod.phase = 'pouring';
    pod.stage = 'open';
    pod.charge = 0;
    pod.liquidLevel = 0;
    applyLiquidLevel();
    syncPodClasses();
    updatePodUI();
    showToast('Снимаем дрипку…', 'info', 1400);
    var slow = !reduceMotion.matches;
    var openMs = slow ? OPEN_MS : 150;
    var fillMs = slow ? FILL_MS : 450;
    var closeMs = slow ? CLOSE_MS : 150;

    function finish() {
      if (pod.phase !== 'pouring') return;
      clearPodAsync();
      vapeCall('pourStop');
      pod.phase = 'filled';
      pod.stage = null;
      syncPodClasses();
      updatePodUI();
      notifyPersist();
      showToast(bottleMlOf(liquidId) <= 0
        ? 'Заправлено! Это был последний объём флакона — нажмите, чтобы затянуться'
        : 'Заправлено! Удерживайте нажатие на сцене: чем дольше, тем глубже затяжка', 'ok', 3600);
    }
    function startClose() {
      if (pod.phase !== 'pouring') return;
      clearPodAsync();
      // списываем объём флакона и фиксируем полный картридж
      pod.bottles[liquidId] = Math.max(0, Math.round((startMl - dose) * 100) / 100);
      vapeCall('pourStop'); vapeCall('dripOn'); // ПРАВКА: конец «бульканья» + возврат дрипки
      notifyPersist();
      pod.stage = 'close';
      pod.charge = CART_CAP;
      pod.liquidLevel = 1;
      applyLiquidLevel();
      syncPodClasses();
      updatePodUI();
      pod.timer = setTimeout(finish, closeMs);
    }
    function startFill() {
      if (pod.phase !== 'pouring') return;
      clearPodAsync();
      pod.stage = 'fill';
      vapeCall('pourStart', fillMs); // ПРАВКА: мягкое «бульканье» на время заливки
      syncPodClasses();
      updatePodUI();
      var start = null;
      function step(ts) {
        if (pod.phase !== 'pouring' || pod.stage !== 'fill') return;
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / fillMs);
        var eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        pod.liquidLevel = eased;
        applyLiquidLevel();
        applyBottle(startMl - dose * eased); // шкала флакона плавно убывает
        if (p < 1) {
          pod.raf = requestAnimationFrame(step);
        } else {
          pod.raf = null;
          startClose();
        }
      }
      pod.raf = requestAnimationFrame(step);
      pod.timer = setTimeout(startClose, fillMs + 200); // страховка, если rAF приостановлен
    }
    pod.timer = setTimeout(startFill, openMs);
  }

  // ============ ПРАВКА: затяжка подика по удержанию ============
  var ledSegs = Array.prototype.slice.call(document.querySelectorAll('.xros-led-seg'));
  var ledHalo = document.querySelector('.xros-led-halo');
  var mouthGlow = document.getElementById('pod-mouth-glow');

  function mouthPoint() {
    var r = (mouthGlow || podScene).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.35 };
  }
  // глубина → число горящих сегментов LED, яркость и пульсация (inline opacity перебивает атрибуты)
  function setLed(depth) {
    var pulse = 0.86 + 0.14 * Math.sin(performance.now() / (95 - 55 * depth));
    ledSegs.forEach(function (seg, i) {
      var lit = i === 0 || depth > (i === 1 ? 0.3 : 0.62);
      seg.style.opacity = lit ? Math.min(1, (0.55 + 0.45 * depth) * pulse).toFixed(3) : '0.16';
    });
    if (ledHalo) ledHalo.style.opacity = Math.min(1, 0.3 + 0.7 * depth * pulse).toFixed(3);
    if (mouthGlow) mouthGlow.style.opacity = (0.25 + 0.7 * depth).toFixed(3);
  }
  function resetLed() {
    ledSegs.forEach(function (seg) { seg.style.opacity = ''; });
    if (ledHalo) ledHalo.style.opacity = '';
    if (mouthGlow) mouthGlow.style.opacity = '';
  }
  function puffCost(depth) { return PUFF_COST_MIN + PUFF_COST_RANGE * depth; }
  function depthWord(depth) { return depth < 0.25 ? 'Лёгкая' : (depth < 0.6 ? 'Средняя' : 'Глубокая'); }

  function finishPuff() {
    if (pod.phase !== 'puffing') return;
    clearPodAsync();
    resetLed();
    pod.puffStage = null;
    if (pod.charge > 0.02) {
      pod.phase = 'filled';
    } else {
      pod.phase = 'ready';
      pod.charge = 0;
      pod.liquidLevel = 0;
      vapeCall('empty'); // ПРАВКА: картридж/флакон пуст — сухой щелчок
      showToast(bottleMlOf(pod.liquidId) <= 0
        ? 'Флакон закончился — возьмите новый в «Электронные сигареты → Подики → Жижа»'
        : 'Картридж пуст — нажмите, чтобы заправить снова', 'info', 3800);
    }
    applyLiquidLevel();
    syncPodClasses();
    updatePodUI();
    notifyPersist();
  }

  // тап (короткое нажатие): заправка или отказ
  function handleStagePress() {
    if (pod.mode !== 'ecig') return;
    if (pod.phase === 'pouring' || pod.phase === 'puffing') return;
    if (!pod.deviceId || !pod.liquidId) {
      refuse('Сначала выбери и залей жижу');
      return;
    }
    if (pod.phase === 'ready') {
      if (bottleMlOf(pod.liquidId) <= 0) { vapeCall('empty'); refuse('Флакон закончился — возьмите новый в разделе «Жижа»'); return; }
      startPour();
      return;
    }
    if (pod.phase === 'filled') {
      showToast('Удерживайте нажатие на сцене — чем дольше, тем глубже затяжка', 'info', 2600);
      return;
    }
    refuse('Сначала выбери и залей жижу');
  }

  // ПРАВКА: восстановление состояния подика из версионированного localStorage
  function restorePodState(saved) {
    saved = saved || {};
    var device = saved.deviceId && findCatalogItem('pod', saved.deviceId) ? saved.deviceId : null;
    var liquid = saved.liquidId && findCatalogItem('liquid', saved.liquidId) ? saved.liquidId : null;
    pod.deviceId = device;
    pod.liquidId = liquid;
    pod.puffsTaken = (typeof saved.puffsTaken === 'number' && isFinite(saved.puffsTaken))
      ? Math.max(0, Math.round(saved.puffsTaken)) : 0;
    pod.bottles = {};
    if (saved.bottles && typeof saved.bottles === 'object') {
      Object.keys(saved.bottles).forEach(function (id) {
        var it = findCatalogItem('liquid', id);
        var ml = saved.bottles[id];
        if (it && typeof ml === 'number' && isFinite(ml)) pod.bottles[id] = Math.max(0, Math.min(bottleTotal(it), ml));
      });
    }
    clearPodAsync();
    pod.hold = null; pod.puffStage = null; pod.stage = null;
    pod.charge = 0; pod.liquidLevel = 0;
    pod.phase = derivePhase();
    resetLed();
    applyLiquidLevel();
    syncPodClasses();
    updatePodUI();
  }

  // API для контроллера удержания (глубина depth: 0..1) и для переключателя режимов
  window.EmberPod = {
    canPuff: function () { return pod.mode === 'ecig' && pod.phase === 'filled' && pod.charge > 0.02; },
    tap: handleStagePress,
    puffStart: function () {
      clearPodAsync();
      hideToast();
      vapeCall('puffStart'); // ПРАВКА: звук затяжки (vape-sound.js)
      pod.phase = 'puffing';
      pod.puffStage = 'hold';
      pod.hold = { startCharge: pod.charge, lastWisp: 0 };
      syncPodClasses();
      updatePodUI();
      setLed(0);
    },
    puffUpdate: function (depth) {
      if (pod.phase !== 'puffing' || pod.puffStage !== 'hold' || !pod.hold) return false;
      var left = Math.max(0, pod.hold.startCharge - puffCost(depth)); // расход растёт с удержанием
      pod.charge = left;
      pod.liquidLevel = left / CART_CAP;
      applyLiquidLevel();
      setLed(depth);
      vapeCall('puffUpdate', depth);
      var now = performance.now();
      if (window.EmberSmoke && now - pod.hold.lastWisp > 150) {
        pod.hold.lastWisp = now;
        window.EmberSmoke.wisp('pod', mouthPoint, 0.5 + depth);
      }
      return left > 0.001;
    },
    puffEnd: function (depth) {
      if (pod.phase !== 'puffing' || pod.puffStage !== 'hold' || !pod.hold) return;
      var hold = pod.hold;
      pod.hold = null;
      vapeCall('puffEnd', depth); // ПРАВКА: спад потока + короткий выдох
      pod.charge = Math.max(0, hold.startCharge - puffCost(depth));
      if (pod.charge < 0.02) pod.charge = 0;
      pod.liquidLevel = pod.charge / CART_CAP;
      applyLiquidLevel();
      pod.puffsTaken++;                       // затяжка засчитывается по завершении удержания
      pod.puffStage = 'exhale';
      setLed(depth * 0.5);
      if (window.EmberSmoke) window.EmberSmoke.exhale('pod', depth, mouthPoint);
      updatePodUI();
      notifyPersist();
      showToast(depthWord(depth) + ' затяжка · в картридже ' + Math.round(pod.charge / CART_CAP * 100) + '%', 'info', 1800);
      pod.timer = setTimeout(finishPuff, reduceMotion.matches ? 400 : 900 + 1900 * depth);
    },
    // ПРАВКА (v4): отмена удержания (pointercancel/blur/скрытие вкладки) — без «залипания» puffing и без траты заряда
    puffCancel: function () {
      if (pod.phase !== 'puffing' || pod.puffStage !== 'hold') return;
      clearPodAsync();
      var hold = pod.hold;
      pod.hold = null;
      pod.puffStage = null;
      if (hold) {
        pod.charge = hold.startCharge;
        pod.liquidLevel = pod.charge / CART_CAP;
      }
      pod.phase = pod.charge > 0.02 ? 'filled' : 'ready';
      vapeCall('stopAll');
      resetLed();
      applyLiquidLevel();
      syncPodClasses();
      updatePodUI();
    },
    // v3: мост для единого поиска, стартового экрана и переключения режимов
    choose: function (kind, id) { chooseItem(kind, id); },
    openCatalog: function (target) { open(); if (target) go(target); },
    activate: function () { enterEcigMode(); },
    deactivate: function () { exitEcigMode(); vapeCall('stopAll'); notifyPersist(); },
    restore: restorePodState,
    getState: function () {
      var bottles = {};
      Object.keys(pod.bottles).forEach(function (id) { bottles[id] = pod.bottles[id]; });
      return { deviceId: pod.deviceId, liquidId: pod.liquidId, puffsTaken: pod.puffsTaken, bottles: bottles, phase: pod.phase };
    }
  };

  if (podExit) {
    podExit.addEventListener('click', function (e) {
      e.stopPropagation();
      exitEcigMode();
      // ПРАВКА: сообщаем координатору режимов, чтобы синхронизировать кнопку, поиск и сохранение
      if (window.EmberStudio && typeof window.EmberStudio.afterPodExit === 'function') window.EmberStudio.afterPodExit();
    });
  }

  // ПРАВКА: клик по #ecig-toggle обрабатывает координатор режимов (переключение, а не каталог)

  modal.addEventListener('click', function (e) {
    if (e.target.closest('[data-ecig-close]')) {
      close();
      return;
    }
    var selectEl = e.target.closest('[data-ecig-select]');
    if (selectEl) {
      chooseItem(selectEl.getAttribute('data-ecig-kind'), selectEl.getAttribute('data-ecig-select'));
      return;
    }
    var goEl = e.target.closest('[data-ecig-go]');
    if (goEl) {
      go(goEl.getAttribute('data-ecig-go'));
      return;
    }
    var sectionEl = e.target.closest('[data-ecig-section]');
    if (sectionEl) {
      goSection(sectionEl.getAttribute('data-ecig-section'));
    }
  });

  backBtn.addEventListener('click', goBack);

  // Esc закрывает окно, Tab не выпускает фокус за пределы диалога
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    var nodes = modal.querySelectorAll('button:not([hidden]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    var focusable = Array.prototype.filter.call(nodes, function (node) {
      return !node.disabled && node.offsetParent !== null;
    });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  // Начальная отрисовка (сцена подика скрыта до выбора позиции)
  applyLiquidLevel();
  syncPodClasses();
  updatePodUI();
  render();
})();

/* ============================================================
   ПРАВКА: движок дыма (canvas). Многослойные мягкие клубы из
   процедурных спрайтов, разные размер/прозрачность, плавное
   расширение и затухание, турбулентность и дрейф.
   Пресеты: «cig» (лёгкий) и «pod» (гуще, выше, висит дольше).
   ============================================================ */
(function () {
  var wrap = document.querySelector('.scene-wrap');
  var svg = document.getElementById('stage');
  if (!wrap || !svg) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cv = document.createElement('canvas');
  cv.id = 'smoke-canvas';
  cv.setAttribute('aria-hidden', 'true');
  svg.parentNode.insertBefore(cv, svg.nextSibling);
  var ctx = cv.getContext('2d');
  if (!ctx) return;
  var W = 0, H = 0, K = 1, DPR = 1;

  function resize() {
    var r = wrap.getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; K = W / 1000;
    cv.width = Math.max(1, Math.round(W * DPR));
    cv.height = Math.max(1, Math.round(H * DPR));
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
  }
  resize();
  window.addEventListener('resize', resize);

  function seeded(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function makeSprite(seed, rgb) {
    var S = 160, c = document.createElement('canvas');
    c.width = c.height = S;
    var g = c.getContext('2d'), r = seeded(seed);
    for (var i = 0; i < 22; i++) {
      var a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * S * 0.24;
      var x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.85, rad = S * (0.10 + r() * 0.16);
      var al = 0.10 + r() * 0.16;
      var gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(' + rgb + ',' + al + ')');
      gr.addColorStop(0.55, 'rgba(' + rgb + ',' + (al * 0.45) + ')');
      gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'destination-in';
    var m = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.6, 'rgba(0,0,0,.85)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, S, S);
    return c;
  }
  var SPRITES = { cig: [], pod: [] };
  for (var si = 0; si < 6; si++) {
    SPRITES.cig.push(makeSprite(101 + si * 37, '212,212,217'));
    SPRITES.pod.push(makeSprite(907 + si * 53, '243,246,250'));
  }

  // размеры — в единицах сцены 1000×1000 (умножаются на K), скорости — px/с
  var PRESET = {
    cig: { life: [3.4, 5.6], s0: [16, 28], s1: [80, 150], a: [0.20, 0.34], speed: [40, 95], spread: 0.55, drag: 0.55, buoy: -14, turb: 26, count: [14, 60], dur: [700, 1700] },
    pod: { life: [6.5, 10.5], s0: [34, 56], s1: [190, 340], a: [0.30, 0.52], speed: [60, 150], spread: 0.9, drag: 0.7, buoy: -9, turb: 34, count: [46, 240], dur: [1000, 2600] }
  };
  function lerp(rg, t) { return rg[0] + (rg[1] - rg[0]) * t; }
  // ПРАВКА (v4): направленный дым и модификаторы (скорость/время жизни/подъём/размер/турбулентность)
  function numOpt(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function normMods(mods) {
    mods = mods || {};
    return {
      dir: numOpt(mods.dir, -Math.PI / 2),
      spreadMul: Math.max(0.05, numOpt(mods.spreadMul, 1)),
      speedMul: Math.max(0.1, numOpt(mods.speedMul, numOpt(mods.speed, 1))),
      lifeMul: Math.max(0.1, numOpt(mods.lifeMul, numOpt(mods.life, 1))),
      riseMul: Math.max(0.1, numOpt(mods.riseMul, numOpt(mods.rise, numOpt(mods.buoyMul, 1)))),
      sizeMul: Math.max(0.1, numOpt(mods.sizeMul, numOpt(mods.scale, 1))),
      alphaMul: Math.max(0.05, numOpt(mods.alphaMul, 1)),
      turbMul: Math.max(0, numOpt(mods.turbMul, 1)),
      wind: numOpt(mods.wind, null)
    };
  }

  var parts = [], emitters = [], raf = 0, last = 0;

  function spawn(name, x, y, depth, scale, alphaMul, wind, mods) {
    var P = PRESET[name], r = Math.random;
    var m = mods || normMods(null);
    var ang = m.dir + (r() - 0.5) * 2 * P.spread * m.spreadMul * (0.55 + 0.45 * r());
    var sp = lerp(P.speed, r()) * K * (0.6 + 0.8 * depth) * m.speedMul;
    parts.push({
      name: name,
      x: x + (r() - 0.5) * 10 * K, y: y + (r() - 0.5) * 6 * K,
      vx: Math.cos(ang) * sp + (wind || 0), vy: Math.sin(ang) * sp,
      rot: r() * 6.283, vr: (r() - 0.5) * 0.5,
      s0: lerp(P.s0, r()) * K * scale, s1: lerp(P.s1, r()) * K * (0.7 + 0.6 * depth) * scale,
      life: lerp(P.life, r()) * (0.85 + 0.3 * depth) * m.lifeMul, age: 0,
      a: lerp(P.a, r()) * (0.65 + 0.5 * depth) * alphaMul,
      spr: SPRITES[name][(r() * SPRITES[name].length) | 0],
      drag: P.drag * (0.8 + r() * 0.4), buoy: P.buoy * K * m.riseMul,
      turb: reduce.matches ? 0 : P.turb * K * (0.6 + r() * 0.8) * m.turbMul,
      f1: 0.6 + r() * 1.1, f2: 1.3 + r() * 1.6, p1: r() * 6.283, p2: r() * 6.283
    });
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    var wr = wrap.getBoundingClientRect();
    if (Math.abs(wr.width - W) > 1 || Math.abs(wr.height - H) > 1) resize();

    // эмиттеры: выдох растянут по времени, пик в начале
    for (var i = emitters.length - 1; i >= 0; i--) {
      var em = emitters[i];
      em.t += dt * 1000;
      var f = Math.min(1, em.t / em.dur);
      var target = Math.round(em.n * (1 - Math.pow(1 - f, 1.8)));
      var pt = em.getPt();
      while (em.done < target) {
        spawn(em.name, pt.x - wr.left, pt.y - wr.top, em.depth,
          em.mods.sizeMul * (0.8 + Math.random() * 0.4), em.mods.alphaMul, em.wind, em.mods);
        em.done++;
      }
      if (f >= 1) emitters.splice(i, 1);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (var k = parts.length - 1; k >= 0; k--) {
      var p = parts[k];
      p.age += dt;
      if (p.age >= p.life) { parts.splice(k, 1); continue; }
      var ax = (Math.sin(p.age * p.f1 + p.p1) + 0.6 * Math.sin(p.age * p.f2 + p.p2)) * p.turb;
      p.vx += ax * dt; p.vy += p.buoy * dt;
      var d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      var t = p.age / p.life;
      var size = p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - t, 2.2));
      var alpha = p.a * Math.min(1, p.age / 0.35) * Math.pow(1 - t, 1.5);
      if (alpha < 0.004) continue;
      var cs = Math.cos(p.rot) * DPR, sn = Math.sin(p.rot) * DPR;
      ctx.setTransform(cs, sn, -sn, cs, p.x * DPR, p.y * DPR);
      ctx.globalAlpha = alpha;
      ctx.drawImage(p.spr, -size / 2, -size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    if (parts.length || emitters.length) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
    }
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  window.EmberSmoke = {
    // выдох после затяжки: объём и длительность растут с глубиной (0..1);
    // ПРАВКА (v4): opts — направление/ветер/скорость/размер/длительность (dir, spreadMul, speedMul, sizeMul, wind, durMul)
    exhale: function (name, depth, getPt, opts) {
      var P = PRESET[name]; if (!P) return;
      depth = Math.max(0, Math.min(1, depth));
      var still = reduce.matches;
      var m = normMods(opts);
      var n = Math.max(1, Math.round(lerp(P.count, depth) * (still ? 0.4 : 1)));
      var dur = Math.max(120, lerp(P.dur, depth) * (still ? 1.15 : 1) * Math.max(0.2, numOpt(opts && opts.durMul, 1)));
      var wind = (m.wind != null ? m.wind : (Math.random() - 0.5) * 36) * K;
      emitters.push({ name: name, depth: depth, getPt: getPt, n: n, dur: dur, t: 0, done: 0, wind: wind, mods: m });
      kick();
    },
    // одиночная тонкая струйка (тлеющий уголёк / затяжка / остаточный шлейф);
    // ПРАВКА (v4): opts — те же модификаторы направления и плотности
    wisp: function (name, getPt, strength, opts) {
      if (!PRESET[name]) return;
      var m = normMods(opts);
      strength = Math.max(0.05, numOpt(strength, 1));
      var wr = wrap.getBoundingClientRect(), pt = getPt();
      var scale = 0.52 * strength * m.sizeMul;
      // reduced-motion: струйка бледнее, но продолжает жить по тем же правилам
      var alpha = 0.95 * strength * m.alphaMul * (reduce.matches ? 0.65 : 1);
      var wind = (m.wind != null ? m.wind : (Math.random() - 0.5) * 10) * K;
      spawn(name, pt.x - wr.left, pt.y - wr.top, 0.1, scale, alpha, wind, m);
      kick();
    },
    clear: function (name) {
      parts = name ? parts.filter(function (p) { return p.name !== name; }) : [];
      emitters = name ? emitters.filter(function (e) { return e.name !== name; }) : [];
      if (!parts.length && !emitters.length) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
    },
    // ПРАВКА (v4): диагностика количества частиц/эмиттеров для состояния и тестов
    stats: function (name) {
      return {
        parts: name ? parts.filter(function (p) { return p.name === name; }).length : parts.length,
        emitters: name ? emitters.filter(function (e) { return e.name === name; }).length : emitters.length
      };
    }
  };
})();

/* ============================================================
   ПРАВКА: контроллер удержания. Тап (< 0.9 с) — зажечь/заправить,
   удержание — затяжка: глубина = длительность / максимум.
   Работает для мыши, касаний (pointer events) и клавиатуры (Enter/Space).
   Затяжка стартует только если в момент нажатия она допустима —
   клик по сцене, запустивший заправку, не превращается в затяжку.
   ============================================================ */
(function () {
  var stage = document.getElementById('stage');
  var meter = document.getElementById('puff-meter');
  var meterFill = document.getElementById('puff-meter-fill');
  var meterLabel = document.getElementById('puff-meter-label');
  var meterTime = document.getElementById('puff-meter-time');
  if (!stage) return;
  var body = document.body;
  var MAX_MS = { cig: 2400, pod: 3200 }; // время до максимальной глубины
  var TAP_MAX = 900;
  var st = null;

  // ПРАВКА (v5): интерактивные элементы интерфейса — нажатия по ним не запускают затяжку.
  // Кнопки, поля, меню, модальные окна, поиск, #packHit (пачка), смена фона/темы и т.п.
  var UI_SEL = 'button, a, input, select, textarea, label, summary, [role="button"]:not(#stage), ' +
    '[role="dialog"], [role="menu"], [role="listbox"], .search-wrap, .search-bar, .bg-wrap, .hud-dropdown, ' +
    '.modal, .ecig-modal, .start-screen, .pod-hud, .puff-meter, #buy-pack, #packHit, [data-no-puff]';

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function word(d) { return d < 0.25 ? 'Лёгкая затяжка' : (d < 0.6 ? 'Средняя затяжка' : 'Глубокая затяжка'); }
  function inside(node, sel) { return !!(node && node.closest && node.closest(sel)); }
  function overlayOpen() {
    var m = document.getElementById('ecig-modal'), s = document.getElementById('start-screen');
    return !!((m && !m.hidden) || (s && !s.hidden));
  }
  function showMeter(kind) { if (meter) { meter.setAttribute('data-kind', kind); meter.hidden = false; } }
  function hideMeter() { if (meter) meter.hidden = true; if (meterFill) meterFill.style.transform = 'scaleX(0)'; }
  function drawMeter(d, t) {
    if (meterFill) meterFill.style.transform = 'scaleX(' + d.toFixed(3) + ')';
    if (meterLabel) meterLabel.textContent = word(d);
    if (meterTime) meterTime.textContent = (t / 1000).toFixed(1) + ' с';
  }

  function loop() {
    if (!st || !st.puff) return;
    var t = performance.now() - st.t0;
    var depth = clamp01(t / MAX_MS[st.kind]);
    var ok = st.api.puffUpdate(depth, t);
    drawMeter(depth, t);
    if (ok === false || depth >= 1) { end(false); return; }
    st.raf = requestAnimationFrame(loop);
  }

  function startPuff() {
    // если затяжка не стартовала (кулдаун и т.п.), удержание не открываем
    if (st.api.puffStart() === false) { st = null; return; }
    st.puff = true;
    body.classList.add('is-holding');
    showMeter(st.kind);
    drawMeter(0, 0);
    st.raf = requestAnimationFrame(loop);
  }

  // e — pointer-событие (мышь/тач) или null (клавиатура)
  function begin(e) {
    if (st || overlayOpen()) return;
    var target = e ? e.target : null;
    var onPack = inside(target, '#packHit');
    if (e && !onPack && inside(target, UI_SEL)) return;      // клики по UI не тянут и не поджигают
    var kind = body.classList.contains('mode-ecig') ? 'pod' : 'cig';
    var api = kind === 'pod' ? window.EmberPod : window.EmberCig;
    if (!api) return;
    st = { kind: kind, api: api, t0: performance.now(), puff: false, raf: 0, tap: null,
           id: e ? e.pointerId : null, phase0: (kind === 'cig' && api.getPhase) ? api.getPhase() : '' };
    if (kind === 'cig') {
      if (st.phase0 === 'pack_closed') { if (e && onPack) st.tap = 'pack'; }                         // только по пачке
      else if (st.phase0 === 'unlit') { if (e && inside(target, '#cigHit')) st.tap = 'cig'; }       // только по сигарете
      else if (!onPack && api.canPuff()) startPuff();                                                // затяжка — где угодно
    } else if (api.canPuff()) {
      startPuff();
    } else {
      st.tap = 'pod';
    }
  }

  // cancelled — pointercancel/blur/скрытие вкладки/сброс; e — pointerup (для проверки зоны отпускания)
  function end(cancelled, e) {
    if (!st) return;
    var s = st;
    st = null;
    if (s.raf) cancelAnimationFrame(s.raf);
    hideMeter();
    body.classList.remove('is-holding');
    var t = performance.now() - s.t0;
    if (s.puff) {
      if (cancelled) {
        if (s.api && typeof s.api.puffCancel === 'function') s.api.puffCancel();
      } else if (s.api && typeof s.api.puffEnd === 'function') {
        s.api.puffEnd(clamp01(t / MAX_MS[s.kind]), t);
      }
      return;
    }
    if (cancelled || t >= TAP_MAX || !s.tap) return;
    if (s.tap === 'pod') {
      if (typeof s.api.tap === 'function') s.api.tap();
      return;
    }
    // тап по пачке/сигарете: фаза не должна измениться, отпускание — над той же зоной
    if (s.api.getPhase && s.api.getPhase() !== s.phase0) return;
    var up = e && typeof document.elementFromPoint === 'function' ? document.elementFromPoint(e.clientX, e.clientY) : null;
    if (s.tap === 'pack' && inside(up, '#packHit')) s.api.openPack();
    else if (s.tap === 'cig' && inside(up, '#cigHit')) s.api.ignite();
  }

  document.addEventListener('ember:modechange', function () { end(true); });
  document.addEventListener('ember:sessionreset', function () { end(true); });
  document.addEventListener('ember:cigfinished', function () { end(true); });
  document.addEventListener('ember:cigreset', function () { end(true); }); // ПРАВКА (v5): смена пачки/сброс цикла

  // ПРАВКА (v5): нажатие в любом месте экрана (кроме UI); короткий клик и удержание
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    begin(e);
  }, true);
  window.addEventListener('pointerup', function (e) {
    if (st && st.id != null && e.pointerId !== st.id) return;
    end(false, e);
  }, true);
  window.addEventListener('pointercancel', function (e) {
    if (st && st.id != null && e.pointerId !== st.id) return;
    end(true);
  }, true);
  document.addEventListener('contextmenu', function (e) {
    if ((st && st.puff) || inside(e.target, '#stage')) e.preventDefault(); // долгое нажатие на тач-экране
  });
  document.addEventListener('selectstart', function (e) { if (st && st.puff) e.preventDefault(); });

  stage.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { begin(null); if (st && st.puff) e.preventDefault(); }
  });
  stage.addEventListener('keyup', function (e) {
    if (e.key === 'Enter' || e.key === ' ') end(false);
  });
  window.addEventListener('blur', function () { end(true); });
  window.addEventListener('pagehide', function () { end(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) end(true); });
  document.addEventListener('freeze', function () { end(true); });
})();

/* ============================================================
   ПРАВКА (v3): координатор Ember Studio.
   - стартовый экран и пошаговый выбор (режим → пачка → зажигалка
     или режим → подик → жидкость);
   - переключатель режимов с остановкой звуков/таймеров и быстрым
     пикером недостающего снаряжения;
   - единый режимный поиск (пачки/зажигалки или подики/жидкости/одноразки);
   - переключатель атмосферных фонов;
   - версионированное сохранение (ember-studio-v2).
   ============================================================ */
(function () {
  'use strict';
  var D = window.EmberData;
  if (!D) return;
  var PRODUCTS = D.PRODUCTS || [];
  var BACKGROUNDS = D.BACKGROUNDS || [];
  var COLORS = D.PLASTIC_COLORS || [];
  var KEY = D.STORAGE_KEY || 'ember-studio-v2';
  var VERSION = D.SCHEMA_VERSION || 2;
  var esc = D.escapeHtml;
  var body = document.body;

  function $(id) { return document.getElementById(id); }
  function closest(node, selector) {
    return node && typeof node.closest === 'function' ? node.closest(selector) : null;
  }
  function dispatch(name) {
    try { document.dispatchEvent(new Event(name)); }
    catch (e) {
      try { var ev = document.createEvent('Event'); ev.initEvent(name, false, false); document.dispatchEvent(ev); } catch (e2) {}
    }
  }

  var el = {
    bgToggle: $('bg-toggle'), bgDropdown: $('bg-dropdown'), bgList: $('bg-list'), resetSession: $('reset-session'),
    ecigToggle: $('ecig-toggle'), toggleKicker: $('mode-toggle-kicker'), toggleLabel: $('mode-toggle-label'),
    searchToggle: $('search-toggle'), searchDropdown: $('search-dropdown'), searchInput: $('search-input'),
    searchChips: $('search-chips'), searchResults: $('search-results'),
    startScreen: $('start-screen'), startKicker: $('start-kicker'), startStep: $('start-step'),
    startTitle: $('start-title'), startSub: $('start-sub'), startOptions: $('start-options'),
    startBack: $('start-back'), startCancel: $('start-cancel'), startNext: $('start-next')
  };

  // ---------- Состояние и localStorage ----------
  function readSaved() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || obj.version !== VERSION) return null;
      return obj;
    } catch (e) { return null; }
  }
  var saved = readSaved() || {};
  var booting = true;
  var currentMode = saved.mode === 'ecig' ? 'ecig' : 'cig';
  var currentBg = 'graphite';
  var searchState = { category: 'all', query: '' };
  var flow = { open: false, origin: 'start', type: 'cig', step: 'mode', draft: null, lastFocus: null, prevMode: null };
  var resetArmed = false;
  var resetTimer = null;

  function stateSnapshot() {
    var cig = window.EmberCig && window.EmberCig.getState ? window.EmberCig.getState() : {};
    var ecig = window.EmberPod && window.EmberPod.getState ? window.EmberPod.getState() : {};
    var muted = false;
    try {
      muted = window.EmberAudio && window.EmberAudio.isMuted ? !!window.EmberAudio.isMuted()
        : localStorage.getItem('ember-muted') === '1';
    } catch (e) {}
    return { version: VERSION, mode: currentMode, bg: currentBg, muted: muted, cig: cig, ecig: ecig, updatedAt: Date.now() };
  }
  function persistState() {
    if (booting) return;
    try { localStorage.setItem(KEY, JSON.stringify(stateSnapshot())); } catch (e) {}
  }
  function toast(text, tone, duration) {
    if (window.EmberUI && typeof window.EmberUI.toast === 'function') window.EmberUI.toast(text, tone, duration);
  }
  function productName(id) {
    var p = D.getProduct(id);
    return p ? p.name : '';
  }
  function categoryLabel(cat) {
    return ({ pack: 'Пачки', lighter: 'Зажигалки', pod: 'Подики', liquid: 'Жидкости', disposable: 'Одноразки' })[cat] || cat;
  }

  // ---------- 1. Атмосферные фоны ----------
  function renderBgList() {
    if (!el.bgList) return;
    el.bgList.innerHTML = BACKGROUNDS.map(function (b) {
      var active = b.id === currentBg;
      return '<button type="button" class="bg-option' + (active ? ' is-active' : '') + '" data-bg-id="' + esc(b.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        '<span class="bg-swatch" style="background:' + esc(b.swatch) + '"></span>' +
        '<span class="bg-option-copy">' +
          '<span class="bg-option-name">' + esc(b.name) + '</span>' +
          '<span class="bg-option-desc">' + esc(b.desc) + '</span>' +
        '</span>' +
        '<span class="bg-option-dot" aria-hidden="true"></span>' +
      '</button>';
    }).join('');
  }
  function applyBackground(id, doPersist) {
    var bg = D.backgroundById ? D.backgroundById(id) : BACKGROUNDS[0];
    if (!bg) return;
    currentBg = bg.id;
    if (body) {
      body.setAttribute('data-bg', bg.id);
      if (bg.className) body.classList.add(bg.className);
      BACKGROUNDS.forEach(function (item) { if (item.className && item.id !== bg.id) body.classList.remove(item.className); });
      body.style.setProperty('--accent', bg.accent);
      body.style.setProperty('--accent-rgb', bg.accentRgb);
    }
    renderBgList();
    if (doPersist) persistState();
  }
  function closeBgMenu() {
    if (el.bgDropdown) el.bgDropdown.hidden = true;
    if (el.bgToggle) el.bgToggle.setAttribute('aria-expanded', 'false');
  }
  function closeSearchMenu() {
    if (el.searchDropdown) el.searchDropdown.hidden = true;
    if (el.searchToggle) el.searchToggle.setAttribute('aria-expanded', 'false');
  }
  function closeTopMenus() { closeBgMenu(); closeSearchMenu(); }

  // ---------- 2. Переключатель режима ----------
  function refreshToggleUI() {
    var isEcig = currentMode === 'ecig';
    var label = isEcig ? 'Переключить на обычные сигареты' : 'Переключить на электронные сигареты';
    if (el.toggleLabel) el.toggleLabel.textContent = label;
    if (el.toggleKicker) el.toggleKicker.textContent = isEcig ? 'Режим · Электронные сигареты' : 'Режим · Сигареты';
    if (el.ecigToggle) {
      el.ecigToggle.setAttribute('aria-label', label);
      el.ecigToggle.setAttribute('title', label);
      el.ecigToggle.setAttribute('data-mode', currentMode);
    }
  }

  // ---------- 3. Единый поиск по активному режиму ----------
  function searchCategories() {
    if (currentMode === 'ecig') {
      return [
        { id: 'all', label: 'Все' },
        { id: 'pod', label: 'Подики' },
        { id: 'liquid', label: 'Жидкости' },
        { id: 'disposable', label: 'Одноразки', soon: true }
      ];
    }
    return [
      { id: 'all', label: 'Все' },
      { id: 'pack', label: 'Пачки' },
      { id: 'lighter', label: 'Зажигалки' }
    ];
  }
  function activeProductId(p) {
    try {
      if (p.category === 'pack' && window.EmberCig) return window.EmberCig.getState().packId === p.id;
      if (p.category === 'lighter' && window.EmberCig) return window.EmberCig.getState().lighter.id === p.id;
      if (p.category === 'pod' && window.EmberPod) return window.EmberPod.getState().deviceId === p.id;
      if (p.category === 'liquid' && window.EmberPod) return window.EmberPod.getState().liquidId === p.id;
    } catch (e) {}
    return false;
  }
  function searchPool() {
    var cats = searchCategories();
    if (!cats.some(function (c) { return c.id === searchState.category; })) searchState.category = 'all';
    var list = PRODUCTS.filter(function (p) {
      return p.mode === currentMode && (searchState.category === 'all' || p.category === searchState.category);
    });
    var tokens = D.normalize(searchState.query).split(' ').filter(Boolean);
    if (tokens.length) {
      list = list.filter(function (p) {
        var hay = D.normalize([
          p.name, p.meta, p.desc, p.brand || '', categoryLabel(p.category),
          (p.flavors || []).join(' '), (p.aliases || []).join(' ')
        ].join(' '));
        return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      });
    }
    return list;
  }
  function lightishText() {
    return currentMode === 'ecig' ? 'Поиск по подикам, жидкостям и одноразкам…' : 'Поиск по пачкам и зажигалкам…';
  }
  function renderSearchChips() {
    if (!el.searchChips) return;
    el.searchChips.innerHTML = searchCategories().map(function (c) {
      var active = c.id === searchState.category;
      return '<button type="button" class="search-chip' + (active ? ' is-active' : '') + '" data-chip="' + esc(c.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        esc(c.label) + (c.soon ? '<span class="search-chip-soon">Скоро</span>' : '') + '</button>';
    }).join('');
  }
  function renderSearchResults() {
    if (!el.searchResults) return;
    var list = searchPool();
    if (!list.length) {
      var q = String(searchState.query || '').trim();
      el.searchResults.innerHTML = '<div class="search-empty">' + (q
        ? 'По запросу «' + esc(q) + '» ничего нет в этом режиме.<br>Попробуйте другое слово или категорию.'
        : 'В этой категории пока пусто.') + '</div>';
      return;
    }
    var html = '';
    var lastGroup = null;
    list.forEach(function (p) {
      if (p.category !== lastGroup) {
        lastGroup = p.category;
        html += '<div class="search-group-title">' + esc(categoryLabel(p.category)) + '</div>';
      }
      var active = activeProductId(p);
      var side = p.stub ? 'Скоро' : (active ? 'Выбрано' : D.formatPrice(p.price));
      var sub = p.meta || '';
      if (p.category === 'liquid' && p.volumeMl) sub += ' · ' + p.volumeMl + ' мл';
      html += '<div class="search-row">' +
        '<button type="button" class="search-item' + (active ? ' is-active' : '') + (p.stub ? ' is-stub' : '') + '" data-search-pick="' + esc(p.id) + '" role="option" aria-selected="' + (active ? 'true' : 'false') + '">' +
          '<span class="search-item-main">' +
            '<span class="search-item-name">' + esc(p.name) + '</span>' +
            '<span class="search-item-sub">' + esc(sub) + '</span>' +
          '</span>' +
          '<span class="search-item-side">' + esc(side) + '</span>' +
        '</button>';
      if (p.id === 'plastic' && COLORS.length) {
        var lighter = window.EmberCig ? window.EmberCig.getState().lighter : null;
        html += '<div class="search-colors" role="group" aria-label="Цвет пластиковой зажигалки"><span class="search-colors-label">Цвет</span>' +
          COLORS.map(function (c) {
            var on = lighter && lighter.type === 'plastic' && lighter.color === c.hex;
            return '<button type="button" class="color-dot' + (on ? ' is-active' : '') + '" data-search-color="' + esc(c.hex) + '" data-color-name="' + esc(c.name) + '" style="--dot:' + esc(c.hex) + '" title="' + esc(c.name) + '" aria-label="' + esc(c.name) + '" aria-pressed="' + (on ? 'true' : 'false') + '"></button>';
          }).join('') + '</div>';
      }
      html += '</div>';
    });
    el.searchResults.innerHTML = html;
  }
  function refreshSearch() {
    var cats = searchCategories();
    if (!cats.some(function (c) { return c.id === searchState.category; })) searchState.category = 'all';
    if (el.searchInput) {
      if (el.searchInput.value !== searchState.query) el.searchInput.value = searchState.query;
      el.searchInput.placeholder = lightishText();
      el.searchInput.setAttribute('aria-label', currentMode === 'ecig' ? 'Поиск по подикам и жидкостям' : 'Поиск по пачкам и зажигалкам');
    }
    renderSearchChips();
    renderSearchResults();
  }
  function resetSearchState() { searchState.category = 'all'; searchState.query = ''; }
  function selectSearchProduct(id) {
    var p = D.getProduct(id);
    if (!p) return;
    if (p.stub) {
      toast('Одноразки скоро появятся — раздел уже готовится', 'info', 2800);
      return;
    }
    if (p.mode === 'cig') {
      if (!window.EmberCig) return;
      if (p.category === 'pack') {
        // ПРАВКА (v5): пачку можно менять в любой момент, даже во время курения
        window.EmberCig.selectPack(p.id, { force: false });
      } else if (p.category === 'lighter') {
        if (!window.EmberCig.selectLighter(p.id, { force: false, keepColor: true })) {
          toast('Дождитесь завершения цикла сигареты — затем можно сменить зажигалку', 'info', 2800);
          return;
        }
      }
    } else {
      if (!window.EmberPod) return;
      var st = window.EmberPod.getState();
      if (st.phase === 'pouring') {
        toast('Идёт заправка — дождитесь её окончания', 'info', 2600);
        return;
      }
      window.EmberPod.choose(p.category, p.id);
    }
    closeSearchMenu();
    refreshSearch();
    persistState();
  }

  // ---------- 4. Миниатюры и разметка стартового экрана ----------
  function packThumb(id) {
    var open = '<svg viewBox="0 0 60 84" aria-hidden="true">';
    if (id === 'camel-filters') {
      return open + '<rect x="15" y="6" width="30" height="72" rx="3" fill="#efe3c8" stroke="#8f7f63" stroke-width="1.4"/>' +
        '<rect x="19" y="30" width="22" height="24" rx="2" fill="#e3d2ae" stroke="#b89d74" stroke-width=".7"/>' +
        '<text x="30" y="43" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="5" fill="#4f5f6a">CAMEL</text>' +
        '<text x="30" y="50" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="3.2" fill="#7d6e56" letter-spacing="1">FILTERS</text>' +
        '<line x1="15" y1="66" x2="45" y2="66" stroke="#b89d74" stroke-width=".8" opacity=".6"/></svg>';
    }
    if (id === 'chapman-brown') {
      return open + '<rect x="15" y="6" width="30" height="72" rx="3" fill="#3f2614" stroke="#f0eadf" stroke-width="1.4"/>' +
        '<rect x="19" y="28" width="22" height="20" fill="#c9a35a" opacity=".8"/>' +
        '<path d="M19 28 H41 V48 H19 Z" fill="none" stroke="#3a2113" stroke-width=".8"/>' +
        '<text x="30" y="60" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="4.4" fill="#f3ecdd">CHAPMAN</text>' +
        '<text x="30" y="68" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="3.6" fill="#d9b86a" letter-spacing="1">БРАУН</text></svg>';
    }
    if (id === 'chesterfield-aroma') {
      return open + '<rect x="15" y="6" width="30" height="72" rx="3" fill="#efe9dd" stroke="#2a1c10" stroke-width="1.4"/>' +
        '<rect x="16" y="7" width="28" height="26" fill="#3b2a22"/>' +
        '<rect x="16" y="33" width="28" height="12" fill="#e3d8c2"/>' +
        '<text x="30" y="41" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="4.6" fill="#a9822f">Chesterfield</text>' +
        '<path d="M15 45 H45 V77 H15 Z" fill="#5b4224"/>' +
        '<rect x="21" y="62" width="18" height="7" rx="1.5" fill="#3a2010" stroke="#c9a35a" stroke-width=".5"/></svg>';
    }
    return open + '<rect x="15" y="6" width="30" height="72" rx="3" fill="#f4efe7" stroke="#2a2a2a" stroke-width="1.4"/>' +
      '<path d="M15 35 L30 20 L45 35 V78 H15 Z" fill="#d11f2a"/>' +
      '<path d="M15 35 L30 20 L45 35" fill="none" stroke="#f4efe7" stroke-width="1.6"/>' +
      '<text x="30" y="61" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="5.2" fill="#1e1e1e">Marlboro</text>' +
      '<text x="30" y="70" text-anchor="middle" font-family="Arial,sans-serif" font-size="3.4" fill="#d11f2a" letter-spacing=".6">RED</text></svg>';
  }
  function lighterThumb(type, color) {
    var open = '<svg viewBox="0 0 60 84" aria-hidden="true">';
    if (type === 'plastic') {
      var c = color || '#d93a3a';
      return open + '<rect x="21" y="26" width="18" height="46" rx="5" fill="' + esc(c) + '" stroke="rgba(0,0,0,.45)" stroke-width="1.2"/>' +
        '<rect x="22" y="18" width="16" height="11" rx="2.5" fill="#b8bcc2" stroke="#7b7f84" stroke-width="1"/>' +
        '<rect x="26" y="21" width="8" height="5" rx="2" fill="#696d72"/>' +
        '<rect x="26" y="38" width="8" height="22" rx="3" fill="rgba(255,255,255,.14)"/></svg>';
    }
    if (type === 'petrol') {
      return open + '<rect x="19" y="20" width="22" height="52" rx="3" fill="#b08b48" stroke="#3a2a14" stroke-width="1.2"/>' +
        '<rect x="19" y="20" width="22" height="14" rx="2" fill="#8f6f35" stroke="#3a2a14" stroke-width="1"/>' +
        '<circle cx="30" cy="27" r="2.2" fill="#3a2a14"/><rect x="26" y="48" width="8" height="14" rx="2" fill="#d9b86a" opacity=".55"/>' +
        '<path d="M30 17 C25 11 28 7 30 4 C32 7 35 11 30 17 Z" fill="#f2b866"/></svg>';
    }
    return open + '<rect x="20" y="22" width="20" height="50" rx="3.5" fill="#c3c7cc" stroke="#6c7075" stroke-width="1.2"/>' +
      '<rect x="20" y="22" width="20" height="12" rx="2.5" fill="#a9adb2" stroke="#6c7075" stroke-width="1"/>' +
      '<rect x="24" y="17" width="12" height="7" rx="2" fill="#8d9196" stroke="#6c7075" stroke-width="1"/>' +
      '<rect x="25" y="38" width="4" height="26" rx="2" fill="rgba(255,255,255,.35)"/>' +
      '<path d="M30 14 C26 9 29 6 30 3 C31 6 34 9 30 14 Z" fill="#f2b866"/></svg>';
  }
  function podThumb() {
    return '<svg viewBox="0 0 60 84" aria-hidden="true">' +
      '<rect x="22" y="18" width="16" height="52" rx="6" fill="#7cc6e8" stroke="#2f7ba8" stroke-width="1.3"/>' +
      '<path d="M23.5 34 C25.5 31 27.5 37 29.5 34 C31.5 31 33.5 37 35.5 34" fill="none" stroke="#eaf9ff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/>' +
      '<rect x="24" y="9" width="12" height="15" rx="4" fill="#232830" stroke="#0c0e11" stroke-width="1"/>' +
      '<rect x="26" y="3" width="8" height="9" rx="3.5" fill="#3a424d" stroke="#14171b" stroke-width="1"/>' +
      '<rect x="28" y="36" width="4" height="22" rx="2" fill="#0d2637"/>' +
      '<rect x="28.8" y="39" width="2.4" height="5" rx="1.2" fill="#7fe9ff"/>' +
      '<rect x="28.8" y="47" width="2.4" height="5" rx="1.2" fill="#7fe9ff"/></svg>';
  }
  function liquidThumb() {
    return '<svg viewBox="0 0 60 84" aria-hidden="true">' +
      '<rect x="18" y="26" width="24" height="50" rx="8" fill="#1b1a1f" stroke="#060608" stroke-width="1.2"/>' +
      '<rect x="23" y="16" width="14" height="13" rx="3" fill="#17171a"/>' +
      '<rect x="24" y="4" width="12" height="14" rx="5.5" fill="#1f1f23" stroke="#050506" stroke-width="1"/>' +
      '<rect x="21" y="40" width="18" height="26" rx="2.5" fill="#b31924"/>' +
      '<rect x="21" y="46" width="18" height="14" fill="#0d0c0f"/>' +
      '<circle cx="30" cy="53" r="6" fill="#8f121c"/>' +
      '<ellipse cx="30" cy="53" rx="2.2" ry="3" fill="#f0e9dc"/>' +
      '<line x1="22" y1="42" x2="38" y2="42" stroke="#d9b86a" stroke-opacity=".7" stroke-width=".7"/></svg>';
  }
  function modeIconSvg(mode) {
    if (mode === 'ecig') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="5" width="6" height="12" rx="2.4"/><path d="M10.5 2.8v2.2M13.5 2.8v2.2"/><path d="M8 20.2c1.3-1 2.7-1 4 0s2.7 1 4 0"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="4" width="11" height="16" rx="1.8"/><path d="M6.5 9.5h11"/><path d="M10 12.5h4M10 15.5h4"/></svg>';
  }
  function optCard(kind, id, selected, thumb, kicker, name, desc, tags, extraAttr) {
    return '<div class="start-opt-wrap"><button type="button" class="start-opt' + (selected ? ' is-selected' : '') + '" data-opt-kind="' + esc(kind) + '" data-opt-id="' + esc(id) + '" ' + (extraAttr || '') + ' aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      (thumb ? '<span class="start-opt-thumb" aria-hidden="true">' + thumb + '</span>' : '') +
      '<span class="start-opt-body">' +
        (kicker ? '<span class="start-opt-kicker">' + esc(kicker) + '</span>' : '') +
        '<span class="start-opt-name">' + esc(name) + '</span>' +
        (desc ? '<span class="start-opt-desc">' + esc(desc) + '</span>' : '') +
        (tags ? '<span class="start-opt-tags">' + tags + '</span>' : '') +
      '</span>' +
      '<span class="start-opt-check" aria-hidden="true">✓</span>' +
    '</button></div>';
  }
  function renderStart() {
    if (!el.startScreen || !flow.draft) return;
    var step = flow.step;
    var type = step === 'mode' ? (flow.draft.mode || flow.type || 'cig') : flow.type;
    flow.type = type;
    var seq = flowSteps(step, type);
    var idx = Math.max(0, seq.indexOf(step));
    var info = {
      mode: ['Выберите формат', 'С чего начнём? Обычные сигареты с пачкой и зажигалкой или электронные сигареты с подиком и отдельной жидкостью.'],
      pack: ['Выберите пачку', 'Шаг 2: пачка, которая появится на сцене. Зажигалка выбирается следующим отдельным шагом.'],
      lighter: ['Выберите зажигалку', 'Шаг 3: зажигалка для розжига. Металл, пластик с выбором цвета или бензиновая — потом можно поменять в поиске.'],
      pod: ['Выберите подик', 'Шаг 2: устройство для парения. Жидкость — отдельная позиция, выбирается на следующем шаге.'],
      liquid: ['Выберите жидкость', 'Шаг 3: отдельный флакон с объёмом и вкусом. Его можно заменить в любой момент через поиск.']
    }[step] || ['Выбор снаряжения', 'Отметьте подходящий вариант.'];
    if (el.startKicker) el.startKicker.textContent = flow.origin === 'picker' ? 'Ember Studio · быстрый выбор' : 'Ember Studio · старт';
    if (el.startTitle) el.startTitle.textContent = info[0];
    if (el.startSub) el.startSub.textContent = info[1];
    if (el.startStep) el.startStep.textContent = 'Шаг ' + (idx + 1) + ' из ' + seq.length;
    if (el.startOptions) {
      el.startOptions.setAttribute('data-layout', step === 'mode' ? 'mode' : 'grid');
      var html = '';
      if (step === 'mode') {
        html += optCard('mode', 'cig', flow.draft.mode === 'cig', null, '', '', '', '');
        html = '<div class="start-opt-wrap"><button type="button" class="start-opt is-mode' + (flow.draft.mode === 'cig' ? ' is-selected' : '') + '" data-opt-kind="mode" data-opt-id="cig" aria-pressed="' + (flow.draft.mode === 'cig') + '">' +
          '<span class="start-mode-icon" aria-hidden="true">' + modeIconSvg('cig') + '</span>' +
          '<span class="start-opt-body"><span class="start-opt-kicker">Табак и огонь</span><span class="start-opt-name">Сигареты</span><span class="start-opt-meta">Пачка + зажигалка</span>' +
          '<span class="start-opt-desc">Marlboro Red, Camel Filters, Chapman Brown и Chesterfield Aroma. Сначала пачка, затем отдельно зажигалка.</span>' +
          '<span class="start-opt-tags"><span class="start-opt-price">2 шага</span><span class="start-opt-meta">4 пачки · 4 зажигалки</span></span></span>' +
          '<span class="start-opt-check" aria-hidden="true">✓</span></button></div>';
        html += '<div class="start-opt-wrap"><button type="button" class="start-opt is-mode' + (flow.draft.mode === 'ecig' ? ' is-selected' : '') + '" data-opt-kind="mode" data-opt-id="ecig" aria-pressed="' + (flow.draft.mode === 'ecig') + '">' +
          '<span class="start-mode-icon" aria-hidden="true">' + modeIconSvg('ecig') + '</span>' +
          '<span class="start-opt-body"><span class="start-opt-kicker">Пар и жидкости</span><span class="start-opt-name">Электронные сигареты</span><span class="start-opt-meta">Подик + жидкость</span>' +
          '<span class="start-opt-desc">XROS 5, отдельная жидкость и заправка картриджа. Раздел «Одноразки» уже готовится — отметка «Скоро».</span>' +
          '<span class="start-opt-tags"><span class="start-opt-price">2 шага</span><span class="start-opt-meta">Подик · жидкость · одноразки скоро</span></span></span>' +
          '<span class="start-opt-check" aria-hidden="true">✓</span></button></div>';
      } else if (step === 'pack') {
        D.productsByCategory('pack').forEach(function (p) {
          var tags = '<span class="start-opt-price">' + esc(D.formatPrice(p.price)) + '</span>';
          html += optCard('pack', p.id, flow.draft.packId === p.id, packThumb(p.id), p.brand || '', p.name, p.desc || p.meta, tags);
        });
      } else if (step === 'lighter') {
        var cur = flow.draft.lighter || {};
        D.productsByCategory('lighter').forEach(function (p) {
          var selected = cur.id === p.id;
          var color = p.lighterType === 'plastic' ? (cur.color || '#d93a3a') : '';
          var tags = '<span class="start-opt-price">' + esc(D.formatPrice(p.price)) + '</span><span class="start-opt-meta">' + esc(p.meta || '') + '</span>';
          html += optCard('lighter', p.id, selected, lighterThumb(p.lighterType, color), p.lighterType === 'petrol' ? 'Бензиновая' : (p.lighterType === 'plastic' ? 'Пластик' : 'Металл'), p.name, p.desc || p.meta, tags);
        });
        if (cur.id === 'plastic') {
          var activeColor = cur.color || '#d93a3a';
          html += '<div class="start-colors" role="group" aria-label="Цвет пластиковой зажигалки"><span class="start-colors-label">Цвет корпуса</span>' +
            COLORS.map(function (c) {
              var on = activeColor === c.hex;
              return '<button type="button" class="color-dot' + (on ? ' is-active' : '') + '" data-opt-kind="color" data-opt-id="' + esc(c.hex) + '" data-opt-name="' + esc(c.name) + '" style="--dot:' + esc(c.hex) + '" title="' + esc(c.name) + '" aria-label="' + esc(c.name) + '" aria-pressed="' + (on ? 'true' : 'false') + '"></button>';
            }).join('') + '</div>';
        }
      } else if (step === 'pod') {
        D.productsByCategory('pod').forEach(function (p) {
          var tags = '<span class="start-opt-price">' + esc(D.formatPrice(p.price)) + '</span><span class="start-opt-meta">' + esc(p.meta || '') + '</span>';
          html += optCard('pod', p.id, flow.draft.podId === p.id, podThumb(), 'Устройство', p.name, p.desc || p.meta, tags);
        });
      } else if (step === 'liquid') {
        D.productsByCategory('liquid').forEach(function (p) {
          var tags = '<span class="start-opt-price">' + esc(D.formatPrice(p.price)) + '</span><span class="start-opt-meta">' + esc((p.volumeMl || 30) + ' мл · ' + ((p.flavors || []).join(', ') || p.meta || '')) + '</span>';
          html += optCard('liquid', p.id, flow.draft.liquidId === p.id, liquidThumb(), 'Жидкость · отдельно', p.name, p.desc || p.meta, tags);
        });
      }
      el.startOptions.innerHTML = html;
    }
    var first = idx <= 0;
    var last = idx >= seq.length - 1;
    if (el.startBack) { el.startBack.hidden = first; }
    if (el.startCancel) { el.startCancel.hidden = flow.origin !== 'picker'; }
    if (el.startNext) {
      el.startNext.hidden = false;
      el.startNext.disabled = !requiredStepOk();
      el.startNext.textContent = last ? (type === 'ecig' ? 'Запустить пар →' : 'Запустить сцену →') : 'Далее →';
    }
  }
  function flowSteps(step, type) {
    var steps = type === 'ecig' ? ['pod', 'liquid'] : ['pack', 'lighter'];
    return flow.origin === 'start' ? ['mode'].concat(steps) : steps;
  }
  function requiredStepOk() {
    if (!flow.draft) return false;
    if (flow.step === 'mode') return !!flow.draft.mode;
    if (flow.step === 'pack') return !!flow.draft.packId;
    if (flow.step === 'lighter') return !!(flow.draft.lighter && flow.draft.lighter.id);
    if (flow.step === 'pod') return !!flow.draft.podId;
    if (flow.step === 'liquid') return !!flow.draft.liquidId;
    return true;
  }
  function focusStartControl(kind, id) {
    if (!el.startOptions) return;
    var nodes = el.startOptions.querySelectorAll('[data-opt-kind]');
    for (var i = 0; i < nodes.length; i++) {
      if (kind && nodes[i].getAttribute('data-opt-kind') === kind && nodes[i].getAttribute('data-opt-id') === id) {
        try { nodes[i].focus({ preventScroll: true }); } catch (e) {}
        return;
      }
    }
    var sel = el.startOptions.querySelector('.start-opt.is-selected') || el.startOptions.querySelector('.start-opt');
    if (sel) { try { sel.focus({ preventScroll: true }); } catch (e) {} }
  }
  function collectDraft() {
    var cig = window.EmberCig && window.EmberCig.getState ? window.EmberCig.getState() : {};
    var ecig = window.EmberPod && window.EmberPod.getState ? window.EmberPod.getState() : {};
    var lig = cig.lighter ? { id: cig.lighter.id, type: cig.lighter.type, color: cig.lighter.color, colorName: cig.lighter.colorName } : null;
    return { mode: currentMode, packId: cig.packId || null, lighter: lig, podId: ecig.deviceId || null, liquidId: ecig.liquidId || null };
  }
  function openStartFlow(opts) {
    opts = opts || {};
    flow.open = true;
    flow.origin = opts.origin || 'start';
    flow.prevMode = flow.origin === 'picker' && opts.prevMode ? opts.prevMode : null;
    flow.draft = collectDraft();
    if (flow.origin === 'picker' && opts.type) {
      flow.type = opts.type === 'ecig' ? 'ecig' : 'cig';
      flow.draft.mode = flow.type;
    } else {
      flow.type = flow.draft.mode;
    }
    flow.step = flow.origin === 'picker'
      ? (opts.step || (flow.type === 'ecig' ? (flow.draft.podId ? 'liquid' : 'pod') : (flow.draft.packId ? 'lighter' : 'pack')))
      : 'mode';
    flow.lastFocus = document.activeElement;
    closeTopMenus();
    if (el.startScreen) {
      el.startScreen.hidden = false;
      renderStart();
      if (flow.step === 'mode') focusStartControl('mode', flow.draft.mode);
      else focusStartControl('', '');
      if (el.startNext) { try { el.startNext.focus({ preventScroll: true }); } catch (e) {} }
    }
  }
  function closeStartFlow() {
    if (el.startScreen) el.startScreen.hidden = true;
    flow.open = false;
    flow.origin = 'start';
    var lf = flow.lastFocus;
    flow.lastFocus = null;
    if (lf && typeof lf.focus === 'function') { try { lf.focus({ preventScroll: true }); } catch (e) {} }
  }
  function handleOptionClick(kind, id, name) {
    if (!flow.open || !flow.draft || !kind || !id) return;
    var d = flow.draft;
    if (kind === 'mode') {
      d.mode = id === 'ecig' ? 'ecig' : 'cig';
      flow.type = d.mode;
    } else if (kind === 'pack') {
      d.packId = id;
    } else if (kind === 'lighter') {
      var p = D.getProduct(id);
      if (!p || p.category !== 'lighter') return;
      var type = p.lighterType || 'metal';
      var keepColor = d.lighter && d.lighter.color ? d.lighter.color : '#d93a3a';
      var keepName = d.lighter && d.lighter.colorName ? d.lighter.colorName : 'Красный';
      d.lighter = {
        id: id, type: type,
        color: type === 'plastic' ? keepColor : '#d93a3a',
        colorName: type === 'plastic' ? keepName : 'Красный'
      };
    } else if (kind === 'color') {
      d.lighter = { id: 'plastic', type: 'plastic', color: id, colorName: name || '' };
    } else if (kind === 'pod') {
      d.podId = id;
    } else if (kind === 'liquid') {
      d.liquidId = id;
    }
    renderStart();
    focusStartControl(kind, id);
  }
  function goStartNext() {
    if (!flow.open || !requiredStepOk()) return;
    if (flow.step === 'mode') {
      flow.type = flow.draft.mode === 'ecig' ? 'ecig' : 'cig';
      flow.step = flow.type === 'ecig' ? 'pod' : 'pack';
      renderStart(); focusStartControl('', '');
    } else if (flow.step === 'pack') {
      flow.step = 'lighter'; renderStart(); focusStartControl('', '');
    } else if (flow.step === 'pod') {
      flow.step = 'liquid'; renderStart(); focusStartControl('', '');
    } else {
      commitDraft(flow.draft);
    }
  }
  function goStartBack() {
    if (!flow.open) return;
    var seq = flowSteps(flow.step, flow.type);
    var idx = seq.indexOf(flow.step);
    if (idx <= 0) return;
    flow.step = seq[idx - 1];
    renderStart(); focusStartControl('', '');
  }
  function cancelStartFlow() {
    if (!flow.open) return;
    var prev = flow.prevMode;
    var wasType = flow.type;
    closeStartFlow();
    flow.prevMode = null;
    // ПРАВКА: отмена быстрого пикера возвращает прежний режим, чтобы не оставлять пустую сцену
    if (prev && prev !== currentMode && wasType === currentMode) {
      if (currentMode === 'ecig') { if (window.EmberPod) window.EmberPod.deactivate(); }
      else if (window.EmberCig) window.EmberCig.stopForSwitch();
      dispatch('ember:modechange');
      currentMode = prev;
      if (currentMode === 'ecig' && window.EmberPod) window.EmberPod.activate();
      else if (window.EmberCig) window.EmberCig.activate();
      refreshToggleUI(); resetSearchState(); refreshSearch(); persistState();
      toast(prev === 'ecig' ? 'Остаёмся в электронных сигаретах' : 'Остаёмся в обычных сигаретах', 'info', 2400);
      return;
    }
    toast('Выбор можно завершить позже — кнопка режима или поиск подскажут, чего не хватает.', 'info', 2800);
  }

  // ---------- 5. Применение выбранного снаряжения и переключение режимов ----------
  function commitDraft(d) {
    d = d || {};
    if (d.packId && window.EmberCig) {
      if (window.EmberCig.getState().packId !== d.packId) window.EmberCig.selectPack(d.packId, { force: true });
    }
    if (d.lighter && d.lighter.id && window.EmberCig) {
      var cl = window.EmberCig.getState().lighter;
      if (!cl || cl.id !== d.lighter.id || cl.type !== d.lighter.type || cl.color !== d.lighter.color) {
        window.EmberCig.selectLighter(d.lighter.id, { force: true, color: d.lighter.color, colorName: d.lighter.colorName });
      }
    }
    var targetMode = d.mode === 'ecig' ? 'ecig' : 'cig';
    if (targetMode === 'ecig') {
      if (currentMode !== 'ecig' || !body.classList.contains('mode-ecig')) {
        if (currentMode !== 'ecig' && window.EmberCig) window.EmberCig.stopForSwitch();
        if (currentMode !== 'ecig') dispatch('ember:modechange');
      }
      currentMode = 'ecig';
      if (window.EmberPod) {
        if (d.podId && window.EmberPod.getState().deviceId !== d.podId) window.EmberPod.choose('pod', d.podId);
        if (d.liquidId && window.EmberPod.getState().liquidId !== d.liquidId) window.EmberPod.choose('liquid', d.liquidId);
        if (!body.classList.contains('mode-ecig')) window.EmberPod.activate();
      }
    } else {
      if (window.EmberPod && (currentMode === 'ecig' || body.classList.contains('mode-ecig'))) {
        window.EmberPod.deactivate();
        dispatch('ember:modechange');
      }
      currentMode = 'cig';
      if (window.EmberCig) window.EmberCig.activate();
    }
    refreshToggleUI();
    resetSearchState();
    refreshSearch();
    persistState();
    flow.prevMode = null;
    closeStartFlow();
    toast(targetMode === 'ecig'
      ? 'Готово! Нажмите на сцену, чтобы заправить подик, затем удерживайте для затяжки.'
      : 'Готово! Нажмите на пачку — достанем сигарету, затем нажмите на неё, чтобы поджечь.', 'ok', 3200);
  }
  function toggleMode() {
    if (flow.open) return;
    var prev = currentMode;
    var target = currentMode === 'ecig' ? 'cig' : 'ecig';
    closeTopMenus();
    if (target === 'ecig') {
      if (currentMode === 'cig' && window.EmberCig) {
        window.EmberCig.stopForSwitch();
        dispatch('ember:modechange');
      }
      currentMode = 'ecig';
      if (window.EmberPod) window.EmberPod.activate();
      refreshToggleUI(); resetSearchState(); refreshSearch(); persistState();
      var st = window.EmberPod ? window.EmberPod.getState() : {};
      if (!st.deviceId || !st.liquidId) {
        openStartFlow({ origin: 'picker', type: 'ecig', step: !st.deviceId ? 'pod' : 'liquid', prevMode: prev });
      } else {
        toast('Режим: электронные сигареты · ' + productName(st.deviceId) + ' + ' + productName(st.liquidId), 'ok', 2800);
      }
    } else {
      if (window.EmberPod && (currentMode === 'ecig' || body.classList.contains('mode-ecig'))) {
        window.EmberPod.deactivate();
        dispatch('ember:modechange');
      }
      currentMode = 'cig';
      if (window.EmberCig) window.EmberCig.activate();
      refreshToggleUI(); resetSearchState(); refreshSearch(); persistState();
      var cs = window.EmberCig ? window.EmberCig.getState() : {};
      if (!cs.packId || !cs.lighter || !cs.lighter.id) {
        openStartFlow({ origin: 'picker', type: 'cig', step: !cs.packId ? 'pack' : 'lighter', prevMode: prev });
      } else {
        toast('Режим: сигареты · ' + productName(cs.packId) + ' / ' + productName(cs.lighter.id), 'ok', 2800);
      }
    }
  }
  function afterPodExit() {
    currentMode = 'cig';
    if (window.EmberCig) window.EmberCig.activate();
    refreshToggleUI(); resetSearchState(); refreshSearch(); persistState();
    toast('Режим: сигареты · нажмите на пачку, чтобы достать сигарету', 'info', 2600);
  }

  // ---------- 6. Сброс сессии ----------
  function disarmReset() {
    resetArmed = false;
    if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
    if (el.resetSession) {
      el.resetSession.classList.remove('is-armed');
      el.resetSession.textContent = 'Сбросить сессию';
    }
  }
  function performReset() {
    closeTopMenus();
    dispatch('ember:sessionreset');
    if (window.EmberCig) window.EmberCig.stopForSwitch();
    if (window.EmberPod) { window.EmberPod.deactivate(); window.EmberPod.restore({}); }
    if (window.EmberCigSound && typeof window.EmberCigSound.stopAll === 'function') window.EmberCigSound.stopAll();
    if (window.VapeSound && typeof window.VapeSound.stopAll === 'function') window.VapeSound.stopAll();
    currentMode = 'cig';
    if (window.EmberAudio && typeof window.EmberAudio.setMuted === 'function') window.EmberAudio.setMuted(false, { silent: true });
    if (window.EmberCig) {
      var defaults = {};
      D.productsByCategory('pack').forEach(function (p) { defaults[p.id] = 20; });
      window.EmberCig.restore({
        packId: (D.productsByCategory('pack')[0] || {}).id, count: 20, packCounts: defaults,
        lighter: { id: 'metal', type: 'metal', color: '#d93a3a', colorName: 'Красный' }
      });
      window.EmberCig.activate();
      if (window.EmberCig.applyMuteUI) window.EmberCig.applyMuteUI();
    }
    applyBackground('graphite', false);
    refreshToggleUI(); resetSearchState(); refreshSearch(); persistState();
    closeStartFlow();
    openStartFlow({ origin: 'start' });
    toast('Сессия сброшена — выберите формат и снаряжение заново', 'info', 2600);
  }

  // ---------- 7. События ----------
  function bindEvents() {
    if (el.bgToggle) {
      el.bgToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        closeSearchMenu();
        if (!el.bgDropdown) return;
        var open = el.bgDropdown.hidden;
        el.bgDropdown.hidden = !open;
        el.bgToggle.setAttribute('aria-expanded', String(open));
        if (open) renderBgList();
      });
    }
    if (el.bgList) {
      el.bgList.addEventListener('click', function (e) {
        var btn = closest(e.target, '[data-bg-id]');
        if (!btn) return;
        e.stopPropagation();
        applyBackground(btn.getAttribute('data-bg-id'), true);
      });
    }
    if (el.resetSession) {
      el.resetSession.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!resetArmed) {
          resetArmed = true;
          el.resetSession.classList.add('is-armed');
          el.resetSession.textContent = 'Точно сбросить?';
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(disarmReset, 3200);
          return;
        }
        disarmReset();
        performReset();
      });
    }
    if (el.ecigToggle) {
      el.ecigToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMode();
      });
    }
    if (el.searchChips) {
      el.searchChips.addEventListener('click', function (e) {
        var chip = closest(e.target, '[data-chip]');
        if (!chip) return;
        e.stopPropagation();
        searchState.category = chip.getAttribute('data-chip') || 'all';
        refreshSearch();
      });
    }
    if (el.searchInput) {
      el.searchInput.addEventListener('input', function () {
        searchState.query = el.searchInput.value || '';
        renderSearchResults();
      });
      el.searchInput.addEventListener('click', function (e) { e.stopPropagation(); });
    }
    if (el.searchResults) {
      el.searchResults.addEventListener('click', function (e) {
        var dot = closest(e.target, '[data-search-color]');
        if (dot) {
          e.stopPropagation();
          if (window.EmberCig) {
            if (!window.EmberCig.setPlasticColor(dot.getAttribute('data-search-color'), dot.getAttribute('data-color-name'))) {
              toast('Дождитесь завершения цикла сигареты — затем можно сменить цвет', 'info', 2600);
              return;
            }
            refreshSearch();
            persistState();
          }
          return;
        }
        var btn = closest(e.target, '[data-search-pick]');
        if (btn) {
          e.stopPropagation();
          selectSearchProduct(btn.getAttribute('data-search-pick'));
        }
      });
    }
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (el.bgDropdown && !el.bgDropdown.hidden && !closest(t, '.bg-wrap')) closeBgMenu();
      if (el.searchDropdown && !el.searchDropdown.hidden && !closest(t, '.search-wrap')) closeSearchMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (el.bgDropdown && !el.bgDropdown.hidden) { closeBgMenu(); return; }
      if (el.searchDropdown && !el.searchDropdown.hidden) { closeSearchMenu(); return; }
      if (flow.open && flow.origin === 'picker') cancelStartFlow();
    });
    if (el.startOptions) {
      el.startOptions.addEventListener('click', function (e) {
        var btn = closest(e.target, '[data-opt-kind]');
        if (!btn) return;
        handleOptionClick(btn.getAttribute('data-opt-kind'), btn.getAttribute('data-opt-id'), btn.getAttribute('data-opt-name'));
      });
    }
    if (el.startNext) el.startNext.addEventListener('click', goStartNext);
    if (el.startBack) el.startBack.addEventListener('click', goStartBack);
    if (el.startCancel) el.startCancel.addEventListener('click', cancelStartFlow);
  }

  // ---------- 8. Инициализация ----------
  window.EmberStudio = {
    persist: persistState,
    refreshSearch: refreshSearch,
    afterPodExit: afterPodExit,
    openStartFlow: openStartFlow,
    getState: stateSnapshot
  };

  function init() {
    if (window.EmberAudio && typeof saved.muted === 'boolean') {
      try { window.EmberAudio.setMuted(saved.muted, { silent: true }); } catch (e) {}
    }
    applyBackground(saved.bg || 'graphite', false);
    if (window.EmberCig) {
      var sc = saved.cig || {};
      window.EmberCig.restore({
        packId: sc.packId || saved.packId,
        count: typeof sc.count === 'number' ? sc.count : saved.count,
        packCounts: sc.packCounts || saved.packCounts,
        lighter: sc.lighter || saved.lighter
      });
    }
    if (window.EmberPod) window.EmberPod.restore(saved.ecig || {});
    currentMode = saved.mode === 'ecig' ? 'ecig' : 'cig';
    booting = false;
    if (currentMode === 'ecig' && window.EmberPod) window.EmberPod.activate();
    else if (window.EmberCig) window.EmberCig.activate();
    if (window.EmberCig && window.EmberCig.applyMuteUI) window.EmberCig.applyMuteUI();
    refreshToggleUI();
    resetSearchState();
    refreshSearch();
    bindEvents();
    if (window.EmberAudio && typeof window.EmberAudio.onChange === 'function') {
      window.EmberAudio.onChange(function (muted) {
        if (muted && window.VapeSound && typeof window.VapeSound.stopAll === 'function') window.VapeSound.stopAll();
        if (window.EmberCig && window.EmberCig.applyMuteUI) window.EmberCig.applyMuteUI();
        persistState();
      });
    }
    openStartFlow({ origin: 'start' });
    persistState();
  }
  init();
})();
