/*!
 * controls-music.js — ব্যাকগ্রাউন্ড মিউজিকের UI বাইন্ডিং (আপলোড, ভলিউম, মুছুন)
 *
 * controls.js-এর `CS.controls` object-এ `bindMusic`/`updateMusicUI` যোগ হয়।
 * অ্যাপ-স্টেট এখানে নেই — যা দরকার `CS.controls.el`/`C.toast` দিয়ে নেওয়া হয়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var C = CS.controls;

  function el() {
    return C.el || {};
  }

  function toast(msg, kind) {
    if (C.toast) C.toast(msg, kind);
  }

  /* ------------------------------------------------------------- মিউজিক --- */

  var MUSIC_KEY = 'cartoon-studio-music-vol-v1';

  function musicStoredVolume() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(MUSIC_KEY);
      var n = raw == null ? 30 : Number(raw);
      return isFinite(n) ? Math.max(0, Math.min(100, n)) : 30;
    } catch (e) {
      return 30;
    }
  }

  function applyMusicVolume(pct, save) {
    CS.audio.setMusicVolume(pct / 100);
    if (el().musicVolVal) el().musicVolVal.textContent = U.bn(Math.round(pct)) + '%';
    if (el().musicVolume) {
      el().musicVolume.value = String(pct);
      el().musicVolume.style.setProperty('--fill', pct.toFixed(1) + '%');
    }
    if (save) {
      try {
        if (global.localStorage) global.localStorage.setItem(MUSIC_KEY, String(pct));
      } catch (e) {
        /* চুপচাপ */
      }
    }
  }

  C.updateMusicUI = function () {
    var has = CS.audio.hasMusic();
    if (el().musicInfo) {
      el().musicInfo.textContent = has
        ? 'মিউজিক: ' + CS.audio.getMusicName() + ' — লুপে চলবে, ভয়েসের সময় ২৫%-এ নেমে আসবে।'
        : 'মিউজিক লুপে চলবে; ভয়েস চলার সময় নিজে থেকেই ২৫%-এ নেমে আসবে (ডাকিং)।';
    }
    if (el().musicClearBtn) el().musicClearBtn.disabled = !has;
  }

  C.bindMusic = function () {
    if (!el().musicFile) return;
    applyMusicVolume(musicStoredVolume(), false);
    el().musicVolume.addEventListener('input', function () {
      applyMusicVolume(Number(el().musicVolume.value), true);
    });
    el().musicFile.addEventListener('change', function () {
      var file = el().musicFile.files && el().musicFile.files[0];
      if (!file) return;
      CS.audio.unlock();
      CS.audio.loadMusic(file).then(
        function () {
          C.updateMusicUI();
          toast('মিউজিক লোড হয়েছে — এক্সপোর্টে ভয়েসের সাথে মিশে যাবে।', 'ok');
        },
        function (err) {
          toast(err.message || 'মিউজিক লোড করা যায়নি।', 'err');
        }
      );
      el().musicFile.value = '';
    });
    el().musicClearBtn.addEventListener('click', function () {
      CS.audio.removeMusic();
      C.updateMusicUI();
      toast('মিউজিক মুছে ফেলা হয়েছে।');
    });
    C.updateMusicUI();
  }

})(typeof window !== 'undefined' ? window : globalThis);
