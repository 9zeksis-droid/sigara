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
  var BURN_MS = 14000;   // ПРАВКА: сигарета тлеет дольше (раньше 5200), чтобы успеть сделать несколько затяжек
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
  var burnProgress = 0;
  // ПРАВКА: затяжка сигареты по удержанию (управляет контроллер удержания в конце файла)
  var puffHolding = false;   // идёт удержание
  var puffDepth = 0;         // 0..1 — глубина затяжки по длительности удержания
  var puffBoost = 0;         // сглаженная яркость/скорость тления
  var cigPuffs = 0;          // сделано затяжек сигаретой (внутренний учёт)
  var count = 20;

  // ---- Звук: cig-sound.js (HTMLAudio из Data URI) + mute в localStorage ----
  var muted = false;
  try { muted = localStorage.getItem('ember-muted') === '1'; } catch (e) {}

  function cigSound() { return window.EmberCigSound || null; }

  function startBurnSound() {
    var sound = cigSound();
    if (muted || !sound || !burning) return;
    sound.startBurn();
  }

  function stopBurnSound() {
    var sound = cigSound();
    if (sound) sound.stopBurn();
  }

  function stopAllCigSound() {
    var sound = cigSound();
    if (sound) sound.stopAll();
  }

  function applyMuteUI() {
    if (!soundToggle) return;
    soundToggle.classList.toggle('is-muted', muted);
    soundToggle.setAttribute('aria-pressed', muted ? 'false' : 'true');
    soundToggle.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
  }

  if (soundToggle) {
    applyMuteUI();
    soundToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      muted = !muted;
      try { localStorage.setItem('ember-muted', muted ? '1' : '0'); } catch (e2) {}
      applyMuteUI();
      if (muted) stopAllCigSound();
      else if (burning) startBurnSound();
    });
  }

  function playIgniteSound() {
    var sound = cigSound();
    if (muted || !sound) return;
    sound.playIgnite({ chainBurn: true });
  }

  // Конфиги (легко расширять)
  var PACKS = [
    { id: 'marlboro-red', name: 'Marlboro Red', brand: 'Marlboro' },
    { id: 'camel-filters', name: 'Camel Filters', brand: 'Camel' },
    { id: 'chapman-brown', name: 'Chapman Brown', brand: 'Chapman' },
    { id: 'chesterfield-aroma', name: 'Chesterfield Aroma Brown', brand: 'Chesterfield' }
  ];
  var selectedPackId = 'marlboro-red';
  var packCounts = {};
  PACKS.forEach(function (p) { packCounts[p.id] = 20; });

  var LIGHTER_TYPES = [
    { id: 'metal', name: 'Железная зажигалка', type: 'metal', meta: 'Металл' },
    { id: 'plastic', name: 'Пластиковая зажигалка', type: 'plastic', meta: '5 цветов' },
    { id: 'last-manner', name: 'Last Manner', type: 'petrol', meta: 'Бензиновая' },
    { id: 'zippo-jd', name: "Zippo Jack Daniel's", type: 'petrol', meta: 'Бензиновая' }
  ];
  var PLASTIC_COLORS = [
    { id: 'red', name: 'Красный', hex: '#d93a3a' },
    { id: 'yellow', name: 'Жёлтый', hex: '#e2b93b' },
    { id: 'green', name: 'Зелёный', hex: '#3ea56a' },
    { id: 'black', name: 'Чёрный', hex: '#2a2a2d' },
    { id: 'white', name: 'Белый', hex: '#e8e7e3' }
  ];
  var selectedLighter = { id: 'metal', type: 'metal', color: '#d93a3a', colorName: 'Красный' };
  var activeTab = 'packs';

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
    packMarlboro.style.display = (!isCamel && !isChapman && !isChester) ? '' : 'none';
    packCamel.style.display = isCamel ? '' : 'none';
    packChapman.style.display = isChapman ? '' : 'none';
    packChesterfield.style.display = isChester ? '' : 'none';
    updateBuyPackIcon();
    applyCigaretteProfile();
  }

  function selectPack(id) {
    if (id === selectedPackId || busy) return;
    packCounts[selectedPackId] = count;
    selectedPackId = id;
    count = packCounts[id] != null ? packCounts[id] : 20;
    applyPack();
    updateCounter();
    resetPackPosition();
    resetCigarette();
    if (count > 0) {
      hideBuyButton();
      pack.style.opacity = '';
    } else {
      pack.style.opacity = '0';
      mover.style.opacity = '0';
      showBuyButton();
    }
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
    emberGlow.setAttribute('cx', String(cx));
    emberCore.setAttribute('cx', String(cx));
    emberGlow.setAttribute('rx', camel ? '20' : '18');
    emberCore.setAttribute('rx', camel ? '12.5' : '11');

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
    lighterUnit.style.display = (isLastManner || isZippo) ? 'none' : '';
    lighterLastManner.style.display = isLastManner ? '' : 'none';
    lighterZippo.style.display = isZippo ? '' : 'none';
    if (isLastManner || isZippo) return;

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
      lighterMetalTexture.setAttribute('opacity', '1');
      lighterPlasticDetails.setAttribute('opacity', '0');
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
      lighterMetalTexture.setAttribute('opacity', '0');
      lighterPlasticDetails.setAttribute('opacity', '1');
    }
  }

  function setActiveTab(tab) {
    activeTab = tab;
    searchTabs.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tab);
    });
  }

  function renderSearch() {
    searchResults.innerHTML = '';

    function addGroupTitle(text) {
      var t = document.createElement('div');
      t.className = 'search-group-title';
      t.textContent = text;
      searchResults.appendChild(t);
    }

    function renderPacks() {
      addGroupTitle('Пачки');
      PACKS.forEach(function (p) {
        var active = p.id === selectedPackId;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-item' + (active ? ' is-active' : '');
        btn.innerHTML = '<span>' + p.name + '</span><span class="search-item-meta">' + (active ? 'Используется' : 'Не используется') + '</span>';
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (busy) return;
          selectPack(p.id);
          renderSearch();
        });
        searchResults.appendChild(btn);
      });
    }

    function renderLighterItem(l) {
      var active = (l.id === selectedLighter.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-item' + (active ? ' is-active' : '');
      btn.innerHTML = '<span>' + l.name + '</span><span class="search-item-meta">' + (active ? 'Активна' : l.meta) + '</span>';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (busy) return;
        stopAllCigSound();
        selectedLighter.id = l.id;
        selectedLighter.type = l.type;
        if (l.type === 'plastic' && !selectedLighter.color) selectedLighter.color = PLASTIC_COLORS[0].hex;
        applyLighter();
        renderSearch();
      });
      searchResults.appendChild(btn);

      if (l.type === 'plastic') {
        var row = document.createElement('div');
        row.className = 'search-colors';
        PLASTIC_COLORS.forEach(function (c) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'color-dot' + ((selectedLighter.type === 'plastic' && selectedLighter.color === c.hex) ? ' is-active' : '');
          dot.style.setProperty('--dot', c.hex);
          dot.title = c.name;
          dot.setAttribute('aria-label', c.name);
          dot.addEventListener('click', function (e) {
            e.stopPropagation();
            if (busy) return;
            stopAllCigSound();
            selectedLighter.id = 'plastic';
            selectedLighter.type = 'plastic';
            selectedLighter.color = c.hex;
            selectedLighter.colorName = c.name;
            applyLighter();
            renderSearch();
          });
          row.appendChild(dot);
        });
        searchResults.appendChild(row);
      }
    }

    function renderLighters() {
      addGroupTitle('Зажигалки');
      LIGHTER_TYPES.filter(function (l) { return l.type !== 'petrol'; }).forEach(renderLighterItem);
      addGroupTitle('Бензиновые зажигалки');
      LIGHTER_TYPES.filter(function (l) { return l.type === 'petrol'; }).forEach(renderLighterItem);
    }

    if (activeTab === 'packs') renderPacks();
    else renderLighters();
  }

  function updateCounter() {
    packCounts[selectedPackId] = count;
    counterValue.textContent = String(count);
    counterValue.classList.toggle('low', count <= 3);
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
    var h = Math.max(0, PAPER_BOTTOM - topY);
    paper.setAttribute('y', topY.toFixed(2));
    paper.setAttribute('height', h.toFixed(2));
    if (paperClipRect) {
      paperClipRect.setAttribute('y', topY.toFixed(2));
      paperClipRect.setAttribute('height', h.toFixed(2));
    }
    var lineTop = topY + 2;
    var lineBottom = PAPER_BOTTOM - 2;
    if (h < 4) {
      lineTop = PAPER_BOTTOM;
      lineBottom = PAPER_BOTTOM;
    }
    paperHighlight.setAttribute('y1', lineTop.toFixed(2));
    paperHighlight.setAttribute('y2', lineBottom.toFixed(2));
    paperSeam.setAttribute('y1', lineTop.toFixed(2));
    paperSeam.setAttribute('y2', lineBottom.toFixed(2));
  }

  function setBurnProgress(p) {
    burnProgress = p;
    var travel = TRAVEL * p;
    var topY = FULL_TOP + travel;

    setPaper(topY);
    tip.setAttribute('transform', 'translate(0,' + travel.toFixed(2) + ')');
    smoke.setAttribute('transform', 'translate(0,' + travel.toFixed(2) + ')');
    glow.setAttribute('cy', cigSy(336 + travel).toFixed(2));

    var cool = 1 - p;
    var pulse = 0.92 + 0.08 * Math.sin(p * Math.PI * 10);
    var emberOpacity = (0.55 + 0.45 * cool) * pulse;
    var coreOpacity = (0.45 + 0.45 * cool) * pulse;
    var crackOpacity = (0.35 + 0.55 * cool) * (0.9 + 0.1 * Math.sin(p * Math.PI * 8 + 0.6));
    var glowOpacity = (0.18 + 0.22 * cool) * pulse;
    // ПРАВКА: при затяжке уголёк разгорается ярче и пульсирует сильнее
    emberOpacity = Math.min(1, emberOpacity + 0.45 * puffBoost);
    coreOpacity = Math.min(1, coreOpacity + 0.5 * puffBoost);
    crackOpacity = Math.min(1, crackOpacity + 0.4 * puffBoost);
    glowOpacity = Math.min(0.9, glowOpacity + 0.42 * puffBoost);

    emberGlow.setAttribute('opacity', emberOpacity.toFixed(3));
    emberCore.setAttribute('opacity', coreOpacity.toFixed(3));
    emberCrack.setAttribute('opacity', crackOpacity.toFixed(3));
    glow.setAttribute('opacity', glowOpacity.toFixed(3));

    var scale = (0.96 + 0.06 * pulse * (0.75 + 0.25 * cool)) * (1 + 0.3 * puffBoost);
    emberGlow.setAttribute('rx', (24 * scale).toFixed(2));
    emberGlow.setAttribute('ry', (16 * (0.96 + 0.05 * Math.sin(p * Math.PI * 9))).toFixed(2));
  }

  function setMoverHome() {
    mover.classList.remove('throwing', 'entering');
    mover.style.transform = '';
    mover.style.opacity = '';
  }

  function resetCigaretteVisual() {
    stopAllCigSound();
    setBurnProgress(0);
    glow.setAttribute('opacity', '0');
    emberGlow.setAttribute('opacity', '0');
    emberCore.setAttribute('opacity', '0');
    emberCrack.setAttribute('opacity', '0');
    stage.classList.remove('burning');
    stage.classList.remove('done');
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
  }

  function finishCycle() {
    busy = false;
    burning = false;
    clearTimers();
    resetCigarette();
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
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

  function throwButt() {
    burning = false;
    puffHolding = false; puffBoost = 0; // ПРАВКА: сигарета догорела — затяжка прекращается
    stopAllCigSound();
    stage.classList.remove('burning');
    stage.classList.add('done');
    showButt();

    later(function () {
      glow.setAttribute('opacity', '0');
      mover.classList.remove('entering');
      void mover.getBoundingClientRect();
      mover.classList.add('throwing');

      later(function () {
        mover.classList.remove('throwing');
        mover.style.opacity = '0';

        // Сигарета догорела — уменьшаем счётчик
        count = Math.max(0, count - 1);
        updateCounter();

        later(function () {
          if (count <= 0) {
            throwEmptyPack();
          } else {
            spawnNewCigarette();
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

  // ПРАВКА: прогорание теперь интегрируется по времени и ускоряется затяжкой (до ×2.2 при глубокой)
  function animateBurn() {
    var last = null, rawP = 0, lastWisp = 0;
    function step(ts) {
      if (last === null) last = ts;
      var dt = Math.min(64, ts - last);
      last = ts;
      var target = puffHolding ? 0.35 + 0.65 * puffDepth : 0;
      puffBoost += (target - puffBoost) * 0.14;
      rawP = Math.min(1, rawP + dt / BURN_MS * (1 + 1.2 * puffBoost));
      var eased = rawP * (2 - rawP);
      var mixed = rawP * 0.65 + eased * 0.35;
      setBurnProgress(mixed);
      // лёгкий боковой дымок уголька, при затяжке — чаще
      if (window.EmberSmoke && ts - lastWisp > (puffHolding ? 90 : 260)) {
        lastWisp = ts;
        window.EmberSmoke.wisp('cig', cigTipPoint, puffHolding ? 0.9 : 0.45);
      }
      if (rawP < 1) {
        raf = requestAnimationFrame(step);
      } else {
        puffBoost = 0;
        throwButt();
      }
    }
    raf = requestAnimationFrame(step);
  }

  function play() {
    // ПРАВКА: в режиме подика клики по сцене обрабатывает блок «Электронные сигареты»
    if (document.body.classList.contains('mode-ecig')) return;
    if (busy) return;
    if (count <= 0) return; // пачка пуста — нужна покупка
    busy = true;
    burning = false;
    clearTimers();
    stage.classList.remove('run', 'done', 'burning');
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
    resetCigarette();
    playIgniteSound();

    void stage.getBoundingClientRect();

    if (reduce.matches) {
      showButt();
      stage.classList.add('done');
      later(function () {
        // в reduce-motion завершаем цикл быстро
        mover.style.opacity = '0';
        count = Math.max(0, count - 1);
        updateCounter();
        if (count <= 0) {
          throwEmptyPack();
        } else {
          spawnNewCigarette();
        }
      }, 700);
      return;
    }

    stage.classList.add('run');

    later(function () {
      stage.classList.add('burning');
      burning = true;
      startBurnSound();
      glow.setAttribute('opacity', '0.42');
      emberGlow.setAttribute('opacity', '1');
      emberCore.setAttribute('opacity', '0.95');
      emberCrack.setAttribute('opacity', '0.95');
    }, BURN_DELAY - 180);

    later(function () {
      animateBurn();
    }, BURN_DELAY);

    later(function () {
      stage.classList.remove('run');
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
    resetCigarette();
    mover.style.opacity = '1';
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

  stage.addEventListener('click', play);
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      play();
    }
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

  searchTabs.forEach(function (tab) {
    tab.addEventListener('click', function (e) {
      e.stopPropagation();
      setActiveTab(tab.getAttribute('data-tab'));
      renderSearch();
    });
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

  // ПРАВКА: API затяжки сигаретой для контроллера удержания
  window.EmberCig = {
    canPuff: function () {
      return burning && !document.body.classList.contains('mode-ecig') &&
        !mover.classList.contains('throwing') && burnProgress < 0.985;
    },
    puffStart: function () {
      puffHolding = true;
      puffDepth = 0;
      startBurnSound();
    },
    puffUpdate: function (depth) { puffDepth = depth; return burning && burnProgress < 0.99; },
    puffEnd: function (depth) {
      puffHolding = false;
      cigPuffs++;
      if (window.EmberSmoke && burning) window.EmberSmoke.exhale('cig', depth, cigTipPoint);
    }
  };

  // Начальное состояние
  setActiveTab('packs');
  renderSearch();
  searchDropdown.hidden = true;
  applyPack();
  applyLighter();
  updateCounter();
  resetCigarette();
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

  // Чистая структура каталога: чтобы добавить модель или вкус,
  // достаточно добавить объект в соответствующий массив items.
  // Формат: { id, kind: 'pod' | 'liquid', name, meta, desc, flavors: [], aliases: [] }
  // ПРАВКА: у жидкости — volumeMl (объём флакона, мл) и fillMl (расход на одну заправку), напр. 30/6 = 5 заправок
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
          items: [
            {
              id: 'xros-5',
              kind: 'pod',
              name: 'XROS 5',
              meta: 'Vaporesso · под-система',
              desc: 'Голубой металлический корпус с волнистой текстурой, тёмный картридж и вертикальный LED-индикатор.',
              flavors: [],
              aliases: ['xros', 'xros 5', 'xros5', 'вапорессо', 'vaporesso', 'голубой', 'синий', 'подик']
            }
          ]
        },
        {
          id: 'pods-liquids',
          title: 'Жижа',
          subtitle: 'Жидкости для заправки',
          searchPlaceholder: 'Поиск по вкусу: арбуз, малина, земляника…',
          emptyTitle: 'Скоро добавим',
          emptyText: 'Здесь появятся вкусы, крепость и объём жидкости для заправки.',
          items: [
            {
              id: 'evil-nun-watermelon-strawberry',
              kind: 'liquid',
              name: 'Злая Монашка — Арбуз Земляника',
              meta: 'Жидкость · арбуз и земляника',
              desc: 'Тёмный флакон-капельница с чёрной крышкой и красно-чёрной этикеткой с иллюстрацией монашки.',
              flavors: ['Арбуз', 'Земляника'],
              volumeMl: 30,   // ПРАВКА: объём флакона
              fillMl: 6,      // ПРАВКА: расход одной заправки → 5 заправок
              aliases: ['арбуз малина', 'арбуз', 'земляника', 'малина', 'монашка', 'злая монашка', 'evil nun', 'watermelon', 'strawberry'],
              aliasNote: 'арбуз малина'
            }
          ]
        }
      ]
    },
    disposables: {
      title: 'Одноразки',
      subtitle: 'Готовые устройства с вкусами',
      emptyTitle: 'Скоро добавим',
      emptyText: 'Здесь появятся одноразовые устройства: вкусы, затяжки и заряд.',
      items: []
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
      stage.setAttribute('aria-label', active ? (labels[phase] || 'Сцена с подиком') : 'Зажечь сигарету');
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
    if (window.EmberCigSound) window.EmberCigSound.stopAll();
    pod.mode = 'ecig';
    syncPodClasses();
    updatePodUI();
  }

  function exitEcigMode() {
    if (pod.mode !== 'ecig') return;
    if (window.EmberCigSound) window.EmberCigSound.stopAll();
    clearPodAsync();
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
      refuse('Флакон закончился — возьмите новый в разделе «Жижа»');
      return;
    }
    var dose = Math.min(bottleDose(item), startMl);
    var liquidId = item.id;
    clearPodAsync();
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
      pod.phase = 'filled';
      pod.stage = null;
      syncPodClasses();
      updatePodUI();
      showToast(bottleMlOf(liquidId) <= 0
        ? 'Заправлено! Это был последний объём флакона — нажмите, чтобы затянуться'
        : 'Заправлено! Удерживайте нажатие на сцене: чем дольше, тем глубже затяжка', 'ok', 3600);
    }
    function startClose() {
      if (pod.phase !== 'pouring') return;
      clearPodAsync();
      // списываем объём флакона и фиксируем полный картридж
      pod.bottles[liquidId] = Math.max(0, Math.round((startMl - dose) * 100) / 100);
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
      showToast(bottleMlOf(pod.liquidId) <= 0
        ? 'Флакон закончился — возьмите новый в «Электронные сигареты → Подики → Жижа»'
        : 'Картридж пуст — нажмите, чтобы заправить снова', 'info', 3800);
    }
    applyLiquidLevel();
    syncPodClasses();
    updatePodUI();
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
      if (bottleMlOf(pod.liquidId) <= 0) { refuse('Флакон закончился — возьмите новый в разделе «Жижа»'); return; }
      startPour();
      return;
    }
    if (pod.phase === 'filled') {
      showToast('Удерживайте нажатие на сцене — чем дольше, тем глубже затяжка', 'info', 2600);
      return;
    }
    refuse('Сначала выбери и залей жижу');
  }

  // API для контроллера удержания (глубина depth: 0..1)
  window.EmberPod = {
    canPuff: function () { return pod.mode === 'ecig' && pod.phase === 'filled' && pod.charge > 0.02; },
    tap: handleStagePress,
    puffStart: function () {
      clearPodAsync();
      hideToast();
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
      pod.charge = Math.max(0, hold.startCharge - puffCost(depth));
      if (pod.charge < 0.02) pod.charge = 0;
      pod.liquidLevel = pod.charge / CART_CAP;
      applyLiquidLevel();
      pod.puffsTaken++;                       // затяжка засчитывается по завершении удержания
      pod.puffStage = 'exhale';
      setLed(depth * 0.5);
      if (window.EmberSmoke) window.EmberSmoke.exhale('pod', depth, mouthPoint);
      updatePodUI();
      showToast(depthWord(depth) + ' затяжка · в картридже ' + Math.round(pod.charge / CART_CAP * 100) + '%', 'info', 1800);
      pod.timer = setTimeout(finishPuff, reduceMotion.matches ? 400 : 900 + 1900 * depth);
    }
  };

  if (podExit) {
    podExit.addEventListener('click', function (e) {
      e.stopPropagation();
      exitEcigMode();
    });
  }

  toggle.addEventListener('click', function (e) {
    e.stopPropagation();
    open();
  });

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

  var parts = [], emitters = [], raf = 0, last = 0;

  function spawn(name, x, y, depth, scale, alphaMul, wind) {
    var P = PRESET[name], r = Math.random;
    var ang = -Math.PI / 2 + (r() - 0.5) * 2 * P.spread * (0.55 + 0.45 * r());
    var sp = lerp(P.speed, r()) * K * (0.6 + 0.8 * depth);
    parts.push({
      name: name,
      x: x + (r() - 0.5) * 10 * K, y: y + (r() - 0.5) * 6 * K,
      vx: Math.cos(ang) * sp + (wind || 0), vy: Math.sin(ang) * sp,
      rot: r() * 6.283, vr: (r() - 0.5) * 0.5,
      s0: lerp(P.s0, r()) * K * scale, s1: lerp(P.s1, r()) * K * (0.7 + 0.6 * depth) * scale,
      life: lerp(P.life, r()) * (0.85 + 0.3 * depth), age: 0,
      a: lerp(P.a, r()) * (0.65 + 0.5 * depth) * alphaMul,
      spr: SPRITES[name][(r() * SPRITES[name].length) | 0],
      drag: P.drag * (0.8 + r() * 0.4), buoy: P.buoy * K,
      turb: reduce.matches ? 0 : P.turb * K * (0.6 + r() * 0.8),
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
        spawn(em.name, pt.x - wr.left, pt.y - wr.top, em.depth, 0.8 + Math.random() * 0.4, 1, em.wind);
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
    // выдох после затяжки: объём и длительность растут с глубиной (0..1)
    exhale: function (name, depth, getPt) {
      var P = PRESET[name]; if (!P) return;
      depth = Math.max(0, Math.min(1, depth));
      var n = Math.round(lerp(P.count, depth) * (reduce.matches ? 0.4 : 1));
      emitters.push({ name: name, depth: depth, getPt: getPt, n: n, dur: lerp(P.dur, depth), t: 0, done: 0, wind: (Math.random() - 0.5) * 36 * K });
      kick();
    },
    // одиночная тонкая струйка (во время затяжки / от тлеющего уголька)
    wisp: function (name, getPt, strength) {
      if (!PRESET[name]) return;
      var wr = wrap.getBoundingClientRect(), pt = getPt();
      spawn(name, pt.x - wr.left, pt.y - wr.top, 0.1, 0.45 * (strength || 1), 0.45 * (strength || 1), 0);
      kick();
    },
    clear: function (name) {
      parts = name ? parts.filter(function (p) { return p.name !== name; }) : [];
      emitters = name ? emitters.filter(function (e) { return e.name !== name; }) : [];
      if (!parts.length && !emitters.length) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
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

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function word(d) { return d < 0.25 ? 'Лёгкая затяжка' : (d < 0.6 ? 'Средняя затяжка' : 'Глубокая затяжка'); }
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

  function begin() {
    if (st) return;
    var kind = body.classList.contains('mode-ecig') ? 'pod' : 'cig';
    var api = kind === 'pod' ? window.EmberPod : window.EmberCig;
    if (!api) return;
    st = { kind: kind, api: api, t0: performance.now(), puff: !!api.canPuff(), raf: 0 };
    if (st.puff) {
      api.puffStart();
      showMeter(kind);
      drawMeter(0, 0);
      st.raf = requestAnimationFrame(loop);
    }
  }

  function end(cancelled) {
    if (!st) return;
    var s = st;
    st = null;
    if (s.raf) cancelAnimationFrame(s.raf);
    hideMeter();
    var t = performance.now() - s.t0;
    if (s.puff) {
      s.api.puffEnd(clamp01(t / MAX_MS[s.kind]), t);
    } else if (!cancelled && s.kind === 'pod' && t < TAP_MAX && typeof s.api.tap === 'function') {
      s.api.tap(); // короткий тап: заправка / отказ. Сигарета поджигается обычным click-обработчиком.
    }
  }

  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    begin();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (name) {
    stage.addEventListener(name, function () { end(name === 'pointercancel'); });
  });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // долгое нажатие на тач-экране
  stage.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) begin();
  });
  stage.addEventListener('keyup', function (e) {
    if (e.key === 'Enter' || e.key === ' ') end(false);
  });
  window.addEventListener('blur', function () { end(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) end(true); });
})();
