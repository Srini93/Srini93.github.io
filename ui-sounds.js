/**
 * Chatbot-only UI sounds: open chirp, close tone, plus
 * window.SRINI_CHAT_SOUND('send'|'answer') from the chatbot iframe.
 * Uses Web Audio API (no external audio files). Plays only after user gesture.
 */
(function() {
  'use strict';

  var audioContext = null;

  function getContext() {
    if (audioContext) return audioContext;
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return null;
    }
    return audioContext;
  }

  function playChirp() {
    var ctx = getContext();
    if (!ctx) return;

    var now = ctx.currentTime;
    var duration = 0.07;
    var gap = 0.03;
    var freq1 = 580;
    var freq2 = 780;

    var gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.18, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    function tone(freq, start) {
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.connect(gainNode);
      osc.start(start);
      osc.stop(start + duration);
    }

    tone(freq1, now);
    tone(freq2, now + duration + gap);
  }

  function playCloseSound() {
    var ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    var t0 = ctx.currentTime;

    var g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.15, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);

    var freqs = [784, 587.33];
    var noteLen = 0.08;
    freqs.forEach(function(freq, i) {
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0 + i * noteLen);
      osc.connect(g);
      osc.start(t0 + i * noteLen);
      osc.stop(t0 + i * noteLen + noteLen * 0.9);
    });
  }

  function onChatOpenClick(e) {
    if (!e.target.closest('.srini-chat-trigger')) return;
    playChirp();
  }

  function unlockAudio() {
    var ctx = getContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  document.addEventListener('click', onChatOpenClick, true);
  document.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  document.addEventListener('keydown', unlockAudio, { once: true });

  /* ── Detect chatbot close via body.chat-open removal ── */
  var observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(m) {
      if (m.type !== 'attributes' || m.attributeName !== 'class') return;
      var wasChatOpen = (m.oldValue || '').indexOf('chat-open') !== -1;
      var isChatOpen = document.body.classList.contains('chat-open');
      if (wasChatOpen && !isChatOpen) playCloseSound();
    });
  });
  observer.observe(document.body, { attributes: true, attributeOldValue: true });

  /* ── Chatbot iframe: message sent (clear two-tone “sent” ping) ── */
  function playSendSound() {
    var ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    var t0 = ctx.currentTime;
    var freqs = [660, 920];
    var step = 0.05;
    freqs.forEach(function(freq, i) {
      var g = ctx.createGain();
      g.connect(ctx.destination);
      var start = t0 + i * step;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.24, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.connect(g);
      osc.start(start);
      osc.stop(start + 0.06);
    });
  }

  /* ── Chatbot iframe: answer received ── */
  function playAnswerChime() {
    var ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    var t0 = ctx.currentTime;
    var g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
    var freqs = [392, 523.25, 659.25, 784];
    var noteLen = 0.075;
    freqs.forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0 + i * noteLen);
      osc.connect(g);
      osc.start(t0 + i * noteLen);
      osc.stop(t0 + i * noteLen + noteLen * 0.9);
    });
  }

  window.SRINI_CHAT_SOUND = function (kind) {
    if (kind === 'send') playSendSound();
    else if (kind === 'answer') playAnswerChime();
  };

  /* Same-origin iframe cannot always call parent functions reliably; mirror close-button pattern */
  window.addEventListener('message', function (e) {
    var isSend =
      e.data === 'srini-chat-sound-send' ||
      (e.data && typeof e.data === 'object' && e.data.type === 'srini-chat-sound-send');
    if (!isSend) return;
    try {
      if (typeof window.SRINI_CHAT_SOUND === 'function') window.SRINI_CHAT_SOUND('send');
    } catch (err) {}
  });
})();
