/*!
 * utils-paint.js — গ্রেডিয়েন্ট ক্যাশ আর আলোর স্প্রাইট (আঁকার গতি বাড়ায়)
 *
 * প্রতি ফ্রেমে নতুন রেডিয়াল গ্রেডিয়েন্ট বানানো ব্যয়বহুল, তাই একবার বানিয়ে
 * ক্যাশ করা হয়। utils.js-এর `CS.utils` object-এই ফাংশনগুলো যোগ হয়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;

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

})(typeof window !== 'undefined' ? window : globalThis);
