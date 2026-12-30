/*!
 * scenes-home.js — ঘর, রাত ও উপাসনালয়
 * nightsky · drawingroom · mosque
 * scenes.js আগে লোড হবে (হেল্পারগুলো ওখানেই আছে)।
 */

(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.scenes = CS.scenes || {});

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

  /* ---------------------------------------------------------- ৭. ড্রয়িংরুম --- */
  S.register('drawingroom', function (ctx, W, H, t) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H * 0.86, '#f6e9d6', '#e6d3b6');
    ctx.fillRect(0, 0, W, H * 0.86);
    // ওয়েনস্কট
    ctx.fillStyle = '#d8c3a0';
    ctx.fillRect(0, H * 0.55, W, H * 0.31);
    ctx.fillStyle = '#c3ad8a';
    ctx.fillRect(0, H * 0.55, W, H * 0.008);

    // জানালা + পর্দা
    ctx.fillStyle = '#a8d8f0';
    U.rr(ctx, W * 0.08, H * 0.12, W * 0.26, H * 0.3, W * 0.006);
    ctx.fill();
    ctx.strokeStyle = '#b7a484';
    ctx.lineWidth = Math.max(2, W * 0.005);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W * 0.21, H * 0.12);
    ctx.lineTo(W * 0.21, H * 0.42);
    ctx.moveTo(W * 0.08, H * 0.27);
    ctx.lineTo(W * 0.34, H * 0.27);
    ctx.stroke();
    // পর্দার রড
    ctx.fillStyle = '#8a7350';
    ctx.fillRect(W * 0.03, H * 0.095, W * 0.36, H * 0.008);
    U.circle(ctx, W * 0.03, H * 0.099, H * 0.011);
    ctx.fill();
    U.circle(ctx, W * 0.39, H * 0.099, H * 0.011);
    ctx.fill();
    // পর্দা দোলে
    var sway = Math.sin(t * 0.9) * W * 0.004;
    ctx.fillStyle = 'rgba(214,120,120,0.75)';
    ctx.beginPath();
    ctx.moveTo(W * 0.05, H * 0.105);
    ctx.quadraticCurveTo(W * 0.11 + sway, H * 0.3, W * 0.09, H * 0.47);
    ctx.lineTo(W * 0.16, H * 0.47);
    ctx.quadraticCurveTo(W * 0.14 + sway, H * 0.28, W * 0.13, H * 0.105);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W * 0.37, H * 0.105);
    ctx.quadraticCurveTo(W * 0.31 - sway, H * 0.3, W * 0.33, H * 0.47);
    ctx.lineTo(W * 0.26, H * 0.47);
    ctx.quadraticCurveTo(W * 0.28 - sway, H * 0.28, W * 0.29, H * 0.105);
    ctx.closePath();
    ctx.fill();

    // ছবির ফ্রেম (দুইটা)
    ctx.fillStyle = '#b98a55';
    U.rr(ctx, W * 0.44, H * 0.13, W * 0.16, H * 0.17, W * 0.004);
    ctx.fill();
    ctx.fillStyle = '#8ecf9e';
    ctx.fillRect(W * 0.45, H * 0.14, W * 0.14, H * 0.15);
    ctx.fillStyle = '#5aa36f';
    U.poly(ctx, [W * 0.45, H * 0.29, W * 0.5, H * 0.19, W * 0.55, H * 0.29]);
    ctx.fill();

    // দেয়ালঘড়ি — কাঁটা ঘোরে
    var cx = W * 0.78;
    var cy = H * 0.17;
    var cr = Math.min(W, H) * 0.05;
    ctx.fillStyle = '#fffaf0';
    U.circle(ctx, cx, cy, cr);
    ctx.fill();
    ctx.strokeStyle = '#8a7a5c';
    ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.stroke();
    var ang = t * 0.5;
    ctx.strokeStyle = '#3b3327';
    ctx.lineWidth = Math.max(1.5, W * 0.004);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang - Math.PI / 2) * cr * 0.7, cy + Math.sin(ang - Math.PI / 2) * cr * 0.7);
    ctx.stroke();
    ctx.lineWidth = Math.max(3, W * 0.007);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang / 12 - Math.PI / 2) * cr * 0.42, cy + Math.sin(ang / 12 - Math.PI / 2) * cr * 0.42);
    ctx.stroke();

    // সোফা — পেছনের হেলান, দুই হাতল, দুই কুশন
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    U.ellipse(ctx, W * 0.18, H * 0.665, W * 0.17, H * 0.014);
    ctx.fill();
    ctx.fillStyle = '#48768c';
    U.rr(ctx, W * 0.06, H * 0.49, W * 0.24, H * 0.12, W * 0.02);
    ctx.fill();
    ctx.fillStyle = '#5f93aa';
    U.rr(ctx, W * 0.075, H * 0.505, W * 0.21, H * 0.095, W * 0.016);
    ctx.fill();
    // বালিশ
    ctx.save();
    ctx.translate(W * 0.115, H * 0.545);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#e8b17a';
    U.rr(ctx, -W * 0.035, -H * 0.035, W * 0.07, H * 0.07, W * 0.012);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(W * 0.245, H * 0.545);
    ctx.rotate(0.13);
    ctx.fillStyle = '#e8b17a';
    U.rr(ctx, -W * 0.035, -H * 0.035, W * 0.07, H * 0.07, W * 0.012);
    ctx.fill();
    ctx.restore();
    // হাতল
    ctx.fillStyle = '#3f6b80';
    U.rr(ctx, W * 0.025, H * 0.545, W * 0.055, H * 0.095, W * 0.018);
    ctx.fill();
    U.rr(ctx, W * 0.28, H * 0.545, W * 0.055, H * 0.095, W * 0.018);
    ctx.fill();
    // সিট কুশন
    ctx.fillStyle = '#6fa2b8';
    U.rr(ctx, W * 0.04, H * 0.6, W * 0.28, H * 0.05, W * 0.012);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = Math.max(1, W * 0.002);
    ctx.beginPath();
    ctx.moveTo(W * 0.18, H * 0.605);
    ctx.lineTo(W * 0.18, H * 0.645);
    ctx.stroke();
    // পা
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(W * 0.06, H * 0.65, W * 0.02, H * 0.025);
    ctx.fillRect(W * 0.28, H * 0.65, W * 0.02, H * 0.025);

    // টিভি — পর্দা কাঁপছে
    ctx.fillStyle = '#2a2d36';
    U.rr(ctx, W * 0.63, H * 0.42, W * 0.26, H * 0.17, W * 0.008);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,190,255,' + (0.55 + 0.25 * Math.sin(t * 7)).toFixed(3) + ')';
    ctx.fillRect(W * 0.645, H * 0.435, W * 0.23, H * 0.13);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(W * 0.645, H * (0.44 + 0.03 * ((t * 0.8) % 1)), W * 0.23, H * 0.006);
    // টিভির স্ট্যান্ড
    ctx.fillStyle = '#8a5a34';
    U.rr(ctx, W * 0.61, H * 0.6, W * 0.3, H * 0.02, W * 0.006);
    ctx.fill();
    ctx.fillStyle = '#6d4526';
    ctx.fillRect(W * 0.63, H * 0.62, W * 0.02, H * 0.08);
    ctx.fillRect(W * 0.87, H * 0.62, W * 0.02, H * 0.08);
    ctx.fillStyle = '#1b1e26';
    ctx.fillRect(W * 0.7, H * 0.585, W * 0.12, H * 0.012);

    // গাছ
    var px = W * 0.9;
    ctx.fillStyle = '#c0703f';
    U.poly(ctx, [px - W * 0.03, H * 0.72, px + W * 0.03, H * 0.72, px + W * 0.02, H * 0.82, px - W * 0.02, H * 0.82]);
    ctx.fill();
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#4f9a5b' : '#3f8550';
      U.ellipse(ctx, px + Math.cos(a) * W * 0.035, H * 0.68 + Math.sin(a) * H * 0.035, W * 0.03, H * 0.03);
      ctx.fill();
    }

    // মেঝে ও কার্পেট
    S.ground(ctx, W, H, H * 0.86, '#c29a6a', '#94703f', 'room.floor');
    ctx.fillStyle = 'rgba(176,96,88,0.38)';
    U.ellipse(ctx, W * 0.5, H * 0.878, W * 0.33, H * 0.03);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,190,0.45)';
    ctx.lineWidth = Math.max(2, W * 0.004);
    U.ellipse(ctx, W * 0.5, H * 0.878, W * 0.29, H * 0.022);
    ctx.stroke();

    // ধুলোর কণা
    var motes = S.statics('room.motes', W, H, function (rnd) {
      var arr = [];
      for (var k = 0; k < 14; k++) arr.push({ x: rnd.range(W * 0.05, W * 0.4), y: rnd.range(H * 0.15, H * 0.8), r: rnd.range(1.5, 3.6), ph: rnd.range(0, 6) });
      return arr;
    });
    ctx.fillStyle = 'rgba(255,250,220,0.55)';
    for (var m = 0; m < motes.length; m++) {
      var mm = motes[m];
      U.circle(ctx, mm.x + Math.sin(t * 0.6 + mm.ph) * W * 0.015, mm.y - ((t * 8) % (H * 0.2)), mm.r);
      ctx.fill();
    }
  });

  /* --------------------------------------------------------------- ৮. মসজিদ --- */
  S.register('mosque', function (ctx, W, H, t) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H * 0.86, '#ffd9a0', '#ffeccf');
    ctx.fillRect(0, 0, W, H * 0.86);
    S.sun(ctx, W, W * 0.12, H * 0.12, Math.min(W, H) * 0.045, t);
    S.clouds(ctx, W, H, t * 0.6, H * 0.12, 3, 0.55, 'mosque');

    // মূল ভবন
    ctx.fillStyle = '#f2ecdf';
    ctx.fillRect(W * 0.16, H * 0.42, W * 0.68, H * 0.44);
    ctx.fillStyle = '#e3dbc9';
    ctx.fillRect(W * 0.16, H * 0.8, W * 0.68, H * 0.06);
    ctx.fillStyle = '#ddd3bd';
    ctx.fillRect(W * 0.15, H * 0.415, W * 0.7, H * 0.014);

    // গম্বুজ
    ctx.fillStyle = '#eee6d4';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,140,110,0.5)';
    ctx.lineWidth = Math.max(2, W * 0.004);
    ctx.stroke();
    // গম্বুজের চূড়া — সোনালি চাঁদ ও তারা (গম্বুজের ঠিক মাথায়)
    var apexY = Math.max(H * 0.42 - W * 0.17, H * 0.12);
    ctx.strokeStyle = '#d8b25e';
    ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath();
    ctx.moveTo(W * 0.5, apexY);
    ctx.lineTo(W * 0.5, apexY - W * 0.03);
    ctx.stroke();
    ctx.fillStyle = '#e2b95f';
    U.circle(ctx, W * 0.5, apexY - W * 0.05, W * 0.019);
    ctx.fill();
    ctx.fillStyle = '#ffe1a0';
    U.circle(ctx, W * 0.5 + W * 0.007, apexY - W * 0.053, W * 0.015);
    ctx.fill();
    ctx.fillStyle = '#fff2d4';
    U.star(ctx, W * 0.5 + W * 0.026, apexY - W * 0.072, W * 0.008, 5, 0.45);
    ctx.fill();

    // মিনার
    for (var s = -1; s <= 1; s += 2) {
      var mx = W * 0.5 + s * W * 0.3;
      ctx.fillStyle = '#efe7d6';
      ctx.fillRect(mx - W * 0.035, H * 0.24, W * 0.07, H * 0.62);
      ctx.fillStyle = '#e2d8c3';
      ctx.fillRect(mx - W * 0.05, H * 0.36, W * 0.1, H * 0.02);
      ctx.fillRect(mx - W * 0.05, H * 0.54, W * 0.1, H * 0.02);
      ctx.fillStyle = '#d8b25e';
      U.circle(ctx, mx, H * 0.225, W * 0.022);
      ctx.fill();
      // জানালা
      ctx.fillStyle = '#e6d8b4';
      U.rr(ctx, mx - W * 0.022, H * 0.605, W * 0.044, H * 0.12, W * 0.02);
      ctx.fill();
      ctx.fillStyle = '#8fbccd';
      U.rr(ctx, mx - W * 0.014, H * 0.62, W * 0.028, H * 0.09, W * 0.014);
      ctx.fill();
    }

    // খিলান দরজা
    var archs = 3;
    for (var i = 0; i < archs; i++) {
      var ax = W * (0.3 + i * 0.2);
      ctx.fillStyle = '#6f94a8';
      ctx.beginPath();
      ctx.moveTo(ax - W * 0.05, H * 0.86);
      ctx.lineTo(ax - W * 0.05, H * 0.63);
      ctx.quadraticCurveTo(ax, H * 0.55, ax + W * 0.05, H * 0.63);
      ctx.lineTo(ax + W * 0.05, H * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d8c9a8';
      ctx.lineWidth = Math.max(2, W * 0.004);
      ctx.stroke();
    }

    // ঝুলন্ত লণ্ঠন — দোলে
    var lx = W * 0.76;
    ctx.save();
    ctx.translate(lx, H * 0.428);
    ctx.rotate(Math.sin(t * 1.2) * 0.12);
    ctx.strokeStyle = '#7a6a4a';
    ctx.lineWidth = Math.max(1.5, W * 0.002);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, H * 0.09);
    ctx.stroke();
    ctx.fillStyle = U.glow(ctx, 0, H * 0.11, W * 0.07, '#ffd27a', 0.8);
    ctx.fillRect(-W * 0.07, H * 0.11 - W * 0.07, W * 0.14, W * 0.14);
    ctx.fillStyle = '#ffcf75';
    U.poly(ctx, [-W * 0.02, H * 0.095, W * 0.02, H * 0.095, W * 0.028, H * 0.135, -W * 0.028, H * 0.135]);
    ctx.fill();
    ctx.restore();

    // উড়ন্ত পাখি
    S.bird(ctx, W * (0.3 + 0.03 * Math.sin(t * 0.5)), H * 0.16, Math.min(W, H) * 0.012, t);
    S.bird(ctx, W * (0.42 + 0.03 * Math.sin(t * 0.5 + 1)), H * 0.13, Math.min(W, H) * 0.01, t + 0.7);

    // উঠান
    S.ground(ctx, W, H, H * 0.86, '#cfc0a2', '#a2916f', 'mosque.yard');
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1.5, W * 0.003);
    for (var g = 1; g < 5; g++) {
      ctx.beginPath();
      ctx.moveTo(0, H * (0.86 + g * 0.028));
      ctx.lineTo(W, H * (0.86 + g * 0.028));
      ctx.stroke();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
