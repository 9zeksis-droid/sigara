/* Контроллер ignite/burn. Подключается строго после ignite-sound.js и burn-sound.js.
   Берёт только window.IGNITE_SOUND_DATA / window.BURN_SOUND_DATA, если это Data URI.
   Пути к файлам не угадывает. */
(function (global) {
  'use strict';

  function dataAudio(value) {
    return typeof value === 'string' &&
      /^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/=\s]+$/i.test(value) &&
      value.length > 64;
  }

  var igniteUri = dataAudio(global.IGNITE_SOUND_DATA) ? global.IGNITE_SOUND_DATA : '';
  var burnUri = dataAudio(global.BURN_SOUND_DATA) ? global.BURN_SOUND_DATA : '';

  function track(uri, loop) {
    if (!uri) return null;
    var audio = new Audio();
    audio.preload = 'auto';
    audio.loop = !!loop;
    audio._base = loop ? 0.45 : 0.55;
    audio.volume = audio._base;
    audio._token = 0;
    audio.src = uri;
    return audio;
  }

  var ignite = track(igniteUri, false);
  var burn = track(burnUri, true);
  var primed = false;
  var burnWanted = false;
  var chainBurn = false;

  function muted() {
    try { return localStorage.getItem('ember-muted') === '1'; }
    catch (e) { return false; }
  }

  function resetTrack(audio) {
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (e) {}
  }

  function playTrack(audio) {
    if (!audio || muted()) return;
    audio._token += 1;
    audio.volume = audio._base;
    var pending = audio.play();
    if (pending && typeof pending.catch === 'function') pending.catch(function () {});
  }

  function armBurn() {
    if (document.hidden || !burn || muted() || !burnWanted) return;
    if (chainBurn && ignite && !ignite.paused && !ignite.ended) return;
    if (!burn.paused && !burn.ended) return;
    burn.loop = true;
    try { burn.currentTime = 0; } catch (e) {}
    playTrack(burn);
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

  function startBurn() {
    if (document.hidden) return;
    burnWanted = true;
    armBurn();
  }

  function stopBurn() {
    burnWanted = false;
    chainBurn = false;
    resetTrack(burn);
  }

  function stopIgnite() {
    chainBurn = false;
    resetTrack(ignite);
  }

  function stopAll() {
    burnWanted = false;
    chainBurn = false;
    resetTrack(ignite);
    resetTrack(burn);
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
          if (audio.volume === 0) audio.volume = audio._base;
          return;
        }
        resetTrack(audio);
        audio.volume = audio._base;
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

  global.EmberCigSound = {
    playIgnite: playIgnite,
    startBurn: startBurn,
    stopBurn: stopBurn,
    stopIgnite: stopIgnite,
    stopAll: stopAll
  };
})(window);
