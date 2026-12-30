/*!
 * scenes.js — প্রসিডিউরাল দৃশ্য (১–৬) + আবহাওয়া + সাধারণ হেল্পার
 *
 * প্রতিটি দৃশ্য নিজের ব্যাকগ্রাউন্ড, মাটি (নিচের ~২০%) আর কমপক্ষে ২টি চলমান জিনিস আঁকে।
 * চরিত্রের পা পড়ে H*0.86 রেখায়। কিছুই ছবি নয় — সব Canvas পাথ।
 *
 * নতুন দৃশ্য যোগ করতে: নিচের মতো ফাইল বানিয়ে CS.scenes.register ব্যবহার করো।
 *   CS.scenes.register('beach', function (ctx, W, H, t) { …… });
 * এরপর js/config.js-এর CS.SCENES তালিকায় নাম/alias যোগ করো।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.scenes = CS.scenes || {});
  S.registry = S.registry || {};

  /** নতুন দৃশ্য রেজিস্টার — key টাইমলাইনে ব্যবহৃত হয় */
  S.register = function (key, drawFn) {
    S.registry[key] = drawFn;
  };

  /** দৃশ্যের স্থির উপাদান একবারই বানানো হয় (প্রতি ফ্রেমে অ্যালোকেশন নয়) */
  var cache = {};
  S.statics = function (key, W, H, build) {
    var id = key + '|' + Math.round(W) + 'x' + Math.round(H);
    if (!cache[id]) cache[id] = build(U.rng(id));
    return cache[id];
  };

  /** সাইজ বদলালে সব দৃশ্যের ক্যাশ খালি করতে হয় */
  S._clearCache = function () {
    cache = {};
    flies = null;
    fliesSize = '';
  };

  /* ------------------------------------------------------------- হেল্পার --- */

  S.sky = function (ctx, W, H, top, bottom, until) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H, top, bottom);
    ctx.fillRect(0, 0, W, until || H);
  };

  S.sun = function (ctx, W, x, y, r, t) {
    ctx.fillStyle = U.glow(ctx, x, y, r * 3.4, P.sun, 0.5);
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.12);
    ctx.fillStyle = 'rgba(255,220,120,0.45)';
    for (var i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      U.poly(ctx, [r * 1.05, -r * 0.13, r * 1.55, 0, r * 1.05, r * 0.13]);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = P.sun;
    U.circle(ctx, x, y, r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    U.circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.32);
    ctx.fill();
  };

  S.moon = function (ctx, x, y, r, t) {
    ctx.fillStyle = U.glow(ctx, x, y, r * 3.2, '#dfe7ff', 0.35);
    ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    ctx.fillStyle = '#f6f1d8';
    U.circle(ctx, x, y, r);
    ctx.fill();
    ctx.fillStyle = 'rgba(210,200,170,0.55)';
    U.circle(ctx, x - r * 0.3, y - r * 0.2, r * 0.18);
    ctx.fill();
    U.circle(ctx, x + r * 0.28, y + r * 0.22, r * 0.13);
    ctx.fill();
    U.circle(ctx, x + r * 0.1, y - r * 0.42, r * 0.1);
    ctx.fill();
  };

  S.cloud = function (ctx, x, y, s, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.92 : alpha;
    ctx.fillStyle = '#ffffff';
    U.circle(ctx, x, y, s);
    ctx.fill();
    U.circle(ctx, x + s * 0.85, y + s * 0.16, s * 0.72);
    ctx.fill();
    U.circle(ctx, x - s * 0.85, y + s * 0.2, s * 0.64);
    ctx.fill();
    U.rr(ctx, x - s * 1.5, y + s * 0.12, s * 3, s * 0.62, s * 0.31);
    ctx.fill();
    ctx.restore();
  };

  /** ভাসমান মেঘের সারি — t দিয়ে ডানে-বাঁয়ে যায় */
  S.clouds = function (ctx, W, H, t, y, count, alpha, seed) {
    var arr = S.statics('clouds|' + seed + '|' + y + '|' + count, W, H, function (rnd) {
      var a = [];
      for (var i = 0; i < count; i++) {
        a.push({
          x: rnd.range(0, W),
          y: y + rnd.range(-H * 0.04, H * 0.05),
          s: W * rnd.range(0.026, 0.05),
          sp: rnd.range(4, 12)
        });
      }
      return a;
    });
    var span = W + 500;
    for (var i = 0; i < arr.length; i++) {
      var c = arr[i];
      var x = (((c.x + t * c.sp) % span) + span) % span - 250;
      S.cloud(ctx, x, c.y, c.s, alpha);
    }
  };

  /** ঢেউয়ে ভরা পাহাড় */
  S.hills = function (ctx, W, H, y, color, seed, amp) {
    var steps = 6;
    var seg = W / steps;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-10, H);
    ctx.lineTo(-10, y);
    for (var i = 0; i <= steps; i++) {
      var px = i * seg;
      var py = y - Math.sin((i + seed) * 1.7) * amp - amp * 0.2;
      ctx.quadraticCurveTo(px - seg / 2, py + amp * 0.85, px, py);
    }
    ctx.lineTo(W + 10, y);
    ctx.lineTo(W + 10, H);
    ctx.closePath();
    ctx.fill();
  };

  /** মাটি/মেঝে — নিচের ~২০% জায়গা, চরিত্রের পা H*0.86-এ */
  S.ground = function (ctx, W, H, top, colorA, colorB, seed) {
    ctx.fillStyle = U.vgrad(ctx, 0, top, H, colorA, colorB);
    ctx.fillRect(0, top, W, H - top);
    var dots = S.statics('ground|' + seed, W, H, function (rnd) {
      var a = [];
      for (var i = 0; i < 60; i++) {
        a.push({ x: rnd.range(0, W), y: rnd.range(top + 8, H - 4), r: rnd.range(1.5, 4.4) });
      }
      return a;
    });
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (var i = 0; i < dots.length; i++) {
      U.circle(ctx, dots[i].x, dots[i].y, dots[i].r);
      ctx.fill();
    }
    // মাটির উপরের আলো
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, top, W, Math.max(2, H * 0.005));
  };

  S.tree = function (ctx, x, baseY, s, leaf, dark) {
    ctx.fillStyle = P.trunk;
    ctx.fillRect(x - s * 0.09, baseY - s * 1.05, s * 0.18, s * 1.05);
    var c = leaf || P.leaf;
    ctx.fillStyle = c;
    U.circle(ctx, x, baseY - s * 1.25, s * 0.55);
    ctx.fill();
    U.circle(ctx, x - s * 0.42, baseY - s * 1.0, s * 0.4);
    ctx.fill();
    U.circle(ctx, x + s * 0.42, baseY - s * 1.02, s * 0.42);
    ctx.fill();
    ctx.fillStyle = dark || U.darken(c, -0.14);
    U.circle(ctx, x + s * 0.12, baseY - s * 1.42, s * 0.3);
    ctx.fill();
  };

  S.palm = function (ctx, x, baseY, s, t) {
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = Math.max(3, s * 0.11);
    ctx.lineCap = 'round';
    var sway = Math.sin(t * 0.8 + x * 0.01) * s * 0.06;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.5, baseY - s * 0.6, x + sway, baseY - s * 1.15);
    ctx.stroke();
    var topX = x + sway;
    var topY = baseY - s * 1.15;
    ctx.strokeStyle = P.leaf;
    ctx.lineWidth = Math.max(2.5, s * 0.075);
    for (var i = 0; i < 6; i++) {
      var ang = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(ang) * s * 0.5,
        topY + Math.sin(ang) * s * 0.5,
        topX + Math.cos(ang) * s * 0.72,
        topY + Math.sin(ang) * s * 0.72 + s * 0.16
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#c9762f';
    U.circle(ctx, topX, topY + s * 0.08, s * 0.08);
    ctx.fill();
  };

  S.bird = function (ctx, x, y, s, t, color) {
    ctx.strokeStyle = color || '#3a3a46';
    ctx.lineWidth = Math.max(1.6, s * 0.16);
    ctx.lineCap = 'round';
    var flap = Math.sin(t * 7 + x * 0.02) * s * 0.35;
    ctx.beginPath();
    ctx.moveTo(x - s, y + flap);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y + flap);
    ctx.stroke();
  };

  /* ---------------------------------------------------------- ১. নদীর ঘাট --- */
  S.register('river', function (ctx, W, H, t) {
    var hz = H * 0.58;
    S.sky(ctx, W, H, '#9fe2ff', '#eaf9ff', H);
    S.sun(ctx, W, W * 0.8, H * 0.16, Math.min(W, H) * 0.055, t);
    S.clouds(ctx, W, H, t, H * 0.16, 3, 0.9, 'river');
    S.hills(ctx, W, H, hz - H * 0.02, '#9ed9a6', 3, H * 0.05);

    // দূরের গাছের সারি
    var trees = S.statics('river.trees', W, H, function (rnd) {
      var a = [];
      for (var i = 0; i < 7; i++) a.push({ x: (i + 0.5) * (W / 7) + rnd.range(-30, 30), s: rnd.range(0.05, 0.09) * H });
      return a;
    });
    for (var i = 0; i < trees.length; i++) S.tree(ctx, trees[i].x, hz + H * 0.01, trees[i].s, '#3f9e5b', '#2d7c47');

    // পানি
    ctx.fillStyle = U.vgrad(ctx, 0, hz, H * 0.86, '#6fc7e8', '#2f7fae');
    ctx.fillRect(0, hz, W, H * 0.86 - hz);

    // ঢেউ
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = Math.max(2, H * 0.003);
    for (var w = 0; w < 12; w++) {
      var wy = hz + (w / 12) * (H * 0.86 - hz);
      var off = Math.sin(t * 1.1 + w * 0.7) * W * 0.02;
      ctx.beginPath();
      ctx.moveTo(W * 0.06 + off, wy);
      ctx.quadraticCurveTo(W * 0.3 + off, wy - H * 0.012, W * 0.55 + off, wy);
      ctx.quadraticCurveTo(W * 0.78 + off, wy + H * 0.012, W * 0.94 + off, wy);
      ctx.stroke();
    }

    // সূর্যের প্রতিফলন
    ctx.fillStyle = 'rgba(255,225,140,0.35)';
    for (var r = 0; r < 7; r++) {
      var ry = hz + H * 0.02 + r * H * 0.035;
      var rw = W * (0.06 + 0.012 * r);
      ctx.fillRect(W * 0.8 - rw / 2 + Math.sin(t * 1.6 + r) * 8, ry, rw, H * 0.006);
    }

    // নৌকা — দোলে আর ভেসে যায়
    var bx = W * 0.3 + Math.sin(t * 0.25) * W * 0.06;
    var by = hz + (H * 0.86 - hz) * 0.55 + Math.sin(t * 1.3) * H * 0.008;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(t * 1.1) * 0.035);
    ctx.fillStyle = '#a2603a';
    ctx.beginPath();
    ctx.moveTo(-W * 0.11, 0);
    ctx.quadraticCurveTo(0, H * 0.035, W * 0.11, 0);
    ctx.quadraticCurveTo(0, H * 0.012, -W * 0.11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(-W * 0.085, -H * 0.012, W * 0.17, H * 0.012);
    // মাঝি
    ctx.fillStyle = '#e8bd92';
    U.circle(ctx, W * 0.045, -H * 0.035, H * 0.012);
    ctx.fill();
    ctx.fillStyle = '#3b82f6';
    U.rr(ctx, W * 0.032, -H * 0.024, W * 0.026, H * 0.022, H * 0.006);
    ctx.fill();
    ctx.strokeStyle = '#7a4a2b';
    ctx.lineWidth = Math.max(2, H * 0.005);
    ctx.beginPath();
    ctx.moveTo(-W * 0.02, -H * 0.03);
    ctx.lineTo(-W * 0.001, H * 0.03);
    ctx.stroke();
    ctx.restore();

    // ঘাটের সিঁড়ি
    ctx.fillStyle = '#b9b2a4';
    for (var st = 0; st < 4; st++) {
      ctx.fillRect(0, H * 0.86 - st * H * 0.018, W * 0.3 - st * W * 0.03, H * 0.02);
    }
    ctx.fillStyle = '#9b9488';
    ctx.fillRect(0, H * 0.86 - H * 0.072, W * 0.24, H * 0.012);

    // ডাঙা (চরিত্রের পা এখানে)
    S.ground(ctx, W, H, H * 0.86, '#8fcf82', '#5fa85c', 'river.bank');
    S.palm(ctx, W * 0.9, H * 0.88, H * 0.34, t);
    S.palm(ctx, W * 0.06, H * 0.88, H * 0.26, t + 1.4);

    // উড়ন্ত পাখি
    S.bird(ctx, W * (0.2 + 0.02 * Math.sin(t * 0.4)), H * 0.2, Math.min(W, H) * 0.012, t);
    S.bird(ctx, W * (0.29 + 0.02 * Math.sin(t * 0.4 + 1)), H * 0.17, Math.min(W, H) * 0.009, t + 0.5);
  });

  /* ---------------------------------------------------------- ২. চায়ের দোকান --- */
  S.register('teashop', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#bfe9ff', '#f3fbff', H * 0.5);
    S.clouds(ctx, W, H, t, H * 0.12, 2, 0.82, 'tea');

    // দোকানের পেছনের দিওয়াল
    ctx.fillStyle = '#e8d9bf';
    ctx.fillRect(W * 0.05, H * 0.3, W * 0.9, H * 0.56);
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(W * 0.05, H * 0.3, W * 0.9, H * 0.02);

    // ঢেউখেলানো টিনের ছাদ
    ctx.fillStyle = '#c9d4dd';
    U.poly(ctx, [W * 0.02, H * 0.32, W * 0.98, H * 0.32, W * 0.92, H * 0.24, W * 0.08, H * 0.24]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = Math.max(1, W * 0.002);
    for (var i = 0; i < 14; i++) {
      var lx = W * 0.08 + i * (W * 0.84 / 14);
      ctx.beginPath();
      ctx.moveTo(lx, H * 0.24);
      ctx.lineTo(lx + W * 0.01, H * 0.32);
      ctx.stroke();
    }

    // ঘেঁড়া পর্দা / দোকানের খোলা মুখ
    ctx.fillStyle = '#6b8ea8';
    ctx.fillRect(W * 0.12, H * 0.34, W * 0.76, H * 0.16);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (var b = 0; b < 4; b++) ctx.fillRect(W * 0.12, H * (0.36 + b * 0.03), W * 0.76, H * 0.008);

    // বেঞ্চ
    ctx.fillStyle = '#a2603a';
    U.rr(ctx, W * 0.14, H * 0.66, W * 0.72, H * 0.035, H * 0.01);
    ctx.fill();
    ctx.fillRect(W * 0.17, H * 0.695, W * 0.02, H * 0.16);
    ctx.fillRect(W * 0.81, H * 0.695, W * 0.02, H * 0.16);

    // কেটলি + বাষ্প
    var kx = W * 0.3;
    var ky = H * 0.63;
    ctx.fillStyle = '#b8c2cc';
    U.rr(ctx, kx - W * 0.045, ky - H * 0.05, W * 0.09, H * 0.05, W * 0.012);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(kx + W * 0.045, ky - H * 0.042);
    ctx.lineTo(kx + W * 0.075, ky - H * 0.06);
    ctx.strokeStyle = '#b8c2cc';
    ctx.lineWidth = W * 0.008;
    ctx.stroke();
    ctx.fillStyle = '#8b96a1';
    U.circle(ctx, kx, ky - H * 0.055, W * 0.012);
    ctx.fill();
    for (var s = 0; s < 3; s++) {
      var p = ((t * 0.32 + s / 3) % 1);
      var sy = ky - H * 0.06 - p * H * 0.14;
      var sxx = kx + Math.sin(t * 1.5 + s * 2) * W * 0.012 + p * W * 0.01;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.45 * (1 - p)) + ')';
      U.circle(ctx, sxx, sy, W * (0.012 + p * 0.022));
      ctx.fill();
    }

    // কাপ
    for (var c = 0; c < 3; c++) {
      var cx = W * 0.52 + c * W * 0.09;
      ctx.fillStyle = '#f4f1e8';
      U.rr(ctx, cx, ky - H * 0.026, W * 0.045, H * 0.026, W * 0.006);
      ctx.fill();
      ctx.fillStyle = '#c88a4a';
      ctx.fillRect(cx + W * 0.004, ky - H * 0.021, W * 0.037, H * 0.008);
    }

    // ঝুলন্ত বাল্ব — দোলে
    for (var lb = 0; lb < 2; lb++) {
      var pivotX = W * (0.28 + lb * 0.44);
      var swing = Math.sin(t * (1.1 + lb * 0.3) + lb) * 0.16;
      ctx.save();
      ctx.translate(pivotX, H * 0.28);
      ctx.rotate(swing);
      ctx.strokeStyle = '#555';
      ctx.lineWidth = Math.max(1.5, W * 0.002);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, H * 0.07);
      ctx.stroke();
      ctx.fillStyle = U.glow(ctx, 0, H * 0.085, W * 0.06, '#ffe9a8', 0.75);
      ctx.fillRect(-W * 0.06, H * 0.085 - W * 0.06, W * 0.12, W * 0.12);
      ctx.fillStyle = '#ffe9a8';
      U.circle(ctx, 0, H * 0.085, W * 0.016);
      ctx.fill();
      ctx.restore();
    }

    // সাইনবোর্ড
    ctx.fillStyle = '#8a4b2a';
    U.rr(ctx, W * 0.34, H * 0.345, W * 0.32, H * 0.05, H * 0.008);
    ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    U.setFont(ctx, Math.round(H * 0.03), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('চায়ের দোকান', W * 0.5, H * 0.371);

    // মাটি
    S.ground(ctx, W, H, H * 0.8, '#d9b98c', '#a97f52', 'tea.ground');
    // পেছনের মাটির অংশ ঢেকে দেয়, তাই বেঞ্চের পা আবার
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(W * 0.14, H * 0.855, W * 0.72, H * 0.006);
  });

  /* -------------------------------------------------------- ৩. শহরের রাস্তা --- */
  S.register('street', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#a9dcff', '#e8f6ff', H * 0.62);
    S.sun(ctx, W, W * 0.14, H * 0.13, Math.min(W, H) * 0.045, t);
    S.clouds(ctx, W, H, t, H * 0.1, 3, 0.75, 'street');

    // দূরের বিল্ডিং
    var far = S.statics('street.far', W, H, function (rnd) {
      var a = [];
      var x = -20;
      while (x < W + 40) {
        var w = rnd.range(W * 0.07, W * 0.13);
        a.push({ x: x, w: w, h: rnd.range(H * 0.18, H * 0.34), tone: rnd.pick(['#b9c6d6', '#c6d2de', '#aebccd']) });
        x += w + rnd.range(4, 14);
      }
      return a;
    });
    for (var i = 0; i < far.length; i++) {
      var b = far[i];
      ctx.fillStyle = b.tone;
      ctx.fillRect(b.x, H * 0.62 - b.h, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (var wy = 0; wy < Math.floor(b.h / (H * 0.045)); wy++) {
        for (var wx = 0; wx < Math.floor(b.w / (W * 0.035)); wx++) {
          ctx.fillRect(b.x + W * 0.01 + wx * W * 0.035, H * 0.62 - b.h + H * 0.012 + wy * H * 0.045, W * 0.018, H * 0.022);
        }
      }
    }

    // সামনের দোকান
    ctx.fillStyle = '#e5d3b8';
    ctx.fillRect(W * 0.08, H * 0.36, W * 0.3, H * 0.34);
    ctx.fillStyle = '#d3bf9d';
    ctx.fillRect(W * 0.08, H * 0.36, W * 0.3, H * 0.02);

    // রাস্তা
    ctx.fillStyle = '#5b6069';
    ctx.fillRect(0, H * 0.7, W, H * 0.16);
    ctx.fillStyle = '#e8e4dc';
    for (var d = 0; d < 8; d++) {
      ctx.fillRect(((d * W * 0.16 + t * 40) % (W * 1.2)) - W * 0.1, H * 0.775, W * 0.08, H * 0.008);
    }

    // ফুটপাত (চরিত্রের পা)
    S.ground(ctx, W, H, H * 0.86, '#cfcabd', '#a09a8c', 'street.walk');
    ctx.fillStyle = '#8f897c';
    ctx.fillRect(0, H * 0.855, W, H * 0.008);

    // চলন্ত রিকশা
    var rx = ((t * 130) % (W + W * 0.6)) - W * 0.3;
    var ry = H * 0.735;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.fillStyle = '#2f9e6b';
    U.rr(ctx, -W * 0.06, -H * 0.11, W * 0.12, H * 0.075, W * 0.008);
    ctx.fill();
    ctx.fillStyle = '#1f6f4b';
    U.rr(ctx, -W * 0.05, -H * 0.16, W * 0.1, H * 0.055, W * 0.008);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    U.circle(ctx, -W * 0.032, H * 0.035, H * 0.022);
    ctx.fill();
    U.circle(ctx, W * 0.032, H * 0.035, H * 0.022);
    ctx.fill();
    ctx.strokeStyle = '#c0c6cc';
    ctx.lineWidth = Math.max(1.5, W * 0.003);
    U.circle(ctx, -W * 0.032, H * 0.035, H * 0.018);
    ctx.stroke();
    U.circle(ctx, W * 0.032, H * 0.035, H * 0.018);
    ctx.stroke();
    ctx.restore();

    // ট্রাফিক লাইট — জ্বলে-নেভে
    var lx = W * 0.86;
    ctx.fillStyle = '#3a3f47';
    ctx.fillRect(lx - W * 0.008, H * 0.45, W * 0.016, H * 0.41);
    ctx.fillStyle = '#2c3038';
    U.rr(ctx, lx - W * 0.028, H * 0.4, W * 0.056, H * 0.12, W * 0.012);
    ctx.fill();
    var on = Math.floor(t / 1.2) % 2;
    ctx.fillStyle = on === 0 ? '#ff4d4d' : '#4a1f1f';
    U.circle(ctx, lx, H * 0.425, W * 0.014);
    ctx.fill();
    ctx.fillStyle = on === 1 ? '#4ade80' : '#1f4a2c';
    U.circle(ctx, lx, H * 0.49, W * 0.014);
    ctx.fill();

    // খুঁটির তারে পাখি
    ctx.strokeStyle = 'rgba(40,40,50,0.5)';
    ctx.lineWidth = Math.max(1, H * 0.0022);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.2);
    ctx.quadraticCurveTo(W * 0.5, H * 0.25, W, H * 0.19);
    ctx.stroke();
    S.bird(ctx, W * 0.45, H * 0.228, Math.min(W, H) * 0.01, t);
    S.bird(ctx, W * 0.52, H * 0.232, Math.min(W, H) * 0.008, t + 0.6);
  });

  /* ----------------------------------------------------------- ৪. ধানক্ষেত --- */
  S.register('paddy', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#8fd8ff', '#f0fbff', H * 0.55);
    S.sun(ctx, W, W * 0.78, H * 0.14, Math.min(W, H) * 0.06, t);
    S.clouds(ctx, W, H, t, H * 0.12, 3, 0.85, 'paddy');
    S.hills(ctx, W, H, H * 0.44, '#a8dcae', 5, H * 0.06);

    var groundTop = H * 0.5;
    ctx.fillStyle = U.vgrad(ctx, 0, groundTop, H, '#8ed27a', '#4f9a4b');
    ctx.fillRect(0, groundTop, W, H - groundTop);

    // ধানের সারি — প্রতিটা দুলছে
    var rows = 9;
    for (var r = 0; r < rows; r++) {
      var y = groundTop + (r / rows) * (H * 0.86 - groundTop);
      var scale = 0.35 + (r / rows) * 0.9;
      ctx.strokeStyle = r % 2 === 0 ? 'rgba(60,140,70,0.85)' : 'rgba(90,170,80,0.9)';
      ctx.lineWidth = Math.max(2, H * 0.0035 * scale);
      ctx.beginPath();
      for (var x = -20; x < W + 20; x += Math.max(14, W * 0.02)) {
        var sway = Math.sin(t * 1.6 + x * 0.012 + r * 0.6) * H * 0.012 * scale;
        ctx.moveTo(x, y + H * 0.02 * scale);
        ctx.quadraticCurveTo(x + sway, y - H * 0.02 * scale, x + sway * 1.6, y - H * 0.045 * scale);
      }
      ctx.stroke();
    }

    // কাকতাাড়া
    var sx = W * 0.86;
    var sy = H * 0.84;
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = Math.max(3, W * 0.006);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - H * 0.22);
    ctx.moveTo(sx - W * 0.06, sy - H * 0.18);
    ctx.lineTo(sx + W * 0.06, sy - H * 0.18);
    ctx.stroke();
    ctx.fillStyle = '#f2d06b';
    U.circle(ctx, sx, sy - H * 0.235, W * 0.026);
    ctx.fill();
    ctx.fillStyle = '#b8452f';
    U.poly(ctx, [sx - W * 0.05, sy - H * 0.2, sx + W * 0.05, sy - H * 0.2, sx + W * 0.035, sy - H * 0.1, sx - W * 0.035, sy - H * 0.1]);
    ctx.fill();

    // পাখি
    var bx = ((t * 40) % (W + 200)) - 100;
    S.bird(ctx, bx, H * 0.2, Math.min(W, H) * 0.014, t);
    S.bird(ctx, bx + W * 0.07, H * 0.16, Math.min(W, H) * 0.011, t + 0.4);

    // মাটির পথ
    S.ground(ctx, W, H, H * 0.86, '#cbb083', '#9c7c53', 'paddy.path');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, H * 0.86, W, H * 0.004);
  });

  /* ------------------------------------------------------------ ৫. ক্লাসরুম --- */
  S.register('classroom', function (ctx, W, H, t) {
    // দিওয়াল
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H * 0.86, '#f5ead6', '#e3d3b6');
    ctx.fillRect(0, 0, W, H * 0.86);
    ctx.fillStyle = '#cdbb9c';
    ctx.fillRect(0, H * 0.6, W, H * 0.26);

    // ব্ল্যাকবোর্ড
    ctx.fillStyle = '#7a5232';
    U.rr(ctx, W * 0.08, H * 0.1, W * 0.55, H * 0.3, W * 0.008);
    ctx.fill();
    ctx.fillStyle = '#26463a';
    U.rr(ctx, W * 0.095, H * 0.115, W * 0.52, H * 0.27, W * 0.005);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    U.setFont(ctx, Math.round(Math.min(W, H) * 0.048), '700');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('আজকের পাঠ', W * 0.13, H * 0.2);
    ctx.font = '700 ' + Math.round(Math.min(W, H) * 0.032) + 'px ' + U.FONT_STACK;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('বাংলা — যুক্তাক্ষর', W * 0.13, H * 0.27);
    // চক
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(W * 0.6, H * 0.36, W * 0.03, H * 0.008);

    // জানালা + আলো
    ctx.fillStyle = '#8ecbe8';
    U.rr(ctx, W * 0.73, H * 0.12, W * 0.2, H * 0.24, W * 0.006);
    ctx.fill();
    ctx.strokeStyle = '#b9a98c';
    ctx.lineWidth = Math.max(2, W * 0.005);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W * 0.83, H * 0.12);
    ctx.lineTo(W * 0.83, H * 0.36);
    ctx.moveTo(W * 0.73, H * 0.24);
    ctx.lineTo(W * 0.93, H * 0.24);
    ctx.stroke();
    // আলোর রশ্মি
    ctx.fillStyle = 'rgba(255,245,190,0.22)';
    U.poly(ctx, [W * 0.73, H * 0.13, W * 0.93, H * 0.13, W * 0.55, H * 0.86, W * 0.25, H * 0.86]);
    ctx.fill();

    // ঘড়ি
    var clockX = W * 0.68;
    var clockY = H * 0.06;
    var clockR = Math.min(W, H) * 0.038;
    ctx.fillStyle = '#fdfaf1';
    U.circle(ctx, clockX, clockY, clockR);
    ctx.fill();
    ctx.strokeStyle = '#8a7a5c';
    ctx.lineWidth = Math.max(2, W * 0.005);
    ctx.stroke();
    ctx.strokeStyle = '#3c3428';
    ctx.lineWidth = Math.max(1.5, W * 0.004);
    var minute = t * 0.4;
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(minute - Math.PI / 2) * clockR * 0.65, clockY + Math.sin(minute - Math.PI / 2) * clockR * 0.65);
    ctx.stroke();
    ctx.lineWidth = Math.max(2.5, W * 0.006);
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(minute / 12 - Math.PI / 2) * clockR * 0.4, clockY + Math.sin(minute / 12 - Math.PI / 2) * clockR * 0.4);
    ctx.stroke();

    // সিলিং ফ্যান — ঘুরছে
    var fanX = W * 0.42;
    var fanY = H * 0.05;
    ctx.fillStyle = '#6b6b74';
    ctx.fillRect(fanX - W * 0.004, 0, W * 0.008, fanY);
    ctx.save();
    ctx.translate(fanX, fanY);
    ctx.rotate(t * 6);
    for (var blade = 0; blade < 3; blade++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillStyle = 'rgba(120,120,132,0.85)';
      U.ellipse(ctx, W * 0.06, 0, W * 0.065, H * 0.008);
      ctx.fill();
    }
    ctx.fillStyle = '#4a4a55';
    U.circle(ctx, 0, 0, W * 0.012);
    ctx.fill();
    ctx.restore();

    // ডেস্ক
    ctx.fillStyle = '#b98a55';
    for (var d = 0; d < 2; d++) {
      var dx = W * (0.1 + d * 0.42);
      U.rr(ctx, dx, H * 0.7, W * 0.34, H * 0.022, H * 0.006);
      ctx.fill();
      ctx.fillStyle = '#8f6636';
      ctx.fillRect(dx + W * 0.02, H * 0.722, W * 0.014, H * 0.13);
      ctx.fillRect(dx + W * 0.3, H * 0.722, W * 0.014, H * 0.13);
      ctx.fillStyle = '#b98a55';
    }

    // মেঝে
    S.ground(ctx, W, H, H * 0.86, '#c9a676', '#9d7c4e', 'class.floor');
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = Math.max(1, H * 0.002);
    for (var f = 1; f < 6; f++) {
      ctx.beginPath();
      ctx.moveTo((f / 6) * W, H * 0.86);
      ctx.lineTo((f / 6) * W - W * 0.06, H);
      ctx.stroke();
    }

    // ভাসমান ধুলো
    var dust = S.statics('class.dust', W, H, function (rnd) {
      var a = [];
      for (var i = 0; i < 18; i++) a.push({ x: rnd.range(W * 0.2, W), y: rnd.range(H * 0.1, H * 0.8), r: rnd.range(1.5, 4), sp: rnd.range(4, 12), ph: rnd.range(0, 6) });
      return a;
    });
    ctx.fillStyle = 'rgba(255,250,210,0.55)';
    for (var p = 0; p < dust.length; p++) {
      var dd = dust[p];
      U.circle(ctx, dd.x + Math.sin(t * 0.5 + dd.ph) * W * 0.02, dd.y - ((t * dd.sp) % (H * 0.3)), dd.r);
      ctx.fill();
    }
  });

  /* -------------------------------------------------------- ৬. রাতের আকাশ --- */
  S.register('nightsky', function (ctx, W, H, t) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H * 0.86, '#0a1030', '#33406f');
    ctx.fillRect(0, 0, W, H * 0.86);

    var stars = S.statics('night.stars', W, H, function (rnd) {
      var a = [];
      for (var i = 0; i < 90; i++) {
        a.push({ x: rnd.range(0, W), y: rnd.range(0, H * 0.7), r: rnd.range(1.2, 4), ph: rnd.range(0, 6.28), sp: rnd.range(0.6, 2.2) });
      }
      return a;
    });
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var tw = 0.45 + 0.55 * Math.abs(Math.sin(t * st.sp + st.ph));
      ctx.fillStyle = 'rgba(255,255,240,' + tw.toFixed(3) + ')';
      U.circle(ctx, st.x, st.y, st.r);
      ctx.fill();
      if (st.r > 3.2) {
        ctx.strokeStyle = 'rgba(255,255,240,' + (tw * 0.6).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(st.x - st.r * 2.4, st.y);
        ctx.lineTo(st.x + st.r * 2.4, st.y);
        ctx.moveTo(st.x, st.y - st.r * 2.4);
        ctx.lineTo(st.x, st.y + st.r * 2.4);
        ctx.stroke();
      }
    }

    // উল্কা — মাঝে মাঝে
    var cycle = 6.5;
    var sh = (t % cycle) / cycle;
    if (sh < 0.22) {
      var p = sh / 0.22;
      var sx = W * (0.15 + p * 0.55);
      var sy = H * (0.12 + p * 0.16);
      ctx.strokeStyle = 'rgba(255,255,220,' + (1 - p).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2, W * 0.004);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - W * 0.09, sy - H * 0.026);
      ctx.stroke();
    }

    S.moon(ctx, W * 0.74, H * 0.16, Math.min(W, H) * 0.075, t);
    S.clouds(ctx, W, H, t * 0.4, H * 0.26, 2, 0.16, 'night');

    // পাহাড়ের ছায়া
    S.hills(ctx, W, H, H * 0.74, '#141c3f', 2, H * 0.07);
    S.hills(ctx, W, H, H * 0.8, '#0d1430', 7, H * 0.04);

    // মাটি ও ঘাস
    S.ground(ctx, W, H, H * 0.86, '#1e3a2f', '#122720', 'night.ground');
    S.tree(ctx, W * 0.12, H * 0.9, H * 0.28, '#17352a', '#0f271f');
    S.tree(ctx, W * 0.9, H * 0.9, H * 0.22, '#17352a', '#0f271f');
  });

  /* --------------------------------------------------------------- আবহাওয়া --- */

  S.drawWeather = function (ctx, W, H, weather, t) {
    if (weather === 'rain') drawRain(ctx, W, H, t);
    else if (weather === 'fog') drawFog(ctx, W, H, t);
    else if (weather === 'fireflies') drawFireflies(ctx, W, H, t);
    else if (weather === 'sunny') drawSunny(ctx, W, H, t);
  };

  function drawRain(ctx, W, H, t) {
    ctx.fillStyle = 'rgba(30,50,80,0.16)';
    ctx.fillRect(0, 0, W, H);
    var drops = S.statics('rain', W, H, function (rnd) {
      var a = [];
      for (var i = 0; i < 110; i++) {
        a.push({ x: rnd.range(-W * 0.1, W), y: rnd.range(0, H), len: rnd.range(H * 0.02, H * 0.05), sp: rnd.range(0.8, 1.5) });
      }
      return a;
    });
    ctx.strokeStyle = 'rgba(200,225,255,0.55)';
    ctx.lineWidth = Math.max(1.2, W * 0.0022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      var y = (d.y + t * H * 0.75 * d.sp) % (H * 1.1);
      var x = d.x + y * 0.18;
      ctx.moveTo(x, y);
      ctx.lineTo(x - W * 0.012, y + d.len);
    }
    ctx.stroke();
  }

  function drawFog(ctx, W, H, t) {
    ctx.fillStyle = 'rgba(220,230,240,0.22)';
    ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < 4; i++) {
      var y = H * (0.45 + i * 0.14) + Math.sin(t * 0.4 + i) * H * 0.01;
      var alpha = 0.12 + i * 0.05;
      ctx.fillStyle = 'rgba(245,250,255,' + alpha.toFixed(3) + ')';
      ctx.fillRect(0, y, W, H * 0.06);
      ctx.fillStyle = 'rgba(245,250,255,' + (alpha * 0.6).toFixed(3) + ')';
      ctx.fillRect(0, y + H * 0.06, W, H * 0.02);
    }
  }

  // জোনাকি — একবার বানানো পয়েন্ট, শুধু অবস্থান বদলায়
  var flies = null;
  var fliesSize = '';
  function drawFireflies(ctx, W, H, t) {
    var key = Math.round(W) + 'x' + Math.round(H);
    if (!flies || fliesSize !== key) {
      var rnd = U.rng('fireflies|' + key);
      flies = [];
      for (var i = 0; i < 34; i++) {
        flies.push({
          x: rnd.range(0, W),
          y: rnd.range(H * 0.35, H * 0.95),
          r: rnd.range(2.2, 5.5),
          ax: rnd.range(W * 0.02, W * 0.09),
          ay: rnd.range(H * 0.01, H * 0.05),
          sp: rnd.range(0.3, 1.1),
          ph: rnd.range(0, 6.28)
        });
      }
      fliesSize = key;
    }
    for (var f = 0; f < flies.length; f++) {
      var fl = flies[f];
      var x = fl.x + Math.sin(t * fl.sp + fl.ph) * fl.ax;
      var y = fl.y + Math.cos(t * fl.sp * 0.8 + fl.ph) * fl.ay;
      var glow = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + fl.ph));
      ctx.fillStyle = 'rgba(200,255,120,' + (0.18 * glow).toFixed(3) + ')';
      U.circle(ctx, x, y, fl.r * 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(240,255,170,' + (0.9 * glow).toFixed(3) + ')';
      U.circle(ctx, x, y, fl.r);
      ctx.fill();
    }
  }

  function drawSunny(ctx, W, H, t) {
    ctx.fillStyle = 'rgba(255,214,120,0.12)';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.82, -H * 0.05);
    ctx.rotate(Math.sin(t * 0.2) * 0.02);
    ctx.fillStyle = 'rgba(255,246,200,0.14)';
    for (var i = 0; i < 4; i++) {
      U.poly(ctx, [i * W * 0.06, 0, i * W * 0.06 + W * 0.05, 0, i * W * 0.06 + W * 0.2, H * 1.1, i * W * 0.06 + W * 0.11, H * 1.1]);
      ctx.fill();
    }
    ctx.restore();
  }
})(typeof window !== 'undefined' ? window : globalThis);
