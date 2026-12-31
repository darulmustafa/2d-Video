/*!
 * render-subtitle.js — বাংলা সাবটাইটেল আঁকা (নাম-চিপ + সংলাপ)
 *
 * ক্যামেরার বাইরে, স্ক্রিন-স্পেসে আঁকা হয় — তাই জুম/প্যানেও ঠিক জায়গায় থাকে।
 * ৪০০ লাইনের নিয়ম রাখতে renderer.js থেকে আলাদা।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.PALETTE;
  var S = (CS.renderSubtitle = {});

  function draw(ctx, W, H, hit, block) {
    var line = hit.line;
    if (!line) return;
    var local = hit.local;
    // প্রথম ফ্রেমেও সাবটাইটেল দেখা যাবে — ফেড-ইন নেই, শুধু শেষে মৃদু ফেড-আউট
    var appear = 1;
    var fadeOut = U.clamp((line.dur - local) / 0.12, 0, 1);
    var alpha = Math.min(appear, fadeOut);

    // নিচে কালো গ্রেডিয়েন্ট স্ক্রিম
    var scrimTop = H * 0.63;
    ctx.save();
    var scrim = U.vgrad(ctx, 0, Math.round(scrimTop), Math.round(H), 'rgba(0,0,0,0)', 'rgba(0,0,0,0.62)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, scrimTop, W, H - scrimTop);
    ctx.restore();

    var fontSize = Math.min(W, H) * 0.045;
    var maxWidth = W * 0.86;
    U.setFont(ctx, fontSize, '700');
    var lines = U.wrapText(ctx, line.text, maxWidth);
    // খুব বড় সংলাপে ফন্ট ছোট করা (সর্বনিম্ন ৭০%)
    var guard = 0;
    while (lines.length > 3 && fontSize > Math.min(W, H) * 0.03 && guard < 12) {
      fontSize *= 0.94;
      U.setFont(ctx, fontSize, '700');
      lines = U.wrapText(ctx, line.text, maxWidth);
      guard++;
    }

    var lineHeight = fontSize * 1.42;
    var bottomPad = H * 0.055;
    var textBlockH = lines.length * lineHeight;
    var startY = H - bottomPad - textBlockH + lineHeight * 0.75;
    var lift = 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';

    // স্পিকারের নাম — সবুজ, সংলাপের উপরে, পেছনে হালকা কালো ফলক
    if (line.speaker) {
      var nameSize = Math.max(fontSize * 0.6, Math.min(W, H) * 0.026);
      U.setFont(ctx, nameSize, '700');
      var nameY = startY - lineHeight * 0.78 - H * 0.004;
      var nameW = ctx.measureText(line.speaker).width;
      var padX = nameSize * 0.5;
      ctx.save();
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = 'rgba(8,10,16,0.85)';
      U.rr(ctx, W / 2 - nameW / 2 - padX, nameY - nameSize * 0.82, nameW + padX * 2, nameSize * 1.5, nameSize * 0.75);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = P.green;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.lineWidth = Math.max(3, nameSize * 0.2);
      ctx.strokeText(line.speaker, W / 2, nameY);
      ctx.fillText(line.speaker, W / 2, nameY);
    }

    // মূল লেখা — সাদা, কালো আউটলাইন (ব্রাউজারের নিজের বাংলা শেপিং)
    U.setFont(ctx, fontSize, '700');
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.lineWidth = Math.max(4, fontSize * 0.18);
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i < lines.length; i++) {
      var y = startY + i * lineHeight + lift;
      ctx.strokeText(lines[i], W / 2, y);
      ctx.fillText(lines[i], W / 2, y);
    }
    ctx.restore();
  }


  S.draw = draw;
})(typeof window !== 'undefined' ? window : globalThis);
