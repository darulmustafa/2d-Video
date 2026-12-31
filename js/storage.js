/*!
 * storage.js — localStorage অটো-সেভ + JSON সেভ/লোড
 *
 * কী: cartoon-studio-v1
 * ধরন: { script, size, fps, transition, chars, savedAt }
 * অন্য কিছুর ওপর ভরসা করে না — ব্রাউজার localStorage বন্ধ থাকলে চুপচাপ ব্যর্থ হয়, অ্যাপ চলতে থাকে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var ST = (CS.storage = {});

  var KEY = CS.STORAGE_KEY || 'cartoon-studio-v1';

  function hexOr(value, fallback) {
    return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? String(value) : fallback;
  }

  /** যেকোনো অবজেক্টকে নিরাপদ প্রজেক্টে রূপান্তর */
  ST.sanitize = function (raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var size = CS.SIZES.some(function (s) {
      return s.key === src.size;
    })
      ? src.size
      : CS.DEFAULT_SIZE;
    var fps = CS.FPS_OPTIONS.indexOf(Number(src.fps)) !== -1 ? Number(src.fps) : CS.DEFAULT_FPS;
    var script = typeof src.script === 'string' ? src.script : CS.DEFAULT_SCRIPT;
    var transition = CS.TRANSITIONS.some(function (t) {
      return t.key === src.transition;
    })
      ? src.transition
      : CS.DEFAULT_TRANSITION;
    var chars = {};
    if (src.chars && typeof src.chars === 'object') {
      Object.keys(src.chars).forEach(function (name) {
        var c = src.chars[name] || {};
        var style = CS.STYLES[c.style] ? c.style : 'boy';
        var base = CS.characters.get(name, { style: style });
        chars[name] = {
          name: name,
          style: style,
          skin: hexOr(c.skin, base.skin),
          hair: hexOr(c.hair, base.hair),
          dress: hexOr(c.dress, base.dress)
        };
      });
    }
    return {
      script: script,
      size: size,
      fps: fps,
      transition: transition,
      chars: chars,
      savedAt: typeof src.savedAt === 'string' ? src.savedAt : null,
      // অডিও ফাইল নিজে সেভ হয় না (বড়), শুধু নামটা মনে রাখা হয় যাতে পরে খুঁজে পাওয়া যায়
      voiceName: typeof src.voiceName === 'string' ? src.voiceName.slice(0, 120) : '',
      musicName: typeof src.musicName === 'string' ? src.musicName.slice(0, 120) : ''
    };
  };

  ST.available = function () {
    try {
      var probe = '__cs_probe__';
      global.localStorage.setItem(probe, '1');
      global.localStorage.removeItem(probe);
      return true;
    } catch (e) {
      return false;
    }
  };

  ST.load = function () {
    try {
      var rawText = global.localStorage.getItem(KEY);
      if (!rawText) return null;
      return ST.sanitize(JSON.parse(rawText));
    } catch (e) {
      return null;
    }
  };

  ST.save = function (project) {
    try {
      var clean = ST.sanitize(project);
      clean.savedAt = new Date().toISOString();
      global.localStorage.setItem(KEY, JSON.stringify(clean));
      return clean.savedAt;
    } catch (e) {
      return null;
    }
  };

  ST.clear = function () {
    try {
      global.localStorage.removeItem(KEY);
    } catch (e) {
      /* কিছুই না */
    }
  };

  /** অটো-সেভ: বারবার লেখা এড়াতে দেরি করে একবার */
  ST.autoSave = function (getProject, onSaved, delay) {
    return U_debounce(function () {
      var stamp = ST.save(getProject());
      if (onSaved) onSaved(stamp);
    }, delay == null ? 600 : delay);
  };

  function U_debounce(fn, ms) {
    var timer = null;
    return function () {
      var args = arguments;
      var self = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(self, args);
      }, ms);
    };
  }

  /** পুরো প্রজেক্ট JSON ফাইলে নামানো */
  ST.exportJSON = function (project) {
    var clean = ST.sanitize(project);
    clean.savedAt = new Date().toISOString();
    // কোন ভয়েস/মিউজিক ব্যবহার করছিলেন — ফাইলে নাম লিখে রাখি
    if (CS.audio) {
      if (CS.audio.hasAudio && CS.audio.hasAudio() && CS.audio.getName) clean.voiceName = CS.audio.getName();
      if (CS.audio.hasMusic && CS.audio.hasMusic() && CS.audio.getMusicName) clean.musicName = CS.audio.getMusicName();
    }
    var text = JSON.stringify(clean, null, 2);
    var blob = new Blob([text], { type: 'application/json' });
    var stamp = clean.savedAt.slice(0, 16).replace(/[:T]/g, '-');
    CS.utils.download(blob, 'cartoon-project-' + stamp + '.json');
    return clean;
  };

  /** JSON ফাইল পড়ে প্রজেক্ট ফেরানো */
  ST.importFile = function (file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('কোনো ফাইল বাছা হয়নি।'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result || '{}'));
          if (!data || typeof data !== 'object') throw new Error('খালি ফাইল');
          resolve(ST.sanitize(data));
        } catch (e) {
          reject(new Error('ফাইলটি বৈধ প্রজেক্ট JSON নয়।'));
        }
      };
      reader.onerror = function () {
        reject(new Error('ফাইল পড়া যাচ্ছে না।'));
      };
      reader.readAsText(file);
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
