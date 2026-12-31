/*!
 * controls-tts.js — ব্রাউজার TTS প্যানেল (শুধু প্রিভিউ)
 *
 * যা আছে: ভয়েসের তালিকা ও বাছাই, rate/pitch, শুনুন/থামান, লোডিং অবস্থা,
 * টাইমলাইনের প্রতি লাইনে আলাদা শোনা, পছন্দ localStorage-এ রাখা, ডেমো/টেস্ট মোড।
 * ব্রাউজার TTS-এর অডিও ধরা যায় না — তাই এক্সপোর্টে যায় না; UI-তে স্পষ্ট লেখা আছে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var T = (CS.controlsTts = {});

  var ctx = {};
  var el = {};
  var speakingTimer = 0;
  var lastSpoken = '';

  var REASON_TEXT = {
    'not-supported': 'এই ব্রাউজারে TTS নেই — Chrome/Edge ব্যবহার করুন, অথবা নিচে গলা রেকর্ড করুন।',
    'no-bangla-voice': 'এই কম্পিউটারে কোনো বাংলা ভয়েস ইনস্টল নেই। নিচের “বাংলা ভয়েস নেই?” অংশ দেখুন, অথবা গলা রেকর্ড করুন।',
    blocked: 'ব্রাউজার ভয়েস চালাতে দিল না (অনুমতি/অটোপ্লে নियम)। বাটনে আবার চাপুন, অথবা গলা রেকর্ড করুন।',
    empty: 'শোনানোর মতো কোনো লেখা নেই — আগে স্ক্রিপ্ট লিখুন।'
  };

  function toast(msg, kind) {
    if (ctx.toast) ctx.toast(msg, kind);
  }

  function setStatus(text) {
    if (ctx.setStatus) ctx.setStatus(text);
  }

  function setNote(text, kind) {
    if (!el.ttsStatus) return;
    el.ttsStatus.textContent = text || '';
    el.ttsStatus.className = 'tts-status' + (kind ? ' ' + kind : '');
  }

  /** ভয়েসের তালিকা আবার পড়ে ড্রপডাউন ভরে */
  function fillVoices() {
    var select = el.ttsVoiceSelect;
    if (!select) return { voices: [], hasBangla: false };
    var info = CS.audio.voiceList();
    select.innerHTML = '';
    if (!CS.audio.ttsSupported()) {
      var opt0 = document.createElement('option');
      opt0.value = '';
      opt0.textContent = 'TTS সমর্থিত নয়';
      select.appendChild(opt0);
      select.disabled = true;
      el.ttsBtn.disabled = true;
      setNote(REASON_TEXT['not-supported'], 'err');
      return info;
    }
    select.disabled = false;
    el.ttsBtn.disabled = false;
    if (!info.hasBangla) {
      var opt1 = document.createElement('option');
      opt1.value = '';
      opt1.textContent = 'কোনো বাংলা ভয়েস পাওয়া যায়নি';
      select.appendChild(opt1);
      setNote(REASON_TEXT['no-bangla-voice'], 'warn');
      return info;
    }
    var prefs = CS.audio.getTtsPrefs();
    var chosen = false;
    info.voices.forEach(function (v) {
      var opt = document.createElement('option');
      opt.value = v.uri;
      opt.textContent = v.name + ' (' + v.lang + ')' + (v.demo ? ' · ডেমো' : '');
      if (v.uri === prefs.voiceURI) chosen = true;
      select.appendChild(opt);
    });
    if (chosen) {
      select.value = prefs.voiceURI;
    } else {
      select.value = info.voices[0].uri;
      CS.audio.setTtsPrefs({ voiceURI: select.value });
    }
    setNote('ভয়েস প্রস্তুত: ' + select.options[select.selectedIndex].textContent + ' — শুধু প্রিভিউ, ভিডিওতে আসবে না।', 'ok');
    return info;
  }

  function currentVoiceURI() {
    return el.ttsVoiceSelect ? el.ttsVoiceSelect.value : '';
  }

  /** রেঞ্জের ভরা অংশ (--fill) আপডেট — থাম্ব আর ট্র্যাক একসাথে */
  function paintRange(input) {
    if (!input) return;
    var min = Number(input.min || 0);
    var max = Number(input.max || 100);
    var v = Number(input.value || 0);
    var pct = max > min ? ((v - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--fill', pct.toFixed(1) + '%');
  }

  function setBusy(busy, label) {
    if (!el.ttsBtn) return;
    el.ttsBtn.disabled = !!busy;
    el.ttsBtn.classList.toggle('is-busy', !!busy);
    el.ttsBtn.textContent = busy ? '🔊 বলছে…' : '🔊 শুনুন';
    if (el.ttsStopBtn) el.ttsStopBtn.disabled = !busy;
    if (el.ttsBtn) el.ttsBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
    if (label) setStatus(label);
  }

  function clearSpeakingTimer() {
    if (speakingTimer) {
      clearTimeout(speakingTimer);
      speakingTimer = 0;
    }
  }

  /** একটি লেখা শোনানো — UI অবস্থা সহ */
  function speakText(text, label) {
    clearSpeakingTimer();
    var sample = String(text || '').trim();
    if (!sample) {
      setBusy(false);
      setNote(REASON_TEXT.empty, 'warn');
      toast(REASON_TEXT.empty, 'err');
      return false;
    }
    lastSpoken = sample;
    var res = CS.audio.speak(sample, {
      voiceURI: currentVoiceURI(),
      rate: el.ttsRate ? Number(el.ttsRate.value) : undefined,
      pitch: el.ttsPitch ? Number(el.ttsPitch.value) : undefined,
      onend: function () {
        clearSpeakingTimer();
        setBusy(false);
      },
      onerror: function () {
        clearSpeakingTimer();
        setBusy(false);
        setNote(REASON_TEXT.blocked, 'err');
      }
    });

    if (!res || !res.ok) {
      var reason = (res && res.reason) || 'blocked';
      setBusy(false);
      setNote(REASON_TEXT[reason] || REASON_TEXT.blocked, 'err');
      toast(REASON_TEXT[reason] || REASON_TEXT.blocked, 'err');
      return false;
    }

    setBusy(true, 'TTS প্রিভিউ বাজছে — এক্সপোর্ট করা ভিডিওতে এই ভয়েস আসবে না।');
    setNote('বলছে: ' + res.voice + ' · “' + sample.slice(0, 42) + (sample.length > 42 ? '…' : '') + '”', 'ok');
    // অনুমতি না থাকলে অনেক ব্রাউজারে কোনো ইভেন্টই আসে না — নিজে থেকে ছেড়ে দিই
    speakingTimer = setTimeout(function () {
      if (!CS.audio.isSpeaking()) setBusy(false);
    }, 30000);
    return true;
  }

  /** টাইমলাইনের একটা লাইন শোনাও (স্ক্রিপ্ট রিভিউয়ের জন্য) */
  T.speakLine = function (index) {
    var tl = ctx.getTimeline ? ctx.getTimeline() : null;
    if (!tl || !tl.lines || !tl.lines[index]) {
      setNote('এই লাইনটা পাওয়া যায়নি — আগে “ভিডিও তৈরি করুন” চাপুন।', 'warn');
      return false;
    }
    var line = tl.lines[index];
    var text = (line.speaker ? line.speaker + ': ' : '') + line.text;
    return speakText(text, 'লাইন ' + U.bn(index + 1) + ' শোনানো হচ্ছে');
  };

  /** পুরো স্ক্রিপ্টের প্রথম সংলাপ (বা নির্দিষ্ট লেখা) শোনাও */
  T.speakSample = function () {
    var tl = ctx.getTimeline ? ctx.getTimeline() : null;
    var sample = 'আসসালামু আলাইকুম, এটি শুধু প্রিভিউ।';
    if (tl && tl.lines.length) {
      var spoken = null;
      for (var i = 0; i < tl.lines.length; i++) {
        if (!tl.lines[i].narration) {
          spoken = tl.lines[i];
          break;
        }
      }
      sample = spoken ? spoken.text : tl.lines[0].text;
    }
    return speakText(sample);
  };

  T.stop = function () {
    clearSpeakingTimer();
    CS.audio.stopSpeaking();
    setBusy(false);
    setNote('থামানো হয়েছে।', '');
  };

  T.refresh = function () {
    fillVoices();
  };

  function bindControls() {
    if (el.ttsBtn) el.ttsBtn.addEventListener('click', function () {
      // ডাবল-ট্যাপে কিউ জমবে না — audio.js নিজেই আগেরটা cancel করে
      T.speakSample();
    });
    if (el.ttsStopBtn) el.ttsStopBtn.addEventListener('click', T.stop);
    if (el.ttsRefreshBtn) el.ttsRefreshBtn.addEventListener('click', function () {
      var info = fillVoices();
      toast(info.hasBangla ? 'ভয়েসের তালিকা আবার পড়া হয়েছে।' : 'এখনো কোনো বাংলা ভয়েস পাওয়া যায়নি।', info.hasBangla ? 'ok' : 'err');
    });
    if (el.ttsVoiceSelect) el.ttsVoiceSelect.addEventListener('change', function () {
      CS.audio.setTtsPrefs({ voiceURI: el.ttsVoiceSelect.value });
      var name = el.ttsVoiceSelect.options[el.ttsVoiceSelect.selectedIndex];
      toast('TTS ভয়েস: ' + (name ? name.textContent : '—'), 'ok');
    });
    if (el.ttsRate) el.ttsRate.addEventListener('input', function () {
      var v = Number(el.ttsRate.value);
      if (el.ttsRateVal) el.ttsRateVal.textContent = U.bnDec(v, 2);
      paintRange(el.ttsRate);
      CS.audio.setTtsPrefs({ rate: v });
    });
    if (el.ttsPitch) el.ttsPitch.addEventListener('input', function () {
      var v = Number(el.ttsPitch.value);
      if (el.ttsPitchVal) el.ttsPitchVal.textContent = U.bnDec(v, 2);
      paintRange(el.ttsPitch);
      CS.audio.setTtsPrefs({ pitch: v });
    });
  }

  /** আগের পছন্দ (ভয়েস/rate/pitch) ফিরিয়ে আনা */
  function applyPrefs() {
    var prefs = CS.audio.getTtsPrefs();
    if (el.ttsRate) {
      el.ttsRate.value = String(prefs.rate);
      if (el.ttsRateVal) el.ttsRateVal.textContent = U.bnDec(prefs.rate, 2);
      paintRange(el.ttsRate);
    }
    if (el.ttsPitch) {
      el.ttsPitch.value = String(prefs.pitch);
      if (el.ttsPitchVal) el.ttsPitchVal.textContent = U.bnDec(prefs.pitch, 2);
      paintRange(el.ttsPitch);
    }
  }

  T.init = function (options) {
    ctx = options || {};
    el = ctx.el || {};
    var banner = document.getElementById('debugBanner');
    if (banner) banner.hidden = !CS.audio.isDebug();
  };

  T.bind = function () {
    applyPrefs();
    bindControls();
    fillVoices();
    // Chrome-এ ভয়েসগুলো একটু দেরিতে আসে
    if (CS.audio.ttsSupported && global.speechSynthesis && global.speechSynthesis.addEventListener) {
      global.speechSynthesis.addEventListener('voiceschanged', function () {
        fillVoices();
      });
    }
    setBusy(false);
  };
})(typeof window !== 'undefined' ? window : globalThis);
