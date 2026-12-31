/*!
 * recorder.js — MediaRecorder দিয়ে ভিডিও এক্সপোর্ট
 *
 * canvas.captureStream(fps) + (ভয়েস থাকলে) AudioContext-এর MediaStreamDestination ট্র্যাক
 * → MediaRecorder → ব্লব → ডাউনলোড।
 * MIME অগ্রাধিকার: MP4 (H.264+AAC) → MP4 → WebM VP9 → WebM VP8 → WebM।
 * রেকর্ডিং রিয়েল-টাইম — ভিডিও যত লম্বা, তত সময় লাগে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var REC = (CS.recorder = {});

  var supportCache = null;
  REC.busy = false;
  REC.useWebCodecs = false; // চেকবক্স দিয়ে চালু হয় (পরীক্ষামূলক H.264 পথ) // রেকর্ডিং চলার সময় প্রিভিউ প্লেব্যাক বন্ধ রাখতে

  function isTypeSupported(mime) {
    if (typeof global.MediaRecorder === 'undefined') return false;
    if (typeof MediaRecorder.isTypeSupported !== 'function') return false;
    return MediaRecorder.isTypeSupported(mime);
  }

  /** কোন ফরম্যাটে রেকর্ড হবে — হেডারের ব্যাজে দেখানো হয় */
  REC.pickFormat = function () {
    if (supportCache) return supportCache;
    var list = CS.MIME_CANDIDATES;
    for (var i = 0; i < list.length; i++) {
      if (isTypeSupported(list[i].mime)) {
        supportCache = {
          mime: list[i].mime,
          ext: list[i].ext,
          label: list[i].label,
          mp4: list[i].ext === 'mp4'
        };
        return supportCache;
      }
    }
    supportCache = {
      mime: '',
      ext: 'webm',
      label: 'ব্রাউজার ডিফল্ট',
      mp4: false
    };
    return supportCache;
  };

  REC.isSupported = function () {
    return typeof global.MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
  };

  /** mimeType থেকে আসল কোডেকের নাম — বানিয়ে বলা নয়, যা সত্যিই রেকর্ড হবে */
  REC.codecOf = function (mime) {
    var m = String(mime || '').toLowerCase();
    if (/avc1|h\.?264/.test(m)) return 'H.264';
    if (/hev1|hvc1|h\.?265/.test(m)) return 'H.265';
    if (/vp9|vp09/.test(m)) return 'VP9';
    if (/vp8|vp0?8/.test(m)) return 'VP8';
    if (/av01/.test(m)) return 'AV1';
    return '';
  };

  /** UI-তে দেখানোর জন্য বাংলা বার্তা (হেডারে ছোট, টুলটিপে বিস্তারিত) */
  REC.describe = function () {
    if (!REC.isSupported()) {
      return {
        ok: false,
        mp4: false,
        text: 'রেকর্ডিং নেই',
        detail: 'এই ব্রাউজারে ভিডিও রেকর্ডিং নেই। Chrome/Edge (ডেস্কটপ বা অ্যান্ড্রয়েড) ব্যবহার করুন।'
      };
    }
    var f = REC.pickFormat();
    var codec = REC.codecOf(f.mime);
    var container = f.mp4 ? 'MP4' : 'WebM';
    var text = container + ' ✓ ' + (codec || 'ডিফল্ট');
    var detail;
    if (f.mp4) {
      detail = 'ডাউনলোড হবে .mp4 ফাইল — ভিডিও ' + (codec || 'H.264') + '।' + (f.mime ? ' (' + f.mime + ')' : '');
    } else {
      detail =
        'এই ব্রাউজারে MP4 রেকর্ডিং নেই, তাই .webm ফাইল ডাউনলোড হবে (ভিডিও ' +
        (codec || 'VP8/VP9') +
        ')। ইউটিউব WebM নেয়; MP4 চাইলে dukto/ffmpeg দিয়ে রূপান্তর করা যায়।';
    }
    return { ok: true, mp4: !!f.mp4, codec: codec || 'ডিফল্ট', text: text, detail: detail };
  };

  /**
   * @param {Object} opts
   *   canvas, fps, duration (সেকেন্ড), onProgress(t), onDone({blob,url,size,ext}), onError(err)
   * @returns {{stop:Function, cancel:Function, isRecording:Function}}
   */
  REC.start = function (opts) {
    var o = opts || {};
    var canvas = o.canvas;
    if (!canvas) throw new Error('ক্যানভাস পাওয়া যায়নি।');
    if (!REC.isSupported()) throw new Error('এই ব্রাউজারে ভিডিও রেকর্ডিং সমর্থিত নয়। ব্যবহার করুন Chrome বা Edge।');

    REC.busy = true;
    var fps = o.fps || CS.DEFAULT_FPS;

    // WebCodecs পথ: বেছে নেওয়া থাকলে আর সাপোর্ট থাকলে সেটাই
    if (REC.useWebCodecs && CS.webcodecs && CS.webcodecs.supported()) {
      var wc = CS.webcodecs.exportMp4({
        canvas: canvas,
        fps: fps,
        duration: Math.max(0.5, o.duration || 3),
        onProgress: function (t, total) {
          if (o.onProgress) o.onProgress(t, total);
        },
        onDone: function (result) {
          REC.busy = false;
          if (CS.audio) {
            CS.audio.pause();
            CS.audio.seek(0);
            CS.audio.pauseMusic();
          }
          if (o.onDone) o.onDone(result);
        },
        onError: function (err) {
          REC.busy = false;
          if (o.onError) o.onError(err);
        }
      });
      return {
        isRecording: function () {
          return wc.isRecording();
        },
        stop: function () {
          wc.stop();
        },
        cancel: function () {
          wc.cancel();
        }
      };
    }

    var duration = Math.max(0.5, o.duration || 3);
    var totalFrames = Math.max(1, Math.round(duration * fps));
    var format = REC.pickFormat();
    // ম্যানুয়াল ফ্রেম ক্যাপচার সম্ভব হলে ঠিক fps-এ ছবি ধরা যায় (ড্রপ কমে)
    var stream = canvas.captureStream(0);
    var videoTrack = typeof stream.getVideoTracks === 'function' ? stream.getVideoTracks()[0] || null : null;
    var manual = !!(videoTrack && typeof videoTrack.requestFrame === 'function');
    if (!manual) {
      stream = canvas.captureStream(fps);
      videoTrack = null;
    }
    var audioTrack = null;

    if (CS.audio && CS.audio.hasAudio && CS.audio.hasAudio()) {
      var audioStream = CS.audio.getStream();
      if (audioStream && audioStream.getAudioTracks().length) {
        audioTrack = audioStream.getAudioTracks()[0];
        stream.addTrack(audioTrack);
      }
    }

    var recorder = null;
    var chunks = [];
    var startTime = 0;
    var frameIndex = 0;
    var stopped = false;
    var canceled = false;
    var rafId = 0;
    var doneCallback = o.onDone || function () {};
    var errorCallback = o.onError || function () {};
    var progressCallback = o.onProgress || function () {};

    function cleanup() {
      REC.busy = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (CS.audio) {
        CS.audio.pause();
        CS.audio.seek(0);
        CS.audio.pauseMusic();
        CS.audio.stopSpeaking();
      }
      stream.getTracks().forEach(function (track) {
        if (track !== audioTrack) track.stop();
      });
    }

    function finish() {
      if (stopped) return;
      stopped = true;
      try {
        recorder.stop();
      } catch (e) {
        cleanup();
        errorCallback(new Error('রেকর্ডিং থামানো যায়নি।'));
      }
    }

    function loop() {
      if (stopped) return;
      var elapsed = (U.now() - startTime) / 1000;
      // নির্দিষ্ট টাইমস্ট্যাম্পে ফ্রেম: t = index / fps (ওয়াল-ক্লকের ওপর ভরসা নয়)
      var target = Math.min(Math.floor(elapsed * fps), totalFrames - 1);
      while (frameIndex <= target && !stopped) {
        CS.renderer.renderFrame(Math.min(frameIndex / fps, duration - 0.001));
        if (manual && videoTrack) videoTrack.requestFrame();
        frameIndex++;
      }
      progressCallback(Math.min(elapsed, duration), duration);
      if (elapsed >= duration) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(loop);
    }

    function begin() {
      try {
        recorder = new MediaRecorder(stream, {
          mimeType: format.mime || undefined,
          videoBitsPerSecond: CS.VIDEO_BITRATE,
          audioBitsPerSecond: CS.AUDIO_BITRATE
        });
      } catch (err) {
        // কোনো একটা ফরম্যাটে না হলে পরেরটায় চেষ্টা
        var fallback = CS.MIME_CANDIDATES.filter(function (c) {
          return c.mime !== format.mime && isTypeSupported(c.mime);
        })[0];
        if (fallback) {
          try {
            recorder = new MediaRecorder(stream, {
              mimeType: fallback.mime,
              videoBitsPerSecond: CS.VIDEO_BITRATE
            });
            format = { mime: fallback.mime, ext: fallback.ext, label: fallback.label, mp4: fallback.ext === 'mp4' };
          } catch (err2) {
            cleanup();
            errorCallback(new Error('এই ব্রাউজারে ভিডিও রেকর্ডিং চালু করা যায়নি।'));
            return;
          }
        } else {
          cleanup();
          errorCallback(new Error('এই ব্রাউজারে ভিডিও রেকর্ডিং চালু করা যায়নি।'));
          return;
        }
      }

      recorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size) chunks.push(ev.data);
      };
      recorder.onerror = function (ev) {
        cleanup();
        errorCallback((ev && ev.error) || new Error('রেকর্ডিংয়ে সমস্যা হয়েছে।'));
      };
      recorder.onstop = function () {
        cleanup();
        REC.busy = false;
        if (canceled) {
          doneCallback({ canceled: true });
          return;
        }
        var type = format.mime || 'video/webm';
        var blob = new Blob(chunks, { type: type });
        var url = URL.createObjectURL(blob);
        var missing = Math.max(0, totalFrames - frameIndex);
        var kept = totalFrames ? 1 - missing / totalFrames : 1;
        doneCallback({
          blob: blob,
          url: url,
          size: blob.size,
          ext: format.ext,
          label: format.label,
          fps: fps,
          frames: frameIndex,
          expectedFrames: totalFrames,
          frameRatio: kept,
          manualFrames: manual,
          duration: duration,
          audio: !!(CS.audio && CS.audio.hasAudio && CS.audio.hasAudio()) || !!(CS.audio && CS.audio.hasMusic && CS.audio.hasMusic()),
          canceled: false
        });
      };

      // ০ থেকে রেকর্ডিং শুরু — প্রথম ফ্রেম হুবহু t=০
      CS.renderer.renderFrame(0);
      if (manual && videoTrack) videoTrack.requestFrame();
      frameIndex = 1;
      recorder.start(200);
      startTime = U.now();

      // ভয়েস থাকলে একই সময়ে শুরু (ভিডিওর সাথে সিঙ্ক)
      if (CS.audio) {
        if (audioTrack) {
          CS.audio.seek(0);
          CS.audio.play(0);
        } else if (CS.audio.hasMusic && CS.audio.hasMusic()) {
          // ভয়েস নেই, শুধু মিউজিক — তাও ভিডিওর সাথে শুরু হবে
          CS.audio.playMusic(0);
        }
      }

      rafId = requestAnimationFrame(loop);
    }

    begin();

    return {
      isRecording: function () {
        return !stopped;
      },
      /** সময়ের আগেই থামিয়ে যা রেকর্ড হয়েছে তা রাখা */
      stop: function () {
        if (stopped) return;
        CS.renderer.renderFrame((U.now() - startTime) / 1000);
        finish();
      },
      /** বাতিল — ফাইল তৈরি হবে না */
      cancel: function () {
        canceled = true;
        chunks = [];
        finish();
      }
    };
  };

  /** ফাইলের নাম: cartoon-studio-2026-12-31-1530.mp4 */
  REC.fileName = function (ext) {
    return 'cartoon-studio-' + U.stamp() + '.' + (ext || 'webm');
  };

  /** ডাউনলোড — সময়ের ছাপ দেওয়া নামে */
  REC.download = function (result) {
    if (!result || !result.blob) return;
    var name = REC.fileName(result.ext);
    U.download(result.blob, name);
    return name;
  };
})(typeof window !== 'undefined' ? window : globalThis);
