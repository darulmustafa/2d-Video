/*!
 * controls-mic.js — মাইক রেকর্ডিং চলাকালে সেকেন্ড কাউন্টার ও লাইভ ওয়েভফর্ম
 *
 * controls.js থেকে আলাদা করা হয়েছে (ফাইল ছোট রাখতে)।
 * `CS.controls.startMicMeter()` / `CS.controls.stopMicMeter()` ব্যবহার করে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var C = CS.controls;

  var micTimer = 0;
  var micStartedAt = 0;
  var micRaf = 0;
  var micAnalyser = null;
  var micData = null;

  /* ------------------------------------------------- মাইক রেকর্ডিং ইন্ডিকেটর --- */

  C.stopMicMeter = function () {
    if (micTimer) {
      clearInterval(micTimer);
      micTimer = 0;
    }
    if (micRaf) {
      cancelAnimationFrame(micRaf);
      micRaf = 0;
    }
    micAnalyser = null;
    if (C.el.micMeter) C.el.micMeter.hidden = true;
  }

  function drawMicWave() {
    var canvas = C.el.micWave;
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

  C.startMicMeter = function () {
    if (!C.el.micMeter) return;
    C.el.micMeter.hidden = false;
    micStartedAt = U.now();
    if (C.el.micTime) C.el.micTime.textContent = '০:০০';
    if (C.el.micWave) {
      C.el.micWave.width = Math.max(80, C.el.micWave.clientWidth || 160);
    }
    micTimer = setInterval(function () {
      if (C.el.micTime) C.el.micTime.textContent = U.clock((U.now() - micStartedAt) / 1000);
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
      if (!C.el.micMeter || C.el.micMeter.hidden) return;
      drawMicWave();
      micRaf = requestAnimationFrame(loop);
    })();
  }

})(typeof window !== 'undefined' ? window : globalThis);
