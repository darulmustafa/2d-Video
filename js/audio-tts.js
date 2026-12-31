/*!
 * audio-tts.js — ব্রাউজারের speechSynthesis (শুধু প্রিভিউ)
 *
 * ভয়েসের তালিকা, পছন্দ (ভয়েস/গতি/পিচ/অটো-ভয়েস) সেভ, নিরাপদে শোনানো/থামানো,
 * চরিত্রভেদে আলাদা পিচ-গতি, `onboundary` থেকে ঠোঁটের ছন্দ আর
 * `?debug=1`-এর ডেমো ভয়েস — সব এখানে। audio.js-এর `CS.audio` object-এ যোগ হয়।
 * ব্রাউজার TTS-এর অডিও ধরা যায় না, তাই এক্সপোর্ট করা ভিডিওতে যায় না।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var A = CS.audio;
  var state = A._state;

  /* ----------------------------------------------------------------- TTS --- */

  var TTS_KEY = 'cartoon-studio-tts-v1';
  var ttsPrefs = null;
  var ttsTimers = [];
  var lastBoundaryAt = 0;
  var boundaryPulse = 0;

  function clampNum(v, lo, hi, fallback) {
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function nowMs() {
    return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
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
        this.onboundary = null;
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
          if (u.onboundary) setTimeout(function () { u.onboundary({ charIndex: 0 }); }, 200);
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

  function allVoices() {
    if (!A.ttsSupported()) return [];
    try {
      return global.speechSynthesis.getVoices() || [];
    } catch (e) {
      return [];
    }
  }

  /** সব বাংলা ভয়েস (bn, bn-BD, bn-IN …) */
  A.banglaVoices = function () {
    var all = allVoices();
    var out = [];
    for (var i = 0; i < all.length; i++) {
      if (/^bn/i.test(all[i].lang || '')) out.push(all[i]);
    }
    return out;
  };

  function pack(v) {
    return { uri: v.voiceURI, name: v.name, lang: v.lang, demo: /^demo-/.test(v.voiceURI || '') };
  }

  /**
   * ড্রপডাউনের জন্য — বাংলা আগে, তারপর বাকি সব (ফলব্যাক)।
   * @returns {{voices:Array, others:Array, all:Array, hasBangla:boolean}}
   */
  A.voiceList = function () {
    var all = allVoices();
    var bangla = [];
    var others = [];
    for (var i = 0; i < all.length; i++) {
      if (/^bn/i.test(all[i].lang || '')) bangla.push(pack(all[i]));
      else others.push(pack(all[i]));
    }
    return { voices: bangla, others: others, all: all.map(pack), hasBangla: bangla.length > 0 };
  };

  /** পছন্দ (voice/rate/pitch/autoVoice) — রিলোডের পরেও থাকে */
  A.getTtsPrefs = function () {
    if (ttsPrefs) return ttsPrefs;
    ttsPrefs = { voiceURI: '', rate: 0.95, pitch: 1, autoVoice: true };
    try {
      var raw = global.localStorage && global.localStorage.getItem(TTS_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') {
          ttsPrefs.voiceURI = typeof obj.voiceURI === 'string' ? obj.voiceURI : '';
          ttsPrefs.rate = clampNum(obj.rate, 0.6, 1.4, 0.95);
          ttsPrefs.pitch = clampNum(obj.pitch, 0.6, 1.6, 1);
          ttsPrefs.autoVoice = obj.autoVoice === undefined ? true : !!obj.autoVoice;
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
      if (patch.autoVoice != null) p.autoVoice = !!patch.autoVoice;
    }
    try {
      if (global.localStorage) global.localStorage.setItem(TTS_KEY, JSON.stringify(p));
    } catch (e) {
      /* কোটা ভরে গেলে চুপচাপ */
    }
    return p;
  };

  /** অটো ভয়েস (প্লে করলে বলবে) চালু আছে কি না */
  A.autoVoiceOn = function () {
    return !!A.getTtsPrefs().autoVoice;
  };

  A.setAutoVoice = function (on) {
    return A.setTtsPrefs({ autoVoice: !!on });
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
    state.ttsLine = null;
    boundaryPulse = 0;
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

  /* --------------------------------------------------- ঠোঁটের ছন্দ (TTS) --- */

  /**
   * onboundary (শব্দ/অক্ষরের সীমা) থেকে ০–১ মাত্রা।
   * ইভেন্ট না এলে সময়-ভিত্তিক ছন্দে ফিরে যায়, তাই মুখ কখনো জমে যায় না।
   */
  A.getSpeechLevel = function () {
    if (!state.speaking) return 0;
    var t = nowMs();
    var since = t - lastBoundaryAt;
    if (lastBoundaryAt && since < 260) {
      var decay = 1 - since / 260;
      return Math.max(boundaryPulse * decay, 0.28 + 0.22 * Math.sin(t / 90));
    }
    // ইভেন্ট আসছে না — সময়ভিত্তিক সিলেবল ছন্দ
    return 0.3 + 0.3 * Math.abs(Math.sin(t / 105));
  };

  A.isTtsSpeaking = function () {
    return !!state.speaking;
  };

  /* ---------------------------------------------------------- Speaking --- */

  /** ব্যবহারকারীর পছন্দ/চরিত্র অনুযায়ী ভয়েস বাছাই */
  function pickVoice(ch, wantURI) {
    var all = allVoices();
    var bangla = A.banglaVoices();
    var i;
    if (wantURI) {
      for (i = 0; i < all.length; i++) if (all[i].voiceURI === wantURI) return all[i];
      for (i = 0; i < bangla.length; i++) if (bangla[i].voiceURI === wantURI) return bangla[i];
    }
    if (bangla.length === 1) return bangla[0];
    if (bangla.length > 1) {
      // একাধিক বাংলা ভয়েস থাকলে চরিত্রভেদে আলাদা — একই চরিত্রে সবসময় একই
      var seed = ch && ch.seed != null ? ch.seed : 0;
      return bangla[Math.abs(seed) % bangla.length];
    }
    // বাংলা ভয়েস নেই — প্রথম পাওয়া ভয়েসই ফলব্যাক (চরিত্রভেদে ঘুরিয়ে)
    if (all.length) {
      var s2 = ch && ch.seed != null ? ch.seed : 0;
      return all[Math.abs(s2) % all.length];
    }
    return null;
  }

  /**
   * শুধু প্রিভিউ — এক্সপোর্ট করা ভিডিওতে এই ভয়েস আসবে না।
   * @param {string} text
   * @param {Object} [opts] { voiceURI, rate, pitch, rateMul, pitchMul, char, onstart, onend, onerror }
   * @returns {{ok:true, voice:string, lang:string}|{ok:false, reason:string}}
   */
  A.speak = function (text, opts) {
    var o = opts || {};
    if (!A.ttsSupported()) return { ok: false, reason: 'not-supported' };
    var clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!clean) return { ok: false, reason: 'empty' };

    var prefs = A.getTtsPrefs();
    var wantURI = o.voiceURI != null ? o.voiceURI : prefs.voiceURI;
    var chosen = pickVoice(o.char, wantURI);
    // কোনো ভয়েসই নেই (বাংলা/ফলব্যাক কিছু না) — সৎ বার্তা
    if (!chosen && !A.isDebug()) return { ok: false, reason: 'no-bangla-voice' };

    var synth = global.speechSynthesis;
    try {
      // ডাবল-ট্যাপে কিউ জমবে না — আগেরটা বাতিল
      A.stopSpeaking();
      var u = new global.SpeechSynthesisUtterance(clean);
      u.lang = (chosen && chosen.lang) || 'bn-BD';
      if (chosen) u.voice = chosen;
      var baseRate = clampNum(o.rate != null ? o.rate : prefs.rate, 0.6, 1.4, 0.95);
      var basePitch = clampNum(o.pitch != null ? o.pitch : prefs.pitch, 0.6, 1.6, 1);
      u.rate = clampNum(baseRate * (o.rateMul || 1), 0.4, 2, baseRate);
      u.pitch = clampNum(basePitch * (o.pitchMul || 1), 0.3, 2, basePitch);
      var done = false;
      u.onstart = function () {
        state.speaking = true;
        lastBoundaryAt = nowMs();
        boundaryPulse = 0.6;
        if (o.onstart) o.onstart(chosen ? chosen.name : '');
      };
      u.onboundary = function (ev) {
        lastBoundaryAt = nowMs();
        boundaryPulse = 1;
        if (o.onboundary) o.onboundary(ev);
      };
      u.onend = function () {
        done = true;
        state.speaking = false;
        boundaryPulse = 0;
        if (o.onend) o.onend();
      };
      u.onerror = function (ev) {
        done = true;
        state.speaking = false;
        boundaryPulse = 0;
        if (o.onerror) o.onerror(ev);
      };
      state.speaking = true;
      synth.speak(u);
      // কিছু ব্রাউজারে অনুমতি/ভয়েস না থাকলে চুপচাপ আটকে যায় — তখন সৎ বার্তা
      ttsTimers.push(
        setTimeout(function () {
          if (done || (state.speaking && global.speechSynthesis && global.speechSynthesis.speaking)) return;
          if (o.onerror) o.onerror({ error: 'blocked' });
        }, 1200)
      );
      return { ok: true, voice: chosen ? chosen.name : 'ডিফল্ট ভয়েস', lang: u.lang };
    } catch (e) {
      state.speaking = false;
      return { ok: false, reason: 'blocked' };
    }
  };

  /**
   * একটা চরিত্রের কণ্ঠে বলা — ধরন (ছেলে/মেয়ে/বয়স্ক/দাড়িওয়ালা) আর নামের হ্যাশ
   * থেকে আলাদা পিচ/গতি, যাতে সবাই এক রোবটের মতো না শোনায়।
   */
  A.speakCharacter = function (text, ch, opts) {
    var o = opts || {};
    var vp = CS.characters && CS.characters.voiceParams ? CS.characters.voiceParams(ch) : { pitch: 1, rate: 1 };
    var copy = {
      voiceURI: o.voiceURI,
      rate: o.rate,
      pitch: o.pitch,
      rateMul: (o.rateMul || 1) * vp.rate,
      pitchMul: (o.pitchMul || 1) * vp.pitch,
      char: ch,
      onstart: o.onstart,
      onend: o.onend,
      onerror: o.onerror,
      onboundary: o.onboundary
    };
    var res = A.speak(text, copy);
    if (res && res.ok) res.style = ch ? ch.style : '';
    return res;
  };

  /** পুরোনো নাম — একই কাজ করে */
  A.speakPreview = function (text, opts) {
    return A.speak(text, opts);
  };
})(typeof window !== 'undefined' ? window : globalThis);
