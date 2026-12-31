/*!
 * renderer.js — renderFrame(t): একটাই এন্ট্রি পয়েন্ট
 *
 * যা করে: দৃশ্য + ক্যামেরা, চরিত্র বসানো (কেউ ছোট/ঝাপসা হয় না),
 * অ্যাকশন অনুযায়ী পজিশন ও হাঁটার পথ, একে অপরের দিকে মুখ ও দৃষ্টি,
 * আবহাওয়া, বাংলা সাবটাইটেল (render-subtitle.js), দৃশ্য বদলের ফেড।
 * ক্যামেরা শুধু দৃশ্য ও চরিত্রে লাগে — সাবটাইটেলে নয়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var R = (CS.renderer = {});

  var state = {
    canvas: null,
    ctx: null,
    W: 1080,
    H: 1920,
    timeline: null,
    chars: {},
    vignette: null,
    vignetteKey: ''
  };

  var TRANS = CS.TIMING.transition;
  var transition = CS.DEFAULT_TRANSITION || 'fade';

  /* --------------------------------------------------------------- সেটআপ --- */

  R.attach = function (canvas) {
    state.canvas = canvas;
    state.ctx = canvas.getContext('2d', { alpha: false });
    R.setSize(canvas.width || state.W, canvas.height || state.H);
  };

  R.setSize = function (w, h) {
    state.W = Math.max(2, Math.round(w));
    state.H = Math.max(2, Math.round(h));
    if (state.canvas) {
      state.canvas.width = state.W;
      state.canvas.height = state.H;
    }
    state.vignette = null;
    state.vignetteKey = '';
    if (CS.scenes && CS.scenes._clearCache) CS.scenes._clearCache();
    if (state.ctx && U.clearGradients) U.clearGradients(state.ctx);
  };

  R.getSize = function () {
    return { w: state.W, h: state.H };
  };

  /** টাইমলাইন + চরিত্রের ম্যাপ একবার সেট হয় (প্রতি ফ্রেমে নয়) */
  R.setTimeline = function (timeline, charMap) {
    state.timeline = timeline || null;
    state.chars = charMap || {};
  };

  /** দৃশ্য বদলের ধরন: fade | slide | wipe | cut */
  R.setTransition = function (mode) {
    transition = mode || 'fade';
  };

  R.getTransition = function () {
    return transition;
  };

  R.getTimeline = function () {
    return state.timeline;
  };

  /* ------------------------------------------------------------- ক্যামেরা --- */

  /**
   * @param {Object} block
   * @param {number} local ব্লকের ভেতরের সময়
   * @param {Object} focus { pos, action, emotion } — বক্তার জায়গা ও ভাব
   */
  function cameraFor(block, local, focus) {
    var W = state.W;
    var H = state.H;
    var dur = Math.max(0.001, block.dur);
    var p = U.clamp(local / dur, 0, 1);
    var cam = { x: 0, y: 0, z: 1 };
    if (block.camera === 'zoom') {
      cam.z = 1 + 0.12 * U.smooth(p);
    } else if (block.camera === 'pan') {
      cam.x = Math.sin((p - 0.5) * Math.PI) * W * 0.05;
      cam.z = 1.04;
    } else if (block.camera === 'shake') {
      cam.x = Math.sin(local * 37.1) * W * 0.0035 + Math.sin(local * 61.7) * W * 0.0018;
      cam.y = Math.cos(local * 43.3) * H * 0.0025;
      cam.z = 1.02;
    }

    // বক্তার দিকে হালকা স্মুথ ফোকাস-শিফট (কখনো বেশি নয়, ±৩%)
    if (focus && typeof focus.pos === 'number') {
      var pull = U.smooth(U.clamp(p * 1.6, 0, 1)) * (focus.talking ? 1 : 0.5);
      cam.x += (focus.pos - 0.5) * W * 0.06 * pull;
    }

    // অ্যাকশন/ভাব অনুযায়ী সূক্ষ্ম ক্যামেরা রিঅ্যাকশন
    if (focus) {
      if (focus.action === 'run') {
        cam.x += Math.sin(local * 42) * W * 0.0022;
        cam.z += 0.01 * Math.abs(Math.sin(local * 9));
      } else if (focus.emotion === 'angry') {
        cam.x += Math.sin(local * 26) * W * 0.0016;
      } else if (focus.emotion === 'surprised') {
        cam.z += 0.012 * Math.sin(Math.PI * U.clamp(local / 0.5, 0, 1));
      } else if (focus.action === 'jump') {
        cam.y -= Math.abs(Math.sin(local * 6)) * H * 0.004;
      }
    }
    return cam;
  }

  /* -------------------------------------------------------------- চরিত্র --- */

  /** কথা না বলার সময় মুখ বন্ধ, বলার সময় ছন্দ (TTS/অডিও না থাকলে) */
  function proceduralMouth(lineLocal, seed) {
    if (lineLocal < 0.12) return U.clamp(lineLocal / 0.12, 0, 1) * 0.6;
    var s = Math.abs(Math.sin(lineLocal * 9.3 + (seed % 17) * 0.3));
    var gate = 0.55 + 0.45 * Math.abs(Math.sin(lineLocal * 3.1 + 1.1));
    return U.clamp(s * gate, 0, 1);
  }

  /** ওই সময়ে এই চরিত্রের সর্বশেষ লাইন (অ্যাকশন/ইমোশন মনে রাখতে) */
  function lineFor(block, name, t) {
    var found = null;
    for (var i = 0; i < block.lines.length; i++) {
      var l = block.lines[i];
      if (l.speaker !== name) continue;
      if (l.start <= t + 1e-6) found = l;
      else break;
    }
    return found;
  }

  /** আগের ব্লকে এই চরিত্র কোথায় ছিল (হাঁটার শুরু বিন্দু) */
  function prevPos(timeline, block, name) {
    if (!timeline || !block) return null;
    for (var i = block.index - 1; i >= 0; i--) {
      var b = timeline.blocks[i];
      for (var j = 0; j < (b.layout || []).length; j++) {
        if (b.layout[j].name === name) return b.layout[j].pos;
      }
    }
    return null;
  }

  /**
   * অ্যাকশন অনুযায়ী চরিত্রের x (০–১)। walk/run/enter/exit-এ easing সহ নড়ে।
   * একই ফর্মুলা প্রতি ফ্রেমে — তাই প্রিভিউ আর এক্সপোর্ট হুবহু এক।
   */
  function slotX(slot, action, local, dur, startPos) {
    var target = slot.pos;
    var p = U.clamp(local / Math.max(0.2, dur), 0, 1);
    if (action === 'enter') {
      var fromLeft = target < 0.5;
      var from = fromLeft ? -0.18 : 1.18;
      return U.lerp(from, target, U.easeOut(U.clamp(local / 1.1, 0, 1)));
    }
    if (action === 'exit') {
      var outLeft = target < 0.5;
      var to = outLeft ? -0.2 : 1.2;
      return U.lerp(target, to, U.easeIn(U.clamp((local - (dur - 2)) / 1.6, 0, 1)));
    }
    if (action === 'walk' || action === 'run') {
      var fromWalk = startPos == null ? target : startPos;
      return U.lerp(fromWalk, target, U.easeInOut(p));
    }
    return target;
  }

  function drawCast(ctx, block, tAbs, local) {
    var timeline = state.timeline;
    var layout = block.layout && block.layout.length ? block.layout : CS.parser.layoutCast(block.cast);
    if (!layout || !layout.length) return;
    var W = state.W;
    var H = state.H;
    var hit = CS.parser.lineAt(block, tAbs);
    var speaker = hit && hit.line ? hit.line.speaker : null;
    var lineLocal = hit ? hit.local : 0;
    var line = hit ? hit.line : null;
    var audioLip = CS.audio && CS.audio.hasAudio && CS.audio.hasAudio();
    var ttsLevel = CS.audio && CS.audio.getSpeechLevel ? CS.audio.getSpeechLevel() : 0;
    // প্রতিটি দৃশ্যের নিজের মাটির রেখা — পা কখনো পানিতে/ছাদে ভাসে না
    var groundY = H * CS.scenes.groundOf(block.scene);

    var ratio = H / W;
    var n = layout.length;
    var base = n > 1 ? (ratio > 1.5 ? 0.315 : ratio > 1.1 ? 0.33 : 0.38) : (ratio > 1.5 ? 0.36 : ratio > 1.1 ? 0.38 : 0.41);
    var sizeK = n <= 2 ? 1 : n === 3 ? 0.95 : 0.86;
    if (block.camera === 'zoom') sizeK *= 1.02;

    for (var i = 0; i < n; i++) {
      var slot = layout[i];
      var ch = state.chars[slot.name] || (CS.characters.get ? CS.characters.get(slot.name) : null);
      if (!ch) continue;

      var mine = lineFor(block, slot.name, tAbs) || line;
      var action = mine ? mine.action || 'idle' : 'idle';
      var emotion = mine ? mine.emotion || 'neutral' : 'neutral';
      var isSpeaking = speaker === slot.name && !!hit;
      if (!isSpeaking && action !== 'walk' && action !== 'run' && action !== 'enter' && action !== 'exit') {
        action = action === 'sit' ? 'sit' : 'idle';
      }
      var lineStart = mine ? mine.start : block.start;
      var lineDur = mine ? mine.dur : block.dur;
      var actLocal = Math.max(0, tAbs - lineStart);

      var targetPos = slot.pos;
      if (isSpeaking && mine && mine.direction && mine.direction !== 'center') {
        targetPos = CS.parser.posForDirection(mine.direction);
      }
      var posX = slotX({ pos: targetPos }, action, actLocal, lineDur, prevPos(timeline, block, slot.name));

      // অন্য চরিত্রের দিকে মুখ ও দৃষ্টি
      var nearest = null;
      var bestD = 9;
      for (var j = 0; j < n; j++) {
        if (j === i) continue;
        var d = Math.abs(layout[j].pos - slot.pos);
        if (d < bestD) {
          bestD = d;
          nearest = layout[j];
        }
      }
      var gaze = nearest ? U.clamp((nearest.pos - posX) * 4, -1, 1) : 0;
      var flip = slot.flip;
      if (action === 'walk' || action === 'run' || action === 'enter' || action === 'exit') {
        var moving = posX - (prevPos(timeline, block, slot.name) == null ? posX : prevPos(timeline, block, slot.name));
        if (action === 'enter') moving = posX > 0 ? 1 : -1;
        if (action === 'exit') moving = posX < slot.pos ? -1 : 1;
        flip = moving < -0.001;
      }

      var h = H * base * sizeK;
      var x = W * posX;

      var open = 0;
      if (isSpeaking) {
        if (audioLip) open = CS.audio.getLipLevel();
        else if (ttsLevel > 0.02) open = U.clamp(ttsLevel * 1.15, 0, 1);
        else open = proceduralMouth(lineLocal, ch.seed);
      }
      if (isSpeaking && hit && hit.local > hit.line.dur - 0.15) {
        open *= U.clamp((hit.line.dur - hit.local) / 0.15, 0, 1);
      }

      if (isSpeaking) {
        CS.characters.drawSpeakerGlow(ctx, ch, { x: x, y: groundY, height: h, alpha: 0.9 });
      }

      CS.characters.drawCharacter(ctx, ch, {
        x: x,
        y: groundY,
        height: h,
        time: tAbs + i * 0.7,
        talking: isSpeaking && open > 0.05,
        mouthOpen: open,
        alpha: 1,
        flip: flip,
        action: action,
        progress: lineDur ? U.clamp(actLocal / lineDur, 0, 1) : 0,
        emotion: isSpeaking ? emotion : mine ? emotion : 'neutral',
        gaze: gaze
      });
    }
  }

  /** ব্লকের বক্তা/ভাব — ক্যামেরা আর সাবটাইটেল দুটোই ব্যবহার করে */
  function focusFor(block, tAbs) {
    var hit = CS.parser.lineAt(block, tAbs);
    var speaker = hit && hit.line ? hit.line.speaker : null;
    var layout = block.layout || [];
    var pos = 0.5;
    for (var i = 0; i < layout.length; i++) {
      if (layout[i].name === speaker) pos = layout[i].pos;
    }
    return {
      pos: pos,
      talking: !!speaker,
      action: hit && hit.line ? hit.line.action : 'idle',
      emotion: hit && hit.line ? hit.line.emotion : 'neutral'
    };
  }

  /* --------------------------------------------------------------- ব্লক --- */

  R.drawBlock = function (block, tAbs, alpha) {
    var ctx = state.ctx;
    var W = state.W;
    var H = state.H;
    var local = Math.max(0, tAbs - block.start);

    ctx.save();
    ctx.globalAlpha = U.clamp(alpha, 0, 1);

    // ক্যামেরা: দৃশ্য + চরিত্রে লাগে, সাবটাইটেলে নয়
    var cam = cameraFor(block, local, focusFor(block, tAbs));
    ctx.save();
    // পুরো পিক্সেলে সরানো হয় — ক্যাশ করা দৃশ্য-স্তর আর সরাসরি আঁকা হুবহু এক থাকে
    ctx.translate(Math.round(W / 2 + cam.x), Math.round(H / 2 + cam.y));
    ctx.scale(cam.z, cam.z);
    ctx.translate(-W / 2, -H / 2);

    var drawScene = (CS.scenes.registry && CS.scenes.registry[block.scene]) || (CS.scenes.registry && CS.scenes.registry.river);
    if (drawScene) drawScene(ctx, W, H, local);
    drawCast(ctx, block, tAbs, local);
    ctx.restore();

    // আবহাওয়া স্ক্রিন-স্পেসে (বৃষ্টি পুরো ফ্রেম জুড়ে)
    if (CS.scenes.drawWeather) CS.scenes.drawWeather(ctx, W, H, block.weather, local);

    ctx.restore();
  };

  /* -------------------------------------------------------------- আঁকা --- */

  /** t সেকেন্ডে পুরো ফ্রেম — প্রিভিউ আর এক্সপোর্ট দুই জায়গায় একই ফাংশন */
  R.renderFrame = function (t) {
    var ctx = state.ctx;
    if (!ctx) return;
    var W = state.W;
    var H = state.H;
    var tl = state.timeline;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;

    if (!tl || !tl.blocks.length) {
      CS.renderBackdrop.empty(ctx, W, H);
      return;
    }

    var time = U.clamp(t, 0, Math.max(0, tl.duration - 0.0001));
    var at = CS.parser.blockAt(tl, time);

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    if (at.local < TRANS && at.index > 0 && transition !== 'cut') {
      var prev = tl.blocks[at.index - 1];
      var p = U.clamp(at.local / TRANS, 0, 1);
      var ease = p * p * (3 - 2 * p);
      if (transition === 'slide') {
        ctx.save();
        ctx.translate(-W * ease, 0);
        R.drawBlock(prev, prev.start + prev.dur, 1);
        ctx.restore();
        ctx.save();
        ctx.translate(W * (1 - ease), 0);
        R.drawBlock(at.block, time, 1);
        ctx.restore();
      } else if (transition === 'wipe') {
        R.drawBlock(prev, prev.start + prev.dur, 1);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W * ease, H);
        ctx.clip();
        R.drawBlock(at.block, time, 1);
        ctx.restore();
      } else {
        R.drawBlock(prev, prev.start + prev.dur, 1);
        R.drawBlock(at.block, time, ease);
      }
    } else {
      R.drawBlock(at.block, time, 1);
    }

    var hit = CS.parser.lineAt(at.block, time);
    if (hit && CS.renderSubtitle && CS.renderSubtitle.draw) CS.renderSubtitle.draw(ctx, W, H, hit, at.block);
    CS.renderBackdrop.vignette(ctx, W, H);
  };
})(typeof window !== 'undefined' ? window : globalThis);
