/* Контроллер ignite/burn. Подключается строго после ignite-sound.js и burn-sound.js.
   Берёт только window.IGNITE_SOUND_DATA / window.BURN_SOUND_DATA, если это Data URI.
   Пути к файлам не угадывает.
   ПРАВКА (v4): громкость тления/затяжки плавно привязана к состоянию
   idle → burning → puffing → finished; петля не перезапускается и не накладывается. */
(function (global) {
  'use strict';

  function dataAudio(value) {
    return typeof value === 'string' &&
      /^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/=\s]+$/i.test(value) &&
      value.length > 64;
  }

  var igniteUri = dataAudio(global.IGNITE_SOUND_DATA) ? global.IGNITE_SOUND_DATA : '';
  var burnUri = dataAudio(global.BURN_SOUND_DATA) ? global.BURN_SOUND_DATA : '';

  function now() {
    return (global.performance && typeof global.performance.now === 'function')
      ? global.performance.now() : Date.now();
  }

  function track(uri, loop) {
    if (!uri) return null;
    var audio = new Audio();
    audio.preload = 'auto';
    audio.loop = !!loop;
    audio._base = loop ? 0.45 : 0.55;
    audio.volume = loop ? 0 : audio._base; // ПРАВКА: петля тления стартует с нулевой громкости и плавно поднимается
    audio._token = 0;
    audio.src = uri;
    return audio;
  }

  var ignite = track(igniteUri, false);
  var burn = track(burnUri, true);
  var primed = false;
  var burnWanted = false;
  var chainBurn = false;

  // ПРАВКА (v4): состояние звука и плавные переходы громкости
  var FADE_STEP_MS = 35;       // шаг плавного изменения громкости
  var FADE_UP_MS = 260;        // разгорание/усиление при затяжке
  var FADE_PUFF_MS = 110;      // быстрый отклик на начало затяжки
  var FADE_DOWN_MS = 340;      // спад после отпускания
  var FINISH_FADE_MS = 150;    // финальный спад при догорании
  var FINISH_GUARD_MS = 280;   // страховка: петля гарантированно останавливается
  var burnState = 'idle';      // idle | burning | puffing | finished
  var puffAmount = 0;          // 0..1 — текущая сила затяжки
  var fade = null;             // { audio, from, to, t0, dur, stopAtEnd }
  var fadeTimer = 0;
  var guardTimer = 0;

  function muted() {
    try { return localStorage.getItem('ember-muted') === '1'; }
    catch (e) { return false; }
  }

  function clamp01(v) {
    v = typeof v === 'number' && isFinite(v) ? v : 0;
    return Math.max(0, Math.min(1, v));
  }

  function resetTrack(audio) {
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (e) {}
  }

  function cancelFade() {
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = 0; }
    fade = null;
  }

  function clearGuard() {
    if (guardTimer) { clearTimeout(guardTimer); guardTimer = 0; }
  }

  function stopFadeTimers() {
    cancelFade();
    clearGuard();
  }

  // ПРАВКА (v4): целевая громкость тления по состоянию (доля от _base)
  function burnTargetVol() {
    if (!burn || !burnWanted || muted() || document.hidden || burnState === 'finished' || burnState === 'idle') return 0;
    var base = burn._base;
    if (burnState === 'puffing') return Math.min(1, base * (0.68 + 0.34 * puffAmount));
    return Math.min(1, base * (0.46 + 0.16 * puffAmount)); // тихое пассивное тление
  }

  function tickFade() {
    var f = fade;
    if (!f || !f.audio) { cancelFade(); return; }
    var k = Math.min(1, Math.max(0, (now() - f.t0) / f.dur));
    try { f.audio.volume = Math.max(0, Math.min(1, f.from + (f.to - f.from) * k)); } catch (e) {}
    if (k >= 1) {
      var stopAtEnd = f.stopAtEnd, audio = f.audio;
      cancelFade();
      if (stopAtEnd) {
        clearGuard();
        resetTrack(audio);
        try { audio.volume = 0; } catch (e) {}
      }
    }
  }

  // ПРАВКА (v4): плавный переход громкости (один таймер, без щелчков)
  function fadeAudio(audio, to, dur, stopAtEnd) {
    if (!audio) return;
    cancelFade();
    to = clamp01(to);
    var from = 0;
    try { from = clamp01(typeof audio.volume === 'number' ? audio.volume : 0); } catch (e) {}
    if (dur <= 1) {
      try { audio.volume = to; } catch (e) {}
      if (stopAtEnd) { clearGuard(); resetTrack(audio); }
      return;
    }
    fade = { audio: audio, from: from, to: to, t0: now(), dur: dur, stopAtEnd: !!stopAtEnd };
    fadeTimer = setInterval(tickFade, FADE_STEP_MS);
    tickFade();
  }

  function playTrack(audio, startVol) {
    if (!audio || muted()) return false;
    audio._token += 1;
    try {
      audio.volume = clamp01(typeof startVol === 'number' ? startVol : audio._base);
    } catch (e) {}
    var pending = audio.play();
    if (pending && typeof pending.catch === 'function') pending.catch(function () {});
    return true;
  }

  // ПРАВКА (v4): запуск петли тления только если она ещё не играет (без наложений)
  function armBurn() {
    if (document.hidden || !burn || muted() || !burnWanted || burnState === 'finished') return false;
    if (chainBurn && ignite && !ignite.paused && !ignite.ended) return false; // ждём окончания розжига
    if (!burn.paused && !burn.ended) return true; // уже звучит — не перезапускаем и не сбрасываем позицию
    burn.loop = true;
    try { burn.currentTime = 0; } catch (e) {}
    clearGuard();
    cancelFade();
    // Стартуем сразу с целевой громкости состояния и дальше ведём её плавно
    return playTrack(burn, burnTargetVol());
  }

  function applyBurnVolume(ms) {
    if (!burn) return;
    var target = burnTargetVol();
    if (burn.paused) {
      // Ещё не играет: громкость применится в момент запуска в armBurn()
      if (target <= 0) { cancelFade(); try { burn.volume = 0; } catch (e) {} }
      return;
    }
    if (fade && fade.audio === burn && fade.to === target) return; // уже движемся к этой цели
    fadeAudio(burn, target, typeof ms === 'number' ? ms : FADE_DOWN_MS, false);
  }

  function playIgnite(opts) {
    opts = opts || {};
    if (document.hidden) return;
    chainBurn = !!opts.chainBurn;
    if (!ignite) {
      if (chainBurn && burnWanted) armBurn();
      return;
    }
    resetTrack(ignite);
    if (muted()) return;
    playTrack(ignite);
  }

  // Совместимость: startBurn() = состояние «тлеет»
  function startBurn() {
    if (document.hidden) return;
    burnWanted = true;
    if (burnState === 'finished') burnState = 'burning';
    else if (burnState === 'idle') burnState = 'burning';
    armBurn();
    applyBurnVolume(FADE_UP_MS);
  }

  function stopBurn() {
    burnWanted = false;
    chainBurn = false;
    stopFadeTimers();
    resetTrack(burn);
    try { if (burn) burn.volume = 0; } catch (e) {}
    if (burnState === 'burning' || burnState === 'puffing') burnState = 'idle';
  }

  function stopIgnite() {
    chainBurn = false;
    resetTrack(ignite);
  }

  function stopAll() {
    burnWanted = false;
    chainBurn = false;
    burnState = 'idle';
    puffAmount = 0;
    stopFadeTimers();
    resetTrack(ignite);
    resetTrack(burn);
    try { if (burn) burn.volume = 0; } catch (e) {}
  }

  // ПРАВКА (v4): финальное завершение — плавный спад и гарантированная остановка петли
  function finish() {
    burnState = 'finished';
    burnWanted = false;
    chainBurn = false;
    cancelFade();
    resetTrack(ignite);
    if (!burn) { clearGuard(); return; }
    var wasActive = false;
    try { wasActive = !burn.paused || burn.volume > 0.001; } catch (e) {}
    if (!wasActive) {
      clearGuard();
      resetTrack(burn);
      try { burn.volume = 0; } catch (e) {}
      return;
    }
    fadeAudio(burn, 0, FINISH_FADE_MS, true);
    clearGuard();
    guardTimer = setTimeout(function () {
      guardTimer = 0;
      cancelFade();
      resetTrack(burn);
      try { burn.volume = 0; } catch (e) {}
    }, FINISH_GUARD_MS);
  }

  // ПРАВКА (v4): единая точка синхронизации звука с состоянием сигареты
  // state: 'idle' | 'burning' | 'puffing' | 'finished'; power 0..1 — сила затяжки
  function setState(state, power) {
    power = clamp01(power);
    if (state === 'finished') { finish(); return; }
    if (state === 'idle') { if (burnState !== 'idle' || burnWanted) stopAll(); return; }
    if (state !== 'burning' && state !== 'puffing') return;
    var prevState = burnState;
    burnWanted = true;
    burnState = state;
    if (state === 'puffing') {
      puffAmount = Math.max(0.25, power);
    } else {
      puffAmount = Math.max(0, Math.min(0.5, power || 0));
    }
    var started = armBurn();
    if (started) {
      // Только что запустили (или ждём розжиг): применим громкость, когда петля заиграет
      if (burn && !burn.paused) applyBurnVolume(prevState === 'puffing' || state === 'puffing' ? FADE_PUFF_MS : FADE_UP_MS);
    } else {
      applyBurnVolume(state === 'puffing' ? FADE_PUFF_MS : (prevState === 'puffing' ? FADE_DOWN_MS : FADE_UP_MS));
    }
  }

  function setPuff(amount) {
    puffAmount = clamp01(amount);
    if (burnState === 'burning' || burnState === 'puffing') applyBurnVolume(140);
  }

  if (ignite) {
    ignite.addEventListener('ended', function () {
      var chain = chainBurn;
      chainBurn = false;
      try { ignite.currentTime = 0; } catch (e) {}
      if (chain && burnWanted) armBurn();
    });
  }

  function prime() {
    if (primed) return;
    primed = true;
    [ignite, burn].forEach(function (audio) {
      if (!audio) return;
      var token = audio._token;
      audio.volume = 0;
      var pending = audio.play();
      var release = function () {
        if (audio._token !== token) {
          if (audio.volume === 0) audio.volume = audio === burn ? burnTargetVol() : audio._base;
          return;
        }
        resetTrack(audio);
        audio.volume = audio === burn ? burnTargetVol() : audio._base;
      };
      if (pending && typeof pending.then === 'function') pending.then(release, release);
      else release();
    });
  }

  function onGesture() {
    global.removeEventListener('pointerdown', onGesture, true);
    global.removeEventListener('click', onGesture, true);
    prime();
  }

  global.addEventListener('pointerdown', onGesture, true);
  global.addEventListener('click', onGesture, true);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAll();
  });
  global.addEventListener('pagehide', stopAll);

  global.EmberCigSound = {
    playIgnite: playIgnite,
    startBurn: startBurn,
    stopBurn: stopBurn,
    stopIgnite: stopIgnite,
    stopAll: stopAll,
    setState: setState,
    setPuff: setPuff,
    finish: finish,
    // ПРАВКА (v4): диагностика для тестов/отладки
    getState: function () {
      return {
        state: burnState,
        puff: +puffAmount.toFixed(3),
        burnWanted: !!burnWanted,
        burnVolume: burn ? +(burn.volume || 0).toFixed(3) : 0,
        burnTarget: +burnTargetVol().toFixed(3),
        burnPaused: burn ? !!burn.paused : true,
        ignitePaused: ignite ? !!ignite.paused : true,
        fading: !!fade
      };
    }
  };
})(window);
