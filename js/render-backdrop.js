/*!
 * render-backdrop.js — ভিনিয়েট ও খালি-স্ক্রিনের ব্যাকড্রপ
 *
 * renderer.js থেকে আলাদা (ফাইল ছোট রাখতে)। `CS.renderBackdrop` ব্যবহার করে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var B = (CS.renderBackdrop = {});

  /* ------------------------------------------------------------ ভিনিয়েট --- */

  var vignetteGrad = null;
  var vignetteKey = '';

  /** পর্দার কিনারায় হালকা অন্ধকার */
  function vignette(ctx, W, H) {
    var key = W + 'x' + H;
    if (!vignetteGrad || vignetteKey !== key) {
      var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.78);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.34)');
      vignetteGrad = g;
      vignetteKey = key;
    }
    ctx.fillStyle = vignetteGrad;
    ctx.fillRect(0, 0, W, H);
  }

  /* -------------------------------------------------------------- ফাঁকা --- */

  function empty(ctx, W, H) {
    ctx.fillStyle = U.vgrad(ctx, 0, 0, H, '#14161f', '#242b3d');
    ctx.fillRect(0, 0, W, H);
    U.setFont(ctx, Math.round(Math.min(W, H) * 0.045), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('স্ক্রিপ্ট লিখে ভিডিও তৈরি করুন', W / 2, H / 2 - H * 0.02);
    U.setFont(ctx, Math.round(Math.min(W, H) * 0.028), '400');
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('[দৃশ্য: নদীর ঘাট] লিখে শুরু করুন', W / 2, H / 2 + H * 0.04);
  }


  B.vignette = vignette;
  B.empty = empty;
})(typeof window !== 'undefined' ? window : globalThis);
