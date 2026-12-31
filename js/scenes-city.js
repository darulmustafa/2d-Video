/*!
 * scenes-city.js — শহর, শিক্ষা ও স্বাস্থ্য
 * street · classroom · hospital
 * scenes.js আগে লোড হবে (হেল্পারগুলো ওখানেই আছে)।
 */

(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.scenes = CS.scenes || {});

  /* -------------------------------------------------------- ৩. শহরের রাস্তা --- */
  S.register('street', function (ctx, W, H, t) {
    // স্থির স্তর: আকাশ, দূরের বিল্ডিং, দোকান, রাস্তা, ফুটপাত
    function base(g) {
    S.sky(g, W, H, '#a9dcff', '#e8f6ff', H);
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
      g.fillStyle = b.tone;
      g.fillRect(b.x, H * 0.62 - b.h, b.w, b.h);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (var wy = 0; wy < Math.floor(b.h / (H * 0.045)); wy++) {
        for (var wx = 0; wx < Math.floor(b.w / (W * 0.035)); wx++) {
          g.fillRect(b.x + W * 0.01 + wx * W * 0.035, H * 0.62 - b.h + H * 0.012 + wy * H * 0.045, W * 0.018, H * 0.022);
        }
      }
    }

    // সামনের দোকান — জানালা, দরজা, ছাউনি
    g.fillStyle = '#e5d3b8';
    g.fillRect(W * 0.05, H * 0.36, W * 0.3, H * 0.34);
    g.fillStyle = '#d3bf9d';
    g.fillRect(W * 0.05, H * 0.36, W * 0.3, H * 0.02);
    g.fillStyle = '#8fb3c4';
    U.rr(g, W * 0.09, H * 0.41, W * 0.1, H * 0.1, W * 0.005);
    g.fill();
    g.strokeStyle = '#b7a484';
    g.lineWidth = Math.max(2, W * 0.004);
    g.stroke();
    g.fillStyle = '#6b7f8c';
    U.rr(g, W * 0.24, H * 0.55, W * 0.08, H * 0.15, W * 0.004);
    g.fill();
    for (var aw = 0; aw < 6; aw++) {
      g.fillStyle = aw % 2 ? '#f2efe6' : '#d2604f';
      U.poly(g, [W * (0.05 + aw * 0.05), H * 0.52, W * (0.1 + aw * 0.05), H * 0.52, W * (0.095 + aw * 0.05), H * 0.57, W * (0.055 + aw * 0.05), H * 0.57]);
      g.fill();
    }
    g.fillStyle = '#3d4a52';
    U.setFont(g, Math.round(Math.min(W, H) * 0.022), '700');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('দোকান', W * 0.13, H * 0.39);

    }

    var layer = S.layer('street', W, H, 'base', base);
    if (layer) S.paint(ctx, layer);
    else base(ctx);

    // চলমান: সূর্য, মেঘ
    S.sun(ctx, W, W * 0.14, H * 0.13, Math.min(W, H) * 0.045, t);
    S.clouds(ctx, W, H, t, H * 0.1, 3, 0.75, 'street');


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

  /* ---------------------------------------------------------- ১০. হাসপাতাল --- */
  S.register('hospital', function (ctx, W, H, t) {
    S.sky(ctx, W, H, '#b7e4ff', '#f0fbff', H);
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
})(typeof window !== 'undefined' ? window : globalThis);
