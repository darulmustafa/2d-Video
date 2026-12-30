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
    name: ''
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
    state.level = 0;
  };

  A.currentTime = function () {
    return state.element ? state.element.currentTime : 0;
  };

  /* ---------------------------------------------------------- মাইক রেকর্ড --- */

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

  A.ttsSupported = function () {
    return !!(global.speechSynthesis && global.SpeechSynthesisUtterance);
  };

  A.banglaVoices = function () {
    if (!A.ttsSupported()) return [];
    var all = global.speechSynthesis.getVoices() || [];
    return all.filter(function (v) {
      return /^bn/i.test(v.lang || '');
    });
  };

  /** শুধু প্রিভিউ — এক্সপোর্ট করা ভিডিওতে এই ভয়েস আসবে না */
  A.speakPreview = function (text) {
    if (!A.ttsSupported() || !text) return false;
    try {
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(String(text).slice(0, 300));
      u.lang = 'bn-BD';
      u.rate = 0.95;
      u.pitch = 1;
      var voices = A.banglaVoices();
      if (voices.length) u.voice = voices[0];
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  };

  A.stopSpeaking = function () {
    if (A.ttsSupported()) {
      try {
        global.speechSynthesis.cancel();
      } catch (e) {
        /* কিছুই না */
      }
    }
  };

  /** অডিও কনটেক্সট প্রথম ক্লিকে চালু করতে হয় — app.js এটা ডাকে */
  A.unlock = function () {
    var ctx = A.ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
})(typeof window !== 'undefined' ? window : globalThis);
