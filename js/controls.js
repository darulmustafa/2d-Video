/*!
 * controls.js — ভয়েস (মাইক/আপলোড), ভলিউম, সময়ের মিল আর রেকর্ডিং প্যানেলের বাইন্ডিং
 * TTS প্যানেল আলাদা ফাইলে: controls-tts.js
 * এখানে কোনো অ্যাপ-স্টেট নেই — যা দরকার callback দিয়ে নেওয়া হয়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var C = (CS.controls = {});

  var ctx = {};
  var el = {};
  var recording = null;
  var micRecording = false;
  var micTimer = 0;
  var micStartedAt = 0;
  var micRaf = 0;
  var micAnalyser = null;
  var micData = null;

  var VOLUME_KEY = 'cartoon-studio-volume-v1';

  function toast(message, kind) {
    if (ctx.toast) ctx.toast(message, kind);
  }

  function setStatus(text) {
    if (ctx.setStatus) ctx.setStatus(text);
  }

  C.init = function (options) {
    ctx = options || {};
    el = ctx.el || {};
  };

  C.bind = function () {
    bindMusic();
    bindVoice();
    bindRecording();
    updateVoiceUI();
    updateFormatBadge();
    bindVolume();
  };

  /* -------------------------------------------------------------- রেকর্ডিং --- */

  function updateFormatBadge() {
    var info = CS.recorder.describe();
    el.formatBadge.textContent = info.text;
    el.formatBadge.className = 'badge ' + (info.mp4 ? '' : 'warn');
    el.formatBadge.title = info.detail;
    el.formatBadge.setAttribute('aria-label', 'রেকর্ডিং ফরম্যাট: ' + info.detail);
    el.recordBtn.disabled = !info.ok;
  }

  function startRecording() {
    if (recording) return;
    var timeline = ctx.getTimeline ? ctx.getTimeline() : null;
    var project = ctx.getProject ? ctx.getProject() : {};
    if (!timeline || !timeline.lines.length) {
      toast('আগে স্ক্রিপ্ট লিখে "ভিডিও তৈরি করুন" চাপুন।', 'err');
      return;
    }
    CS.audio.unlock();
    CS.player.pause();
    CS.player.seek(0);
    CS.player.renderAt(0);

    el.downloadLink.hidden = true;
    el.recordBtn.disabled = true;
    el.recordStopBtn.hidden = false;
    el.recordProgressWrap.hidden = false;
    el.recordProgress.style.width = '0%';
    el.recordStatus.textContent = 'রেকর্ডিং শুরু হচ্ছে…';
    setStatus('রেকর্ডিং চলছে');
    var mismatch = durationWarning();
    if (mismatch) toast(mismatch, 'err');
    CS.recorder.useWebCodecs = !!(el.wcToggle && el.wcToggle.checked && CS.webcodecs && CS.webcodecs.supported());

    try {
      recording = CS.recorder.start({
        canvas: el.stage,
        fps: project.fps || CS.DEFAULT_FPS,
        duration: timeline.duration,
        onProgress: function (t, total) {
          var pct = total ? (t / total) * 100 : 0;
          el.recordProgress.style.width = pct.toFixed(1) + '%';
          el.recordStatus.textContent =
            'রেকর্ডিং ' + U.bn(Math.round(pct)) + '% · ' + U.clock(t) + ' / ' + U.clock(total);
        },
        onDone: finishRecording,
        onError: function (err) {
          resetRecordUI();
          toast((err && err.message) || 'রেকর্ডিংয়ে সমস্যা হয়েছে।', 'err');
          setStatus('রেকর্ডিং ব্যর্থ');
          CS.player.renderAt(CS.player.getTime());
        }
      });
    } catch (err) {
      resetRecordUI();
      toast((err && err.message) || 'রেকর্ডিং চালু করা যায়নি।', 'err');
    }
  }

  function finishRecording(result) {
    resetRecordUI();
    if (!result || result.canceled) {
      setStatus('রেকর্ডিং বাতিল');
      toast('রেকর্ডিং বাতিল হয়েছে।');
      CS.player.renderAt(CS.player.getTime());
      return;
    }
    var ext = result.ext || 'webm';
    el.downloadLink.href = result.url;
    el.downloadLink.download = 'cartoon-video.' + ext;
    el.downloadLink.textContent =
      '⬇️ ডাউনলোড (' + ext.toUpperCase() + (result.fps ? ' · ' + U.bn(result.fps) + ' fps' : '') + ' · ' + U.bytesBn(result.size) + ')';
    el.downloadLink.hidden = false;
    el.recordStatus.textContent = 'তৈরি হয়েছে · ' + U.bytesBn(result.size);
    // ফ্রেম ড্রপ রিপোর্ট — লক্ষ্যের ৯৫%-এর নিচে নামলে সৎ বার্তা
    if (typeof result.frameRatio === 'number' && result.frameRatio < 0.95) {
      var pctDrop = Math.round(result.frameRatio * 100);
      toast('সতর্কতা: ফ্রেমের ' + U.bn(pctDrop) + '% ধরা পড়েছে (লক্ষ্য ৯৫%)। ধীর ডিভাইসে ট্যাব খোলা রাখুন বা fps কমিয়ে দেখুন।', 'err');
      el.recordStatus.textContent += ' · ফ্রেম ' + U.bn(pctDrop) + '%';
    }
    setStatus('ভিডিও তৈরি হয়েছে ✓');
    toast('ভিডিও তৈরি! ডাউনলোড লিংকে চাপুন (' + U.bytesBn(result.size) + ')', 'ok');
    CS.player.renderAt(CS.player.getTime());
  }

  function resetRecordUI() {
    recording = null;
    el.recordBtn.disabled = false;
    el.recordStopBtn.hidden = true;
    el.recordProgressWrap.hidden = true;
  }

  function bindRecording() {
    if (el.wcLine && CS.webcodecs) {
      var supported = CS.webcodecs.supported();
      el.wcLine.hidden = !supported;
      if (supported) {
        el.wcToggle.addEventListener('change', function () {
          CS.recorder.useWebCodecs = !!el.wcToggle.checked;
          if (el.wcToggle.checked) {
            CS.webcodecs.canEncodeAvc().then(function (ok) {
              if (!ok) {
                el.wcToggle.checked = false;
                CS.recorder.useWebCodecs = false;
                toast('এই ব্রাউজারে H.264 এনকোডার নেই — সাধারণ রেকর্ডিং ব্যবহার করুন।', 'err');
              } else {
                toast('দ্রুত MP4 (WebCodecs) চালু — রেকর্ডিংয়ে সময় কম লাগবে।', 'ok');
              }
            });
          }
        });
      }
    }
    el.recordBtn.addEventListener('click', startRecording);
    el.recordStopBtn.addEventListener('click', function () {
      if (recording) recording.stop();
    });
  }

  /* ----------------------------------------------------------------- ভয়েস --- */

  /** দৈর্ঘ্যের অমিল থাকলে সংক্ষিপ্ত বার্তা (রেকর্ডিংয়ের আগেও দেখানো হয়) */
  function durationWarning() {
    var voiceDur = CS.audio.getDuration();
    var tl = ctx.getTimeline ? ctx.getTimeline() : null;
    var videoDur = tl ? tl.duration : 0;
    if (!CS.audio.hasAudio() || !voiceDur || !videoDur) return '';
    var diff = videoDur - voiceDur;
    if (Math.abs(diff) <= Math.max(1, videoDur * 0.1)) return '';
    if (diff > 0) {
      return 'ভয়েস ' + U.clock(voiceDur) + ', ভিডিও ' + U.clock(videoDur) + ' — শেষ ' + U.clock(diff) + ' নীরব থাকবে।';
    }
    return 'ভয়েস ' + U.clock(voiceDur) + ', ভিডিও ' + U.clock(videoDur) + ' — শেষ ' + U.clock(-diff) + ' কেটে যাবে।';
  }

  /** অডিও ও ভিডিওর দৈর্ঘ্য না মিললে আগেই সৎ সতর্কতা */
  function updateDurationNote() {
    var note = el.durationNote;
    if (!note) return;
    var has = CS.audio.hasAudio();
    var voiceDur = CS.audio.getDuration();
    var tl = ctx.getTimeline ? ctx.getTimeline() : null;
    var videoDur = tl ? tl.duration : 0;
    if (!has || !voiceDur || !videoDur) {
      note.hidden = true;
      note.className = 'mini-hint duration-note';
      return;
    }
    var diff = videoDur - voiceDur;
    var big = Math.abs(diff) > Math.max(1, videoDur * 0.1);
    note.hidden = false;
    note.className = 'mini-hint duration-note' + (big ? ' warn' : '');
    if (diff > 0.5) {
      note.textContent =
        'আপনার ভয়েস ' + U.clock(voiceDur) + ', ভিডিও ' + U.clock(videoDur) +
        ' — শেষ ' + U.clock(diff) + ' নীরব থাকবে।';
    } else if (diff < -0.5) {
      note.textContent =
        'ভয়েস ' + U.clock(voiceDur) + ', ভিডিও ' + U.clock(videoDur) +
        ' — শেষ ' + U.clock(-diff) + ' কেটে যাবে।';
    } else {
      note.textContent = 'ভয়েসের দৈর্ঘ্য ভিডিওর সাথে মিলে গেছে (' + U.clock(videoDur) + ')।';
    }
  }

  function updateVoiceUI() {
    var has = CS.audio.hasAudio();
    el.voiceState.textContent = has ? 'ভয়েস: ' + CS.audio.getName() : 'ভয়েস নেই';
    el.voiceClearBtn.disabled = !has;
    var d = CS.audio.getDuration();
    el.voiceInfo.textContent = has
      ? 'ভয়েস লোড হয়েছে' + (d ? ' (' + U.secondsBn(d) + ')' : '') + '। ঠোঁট এখন অডিওর সাথে নড়বে।'
      : 'ভয়েস দিলে ঠোঁট অডিওর সাথে নড়বে। ভয়েস ভিডিওর চেয়ে ছোট হলে শেষে নীরব থাকবে, বড় হলে কেটে যাবে।';
    updateDurationNote();
    if (CS.controlsTts && CS.controlsTts.refresh) CS.controlsTts.refresh();
  }

  /* ---------------------------------------------------------------- ভলিউম --- */

  function volumeStored() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(VOLUME_KEY);
      var n = raw == null ? 100 : Number(raw);
      return isFinite(n) ? Math.max(0, Math.min(150, n)) : 100;
    } catch (e) {
      return 100;
    }
  }

  function applyVolume(pct) {
    CS.audio.setVolume(pct / 100);
    if (el.volumeVal) el.volumeVal.textContent = U.bn(Math.round(pct)) + '%';
    if (el.volumeRange) {
      el.volumeRange.value = String(pct);
      el.volumeRange.style.setProperty('--fill', (pct / 1.5).toFixed(1) + '%');
    }
    try {
      if (global.localStorage) global.localStorage.setItem(VOLUME_KEY, String(pct));
    } catch (e) {
      /* কোটা ভরে গেলে চুপচাপ */
    }
  }

  function bindVolume() {
    if (!el.volumeRange) return;
    var pct = volumeStored();
    applyVolume(pct);
    el.volumeRange.addEventListener('input', function () {
      applyVolume(Number(el.volumeRange.value));
    });
  }

  /* ------------------------------------------------- মাইক রেকর্ডিং ইন্ডিকেটর --- */

  function stopMicMeter() {
    if (micTimer) {
      clearInterval(micTimer);
      micTimer = 0;
    }
    if (micRaf) {
      cancelAnimationFrame(micRaf);
      micRaf = 0;
    }
    micAnalyser = null;
    if (el.micMeter) el.micMeter.hidden = true;
  }

  function drawMicWave() {
    var canvas = el.micWave;
    if (!canvas || !micAnalyser || !micData) return;
    var ctx2 = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;
    micAnalyser.getByteTimeDomainData(micData);
    ctx2.clearRect(0, 0, W, H);
    ctx2.strokeStyle = '#4ade80';
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    for (var i = 0; i < micData.length; i++) {
      var x = (i / (micData.length - 1)) * W;
      var y = (micData[i] / 255) * H;
      if (i === 0) ctx2.moveTo(x, y);
      else ctx2.lineTo(x, y);
    }
    ctx2.stroke();
  }

  function startMicMeter() {
    if (!el.micMeter) return;
    el.micMeter.hidden = false;
    micStartedAt = U.now();
    if (el.micTime) el.micTime.textContent = '০:০০';
    if (el.micWave) {
      el.micWave.width = Math.max(80, el.micWave.clientWidth || 160);
    }
    micTimer = setInterval(function () {
      if (el.micTime) el.micTime.textContent = U.clock((U.now() - micStartedAt) / 1000);
    }, 200);

    var stream = CS.audio.getMicStream && CS.audio.getMicStream();
    var actx = CS.audio.ensureContext();
    if (stream && actx && actx.createAnalyser) {
      try {
        micAnalyser = actx.createAnalyser();
        micAnalyser.fftSize = 512;
        micData = new Uint8Array(micAnalyser.fftSize);
        actx.createMediaStreamSource(stream).connect(micAnalyser);
      } catch (e) {
        micAnalyser = null;
      }
    }
    (function loop() {
      if (!micRecording) return;
      drawMicWave();
      micRaf = requestAnimationFrame(loop);
    })();
  }

  function bindVoice() {
    function startMic() {
      if (micRecording) return;
      CS.audio.unlock();
      CS.audio.startMic().then(
        function () {
          micRecording = true;
          el.micBtn.disabled = true;
          el.micStopBtn.disabled = false;
          el.voiceState.textContent = 'রেকর্ডিং চলছে…';
          el.voiceState.classList.add('rec');
          setStatus('ভয়েস রেকর্ডিং চলছে');
          startMicMeter();
          toast('রেকর্ডিং চলছে — বলা শেষ হলে "থামান" চাপুন।');
        },
        function (err) {
          toast(err.message || 'মাইক চালু করা যায়নি।', 'err');
        }
      );
    }

    // প্যানেলে দুই জায়গায় মাইক বাটন আছে — দুটোই একই কাজ করে
    var micBtns = document.querySelectorAll('.js-mic');
    for (var i = 0; i < micBtns.length; i++) {
      if (micBtns[i] === el.micBtn) continue; // নিচে আলাদা বাঁধা আছে
      micBtns[i].addEventListener('click', startMic);
    }
    el.micBtn.addEventListener('click', startMic);

    el.micStopBtn.addEventListener('click', function () {
      if (!micRecording) return;
      el.micStopBtn.disabled = true;
      CS.audio
        .stopMic()
        .then(function (blob) {
          micRecording = false;
          el.micBtn.disabled = false;
          el.voiceState.classList.remove('rec');
          stopMicMeter();
          return CS.audio.loadBlob(blob, 'মাইক রেকর্ডিং');
        })
        .then(function (info) {
          updateVoiceUI();
          setStatus('ভয়েস রেকর্ড হয়েছে');
          toast('ভয়েস রেকর্ড হয়েছে (' + U.secondsBn(info.duration) + ')', 'ok');
        })
        .catch(function (err) {
          micRecording = false;
          el.micBtn.disabled = false;
          el.voiceState.classList.remove('rec');
          stopMicMeter();
          toast(err.message || 'ভয়েস সেভ করা যায়নি।', 'err');
        });
    });

    el.audioFile.addEventListener('change', function () {
      var file = el.audioFile.files && el.audioFile.files[0];
      if (!file) return;
      CS.audio.unlock();
      CS.audio.loadFile(file).then(
        function (info) {
          updateVoiceUI();
          toast('অডিও লোড হয়েছে (' + U.secondsBn(info.duration) + ')', 'ok');
        },
        function (err) {
          toast(err.message || 'অডিও লোড করা যায়নি।', 'err');
        }
      );
      el.audioFile.value = '';
    });

    el.voiceClearBtn.addEventListener('click', function () {
      CS.audio.removeVoice();
      updateVoiceUI();
      toast('ভয়েস মুছে ফেলা হয়েছে।');
    });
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
    if (el.musicVolVal) el.musicVolVal.textContent = U.bn(Math.round(pct)) + '%';
    if (el.musicVolume) {
      el.musicVolume.value = String(pct);
      el.musicVolume.style.setProperty('--fill', pct.toFixed(1) + '%');
    }
    if (save) {
      try {
        if (global.localStorage) global.localStorage.setItem(MUSIC_KEY, String(pct));
      } catch (e) {
        /* চুপচাপ */
      }
    }
  }

  function updateMusicUI() {
    var has = CS.audio.hasMusic();
    if (el.musicInfo) {
      el.musicInfo.textContent = has
        ? 'মিউজিক: ' + CS.audio.getMusicName() + ' — লুপে চলবে, ভয়েসের সময় ২৫%-এ নেমে আসবে।'
        : 'মিউজিক লুপে চলবে; ভয়েস চলার সময় নিজে থেকেই ২৫%-এ নেমে আসবে (ডাকিং)।';
    }
    if (el.musicClearBtn) el.musicClearBtn.disabled = !has;
  }

  function bindMusic() {
    if (!el.musicFile) return;
    applyMusicVolume(musicStoredVolume(), false);
    el.musicVolume.addEventListener('input', function () {
      applyMusicVolume(Number(el.musicVolume.value), true);
    });
    el.musicFile.addEventListener('change', function () {
      var file = el.musicFile.files && el.musicFile.files[0];
      if (!file) return;
      CS.audio.unlock();
      CS.audio.loadMusic(file).then(
        function () {
          updateMusicUI();
          toast('মিউজিক লোড হয়েছে — এক্সপোর্টে ভয়েসের সাথে মিশে যাবে।', 'ok');
        },
        function (err) {
          toast(err.message || 'মিউজিক লোড করা যায়নি।', 'err');
        }
      );
      el.musicFile.value = '';
    });
    el.musicClearBtn.addEventListener('click', function () {
      CS.audio.removeMusic();
      updateMusicUI();
      toast('মিউজিক মুছে ফেলা হয়েছে।');
    });
    updateMusicUI();
  }

  C.updateVoiceUI = updateVoiceUI;
  C.updateMusicUI = updateMusicUI;
  C.updateFormatBadge = updateFormatBadge;
  C.updateDurationNote = updateDurationNote;
  C.applyVolume = applyVolume;
})(typeof window !== 'undefined' ? window : globalThis);
