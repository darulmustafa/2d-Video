/*!
 * characters.js — প্যারামেট্রিক চরিত্র আঁকা
 *
 * ৪টি জিনিস দিয়ে অসীম চরিত্র: গায়ের রং, চুলের রং, জামার রং, ধরন (ছেলে/মেয়ে/বয়স্ক/দাড়িওয়ালা)।
 * সব আঁকা কোড দিয়ে — কোনো ছবি নেই। চেহারা নামের হ্যাশ থেকে নির্ধারিত হয়,
 * তাই একই নামে সবসময় একই চেহারা, আর প্রিভিউ-এক্সপোর্ট হুবহু এক।
 *
 * অ্যানিমেশন: আইডল ববিং, পলক (৩–৪ সেকেন্ডে, চরিত্রভেদে আলাদা ফেজ), হাত দোলানো,
 * কথা বলার সময় বেশি নড়াচড়া। মুখের ৬টি ধাপ — লিপ-সিঙ্কের জন্য।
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
    var style = CS.STYLES[styleKey] || CS.STYLES.boy;
    return {
      skin: styleKey === 'old' ? skins[1] : rnd.pick(skins),
      hair: styleKey === 'old' ? '#d9d9d9' : rnd.pick(hairs),
      dress: rnd.pick(dresses) || style.dress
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

  /** সব চরিত্রের ম্যাপ — টাইমলাইন বানানোর সময় একবার, প্রতি ফ্রেমে নয় */
  C.buildMap = function (names, overrides) {
    var map = {};
    (names || []).forEach(function (name) {
      map[name] = C.get(name, overrides && overrides[name]);
    });
    return map;
  };

  /* ---------------------------------------------------------------- আঁকা --- */

  // সব মাপ ১০০০ ইউনিট উচ্চতার সাপেক্ষে (পায়ের নিচে y=0, মাথার চুল -৯৫০ পর্যন্ত)
  var H = 1000;
  var HEAD_R = 128;
  var HEAD_Y = -790;
  var EYE_Y = -800;
  var EYE_X = 46;
  var MOUTH_Y = -735;

  /** মুখের ৬টি ধাপ: ০ = বন্ধ, ৫ = পুরো খোলা */
  var MOUTHS = [
    { rx: 0, ry: 0 },
    { rx: 14, ry: 7 },
    { rx: 20, ry: 14 },
    { rx: 26, ry: 22 },
    { rx: 31, ry: 30 },
    { rx: 25, ry: 40 }
  ];
  C.MOUTH_STEPS = MOUTHS.length;

  function mouthLevel(open) {
    var v = U.clamp(open, 0, 1);
    if (v < 0.06) return 0;
    return Math.min(MOUTHS.length - 1, 1 + Math.floor(v * (MOUTHS.length - 1.001)));
  }

  /** পলক: চরিত্রভেদে আলাদা ছন্দ, ৩–৪ সেকেন্ডে একবার */
  function eyeOpenAmount(time, char) {
    var period = 3.1 + ((char.seed % 90) / 90) * 0.9;
    var offset = (char.seed % 1000) / 1000 * period;
    var phase = (time + offset) % period;
    var closeAt = period - 0.14;
    if (phase < closeAt) return 1;
    var p = (phase - closeAt) / 0.14;
    return Math.abs(1 - p * 2); // ১ → ০ → ১
  }

  function drawEyes(ctx, char, time, talking) {
    var open = eyeOpenAmount(time, char);
    var lid = char.skin;
    for (var side = -1; side <= 1; side += 2) {
      var ex = side * EYE_X;
      var ry = 33 * open;
      // চোখের সাদা অংশ
      ctx.fillStyle = '#ffffff';
      U.ellipse(ctx, ex, EYE_Y, 31, Math.max(2.2, ry));
      ctx.fill();
      if (open > 0.25) {
        // মণি
        var look = talking ? Math.sin(time * 2.1 + char.seed % 7) * 3 : 0;
        ctx.fillStyle = '#241b17';
        U.circle(ctx, ex + look, EYE_Y + 3, 14.5);
        ctx.fill();
        // চোখের তারার ছোট আলো
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        U.circle(ctx, ex + look - 5, EYE_Y - 5, 4.4);
        ctx.fill();
      }
      // পাপড়ি / চোখের উপরের রেখা
      ctx.strokeStyle = U.darken(char.hair, 0.05);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, EYE_Y, 31, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      // পলক পড়লে নিচের পাতাও আঁকা
      if (open < 0.9) {
        ctx.strokeStyle = lid;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(ex - 30, EYE_Y - 2);
        ctx.lineTo(ex + 30, EYE_Y - 2);
        ctx.stroke();
      }
    }
  }

  function drawBrows(ctx, char, talking) {
    ctx.strokeStyle = U.darken(char.hair, 0.02);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    var lift = talking ? Math.sin(char.seed % 11) * 2 : 0;
    for (var side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * (EYE_X - 30), EYE_Y - 58 - lift);
      ctx.quadraticCurveTo(side * EYE_X, EYE_Y - 70 - lift, side * (EYE_X + 28), EYE_Y - 56 - lift);
      ctx.stroke();
    }
  }

  function drawNose(ctx, char) {
    ctx.strokeStyle = U.darken(char.skin, -0.35);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, EYE_Y + 30);
    ctx.quadraticCurveTo(-16, EYE_Y + 46, 2, EYE_Y + 48);
    ctx.stroke();
  }

  function drawMouth(ctx, level, talking, time) {
    if (level === 0) {
      // বন্ধ মুখ — হালকা হাসি
      ctx.strokeStyle = '#8a4a3c';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, MOUTH_Y);
      ctx.quadraticCurveTo(0, MOUTH_Y + 14, 22, MOUTH_Y);
      ctx.stroke();
      return;
    }
    var shape = MOUTHS[level];
    var wob = talking ? Math.sin(time * 13) * 1.5 : 0;
    ctx.fillStyle = '#6b2a2a';
    U.ellipse(ctx, 0, MOUTH_Y + 4, shape.rx, shape.ry + wob);
    ctx.fill();
    // জিভ
    ctx.fillStyle = '#e2727f';
    U.ellipse(ctx, 0, MOUTH_Y + 4 + shape.ry * 0.45, shape.rx * 0.62, shape.ry * 0.42);
    ctx.fill();
    // উপরের দাঁত
    if (shape.ry > 12) {
      ctx.fillStyle = '#fffaf3';
      U.rr(ctx, -shape.rx * 0.8, MOUTH_Y - shape.ry * 0.75, shape.rx * 1.6, shape.ry * 0.5, 4);
      ctx.fill();
    }
    // ঠোঁটের রেখা
    ctx.strokeStyle = '#5c2222';
    ctx.lineWidth = 3.5;
    U.ellipse(ctx, 0, MOUTH_Y + 4, shape.rx, shape.ry + wob);
    ctx.stroke();
  }

  function drawHairBack(ctx, char) {
    if (char.hairStyle !== 'long') return;
    ctx.fillStyle = U.darken(char.hair, -0.15);
    U.rr(ctx, -HEAD_R - 18, HEAD_Y - 30, (HEAD_R + 18) * 2, 300, 60);
    ctx.fill();
  }

  function drawHairFront(ctx, char) {
    var style = char.hairStyle;
    ctx.fillStyle = char.hair;
    if (style === 'long') {
      // মাথার চারপাশে লম্বা চুল
      ctx.beginPath();
      ctx.moveTo(-HEAD_R - 6, HEAD_Y + 30);
      ctx.quadraticCurveTo(-HEAD_R - 26, HEAD_Y + 170, -HEAD_R + 6, HEAD_Y + 210);
      ctx.quadraticCurveTo(-60, HEAD_Y + 150, -20, HEAD_Y - 70);
      ctx.quadraticCurveTo(0, HEAD_Y - 130, 20, HEAD_Y - 70);
      ctx.quadraticCurveTo(60, HEAD_Y + 150, HEAD_R - 6, HEAD_Y + 210);
      ctx.quadraticCurveTo(HEAD_R + 26, HEAD_Y + 170, HEAD_R + 6, HEAD_Y + 30);
      ctx.quadraticCurveTo(HEAD_R, HEAD_Y - HEAD_R - 20, 0, HEAD_Y - HEAD_R - 22);
      ctx.quadraticCurveTo(-HEAD_R, HEAD_Y - HEAD_R - 20, -HEAD_R - 6, HEAD_Y + 30);
      ctx.closePath();
      ctx.fill();
      // চুলের সাইড স্ট্র্যান্ড
      ctx.strokeStyle = U.darken(char.hair, -0.25);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-HEAD_R + 2, HEAD_Y + 40);
      ctx.quadraticCurveTo(-HEAD_R + 8, HEAD_Y + 140, -HEAD_R + 26, HEAD_Y + 190);
      ctx.stroke();
      return;
    }

    if (style === 'old') {
      // টাক মাথা + দুই পাশে সাদা চুল
      ctx.beginPath();
      ctx.arc(0, HEAD_Y, HEAD_R + 2, Math.PI * 0.78, Math.PI * 2.22);
      ctx.quadraticCurveTo(HEAD_R - 30, HEAD_Y + 40, HEAD_R - 6, HEAD_Y + 10);
      ctx.quadraticCurveTo(HEAD_R - 40, HEAD_Y - 60, 0, HEAD_Y - 66);
      ctx.quadraticCurveTo(-HEAD_R + 40, HEAD_Y - 60, -HEAD_R + 6, HEAD_Y + 10);
      ctx.quadraticCurveTo(-HEAD_R + 30, HEAD_Y + 40, -HEAD_R - 2, HEAD_Y + 20);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // ছেলে / দাড়িওয়ালা — ছোট চুল
    ctx.beginPath();
    ctx.arc(0, HEAD_Y, HEAD_R + 4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(HEAD_R - 40, HEAD_Y + 20, HEAD_R - 60, HEAD_Y - 40);
    ctx.quadraticCurveTo(HEAD_R - 90, HEAD_Y - 110, 10, HEAD_Y - 112);
    ctx.quadraticCurveTo(-HEAD_R + 40, HEAD_Y - 110, -HEAD_R + 4, HEAD_Y - 20);
    ctx.closePath();
    ctx.fill();
  }

  function drawBeard(ctx, char) {
    if (char.hairStyle !== 'beard') return;
    ctx.fillStyle = char.hair;
    ctx.beginPath();
    ctx.moveTo(-HEAD_R + 8, HEAD_Y + 30);
    ctx.quadraticCurveTo(-HEAD_R + 20, HEAD_Y + 150, 0, HEAD_Y + 156);
    ctx.quadraticCurveTo(HEAD_R - 20, HEAD_Y + 150, HEAD_R - 8, HEAD_Y + 30);
    ctx.quadraticCurveTo(HEAD_R - 60, HEAD_Y + 96, 0, HEAD_Y + 100);
    ctx.quadraticCurveTo(-HEAD_R + 60, HEAD_Y + 96, -HEAD_R + 8, HEAD_Y + 30);
    ctx.closePath();
    ctx.fill();
  }

  function drawGlasses(ctx, char) {
    if (!char.glasses) return;
    ctx.strokeStyle = '#2b2b33';
    ctx.lineWidth = 6;
    for (var side = -1; side <= 1; side += 2) {
      U.circle(ctx, side * EYE_X, EYE_Y, 42);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-8, EYE_Y);
    ctx.lineTo(8, EYE_Y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-EYE_X - 42, EYE_Y - 6);
    ctx.lineTo(-HEAD_R, EYE_Y - 14);
    ctx.moveTo(EYE_X + 42, EYE_Y - 6);
    ctx.lineTo(HEAD_R, EYE_Y - 14);
    ctx.stroke();
  }

  function drawTorso(ctx, char) {
    var dress = char.dress;
    var isGirl = char.hairStyle === 'long';
    ctx.fillStyle = dress;
    ctx.strokeStyle = U.darken(dress, -0.45);
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';

    if (isGirl) {
      // ফ্রক: উপরে বডিস, নিচে ছড়ানো স্কার্ট
      ctx.beginPath();
      ctx.moveTo(-92, -664);
      ctx.quadraticCurveTo(-150, -640, -142, -500);
      ctx.quadraticCurveTo(-118, -430, -128, -380);
      ctx.lineTo(-208, -300);
      ctx.quadraticCurveTo(-150, -288, 0, -288);
      ctx.quadraticCurveTo(150, -288, 208, -300);
      ctx.lineTo(128, -380);
      ctx.quadraticCurveTo(118, -430, 142, -500);
      ctx.quadraticCurveTo(150, -640, 92, -664);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // স্কার্টের ভাঁজ
      ctx.strokeStyle = U.darken(dress, -0.25);
      ctx.lineWidth = 4;
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 52, -420);
        ctx.lineTo(i * 84, -310);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-92, -666);
      ctx.quadraticCurveTo(-158, -646, -164, -540);
      ctx.lineTo(-150, -344);
      ctx.quadraticCurveTo(-150, -318, -120, -318);
      ctx.lineTo(120, -318);
      ctx.quadraticCurveTo(150, -318, 150, -344);
      ctx.lineTo(164, -540);
      ctx.quadraticCurveTo(158, -646, 92, -666);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // কলার
      ctx.fillStyle = U.darken(dress, 0.28);
      ctx.beginPath();
      ctx.moveTo(-46, -666);
      ctx.lineTo(0, -606);
      ctx.lineTo(46, -666);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawLegs(ctx, char, time, talking) {
    var isGirl = char.hairStyle === 'long';
    var pants = isGirl ? U.darken(char.skin, -0.06) : U.darken(char.dress, -0.45);
    var sway = Math.sin(time * 1.5 + (char.seed % 10)) * (talking ? 3 : 1.6);
    for (var side = -1; side <= 1; side += 2) {
      var hx = side * 62 + sway * side * 0.6;
      ctx.fillStyle = pants;
      U.rr(ctx, hx - 27, -330, 54, 300, 24);
      ctx.fill();
      // জুতা
      ctx.fillStyle = isGirl ? '#8f5bd6' : '#33323b';
      U.ellipse(ctx, hx + side * 4, -22, 40, 22);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      U.ellipse(ctx, hx + side * 4 - 8, -30, 14, 7);
      ctx.fill();
    }
  }

  function drawArms(ctx, char, time, talking) {
    var swing = Math.sin(time * (talking ? 4.2 : 1.9) + (char.seed % 20)) * (talking ? 16 : 7);
    var skin = char.skin;
    var sleeve = char.dress;
    ctx.lineCap = 'round';
    for (var side = -1; side <= 1; side += 2) {
      var angle = side * (0.14 + (side > 0 ? swing : -swing) * 0.012);
      ctx.save();
      ctx.translate(side * 150, -620);
      ctx.rotate(angle);
      // হাতা
      ctx.strokeStyle = sleeve;
      ctx.lineWidth = 48;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 170);
      ctx.stroke();
      // হাত (খোলা ত্বক)
      ctx.strokeStyle = skin;
      ctx.beginPath();
      ctx.moveTo(0, 160);
      ctx.lineTo(0, 262);
      ctx.stroke();
      // হাতের তালু
      ctx.fillStyle = skin;
      U.circle(ctx, 0, 272, 27);
      ctx.fill();
      ctx.strokeStyle = U.darken(skin, -0.3);
      ctx.lineWidth = 3;
      U.circle(ctx, 0, 272, 27);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * ch — CS.characters.get() এর ফল
   * opts — { x, y, height, time, talking, mouthOpen, alpha, flip }
   * x,y হলো পায়ের মাঝখান ও মাটির রেখা।
   */
  C.drawCharacter = function (ctx, ch, opts) {
    if (!ch) return;
    var o = opts || {};
    var height = o.height || 700;
    var time = o.time || 0;
    var talking = !!o.talking;
    var open = U.clamp(o.mouthOpen == null ? 0 : o.mouthOpen, 0, 1);
    var alpha = o.alpha == null ? 1 : o.alpha;
    var scale = height / H;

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

    drawHairBack(ctx, ch);
    drawLegs(ctx, ch, time, talking);
    drawArms(ctx, ch, time, talking);
    drawTorso(ctx, ch);

    // গলা
    ctx.fillStyle = U.darken(ch.skin, -0.12);
    U.rr(ctx, -34, -720, 68, 70, 16);
    ctx.fill();

    // মাথা
    ctx.fillStyle = ch.skin;
    U.circle(ctx, 0, HEAD_Y, HEAD_R);
    ctx.fill();

    // কান
    ctx.fillStyle = U.darken(ch.skin, -0.08);
    for (var side = -1; side <= 1; side += 2) {
      U.ellipse(ctx, side * (HEAD_R - 4), HEAD_Y + 16, 18, 26);
      ctx.fill();
    }

    // চুল (মাথার পেছনের অংশ), মুখ, দাড়ি ইত্যাদি
    drawHairFront(ctx, ch);
    drawBeard(ctx, ch);
    drawEyes(ctx, ch, time, talking);
    drawBrows(ctx, ch, talking);
    drawNose(ctx, ch);
    drawMouth(ctx, talking ? mouthLevel(open || 0.35) : mouthLevel(open), talking, time);
    drawGlasses(ctx, ch);

    // গালের লালচে ভাব
    ctx.fillStyle = 'rgba(255,130,130,0.22)';
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      U.ellipse(ctx, s2 * (EYE_X + 42), EYE_Y + 42, 20, 13);
      ctx.fill();
    }

    ctx.restore();
  };

  /** চরিত্র কার্ডের ছোট প্রিভিউ */
  C.drawPortrait = function (ctx, ch, w, h, time) {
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

  /** প্রতি ফ্রেমে নতুন বাফার নয় — একবার বানিয়ে পুনর্ব্যবহার */
  C.mouthLevel = mouthLevel;
})(typeof window !== 'undefined' ? window : globalThis);
