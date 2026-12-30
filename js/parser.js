/*!
 * parser.js — স্ক্রিপ্ট পার্সার + টাইমলাইন বিল্ডার
 *
 * ইনপুট ফরম্যাট:
 *   [দৃশ্য: নদীর ঘাট]
 *   রাফি: চলো আজ নদীঘাটে বেড়াতে যাই!
 *   [দৃশ্য: চায়ের দোকান] [আবহাওয়া: বৃষ্টি] [ক্যামেরা: জুম]
 *   মিতু: এক কাপ চা দাও ভাই।
 *
 * নিয়ম:
 *   • `নাম: সংলাপ` = এক লাইন সংলাপ, নাম থেকেই চরিত্র তৈরি হয়।
 *   • নাম ছাড়া লাইন = ন্যারেশন (শুধু দৃশ্য + সাবটাইটেল)।
 *   • `[ট্যাগ: মান]` একই লাইনে বা আলাদা লাইনে চলবে, এবং পরের লাইনগুলোতে কার্যকর থাকে।
 *   • `:` আর বাংলা `：` দুটোই কাজ করে।
 *   • অচেনা মান হলে সবচেয়ে কাছের বৈধ মান ধরা হয় — কখনো ক্র্যাশ নয়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var P = (CS.parser = {});

  /* -------------------------------------------------------------- ট্যাগের নাম --- */

  var TAG_KINDS = {
    scene: ['দৃশ্য', 'দৃশ্য:', 'scene', 'সিন'],
    weather: ['আবহাওয়া', 'আবহ', 'weather'],
    camera: ['ক্যামেরা', 'camera', 'ক্যামেরা:']
  };

  var DEFAULT_SCENE = CS.SCENES[0].key;
  var DEFAULT_WEATHER = CS.WEATHERS[0].key;
  var DEFAULT_CAMERA = CS.CAMERAS[0].key;

  /* ---------------------------------------------------------------- ফাজি --- */

  function norm(value) {
    return String(value == null ? '' : value)
      .replace(/[\u200c\u200d]/g, '')
      .replace(/[।!?.,;:'"“”()\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  /** দুই স্ট্রিংয়ের বাইগ্রাম মিল (০–১) */
  function similarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
    var grams = {};
    var i;
    for (i = 0; i < a.length - 1; i++) {
      var ga = a.slice(i, i + 2);
      grams[ga] = (grams[ga] || 0) + 1;
    }
    var hits = 0;
    for (i = 0; i < b.length - 1; i++) {
      var gb = b.slice(i, i + 2);
      if (grams[gb]) {
        grams[gb] -= 1;
        hits += 1;
      }
    }
    return (2 * hits) / (a.length - 1 + b.length - 1);
  }

  /**
   * তালিকা থেকে সবচেয়ে কাছের আইটেম।
   * exact → alias-এর ভেতরে → সাবস্ট্রিং → বাইগ্রাম স্কোর।
   */
  function closest(list, value) {
    var raw = norm(value);
    if (!raw) return null;
    var best = null;
    var bestScore = 0;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var names = [item.key, item.label].concat(item.aliases || []);
      for (var j = 0; j < names.length; j++) {
        var candidate = norm(names[j]);
        if (!candidate) continue;
        var score = 0;
        if (candidate === raw) score = 1;
        else if (raw.indexOf(candidate) !== -1 || candidate.indexOf(raw) !== -1) {
          score = 0.82 + Math.min(candidate.length, raw.length) / (Math.max(candidate.length, raw.length) + 20);
          if (candidate.length <= 2) score = 0; // খুব ছোট শব্দে ভুল মিল এড়াতে
        } else {
          score = similarity(candidate, raw) * 0.8;
        }
        if (score > bestScore) {
          bestScore = score;
          best = item;
        }
      }
    }
    return bestScore >= 0.45 ? best : null;
  }

  P.closestScene = function (value) {
    var hit = closest(CS.SCENES, value);
    return hit ? hit.key : null;
  };
  P.closestWeather = function (value) {
    var hit = closest(CS.WEATHERS, value);
    return hit ? hit.key : null;
  };
  P.closestCamera = function (value) {
    var hit = closest(CS.CAMERAS, value);
    return hit ? hit.key : null;
  };

  /** quirks: UI-তে দেখানোর জন্য মানব-পাঠ্য লেবেল */
  P.labelOf = function (list, key) {
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].label;
    return key;
  };

  /* --------------------------------------------------------------- টেক্সট --- */

  function fullWidthToHalf(text) {
    return String(text).replace(/：/g, ':').replace(/［/g, '[').replace(/］/g, ']');
  }

  /** `[দৃশ্য: এক] [আবহাওয়া: দুই] কথা` → { tags: [...], rest: 'কথা' } */
  function extractTags(line) {
    var tags = [];
    var rest = line.replace(/\[([^\]]*)\]/g, function (whole, inner) {
      var text = String(inner).replace(/：/g, ':').trim();
      if (!text) return ' ';
      var idx = text.indexOf(':');
      var kind = idx === -1 ? '' : text.slice(0, idx).trim();
      var value = idx === -1 ? text : text.slice(idx + 1).trim();
      tags.push({ kind: norm(kind), rawKind: kind, value: value });
      return ' ';
    });
    return { tags: tags, rest: rest.replace(/\s+/g, ' ').trim() };
  }

  /**
   * `নাম: সংলাপ` ভেঙে দেয়। নাম যাচাই: ১–৩০ অক্ষর, বাক্য চিহ্ন নয়, দুই পাশে ফাঁকা।
   */
  function splitSpeaker(text) {
    var idx = text.indexOf(':');
    if (idx <= 0) return null;
    var name = text.slice(0, idx).trim();
    var body = text.slice(idx + 1).trim();
    if (!name || !body) return null;
    if (name.length > 30) return null;
    if (/[।!?]/.test(name)) return null;
    if (name.split(' ').length > 3) return null;
    return { name: name, text: body };
  }

  /* ---------------------------------------------------------- লাইন-দৈর্ঘ্য --- */

  /** §৬: clamp(অক্ষর × 0.085 + 1.5, 2.0, 14.0) */
  P.lineDuration = function (text) {
    var chars = String(text || '').replace(/\s+/g, ' ').trim().length;
    var T = CS.TIMING;
    return U.clamp(chars * T.charFactor + T.base, T.minLine, T.maxLine);
  };

  /* ---------------------------------------------------------------- পার্স --- */

  /**
   * @param {string} script
   * @returns {{blocks:Array, lines:Array, duration:number, characters:Array,
   *            warnings:Array, scenes:Array, stats:Object}}
   */
  P.parseScript = function (script) {
    var raw = fullWidthToHalf(String(script || '')).replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    var rows = raw.split('\n');

    var state = {
      scene: DEFAULT_SCENE,
      weather: DEFAULT_WEATHER,
      camera: DEFAULT_CAMERA
    };

    var lines = [];
    var warnings = [];
    var characterOrder = [];
    var seen = {};
    var time = 0;
    var previousKey = null; // আগের লাইনের দৃশ্য|আবহাওয়া|ক্যামেরা (ব্লক ভাঙার জন্য)

    for (var i = 0; i < rows.length; i++) {
      var rowNo = i + 1;
      var row = rows[i].trim();
      if (!row) continue;
      if (/^\/\//.test(row)) continue; // মন্তব্য

      var cut = extractTags(row);
      var rest = cut.rest;

      // ট্যাগ প্রয়োগ
      var changed = false;
      for (var t = 0; t < cut.tags.length; t++) {
        var tag = cut.tags[t];
        var kind = tag.kind;
        var isScene = TAG_KINDS.scene.indexOf(kind) !== -1 || (!kind && P.closestScene(tag.value));
        var isWeather = TAG_KINDS.weather.indexOf(kind) !== -1;
        var isCamera = TAG_KINDS.camera.indexOf(kind) !== -1;

        if (isScene) {
          var sceneKey = P.closestScene(tag.value);
          if (!sceneKey) {
            warnings.push({
              line: rowNo,
              text: 'দৃশ্য "' + tag.value + '" চেনা যায়নি, আগের দৃশ্য রাখা হয়েছে।'
            });
          } else if (sceneKey !== state.scene) {
            state.scene = sceneKey;
            changed = true;
          }
        } else if (isWeather) {
          var weatherKey = P.closestWeather(tag.value);
          if (!weatherKey) {
            warnings.push({
              line: rowNo,
              text: 'আবহাওয়া "' + tag.value + '" চেনা যায়নি, আগের আবহাওয়া রাখা হয়েছে।'
            });
          } else {
            if (weatherKey !== state.weather) changed = true;
            state.weather = weatherKey;
          }
        } else if (isCamera) {
          var cameraKey = P.closestCamera(tag.value);
          if (!cameraKey) {
            warnings.push({
              line: rowNo,
              text: 'ক্যামেরা "' + tag.value + '" চেনা যায়নি, আগের ক্যামেরা রাখা হয়েছে।'
            });
          } else {
            if (cameraKey !== state.camera) changed = true;
            state.camera = cameraKey;
          }
        } else {
          warnings.push({
            line: rowNo,
            text: 'অচেনা ট্যাগ "' + (tag.rawKind || tag.value) + '" উপেক্ষা করা হয়েছে।'
          });
        }
      }

      if (!rest) continue; // শুধু ট্যাগের লাইন

      var speaker = splitSpeaker(rest);
      var entry = {
        index: lines.length,
        row: rowNo,
        speaker: speaker ? speaker.name : null,
        text: speaker ? speaker.text : rest,
        narration: !speaker,
        scene: state.scene,
        weather: state.weather,
        camera: state.camera,
        start: 0,
        dur: P.lineDuration(speaker ? speaker.text : rest),
        block: -1
      };

      // ব্লক ভাঙা: দৃশ্য/আবহাওয়া/ক্যামেরা বদলালে নতুন ব্লক শুরু
      var key = entry.scene + '|' + entry.weather + '|' + entry.camera;
      entry.newBlock = previousKey === null || changed || key !== previousKey;
      previousKey = key;

      entry.start = time;
      time += entry.dur;
      lines.push(entry);

      if (speaker && !seen[speaker.name]) {
        seen[speaker.name] = true;
        characterOrder.push(speaker.name);
      }
    }

    // ব্লক বানানো
    var blocks = [];
    var current = null;
    lines.forEach(function (line) {
      if (!current || line.newBlock) {
        current = {
          index: blocks.length,
          scene: line.scene,
          weather: line.weather,
          camera: line.camera,
          lines: [],
          cast: [],
          start: line.start,
          dur: 0
        };
        blocks.push(current);
      }
      line.block = current.index;
      current.lines.push(line);
      current.dur += line.dur;
      if (line.speaker && current.cast.indexOf(line.speaker) === -1 && current.cast.length < 2) {
        current.cast.push(line.speaker);
      }
    });

    if (!lines.length) {
      warnings.unshift({ line: 0, text: 'স্ক্রিপ্টে কোনো সংলাপ নেই — উপরে উদাহরণ দেখে লিখুন।' });
    }

    var duration = lines.length ? time : CS.TIMING.minTimeline;

    return {
      lines: lines,
      blocks: blocks,
      duration: duration,
      characters: characterOrder,
      warnings: warnings,
      stats: {
        lineCount: lines.length,
        blockCount: blocks.length,
        characterCount: characterOrder.length,
        sceneCount: countScenes(blocks)
      }
    };
  };

  function countScenes(blocks) {
    var seen = {};
    var n = 0;
    blocks.forEach(function (b) {
      if (!seen[b.scene]) {
        seen[b.scene] = true;
        n += 1;
      }
    });
    return n;
  }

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

  /** স্ক্রিপ্টে যে চরিত্রগুলো আছে (ক্রম ধরে) */
  P.characterNames = function (timeline) {
    return timeline && timeline.characters ? timeline.characters.slice() : [];
  };
})(typeof window !== 'undefined' ? window : globalThis);
