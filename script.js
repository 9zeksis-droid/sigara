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
  var BURN_MS = 5200;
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
  var count = 20;

  // ---- Звук горения: встроенный ассет burn-sound.js + mute в localStorage ----
  var BURN_SOUND_SRC = window.BURN_SOUND_DATA || '';
  var BURN_GAIN = 0.45;

  var audioCtx = null, burnBuffer = null, burnSrc = null, burnGain = null;
  var muted = false;
  try { muted = localStorage.getItem('ember-muted') === '1'; } catch (e) {}

  function ensureAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  // разблокировка звука по первому клику
  document.addEventListener('pointerdown', function unlockAudio() {
    document.removeEventListener('pointerdown', unlockAudio, true);
    ensureAudio();
  }, true);

  function loadBurnBuffer(cb) {
    if (burnBuffer) { cb(burnBuffer); return; }
    if (!BURN_SOUND_SRC || !ensureAudio()) return;
    try {
      var b64 = BURN_SOUND_SRC.split(',')[1] || '';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      audioCtx.decodeAudioData(bytes.buffer, function (buf) {
        burnBuffer = buf;
        cb(buf);
      }, function () {});
    } catch (e) { /* без звука */ }
  }

  function startBurnSound() {
    if (muted) return;
    if (!ensureAudio()) return;
    loadBurnBuffer(function (buf) {
      if (muted || !burning || burnSrc) return;
      try {
        burnSrc = audioCtx.createBufferSource();
        burnSrc.buffer = buf;
        burnSrc.loop = true;
        burnGain = audioCtx.createGain();
        burnGain.gain.value = 0;
        burnSrc.connect(burnGain);
        burnGain.connect(audioCtx.destination);
        var t = audioCtx.currentTime;
        burnGain.gain.setValueAtTime(0, t);
        burnGain.gain.linearRampToValueAtTime(BURN_GAIN, t + 0.45);
        burnSrc.start(0);
      } catch (e) { burnSrc = null; burnGain = null; }
    });
  }

  function stopBurnSound() {
    try {
      if (!burnSrc || !audioCtx) return;
      var s = burnSrc, g = burnGain;
      burnSrc = null;
      burnGain = null;
      var t = audioCtx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.12);
      s.stop(t + 0.15);
    } catch (e) { /* без звука */ }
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
      if (muted) { stopBurnSound(); stopIgniteSound(); }
      else if (burning) startBurnSound();
    });
  }

  // ---- Звук поджига зажигалки: отдельный ассет ignite-sound.js, общий для всех зажигалок ----
  var IGNITE_SOUND_SRC = window.IGNITE_SOUND_DATA || '';
  var IGNITE_GAIN = 0.55;

  var igniteBuffer = null, igniteSrc = null, igniteGain = null;

  function loadIgniteBuffer(cb) {
    if (igniteBuffer) { cb(igniteBuffer); return; }
    if (!IGNITE_SOUND_SRC || !ensureAudio()) return;
    try {
      var b64 = IGNITE_SOUND_SRC.split(',')[1] || '';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      audioCtx.decodeAudioData(bytes.buffer, function (buf) {
        igniteBuffer = buf;
        cb(buf);
      }, function () {});
    } catch (e) { /* без звука */ }
  }

  function stopIgniteSound() {
    try {
      if (!igniteSrc || !audioCtx) return;
      var s = igniteSrc, g = igniteGain;
      igniteSrc = null;
      igniteGain = null;
      var t = audioCtx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.1);
      s.stop(t + 0.12);
    } catch (e) { /* без звука */ }
  }

  function playIgniteSound() {
    if (muted) return;
    if (!ensureAudio()) return;
    stopIgniteSound();
    loadIgniteBuffer(function (buf) {
      if (muted) return;
      try {
        var s = audioCtx.createBufferSource();
        var g = audioCtx.createGain();
        s.buffer = buf;
        g.gain.value = 0;
        s.connect(g);
        g.connect(audioCtx.destination);
        var t = audioCtx.currentTime;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(IGNITE_GAIN, t + 0.05);
        s.onended = function () {
          if (igniteSrc === s) { igniteSrc = null; igniteGain = null; }
        };
        igniteSrc = s;
        igniteGain = g;
        s.start(0);
      } catch (e) { igniteSrc = null; igniteGain = null; }
    });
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

    emberGlow.setAttribute('opacity', emberOpacity.toFixed(3));
    emberCore.setAttribute('opacity', coreOpacity.toFixed(3));
    emberCrack.setAttribute('opacity', crackOpacity.toFixed(3));
    glow.setAttribute('opacity', glowOpacity.toFixed(3));

    var scale = 0.96 + 0.06 * pulse * (0.75 + 0.25 * cool);
    emberGlow.setAttribute('rx', (24 * scale).toFixed(2));
    emberGlow.setAttribute('ry', (16 * (0.96 + 0.05 * Math.sin(p * Math.PI * 9))).toFixed(2));
  }

  function setMoverHome() {
    mover.classList.remove('throwing', 'entering');
    mover.style.transform = '';
    mover.style.opacity = '';
  }

  function resetCigaretteVisual() {
    stopBurnSound();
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
    stopBurnSound();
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

  function animateBurn() {
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / BURN_MS);
      var eased = p * (2 - p);
      var mixed = p * 0.65 + eased * 0.35;
      setBurnProgress(mixed);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        throwButt();
      }
    }
    raf = requestAnimationFrame(step);
  }

  function play() {
    if (busy) return;
    if (count <= 0) return; // пачка пуста — нужна покупка
    busy = true;
    burning = false;
    clearTimers();
    playIgniteSound();
    stage.classList.remove('run', 'done', 'burning');
    var _lid = getPackLid(); if (_lid) _lid.classList.remove('open');
    resetCigarette();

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

  // Начальное состояние
  setActiveTab('packs');
  renderSearch();
  searchDropdown.hidden = true;
  applyPack();
  applyLighter();
  updateCounter();
  resetCigarette();
})();
