/*!
 * controls.js — ভয়েস প্যানেল ও রেকর্ডিং প্যানেলের বাইন্ডিং
 * app.js থেকে সরানো হয়েছে যাতে দুটো ফাইলই ছোট ও পড়ার মতো থাকে।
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
    bindVoice();
    bindRecording();
    updateVoiceUI();
    updateFormatBadge();
  };

  /* -------------------------------------------------------------- রেকর্ডিং --- */

  function updateFormatBadge() {
    var info = CS.recorder.describe();
    el.formatBadge.textContent = info.text;
    el.formatBadge.className = 'badge ' + (info.mp4 ? '' : 'warn');
    el.formatBadge.title = info.detail;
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
    el.downloadLink.textContent = '⬇️ ডাউনলোড (' + ext.toUpperCase() + ' · ' + U.bytesBn(result.size) + ')';
    el.downloadLink.hidden = false;
    el.recordStatus.textContent = 'তৈরি হয়েছে · ' + U.bytesBn(result.size);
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
    el.recordBtn.addEventListener('click', startRecording);
    el.recordStopBtn.addEventListener('click', function () {
      if (recording) recording.stop();
    });
  }

  /* ----------------------------------------------------------------- ভয়েস --- */

  function updateVoiceUI() {
    var has = CS.audio.hasAudio();
    el.voiceState.textContent = has ? 'ভয়েস: ' + CS.audio.getName() : 'ভয়েস নেই';
    el.voiceClearBtn.disabled = !has;
    var d = CS.audio.getDuration();
    el.voiceInfo.textContent = has
      ? 'ভয়েস লোড হয়েছে' + (d ? ' (' + U.secondsBn(d) + ')' : '') + '। ঠোঁট এখন অডিওর সাথে নড়বে।'
      : 'ভয়েস দিলে ঠোঁট অডিওর সাথে নড়বে। ভয়েস ভিডিওর চেয়ে ছোট হলে শেষে নীরব থাকবে, বড় হলে কেটে যাবে।';
  }

  function bindVoice() {
    el.micBtn.addEventListener('click', function () {
      if (micRecording) return;
      CS.audio.unlock();
      CS.audio.startMic().then(
        function () {
          micRecording = true;
          el.micBtn.disabled = true;
          el.micStopBtn.disabled = false;
          el.voiceState.textContent = 'রেকর্ডিং চলছে…';
          toast('রেকর্ডিং চলছে — বলা শেষ হলে "থামান" চাপুন।');
        },
        function (err) {
          toast(err.message || 'মাইক চালু করা যায়নি।', 'err');
        }
      );
    });

    el.micStopBtn.addEventListener('click', function () {
      if (!micRecording) return;
      el.micStopBtn.disabled = true;
      CS.audio
        .stopMic()
        .then(function (blob) {
          micRecording = false;
          el.micBtn.disabled = false;
          return CS.audio.loadBlob(blob, 'মাইক রেকর্ডিং');
        })
        .then(function (info) {
          updateVoiceUI();
          toast('ভয়েস রেকর্ড হয়েছে (' + U.secondsBn(info.duration) + ')', 'ok');
        })
        .catch(function (err) {
          micRecording = false;
          el.micBtn.disabled = false;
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

    el.ttsBtn.addEventListener('click', function () {
      if (!CS.audio.ttsSupported()) {
        toast('এই ব্রাউজারে TTS নেই।', 'err');
        return;
      }
      var sample = 'আসসালামু আলাইকুম, এটি শুধু প্রিভিউ।';
      var timeline = ctx.getTimeline ? ctx.getTimeline() : null;
      if (timeline && timeline.lines.length) {
        var spoken = timeline.lines.filter(function (l) {
          return !l.narration;
        })[0];
        if (spoken) sample = spoken.text;
      }
      CS.audio.speakPreview(sample);
      toast('TTS প্রিভিউ বাজছে — এক্সপোর্ট করা ভিডিওতে এই ভয়েস আসবে না।');
    });

    el.voiceClearBtn.addEventListener('click', function () {
      CS.audio.removeVoice();
      updateVoiceUI();
      toast('ভয়েস মুছে ফেলা হয়েছে।');
    });
  }

  C.updateVoiceUI = updateVoiceUI;
  C.updateFormatBadge = updateFormatBadge;
})(typeof window !== 'undefined' ? window : globalThis);
