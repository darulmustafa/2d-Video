/*!
 * scenes.js — দৃশ্যের রেজিস্ট্রি, ড্রয়িং হেল্পার আর আবহাওয়ার ওভারলে
 *
 * দৃশ্যগুলো আলাদা ফাইলে `S.register` দিয়ে যোগ হয়:
 *   scenes-village.js — river · teashop · paddy · market
 *   scenes-city.js    — street · classroom · hospital
 *   scenes-home.js    — nightsky · drawingroom · mosque
 *   scenes-festive.js — festival · playground
 *
 * নতুন দৃশ্য যোগ করতে নতুন ফাইলে এভাবে লেখো:
 *   CS.scenes.register('beach', function (ctx, W, H, t) { … });
 * তারপর js/config.js-এ CS.SCENES তালিকায় key ও alias বসাও।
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

  /**
   * দৃশ্যের মাটির রেখা (০–১) — চরিত্রের পা ঠিক এই রেখায় বসে।
   * প্রতিটি দৃশ্য config.js-এ নিজের `ground` মান দেয়; না থাকলে ০.৮৬।
   */
  S.groundOf = function (key) {
    var list = CS.SCENES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === key) return typeof list[i].ground === 'number' ? list[i].ground : 0.86;
    }
    return 0.86;
  };

  /** দৃশ্যের স্থির উপাদান একবারই বানানো হয় (প্রতি ফ্রেমে অ্যালোকেশন নয়) */
  var cache = {};
  S.statics = function (key, W, H, build) {
    var id = key + '|' + Math.round(W) + 'x' + Math.round(H);
    if (!cache[id]) cache[id] = build(U.rng(id));
    return cache[id];
  };

  /*
   * স্থির স্তর — দৃশ্যের অপরিবর্তনীয় অংশ (আকাশ, পাহাড়, ভবন, মাটি) একবার
   * OffscreenCanvas-এ আঁকা হয়, পরে প্রতি ফ্রেমে শুধু drawImage।
   * `build(g)`-এ শুধু সময়-নিরপেক্ষ জিনিস আঁকতে হবে।
   */
  var layers = {};

  S.layer = function (key, W, H, tag, build) {
    var id = key + '|' + tag + '|' + Math.round(W) + 'x' + Math.round(H);
    if (layers[id] !== undefined) return layers[id];
    var cv = null;
    var g = null;
    try {
      if (typeof OffscreenCanvas !== 'undefined') {
        cv = new OffscreenCanvas(Math.round(W), Math.round(H));
        g = cv.getContext('2d');
      } else if (typeof document !== 'undefined' && document.createElement) {
        cv = document.createElement('canvas');
        if (cv && typeof cv.getContext === 'function') {
          cv.width = Math.round(W);
          cv.height = Math.round(H);
          g = cv.getContext('2d');
        } else {
          cv = null;
        }
      }
    } catch (e) {
      cv = null;
      g = null;
    }
    if (!cv || !g) {
      layers[id] = null; // এই ব্রাউজারে অফস্ক্রিন নেই — সরাসরি আঁকা হবে
      return null;
    }
    build(g);
    layers[id] = cv;
    return cv;
  };

  /** স্থির স্তরটি মূল ক্যানভাসে বসানো */
  S.paint = function (ctx, layer) {
    if (layer) ctx.drawImage(layer, 0, 0);
  };

  /** সাইজ বদলালে সব দৃশ্যের ক্যাশ খালি করতে হয় */
  S._clearCache = function () {
    cache = {};
    layers = {};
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
