/*!
 * exporter-webcodecs.js — WebCodecs দিয়ে H.264 MP4 এক্সপোর্ট (পরীক্ষামূলক)
 *
 * MediaRecorder রিয়েল-টাইমে রেকর্ড করে; এখানে ফ্রেম ধরে ধরে এনকোড হয়, তাই
 * দ্রুত ডিভাইসে সময় কম লাগে আর fps ঠিক থাকে।
 * mp4-muxer (MIT, js/vendor/) কনটেইনার লেখে — কোনো বিল্ড বা নেটওয়ার্ক লাগে না।
 *
 * সাপোর্ট না থাকলে `supported()` false → UI-তে বাটনই দেখায় না, MediaRecorder-ই চলে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var W = (CS.webcodecs = {});

  function has(codec) {
    return !!(global.VideoEncoder && global.VideoFrame && global.Mp4Muxer && global.Mp4Muxer.Muxer);
  }

  W.supported = function () {
    return has() && !!global.Mp4Muxer.ArrayBufferTarget;
  };

  /** নির্বাচিত রেজোলিউশন ও fps দিয়েই যাচাই — হার্ডকোড করা মাপ নয় */
  W.canEncodeAvc = function (width, height, fps) {
    if (!W.supported() || !global.VideoEncoder.isConfigSupported) return Promise.resolve(false);
    return global.VideoEncoder.isConfigSupported({
      codec: 'avc1.42001f',
      width: Math.max(2, Math.round(width || 1080)),
      height: Math.max(2, Math.round(height || 1920)),
      bitrate: CS.VIDEO_BITRATE,
      framerate: fps || CS.DEFAULT_FPS || 30
    })
      .then(function (res) {
        return !!(res && res.supported);
      })
      .catch(function () {
        return false;
      });
  };

  /** ফোন/ডেস্কটপের ডিফল্ট: AAC এনকোডার আছে কি না জেনে নেওয়া */
  function aacSupport(sampleRate, channels) {
    if (!global.AudioEncoder || !global.AudioEncoder.isConfigSupported) return Promise.resolve(false);
    return global.AudioEncoder
      .isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: sampleRate,
        numberOfChannels: channels,
        bitrate: 128000
      })
      .then(function (r) {
        return !!(r && r.supported);
      })
      .catch(function () {
        return false;
      });
  }

  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }

  /**
   * @param {Object} o { canvas, fps, duration, onProgress(t,total), onDone(result), onError(err) }
   * অডিও: ভয়েস + মিউজিক একসাথে মিশিয়ে AAC-তে যায় (তাই এক্সপোর্টেও মিউজিক শোনা যায়)।
   * @returns {{cancel:Function}}
   */
  W.exportMp4 = function (o) {
    var opts = o || {};
    var canvas = opts.canvas;
    var fps = opts.fps || CS.DEFAULT_FPS || 30;
    var duration = Math.max(0.5, opts.duration || 3);
    var total = Math.max(1, Math.round(duration * fps));
    var canceled = false;
    var progress = opts.onProgress || function () {};
    var done = opts.onDone || function () {};
    var fail = opts.onError || function () {};

    if (!W.supported()) {
      fail(new Error('এই ব্রাউজারে WebCodecs এক্সপোর্ট নেই।'));
      return { cancel: function () {} };
    }

    var width = canvas.width;
    var height = canvas.height;

    /** ব্লব → ডিকোড করা AudioBuffer (ব্যর্থ হলে null) */
    async function decodeBlob(actx, blob) {
      if (!blob) return null;
      try {
        var raw = await blob.arrayBuffer();
        return await actx.decodeAudioData(raw.slice(0));
      } catch (e) {
        return null;
      }
    }

    /**
     * ভয়েস + ব্যাকগ্রাউন্ড মিউজিক মিশিয়ে একটাই অডিও তৈরি করে।
     * ভয়েস থাকলে মিউজিক ডাকে (ভলিউমের ৩৫%-এ), না থাকলে পূর্ণ ভলিউমে লুপ।
     */
    async function prepareAudio(muxerOpts) {
      if (!CS.audio) return null;
      var voiceBlob = CS.audio.getBlob ? CS.audio.getBlob() : null;
      var musicBlob = CS.audio.getMusicBlob ? CS.audio.getMusicBlob() : null;
      if (!voiceBlob && !musicBlob) return null;
      var actx = CS.audio.ensureContext && CS.audio.ensureContext();
      if (!actx || !actx.decodeAudioData) return null;

      var voice = await decodeBlob(actx, voiceBlob);
      var music = await decodeBlob(actx, musicBlob);
      if (!voice && !music) return null;

      var sampleRate = (voice || music).sampleRate;
      var channels = Math.min(2, Math.max(voice ? voice.numberOfChannels : 1, music ? music.numberOfChannels : 1));
      var ok = await aacSupport(sampleRate, channels);
      if (!ok) return null;

      var total = Math.round(duration * sampleRate);
      if (total < 1) total = voice ? voice.length : music.length;

      var musicVol = CS.audio.getMusicVolume ? CS.audio.getMusicVolume() : 0.3;
      var musicGain = voice ? musicVol * 0.35 : musicVol;

      var chans = [];
      for (var c = 0; c < channels; c++) chans.push(new Float32Array(total));
      var i;
      if (voice) {
        for (c = 0; c < channels; c++) {
          var src = voice.getChannelData(Math.min(c, voice.numberOfChannels - 1));
          var n = Math.min(total, src.length);
          for (i = 0; i < n; i++) chans[c][i] += src[i];
        }
      }
      if (music) {
        var mLen = music.length;
        for (c = 0; c < channels; c++) {
          var ms = music.getChannelData(Math.min(c, music.numberOfChannels - 1));
          for (i = 0; i < total; i++) chans[c][i] += ms[i % mLen] * musicGain;
        }
      }
      // ক্লিপিং এড়াতে নরম সীমা
      for (c = 0; c < channels; c++) {
        var arr = chans[c];
        for (i = 0; i < total; i++) {
          var v = arr[i];
          arr[i] = v > 0.98 ? 0.98 : v < -0.98 ? -0.98 : v;
        }
      }

      muxerOpts.audio = { codec: 'aac', numberOfChannels: channels, sampleRate: sampleRate };
      return { chans: chans, channels: channels, sampleRate: sampleRate, voice: !!voice, music: !!music };
    }

    async function encodeAudioTrack(muxer, audioInfo) {
      if (!audioInfo) return false;
      var channels = audioInfo.channels;
      var sampleRate = audioInfo.sampleRate;
      var chans = audioInfo.chans;
      var encoder = new global.AudioEncoder({
        output: function (chunk, meta) {
          muxer.addAudioChunk(chunk, meta);
        },
        error: function () {}
      });
      encoder.configure({ codec: 'mp4a.40.2', sampleRate: sampleRate, numberOfChannels: channels, bitrate: 128000 });
      var frames = chans[0].length;
      var chunk = 1024;
      for (var i = 0; i < frames; i += chunk) {
        if (canceled) break;
        var n = Math.min(chunk, frames - i);
        var data = new Float32Array(n * channels);
        for (var c2 = 0; c2 < channels; c2++) data.set(chans[c2].subarray(i, i + n), c2 * n);
        var audio = new global.AudioData({
          format: 'f32-planar',
          sampleRate: sampleRate,
          numberOfFrames: n,
          numberOfChannels: channels,
          timestamp: Math.round((i / sampleRate) * 1e6),
          data: data
        });
        encoder.encode(audio);
        audio.close();
        if (encoder.encodeQueueSize > 16) await sleep(0);
      }
      try {
        await encoder.flush();
      } catch (e) {
        /* অডিও বাদ গেলেও ভিডিও ঠিক থাকবে */
      }
      encoder.close();
      return true;
    }

    async function run() {
      var muxerOpts = {
        target: new global.Mp4Muxer.ArrayBufferTarget(),
        video: { codec: 'avc', width: width, height: height, frameRate: fps },
        fastStart: 'in-memory'
      };
      var audioInfo = await prepareAudio(muxerOpts);
      var muxer = new global.Mp4Muxer.Muxer(muxerOpts);

      var cfg = {
        codec: 'avc1.42001f',
        width: width,
        height: height,
        bitrate: CS.VIDEO_BITRATE,
        framerate: fps
      };
      if (global.VideoEncoder.isConfigSupported) {
        var sup = await global.VideoEncoder.isConfigSupported(cfg);
        if (!sup || !sup.supported) throw new Error('এই ব্রাউজারে H.264 এনকোডার নেই।');
      }

      var encoder = new global.VideoEncoder({
        output: function (piece, meta) {
          muxer.addVideoChunk(piece, meta);
        },
        error: function (err) {
          fail(err || new Error('এনকোডিংয়ে সমস্যা হয়েছে।'));
        }
      });
      encoder.configure(cfg);

      for (var i = 0; i < total; i++) {
        if (canceled) break;
        CS.renderer.renderFrame(Math.min(i / fps, duration - 0.001));
        var frame = new global.VideoFrame(canvas, {
          timestamp: Math.round((i / fps) * 1e6),
          duration: Math.round(1e6 / fps)
        });
        encoder.encode(frame, { keyFrame: i % Math.max(1, fps * 2) === 0 });
        frame.close();
        if (i % 4 === 0) progress(i / fps, duration);
        if (encoder.encodeQueueSize > 6) await sleep(0);
      }

      await encoder.flush();
      encoder.close();
      if (canceled) return;

      var withAudio = false;
      try {
        withAudio = await encodeAudioTrack(muxer, audioInfo);
      } catch (e) {
        withAudio = false;
      }

      muxer.finalize();
      var blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
      done({
        blob: blob,
        url: URL.createObjectURL(blob),
        size: blob.size,
        ext: 'mp4',
        label: 'MP4 · H.264',
        fps: fps,
        frames: total,
        expectedFrames: total,
        frameRatio: 1,
        duration: duration,
        audio: withAudio,
        audioVoice: !!(audioInfo && audioInfo.voice),
        audioMusic: !!(audioInfo && audioInfo.music),
        canceled: false
      });
    }

    run().catch(function (err) {
      if (!canceled) fail(err);
    });

    return {
      cancel: function () {
        canceled = true;
      },
      isRecording: function () {
        return !canceled;
      },
      stop: function () {
        canceled = true;
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
