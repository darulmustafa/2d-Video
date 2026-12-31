/*!
 * audio.js — ভয়েস: মাইক রেকর্ড, ফাইল আপলোড, Analyser আর লিপ-সিঙ্ক
 *
 * গ্রাফ: <audio> → MediaElementSource → AnalyserNode → GainNode → (স্পিকার + রেকর্ডিং ট্র্যাক)
 * প্রতি ফ্রেমে ஒবার getByteTimeDomainData ডাকা হয়, আর একই বাফার বারবার ব্যবহার হয়।
 * TTS শুধু প্রিভিউ — এক্সপোর্ট করা ভিডিওতে যায় না (UI-তে সেটা লেখা আছে)।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var A = (CS.audio = {});

  var state = {
    ctx: null,
    analyser: null,
    gain: null,
    streamDest: null,
    element: null,
    sourceNode: null,
    data: null, // একবার বানানো Uint8Array
    level: 0,
    smoothing: 0.55,
    url: null,
    micRecorder: null,
    micStream: null,
    micChunks: null,
    name: '',
    blob: null,
    speaking: false,
    music: null,
    musicGain: null,
    musicSource: null,
    musicUrl: null,
    musicName: '',
    musicVol: 0.3,
    musicTick: 0
  };

  A.isSupported = function () {
    return !!(global.AudioContext || global.webkitAudioContext);
  };

  A.ensureContext = function () {
    if (!A.isSupported()) return null;
    if (!state.ctx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      state.ctx = new Ctx();
      state.analyser = state.ctx.createAnalyser();
      state.analyser.fftSize = 1024;
      state.analyser.smoothingTimeConstant = 0.5;
      state.gain = state.ctx.createGain();
      state.gain.gain.value = 1;
      state.streamDest = state.ctx.createMediaStreamDestination();
      state.data = new Uint8Array(state.analyser.fftSize);
      state.analyser.connect(state.gain);
      state.gain.connect(state.ctx.destination);
      state.gain.connect(state.streamDest);
    }
    if (state.ctx.state === 'suspended') state.ctx.resume();
    return state.ctx;
  };

  A.hasAudio = function () {
    return !!state.element;
  };

  A.getStream = function () {
    return state.streamDest ? state.streamDest.stream : null;
  };

  A.getDuration = function () {
    var el = state.element;
    if (!el) return 0;
    var d = el.duration;
    return isFinite(d) && d > 0 ? d : 0;
  };

  A.getName = function () {
    return state.name;
  };

  /** ভয়েসের আসল ব্লব (WebCodecs এক্সপোর্টে অডিও এনকোড করতে লাগে) */
  A.getBlob = function () {
    return state.blob;
  };

  A.setVolume = function (v) {
    if (state.gain) state.gain.gain.value = Math.max(0, Math.min(2, v));
  };

  /** অডিওর মাত্রা ০–১ — ঠোঁট এই মানে নড়ে */
  A.getLipLevel = function () {
    if (!state.analyser || !state.element) {
      state.level = Math.max(0, state.level - 0.08);
      return state.level;
    }
    var el = state.element;
    if (el.paused || el.ended) {
      state.level = Math.max(0, state.level - 0.12);
      return state.level;
    }
    state.analyser.getByteTimeDomainData(state.data);
    var sum = 0;
    var n = state.data.length;
    for (var i = 0; i < n; i++) {
      var v = (state.data[i] - 128) / 128;
      sum += v * v;
    }
    var rms = Math.sqrt(sum / n);
    var target = Math.min(1, rms * 3.6);
    // ওঠা দ্রুত, নামা ধীরে (স্মুদিং)
    var k = target > state.level ? 0.65 : 0.22;
    state.level += (target - state.level) * k;
    if (state.level < 0.02) state.level = 0;
    return state.level;
  };

  /* ------------------------------------------------------------ সোর্স লোড --- */

  function detachSource() {
    if (state.element) {
      try {
        state.element.pause();
      } catch (e) {
        /* কিছুই না */
      }
      state.element.removeAttribute('src');
    }
    if (state.sourceNode) {
      try {
        state.sourceNode.disconnect();
      } catch (e2) {
        /* কিছুই না */
      }
    }
    state.sourceNode = null;
    state.element = null;
    state.blob = null;
    if (state.url) {
      try {
        URL.revokeObjectURL(state.url);
      } catch (e3) {
        /* কিছুই না */
      }
      state.url = null;
    }
    state.level = 0;
  }

  /** ব্লব/URL থেকে অডিও লোড (মাইক রেকর্ড বা আপলোড দুটোই এখান দিয়ে যায়) */
  A.loadBlob = function (blob, name) {
    var ctx = A.ensureContext();
    if (!ctx) return Promise.reject(new Error('এই ব্রাউজারে অডিও সাপোর্ট করছে না।'));
    detachSource();
    state.url = URL.createObjectURL(blob);
    var el = new Audio();
    el.preload = 'auto';
    el.src = state.url;
    el.crossOrigin = 'anonymous';
    state.element = el;
    state.blob = blob;
    state.name = name || 'ভয়েস';
    var source = ctx.createMediaElementSource(el);
    source.connect(state.analyser);
    state.sourceNode = source;
    return new Promise(function (resolve, reject) {
      el.addEventListener('loadedmetadata', function () {
        resolve({ duration: A.getDuration(), name: state.name });
      });
      el.addEventListener('error', function () {
        reject(new Error('অডিও ফাইলটি পড়া যাচ্ছে না।'));
      });
    });
  };

  A.loadFile = function (file) {
    if (!file) return Promise.reject(new Error('কোনো ফাইল বাছা হয়নি।'));
    return A.loadBlob(file, file.name || 'ভয়েস');
  };

  A.removeVoice = function () {
    detachSource();
    state.name = '';
  };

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

  /* ------------------------------------------------------------- প্লেব্যাক --- */

  A.seek = function (sec) {
    if (!state.element) return;
    try {
      state.element.currentTime = Math.max(0, Math.min(sec, A.getDuration() || sec));
    } catch (e) {
      /* কিছুই না */
    }
  };

  A.play = function (offset) {
    if (state.music) A.playMusic(typeof offset === 'number' ? Math.max(0, offset) : 0);
    if (!state.element) return Promise.resolve();
    var el = state.element;
    if (typeof offset === 'number') A.seek(offset);
    var p = el.play();
    if (p && typeof p.catch === 'function') {
      return p.catch(function () {
        /* অটোপ্লে ব্লক হলে চুপচাপ */
      });
    }
    return Promise.resolve();
  };

  A.pause = function () {
    if (state.element) {
      try {
        state.element.pause();
      } catch (e) {
        /* কিছুই না */
      }
    }
  };

  A.stop = function () {
    A.pause();
    A.seek(0);
    A.pauseMusic();
    if (state.music) {
      try {
        state.music.currentTime = 0;
      } catch (e) {
        /* কিছুই না */
      }
    }
    state.level = 0;
  };

  A.currentTime = function () {
    return state.element ? state.element.currentTime : 0;
  };

  /* ---------------------------------------------------------- মাইক রেকর্ড --- */

  /** রেকর্ডিং চলাকালে লাইভ ওয়েভফর্ম আঁকতে */
  A.getMicStream = function () {
    return state.micStream;
  };

  A.isRecordingMic = function () {
    return !!state.micRecorder && state.micRecorder.state === 'recording';
  };

  /** পুরো ভয়েসওভার একবারে রেকর্ড — থামালে Promise-এ ব্লব ফেরে */
  A.startMic = function () {
    if (!global.navigator || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(new Error('এই ব্রাউজারে মাইক রেকর্ড সমর্থিত নয়।'));
    }
    return navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(function (stream) {
        state.micStream = stream;
        state.micChunks = [];
        var options = {};
        var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
        for (var i = 0; i < candidates.length; i++) {
          if (!global.MediaRecorder || !MediaRecorder.isTypeSupported) break;
          if (MediaRecorder.isTypeSupported(candidates[i])) {
            options.mimeType = candidates[i];
            break;
          }
        }
        var rec = new MediaRecorder(stream, options);
        state.micRecorder = rec;
        rec.ondataavailable = function (ev) {
          if (ev.data && ev.data.size) state.micChunks.push(ev.data);
        };
        rec.start();
        return rec;
      })
      .catch(function (err) {
        var msg = 'মাইক চালু করা যায়নি।';
        if (err && err.name === 'NotAllowedError') msg = 'মাইকের অনুমতি দেওয়া হয়নি। ব্রাউজারের ঠিকানা বারে অনুমতি দিন।';
        else if (err && err.name === 'NotFoundError') msg = 'কোনো মাইক পাওয়া যায়নি।';
        throw new Error(msg);
      });
  };

  A.stopMic = function () {
    return new Promise(function (resolve, reject) {
      var rec = state.micRecorder;
      if (!rec) {
        reject(new Error('রেকর্ডিং চলছে না।'));
        return;
      }
      rec.onstop = function () {
        var blob = new Blob(state.micChunks || [], { type: rec.mimeType || 'audio/webm' });
        if (state.micStream) {
          state.micStream.getTracks().forEach(function (tr) {
            tr.stop();
          });
        }
        state.micStream = null;
        state.micRecorder = null;
        state.micChunks = [];
        resolve(blob);
      };
      try {
        rec.stop();
      } catch (e) {
        reject(new Error('রেকর্ডিং থামানো যায়নি।'));
      }
    });
  };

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

  /** অডিও কনটেক্সট প্রথম ক্লিকে চালু করতে হয় — app.js এটা ডাকে */
  A.unlock = function () {
    var ctx = A.ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
})(typeof window !== 'undefined' ? window : globalThis);
