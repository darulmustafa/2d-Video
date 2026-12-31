/*!
 * ui.js — DOM বানানোর কাজ (টাইমলাইন তালিকা, চরিত্রের কার্ড, সিন ট্যাগ, টোস্ট)
 * এখানে কোনো অ্যাপ-স্টেট নেই — শুধু ডেটা নিয়ে DOM বানায় আর কলব্যাক ডাকে।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var U = CS.utils;
  var UI = (CS.ui = {});

  /** ইমোশন/অ্যাকশনের ছোট চিপ */
  function tagChip(list, key) {
    if (!key || !list) return null;
    var found = null;
    for (var i = 0; i < list.length; i++) if (list[i].key === key) found = list[i];
    if (!found) return null;
    var chip = document.createElement('span');
    chip.className = 'tl-tag';
    chip.textContent = found.emoji + ' ' + found.label;
    chip.title = found.label;
    return chip;
  }

  function sceneInfo(key) {
    for (var i = 0; i < CS.SCENES.length; i++) if (CS.SCENES[i].key === key) return CS.SCENES[i];
    return CS.SCENES[0];
  }

  function weatherInfo(key) {
    for (var i = 0; i < CS.WEATHERS.length; i++) if (CS.WEATHERS[i].key === key) return CS.WEATHERS[i];
    return CS.WEATHERS[0];
  }

  UI.sceneInfo = sceneInfo;
  UI.weatherInfo = weatherInfo;

  /* ---------------------------------------------------------------- টোস্ট --- */

  var toastTimer = 0;

  UI.toast = function (node, message, kind) {
    if (!node) return;
    node.textContent = message;
    node.className = 'toast' + (kind ? ' ' + kind : '');
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      node.hidden = true;
    }, kind === 'err' ? 5200 : 4000);
  };

  /* -------------------------------------------------------------- টাইমলাইন --- */

  /** @param onSeek(seconds) — লাইনে ক্লিক করলে ডাকা হয় */
  UI.buildTimelineList = function (container, timeline, onSeek, onSpeak) {
    container.innerHTML = '';
    if (!timeline || !timeline.lines.length) {
      var empty = document.createElement('p');
      empty.className = 'empty-note';
      empty.textContent = 'স্ক্রিপ্টে সংলাপ লিখলে টাইমলাইন এখানে দেখা যাবে।';
      container.appendChild(empty);
      return;
    }
    var frag = document.createDocumentFragment();
    timeline.lines.forEach(function (line) {
      var row = document.createElement('div');
      row.className = 'timeline-row';
      row.setAttribute('role', 'listitem');
      row.dataset.index = String(line.index);
      row.dataset.start = String(line.start);
      row.tabIndex = 0;

      var idx = document.createElement('span');
      idx.className = 'tl-index';
      idx.textContent = U.bn(line.index + 1);

      var speaker = document.createElement('span');
      speaker.className = 'tl-speaker' + (line.narration ? ' narration' : '');
      speaker.textContent = line.narration ? 'ন্যারেশন' : line.speaker;

      var text = document.createElement('span');
      text.className = 'tl-text';
      text.textContent = line.text;
      text.title = line.text;

      var meta = document.createElement('span');
      meta.className = 'tl-meta';
      var scene = document.createElement('span');
      scene.className = 'tl-scene';
      var info = sceneInfo(line.scene);
      scene.textContent = info.emoji + ' ' + info.label;
      var dur = document.createElement('span');
      dur.textContent = U.secondsBn(line.dur);
      // ইমোশন/অ্যাকশন চিপ — স্ক্রিপ্টে ট্যাগ না দিলেও কী ধরা পড়েছে দেখা যায়
      var emotion = tagChip(CS.EMOTIONS, line.emotion);
      var action = tagChip(CS.ACTIONS, line.action);
      meta.appendChild(scene);
      if (emotion) meta.appendChild(emotion);
      if (action && line.action !== 'idle') meta.appendChild(action);
      meta.appendChild(dur);

      row.appendChild(idx);
      row.appendChild(speaker);
      row.appendChild(text);
      row.appendChild(meta);

      // 🔊 শুধু এই লাইনটা TTS-এ শোনা (স্ক্রিপ্ট রিভিউয়ের জন্য)
      var say = document.createElement('button');
      say.type = 'button';
      say.className = 'tl-speak';
      say.textContent = '🔊';
      say.title = 'এই লাইনটা শুনুন (TTS প্রিভিউ)';
      say.setAttribute('aria-label', 'লাইন ' + U.bn(line.index + 1) + ' TTS-এ শুনুন');
      say.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (onSpeak) onSpeak(line.index);
      });
      say.addEventListener('keydown', function (ev) {
        ev.stopPropagation();
      });
      row.appendChild(say);

      function go() {
        onSeek(parseFloat(row.dataset.start) + 0.01);
      }
      row.addEventListener('click', go);
      row.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          go();
        }
      });
      frag.appendChild(row);
    });
    container.appendChild(frag);
  };

  /** চলমান লাইন হাইলাইট — শুধু বদলালে DOM ছোঁয় */
  UI.highlightLine = function (container, index, playing) {
    var rows = container.querySelectorAll('.timeline-row');
    var activeRow = null;
    for (var i = 0; i < rows.length; i++) {
      var isActive = Number(rows[i].dataset.index) === index;
      if (isActive !== rows[i].classList.contains('active')) {
        rows[i].classList.toggle('active', isActive);
      }
      if (isActive) activeRow = rows[i];
    }
    if (activeRow && playing) {
      var top = activeRow.offsetTop - container.offsetTop;
      if (top < container.scrollTop || top + activeRow.offsetHeight > container.scrollTop + container.clientHeight) {
        container.scrollTop = top - container.clientHeight / 2 + activeRow.offsetHeight / 2;
      }
    }
  };

  /* -------------------------------------------------------------- সিন ট্যাগ --- */

  UI.buildSceneTags = function (container, timeline) {
    container.innerHTML = '';
    if (!timeline) return;
    var seen = {};
    timeline.blocks.forEach(function (block) {
      if (!seen[block.scene]) {
        seen[block.scene] = true;
        var s = sceneInfo(block.scene);
        var chip = document.createElement('span');
        chip.className = 'scene-tag';
        chip.textContent = s.emoji + ' ' + s.label;
        container.appendChild(chip);
      }
      if (block.weather !== 'clear') {
        var key = 'w:' + block.weather;
        if (!seen[key]) {
          seen[key] = true;
          var w = weatherInfo(block.weather);
          var chip2 = document.createElement('span');
          chip2.className = 'scene-tag';
          chip2.textContent = w.emoji + ' ' + w.label;
          container.appendChild(chip2);
        }
      }
    });
  };

  /* ------------------------------------------------------------ চরিত্র কার্ড --- */

  var COLOR_FIELDS = [
    ['skin', 'গা'],
    ['hair', 'চুল'],
    ['dress', 'জামা']
  ];

  /**
   * @param opts { container, names, chars, onChange(name, field, value, previewCanvas) }
   */
  UI.buildCharCards = function (opts) {
    var container = opts.container;
    container.innerHTML = '';
    (opts.names || []).forEach(function (name) {
      var ch = opts.chars[name];
      if (!ch) return;

      var card = document.createElement('div');
      card.className = 'char-card';

      var canvas = document.createElement('canvas');
      canvas.className = 'char-preview';
      canvas.width = 156;
      canvas.height = 192;
      canvas.setAttribute('aria-label', name + ' এর প্রিভিউ');

      var fields = document.createElement('div');
      fields.className = 'char-fields';

      var title = document.createElement('div');
      title.className = 'char-name';
      title.textContent = name;

      var row = document.createElement('div');
      row.className = 'char-row';

      var select = document.createElement('select');
      select.setAttribute('aria-label', name + ' এর ধরন');
      CS.STYLE_ORDER.forEach(function (key) {
        var opt = document.createElement('option');
        opt.value = key;
        opt.textContent = CS.STYLES[key].label;
        if (key === ch.style) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', function () {
        opts.onChange(name, 'style', select.value, canvas);
      });
      row.appendChild(select);

      var colors = document.createElement('div');
      colors.className = 'char-row';
      COLOR_FIELDS.forEach(function (pair) {
        var label = document.createElement('label');
        label.className = 'color-field';
        label.title = pair[1] + 'র রং';
        var input = document.createElement('input');
        input.type = 'color';
        input.value = ch[pair[0]];
        input.setAttribute('aria-label', name + ' এর ' + pair[1] + 'র রং');
        input.addEventListener('input', function () {
          opts.onChange(name, pair[0], input.value, canvas);
        });
        var span = document.createElement('span');
        span.textContent = pair[1];
        label.appendChild(input);
        label.appendChild(span);
        colors.appendChild(label);
      });

      fields.appendChild(title);
      fields.appendChild(row);
      fields.appendChild(colors);
      card.appendChild(canvas);
      card.appendChild(fields);
      container.appendChild(card);

      CS.characters.drawPortrait(canvas.getContext('2d'), ch, canvas.width, canvas.height, 0.7);
    });
  };

  /* -------------------------------------------------------------- ট্রান্সপোর্ট --- */

  UI.syncTransport = function (nodes, time, duration) {
    nodes.timeLabel.textContent = U.clock(time);
    nodes.durationLabel.textContent = U.clock(duration);
    // ড্র্যাগ করার সময় থাম্ব আর ভরা অংশ একসাথে চলে — আগে শুধু ভরা অংশ এগিয়ে যেত
    if (document.activeElement === nodes.scrub) return;
    nodes.scrub.value = String(time);
    UI.paintScrub(nodes.scrub, time, duration);
  };

  /** স্ক্রাবের ভরা অংশ — থাম্বের সাথে হুবহু মিলে যায় */
  UI.paintScrub = function (scrub, value, duration) {
    if (!scrub) return;
    var pct = duration > 0 ? (Number(value) / duration) * 100 : 0;
    pct = Math.max(0, Math.min(100, pct));
    scrub.style.setProperty('--fill', pct.toFixed(2) + '%');
  };

  UI.setPlayingIcon = function (btn, playing) {
    btn.textContent = playing ? '⏸️' : '▶️';
    btn.setAttribute('aria-label', playing ? 'থামান' : 'চালান');
  };
})(typeof window !== 'undefined' ? window : globalThis);
