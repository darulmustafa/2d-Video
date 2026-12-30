/*!
 * scenes-festive.js — উৎসব ও খেলার মাঠ
 * festival · playground
 * scenes.js আগে লোড হবে (হেল্পারগুলো ওখানেই আছে)।
 */

(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.scenes = CS.scenes || {});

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
      for (var k = 0; k < 8; k++) {
        arr.push({
          x: rnd.range(W * 0.15, W * 0.85),
          y: rnd.range(H * 0.12, H * 0.42),
          delay: k * 0.9,
          color: rnd.pick(['#ffd166', '#ff6b9d', '#7ce0ff', '#c084fc', '#7cf29a']),
          size: rnd.range(W * 0.08, W * 0.15)
        });
      }
      return arr;
    });
    for (var e = 0; e < events.length; e++) {
      var ev = events[e];
      var local = ((t + ev.delay) % 5.5) / 5.5;
      if (local > 0.6) continue;
      var p = local / 0.6;
      var radius = ev.size * (0.25 + p * 1.1);
      var alpha = 1 - p;
      for (var k2 = 0; k2 < 20; k2++) {
        var ang = (k2 / 20) * Math.PI * 2;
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
    ctx.moveTo(W * 0.05, gy);
    ctx.lineTo(W * 0.05, gy - H * 0.16);
    ctx.lineTo(W * 0.25, gy - H * 0.16);
    ctx.lineTo(W * 0.25, gy);
    ctx.stroke();
    // জাল
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, W * 0.0022);
    for (var n = 1; n < 7; n++) {
      ctx.beginPath();
      ctx.moveTo(W * (0.05 + n * 0.033), gy - H * 0.16);
      ctx.lineTo(W * (0.05 + n * 0.033), gy);
      ctx.stroke();
    }
    for (var n2 = 1; n2 < 5; n2++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.05, gy - H * 0.16 + n2 * H * 0.032);
      ctx.lineTo(W * 0.25, gy - H * 0.16 + n2 * H * 0.032);
      ctx.stroke();
    }

    // বাউন্স করা বল
    var period = 1.6;
    var bp = (t % period) / period;
    var ballX = W * (0.3 + bp * 0.34);
    var ballY = H * 0.74 - Math.abs(Math.sin(bp * Math.PI)) * H * 0.2;
    var ballR = W * 0.032;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    U.ellipse(ctx, ballX, H * 0.8, ballR * 1.1, H * 0.009);
    ctx.fill();
    ctx.fillStyle = '#f7f7f7';
    U.circle(ctx, ballX, ballY, ballR);
    ctx.fill();
    ctx.fillStyle = '#2f2f37';
    U.star(ctx, ballX, ballY, ballR * 0.42, 5, 0.52);
    ctx.fill();
    for (var patch = 0; patch < 5; patch++) {
      var pa = (patch / 5) * Math.PI * 2 + 0.4;
      ctx.fillStyle = 'rgba(47,47,55,0.85)';
      U.circle(ctx, ballX + Math.cos(pa) * ballR * 0.72, ballY + Math.sin(pa) * ballR * 0.72, ballR * 0.2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1.5, W * 0.002);
    U.circle(ctx, ballX, ballY, ballR);
    ctx.stroke();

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
    S.tree(ctx, W * 0.02, H * 0.72, H * 0.1, '#3f9e5b', '#2d7c47');
    S.tree(ctx, W * 0.98, H * 0.7, H * 0.08, '#3f9e5b', '#2d7c47');
  });
})(typeof window !== 'undefined' ? window : globalThis);
