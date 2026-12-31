/*!
 * renderer.js — renderFrame(t): একটাই এন্ট্রি পয়েন্ট
 *
 * যা করে: দৃশ্য + ক্যামেরা, চরিত্র বসানো (বলছে স্বাভাবিক, শুনছে ৭০%),
 * আবহাওয়া, বাংলা সাবটাইটেল ঠিক নিচে, আর দৃশ্য বদলে ০.২৫ সেকেন্ডের ফেড।
 * ক্যামেরা শুধু দৃশ্য ও চরিত্রে লাগে — সাবটাইটেলে নয়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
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
    // সাইজ বদলালে দৃশ্যের স্থির উপাদান আবার বানাতে হবে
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

  function cameraFor(block, local) {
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
    return cam;
  }

  /* -------------------------------------------------------------- চরিত্র --- */

  /** কথা না বলার সময় মুখ বন্ধ, বলার সময় প্রসিডিউরাল ছন্দ (অডিও না থাকলে) */
  function proceduralMouth(local, lineLocal, seed) {
    if (lineLocal < 0.12) return U.clamp(lineLocal / 0.12, 0, 1) * 0.6;
    var s = Math.abs(Math.sin(lineLocal * 9.3 + (seed % 17) * 0.3));
    var gate = 0.55 + 0.45 * Math.abs(Math.sin(lineLocal * 3.1 + 1.1));
    return U.clamp(s * gate, 0, 1);
  }

  function castFor(block) {
    return block.cast && block.cast.length ? block.cast : null;
  }

  function drawCast(ctx, block, tAbs, local) {
    var names = castFor(block);
    if (!names) return;
    var W = state.W;
    var H = state.H;
    var hit = CS.parser.lineAt(block, tAbs);
    var speaker = hit && hit.line ? hit.line.speaker : null;
    var lineLocal = hit ? hit.local : 0;
    var audioLip = CS.audio && CS.audio.hasAudio && CS.audio.hasAudio();
    // প্রতিটি দৃশ্যের নিজের মাটির রেখা — পা কখনো পানিতে/ছাদে ভাসে না
    var groundY = H * CS.scenes.groundOf(block.scene);

    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var ch = state.chars[name] || (CS.characters.get ? CS.characters.get(name) : null);
      if (!ch) continue;
      var isSpeaking = speaker === name && !!hit;
      // উচ্চতা ফ্রেমের উচ্চতার অনুপাতে — ১৬:৯, ১:১, ৪:৫ সবখানে দৃশ্যের আসবাবের সঙ্গে একই সম্পর্ক থাকে
      // অনুপাত অনুযায়ী ফ্রেমিং: লম্বা রিলসে ছোট, স্কয়ারে বড় — সবখানে দৃশ্যের আসবাবের সাথে মেলে
      var ratio = H / W;
      var factor = block.cast.length > 1
        ? (ratio > 1.5 ? 0.315 : ratio > 1.1 ? 0.33 : 0.38)
        : (ratio > 1.5 ? 0.35 : ratio > 1.1 ? 0.37 : 0.4);
      var h = H * factor * (isSpeaking ? 1 : 0.94);
      var x = block.cast.length > 1 ? W * (i === 0 ? 0.32 : 0.68) : W * 0.5;

      var open = 0;
      if (isSpeaking) {
        open = audioLip ? CS.audio.getLipLevel() : proceduralMouth(local, lineLocal, ch.seed);
      }
      if (isSpeaking && hit && hit.local > hit.line.dur - 0.15) {
        // লাইনের শেষে মুখ ধীরে বন্ধ
        open *= U.clamp((hit.line.dur - hit.local) / 0.15, 0, 1);
      }

      CS.characters.drawCharacter(ctx, ch, {
        x: x,
        y: groundY,
        height: h,
        time: tAbs * 1.0 + i * 0.7,
        talking: isSpeaking && open > 0.05,
        mouthOpen: open,
        alpha: isSpeaking || !speaker ? 1 : 0.7
      });
    }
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
    var cam = cameraFor(block, local);
    ctx.save();
    ctx.translate(W / 2 + cam.x, H / 2 + cam.y);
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

  /* --------------------------------------------------------- সাবটাইটেল --- */

  function drawSubtitle(ctx, W, H, hit, block) {
    var line = hit.line;
    if (!line) return;
    var local = hit.local;
    // প্রথম ফ্রেমেও সাবটাইটেল দেখা যাবে — ফেড-ইন নেই, শুধু শেষে মৃদু ফেড-আউট
    var appear = 1;
    var fadeOut = U.clamp((line.dur - local) / 0.12, 0, 1);
    var alpha = Math.min(appear, fadeOut);

    // নিচে কালো গ্রেডিয়েন্ট স্ক্রিম
    var scrimTop = H * 0.63;
    ctx.save();
    var scrim = ctx.createLinearGradient(0, scrimTop, 0, H);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, scrimTop, W, H - scrimTop);
    ctx.restore();

    var fontSize = Math.min(W, H) * 0.045;
    var maxWidth = W * 0.86;
    U.setFont(ctx, fontSize, '700');
    var lines = U.wrapText(ctx, line.text, maxWidth);
    // খুব বড় সংলাপে ফন্ট ছোট করা (সর্বনিম্ন ৭০%)
    var guard = 0;
    while (lines.length > 3 && fontSize > Math.min(W, H) * 0.03 && guard < 12) {
      fontSize *= 0.94;
      U.setFont(ctx, fontSize, '700');
      lines = U.wrapText(ctx, line.text, maxWidth);
      guard++;
    }

    var lineHeight = fontSize * 1.42;
    var bottomPad = H * 0.055;
    var textBlockH = lines.length * lineHeight;
    var startY = H - bottomPad - textBlockH + lineHeight * 0.75;
    var lift = 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';

    // স্পিকারের নাম — সবুজ, সংলাপের উপরে, পেছনে হালকা কালো ফলক
    if (line.speaker) {
      var nameSize = Math.max(fontSize * 0.6, Math.min(W, H) * 0.026);
      U.setFont(ctx, nameSize, '700');
      var nameY = startY - lineHeight * 0.78 - H * 0.004;
      var nameW = ctx.measureText(line.speaker).width;
      var padX = nameSize * 0.5;
      ctx.save();
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = 'rgba(8,10,16,0.85)';
      U.rr(ctx, W / 2 - nameW / 2 - padX, nameY - nameSize * 0.82, nameW + padX * 2, nameSize * 1.5, nameSize * 0.75);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = P.green;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.lineWidth = Math.max(3, nameSize * 0.2);
      ctx.strokeText(line.speaker, W / 2, nameY);
      ctx.fillText(line.speaker, W / 2, nameY);
    }

    // মূল লেখা — সাদা, কালো আউটলাইন (ব্রাউজারের নিজের বাংলা শেপিং)
    U.setFont(ctx, fontSize, '700');
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.lineWidth = Math.max(4, fontSize * 0.18);
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i < lines.length; i++) {
      var y = startY + i * lineHeight + lift;
      ctx.strokeText(lines[i], W / 2, y);
      ctx.fillText(lines[i], W / 2, y);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------ ভিনিয়েট --- */

  function drawVignette(ctx, W, H) {
    var key = W + 'x' + H;
    if (!state.vignette || state.vignetteKey !== key) {
      var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.78);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.34)');
      state.vignette = g;
      state.vignetteKey = key;
    }
    ctx.fillStyle = state.vignette;
    ctx.fillRect(0, 0, W, H);
  }

  /* -------------------------------------------------------------- ফাঁকা --- */

  function drawEmpty(ctx, W, H) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H, '#14161f', '#242b3d');
    ctx.fillRect(0, 0, W, H);
    U.setFont(ctx, Math.round(Math.min(W, H) * 0.045), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('স্ক্রিপ্ট লিখে ভিডিও তৈরি করুন', W / 2, H / 2 - H * 0.02);
    U.setFont(ctx, Math.round(Math.min(W, H) * 0.028), '400');
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('[দৃশ্য: নদীর ঘাট] লিখে শুরু করুন', W / 2, H / 2 + H * 0.04);
  }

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
      drawEmpty(ctx, W, H);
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
        // পুরোনো দৃশ্য বাঁ দিকে সরে যায়, নতুনটা ডান থেকে ঢোকে
        ctx.save();
        ctx.translate(-W * ease, 0);
        R.drawBlock(prev, prev.start + prev.dur, 1);
        ctx.restore();
        ctx.save();
        ctx.translate(W * (1 - ease), 0);
        R.drawBlock(at.block, time, 1);
        ctx.restore();
      } else if (transition === 'wipe') {
        // নতুন দৃশ্য বাঁ দিক থেকে পর্দা সরানোর মতো ঢেকে দেয়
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
    if (hit) drawSubtitle(ctx, W, H, hit, at.block);
    drawVignette(ctx, W, H);
  };
})(typeof window !== 'undefined' ? window : globalThis);
