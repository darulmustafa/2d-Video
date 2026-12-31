/*!
 * parser-layout.js — অটো-ডিটেকশন, কাস্টের জায়গা আর সময়-ভিত্তিক খোঁজ
 *
 * parser.js-এর `CS.parser` object-এই ফাংশনগুলো যোগ হয়:
 * detectEmotion/detectAction (সংলাপের শব্দ দেখে), layoutCast/posForDirection
 * (ফ্রেমে কে কোথায়), blockAt/lineAt (রেন্ডারার প্রতি ফ্রেমে ডাকে)।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = CS.parser;

  var MAX_CAST = 6;
  var TIMING = CS.TIMING;
  var norm = P.norm;

  /* ------------------------------------------------ সংলাপ থেকে অটো-ডিটেকশন --- */

  /** কীওয়ার্ড দেখে ইমোশন (না পেলে null) */
  P.detectEmotion = function (text) {
    var t = ' ' + norm(text) + ' ';
    var table = CS.KEYWORD_HINTS.emotion;
    var order = ['surprised', 'scared', 'angry', 'sad', 'happy'];
    for (var i = 0; i < order.length; i++) {
      var words = table[order[i]] || [];
      for (var j = 0; j < words.length; j++) {
        var w = norm(words[j]);
        if (w && t.indexOf(' ' + w) !== -1) return order[i];
      }
    }
    return null;
  };

  /** কীওয়ার্ড দেখে অ্যাকশন (না পেলে null) */
  P.detectAction = function (text) {
    var t = ' ' + norm(text) + ' ';
    var table = CS.KEYWORD_HINTS.action;
    var order = ['run', 'jump', 'wave', 'point', 'sit', 'exit', 'enter', 'walk', 'nod'];
    for (var i = 0; i < order.length; i++) {
      var words = table[order[i]] || [];
      for (var j = 0; j < words.length; j++) {
        var w = norm(words[j]);
        if (w && t.indexOf(' ' + w) !== -1) return order[i];
      }
    }
    return null;
  };

  /* ------------------------------------------------------------- কাস্ট সাজানো --- */

  /** এক ব্লকে ১–৬ জনকে ফ্রেমে ভাগ করে বসানো (০–১ অনুপাত) */
  P.layoutCast = function (cast) {
    var names = cast || [];
    var xs;
    if (names.length <= 1) xs = [0.5];
    else if (names.length === 2) xs = [0.33, 0.67];
    else if (names.length === 3) xs = [0.22, 0.5, 0.78];
    else {
      xs = names.map(function (v, i) {
        return 0.12 + (0.76 * i) / Math.max(1, names.length - 1);
      });
    }
    return names.map(function (name, i) {
      return {
        name: name,
        pos: xs[i],
        // ডান দিকের চরিত্র বাঁ দিকে মুখ করে (একে অপরের দিকে)
        flip: xs[i] > 0.5 + 1e-6
      };
    });
  };

  /** [দিক: বাম/ডান] অনুযায়ী বক্তার জায়গা */
  P.posForDirection = function (key) {
    if (key === 'left') return 0.22;
    if (key === 'right') return 0.78;
    return 0.5;
  };

  /** নির্দিষ্ট সময়ে কোন ব্লক/লাইন (রেন্ডারার ব্যবহার করে) */
  P.blockAt = function (timeline, t) {
    var blocks = timeline.blocks;
    if (!blocks.length) return null;
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (t < b.start + b.dur - 1e-6) {
        return { block: b, index: i, local: Math.max(0, t - b.start) };
      }
    }
    var last = blocks[blocks.length - 1];
    return { block: last, index: blocks.length - 1, local: Math.max(0, t - last.start) };
  };

  /** নির্দিষ্ট সময়ে চলতে থাকা লাইন (সাবটাইটেল/লিপ-সিঙ্ক) */
  P.lineAt = function (block, t) {
    if (!block) return null;
    for (var i = 0; i < block.lines.length; i++) {
      var l = block.lines[i];
      if (t >= l.start - 1e-6 && t < l.start + l.dur - 1e-6) {
        return { line: l, local: t - l.start, progress: U.inv(l.start, l.start + l.dur, t) };
      }
    }
    return null;
  };


  /* --- লেবেল ও লাইন-দৈর্ঘ্য (parser.js থেকে সরানো: ফাইল ছোট রাখতে) --- */

  /** quirks: UI-তে দেখানোর জন্য মানব-পাঠ্য লেবেল */
  P.labelOf = function (list, key) {
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].label;
    return key;
  };

  /* ---------------------------------------------------------- লাইন-দৈর্ঘ্য --- */

  /** §৬: clamp(অক্ষর × 0.085 + 1.5, 2.0, 14.0) */
  P.lineDuration = function (text) {
    var chars = String(text || '').replace(/\s+/g, ' ').trim().length;
    var T = CS.TIMING;
    return U.clamp(chars * T.charFactor + T.base, T.minLine, T.maxLine);
  };

})(typeof window !== 'undefined' ? window : globalThis);
