/*!
 * scenes-village.js — গ্রাম, নদী, বাজার ও খেত
 * river · teashop · paddy · market
 * scenes.js আগে লোড হবে (হেল্পারগুলো ওখানেই আছে)।
 */

(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.scenes = CS.scenes || {});

  /* ---------------------------------------------------------- ১. নদীর ঘাট --- */
  S.register('river', function (ctx, W, H, t) {
    var hz = H * 0.58;
    var waterBottom = H * 0.8; // পানি এখানেই শেষ, ডাঙা নিচে
    var bankTop = H * CS.scenes.groundOf('river');

    // স্থির স্তর: আকাশ, পাহাড়,দূরের গাছের সারি, পানি — একবারই আঁকা হয়
    function base(g) {
      S.sky(g, W, H, '#9fe2ff', '#eaf9ff', H);
      S.hills(g, W, H, hz - H * 0.02, '#9ed9a6', 3, H * 0.05);

      // দূরের গাছের সারি
      var trees = S.statics('river.trees', W, H, function (rnd) {
        var a = [];
        for (var i = 0; i < 7; i++) a.push({ x: (i + 0.5) * (W / 7) + rnd.range(-30, 30), s: rnd.range(0.035, 0.055) * H });
        return a;
      });
      g.fillStyle = '#86c98a';
      g.fillRect(0, hz - H * 0.005, W, H * 0.03);
      for (var i = 0; i < trees.length; i++) S.tree(g, trees[i].x, hz + H * 0.012, trees[i].s, '#3f9e5b', '#2d7c47');

      // পানি
      g.fillStyle = U.vgrad(g, 0, hz, waterBottom, '#6fc7e8', '#2f7fae');
      g.fillRect(0, hz, W, waterBottom - hz);
    }

    var layer = S.layer('river', W, H, 'base', base);
    if (layer) S.paint(ctx, layer);
    else base(ctx);

    // চলমান: সূর্য, মেঘ
    S.sun(ctx, W, W * 0.8, H * 0.16, Math.min(W, H) * 0.055, t);
    S.clouds(ctx, W, H, t, H * 0.16, 3, 0.9, 'river');

    // ঢেউ
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = Math.max(2, H * 0.003);
    for (var w = 0; w < 12; w++) {
      var wy = hz + (w / 12) * (waterBottom - hz);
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
    var by = hz + (waterBottom - hz) * 0.55 + Math.sin(t * 1.3) * H * 0.008;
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
      ctx.fillRect(0, waterBottom - st * H * 0.018, W * 0.3 - st * W * 0.03, H * 0.02);
    }
    ctx.fillStyle = '#9b9488';
    ctx.fillRect(0, waterBottom - H * 0.072, W * 0.24, H * 0.012);

    // ডাঙা (চরিত্রের পা এখানে)
    S.ground(ctx, W, H, H * 0.855, '#8fcf82', '#4f9a52', 'river.bank');
    // পানির ধারে ছোট ঘাস
    ctx.fillStyle = 'rgba(40,90,48,0.35)';
    ctx.fillRect(0, waterBottom - H * 0.004, W, H * 0.008);
    for (var gt = 0; gt < 26; gt++) {
      var gx = (gt / 26) * W + W * 0.02;
      var base = bankTop + H * (0.012 + ((gt * 37) % 11) / 300);
      ctx.strokeStyle = gt % 2 ? '#3f8b48' : '#5aa85c';
      ctx.lineWidth = Math.max(2, W * 0.0035);
      ctx.beginPath();
      ctx.moveTo(gx, base + H * 0.05);
      ctx.quadraticCurveTo(gx + Math.sin(t + gt) * W * 0.006, base, gx + W * 0.01, base - H * 0.022);
      ctx.stroke();
    }
    S.palm(ctx, W * 0.94, H * 0.92, H * 0.19, t);
    S.palm(ctx, W * 0.05, H * 0.92, H * 0.15, t + 1.4);

    // উড়ন্ত পাখি
    S.bird(ctx, W * (0.2 + 0.02 * Math.sin(t * 0.4)), H * 0.2, Math.min(W, H) * 0.012, t);
    S.bird(ctx, W * (0.29 + 0.02 * Math.sin(t * 0.4 + 1)), H * 0.17, Math.min(W, H) * 0.009, t + 0.5);
  });

  /* ---------------------------------------------------------- ২. চায়ের দোকান --- */
  S.register('teashop', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#bfe9ff', '#f3fbff', H);
    S.clouds(ctx, W, H, t, H * 0.12, 2, 0.82, 'tea');

    // দোকানের পেছনের দিওয়াল (পুরো প্রস্থ, নিচে মাটি পর্যন্ত)
    ctx.fillStyle = '#e8d9bf';
    ctx.fillRect(0, H * 0.3, W, H * 0.56);
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, H * 0.3, W, H * 0.02);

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

    // বেঞ্চ — চরিত্রদের পেছনে
    ctx.fillStyle = '#a2603a';
    U.rr(ctx, W * 0.14, H * 0.66, W * 0.72, H * 0.035, H * 0.01);
    ctx.fill();
    ctx.fillRect(W * 0.17, H * 0.695, W * 0.02, H * 0.16);
    ctx.fillRect(W * 0.81, H * 0.695, W * 0.02, H * 0.16);

    // বাঁ দিকে চায়ের টেবিল (চরিত্রদের আড়ালে পড়ে না)
    var tx = W * 0.02;
    var tw = W * 0.2;
    var ty = H * 0.655;
    ctx.fillStyle = '#f0f4f8';
    U.rr(ctx, tx, ty - H * 0.008, tw, H * 0.008, H * 0.003);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(tx + tw * 0.06, ty, W * 0.016, H * 0.15);
    ctx.fillRect(tx + tw * 0.8, ty, W * 0.016, H * 0.15);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(tx, ty - H * 0.01, tw, H * 0.004);

    // কেটলি + বাষ্প
    var kx = tx + tw * 0.32;
    var ky = ty - H * 0.002;
    ctx.fillStyle = '#b8c2cc';
    U.rr(ctx, kx - W * 0.042, ky - H * 0.048, W * 0.084, H * 0.048, W * 0.012);
    ctx.fill();
    ctx.strokeStyle = '#b8c2cc';
    ctx.lineWidth = Math.max(2, W * 0.007);
    ctx.beginPath();
    ctx.moveTo(kx + W * 0.04, ky - H * 0.04);
    ctx.quadraticCurveTo(kx + W * 0.075, ky - H * 0.05, kx + W * 0.07, ky - H * 0.058);
    ctx.stroke();
    ctx.strokeStyle = '#8b96a1';
    ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath();
    ctx.arc(kx, ky - H * 0.048, W * 0.028, Math.PI, Math.PI * 2);
    ctx.stroke();
    for (var s2 = 0; s2 < 3; s2++) {
      var p2 = ((t * 0.3 + s2 / 3) % 1);
      var sy = ky - H * 0.05 - p2 * H * 0.11;
      var sxx = kx + Math.sin(t * 1.5 + s2 * 2) * W * 0.01 + p2 * W * 0.008;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.4 * (1 - p2)) + ')';
      U.circle(ctx, sxx, sy, W * (0.009 + p2 * 0.018));
      ctx.fill();
    }

    // কাপ + সসার
    for (var c = 0; c < 2; c++) {
      var cx = tx + tw * (0.66 + c * 0.16);
      ctx.fillStyle = '#f4f1e8';
      U.rr(ctx, cx - W * 0.026, ky - H * 0.004, W * 0.052, H * 0.006, H * 0.002);
      ctx.fill();
      ctx.fillStyle = '#fbf9f2';
      U.rr(ctx, cx - W * 0.02, ky - H * 0.028, W * 0.04, H * 0.026, W * 0.005);
      ctx.fill();
      ctx.fillStyle = '#c88a4a';
      ctx.fillRect(cx - W * 0.017, ky - H * 0.024, W * 0.034, H * 0.007);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.15 * Math.sin(t * 1.7 + c)) + ')';
      U.circle(ctx, cx + Math.sin(t * 1.2 + c * 2) * W * 0.004, ky - H * 0.04, W * 0.012);
      ctx.fill();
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
    U.rr(ctx, W * 0.34, H * 0.405, W * 0.32, H * 0.05, H * 0.008);
    ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    U.setFont(ctx, Math.round(H * 0.03), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('চায়ের দোকান', W * 0.5, H * 0.431);

    // মাটি
    S.ground(ctx, W, H, H * 0.8, '#d9b98c', '#a97f52', 'tea.ground');
    // পেছনের মাটির অংশ ঢেকে দেয়, তাই বেঞ্চের পা আবার
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(W * 0.14, H * 0.855, W * 0.72, H * 0.006);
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
})(typeof window !== 'undefined' ? window : globalThis);
