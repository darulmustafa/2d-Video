/*!
 * app.js — UI বাইন্ডিং, ইভেন্ট, মেইন লুপ, ইনিশিয়ালাইজ
 * সবার শেষে লোড হয়; বাকি ফাইলগুলোর পাবলিক API এখানেই জোড়া লাগে।
 */
(function (global) {
  'use strict';

  var CS = global.CS;
  var U = CS.utils;
  var ST = CS.storage;

  var state = {
    project: null,
    timeline: null,
    chars: {},
    playing: false,
    time: 0,
    lastNow: 0,
    rafId: 0,
    lastActiveLine: -1,
    recording: null,
    micRecording: false,
    voiceName: '',
    needsRender: true
  };

  var el = {};

  /* ------------------------------------------------------------- ছোট হেল্পার --- */

  function $(id) {
    return document.getElementById(id);
  }

  function toast(message, kind) {
    var t = el.toast;
    if (!t) return;
    t.textContent = message;
    t.className = 'toast' + (kind ? ' ' + kind : '');
    t.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      t.hidden = true;
    }, kind === 'err' ? 5200 : 3200);
  }

  function setStatus(text) {
    if (el.statusBadge) el.statusBadge.textContent = text;
  }

  function sizeOf(key) {
    for (var i = 0; i < CS.SIZES.length; i++) if (CS.SIZES[i].key === key) return CS.SIZES[i];
    return CS.SIZES[0];
  }

  function labelOfScene(key) {
    for (var i = 0; i < CS.SCENES.length; i++) if (CS.SCENES[i].key === key) return CS.SCENES[i];
    return CS.SCENES[0];
  }

  function labelOfWeather(key) {
    for (var i = 0; i < CS.WEATHERS.length; i++) if (CS.WEATHERS[i].key === key) return CS.WEATHERS[i];
    return CS.WEATHERS[0];
  }

  /* -------------------------------------------------------------- প্রজেক্ট --- */

  function loadProject() {
    var saved = ST.load();
    state.project = saved || ST.sanitize(CS.DEFAULT_PROJECT);
    if (!saved) state.project.script = CS.DEFAULT_SCRIPT;
  }

  var scheduleSave = ST.autoSave(
    function () {
      return state.project;
    },
    function () {
      if (el.saveState) {
        el.saveState.textContent = 'সেভ হয়েছে ✓';
        clearTimeout(scheduleSave._t);
        scheduleSave._t = setTimeout(function () {
          if (el.saveState) el.saveState.textContent = 'অটো-সেভ চালু';
        }, 1800);
      }
    },
    700
  );

  /* ------------------------------------------------------------- কন্ট্রোল --- */

  function buildSelects() {
    el.sizeSelect.innerHTML = '';
    CS.SIZES.forEach(function (s) {
      var opt = document.createElement('option');
      opt.value = s.key;
      opt.textContent = s.label;
      el.sizeSelect.appendChild(opt);
    });
    el.fpsSelect.innerHTML = '';
    CS.FPS_OPTIONS.forEach(function (f) {
      var opt = document.createElement('option');
      opt.value = String(f);
      opt.textContent = U.bn(f) + ' fps';
      el.fpsSelect.appendChild(opt);
    });
  }

  function applySize() {
    var s = sizeOf(state.project.size);
    CS.renderer.setSize(s.w, s.h);
    el.sizeHint.textContent = s.hint;
    renderAt(state.time);
  }

  /* ---------------------------------------------------------- টাইমলাইন বানানো --- */

  function buildTimeline(options) {
    var opts = options || {};
    var parsed = CS.parser.parseScript(state.project.script);
    state.timeline = parsed;

    parsed.characters.forEach(function (name) {
      if (!state.project.chars[name]) {
        var ch = CS.characters.get(name);
        state.project.chars[name] = { name: name, style: ch.style, skin: ch.skin, hair: ch.hair, dress: ch.dress };
      }
    });

    state.chars = CS.characters.buildMap(parsed.characters, state.project.chars);
    CS.renderer.setTimeline(parsed, state.chars);

    if (state.time > parsed.duration) state.time = 0;
    el.scrub.max = String(parsed.duration);
    el.durationLabel.textContent = U.clock(parsed.duration);

    renderCharCards();
    renderTimelineList();
    renderSceneTags();

    el.timelineInfo.textContent = parsed.lines.length
      ? U.bn(parsed.lines.length) + ' লাইন · ' + U.clock(parsed.duration)
      : 'খালি টাইমলাইন';

    renderAt(state.time);
    if (opts.announce) {
      setStatus('টাইমলাইন তৈরি হয়েছে');
      toast('টাইমলাইন তৈরি হয়েছে — ' + U.bn(parsed.lines.length) + ' লাইন, ' + U.clock(parsed.duration), 'ok');
    }
    if (parsed.warnings.length) {
      toast(parsed.warnings[0].text, 'err');
    }
    scheduleSave();
  }

  function renderTimelineList() {
    var list = el.timelineList;
    list.innerHTML = '';
    if (!state.timeline || !state.timeline.lines.length) {
      var empty = document.createElement('p');
      empty.className = 'empty-note';
      empty.textContent = 'স্ক্রিপ্টে সংলাপ লিখলে টাইমলাইন এখানে দেখা যাবে।';
      list.appendChild(empty);
      return;
    }
    var frag = document.createDocumentFragment();
    state.timeline.lines.forEach(function (line) {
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
      scene.textContent = labelOfScene(line.scene).emoji + ' ' + labelOfScene(line.scene).label;
      var dur = document.createElement('span');
      dur.textContent = U.secondsBn(line.dur);
      meta.appendChild(scene);
      meta.appendChild(dur);

      row.appendChild(idx);
      row.appendChild(speaker);
      row.appendChild(text);
      row.appendChild(meta);

      row.addEventListener('click', function () {
        seekTo(parseFloat(row.dataset.start) + 0.01);
      });
      row.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          seekTo(parseFloat(row.dataset.start) + 0.01);
        }
      });
      frag.appendChild(row);
    });
    list.appendChild(frag);
    state.lastActiveLine = -1;
    syncActiveRow();
  }

  function renderSceneTags() {
    var wrap = el.sceneTags;
    wrap.innerHTML = '';
    if (!state.timeline) return;
    var seen = {};
    state.timeline.blocks.forEach(function (b) {
      if (seen[b.scene]) return;
      seen[b.scene] = true;
      var scene = labelOfScene(b.scene);
      var chip = document.createElement('span');
      chip.className = 'scene-tag';
      chip.textContent = scene.emoji + ' ' + scene.label;
      wrap.appendChild(chip);
      var w = labelOfWeather(b.weather);
      if (b.weather !== 'clear') {
        var chip2 = document.createElement('span');
        chip2.className = 'scene-tag';
        chip2.textContent = w.emoji + ' ' + w.label;
        wrap.appendChild(chip2);
      }
    });
  }

  /* -------------------------------------------------------------- চরিত্র --- */

  function renderCharCards() {
    var list = el.charList;
    list.innerHTML = '';
    var names = state.timeline ? state.timeline.characters : [];
    el.charCount.textContent = U.bn(names.length) + ' জন';
    el.charEmpty.hidden = names.length > 0;

    names.forEach(function (name) {
      var ch = state.chars[name] || CS.characters.get(name);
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
      row.appendChild(select);

      var colors = document.createElement('div');
      colors.className = 'char-row';

      [['skin', 'গা'], ['hair', 'চুল'], ['dress', 'জামা']].forEach(function (pair) {
        var label = document.createElement('label');
        label.className = 'color-field';
        label.title = pair[1] + 'র রং';
        var input = document.createElement('input');
        input.type = 'color';
        input.value = ch[pair[0]];
        input.setAttribute('aria-label', name + ' এর ' + pair[1] + 'র রং');
        var span = document.createElement('span');
        span.textContent = pair[1];
        label.appendChild(input);
        label.appendChild(span);
        colors.appendChild(label);

        input.addEventListener('input', function () {
          updateChar(name, pair[0], input.value, canvas);
        });
      });

      select.addEventListener('change', function () {
        var defaults = CS.characters.get(name, { style: select.value });
        var rec = state.project.chars[name] || { name: name };
        rec.style = select.value;
        // ধরন বদলালে চুল/জামার ডিফল্ট রংও বদলায়, ব্যবহারকারীর বাছাই থাকলে থাকে
        if (!rec.skin) rec.skin = defaults.skin;
        if (!rec.hair) rec.hair = defaults.hair;
        if (!rec.dress) rec.dress = defaults.dress;
        if (select.value === 'old') rec.hair = '#d9d9d9';
        state.project.chars[name] = rec;
        rebuildChars();
        renderCharCards();
        renderAt(state.time);
        scheduleSave();
      });

      fields.appendChild(title);
      fields.appendChild(row);
      fields.appendChild(colors);
      card.appendChild(canvas);
      card.appendChild(fields);
      list.appendChild(card);

      CS.characters.drawPortrait(canvas.getContext('2d'), ch, canvas.width, canvas.height, 0.7);
    });
  }

  function updateChar(name, field, value, canvas) {
    var rec = state.project.chars[name] || { name: name };
    rec[field] = value;
    state.project.chars[name] = rec;
    rebuildChars();
    if (canvas) {
      CS.characters.drawPortrait(canvas.getContext('2d'), state.chars[name], canvas.width, canvas.height, 0.7);
    }
    renderAt(state.time);
    scheduleSave();
  }

  function rebuildChars() {
    if (!state.timeline) return;
    state.chars = CS.characters.buildMap(state.timeline.characters, state.project.chars);
    CS.renderer.setTimeline(state.timeline, state.chars);
  }

  /* ------------------------------------------------------------- প্লেব্যাক --- */

  function renderAt(t) {
    state.time = U.clamp(t, 0, state.timeline ? state.timeline.duration : 0);
    CS.renderer.renderFrame(state.time);
    syncTransport();
    syncActiveRow();
  }

  function syncTransport() {
    var dur = state.timeline ? state.timeline.duration : 0;
    el.timeLabel.textContent = U.clock(state.time);
    el.durationLabel.textContent = U.clock(dur);
    if (document.activeElement !== el.scrub) {
      el.scrub.value = String(state.time);
    }
    var pct = dur > 0 ? (state.time / dur) * 100 : 0;
    el.scrub.style.setProperty('--fill', pct.toFixed(2) + '%');
  }

  function syncActiveRow() {
    if (!state.timeline) return;
    var at = CS.parser.blockAt(state.timeline, state.time);
    var hit = at ? CS.parser.lineAt(at.block, state.time) : null;
    var index = hit ? hit.line.index : -1;
    if (index === state.lastActiveLine) return;
    state.lastActiveLine = index;
    var rows = el.timelineList.querySelectorAll('.timeline-row');
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('active', Number(rows[i].dataset.index) === index);
      if (Number(rows[i].dataset.index) === index && state.playing) {
        var row = rows[i];
        var box = el.timelineList;
        var top = row.offsetTop - box.offsetTop;
        if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) {
          box.scrollTop = top - box.clientHeight / 2 + row.offsetHeight / 2;
        }
      }
    }
  }

  function play() {
    if (!state.timeline || !state.timeline.lines.length) {
      toast('আগে স্ক্রিপ্ট লিখে "ভিডিও তৈরি করুন" চাপুন।', 'err');
      return;
    }
    if (state.playing) return;
    if (state.time >= state.timeline.duration - 0.05) state.time = 0;
    CS.audio.unlock();
    state.playing = true;
    state.lastNow = U.now();
    el.playBtn.textContent = '⏸️';
    el.playBtn.setAttribute('aria-label', 'থামান');
    setStatus('চলছে…');
    if (CS.audio.hasAudio()) CS.audio.play(state.time);
    tick();
  }

  function pause() {
    state.playing = false;
    el.playBtn.textContent = '▶️';
    el.playBtn.setAttribute('aria-label', 'চালান');
    CS.audio.pause();
    CS.audio.stopSpeaking();
    setStatus('বিরতি');
    renderAt(state.time);
  }

  function togglePlay() {
    if (state.playing) pause();
    else play();
  }

  function seekTo(t) {
    var wasPlaying = state.playing;
    state.playing = false;
    el.playBtn.textContent = '▶️';
    var clamped = U.clamp(t, 0, state.timeline ? state.timeline.duration : 0);
    renderAt(clamped);
    if (CS.audio.hasAudio()) {
      CS.audio.seek(clamped);
      if (wasPlaying) {
        state.playing = true;
        state.lastNow = U.now();
        el.playBtn.textContent = '⏸️';
        CS.audio.play(clamped);
        tick();
      }
    } else if (wasPlaying) {
      play();
    }
  }

  function tick() {
    if (!state.playing) return;
    var now = U.now();
    var dt = Math.min(0.1, (now - state.lastNow) / 1000); // ০.১ সে. ক্ল্যাম্প
    state.lastNow = now;
    state.time += dt;
    var dur = state.timeline ? state.timeline.duration : 0;
    if (state.time >= dur) {
      state.time = dur;
      CS.renderer.renderFrame(dur - 0.001);
      syncTransport();
      pause();
      setStatus('শেষ হয়েছে');
      return;
    }
    CS.renderer.renderFrame(state.time);
    syncTransport();
    syncActiveRow();
    state.rafId = requestAnimationFrame(tick);
  }

  /* -------------------------------------------------------------- রেকর্ডিং --- */

  function updateFormatBadge() {
    var info = CS.recorder.describe();
    el.formatBadge.textContent = info.text;
    el.formatBadge.className = 'badge ' + (info.mp4 ? '' : 'warn');
    el.formatBadge.title = info.detail;
    if (!info.ok) {
      el.recordBtn.disabled = true;
    }
  }

  function startRecording() {
    if (state.recording) return;
    if (!state.timeline || !state.timeline.lines.length) {
      toast('আগে টাইমলাইন তৈরি করুন।', 'err');
      return;
    }
    CS.audio.unlock();
    pause();
    state.time = 0;
    renderAt(0);
    el.downloadLink.hidden = true;
    el.recordBtn.disabled = true;
    el.recordStopBtn.hidden = false;
    el.recordProgressWrap.hidden = false;
    el.recordProgress.style.width = '0%';
    el.recordStatus.textContent = 'রেকর্ডিং শুরু হচ্ছে…';
    setStatus('রেকর্ডিং চলছে');

    try {
      state.recording = CS.recorder.start({
        canvas: el.stage,
        fps: state.project.fps,
        duration: state.timeline.duration,
        onProgress: function (t, total) {
          var pct = total ? (t / total) * 100 : 0;
          el.recordProgress.style.width = pct.toFixed(1) + '%';
          el.recordStatus.textContent =
            'রেকর্ডিং ' + U.bn(Math.round(pct)) + '% · ' + U.clock(t) + ' / ' + U.clock(total);
        },
        onDone: finishRecording,
        onError: function (err) {
          resetRecordUI();
          toast(err && err.message ? err.message : 'রেকর্ডিংয়ে সমস্যা হয়েছে।', 'err');
          setStatus('রেকর্ডিং ব্যর্থ');
        }
      });
    } catch (err) {
      resetRecordUI();
      toast(err && err.message ? err.message : 'রেকর্ডিং চালু করা যায়নি।', 'err');
    }
  }

  function finishRecording(result) {
    resetRecordUI();
    if (!result || result.canceled) {
      setStatus('রেকর্ডিং বাতিল');
      toast('রেকর্ডিং বাতিল হয়েছে।');
      return;
    }
    var ext = result.ext || 'webm';
    el.downloadLink.href = result.url;
    el.downloadLink.download = 'cartoon-video.' + ext;
    el.downloadLink.textContent = '⬇️ ডাউনলোড (' + ext.toUpperCase() + ' · ' + U.bytesBn(result.size) + ')';
    el.downloadLink.hidden = false;
    el.recordStatus.textContent = 'তৈরি হয়েছে · ' + U.bytesBn(result.size);
    setStatus('ভিডিও তৈরি হয়েছে ✓');
    toast('ভিডিও তৈরি! ডাউনলোড লিংকে চাপুন (' + U.bytesBn(result.size) + ')', 'ok');
    CS.renderer.renderFrame(state.time);
  }

  function resetRecordUI() {
    state.recording = null;
    el.recordBtn.disabled = false;
    el.recordStopBtn.hidden = true;
    el.recordProgressWrap.hidden = true;
  }

  /* ---------------------------------------------------------------- ভয়েস --- */

  function updateVoiceUI(info) {
    el.voiceState.textContent = CS.audio.hasAudio() ? 'ভয়েস: ' + (info || CS.audio.getName()) : 'ভয়েস নেই';
    el.voiceClearBtn.disabled = !CS.audio.hasAudio();
    if (CS.audio.hasAudio()) {
      var d = CS.audio.getDuration();
      el.voiceInfo.textContent =
        'ভয়েস লোড হয়েছে' + (d ? ' (' + U.secondsBn(d) + ')' : '') + '। ঠোঁট এখন অডিওর সাথে নড়বে।';
    } else {
      el.voiceInfo.textContent =
        'ভয়েস দিলে ঠোঁট অডিওর সাথে নড়বে। ভয়েস ভিডিওর চেয়ে ছোট হলে শেষে নীরব থাকবে, বড় হলে কেটে যাবে।';
    }
  }

  function bindVoice() {
    el.micBtn.addEventListener('click', function () {
      if (state.micRecording) return;
      CS.audio.unlock();
      CS.audio.startMic().then(
        function () {
          state.micRecording = true;
          el.micBtn.disabled = true;
          el.micStopBtn.disabled = false;
          el.voiceState.textContent = 'রেকর্ডিং চলছে…';
          toast('রেকর্ডিং চলছে — সংলাপ বলে থামান চাপুন।');
        },
        function (err) {
          toast(err.message || 'মাইক চালু করা যায়নি।', 'err');
        }
      );
    });

    el.micStopBtn.addEventListener('click', function () {
      if (!state.micRecording) return;
      el.micStopBtn.disabled = true;
      CS.audio
        .stopMic()
        .then(function (blob) {
          state.micRecording = false;
          el.micBtn.disabled = false;
          return CS.audio.loadBlob(blob, 'মাইক রেকর্ডিং');
        })
        .then(function (info) {
          updateVoiceUI(info.name);
          toast('ভয়েস রেকর্ড হয়েছে (' + U.secondsBn(info.duration) + ')', 'ok');
        })
        .catch(function (err) {
          state.micRecording = false;
          el.micBtn.disabled = false;
          toast(err.message || 'ভয়েস সেভ করা যায়নি।', 'err');
        });
    });

    el.audioFile.addEventListener('change', function () {
      var file = el.audioFile.files && el.audioFile.files[0];
      if (!file) return;
      CS.audio.unlock();
      CS.audio.loadFile(file).then(
        function (info) {
          updateVoiceUI(info.name);
          toast('অডিও লোড হয়েছে (' + U.secondsBn(info.duration) + ')', 'ok');
        },
        function (err) {
          toast(err.message || 'অডিও লোড করা যায়নি।', 'err');
        }
      );
      el.audioFile.value = '';
    });

    el.ttsBtn.addEventListener('click', function () {
      if (!CS.audio.ttsSupported()) {
        toast('এই ব্রাউজারে TTS নেই।', 'err');
        return;
      }
      var sample = 'আসসালামু আলাইকুম, এটি শুধু প্রিভিউ।';
      if (state.timeline && state.timeline.lines.length) {
        var withSpeaker = state.timeline.lines.filter(function (l) {
          return !l.narration;
        })[0];
        if (withSpeaker) sample = withSpeaker.text;
      }
      CS.audio.speakPreview(sample);
      toast('TTS প্রিভিউ বাজছে — এক্সপোর্ট করা ভিডিওতে এই ভয়েস আসবে না।');
    });

    el.voiceClearBtn.addEventListener('click', function () {
      CS.audio.removeVoice();
      updateVoiceUI();
      toast('ভয়েস মুছে ফেলা হয়েছে।');
    });
  }

  /* -------------------------------------------------------------- ইভেন্ট --- */

  function bindEvents() {
    var rebuildSoon = U.debounce(function () {
      buildTimeline();
    }, 700);

    el.scriptInput.addEventListener('input', function () {
      state.project.script = el.scriptInput.value;
      setStatus('স্ক্রিপ্ট বদলেছে…');
      scheduleSave();
      rebuildSoon();
    });

    el.buildBtn.addEventListener('click', function () {
      state.project.script = el.scriptInput.value;
      state.time = 0;
      buildTimeline({ announce: true });
      updateFormatBadge();
    });

    el.exampleBtn.addEventListener('click', function () {
      el.scriptInput.value = CS.DEFAULT_SCRIPT;
      state.project.script = CS.DEFAULT_SCRIPT;
      buildTimeline({ announce: true });
    });

    el.sizeSelect.addEventListener('change', function () {
      state.project.size = el.sizeSelect.value;
      applySize();
      scheduleSave();
      toast('আকার: ' + sizeOf(state.project.size).label);
    });

    el.fpsSelect.addEventListener('change', function () {
      state.project.fps = Number(el.fpsSelect.value);
      scheduleSave();
    });

    el.playBtn.addEventListener('click', togglePlay);
    el.restartBtn.addEventListener('click', function () {
      seekTo(0);
      if (!state.playing) toast('শুরু থেকে প্রস্তুত।');
    });

    el.scrub.addEventListener('input', function () {
      var v = parseFloat(el.scrub.value) || 0;
      state.playing = false;
      el.playBtn.textContent = '▶️';
      renderAt(v);
      if (CS.audio.hasAudio()) CS.audio.seek(v);
    });

    el.recordBtn.addEventListener('click', startRecording);
    el.recordStopBtn.addEventListener('click', function () {
      if (state.recording) state.recording.stop();
    });

    el.saveJsonBtn.addEventListener('click', function () {
      ST.exportJSON(state.project);
      toast('প্রজেক্ট JSON ডাউনলোড হয়েছে।', 'ok');
    });

    el.loadJsonInput.addEventListener('change', function () {
      var file = el.loadJsonInput.files && el.loadJsonInput.files[0];
      if (!file) return;
      ST.importFile(file).then(
        function (project) {
          applyProject(project);
          toast('প্রজেক্ট লোড হয়েছে।', 'ok');
        },
        function (err) {
          toast(err.message || 'ফাইল লোড করা যায়নি।', 'err');
        }
      );
      el.loadJsonInput.value = '';
    });

    el.resetBtn.addEventListener('click', function () {
      if (!global.confirm('সব স্ক্রিপ্ট ও সেটিংস মুছে ডিফল্ট অবস্থায় ফিরে যাবে। নিশ্চিত?')) return;
      ST.clear();
      applyProject(ST.sanitize(CS.DEFAULT_PROJECT));
      toast('সব রিসেট হয়েছে।');
    });

    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.code === 'Space') {
        ev.preventDefault();
        togglePlay();
      } else if (ev.key === 'r' || ev.key === 'R') {
        ev.preventDefault();
        seekTo(0);
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) state.lastNow = U.now();
    });

    global.addEventListener('beforeunload', function () {
      ST.save(state.project);
    });

    updateFormatBadge();
  }

  /* -------------------------------------------------------------- প্রয়োগ --- */

  function applyProject(project) {
    state.project = ST.sanitize(project);
    el.scriptInput.value = state.project.script;
    el.sizeSelect.value = state.project.size;
    el.fpsSelect.value = String(state.project.fps);
    state.time = 0;
    applySize();
    buildTimeline({ announce: true });
    ST.save(state.project);
  }

  function init() {
    el = {
      scriptInput: $('scriptInput'),
      sizeSelect: $('sizeSelect'),
      fpsSelect: $('fpsSelect'),
      sizeHint: $('sizeHint'),
      buildBtn: $('buildBtn'),
      exampleBtn: $('exampleBtn'),
      charList: $('charList'),
      charCount: $('charCount'),
      charEmpty: $('charEmpty'),
      micBtn: $('micBtn'),
      micStopBtn: $('micStopBtn'),
      audioFile: $('audioFile'),
      ttsBtn: $('ttsBtn'),
      voiceClearBtn: $('voiceClearBtn'),
      voiceState: $('voiceState'),
      voiceInfo: $('voiceInfo'),
      saveJsonBtn: $('saveJsonBtn'),
      loadJsonInput: $('loadJsonInput'),
      resetBtn: $('resetBtn'),
      saveState: $('saveState'),
      stage: $('stage'),
      stageOverlay: $('stageOverlay'),
      playBtn: $('playBtn'),
      restartBtn: $('restartBtn'),
      timeLabel: $('timeLabel'),
      durationLabel: $('durationLabel'),
      scrub: $('scrub'),
      recordBtn: $('recordBtn'),
      recordStopBtn: $('recordStopBtn'),
      recordStatus: $('recordStatus'),
      recordProgress: $('recordProgress'),
      recordProgressWrap: $('recordProgressWrap'),
      downloadLink: $('downloadLink'),
      timelineList: $('timelineList'),
      timelineInfo: $('timelineInfo'),
      sceneTags: $('sceneTags'),
      formatBadge: $('formatBadge'),
      statusBadge: $('statusBadge'),
      toast: $('toast')
    };

    loadProject();
    buildSelects();
    el.scriptInput.value = state.project.script;
    el.sizeSelect.value = state.project.size;
    el.fpsSelect.value = String(state.project.fps);
    el.scrub.max = '1';

    CS.renderer.attach(el.stage);
    applySize();
    bindEvents();
    bindVoice();
    updateVoiceUI();
    buildTimeline();
    updateFormatBadge();
    CS.renderer.renderFrame(0);

    if (!ST.available()) {
      el.saveState.textContent = 'সেভ বন্ধ (ব্রাউজার)';
    }

    setStatus('প্রস্তুত');
    setTimeout(function () {
      toast('স্বাগতম! ▶️ চাপুন, তারপর ⏺️ রেকর্ড করুন।', 'ok');
    }, 700);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
