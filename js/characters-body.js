/*!
 * characters-body.js — শরীর, হাত-পা, জুতা, ছায়া আর অ্যাকশন-অ্যানিমেশন
 *
 * সব মাপ ১০০০ ইউনিট উচ্চতার সাপেক্ষে (পায়ের নিচে y = ০)।
 * `pose()` অ্যাকশন + সময় দেখে জয়েন্টের কোণ ঠিক করে; বাকি ফাংশনগুলো সেটা আঁকে।
 * মুখ-মণ্ডল characters-draw.js-এ।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var B = (CS.charBody = {});

  var HIP_Y = -330; // কোমরের উচ্চতা (দাঁড়ানো)
  var SHOULDER_Y = -642;
  var SHOULDER_X = 150;
  var HIP_X = 62;
  var THIGH = 172;
  var SHIN = 152;

  /* ---------------------------------------------------------------- পোজ --- */

  /**
   * @param {Object} ch চরিত্র
   * @param {Object} o { action, progress, time, talking, emotion }
   */
  B.pose = function (ch, o) {
    var opts = o || {};
    var action = opts.action || 'idle';
    var p = U.clamp(opts.progress == null ? 0 : opts.progress, 0, 1);
    var t = opts.time || 0;
    var seed = (ch && ch.seed ? ch.seed % 97 : 0) / 97;
    var talking = !!opts.talking;

    var pose = {
      action: action,
      hipY: HIP_Y,
      lean: 0,
      bob: 0,
      headTilt: 0,
      headY: 0,
      hip: [0, 0],
      knee: [0, 0],
      arm: [0.18, 0.18],
      elbow: [0.12, 0.12],
      hand: [0, 0],
      dust: 0,
      shadowW: 1,
      lift: 0,
      sit: 0,
      jump: 0,
      jumpPx: 0
    };

    // শ্বাস-প্রশ্বাস আর হালকা দোলন সব অ্যাকশনেই থাকে
    var breathe = Math.sin(t * 1.7 + seed * 6.28) * (talking ? 6 : 4);
    pose.bob = breathe;

    if (action === 'walk' || action === 'run' || action === 'enter' || action === 'exit') {
      var speed = action === 'run' ? 3.4 : 2.1;
      var amp = action === 'run' ? 0.62 : 0.36;
      var phase = t * speed + seed * 3.1;
      var swing = Math.sin(phase);
      pose.hip = [swing * amp, -swing * amp];
      pose.knee = [
        Math.max(0, -Math.sin(phase + 0.9)) * (action === 'run' ? 1.15 : 0.6),
        Math.max(0, Math.sin(phase + 0.9)) * (action === 'run' ? 1.15 : 0.6)
      ];
      pose.arm = [-swing * amp * 0.85 + 0.22, swing * amp * 0.85 + 0.22];
      pose.elbow = [0.2 + Math.abs(swing) * 0.3, 0.2 + Math.abs(swing) * 0.3];
      pose.bob = Math.abs(Math.sin(phase)) * (action === 'run' ? 16 : 9) - 4;
      pose.lean = action === 'run' ? 0.16 : 0.07;
      pose.headTilt = Math.sin(phase * 0.5) * 0.03;
      pose.dust = action === 'run' ? 0.9 : 0.42;
      pose.shadowW = 1 + Math.abs(Math.sin(phase)) * 0.08;
    } else if (action === 'wave') {
      pose.arm = [0.2, 2.35]; // ডান হাত উপরে
      pose.elbow = [0.16, 0.25 + Math.sin(t * 6) * 0.28];
      pose.hand = [0, Math.sin(t * 6) * 0.2];
      pose.headTilt = 0.05;
      pose.bob = breathe;
    } else if (action === 'point') {
      pose.arm = [0.22, 1.42];
      pose.elbow = [0.16, 0.05];
      pose.hand = [0, -0.1];
      pose.lean = 0.05;
      pose.headTilt = 0.03;
    } else if (action === 'jump') {
      // লাইনের ভেতরে ১–২ বার লাফ
      var cycle = (p * 1.6 + 0.15) % 1;
      var air = Math.sin(Math.PI * U.clamp(cycle, 0, 1));
      pose.jump = air;
      pose.jumpPx = air * 110;
      pose.knee = [air * 0.9, air * 0.9];
      pose.hip = [air * 0.25, -air * 0.25];
      pose.arm = [0.9 + air * 1.2, 0.9 + air * 1.2];
      pose.elbow = [0.3, 0.3];
      pose.shadowW = 1 - air * 0.25;
      pose.lift = 0;
    } else if (action === 'nod') {
      var speedN = Math.max(0, 1 - p * 1.4);
      pose.headY = Math.sin(t * 7) * 14 * speedN;
      pose.headTilt = Math.sin(t * 7) * 0.03 * speedN;
      pose.arm = [0.2, 0.2];
      pose.elbow = [0.3, 0.3];
    } else if (action === 'sit') {
      pose.sit = 1;
      pose.hip = [0.72, -0.72];
      pose.knee = [-1.3, 1.3];
      pose.arm = [0.34, 0.34];
      pose.elbow = [0.95, 0.95];
      pose.lean = -0.04;
      pose.bob = breathe * 0.6;
      pose.shadowW = 1.2;
    } else {
      // idle — হাত সামান্য দোলে, মাথা স্থির
      var sway = Math.sin(t * 1.6 + seed * 4) * 0.05;
      pose.arm = [0.24 + sway, 0.24 - sway];
      pose.elbow = [0.18, 0.18];
      pose.headTilt = Math.sin(t * 1.1 + seed * 2) * 0.02;
    }

    // পায়ের সর্বনিম্ন বিন্দু মাটির নিচে গেলে পুরো চরিত্র সামান্য উপরে
    var groundOffset = pose.sit * 128 - pose.jumpPx;
    var footY = Math.max(B.footY(pose, 0), B.footY(pose, 1)) + groundOffset;
    // দাঁড়ানো/হাঁটায় পা মাটির নিচে গেলে উপরে তোলা হয়; বসায় পা ঠিক মাটিতে বসানো হয়
    pose.lift = pose.sit > 0 ? -footY : footY > 0 ? -footY : 0;
    return pose;
  };

  /** একটা পায়ের শেষ বিন্দুর y (মাটি = ০) */
  B.footY = function (pose, sideIndex) {
    var hip = pose.hip[sideIndex];
    var knee = pose.knee[sideIndex];
    var y = pose.hipY;
    y += Math.cos(hip) * THIGH;
    y += Math.cos(hip + knee) * SHIN;
    return y;
  };

  /* ---------------------------------------------------------------- পা --- */

  function drawLeg(ctx, char, pose, side, index) {
    var isGirl = char.hairStyle === 'long';
    var pants = isGirl ? U.darken(char.skin, -0.06) : U.darken(char.dress, -0.5);
    var shoeColor = isGirl ? '#8f5bd6' : '#33323b';

    ctx.save();
    ctx.translate(side * HIP_X, pose.hipY);
    ctx.rotate(side * pose.hip[index]);
    // থাই
    ctx.fillStyle = pants;
    U.rr(ctx, -27, -6, 54, THIGH + 12, 24);
    ctx.fill();
    // হাঁটু
    ctx.translate(0, THIGH);
    ctx.rotate(side * pose.knee[index]);
    // পায়ের নিচের অংশ
    ctx.fillStyle = U.darken(pants, -0.06);
    U.rr(ctx, -24, -8, 48, SHIN + 10, 22);
    ctx.fill();
    // মোজা/প্যান্টের হেম
    ctx.fillStyle = U.darken(pants, 0.1);
    U.rr(ctx, -26, SHIN - 26, 52, 16, 8);
    ctx.fill();

    // জুতা — সোল, টো-ক্যাপ আর হাইলাইট
    ctx.translate(0, SHIN - 2);
    ctx.fillStyle = shoeColor;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(-30, 8, 18, 10);
    ctx.quadraticCurveTo(46, 10, 44, -6);
    ctx.quadraticCurveTo(40, -18, 12, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = U.darken(shoeColor, -0.35);
    U.rr(ctx, -28, 4, 74, 8, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    U.ellipse(ctx, 2, -6, 18, 5);
    ctx.fill();
    ctx.restore();
  }

  B.legs = function (ctx, char, pose) {
    drawLeg(ctx, char, pose, -1, 0);
    drawLeg(ctx, char, pose, 1, 1);
  };

  /* --------------------------------------------------------------- হাত --- */

  function drawArm(ctx, char, pose, side, index) {
    var sleeve = char.dress;
    var skin = char.skin;
    // বাঁ দিকের হাত বাঁ দিকে খোলে (canvas-এ ধনাত্মক কোণ ঘড়ির কাঁটার দিকে)
    var angle = -side * pose.arm[index];
    var elbow = -side * pose.elbow[index];

    ctx.save();
    ctx.translate(side * SHOULDER_X, SHOULDER_Y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';

    // হাতা — গাঢ় প্রান্ত + মূল রং (ভলিউমের অনুভূতি)
    ctx.strokeStyle = U.darken(sleeve, -0.5);
    ctx.lineWidth = 54;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 150);
    ctx.stroke();
    ctx.strokeStyle = U.hgrad(ctx, -22, 0, 22, U.darken(sleeve, 0.18), U.darken(sleeve, -0.12));
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 148);
    ctx.stroke();

    ctx.translate(0, 148);
    ctx.rotate(elbow);
    // কনুই থেকে কব্জি
    ctx.strokeStyle = U.darken(skin, -0.35);
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 112);
    ctx.stroke();
    ctx.strokeStyle = U.hgrad(ctx, -17, 0, 17, U.darken(skin, 0.1), U.darken(skin, -0.1));
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 112);
    ctx.stroke();

    // হাতের তালু + আঙুল
    ctx.rotate(-side * (pose.hand[index] || 0));
    ctx.translate(0, 122);
    ctx.fillStyle = skin;
    ctx.strokeStyle = U.darken(skin, -0.32);
    ctx.lineWidth = 3;
    U.rr(ctx, -21, -13, 42, 50, 16);
    ctx.fill();
    ctx.stroke();
    // আঙুলগুলো
    ctx.fillStyle = U.darken(skin, 0.04);
    for (var f = -1; f <= 1; f++) {
      U.rr(ctx, f * 13 - 6, 27, 12, 24, 6);
      ctx.fill();
    }
    // বুড়ো আঙুল
    ctx.fillStyle = skin;
    U.rr(ctx, -26, 2, 14, 20, 7);
    ctx.fill();
    ctx.restore();
  }

  B.arms = function (ctx, char, pose) {
    drawArm(ctx, char, pose, -1, 0);
    drawArm(ctx, char, pose, 1, 1);
  };

  /* -------------------------------------------------------------- শরীর --- */

  B.torso = function (ctx, char, pose) {
    var dress = char.dress;
    var isGirl = char.hairStyle === 'long';
    // গ্রেডিয়েন্টে হালকা আলো-ছায়া (উপরে বাঁ দিক থেকে আলো)
    var light = U.darken(dress, 0.2);
    var dark = U.darken(dress, -0.32);

    ctx.save();
    if (pose.lean) ctx.rotate(pose.lean * 0.5);
    ctx.scale(0.92, 1); // শরীর একটু সরু — হাত দুপাশে আলাদা দেখা যায়

    ctx.fillStyle = U.vgrad(ctx, 0, -670, -300, light, dark);
    ctx.strokeStyle = U.darken(dress, -0.5);
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';

    if (isGirl) {
      ctx.beginPath();
      ctx.moveTo(-92, -664);
      ctx.quadraticCurveTo(-150, -640, -142, -500);
      ctx.quadraticCurveTo(-118, -430, -128, -380);
      ctx.lineTo(-208, -300);
      ctx.quadraticCurveTo(-150, -288, 0, -288);
      ctx.quadraticCurveTo(150, -288, 208, -300);
      ctx.lineTo(128, -380);
      ctx.quadraticCurveTo(118, -430, 142, -500);
      ctx.quadraticCurveTo(150, -640, 92, -664);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // কোমরের বেল্ট
      ctx.strokeStyle = U.darken(dress, -0.34);
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-124, -404);
      ctx.quadraticCurveTo(0, -392, 124, -404);
      ctx.stroke();
      // স্কার্টের ভাঁজ
      ctx.strokeStyle = U.darken(dress, -0.22);
      ctx.lineWidth = 4;
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 52, -420);
        ctx.lineTo(i * 84, -310);
        ctx.stroke();
      }
      // বডিসের হাইলাইট
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-64, -620);
      ctx.quadraticCurveTo(-92, -540, -84, -470);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-92, -666);
      ctx.quadraticCurveTo(-158, -646, -164, -540);
      ctx.lineTo(-150, -344);
      ctx.quadraticCurveTo(-150, -318, -120, -318);
      ctx.lineTo(120, -318);
      ctx.quadraticCurveTo(150, -318, 150, -344);
      ctx.lineTo(152, -560);
      ctx.quadraticCurveTo(140, -650, 86, -664);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // কলারের গভীরতা
      ctx.fillStyle = U.darken(dress, 0.28);
      ctx.beginPath();
      ctx.moveTo(-46, -666);
      ctx.lineTo(0, -606);
      ctx.lineTo(46, -666);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = U.darken(dress, -0.12);
      ctx.beginPath();
      ctx.moveTo(-46, -666);
      ctx.lineTo(0, -628);
      ctx.lineTo(46, -666);
      ctx.closePath();
      ctx.fill();
      // কাঁধের রিম-হাইলাইট
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-96, -648);
      ctx.quadraticCurveTo(-146, -614, -150, -556);
      ctx.stroke();
      // জামার ভাঁজ
      ctx.strokeStyle = U.darken(dress, -0.2);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-58, -470);
      ctx.quadraticCurveTo(-52, -400, -62, -336);
      ctx.moveTo(58, -470);
      ctx.quadraticCurveTo(52, -400, 62, -336);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** ঘাড় ও কাঁধের সংযোগ */
  B.neck = function (ctx, char) {
    ctx.save();
    ctx.fillStyle = U.darken(char.skin, -0.12);
    U.rr(ctx, -34, -736, 68, 90, 18);
    ctx.fill();
    ctx.fillStyle = U.darken(char.skin, 0.05);
    U.rr(ctx, -26, -736, 30, 84, 14);
    ctx.fill();
    ctx.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
