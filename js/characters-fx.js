/*!
 * characters-fx.js — মাটির ছায়া ও পায়ের ধুলা
 *
 * characters-body.js-এর `CS.charBody` object-এই ফাংশন দুটো যোগ হয়।
 * ছায়া কখনো শরীরের সাথে দোলে না — সবসময় মাটিতে থাকে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var B = CS.charBody;

  /* --------------------------------------------------------------- ছায়া --- */

  B.shadow = function (ctx, pose) {
    var w = 150 * pose.shadowW;
    var h = 26 * (pose.shadowW > 1 ? 1.05 : 1);
    ctx.save();
    ctx.globalAlpha *= 0.9;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    U.ellipse(ctx, 0, -6, w, h);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    U.ellipse(ctx, 0, -12, w * 0.62, h * 0.7);
    ctx.fill();
    ctx.restore();
  };

  /** হাঁটা/দৌড়ানোর সময় পায়ের কাছে ধুলা */
  B.dust = function (ctx, pose, time) {
    if (!pose.dust) return;
    var n = 5;
    ctx.save();
    for (var i = 0; i < n; i++) {
      var phase = (time * (pose.action === 'run' ? 2.6 : 1.6) + i * 0.37) % 1;
      var alpha = (1 - phase) * 0.26 * pose.dust;
      if (alpha <= 0.01) continue;
      var x = (i % 2 ? 1 : -1) * (60 + phase * 70 + i * 6);
      var y = -6 - phase * 26;
      ctx.fillStyle = 'rgba(214,196,168,' + alpha.toFixed(3) + ')';
      U.circle(ctx, x, y, 12 + phase * 22);
      ctx.fill();
    }
    ctx.restore();
  };

})(typeof window !== 'undefined' ? window : globalThis);
