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

  W.canEncodeAvc = function () {
    if (!W.supported() || !global.VideoEncoder.isConfigSupported) return Promise.resolve(false);
    return global.VideoEncoder.isConfigSupported({
      codec: 'avc1.42001f',
      width: 1080,
      height: 1920,
      bitrate: CS.VIDEO_BITRATE,
      framerate: 30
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

    async function prepareAudio(muxerOpts) {
      if (!CS.audio || !CS.audio.hasAudio || !CS.audio.hasAudio()) return null;
      var blob = CS.audio.getBlob && CS.audio.getBlob();
      if (!blob) return null;
      var actx = CS.audio.ensureContext && CS.audio.ensureContext();
      if (!actx || !actx.decodeAudioData) return null;
      var buffer;
      try {
        var raw = await blob.arrayBuffer();
        buffer = await actx.decodeAudioData(raw.slice(0));
      } catch (e) {
        return null;
      }
      var channels = Math.min(2, buffer.numberOfChannels || 1);
      var ok = await aacSupport(buffer.sampleRate, channels);
      if (!ok) return null;
      muxerOpts.audio = { codec: 'aac', numberOfChannels: channels, sampleRate: buffer.sampleRate };
      return { buffer: buffer, channels: channels };
    }

    async function encodeAudioTrack(muxer, audioInfo) {
      if (!audioInfo) return false;
      var buffer = audioInfo.buffer;
      var channels = audioInfo.channels;
      var sampleRate = buffer.sampleRate;
      var encoder = new global.AudioEncoder({
        output: function (chunk, meta) {
          muxer.addAudioChunk(chunk, meta);
        },
        error: function () {}
      });
      encoder.configure({ codec: 'mp4a.40.2', sampleRate: sampleRate, numberOfChannels: channels, bitrate: 128000 });
      var frames = buffer.length;
      var chunk = 1024;
      var chans = [];
      for (var c = 0; c < channels; c++) chans.push(buffer.getChannelData(c));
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
