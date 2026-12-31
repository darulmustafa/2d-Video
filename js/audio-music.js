/*!
 * audio-music.js — ব্যাকগ্রাউন্ড মিউজিক: লোড, ভলিউম, ডাকিং, প্লেব্যাক
 *
 * audio.js-এর `CS.audio` object-এই ফাংশনগুলো যোগ হয়।
 * গ্রাফ: মিউজিক <audio> → MediaElementSource → musicGain → (স্পিকার + রেকর্ডিং ট্র্যাক)।
 * ভয়েস চলার সময় গেইন নিজে থেকেই ২৫%-এ নেমে আসে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var A = CS.audio;
  var state = A._state;

  /* ------------------------------------------------------------ মিউজিক --- */
  /*
   * ব্যাকগ্রাউন্ড মিউজিক: লোকাল ফাইল → MediaElementSource → musicGain →
   * (স্পিকার + রেকর্ডিং ট্র্যাক)। ভয়েস চলার সময় নিজে থেকেই ২৫%-এ নেমে আসে (ডাকিং)।
   */

  function ensureMusicGain(ctx) {
    if (!state.musicGain) {
      state.musicGain = ctx.createGain();
      state.musicGain.gain.value = state.musicVol;
      state.musicGain.connect(ctx.destination);
      state.musicGain.connect(state.streamDest);
    }
    return state.musicGain;
  }

  function startDucking() {
    if (state.musicTick) return;
    state.musicTick = setInterval(function () {
      if (!state.musicGain) return;
      var voiceOn = !!(state.element && !state.element.paused && !state.element.ended);
      var target = voiceOn ? state.musicVol * 0.25 : state.musicVol;
      var g = state.musicGain.gain;
      var next = g.value + (target - g.value) * 0.25;
      try {
        g.value = Math.abs(next - target) < 0.005 ? target : next;
      } catch (e) {
        /* কিছুই না */
      }
    }, 120);
  }

  A.hasMusic = function () {
    return !!state.music;
  };

  A.getMusicName = function () {
    return state.musicName;
  };

  /** মিউজিকের আসল ব্লব — WebCodecs এক্সপোর্টে ভয়েসের সাথে মিশতে লাগে */
  A.getMusicBlob = function () {
    return state.musicBlob || null;
  };

  A.loadMusic = function (file) {
    if (!file) return Promise.reject(new Error('কোনো মিউজিক ফাইল বাছা হয়নি।'));
    var ctx = A.ensureContext();
    if (!ctx) return Promise.reject(new Error('এই ব্রাউজারে অডিও সাপোর্ট করছে না।'));
    A.removeMusic();
    state.musicUrl = URL.createObjectURL(file);
    var el = new Audio();
    el.preload = 'auto';
    el.src = state.musicUrl;
    el.loop = true;
    state.music = el;
    state.musicBlob = file;
    state.musicName = file.name || 'মিউজিক';
    var gain = ensureMusicGain(ctx);
    try {
      state.musicSource = ctx.createMediaElementSource(el);
      state.musicSource.connect(gain);
    } catch (e) {
      state.musicSource = null;
    }
    startDucking();
    return new Promise(function (resolve, reject) {
      el.addEventListener('loadedmetadata', function () {
        resolve({ duration: el.duration || 0, name: state.musicName });
      });
      el.addEventListener('error', function () {
        reject(new Error('মিউজিক ফাইলটি পড়া যাচ্ছে না।'));
      });
    });
  };

  A.removeMusic = function () {
    if (state.music) {
      try {
        state.music.pause();
      } catch (e) {
        /* কিছুই না */
      }
      state.music.removeAttribute('src');
    }
    if (state.musicSource) {
      try {
        state.musicSource.disconnect();
      } catch (e2) {
        /* কিছুই না */
      }
    }
    if (state.musicUrl) {
      try {
        URL.revokeObjectURL(state.musicUrl);
      } catch (e3) {
        /* কিছুই না */
      }
    }
    state.music = null;
    state.musicSource = null;
    state.musicUrl = null;
    state.musicName = '';
    state.musicBlob = null;
  };

  A.setMusicVolume = function (v) {
    state.musicVol = Math.max(0, Math.min(1, v));
    if (state.musicGain) {
      try {
        state.musicGain.gain.value = state.musicVol;
      } catch (e) {
        /* কিছুই না */
      }
    }
  };

  A.getMusicVolume = function () {
    return state.musicVol;
  };

  A.playMusic = function (offset) {
    if (!state.music) return;
    try {
      if (typeof offset === 'number') state.music.currentTime = offset;
      var p = state.music.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {
      /* কিছুই না */
    }
  };

  A.pauseMusic = function () {
    if (state.music) {
      try {
        state.music.pause();
      } catch (e) {
        /* কিছুই না */
      }
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
