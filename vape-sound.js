/* ============================================================
   vape-sound.js — процедурная озвучка электронных сигарет.
   Только Web Audio API, без внешних файлов. Подключается ДО script.js.

   API (window.VapeSound):
     puffStart()            — начало затяжки (зажат указатель/палец)
     puffUpdate(depth)      — глубина 0..1 по длительности удержания (вызывать можно каждый кадр)
     puffEnd(depth)         — отпускание: спад потока + короткий мягкий выдох
     dripOff() / dripOn()   — щелчок снятия / возврата дрипки
     pourStart(ms)          — «бульканье» заливки на ms миллисекунд
     pourStop()             — остановить заливку
     empty()                — «пусто / нет жижи»: сухой клик и лёгкий пых без пара
     stopAll()              — аккуратно заглушить всё (mute, сворачивание вкладки, модалки)

   AudioContext и mute берутся из window.EmberAudio (его создаёт script.js, чтобы был
   один общий контекст и общий переключатель звука). Если моста нет — модуль создаёт
   собственный контекст и сам разблокирует его по первому взаимодействию.
   ============================================================ */
(function (global) {
  'use strict';

  var ctx = null, master = null, pinkBuf = null, whiteBuf = null, ownCtx = null;
  var puff = null, pour = null, lastEmpty = 0;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function isMuted() {
    try {
      if (global.EmberAudio && typeof global.EmberAudio.isMuted === 'function') return !!global.EmberAudio.isMuted();
      return localStorage.getItem('ember-muted') === '1';
    } catch (e) { return false; }
  }

  // ---- контекст: общий с script.js, либо собственный; resume() при каждом обращении ----
  function getCtx() {
    var c = null;
    try {
      if (global.EmberAudio && typeof global.EmberAudio.getCtx === 'function') c = global.EmberAudio.getCtx();
      if (!c) {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        if (!ownCtx) ownCtx = new AC();
        if (ownCtx.state === 'suspended') ownCtx.resume();
        c = ownCtx;
      }
    } catch (e) { return null; }
    if (!c) return null;
    if (c !== ctx) { ctx = c; build(); }
    return ctx;
  }

  // авторазблокировка после первого взаимодействия пользователя
  ['pointerdown', 'touchend', 'keydown'].forEach(function (name) {
    var once = function () {
      document.removeEventListener(name, once, true);
      getCtx();
    };
    document.addEventListener(name, once, true);
  });

  function makeNoise(type) {
    var len = Math.floor(ctx.sampleRate * (type === 'pink' ? 3 : 2));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    if (type === 'pink') { // фильтр Пола Келлета: розовый шум
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520; b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      for (var j = 0; j < len; j++) d[j] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function build() {
    master = ctx.createGain();
    master.gain.value = 0.85;
    var comp = ctx.createDynamicsCompressor(); // страховка от клиппинга
    comp.threshold.value = -16; comp.knee.value = 24; comp.ratio.value = 3;
    comp.attack.value = 0.005; comp.release.value = 0.2;
    master.connect(comp);
    comp.connect(ctx.destination);
    pinkBuf = makeNoise('pink');
    whiteBuf = makeNoise('white');
  }

  function noise(type, rate) {
    var s = ctx.createBufferSource();
    s.buffer = type === 'pink' ? pinkBuf : whiteBuf;
    s.loop = true;
    if (rate) s.playbackRate.value = rate;
    return s;
  }
  function startNoise(s, t) { s.start(t, Math.random() * (s.buffer.duration * 0.85)); }
  function filt(type, f, q) {
    var b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q;
    return b;
  }
  function gain(v) { var g = ctx.createGain(); g.gain.value = v; return g; }
  function chain(list) { for (var i = 0; i < list.length - 1; i++) list[i].connect(list[i + 1]); return list[list.length - 1]; }
  function killLater(nodes, ms) {
    setTimeout(function () {
      nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    }, ms);
  }

  /* ---------------------------------------------------------
     ЗАТЯЖКА: воздушный поток (розовый шум через полосу) +
     «тело» + шипение/потрескивание спирали + тихий свист
     испарения + низкий отклик. Глубина меняет плотность.
     --------------------------------------------------------- */
  function level(depth) { return 0.20 + 0.32 * depth; }

  function puffStart() {
    if (isMuted()) return;
    var c = getCtx();
    if (!c) return;
    puffStop(true);
    var t = c.currentTime;
    var out = gain(0);
    out.connect(master);
    var srcs = [], nodes = [out];

    // воздушный поток: частота полосы растёт по мере затяжки
    var air = noise('pink', 1), airBP = filt('bandpass', 520, 0.55);
    chain([air, filt('highpass', 180, 0.7), airBP, filt('lowpass', 3200, 0.5), gain(1), out]);
    // мягкое «тело» потока
    var body = noise('pink', 0.7), bodyG = gain(0.35);
    chain([body, filt('lowpass', 420, 0.7), bodyG, out]);
    // шипение спирали: узкополосный шум, амплитуду «дёргает» таймер (микро-потрескивание), без писка
    var siz = noise('white', 1), sizG = gain(0.05);
    chain([siz, filt('highpass', 2800, 0.6), filt('bandpass', 4600, 0.9), filt('lowpass', 7000, 0.5), sizG, gain(0.10), out]);
    // едва слышный свист испарения (низкая добротность, очень тихо)
    var wh = noise('pink', 1.2), whBP = filt('bandpass', 2200, 5), whG = gain(0.012);
    chain([wh, whBP, filt('lowpass', 3400, 0.5), whG, out]);
    // низкий отклик (гул/давление)
    var lo = ctx.createOscillator(), loG = gain(0.03);
    lo.type = 'sine'; lo.frequency.setValueAtTime(70, t); lo.frequency.linearRampToValueAtTime(58, t + 1.2);
    chain([lo, filt('lowpass', 140, 0.7), loG, out]);

    [air, body, siz, wh].forEach(function (s) { startNoise(s, t); srcs.push(s); });
    lo.start(t); srcs.push(lo);
    nodes.push(airBP, bodyG, sizG, whBP, whG, loG);

    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(level(0), t + 0.09); // быстрая мягкая атака
    airBP.frequency.setTargetAtTime(760, t, 0.18);

    var st = { c: c, out: out, airBP: airBP, bodyG: bodyG, sizG: sizG, whBP: whBP, loG: loG,
               srcs: srcs, nodes: nodes, depth: 0, lastUpd: 0, timer: 0 };
    st.timer = setInterval(function () {
      if (puff !== st) return;
      var tt = st.c.currentTime;
      // трески: короткие всплески разной силы между тихими паузами
      var burst = Math.random() < 0.5;
      st.sizG.gain.setTargetAtTime(burst ? rnd(0.25, 1) * (0.5 + 0.5 * st.depth) : 0.05, tt, 0.012);
      st.whBP.frequency.setTargetAtTime(rnd(1900, 2800) + st.depth * 500, tt, 0.09);
    }, 38);
    puff = st;
  }

  function puffUpdate(depth) {
    var st = puff;
    if (!st) return;
    depth = clamp01(depth);
    st.depth = depth;
    var now = performance.now();
    if (now - st.lastUpd < 40) return; // не заваливаем автоматизацию вызовами каждый кадр
    st.lastUpd = now;
    var tt = st.c.currentTime;
    st.out.gain.setTargetAtTime(level(depth), tt, 0.08);               // чем дольше — тем плотнее
    st.airBP.frequency.setTargetAtTime(760 + 900 * depth, tt, 0.15);
    st.airBP.Q.setTargetAtTime(0.55 - 0.15 * depth, tt, 0.2);
    st.bodyG.gain.setTargetAtTime(0.35 + 0.65 * depth, tt, 0.2);
    st.loG.gain.setTargetAtTime(0.03 + 0.05 * depth, tt, 0.2);
  }

  function stopPuffNodes(st, afterSec) {
    var tt = st.c.currentTime + afterSec;
    st.srcs.forEach(function (s) { try { s.stop(tt); } catch (e) {} });
    killLater(st.nodes, (afterSec + 0.3) * 1000);
  }

  function puffStop(hard) { // жёсткая остановка (новая затяжка / stopAll)
    var st = puff;
    if (!st) return;
    puff = null;
    clearInterval(st.timer);
    var t = st.c.currentTime;
    try {
      st.out.gain.cancelScheduledValues(t);
      st.out.gain.setValueAtTime(st.out.gain.value, t);
      st.out.gain.linearRampToValueAtTime(0, t + (hard ? 0.05 : 0.12));
    } catch (e) {}
    stopPuffNodes(st, 0.15);
  }

  function puffEnd(depth) {
    var st = puff;
    if (!st) return;
    depth = clamp01(depth);
    puff = null;
    clearInterval(st.timer);
    var c = st.c, t = c.currentTime;
    var rel = 0.16 + 0.42 * depth;                    // длиннее затяжка — дольше спад
    try {
      st.out.gain.cancelScheduledValues(t);
      st.out.gain.setValueAtTime(st.out.gain.value, t);
      st.out.gain.setTargetAtTime(0, t, rel / 3);
      st.airBP.frequency.cancelScheduledValues(t);
      st.airBP.frequency.setTargetAtTime(380, t, rel / 2); // поток «оседает» по тону
      st.sizG.gain.cancelScheduledValues(t);
      st.sizG.gain.setTargetAtTime(0.0, t, 0.05);
    } catch (e) {}
    stopPuffNodes(st, rel + 0.35);
    if (!isMuted()) exhale(depth, t + 0.04);
  }

  // короткий мягкий выдох — совпадает с облаком дыма
  function exhale(depth, t) {
    var c = ctx;
    if (!c) return;
    var dur = 0.22 + 0.5 * depth, peak = 0.05 + 0.09 * depth;
    var n = noise('pink', 0.9), g = gain(0);
    chain([n, filt('bandpass', 1100, 0.5), filt('lowpass', 2400, 0.5), g, master]);
    startNoise(n, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05 + dur);
    n.stop(t + dur + 0.15);
    killLater([n, g], (dur + 0.5) * 1000 + 100);
  }

  /* ---------------------------------------------------------
     ЩЕЛЧКИ ДРИПКИ: тик + короткий низкий «тук» (+ скольжение при снятии)
     --------------------------------------------------------- */
  function click(on) {
    if (isMuted()) return;
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime + 0.005;
    var n = noise('white', 1), g = gain(0);
    chain([n, filt('bandpass', (on ? 3100 : 2300) * rnd(0.94, 1.06), 2.6), g, master]);
    startNoise(n, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(on ? 0.5 : 0.42, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.02);
    n.stop(t + 0.06);

    var o = c.createOscillator(), og = gain(0);       // «тук» корпуса
    o.type = 'sine';
    o.frequency.setValueAtTime(on ? 210 : 170, t);
    o.frequency.exponentialRampToValueAtTime(on ? 120 : 80, t + 0.05);
    chain([o, og, master]);
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(0.2, t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.075);
    o.start(t); o.stop(t + 0.09);
    var nodes = [n, g, o, og];

    if (on) { // возврат: второй, тише — «посадка» на место
      var n2 = noise('white', 1), g2 = gain(0);
      chain([n2, filt('bandpass', 4200, 3), g2, master]);
      startNoise(n2, t);
      g2.gain.setValueAtTime(0, t + 0.03);
      g2.gain.linearRampToValueAtTime(0.18, t + 0.032);
      g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
      n2.stop(t + 0.08);
      nodes.push(n2, g2);
    } else {  // снятие: тихое скольжение крышки
      var s = noise('pink', 1), sg = gain(0), sb = filt('bandpass', 1300, 1.5);
      chain([s, sb, sg, master]);
      startNoise(s, t);
      sb.frequency.setValueAtTime(1300, t + 0.02);
      sb.frequency.linearRampToValueAtTime(2600, t + 0.34);
      sg.gain.setValueAtTime(0, t + 0.02);
      sg.gain.linearRampToValueAtTime(0.045, t + 0.08);
      sg.gain.linearRampToValueAtTime(0, t + 0.36);
      s.stop(t + 0.4);
      nodes.push(s, sg, sb);
    }
    killLater(nodes, 700);
  }

  /* ---------------------------------------------------------
     ЗАЛИВ ЖИЖИ: три резонансных полосы со случайным дрейфом частоты
     и силы + «блюпы» пузырьков со случайным темпом и высотой.
     Тон растёт к концу — полость в картридже заполняется.
     --------------------------------------------------------- */
  function pourStart(ms) {
    if (isMuted()) return;
    var c = getCtx();
    if (!c) return;
    pourStop(true);
    var dur = Math.max(0.4, (ms || 1900) / 1000), t0 = c.currentTime;
    var out = gain(0);
    chain([filt('lowpass', 2400, 0.6), out, master]);  // лёгкий ФНЧ на всю заливку
    var lp = out; // (для читаемости ниже: подключаем к входу ФНЧ)
    var bus = ctx.createGain(); // вход шины: bus → lowpass → out
    var busLP = filt('lowpass', 2400, 0.6);
    bus.connect(busLP); busLP.connect(out); out.connect(master);
    var srcs = [], nodes = [out, bus, busLP];

    // базовое течение
    var fl = noise('pink', 1), flBP = filt('bandpass', 520, 1.1), flG = gain(0.09);
    chain([fl, flBP, filt('lowpass', 1300, 0.6), flG, bus]);
    startNoise(fl, t0); srcs.push(fl); nodes.push(flBP, flG);
    // тонкая струйка (очень тихо)
    var tr = noise('pink', 1), trG = gain(0.012);
    chain([tr, filt('highpass', 1800, 0.6), filt('bandpass', 2600, 0.7), trG, bus]);
    startNoise(tr, t0); srcs.push(tr); nodes.push(trG);
    // резонансные голоса «булька»
    var voices = [320, 520, 780].map(function (base) {
      var n = noise('pink', rnd(0.9, 1.1)), bp = filt('bandpass', base, rnd(7, 10)), g = gain(0);
      chain([n, bp, g, bus]);
      startNoise(n, t0); srcs.push(n); nodes.push(bp, g);
      return { bp: bp, g: g, base: base, amp: rnd(0.10, 0.16) };
    });

    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(0.95, t0 + 0.12);
    out.gain.setValueAtTime(0.95, t0 + Math.max(0.13, dur - 0.14));
    out.gain.linearRampToValueAtTime(0, t0 + dur + 0.1);

    var st = { c: c, t0: t0, dur: dur, out: out, bus: bus, voices: voices, srcs: srcs, nodes: nodes, tick: 0 };
    pour = st;

    (function tick() {
      if (pour !== st) return;
      var now = c.currentTime;
      var p = clamp01((now - t0) / dur);
      if (now - t0 > dur + 0.2) { pourStop(false); return; }
      var rise = 0.8 + 0.55 * p;                   // полость заполняется → тон выше
      voices.forEach(function (v) {
        v.bp.frequency.setTargetAtTime(v.base * rise * rnd(0.8, 1.3), now, 0.03);
        v.g.gain.setTargetAtTime(rnd(0.25, 1) * v.amp, now, 0.03);
      });
      flBP.frequency.setTargetAtTime(480 * rise * rnd(0.9, 1.15), now, 0.05);
      if (Math.random() < 0.55) bloop(now + rnd(0, 0.04), rise, bus);
      if (Math.random() < 0.12) bloop(now + rnd(0.02, 0.06), rise * 0.6, bus); // редкий глухой «глоток»
      st.tick = setTimeout(tick, rnd(55, 130));    // случайный темп
    })();
  }

  function bloop(t, rise, dest) {
    var c = ctx;
    var f = rnd(220, 480) * rise, d = rnd(0.05, 0.11);
    var o = c.createOscillator(), g = gain(0), lp = filt('lowpass', 1400, 0.7);
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * rnd(1.5, 2.0), t + d);
    chain([o, lp, g, dest]);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(rnd(0.05, 0.13), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.03);
    o.start(t); o.stop(t + d + 0.06);
    killLater([o, g, lp], (d + 0.4) * 1000);
  }

  function pourStop(hard) {
    var st = pour;
    if (!st) return;
    pour = null;
    clearTimeout(st.tick);
    var t = st.c.currentTime, fade = hard ? 0.05 : 0.14;
    try {
      st.out.gain.cancelScheduledValues(t);
      st.out.gain.setValueAtTime(st.out.gain.value, t);
      st.out.gain.linearRampToValueAtTime(0, t + fade);
    } catch (e) {}
    st.srcs.forEach(function (s) { try { s.stop(t + fade + 0.02); } catch (e) {} });
    killLater(st.nodes, (fade + 0.3) * 1000);
  }

  /* ---------------------------------------------------------
     «ПУСТО / НЕТ ЖИЖИ»: приглушённый сухой клик и короткий
     «пых» воздуха без пара.
     --------------------------------------------------------- */
  function empty() {
    if (isMuted()) return;
    var nowMs = performance.now();
    if (nowMs - lastEmpty < 250) return; // не стрекотать при частых нажатиях
    lastEmpty = nowMs;
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime + 0.004;
    var n = noise('white', 1), g = gain(0);
    chain([n, filt('bandpass', 1700, 1.8), filt('lowpass', 2600, 0.6), g, master]);
    startNoise(n, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.38, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.03);
    n.stop(t + 0.07);

    var o = c.createOscillator(), og = gain(0);
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(95, t + 0.045);
    chain([o, og, master]);
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(0.2, t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.08);
    o.start(t); o.stop(t + 0.1);

    var p = noise('pink', 1), pg = gain(0), t2 = t + 0.085;
    chain([p, filt('bandpass', 1000, 0.7), filt('lowpass', 1900, 0.5), pg, master]);
    startNoise(p, t2);
    pg.gain.setValueAtTime(0, t2);
    pg.gain.linearRampToValueAtTime(0.07, t2 + 0.012);
    pg.gain.exponentialRampToValueAtTime(0.0005, t2 + 0.17);
    p.stop(t2 + 0.2);
    killLater([n, g, o, og, p, pg], 700);
  }

  function stopAll() { puffStop(false); pourStop(false); }

  // сворачивание вкладки / уход со страницы — глушим всё
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopAll(); });
  global.addEventListener('pagehide', stopAll);
  global.addEventListener('blur', stopAll);

  global.VapeSound = {
    puffStart: puffStart,
    puffUpdate: puffUpdate,
    puffEnd: puffEnd,
    dripOff: function () { click(false); },
    dripOn: function () { click(true); },
    pourStart: pourStart,
    pourStop: function () { pourStop(false); },
    empty: empty,
    stopAll: stopAll
  };
})(window);
