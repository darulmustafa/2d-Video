/*!
 * characters-draw.js — চরিত্রের অঙ্গ-প্রত্যঙ্গ আঁকার হেল্পার
 *
 * সব মাপ ১০০০ ইউনিট উচ্চতার সাপেক্ষে (পায়ের নিচে y = ০, চুলের উপরে ≈ -৯৫০)।
 * characters.js এর drawCharacter এই ফাংশনগুলো ডাকে।
 * চোখ, ভুরু, নাক, মুখ (৬ ধাপ), চুল, দাড়ি, চশমা, জামা, হাত, পা — সব এখানে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var D = (CS.charDraw = {});

  D.H = 1000;
  D.HEAD_R = 128;
  D.HEAD_Y = -790;
  D.EYE_Y = -800;
  D.EYE_X = 46;
  D.MOUTH_Y = -735;

  /** মুখের ৬টি ধাপ: ০ = বন্ধ, ৫ = পুরো খোলা */
  var MOUTHS = [
    { rx: 0, ry: 0 },
    { rx: 14, ry: 7 },
    { rx: 20, ry: 14 },
    { rx: 26, ry: 22 },
    { rx: 31, ry: 30 },
    { rx: 25, ry: 40 }
  ];
  D.MOUTH_STEPS = MOUTHS.length;

  D.mouthLevel = function (open) {
    var v = U.clamp(open, 0, 1);
    if (v < 0.06) return 0;
    return Math.min(MOUTHS.length - 1, 1 + Math.floor(v * (MOUTHS.length - 1.001)));
  };

  /** পলক: চরিত্রভেদে আলাদা ছন্দ, ৩–৪ সেকেন্ডে একবার */
  D.eyeOpenAmount = function (time, char) {
    var period = 3.1 + ((char.seed % 90) / 90) * 0.9;
    var offset = ((char.seed % 1000) / 1000) * period;
    var phase = (time + offset) % period;
    var closeAt = period - 0.14;
    if (phase < closeAt) return 1;
    var p = (phase - closeAt) / 0.14;
    return Math.abs(1 - p * 2); // ১ → ০ → ১
  };

  D.eyes = function (ctx, char, time, talking) {
    var open = D.eyeOpenAmount(time, char);
    for (var side = -1; side <= 1; side += 2) {
      var ex = side * D.EYE_X;
      var ry = 33 * open;
      // চোখের সাদা অংশ
      ctx.fillStyle = '#ffffff';
      U.ellipse(ctx, ex, D.EYE_Y, 31, Math.max(2.2, ry));
      ctx.fill();
      if (open > 0.25) {
        // মণি
        var look = talking ? Math.sin(time * 2.1 + (char.seed % 7)) * 3 : 0;
        ctx.fillStyle = '#241b17';
        U.circle(ctx, ex + look, D.EYE_Y + 3, 14.5);
        ctx.fill();
        // চোখে আলোর ছিটা
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        U.circle(ctx, ex + look - 5, D.EYE_Y - 5, 4.4);
        ctx.fill();
      }
      // উপরের পাপড়ি
      ctx.strokeStyle = U.darken(char.hair, 0.05);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, D.EYE_Y, 31, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      // পলক পড়লে নিচের পাতা
      if (open < 0.9) {
        ctx.strokeStyle = char.skin;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(ex - 30, D.EYE_Y - 2);
        ctx.lineTo(ex + 30, D.EYE_Y - 2);
        ctx.stroke();
      }
    }
  };

  D.brows = function (ctx, char, talking) {
    ctx.strokeStyle = U.darken(char.hair, 0.02);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    var lift = talking ? (char.seed % 11) * 0.2 : 0;
    for (var side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * (D.EYE_X - 30), D.EYE_Y - 58 - lift);
      ctx.quadraticCurveTo(side * D.EYE_X, D.EYE_Y - 70 - lift, side * (D.EYE_X + 28), D.EYE_Y - 56 - lift);
      ctx.stroke();
    }
  };

  D.nose = function (ctx, char) {
    ctx.strokeStyle = U.darken(char.skin, -0.35);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, D.EYE_Y + 30);
    ctx.quadraticCurveTo(-16, D.EYE_Y + 46, 2, D.EYE_Y + 48);
    ctx.stroke();
  };

  D.mouth = function (ctx, level, talking, time) {
    var y = D.MOUTH_Y;
    if (level === 0) {
      // বন্ধ মুখ — হালকা হাসি
      ctx.strokeStyle = '#8a4a3c';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, y);
      ctx.quadraticCurveTo(0, y + 14, 22, y);
      ctx.stroke();
      return;
    }
    var shape = MOUTHS[level];
    var wob = talking ? Math.sin(time * 13) * 1.5 : 0;
    ctx.fillStyle = '#6b2a2a';
    U.ellipse(ctx, 0, y + 4, shape.rx, shape.ry + wob);
    ctx.fill();
    // জিভ
    ctx.fillStyle = '#e2727f';
    U.ellipse(ctx, 0, y + 4 + shape.ry * 0.45, shape.rx * 0.62, shape.ry * 0.42);
    ctx.fill();
    // উপরের দাঁত
    if (shape.ry > 12) {
      ctx.fillStyle = '#fffaf3';
      U.rr(ctx, -shape.rx * 0.8, y - shape.ry * 0.75, shape.rx * 1.6, shape.ry * 0.5, 4);
      ctx.fill();
    }
    // ঠোঁটের রেখা
    ctx.strokeStyle = '#5c2222';
    ctx.lineWidth = 3.5;
    U.ellipse(ctx, 0, y + 4, shape.rx, shape.ry + wob);
    ctx.stroke();
  };

  D.hairBack = function (ctx, char) {
    if (char.hairStyle !== 'long') return;
    ctx.fillStyle = U.darken(char.hair, -0.15);
    U.rr(ctx, -D.HEAD_R - 22, D.HEAD_Y - 34, (D.HEAD_R + 22) * 2, 360, 64);
    ctx.fill();
  };

  D.hairFront = function (ctx, char) {
    var style = char.hairStyle;
    var hy = D.HEAD_Y;
    var hr = D.HEAD_R;
    ctx.fillStyle = char.hair;

    if (style === 'long') {
      // দুই পাশের চুলের লতা — মুখের বাইরে, চোখ/গাল ঢাকে না
      for (var lock = -1; lock <= 1; lock += 2) {
        ctx.beginPath();
        ctx.moveTo(lock * (hr - 14), hy - 46);
        ctx.quadraticCurveTo(lock * (hr + 34), hy + 120, lock * (hr + 16), hy + 300);
        ctx.quadraticCurveTo(lock * (hr - 22), hy + 316, lock * (hr - 26), hy + 250);
        ctx.quadraticCurveTo(lock * (hr - 34), hy + 90, lock * (hr - 12), hy - 46);
        ctx.closePath();
        ctx.fill();
      }
      // মাথার উপর চুল — ভুরুর উপরে থামে
      ctx.beginPath();
      ctx.moveTo(-hr - 12, hy - 26);
      ctx.quadraticCurveTo(-hr - 14, hy - hr - 34, 0, hy - hr - 30);
      ctx.quadraticCurveTo(hr + 14, hy - hr - 34, hr + 12, hy - 26);
      ctx.quadraticCurveTo(hr * 0.6, hy - 62, 8, hy - 58);
      ctx.quadraticCurveTo(-hr * 0.6, hy - 62, -hr - 12, hy - 26);
      ctx.closePath();
      ctx.fill();
      // চুলের স্ট্র্যান্ড
      ctx.strokeStyle = U.darken(char.hair, -0.25);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-hr + 4, hy + 30);
      ctx.quadraticCurveTo(-hr + 2, hy + 140, -hr + 22, hy + 190);
      ctx.stroke();
      return;
    }

    if (style === 'old') {
      // টাক মাথা + দুই পাশে সাদা চুল
      ctx.beginPath();
      ctx.arc(0, hy, hr + 2, Math.PI * 0.78, Math.PI * 2.22);
      ctx.quadraticCurveTo(hr - 30, hy + 40, hr - 6, hy + 10);
      ctx.quadraticCurveTo(hr - 40, hy - 60, 0, hy - 66);
      ctx.quadraticCurveTo(-hr + 40, hy - 60, -hr + 6, hy + 10);
      ctx.quadraticCurveTo(-hr + 30, hy + 40, -hr - 2, hy + 20);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // ছেলে / দাড়িওয়ালা — ছোট চুল
    ctx.beginPath();
    ctx.arc(0, hy, hr + 4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(hr - 40, hy + 20, hr - 60, hy - 40);
    ctx.quadraticCurveTo(hr - 90, hy - 110, 10, hy - 112);
    ctx.quadraticCurveTo(-hr + 40, hy - 110, -hr + 4, hy - 20);
    ctx.closePath();
    ctx.fill();
  };

  D.beard = function (ctx, char) {
    if (char.hairStyle !== 'beard') return;
    var hy = D.HEAD_Y;
    var hr = D.HEAD_R;
    ctx.fillStyle = char.hair;
    ctx.beginPath();
    ctx.moveTo(-hr + 8, hy + 30);
    ctx.quadraticCurveTo(-hr + 20, hy + 150, 0, hy + 156);
    ctx.quadraticCurveTo(hr - 20, hy + 150, hr - 8, hy + 30);
    ctx.quadraticCurveTo(hr - 60, hy + 96, 0, hy + 100);
    ctx.quadraticCurveTo(-hr + 60, hy + 96, -hr + 8, hy + 30);
    ctx.closePath();
    ctx.fill();
  };

  D.glasses = function (ctx, char) {
    if (!char.glasses) return;
    ctx.strokeStyle = '#2b2b33';
    ctx.lineWidth = 6;
    for (var side = -1; side <= 1; side += 2) {
      U.circle(ctx, side * D.EYE_X, D.EYE_Y, 42);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-8, D.EYE_Y);
    ctx.lineTo(8, D.EYE_Y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-D.EYE_X - 42, D.EYE_Y - 6);
    ctx.lineTo(-D.HEAD_R, D.EYE_Y - 14);
    ctx.moveTo(D.EYE_X + 42, D.EYE_Y - 6);
    ctx.lineTo(D.HEAD_R, D.EYE_Y - 14);
    ctx.stroke();
  };

  D.torso = function (ctx, char) {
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
      ctx.lineTo(152, -560);
      ctx.quadraticCurveTo(140, -650, 86, -664);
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
  };

  D.legs = function (ctx, char, time, talking) {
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
  };

  D.arms = function (ctx, char, time, talking) {
    // হাত কাঁধ থেকে বাইরের দিকে, কনুইয়ে সামান্য ভাঁজ — জামার বাইরে দেখা যায়
    var swing = Math.sin(time * (talking ? 4.2 : 1.9) + (char.seed % 20)) * (talking ? 0.1 : 0.04);
    var skin = char.skin;
    var sleeve = char.dress;
    ctx.lineCap = 'round';
    for (var side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.translate(side * 142, -642);
      ctx.rotate(-side * (0.24 + swing));
      // হাতা
      ctx.strokeStyle = U.darken(sleeve, -0.5);
      ctx.lineWidth = 54;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, 168);
      ctx.stroke();
      ctx.strokeStyle = sleeve;
      ctx.lineWidth = 44;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, 166);
      ctx.stroke();
      // কনুই থেকে নিচের হাত
      ctx.translate(0, 164);
      ctx.rotate(-side * (0.16 + swing * 0.5));
      ctx.strokeStyle = U.darken(skin, -0.35);
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 118);
      ctx.stroke();
      ctx.strokeStyle = skin;
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 118);
      ctx.stroke();
      // হাতের তালু
      ctx.fillStyle = skin;
      ctx.strokeStyle = U.darken(skin, -0.32);
      ctx.lineWidth = 3;
      U.circle(ctx, 0, 128, 28);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
