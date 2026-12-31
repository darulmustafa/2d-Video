/*!
 * utils.js — গণিত ও ড্রয়িং হেল্পার
 * এখানে যা আছে: clamp/lerp, নির্ধারিত র‍্যান্ডম (hash/rng), বাংলা সংখ্যা,
 * এবং Canvas-এর ছোট ছোট হেল্পার (circle, rr, poly, vgrad, darken, টেক্সট ফিট ইত্যাদি)।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = (CS.utils = {});

  /* --------------------------------------------------------------- গণিত --- */

  U.clamp = function (v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  };

  U.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  /** v, [a,b] রেঞ্জের ভেতরে কতটা (০–১), সীমার বাইরে ক্ল্যাম্প */
  U.inv = function (a, b, v) {
    if (b === a) return 0;
    var p = (v - a) / (b - a);
    return p < 0 ? 0 : p > 1 ? 1 : p;
  };

  U.smooth = function (t) {
    t = U.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };

  U.easeOut = function (t) {
    t = U.clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  };

  U.easeIn = function (t) {
    t = U.clamp(t, 0, 1);
    return t * t * t;
  };

  U.easeInOut = function (t) {
    t = U.clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };

  U.easeOutBack = function (t) {
    t = U.clamp(t, 0, 1);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  /** ০–১ সাইন ওয়েভ — শ্বাস-প্রশ্বাস/দোলার জন্য */
  U.pulse = function (t, hz) {
    return 0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2);
  };

  /* ------------------------------------------------------- নির্ধারিত র‍্যান্ডম --- */

  /** স্ট্রিং থেকে ৩২-বিট হ্যাশ (FNV-1a) — একই নামে সবসময় একই চেহারা */
  U.hash = function (str) {
    str = String(str == null ? '' : str);
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  };

  /** mulberry32 — একই সিডে একই আউটপুট, তাই প্রিভিউ আর এক্সপোর্ট হুবহু এক */
  U.rng = function (seed) {
    var state = (typeof seed === 'string' ? U.hash(seed) : seed) >>> 0;
    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      range: function (a, b) {
        return a + (b - a) * next();
      },
      int: function (a, b) {
        return Math.floor(a + (b - a + 1) * next());
      },
      pick: function (arr) {
        return arr[Math.min(arr.length - 1, Math.floor(next() * arr.length))];
      },
      chance: function (p) {
        return next() < p;
      },
      sign: function () {
        return next() < 0.5 ? -1 : 1;
      }
    };
  };

  /* ------------------------------------------------------------- বাংলা সংখ্যা --- */

  var BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

  U.bn = function (value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return BN_DIGITS[+d];
    });
  };

  /** ১২.৩৪ -> "১২.৩" (প্রয়োজন হলে দশমিক বাদ যায়) */
  U.bnDec = function (value, digits) {
    var d = digits == null ? 1 : digits;
    var s = Number(value || 0).toFixed(d);
    if (s.indexOf('.') !== -1) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return U.bn(s);
  };

  /** সেকেন্ড -> "০:০৭" */
  U.clock = function (sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return U.bn(m) + ':' + U.bn(s < 10 ? '0' + s : s);
  };

  U.secondsBn = function (sec) {
    return U.bnDec(sec, 1) + ' সে.';
  };

  U.bytesBn = function (bytes) {
    if (!bytes) return '০ বাইট';
    if (bytes < 1024) return U.bn(Math.round(bytes)) + ' বাইট';
    if (bytes < 1024 * 1024) return U.bnDec(bytes / 1024, 0) + ' কেবি';
    return U.bnDec(bytes / (1024 * 1024), 1) + ' মেগাবাইট';
  };

  /* ---------------------------------------------------------------- রং --- */

  U.hexToRgb = function (hex) {
    var h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  };

  /** "#3b82f6" + 0.5 -> "rgba(59,130,246,0.5)" */
  U.rgba = function (hex, alpha) {
    var c = U.hexToRgb(hex);
    var a = alpha == null ? 1 : alpha;
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
  };

  /** quantity > 0 হলে সাদার দিকে, < 0 হলে কালোর দিকে (0.25 = ২৫%) */
  U.darken = U.shade = function (hex, amount) {
    var c = U.hexToRgb(hex);
    var target = amount > 0 ? 255 : 0;
    var t = Math.abs(amount);
    function ch(v) {
      return Math.round(v + (target - v) * t)
        .toString(16)
        .padStart(2, '0');
    }
    return '#' + ch(c.r) + ch(c.g) + ch(c.b);
  };

  U.mix = function (a, b, t) {
    var ca = U.hexToRgb(a);
    var cb = U.hexToRgb(b);
    function ch(x, y) {
      return Math.round(x + (y - x) * t)
        .toString(16)
        .padStart(2, '0');
    }
    return '#' + ch(ca.r, cb.r) + ch(ca.g, cb.g) + ch(ca.b, cb.b);
  };

  /* -------------------------------------------------------------- পাথ --- */

  U.circle = function (ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, Math.abs(r), 0, Math.PI * 2);
  };

  /** গোলাকার কোণা — ctx.roundRect না থাকলে নিজে পাথ বানায় */
  U.rr = function (ctx, x, y, w, h, r) {
    var rad = Math.min(Math.abs(r == null ? 0 : r), Math.abs(w) / 2, Math.abs(h) / 2);
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  };

  U.ellipse = function (ctx, x, y, rx, ry) {
    ctx.beginPath();
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(Math.abs(rx) || 0.001, Math.abs(ry) || 0.001);
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.restore();
    }
  };

  /** ফ্ল্যাট অ্যারে থেকে পলিগন: poly(ctx, [x1,y1,x2,y2,...]) */
  U.poly = function (ctx, points) {
    ctx.beginPath();
    for (var i = 0; i < points.length; i += 2) {
      if (i === 0) ctx.moveTo(points[0], points[1]);
      else ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
  };

  U.line = function (ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  };

  /** উল্লম্ব গ্রেডিয়েন্ট */
  /*
   * গ্রেডিয়েন্ট ক্যাশ — প্রতি ফ্রেমে নতুন গ্রেডিয়েন্ট বানানো ব্যয়বহুল।
   * প্রতিটি canvas-context-এর জন্য আলাদা Map; সাইজ বদলালে `U.clearGradients(ctx)`।
   */
  var gradCache = typeof WeakMap === 'function' ? new WeakMap() : null;

  function gradStore(ctx) {
    if (!gradCache) return null;
    var store = gradCache.get(ctx);
    if (!store) {
      store = { map: {}, n: 0 };
      gradCache.set(ctx, store);
    }
    return store.map;
  }

  function cacheKey(parts) {
    return parts.join('|');
  }

  /** গ্রেডিয়েন্ট ক্যাশ খালি করা (canvas সাইজ বদলালে) */
  U.clearGradients = function (ctx) {
    if (!gradCache || !ctx) return;
    gradCache.set(ctx, { map: {}, n: 0 });
  };

  /**
   * ক্যাশে রাখা (সীমা ছাড়ালে নিজেই খালি হয়) — চলমান গ্রেডিয়েন্টে মেমরি বাড়ে না।
   */
  function keep(ctx, key, grad) {
    if (!gradCache) return grad;
    var store = gradCache.get(ctx);
    if (!store) return grad;
    if (store.n > 600) {
      store.map = {};
      store.n = 0;
    }
    store.map[key] = grad;
    store.n++;
    return grad;
  }

  U.vgrad = function (ctx, x, y0, y1, colorTop, colorBottom) {
    var store = gradStore(ctx);
    var key = 'v|' + Math.round(x) + '|' + Math.round(y0) + '|' + Math.round(y1) + '|' + colorTop + '|' + colorBottom;
    if (store && store[key]) return store[key];
    var g = ctx.createLinearGradient(x, y0, x, y1);
    g.addColorStop(0, colorTop);
    g.addColorStop(1, colorBottom);
    return keep(ctx, key, g);
  };

  /** অনুভূমিক গ্রেডিয়েন্ট */
  U.hgrad = function (ctx, x0, y, x1, colorLeft, colorRight) {
    var store = gradStore(ctx);
    var key = 'h|' + Math.round(x0) + '|' + Math.round(y) + '|' + Math.round(x1) + '|' + colorLeft + '|' + colorRight;
    if (store && store[key]) return store[key];
    var g = ctx.createLinearGradient(x0, y, x1, y);
    g.addColorStop(0, colorLeft);
    g.addColorStop(1, colorRight);
    return keep(ctx, key, g);
  };

  /** রেডিয়াল আলো/গ্লো */
  U.glow = function (ctx, x, y, r, color, alpha) {
    var a = alpha == null ? 0.9 : alpha;
    var store = gradStore(ctx);
    var key = cacheKey(['g', Math.round(x), Math.round(y), Math.round(r), color, a]);
    if (store && store[key]) return store[key];
    var g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
    g.addColorStop(0, U.rgba(color, a));
    g.addColorStop(1, U.rgba(color, 0));
    return keep(ctx, key, g);
  };

  /*
   * আলোর স্প্রাইট — একবার বানিয়ে বারবার drawImage।
   * প্রতি ফ্রেমে রেডিয়াল গ্রেডিয়েন্ট বানানো অনেক ধীর, বিশেষ করে আতশবাজিতে।
   */
  var sprites = {};

  U.glowSprite = function (color) {
    var key = String(color);
    if (sprites[key] !== undefined) return sprites[key];
    var cv = null;
    var g = null;
    try {
      if (typeof OffscreenCanvas !== 'undefined') {
        cv = new OffscreenCanvas(128, 128);
      } else if (typeof document !== 'undefined' && document.createElement) {
        cv = document.createElement('canvas');
        if (cv) {
          cv.width = 128;
          cv.height = 128;
        }
      }
      if (cv && typeof cv.getContext === 'function') g = cv.getContext('2d');
    } catch (e) {
      cv = null;
      g = null;
    }
    if (!cv || !g) {
      sprites[key] = null;
      return null;
    }
    var grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, U.rgba(color, 1));
    grd.addColorStop(0.5, U.rgba(color, 0.28));
    grd.addColorStop(1, U.rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    sprites[key] = cv;
    return cv;
  };

  /** স্প্রাইট দিয়ে নরম আলো আঁকা (গ্রেডিয়েন্টের চেয়ে দ্রুত) */
  U.glowAt = function (ctx, x, y, r, color, alpha) {
    var a = alpha == null ? 0.9 : alpha;
    if (a <= 0.01 || r <= 0) return;
    var sp = U.glowSprite(color);
    if (!sp) {
      ctx.fillStyle = U.glow(ctx, x, y, r, color, a);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      return;
    }
    var prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * Math.min(1, a);
    ctx.drawImage(sp, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = prev;
  };

  /** পাঁচ কোনার তারা (রাতের আকাশ, আতশবাজি) */
  U.star = function (ctx, x, y, r, points, inner) {
    var spikes = points || 5;
    var ratio = inner == null ? 0.42 : inner;
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var rad = i % 2 === 0 ? r : r * ratio;
      var ang = (Math.PI / spikes) * i - Math.PI / 2;
      var px = x + Math.cos(ang) * rad;
      var py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  /* -------------------------------------------------------------- টেক্সট --- */

  U.FONT_STACK = '"Noto Sans Bengali","Hind Siliguri",system-ui,sans-serif';

  U.setFont = function (ctx, size, weight) {
    ctx.font = (weight || '700') + ' ' + Math.max(1, size) + 'px ' + U.FONT_STACK;
  };

  /** maxSize থেকে ছোট হতে হতে যেখানে লেখা maxWidth-এ আঁটে */
  U.fitFont = function (ctx, text, maxWidth, maxSize, minSize, weight) {
    var size = maxSize;
    var floor = minSize || Math.max(8, maxSize * 0.4);
    U.setFont(ctx, size, weight);
    while (size > floor && ctx.measureText(text).width > maxWidth) {
      size -= Math.max(1, Math.round(maxSize * 0.04));
      U.setFont(ctx, size, weight);
    }
    return size;
  };

  /** শব্দ ধরে লাইন ভাঙা */
  U.wrapText = function (ctx, text, maxWidth) {
    var words = String(text).split(/\s+/).filter(Boolean);
    var lines = [];
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var candidate = line ? line + ' ' + words[i] : words[i];
      if (!line || ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = words[i];
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  /** আউটলাইনসহ লেখা — সাবটাইটেলের জন্য (সাদা টেক্সট, কালো স্ট্রোক) */
  U.outlinedText = function (ctx, text, x, y, fill, stroke, lineWidth) {
    if (stroke) {
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.lineWidth = lineWidth || Math.max(2, ctx.lineWidth || 4);
      ctx.strokeStyle = stroke;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  };

  /* --------------------------------------------------------------- অন্যান্য --- */

  U.debounce = function (fn, ms) {
    var timer = null;
    return function () {
      var args = arguments;
      var self = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(self, args);
      }, ms);
    };
  };

  /** ব্লব থেকে ডাউনলোড — একমাত্র DOM নির্ভর হেল্পার */
  U.download = function (blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 4000);
    return url;
  };

  U.now = function () {
    return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  };

  U.clamp01 = function (v) {
    return U.clamp(v, 0, 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
