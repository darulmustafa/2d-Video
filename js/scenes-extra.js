/*!
 * scenes-extra.js — প্রসিডিউরাল দৃশ্য (৭–১২)
 * ড্রয়িংরুম · মসজিদ · গ্রামের হাট · হাসপাতাল · উৎসব · খেলার মাঠ
 * scenes.js আগে লোড হবে (হেল্পারগুলো ওখানেই)।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = CS.scenes;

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
    // পর্দা দোলে
    var sway = Math.sin(t * 0.9) * W * 0.004;
    ctx.fillStyle = 'rgba(214,120,120,0.75)';
    ctx.beginPath();
    ctx.moveTo(W * 0.05, H * 0.1);
    ctx.quadraticCurveTo(W * 0.11 + sway, H * 0.3, W * 0.09, H * 0.47);
    ctx.lineTo(W * 0.16, H * 0.47);
    ctx.quadraticCurveTo(W * 0.14 + sway, H * 0.28, W * 0.13, H * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W * 0.37, H * 0.1);
    ctx.quadraticCurveTo(W * 0.31 - sway, H * 0.3, W * 0.33, H * 0.47);
    ctx.lineTo(W * 0.26, H * 0.47);
    ctx.quadraticCurveTo(W * 0.28 - sway, H * 0.28, W * 0.29, H * 0.1);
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

    // সোফা
    ctx.fillStyle = '#4f7f96';
    U.rr(ctx, W * 0.12, H * 0.5, W * 0.36, H * 0.16, W * 0.02);
    ctx.fill();
    ctx.fillStyle = '#5f93aa';
    U.rr(ctx, W * 0.14, H * 0.54, W * 0.32, H * 0.1, W * 0.014);
    ctx.fill();
    ctx.fillStyle = '#7cb3c8';
    U.rr(ctx, W * 0.17, H * 0.545, W * 0.08, H * 0.07, W * 0.012);
    ctx.fill();
    U.rr(ctx, W * 0.36, H * 0.545, W * 0.08, H * 0.07, W * 0.012);
    ctx.fill();
    ctx.fillStyle = '#3d6678';
    ctx.fillRect(W * 0.14, H * 0.655, W * 0.03, H * 0.05);
    ctx.fillRect(W * 0.43, H * 0.655, W * 0.03, H * 0.05);

    // টিভি — পর্দা কাঁপছে
    ctx.fillStyle = '#2a2d36';
    U.rr(ctx, W * 0.56, H * 0.46, W * 0.24, H * 0.17, W * 0.008);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,190,255,' + (0.55 + 0.25 * Math.sin(t * 7)).toFixed(3) + ')';
    ctx.fillRect(W * 0.575, H * 0.475, W * 0.21, H * 0.13);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(W * 0.575, H * (0.48 + 0.03 * ((t * 0.8) % 1)), W * 0.21, H * 0.006);
    ctx.fillStyle = '#1b1e26';
    ctx.fillRect(W * 0.6, H * 0.63, W * 0.16, H * 0.012);
    ctx.fillRect(W * 0.64, H * 0.642, W * 0.08, H * 0.03);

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
    ctx.fillStyle = 'rgba(200,90,90,0.55)';
    U.ellipse(ctx, W * 0.5, H * 0.93, W * 0.34, H * 0.045);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,0.6)';
    ctx.lineWidth = Math.max(2, W * 0.004);
    U.ellipse(ctx, W * 0.5, H * 0.93, W * 0.3, H * 0.034);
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
    S.sun(ctx, W, W * 0.18, H * 0.22, Math.min(W, H) * 0.05, t);
    S.clouds(ctx, W, H, t * 0.6, H * 0.12, 3, 0.55, 'mosque');

    // মূল ভবন
    ctx.fillStyle = '#f2ecdf';
    ctx.fillRect(W * 0.16, H * 0.42, W * 0.68, H * 0.44);
    ctx.fillStyle = '#e3dbc9';
    ctx.fillRect(W * 0.16, H * 0.8, W * 0.68, H * 0.06);

    // গম্বুজ
    ctx.fillStyle = '#eee6d4';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,140,110,0.5)';
    ctx.lineWidth = Math.max(2, W * 0.004);
    ctx.stroke();
    // গম্বুজের কলসি
    ctx.fillStyle = '#d8b25e';
    U.circle(ctx, W * 0.5, H * 0.235, W * 0.014);
    ctx.fill();
    ctx.strokeStyle = '#d8b25e';
    ctx.lineWidth = Math.max(3, W * 0.008);
    ctx.beginPath();
    ctx.moveTo(W * 0.5, H * 0.25);
    ctx.lineTo(W * 0.5, H * 0.2);
    ctx.stroke();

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
    var lx = W * 0.86;
    ctx.save();
    ctx.translate(lx, H * 0.3);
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
    S.ground(ctx, W, H, H * 0.86, '#ddd2bd', '#b3a78f', 'mosque.yard');
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1.5, W * 0.003);
    for (var g = 1; g < 5; g++) {
      ctx.beginPath();
      ctx.moveTo(0, H * (0.86 + g * 0.028));
      ctx.lineTo(W, H * (0.86 + g * 0.028));
      ctx.stroke();
    }
  });

  /* --------------------------------------------------------- ৯. গ্রামের হাট --- */
  S.register('market', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#9fd8f5', '#eefaff', H * 0.6);
    S.sun(ctx, W, W * 0.85, H * 0.12, Math.min(W, H) * 0.045, t);
    S.clouds(ctx, W, H, t, H * 0.1, 2, 0.8, 'market');
    S.hills(ctx, W, H, H * 0.52, '#b5dcae', 4, H * 0.04);

    // পেছনের গাছ
    S.tree(ctx, W * 0.06, H * 0.72, H * 0.17, '#4aa361', '#2f7a45');
    S.tree(ctx, W * 0.94, H * 0.72, H * 0.15, '#4aa361', '#2f7a45');

    // স্টল ১ — লাল-সাদা ছাউনি
    drawStall(ctx, W * 0.04, H, W * 0.42, H * 0.3, '#e2566a', t, 0);
    // স্টল ২ — সবুজ-সাদা ছাউনি
    drawStall(ctx, W * 0.52, H, W * 0.42, H * 0.28, '#3fa86a', t, 1);

    // ঝুড়ি ও সবজি
    var baskets = S.statics('market.baskets', W, H, function (rnd) {
      var arr = [];
      for (var i = 0; i < 5; i++) {
        arr.push({
          x: W * (0.1 + i * 0.19),
          y: H * (0.76 + rnd.range(-0.01, 0.01)),
          s: W * rnd.range(0.035, 0.05),
          color: rnd.pick(['#e8892f', '#d64545', '#6aa84f', '#e2b33c'])
        });
      }
      return arr;
    });
    for (var b = 0; b < baskets.length; b++) {
      var bk = baskets[b];
      ctx.fillStyle = '#c79a5b';
      U.ellipse(ctx, bk.x, bk.y, bk.s, bk.s * 0.5);
      ctx.fill();
      ctx.fillStyle = bk.color;
      for (var f = 0; f < 6; f++) {
        var ang2 = (f / 6) * Math.PI * 2;
        U.circle(ctx, bk.x + Math.cos(ang2) * bk.s * 0.5, bk.y - bk.s * 0.25 + Math.sin(ang2) * bk.s * 0.22, bk.s * 0.2);
        ctx.fill();
      }
    }

    // মুরগি হেঁটে বেড়ায়
    var chickenX = ((t * 26) % (W * 1.2)) - W * 0.1;
    var chickenY = H * 0.9;
    ctx.fillStyle = '#f4efe3';
    U.ellipse(ctx, chickenX, chickenY, W * 0.022, H * 0.014);
    ctx.fill();
    U.circle(ctx, chickenX + W * 0.018, chickenY - H * 0.016, W * 0.012);
    ctx.fill();
    ctx.fillStyle = '#d64b3c';
    U.circle(ctx, chickenX + W * 0.019, chickenY - H * 0.026, W * 0.005);
    ctx.fill();
    ctx.fillStyle = '#e2ae37';
    U.poly(ctx, [chickenX + W * 0.028, chickenY - H * 0.017, chickenX + W * 0.04, chickenY - H * 0.014, chickenX + W * 0.028, chickenY - H * 0.011]);
    ctx.fill();

    // মাটি
    S.ground(ctx, W, H, H * 0.86, '#c9ac7d', '#9a7d51', 'market.ground');
  });

  function drawStall(ctx, x, H, w, hgt, color, t, seed) {
    var top = H - hgt;
    // খুঁটি
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(x + w * 0.06, top + H * 0.05, w * 0.02, hgt - H * 0.05);
    ctx.fillRect(x + w * 0.9, top + H * 0.05, w * 0.02, hgt - H * 0.05);
    // টেবিল
    ctx.fillStyle = '#a9773f';
    ctx.fillRect(x + w * 0.03, top + H * 0.16, w * 0.92, H * 0.025);
    // ছাউনি — কাপড় দোলে
    var flap = Math.sin(t * 1.4 + seed * 2) * H * 0.006;
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? color : '#f7f2e6';
      ctx.beginPath();
      ctx.moveTo(x + (i / 8) * w, top - H * 0.02);
      ctx.lineTo(x + ((i + 1) / 8) * w, top - H * 0.02);
      ctx.lineTo(x + ((i + 1) / 8) * w, top + H * 0.05 + ((i + 1) / 8) * flap);
      ctx.lineTo(x + (i / 8) * w, top + H * 0.05 + (i / 8) * flap);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = Math.max(1.5, H * 0.002);
    ctx.beginPath();
    ctx.moveTo(x, top + H * 0.05);
    ctx.lineTo(x + w, top + H * 0.05 + flap);
    ctx.stroke();
  }

  /* ---------------------------------------------------------- ১০. হাসপাতাল --- */
  S.register('hospital', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#b7e4ff', '#f0fbff', H * 0.6);
    S.clouds(ctx, W, H, t, H * 0.1, 3, 0.85, 'hospital');

    // ভবন
    ctx.fillStyle = '#f6f8fa';
    ctx.fillRect(W * 0.1, H * 0.16, W * 0.8, H * 0.7);
    ctx.fillStyle = '#dfe7ee';
    ctx.fillRect(W * 0.1, H * 0.16, W * 0.8, H * 0.02);
    ctx.fillStyle = '#cfd9e2';
    ctx.fillRect(W * 0.1, H * 0.8, W * 0.8, H * 0.06);

    // জানালার সারি
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 6; c++) {
        var wx = W * (0.15 + c * 0.12);
        var wy = H * (0.22 + r * 0.14);
        var lit = (r * 6 + c) % 5 === 0;
        ctx.fillStyle = lit ? 'rgba(255,235,160,0.9)' : '#a9cfe4';
        U.rr(ctx, wx, wy, W * 0.08, H * 0.09, W * 0.004);
        ctx.fill();
      }
    }

    // সাইনবোর্ড + সবুজ ক্রস
    ctx.fillStyle = '#1f7a5c';
    U.rr(ctx, W * 0.36, H * 0.19, W * 0.28, H * 0.075, W * 0.008);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    U.setFont(ctx, Math.round(Math.min(W, H) * 0.038), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('হাসপাতাল', W * 0.5, H * 0.228);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(W * 0.12, H * 0.22, W * 0.05, H * 0.02);
    ctx.fillRect(W * 0.135, H * 0.2, W * 0.02, H * 0.06);

    // অ্যাম্বুলেন্স — বাতি জ্বলে
    var ax = W * 0.62;
    var ay = H * 0.78;
    ctx.fillStyle = '#f4f6f8';
    U.rr(ctx, ax - W * 0.11, ay - H * 0.1, W * 0.22, H * 0.1, W * 0.012);
    ctx.fill();
    ctx.fillStyle = '#d84b4b';
    ctx.fillRect(ax - W * 0.11, ay - H * 0.048, W * 0.22, H * 0.018);
    ctx.fillStyle = '#9fc7e0';
    ctx.fillRect(ax + W * 0.0, ay - H * 0.09, W * 0.07, H * 0.04);
    ctx.fillStyle = '#333a44';
    U.circle(ctx, ax - W * 0.06, ay - H * 0.002, H * 0.022);
    ctx.fill();
    U.circle(ctx, ax + W * 0.06, ay - H * 0.002, H * 0.022);
    ctx.fill();
    ctx.fillStyle = '#8b96a2';
    U.circle(ctx, ax - W * 0.06, ay - H * 0.002, H * 0.009);
    ctx.fill();
    U.circle(ctx, ax + W * 0.06, ay - H * 0.002, H * 0.009);
    ctx.fill();
    if (Math.floor(t * 3) % 2 === 0) {
      ctx.fillStyle = U.glow(ctx, ax - W * 0.02, ay - H * 0.108, W * 0.06, '#ff5a5a', 0.85);
      ctx.fillRect(ax - W * 0.08, ay - H * 0.17, W * 0.12, W * 0.12);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(ax - W * 0.035, ay - H * 0.112, W * 0.03, H * 0.01);
    }

    // হার্টবিট গ্রাফ (একটা জানালায়)
    var hx0 = W * 0.155;
    var hy0 = H * 0.5;
    ctx.strokeStyle = '#2f9e6b';
    ctx.lineWidth = Math.max(2, W * 0.004);
    ctx.beginPath();
    for (var i = 0; i <= 30; i++) {
      var px = hx0 + (i / 30) * W * 0.05;
      var phase = ((i / 30) * 2 + t * 1.6) % 1;
      var spike = phase > 0.45 && phase < 0.55 ? -H * 0.02 : 0;
      if (i === 0) ctx.moveTo(px, hy0 + spike);
      else ctx.lineTo(px, hy0 + spike);
    }
    ctx.stroke();

    // পাম গাছ ও বেঞ্চ
    S.palm(ctx, W * 0.06, H * 0.86, H * 0.3, t);
    ctx.fillStyle = '#a9773f';
    ctx.fillRect(W * 0.78, H * 0.83, W * 0.16, H * 0.012);
    ctx.fillRect(W * 0.79, H * 0.842, W * 0.012, H * 0.04);
    ctx.fillRect(W * 0.92, H * 0.842, W * 0.012, H * 0.04);

    // ফুটপাত
    S.ground(ctx, W, H, H * 0.86, '#d7d9d3', '#a8aaa1', 'hospital.walk');
  });

  /* ---------------------------------------------------- ১১. উৎসব (আতশবাজি) --- */
  S.register('festival', function (ctx, W, H, t) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H * 0.86, '#1a1038', '#5b2b6b');
    ctx.fillRect(0, 0, W, H * 0.86);

    // তারা
    var stars = S.statics('fest.stars', W, H, function (rnd) {
      var arr = [];
      for (var i = 0; i < 60; i++) arr.push({ x: rnd.range(0, W), y: rnd.range(0, H * 0.6), r: rnd.range(1, 3), ph: rnd.range(0, 6.28) });
      return arr;
    });
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      ctx.fillStyle = 'rgba(255,245,220,' + (0.4 + 0.5 * Math.abs(Math.sin(t + st.ph))).toFixed(3) + ')';
      U.circle(ctx, st.x, st.y, st.r);
      ctx.fill();
    }

    // আতশবাজি — নির্ধারিত সময়ে ফোটে
    var events = S.statics('fest.fireworks', W, H, function (rnd) {
      var arr = [];
      for (var k = 0; k < 5; k++) {
        arr.push({
          x: rnd.range(W * 0.15, W * 0.85),
          y: rnd.range(H * 0.12, H * 0.42),
          delay: k * 1.4,
          color: rnd.pick(['#ffd166', '#ff6b9d', '#7ce0ff', '#c084fc', '#7cf29a']),
          size: rnd.range(W * 0.05, W * 0.1)
        });
      }
      return arr;
    });
    for (var e = 0; e < events.length; e++) {
      var ev = events[e];
      var local = ((t + ev.delay) % 7) / 7;
      if (local > 0.55) continue;
      var p = local / 0.55;
      var radius = ev.size * (0.25 + p * 1.1);
      var alpha = 1 - p;
      for (var k2 = 0; k2 < 14; k2++) {
        var ang = (k2 / 14) * Math.PI * 2;
        var dx = ev.x + Math.cos(ang) * radius;
        var dy = ev.y + Math.sin(ang) * radius + p * p * H * 0.05;
        ctx.fillStyle = U.rgba(ev.color, alpha * 0.9);
        U.circle(ctx, dx, dy, Math.max(1.5, W * 0.005 * (1 - p * 0.5)));
        ctx.fill();
        ctx.fillStyle = U.rgba(ev.color, alpha * 0.25);
        U.circle(ctx, dx, dy, Math.max(3, W * 0.012 * (1 - p)));
        ctx.fill();
      }
      if (p < 0.2) {
        ctx.fillStyle = U.glow(ctx, ev.x, ev.y, ev.size * 1.2, ev.color, 0.5 * (1 - p * 5));
        ctx.fillRect(ev.x - ev.size * 1.2, ev.y - ev.size * 1.2, ev.size * 2.4, ev.size * 2.4);
      }
    }

    // আলোর মালা — দোলে
    var bulbs = S.statics('fest.bulbs', W, H, function (rnd) {
      var arr = [];
      for (var i = 0; i <= 16; i++) arr.push({ x: (i / 16) * W, phase: rnd.range(0, 6.28) });
      return arr;
    });
    ctx.strokeStyle = 'rgba(255,240,200,0.5)';
    ctx.lineWidth = Math.max(1.2, W * 0.002);
    ctx.beginPath();
    for (var b = 0; b <= 16; b++) {
      var bx = (b / 16) * W;
      var by = H * 0.1 + Math.sin((b / 16) * Math.PI * 2 + t * 0.8) * H * 0.008;
      if (b === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();
    for (var bb = 0; bb < bulbs.length; bb++) {
      var bu = bulbs[bb];
      var by2 = H * 0.1 + Math.sin((bb / 16) * Math.PI * 2 + t * 0.8) * H * 0.008;
      var on2 = 0.5 + 0.5 * Math.sin(t * 3 + bu.phase);
      ctx.fillStyle = on2 > 0.5 ? 'rgba(255,214,120,0.95)' : 'rgba(255,214,120,0.45)';
      U.circle(ctx, bu.x, by2, W * 0.008);
      ctx.fill();
      if (on2 > 0.5) {
        ctx.fillStyle = U.glow(ctx, bu.x, by2, W * 0.03, '#ffd166', 0.35);
        ctx.fillRect(bu.x - W * 0.03, by2 - W * 0.03, W * 0.06, W * 0.06);
      }
    }

    // পতাকা বানানো (bunting)
    for (var fl = 0; fl < 12; fl++) {
      var fx = W * (0.04 + fl * 0.08);
      var fy = H * 0.19 + Math.sin(fl * 0.8 + t) * H * 0.006;
      ctx.fillStyle = fl % 3 === 0 ? '#ff6b9d' : fl % 3 === 1 ? '#ffd166' : '#7ce0ff';
      U.poly(ctx, [fx, fy, fx + W * 0.045, fy + H * 0.004, fx + W * 0.025, fy + H * 0.035]);
      ctx.fill();
    }

    // মঞ্চ
    ctx.fillStyle = '#8a3d63';
    ctx.fillRect(W * 0.1, H * 0.7, W * 0.8, H * 0.06);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(W * 0.1, H * 0.7, W * 0.8, H * 0.008);

    // মাটি ও মাটির প্রদীপ
    S.ground(ctx, W, H, H * 0.86, '#3b2f4a', '#241c2e', 'fest.ground');
    for (var l = 0; l < 6; l++) {
      var lx2 = W * (0.08 + l * 0.17);
      ctx.fillStyle = '#b0563f';
      U.rr(ctx, lx2 - W * 0.012, H * 0.9, W * 0.024, H * 0.02, W * 0.006);
      ctx.fill();
      var flick = 0.6 + 0.4 * Math.abs(Math.sin(t * 6 + l));
      ctx.fillStyle = U.glow(ctx, lx2, H * 0.89, W * 0.03, '#ffb347', 0.6 * flick);
      ctx.fillRect(lx2 - W * 0.03, H * 0.89 - W * 0.03, W * 0.06, W * 0.06);
      ctx.fillStyle = 'rgba(255,200,90,' + (0.85 * flick).toFixed(3) + ')';
      U.ellipse(ctx, lx2, H * 0.888, W * 0.005, H * 0.008);
      ctx.fill();
    }
  });

  /* ------------------------------------------------------- ১২. খেলার মাঠ --- */
  S.register('playground', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#8ed6ff', '#eaf9ff', H * 0.62);
    S.sun(ctx, W, W * 0.16, H * 0.13, Math.min(W, H) * 0.05, t);
    S.clouds(ctx, W, H, t, H * 0.1, 3, 0.9, 'play');
    S.hills(ctx, W, H, H * 0.42, '#a9d9b0', 6, H * 0.05);

    // মাঠ
    ctx.fillStyle = U.vgrad(ctx, 0, H * 0.44, H, '#83c46b', '#4f9a48');
    ctx.fillRect(0, H * 0.44, W, H * 0.56);
    // কাটা ঘাসের ডোরা
    for (var s = 0; s < 7; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, H * (0.44 + s * 0.06), W, H * 0.06);
    }
    // সাদা দাগ
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.8);
    ctx.lineTo(W, H * 0.8);
    ctx.stroke();

    // গোলপোস্ট
    var gy = H * 0.82;
    ctx.strokeStyle = '#f4f4f4';
    ctx.lineWidth = Math.max(4, W * 0.011);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W * 0.1, gy);
    ctx.lineTo(W * 0.1, gy - H * 0.18);
    ctx.lineTo(W * 0.32, gy - H * 0.18);
    ctx.lineTo(W * 0.32, gy);
    ctx.stroke();
    // জাল
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, W * 0.0022);
    for (var n = 1; n < 7; n++) {
      ctx.beginPath();
      ctx.moveTo(W * (0.1 + n * 0.031), gy - H * 0.18);
      ctx.lineTo(W * (0.1 + n * 0.031), gy);
      ctx.stroke();
    }
    for (var n2 = 1; n2 < 5; n2++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.1, gy - H * 0.18 + n2 * H * 0.036);
      ctx.lineTo(W * 0.32, gy - H * 0.18 + n2 * H * 0.036);
      ctx.stroke();
    }

    // বাউন্স করা বল
    var period = 1.6;
    var bp = (t % period) / period;
    var ballX = W * (0.36 + bp * 0.5);
    var ballY = H * 0.78 - Math.abs(Math.sin(bp * Math.PI)) * H * 0.16;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    U.ellipse(ctx, ballX, H * 0.815, W * 0.03, H * 0.008);
    ctx.fill();
    ctx.fillStyle = '#f7f7f7';
    U.circle(ctx, ballX, ballY, W * 0.026);
    ctx.fill();
    ctx.fillStyle = '#2f2f37';
    U.circle(ctx, ballX - W * 0.008, ballY - W * 0.006, W * 0.006);
    ctx.fill();
    U.circle(ctx, ballX + W * 0.009, ballY + W * 0.004, W * 0.005);
    ctx.fill();

    // পতাকা — ঢেউ খায়
    ctx.fillStyle = '#8a8f98';
    ctx.fillRect(W * 0.88, H * 0.5, W * 0.008, H * 0.34);
    ctx.fillStyle = '#e2566a';
    ctx.beginPath();
    ctx.moveTo(W * 0.888, H * 0.5);
    for (var wv = 0; wv <= 6; wv++) {
      ctx.lineTo(W * 0.888 + (wv / 6) * W * 0.1, H * 0.5 + Math.sin(t * 3 + wv * 0.9) * H * 0.008 + wv * H * 0.006);
    }
    ctx.lineTo(W * 0.888, H * 0.55);
    ctx.closePath();
    ctx.fill();

    // গাছ
    S.tree(ctx, W * 0.04, H * 0.8, H * 0.2, '#3f9e5b', '#2d7c47');
    S.tree(ctx, W * 0.96, H * 0.78, H * 0.16, '#3f9e5b', '#2d7c47');
  });
})(typeof window !== 'undefined' ? window : globalThis);
