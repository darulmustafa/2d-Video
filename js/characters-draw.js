/*!
 * characters-draw.js — মুখ-মণ্ডল: চোখ, ভুরু, নাক, মুখ, চুল, দাড়ি, চশমা, গাল
 *
 * সব মাপ ১০০০ ইউনিট উচ্চতার সাপেক্ষে (পায়ের নিচে y = ০)।
 * ইমোশন (হাসি/রাগ/দুঃখ/ভয়/অবাক/স্বাভাবিক) অনুযায়ী ভুরুর কোণ, চোখের পাতা,
 * মণির আকার, মুখের বাঁক আর গালের রং বদলায়। শরীর characters-body.js-এ।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var D = (CS.charDraw = {});

  D.H = 1000;
  D.HEAD_R = 136;
  D.HEAD_Y = -796;
  D.EYE_Y = -800;
  D.EYE_X = 49;
  D.MOUTH_Y = -735;

  /** মুখের ৬টি ধাপ: ০ = বন্ধ, ৫ = পুরো খোলা */
  var MOUTHS = [
    { rx: 0, ry: 0 },
    { rx: 14, ry: 7 },
    { rx: 20, ry: 14 },
    { rx: 26, ry: 22 },
    { rx: 31, ry: 30 },
    { rx: 25, ry: 40 }
  ];
  D.MOUTH_STEPS = MOUTHS.length;

  /** ইমোশনের মাপ — সব ফিচার এই টেবিল থেকেই */
  var EMO = {
    neutral: { browLift: 0, browTilt: 0, eyeScale: 1, lid: 0, mouthCurve: 9, mouthWide: 1, teeth: 0.4, blush: 0.2, cheek: 255 },
    happy: { browLift: 9, browTilt: 0.05, eyeScale: 0.95, lid: -2, mouthCurve: 20, mouthWide: 1.1, teeth: 1, blush: 0.34, cheek: 255 },
    sad: { browLift: -8, browTilt: -0.34, eyeScale: 0.9, lid: 5, mouthCurve: -17, mouthWide: 0.94, teeth: 0, blush: 0.12, cheek: 240 },
    angry: { browLift: -16, browTilt: 0.42, eyeScale: 0.86, lid: 3, mouthCurve: -3, mouthWide: 1.02, teeth: 1, blush: 0.3, cheek: 250 },
    scared: { browLift: 16, browTilt: -0.3, eyeScale: 1.14, lid: 0, mouthCurve: -4, mouthWide: 0.66, teeth: 0, blush: 0.08, cheek: 235 },
    surprised: { browLift: 18, browTilt: 0.02, eyeScale: 1.16, lid: 0, mouthCurve: 2, mouthWide: 0.68, teeth: 0.6, blush: 0.18, cheek: 255 }
  };

  D.emo = function (key) {
    return EMO[key] || EMO.neutral;
  };

  D.mouthLevel = function (open) {
    var v = U.clamp(open, 0, 1);
    if (v < 0.06) return 0;
    return Math.min(MOUTHS.length - 1, 1 + Math.floor(v * (MOUTHS.length - 1.001)));
  };

  /* --------------------------------------------------------------- মাথা --- */

  D.head = function (ctx, char) {
    var skin = char.skin;
    var r = D.HEAD_R;
    // কান (মাথার পিছনে, আগে আঁকা)
    ctx.fillStyle = U.darken(skin, -0.1);
    for (var side = -1; side <= 1; side += 2) {
      U.ellipse(ctx, side * (r - 4), D.HEAD_Y + 16, 18, 26);
      ctx.fill();
      ctx.fillStyle = U.darken(skin, -0.25);
      U.ellipse(ctx, side * (r - 2), D.HEAD_Y + 18, 7, 12);
      ctx.fill();
      ctx.fillStyle = U.darken(skin, -0.1);
    }
    // মাথা — রেডিয়াল গ্রেডিয়েন্টে গোলাকার ভলিউম
    var g = ctx.createRadialGradient(-r * 0.35, D.HEAD_Y - r * 0.42, r * 0.2, 0, D.HEAD_Y, r * 1.15);
    g.addColorStop(0, U.darken(skin, 0.16));
    g.addColorStop(0.62, skin);
    g.addColorStop(1, U.darken(skin, -0.2));
    ctx.fillStyle = g;
    U.circle(ctx, 0, D.HEAD_Y, r);
    ctx.fill();
    // থুতনি/গালে হালকা আলো
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    U.ellipse(ctx, -r * 0.34, D.HEAD_Y + 34, 30, 22);
    ctx.fill();
  };

  /* -------------------------------------------------------------- চোখ --- */

  D.eyeOpenAmount = function (time, char) {
    var period = 3.1 + ((char.seed % 90) / 90) * 0.9;
    var offset = ((char.seed % 1000) / 1000) * period;
    var phase = (time + offset) % period;
    var closeAt = period - 0.14;
    if (phase < closeAt) return 1;
    var p = (phase - closeAt) / 0.14;
    return Math.abs(1 - p * 2); // ১ → ০ → ১
  };

  D.eyes = function (ctx, char, time, talking, emotion, gaze) {
    var emo = D.emo(emotion);
    var blink = D.eyeOpenAmount(time, char);
    var open = blink * (emo.eyeScale > 1 ? 1 : 1);
    var look = U.clamp(gaze || 0, -1, 1) * 9 + (talking ? Math.sin(time * 2.1 + (char.seed % 7)) * 2 : 0);

    for (var side = -1; side <= 1; side += 2) {
      var ex = side * D.EYE_X;
      var rx = 31 * Math.min(1.12, emo.eyeScale);
      var ry = 33 * emo.eyeScale * open;
      // সাদা অংশ
      ctx.fillStyle = '#ffffff';
      U.ellipse(ctx, ex, D.EYE_Y, rx, Math.max(2.2, ry));
      ctx.fill();
      if (open > 0.25) {
        // মণি — ভয়/অবাকে ছোট, রাগে সরু
        var pupil = emo === EMO.scared || emo === EMO.surprised ? 12 : 15.5;
        if (emotion === 'angry') pupil = 14.5;
        ctx.save();
        ctx.beginPath();
        U.ellipse(ctx, ex, D.EYE_Y, rx, Math.max(2.2, ry));
        ctx.clip();
        ctx.fillStyle = '#241b17';
        U.circle(ctx, ex + look, D.EYE_Y + 3, pupil);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        U.circle(ctx, ex + look - 5, D.EYE_Y - 5, 4.4);
        ctx.fill();
        // রাগে চোখের উপরে ছায়া
        if (emotion === 'angry') {
          ctx.fillStyle = 'rgba(40,20,20,0.22)';
          U.ellipse(ctx, ex, D.EYE_Y - ry * 0.75, rx, ry * 0.5);
          ctx.fill();
        }
        ctx.restore();
      }
      // উপরের পাপড়ি — ইমোশনে মোটা/পাতলা
      ctx.strokeStyle = U.darken(char.hair, 0.05);
      ctx.lineWidth = emotion === 'sad' ? 5 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      var lidTilt = emotion === 'angry' ? 0.16 : emotion === 'sad' ? 0.1 : 0;
      ctx.arc(ex, D.EYE_Y + emo.lid, 31 * emo.eyeScale, Math.PI * (1.06 + lidTilt), Math.PI * (1.94 - lidTilt));
      ctx.stroke();
      // পলক পড়লে বা দুঃখে নিচের পাতা
      if (open < 0.9 || emotion === 'sad') {
        ctx.strokeStyle = char.skin;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(ex - 30 * emo.eyeScale, D.EYE_Y - 2 + emo.lid * 1.6);
        ctx.lineTo(ex + 30 * emo.eyeScale, D.EYE_Y - 2 + emo.lid * 1.6);
        ctx.stroke();
      }
    }
  };

  /* -------------------------------------------------------------- ভুরু --- */

  D.brows = function (ctx, char, talking, emotion) {
    var emo = D.emo(emotion);
    ctx.strokeStyle = U.darken(char.hair, 0.02);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    var lift = emo.browLift + (talking ? (char.seed % 11) * 0.2 : 0);
    for (var side = -1; side <= 1; side += 2) {
      var innerX = side * (D.EYE_X - 30);
      var outerX = side * (D.EYE_X + 28);
      var innerY = D.EYE_Y - 58 - lift + side * emo.browTilt * 26;
      var outerY = D.EYE_Y - 56 - lift - side * emo.browTilt * 26;
      ctx.beginPath();
      ctx.moveTo(innerX, innerY);
      ctx.quadraticCurveTo(side * D.EYE_X, Math.min(innerY, outerY) - 12, outerX, outerY);
      ctx.stroke();
    }
  };

  /* --------------------------------------------------------------- নাক --- */

  D.nose = function (ctx, char) {
    ctx.strokeStyle = U.darken(char.skin, -0.35);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, D.EYE_Y + 30);
    ctx.quadraticCurveTo(-16, D.EYE_Y + 46, 2, D.EYE_Y + 48);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, D.EYE_Y + 26);
    ctx.lineTo(6, D.EYE_Y + 40);
    ctx.stroke();
  };

  /* --------------------------------------------------------------- মুখ --- */

  D.mouth = function (ctx, level, talking, time, emotion) {
    var emo = D.emo(emotion);
    var y = D.MOUTH_Y;
    var wob = talking ? Math.sin(time * 13) * 1.5 : 0;
    var curve = emo.mouthCurve;

    if (level === 0) {
      // বন্ধ মুখ — ইমোশন অনুযায়ী হাসি/বিষণ্ন/সোজা
      ctx.strokeStyle = '#8a4a3c';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22 * emo.mouthWide, y + (emotion === 'sad' ? -2 : 0));
      if (emotion === 'angry') {
        ctx.quadraticCurveTo(0, y - 4, 22 * emo.mouthWide, y);
      } else {
        ctx.quadraticCurveTo(0, y + curve, 22 * emo.mouthWide, y + (emotion === 'sad' ? -2 : 0));
      }
      ctx.stroke();
      return;
    }

    var shape = MOUTHS[level];
    var rx = shape.rx * emo.mouthWide;
    var ry = shape.ry * (emotion === 'surprised' || emotion === 'scared' ? 1.12 : 1);
    if (emotion === 'sad' || emotion === 'angry') ry *= 0.82;
    var cy = y + 4 + wob;

    // মুখের ভেতর
    ctx.fillStyle = '#6b2a2a';
    U.ellipse(ctx, 0, cy, rx, ry);
    ctx.fill();
    // জিভ
    ctx.fillStyle = '#e2727f';
    U.ellipse(ctx, 0, cy + ry * 0.45, rx * 0.6, ry * 0.4);
    ctx.fill();
    // দাঁত
    if (ry > 12 && emo.teeth > 0.3) {
      ctx.fillStyle = '#fffaf3';
      U.rr(ctx, -rx * 0.8, y - ry * 0.72, rx * 1.6, ry * 0.46 * emo.teeth, 4);
      ctx.fill();
    }
    // ঠোঁটের রেখা — নিচের বাঁক ইমোশন বলে দেয়
    ctx.strokeStyle = '#5c2222';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (curve < 0) {
      ctx.beginPath();
      ctx.moveTo(-rx, cy + ry * 0.2);
      ctx.quadraticCurveTo(0, cy + ry * 0.2 - curve * 0.6, rx, cy + ry * 0.2);
      ctx.stroke();
    }
  };

  /* -------------------------------------------------------------- গাল --- */

  D.blush = function (ctx, char, emotion) {
    var emo = D.emo(emotion);
    var a = emo.blush;
    if (a <= 0.02) return;
    ctx.fillStyle = 'rgba(255,130,130,' + a.toFixed(2) + ')';
    for (var side = -1; side <= 1; side += 2) {
      U.ellipse(ctx, side * (D.EYE_X + 42), D.EYE_Y + 42, 20, 13);
      ctx.fill();
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
