/*!
 * audio-tts.js — ব্রাউজারের speechSynthesis (শুধু প্রিভিউ)
 *
 * ভয়েসের তালিকা, পছন্দ (ভয়েস/গতি/পিচ) সেভ, bezpie শোনানো/থামানো আর
 * `?debug=1`-এর ডেমো ভয়েস — সব এখানে। audio.js-এর `CS.audio` object-এ যোগ হয়।
 * ব্রাউজার TTS-এর অডিও ধরা যায় না, তাই এক্সপোর্ট করা ভিডিওতে যায় না।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var A = CS.audio;
  var state = A._state;

  /* ----------------------------------------------------------------- TTS --- */
  /*
   * ব্রাউজারের speechSynthesis — শুধু প্রিভিউ।
   * এর অডিও ধরা যায় না, তাই এক্সপোর্ট করা ভিডিওতে যায় না (UI-তে স্পষ্ট লেখা আছে)।
   * ভয়েস বাছাই, rate/pitch আর পছন্দ localStorage-এ থাকে।
   */

  var TTS_KEY = 'cartoon-studio-tts-v1';
  var ttsPrefs = null;
  var ttsTimers = [];

  function clampNum(v, lo, hi, fallback) {
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  /** ?debug=1 দিলে ডেমো ভয়েস ইনজেক্ট হয় — বাংলা ভয়েস ছাড়া কম্পিউটারেও UI টেস্ট করা যায় */
  A.isDebug = function () {
    try {
      var q = (global.location && global.location.search) || '';
      return /(\?|&)debug=1(&|$)/.test(q) || /(\?|&)debug=1(&|$)/.test(q.replace(/\?/g, '&'));
    } catch (e) {
      return false;
    }
  };

  var DEMO_VOICES = [
    { name: 'ডেমো বাংলা (bn-BD)', lang: 'bn-BD', voiceURI: 'demo-bn-BD', default: true, localService: true },
    { name: 'Demo English (en-US)', lang: 'en-US', voiceURI: 'demo-en-US', default: false, localService: true }
  ];

  function installDemoVoices() {
    if (!A.isDebug()) return;
    var demo = DEMO_VOICES;
    if (!global.SpeechSynthesisUtterance) {
      global.SpeechSynthesisUtterance = function (text) {
        this.text = text;
        this.lang = 'bn-BD';
        this.rate = 1;
        this.pitch = 1;
        this.voice = null;
        this.onstart = null;
        this.onend = null;
        this.onerror = null;
      };
    }
    if (!global.speechSynthesis) {
      global.speechSynthesis = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: function () {
          return demo;
        },
        speak: function (u) {
          var self = this;
          self.speaking = true;
          setTimeout(function () {
            if (u.onstart) u.onstart({});
          }, 60);
          setTimeout(function () {
            self.speaking = false;
            if (u.onend) u.onend({});
          }, 1600);
        },
        cancel: function () {
          this.speaking = false;
        },
        pause: function () {},
        resume: function () {},
        addEventListener: function () {}
      };
      return;
    }
    var synth = global.speechSynthesis;
    if (!synth.__demoPatched) {
      var original = synth.getVoices ? synth.getVoices.bind(synth) : function () {
        return [];
      };
      synth.getVoices = function () {
        return (original() || []).concat(demo);
      };
      synth.__demoPatched = true;
    }
  }

  A.ttsSupported = function () {
    installDemoVoices();
    return !!(global.speechSynthesis && global.SpeechSynthesisUtterance);
  };

  /** সব বাংলা ভয়েস (bn, bn-BD, bn-IN …) */
  A.banglaVoices = function () {
    if (!A.ttsSupported()) return [];
    var all = global.speechSynthesis.getVoices() || [];
    var out = [];
    for (var i = 0; i < all.length; i++) {
      if (/^bn/i.test(all[i].lang || '')) out.push(all[i]);
    }
    return out;
  };

  /** ড্রপডাউনের জন্য — {voices:[], all:[], hasBangla:boolean} */
  A.voiceList = function () {
    if (!A.ttsSupported()) return { voices: [], all: [], hasBangla: false };
    var bangla = A.banglaVoices().map(function (v) {
      return { uri: v.voiceURI, name: v.name, lang: v.lang, demo: /^demo-/.test(v.voiceURI || '') };
    });
    var all = (global.speechSynthesis.getVoices() || []).map(function (v) {
      return { uri: v.voiceURI, name: v.name, lang: v.lang, demo: /^demo-/.test(v.voiceURI || '') };
    });
    return { voices: bangla, all: all, hasBangla: bangla.length > 0 };
  };

  /** পছন্দ (voice/rate/pitch) — রিলোডের পরেও থাকে */
  A.getTtsPrefs = function () {
    if (ttsPrefs) return ttsPrefs;
    ttsPrefs = { voiceURI: '', rate: 0.95, pitch: 1 };
    try {
      var raw = global.localStorage && global.localStorage.getItem(TTS_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') {
          ttsPrefs.voiceURI = typeof obj.voiceURI === 'string' ? obj.voiceURI : '';
          ttsPrefs.rate = clampNum(obj.rate, 0.6, 1.4, 0.95);
          ttsPrefs.pitch = clampNum(obj.pitch, 0.6, 1.6, 1);
        }
      }
    } catch (e) {
      /* সেভ পড়া যায়নি — ডিফল্টই ঠিক */
    }
    return ttsPrefs;
  };

  A.setTtsPrefs = function (patch) {
    var p = A.getTtsPrefs();
    if (patch) {
      if (typeof patch.voiceURI === 'string') p.voiceURI = patch.voiceURI;
      if (patch.rate != null) p.rate = clampNum(patch.rate, 0.6, 1.4, p.rate);
      if (patch.pitch != null) p.pitch = clampNum(patch.pitch, 0.6, 1.6, p.pitch);
    }
    try {
      if (global.localStorage) global.localStorage.setItem(TTS_KEY, JSON.stringify(p));
    } catch (e) {
      /* কোটা ভরে গেলে চুপচাপ */
    }
    return p;
  };

  A.isSpeaking = function () {
    try {
      return !!(global.speechSynthesis && global.speechSynthesis.speaking) || !!state.speaking;
    } catch (e) {
      return !!state.speaking;
    }
  };

  A.stopSpeaking = function () {
    state.speaking = false;
    for (var i = 0; i < ttsTimers.length; i++) clearTimeout(ttsTimers[i]);
    ttsTimers = [];
    if (A.ttsSupported()) {
      try {
        global.speechSynthesis.cancel();
      } catch (e) {
        /* কিছুই না */
      }
    }
  };

  /**
   * শুধু প্রিভিউ — এক্সপোর্ট করা ভিডিওতে এই ভয়েস আসবে না।
   * @returns {{ok:true, voice:string}|{ok:false, reason:string}}
   */
  A.speak = function (text, opts) {
    var o = opts || {};
    if (!A.ttsSupported()) return { ok: false, reason: 'not-supported' };
    var clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!clean) return { ok: false, reason: 'empty' };

    var voices = A.banglaVoices();
    var prefs = A.getTtsPrefs();
    var wantURI = o.voiceURI != null ? o.voiceURI : prefs.voiceURI;
    var chosen = null;
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].voiceURI === wantURI) chosen = voices[i];
    }
    if (!chosen && voices.length) chosen = voices[0];
    // ডেমো/টেস্ট মোডে খালি ভয়েস নিয়েও UI পরীক্ষা করা যায়
    if (!chosen && !A.isDebug()) return { ok: false, reason: 'no-bangla-voice' };

    var synth = global.speechSynthesis;
    try {
      // ডাবল-ট্যাপে কিউ জমবে না — আগেরটা বাতিল
      A.stopSpeaking();
      var u = new global.SpeechSynthesisUtterance(clean);
      u.lang = (chosen && chosen.lang) || 'bn-BD';
      if (chosen) u.voice = chosen;
      u.rate = clampNum(o.rate != null ? o.rate : prefs.rate, 0.6, 1.4, 0.95);
      u.pitch = clampNum(o.pitch != null ? o.pitch : prefs.pitch, 0.6, 1.6, 1);
      var done = false;
      u.onstart = function () {
        state.speaking = true;
        if (o.onstart) o.onstart(chosen ? chosen.name : '');
      };
      u.onend = function () {
        done = true;
        state.speaking = false;
        if (o.onend) o.onend();
      };
      u.onerror = function (ev) {
        done = true;
        state.speaking = false;
        if (o.onerror) o.onerror(ev);
      };
      state.speaking = true;
      synth.speak(u);
      // কিছু ব্রাউজারে অনুমতি/ভয়েস না থাকলে চুপচাপ আটকে যায় — তখন সৎ বার্তা
      ttsTimers.push(
        setTimeout(function () {
          if (done || state.speaking && global.speechSynthesis.speaking) return;
          if (o.onerror) o.onerror({ error: 'blocked' });
        }, 1200)
      );
      return { ok: true, voice: chosen ? chosen.name : 'ডিফল্ট ভয়েস' };
    } catch (e) {
      state.speaking = false;
      return { ok: false, reason: 'blocked' };
    }
  };

  /** পুরোনো নাম — একই কাজ করে */
  A.speakPreview = function (text, opts) {
    return A.speak(text, opts);
  };

})(typeof window !== 'undefined' ? window : globalThis);
