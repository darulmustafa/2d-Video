/*!
 * characters.js — প্যারামেট্রিক চরিত্র
 *
 * ৪টি জিনিস দিয়ে অসীম চরিত্র: গায়ের রং, চুলের রং, জামার রং, ধরন (ছেলে/মেয়ে/বয়স্ক/দাড়িওয়ালা)।
 * চেহারা নামের হ্যাশ থেকে নির্ধারিত হয় — একই নামে সবসময় একই চেহারা,
 * তাই প্রিভিউ আর এক্সপোর্ট হুবহু এক।
 *
 * অঙ্গপ্রত্যঙ্গ: characters-body.js (CS.charBody), মুখ: characters-draw.js (CS.charDraw)।
 * এখানে: ধরন অনুমান, রং নির্বাচন, পোজ মিলিয়ে পুরো চরিত্র আঁকা, কণ্ঠের বৈশিষ্ট্য।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var C = (CS.characters = {});

  /* ------------------------------------------------------------ ধরন অনুমান --- */

  function containsAny(name, list) {
    var n = String(name || '');
    for (var i = 0; i < list.length; i++) {
      if (n.indexOf(list[i]) !== -1) return true;
    }
    return false;
  }

  /** নাম দেখে ধরন: বয়স্ক → দাড়িওয়ালা → মেয়ে → ছেলে */
  C.guessStyle = function (name) {
    var hints = CS.NAME_HINTS;
    if (containsAny(name, hints.old)) return 'old';
    if (containsAny(name, hints.bearded)) return 'bearded';
    if (containsAny(name, hints.girl)) return 'girl';
    return 'boy';
  };

  /** নামের হ্যাশ থেকে ৩টি রং — প্রতিটা চরিত্রের জন্য আলাদা */
  function colorsFromName(name, styleKey) {
    var rnd = U.rng(U.hash(name) ^ 0x9e3779b9);
    var skins = ['#f7d3ae', '#f1c69b', '#e8bd92', '#d9a878', '#c88f63', '#a9714b'];
    var hairs = ['#221812', '#2e2118', '#3b2a1d', '#14100e', '#4a2c1a', '#5b3423'];
    var dresses = ['#3b82f6', '#e0568c', '#16a34a', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ef4444', '#14b8a6'];
    return {
      skin: styleKey === 'old' ? skins[1] : rnd.pick(skins),
      hair: styleKey === 'old' ? '#d9d9d9' : rnd.pick(hairs),
      dress: rnd.pick(dresses)
    };
  }

  /** নাম + ব্যবহারকারীর বাছাই মিলিয়ে পূর্ণ চরিত্র */
  C.get = function (name, override) {
    var clean = String(name == null ? '' : name).trim() || 'চরিত্র';
    var styleKey = (override && override.style) || C.guessStyle(clean);
    if (!CS.STYLES[styleKey]) styleKey = 'boy';
    var defaults = colorsFromName(clean, styleKey);
    var style = CS.STYLES[styleKey];
    return {
      name: clean,
      style: styleKey,
      skin: (override && override.skin) || defaults.skin,
      hair: (override && override.hair) || defaults.hair,
      dress: (override && override.dress) || defaults.dress,
      height: style.height,
      hairStyle: style.hairStyle,
      glasses: !!style.glasses,
      seed: U.hash(clean)
    };
  };

  /** সব চরিত্রের ম্যাপ — স্ক্রিপ্ট বদলালে একবার, প্রতি ফ্রেমে নয় */
  C.buildMap = function (names, overrides) {
    var map = {};
    (names || []).forEach(function (name) {
      map[name] = C.get(name, overrides && overrides[name]);
    });
    return map;
  };

  /* --------------------------------------------------- কণ্ঠের পিচ ও গতি --- */

  /**
   * ধরন অনুযায়ী TTS পিচ/গতির গুণিতক, সাথে নামের হ্যাশ থেকে সামান্য ভিন্নতা।
   * ব্যবহারকারীর বেস পিচ/গতি এর উপর গুণ হয়ে প্রয়োগ হয় (audio-tts.js)।
   */
  C.voiceParams = function (ch) {
    if (!ch) return { pitch: 1, rate: 1 };
    var base = (CS.TTS_STYLE && CS.TTS_STYLE[ch.style]) || { pitch: 1, rate: 1 };
    var jitter = ((ch.seed % 13) - 6) * 0.012; // ±০.০৭২
    return {
      pitch: U.clamp(base.pitch + jitter, 0.5, 1.9),
      rate: U.clamp(base.rate + jitter * 0.5, 0.6, 1.5)
    };
  };

  /* ---------------------------------------------------------------- আঁকা --- */

  /**
   * ch — C.get() এর ফল
   * opts — { x, y, height, time, talking, mouthOpen, alpha, flip,
   *          action, progress, emotion, gaze }
   * x, y হলো পায়ের মাঝখান ও মাটির রেখা।
   */
  C.drawCharacter = function (ctx, ch, opts) {
    var D = CS.charDraw;
    var B = CS.charBody;
    if (!ch || !D || !B) return;
    var o = opts || {};
    var height = o.height || 700;
    var time = o.time || 0;
    var talking = !!o.talking;
    var open = U.clamp(o.mouthOpen == null ? 0 : o.mouthOpen, 0, 1);
    var alpha = o.alpha == null ? 1 : o.alpha;
    var emotion = o.emotion || 'neutral';
    var action = o.action || 'idle';
    var gaze = o.gaze == null ? 0 : o.gaze;
    var scale = height / D.H;

    var pose = B.pose(ch, {
      action: action,
      progress: o.progress,
      time: time,
      talking: talking,
      emotion: emotion
    });

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(o.x || 0, o.y || 0);

    // ছায়া সবসময় মাটিতে (শরীর দোলে না)
    ctx.save();
    ctx.scale(scale, scale);
    B.shadow(ctx, pose);
    B.dust(ctx, pose, time);
    ctx.restore();

    if (o.flip) ctx.scale(-1, 1);
    ctx.scale(scale, scale);

    // শরীর ও মাথা একসাথে দোলে/নামে
    ctx.translate(0, pose.lift - pose.bob + pose.sit * 128 - pose.jumpPx);

    D.hairBack(ctx, ch);
    B.legs(ctx, ch, pose);
    B.torso(ctx, ch, pose);
    B.arms(ctx, ch, pose);
    B.neck(ctx, ch);

    // মাথা ও মুখ
    ctx.save();
    ctx.translate(0, pose.headY || 0);
    if (pose.headTilt) {
      ctx.translate(0, D.HEAD_Y);
      ctx.rotate(pose.headTilt);
      ctx.translate(0, -D.HEAD_Y);
    }
    D.head(ctx, ch);
    D.hairFront(ctx, ch);
    D.eyes(ctx, ch, time, talking, emotion, gaze);
    D.brows(ctx, ch, talking, emotion);
    D.nose(ctx, ch);
    D.beard(ctx, ch);
    D.mouth(ctx, talking ? D.mouthLevel(open || 0.35) : D.mouthLevel(open), talking, time, emotion);
    D.glasses(ctx, ch);
    D.blush(ctx, ch, emotion);
    ctx.restore();

    ctx.restore();
  };

  /** বক্তাকে আলাদা করার হালকা রিম-গ্লো (মাথার পেছনে) */
  C.drawSpeakerGlow = function (ctx, ch, opts) {
    var o = opts || {};
    var D = CS.charDraw;
    if (!D) return;
    var scale = (o.height || 700) / D.H;
    ctx.save();
    ctx.globalAlpha = (o.alpha == null ? 1 : o.alpha) * 0.35;
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(scale, scale);
    ctx.fillStyle = U.glow(ctx, 0, D.HEAD_Y, D.HEAD_R * 1.7, '#ffd79a', 0.55);
    U.circle(ctx, 0, D.HEAD_Y, D.HEAD_R * 1.7);
    ctx.fill();
    ctx.restore();
  };

  /** চরিত্র কার্ডের ছোট প্রিভিউ */
  C.drawPortrait = function (ctx, ch, w, h, time) {
    if (!ch) return;
    ctx.clearRect(0, 0, w, h);
    var g = U.vgrad(ctx, 0, 0, h, U.darken(ch.dress, 0.72), U.darken(ch.dress, 0.45));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    var height = h * 1.35;
    C.drawCharacter(ctx, ch, {
      x: w / 2,
      y: h + height * 0.28,
      height: height,
      time: time || 0.6,
      talking: false,
      mouthOpen: 0,
      action: 'idle',
      emotion: 'happy'
    });
  };

  /** লিপ-সিঙ্কের জন্য মুখের ধাপ (০–৫) */
  C.mouthLevel = function (open) {
    return CS.charDraw ? CS.charDraw.mouthLevel(open) : 0;
  };
})(typeof window !== 'undefined' ? window : globalThis);
