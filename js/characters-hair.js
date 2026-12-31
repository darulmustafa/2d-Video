/*!
 * characters-hair.js — চুল, দাড়ি ও চশমা
 *
 * characters-draw.js-এর `CS.charDraw` object-এই ফাংশনগুলো যোগ হয়।
 * চুলে গ্রেডিয়েন্ট, লেয়ার্ড স্ট্র্যান্ড আর রিম-হাইলাইট থাকে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var D = CS.charDraw;

  /* -------------------------------------------------------------- চুল --- */

  D.hairBack = function (ctx, char) {
    if (char.hairStyle !== 'long') return;
    ctx.fillStyle = U.darken(char.hair, -0.15);
    U.rr(ctx, -D.HEAD_R - 22, D.HEAD_Y - 34, (D.HEAD_R + 22) * 2, 360, 64);
    ctx.fill();
    // পেছনের চুলে হালকা হাইলাইট
    ctx.fillStyle = U.darken(char.hair, 0.18);
    U.rr(ctx, -D.HEAD_R - 12, D.HEAD_Y - 10, 42, 150, 24);
    ctx.fill();
  };

  D.hairFront = function (ctx, char) {
    var style = char.hairStyle;
    var hy = D.HEAD_Y;
    var hr = D.HEAD_R;
    var base = char.hair;
    var grad = U.vgrad(ctx, 0, hy - hr, hy + hr * 0.4, U.darken(base, 0.16), U.darken(base, -0.2));
    ctx.fillStyle = grad;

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
      // লেয়ার্ড স্ট্র্যান্ড ও হাইলাইট
      ctx.strokeStyle = U.darken(base, -0.3);
      ctx.lineWidth = 4;
      for (var s = -1; s <= 1; s += 2) {
        ctx.beginPath();
        ctx.moveTo(s * (hr - 6), hy + 30);
        ctx.quadraticCurveTo(s * (hr - 8), hy + 150, s * (hr + 10), hy + 210);
        ctx.moveTo(s * (hr - 22), hy + 10);
        ctx.quadraticCurveTo(s * (hr - 26), hy + 120, s * (hr - 6), hy + 176);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-hr + 10, hy - 60);
      ctx.quadraticCurveTo(-hr + 4, hy - 4, -hr + 26, hy + 70);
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
      // মাথায় আলোর প্রতিফলন
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      U.ellipse(ctx, -30, hy - hr * 0.55, 34, 16);
      ctx.fill();
      return;
    }

    // ছেলে / দাড়িওয়ালা — ছোট চুল, সামনের চুল কপালে
    ctx.beginPath();
    ctx.arc(0, hy, hr + 4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(hr - 40, hy + 20, hr - 60, hy - 40);
    ctx.quadraticCurveTo(hr - 90, hy - 110, 10, hy - 112);
    ctx.quadraticCurveTo(-hr + 40, hy - 110, -hr + 4, hy - 20);
    ctx.closePath();
    ctx.fill();
    // স্ট্র্যান্ডের রেখা
    ctx.strokeStyle = U.darken(base, -0.32);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-hr + 16, hy - 74);
    ctx.quadraticCurveTo(-30, hy - 104, 30, hy - 100);
    ctx.moveTo(-40, hy - 84);
    ctx.quadraticCurveTo(6, hy - 112, 54, hy - 92);
    ctx.stroke();
    // রিম-হাইলাইট
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, hy, hr + 1, Math.PI * 1.18, Math.PI * 1.52);
    ctx.stroke();
  };

  D.beard = function (ctx, char) {
    if (char.hairStyle !== 'beard') return;
    var hy = D.HEAD_Y;
    var hr = D.HEAD_R;
    ctx.fillStyle = U.vgrad(ctx, 0, hy + 20, hy + 160, char.hair, U.darken(char.hair, -0.2));
    ctx.beginPath();
    ctx.moveTo(-hr + 8, hy + 30);
    ctx.quadraticCurveTo(-hr + 20, hy + 150, 0, hy + 156);
    ctx.quadraticCurveTo(hr - 20, hy + 150, hr - 8, hy + 30);
    ctx.quadraticCurveTo(hr - 60, hy + 96, 0, hy + 100);
    ctx.quadraticCurveTo(-hr + 60, hy + 96, -hr + 8, hy + 30);
    ctx.closePath();
    ctx.fill();
    // দাড়ির গোছা
    ctx.strokeStyle = U.darken(char.hair, -0.35);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-50, hy + 70);
    ctx.quadraticCurveTo(-30, hy + 120, 0, hy + 140);
    ctx.moveTo(50, hy + 70);
    ctx.quadraticCurveTo(30, hy + 120, 0, hy + 140);
    ctx.stroke();
  };

  D.glasses = function (ctx, char) {
    if (!char.glasses) return;
    ctx.strokeStyle = '#2b2b33';
    ctx.lineWidth = 6;
    for (var side = -1; side <= 1; side += 2) {
      U.circle(ctx, side * D.EYE_X, D.EYE_Y, 42);
      ctx.stroke();
      // লেন্সে হালকা প্রতিফলন
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(side * D.EYE_X, D.EYE_Y, 36, Math.PI * 1.1, Math.PI * 1.42);
      ctx.stroke();
      ctx.strokeStyle = '#2b2b33';
      ctx.lineWidth = 6;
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
})(typeof window !== 'undefined' ? window : globalThis);
