/*!
 * player.js — প্রিভিউ প্লেব্যাক ইঞ্জিন
 *
 * প্রতি ফ্রেমে performance.now() ভিত্তিক ডেল্টা টাইম, সর্বোচ্চ ০.১ সে ক্ল্যাম্প (§৬)।
 * ক্যানভাসে আঁকা renderer.js করে, ভয়েস চালায় audio.js — এখানে শুধু সময় আর ট্রান্সপোর্ট।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = (CS.player = {});

  var nodes = {};
  var state = {
    timeline: null,
    playing: false,
    time: 0,
    lastNow: 0,
    rafId: 0,
    lastLine: -1,
    speaking: false,
    speechLine: -1,
    speechTimer: 0
  };

  /**
   * @param opts { playBtn, timeLabel, durationLabel, scrub, onStatus(text),
   *               onLine(index, playing, line), getChar(name) }
   */
  P.init = function (opts) {
    nodes = opts || {};
    if (nodes.scrub) {
      nodes.scrub.addEventListener('input', function () {
        if (CS.ui && CS.ui.paintScrub) CS.ui.paintScrub(nodes.scrub, nodes.scrub.value, state.timeline ? state.timeline.duration : 0);
        var v = parseFloat(nodes.scrub.value) || 0;
        state.playing = false;
        if (CS.ui) CS.ui.setPlayingIcon(nodes.playBtn, false);
        CS.audio.pause();
        stopSpeech();
        P.renderAt(v);
      });
    }
  };

  P.setTimeline = function (timeline) {
    state.timeline = timeline || null;
    if (nodes.scrub && timeline) nodes.scrub.max = String(timeline.duration);
    if (timeline && state.time > timeline.duration) state.time = 0;
    P.renderAt(state.time);
  };

  P.getTimeline = function () {
    return state.timeline;
  };

  P.isPlaying = function () {
    return state.playing;
  };

  P.getTime = function () {
    return state.time;
  };

  /* ------------------------------------------------------------- সিঙ্ক --- */

  function status(text) {
    if (nodes.onStatus) nodes.onStatus(text);
  }

  function sync() {
    var dur = state.timeline ? state.timeline.duration : 0;
    if (CS.ui) CS.ui.syncTransport(nodes, state.time, dur);
  }

  function syncLine() {
    if (!state.timeline) return;
    var at = CS.parser.blockAt(state.timeline, state.time);
    var hit = at ? CS.parser.lineAt(at.block, state.time) : null;
    var index = hit ? hit.line.index : -1;
    if (index === state.lastLine) return;
    state.lastLine = index;
    if (nodes.onLine) nodes.onLine(index, state.playing, hit ? hit.line : null);
    if (state.playing && hit && hit.line) speakLine(hit.line);
    if (!state.playing) stopSpeech();
  }

  /* ------------------------------------------------------ অটো ভয়েস --- */

  /** মাইক/আপলোড অডিও নেই + অটো ভয়েস চালু → TTS নিজে বলবে */
  function autoVoiceActive() {
    if (!CS.audio || !CS.audio.autoVoiceOn || !CS.audio.autoVoiceOn()) return false;
    if (CS.audio.hasAudio && CS.audio.hasAudio()) return false;
    return !!(CS.audio.speak || CS.audio.speakCharacter);
  }

  function lineByIndex(index) {
    if (!state.timeline || index < 0) return null;
    var lines = state.timeline.lines || [];
    return lines[index] || null;
  }

  function stopSpeech() {
    state.speaking = false;
    state.speechLine = -1;
    if (state.speechTimer) {
      clearTimeout(state.speechTimer);
      state.speechTimer = 0;
    }
    if (CS.audio && CS.audio.stopSpeaking) CS.audio.stopSpeaking();
  }

  /** কথা শেষ হলে: সময় অনেক বাকি থাকলে নীরবতা কাটিয়ে এগিয়ে যাই */
  function onSpeechEnd() {
    if (!state.speaking && state.speechLine < 0) return;
    var line = lineByIndex(state.speechLine);
    state.speaking = false;
    if (state.speechTimer) {
      clearTimeout(state.speechTimer);
      state.speechTimer = 0;
    }
    if (!state.playing || !line) return;
    var end = line.start + line.dur;
    if (state.time < end - 0.9) state.time = Math.max(state.time, end - 0.05);
  }

  /** একটা লাইন চরিত্রের কণ্ঠে বলা (শুধু প্রিভিউ — এক্সপোর্টে যায় না) */
  function speakLine(line) {
    if (!line || !line.text || !autoVoiceActive()) return;
    if (state.speaking && state.speechLine === line.index) return;
    stopSpeech();
    var ch = line.speaker && nodes.getChar ? nodes.getChar(line.speaker) : null;
    var text = line.text;
    var handlers = {
      onstart: function () {
        state.speaking = true;
      },
      onend: onSpeechEnd,
      onerror: onSpeechEnd
    };
    var res = ch && CS.audio.speakCharacter
      ? CS.audio.speakCharacter(text, ch, handlers)
      : CS.audio.speak(text, handlers);
    if (!res || !res.ok) {
      state.speaking = false;
      state.speechLine = -1;
      return;
    }
    state.speaking = true;
    state.speechLine = line.index;
    // কিছু ব্রাউজারে onend আসে না — নিজে থেকে এগিয়ে যাওয়ার সুরক্ষা
    if (state.speechTimer) clearTimeout(state.speechTimer);
    state.speechTimer = setTimeout(function () {
      if (state.speaking) onSpeechEnd();
    }, Math.min(25000, (line.dur + 5) * 1000));
  }

  /** সময় সেট করে আঁকা + UI সিঙ্ক */
  P.renderAt = function (t) {
    var dur = state.timeline ? state.timeline.duration : 0;
    state.time = U.clamp(t, 0, dur);
    CS.renderer.renderFrame(state.time);
    sync();
    syncLine();
  };

  /* --------------------------------------------------------- প্লেব্যাক --- */

  function tick() {
    if (!state.playing) return;
    var now = U.now();
    var dt = Math.min(0.1, (now - state.lastNow) / 1000);
    state.lastNow = now;
    state.time += dt;

    // ভয়েস-ভিত্তিক টাইমিং: কথা শেষ হওয়ার আগে পরের লাইনে লাফ নয়
    if (state.speaking && state.timeline) {
      var holdLine = lineByIndex(state.speechLine);
      if (holdLine && state.speechLine === state.lastLine) {
        var holdEnd = holdLine.start + holdLine.dur - 0.03;
        if (state.time > holdEnd) state.time = holdEnd;
      }
    }

    var dur = state.timeline ? state.timeline.duration : 0;
    if (state.time >= dur) {
      state.time = dur;
      CS.renderer.renderFrame(Math.max(0, dur - 0.001));
      sync();
      syncLine();
      P.pause();
      status('শেষ হয়েছে');
      return;
    }
    CS.renderer.renderFrame(state.time);
    sync();
    syncLine();
    state.rafId = requestAnimationFrame(tick);
  }

  P.play = function () {
    if (state.playing) return;
    if (CS.recorder && CS.recorder.busy) return; // রেকর্ডিং চলছে, প্রিভিউ বন্ধ
    if (!state.timeline || !state.timeline.lines.length) {
      status('খালি টাইমলাইন');
      return;
    }
    if (state.time >= state.timeline.duration - 0.05) state.time = 0;
    CS.audio.unlock();
    state.playing = true;
    state.lastNow = U.now();
    if (CS.ui) CS.ui.setPlayingIcon(nodes.playBtn, true);
    status('চলছে…');
    if (CS.audio.hasAudio()) CS.audio.play(state.time);
    var startLine = lineByIndex(state.lastLine);
    if (startLine) speakLine(startLine);
    tick();
  };

  P.pause = function () {
    state.playing = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (CS.ui) CS.ui.setPlayingIcon(nodes.playBtn, false);
    CS.audio.pause();
    CS.audio.pauseMusic();
    stopSpeech();
    sync();
    syncLine();
    status('বিরতি');
  };

  P.toggle = function () {
    if (state.playing) P.pause();
    else P.play();
  };

  /** নির্দিষ্ট সময়ে যাও — চলছিল কি না সেটা মনে রাখে */
  P.seek = function (t) {
    var was = state.playing;
    state.playing = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (CS.ui) CS.ui.setPlayingIcon(nodes.playBtn, false);
    CS.audio.pause();
    stopSpeech();
    P.renderAt(t);
    if (CS.audio.hasAudio()) {
      CS.audio.seek(state.time);
      if (was) {
        state.playing = true;
        state.lastNow = U.now();
        if (CS.ui) CS.ui.setPlayingIcon(nodes.playBtn, true);
        CS.audio.play(state.time);
        tick();
      }
    } else if (was) {
      P.play();
    }
  };

  P.restart = function () {
    P.seek(0);
  };

  P.stop = function () {
    state.playing = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    CS.audio.pause();
    CS.audio.pauseMusic();
    CS.audio.seek(0);
    stopSpeech();
    if (CS.ui) CS.ui.setPlayingIcon(nodes.playBtn, false);
  };

  /** ট্যাব আবার দেখা গেলে সময় লাফ দেবে না */
  P.resyncClock = function () {
    state.lastNow = U.now();
  };
})(typeof window !== 'undefined' ? window : globalThis);
