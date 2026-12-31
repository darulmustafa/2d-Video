/*!
 * characters.js — প্যারামেট্রিক চরিত্র
 *
 * ৪টি জিনিস দিয়ে অসীম চরিত্র: গায়ের রং, চুলের রং, জামার রং, ধরন (ছেলে/মেয়ে/বয়স্ক/দাড়িওয়ালা)।
 * চেহারা নামের হ্যাশ থেকে নির্ধারিত হয় — একই নামে সবসময় একই চেহারা,
 * তাই প্রিভিউ আর এক্সপোর্ট হুবহু এক।
 *
 * অঙ্গপ্রত্যঙ্গ আঁকা হয় characters-draw.js-এ (CS.charDraw)।
 * এখানে: ধরন অনুমান, রং নির্বাচন, চরিত্রের ম্যাপ আর পুরো চরিত্র আঁকার সমন্বয়।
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

  /* ---------------------------------------------------------------- আঁকা --- */

  /**
   * ch — C.get() এর ফল
   * opts — { x, y, height, time, talking, mouthOpen, alpha, flip }
   * x, y হলো পায়ের মাঝখান ও মাটির রেখা।
   */
  C.drawCharacter = function (ctx, ch, opts) {
    if (!ch) return;
    var D = CS.charDraw;
    if (!D) return;
    var o = opts || {};
    var height = o.height || 700;
    var time = o.time || 0;
    var talking = !!o.talking;
    var open = U.clamp(o.mouthOpen == null ? 0 : o.mouthOpen, 0, 1);
    var alpha = o.alpha == null ? 1 : o.alpha;
    var scale = height / D.H;

    // আইডল ববিং — কথা বললে একটু বেশি
    var bob = Math.sin(time * 1.7 + (ch.seed % 100) * 0.06) * (talking ? 9 : 5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(o.x || 0, o.y || 0);
    if (o.flip) ctx.scale(-1, 1);
    ctx.scale(scale, scale);

    // মাটিতে ছায়া
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    U.ellipse(ctx, 0, -6, 150, 26);
    ctx.fill();

    // শরীর দুলছে
    ctx.translate(0, bob);

    D.hairBack(ctx, ch);
    D.legs(ctx, ch, time, talking);
    D.torso(ctx, ch);
    D.arms(ctx, ch, time, talking);

    // গলা
    ctx.fillStyle = U.darken(ch.skin, -0.12);
    U.rr(ctx, -34, -720, 68, 70, 16);
    ctx.fill();

    // মাথা ও কান
    ctx.fillStyle = ch.skin;
    U.circle(ctx, 0, D.HEAD_Y, D.HEAD_R);
    ctx.fill();
    ctx.fillStyle = U.darken(ch.skin, -0.08);
    for (var side = -1; side <= 1; side += 2) {
      U.ellipse(ctx, side * (D.HEAD_R - 4), D.HEAD_Y + 16, 18, 26);
      ctx.fill();
    }

    // চুল, দাড়ি, মুখ
    // চোখ-মুখ আগে, দাড়ি তার পরে, ঠোঁট সবার উপরে — যাতে লিপ-সিঙ্ক দেখা যায়
    D.hairFront(ctx, ch);
    D.eyes(ctx, ch, time, talking);
    D.brows(ctx, ch, talking);
    D.nose(ctx, ch);
    D.beard(ctx, ch);
    D.mouth(ctx, talking ? D.mouthLevel(open || 0.35) : D.mouthLevel(open), talking, time);
    D.glasses(ctx, ch);

    // গালের লালচে ভাব
    ctx.fillStyle = 'rgba(255,130,130,0.22)';
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      U.ellipse(ctx, s2 * (D.EYE_X + 42), D.EYE_Y + 42, 20, 13);
      ctx.fill();
    }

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
      mouthOpen: 0
    });
  };

  /** লিপ-সিঙ্কের জন্য মুখের ধাপ (০–৫) */
  C.mouthLevel = function (open) {
    return CS.charDraw ? CS.charDraw.mouthLevel(open) : 0;
  };
})(typeof window !== 'undefined' ? window : globalThis);
