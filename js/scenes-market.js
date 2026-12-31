/*!
 * scenes-market.js — ৯. গ্রামের হাট (market)
 *
 * scenes.js আগে লোড হবে (হেল্পারগুলো ওখানেই আছে)।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.scenes = CS.scenes || {});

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
