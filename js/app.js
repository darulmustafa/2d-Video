/*!
 * app.js — সবার শেষে লোড হয়। এখানে: প্রজেক্ট লোড/সেভ, টাইমলাইন বানানো,
 * UI ইভেন্ট, ভয়েস ও রেকর্ডিংয়ের বাইন্ডিং আর ইনিশিয়ালাইজ।
 * আঁকা renderer.js, সময় player.js, DOM ui.js, অডিও audio.js — এখানে শুধু জোড়া লাগানো।
 */
(function (global) {
  'use strict';

  var CS = global.CS;
  var U = CS.utils;
  var ST = CS.storage;
  var UI = CS.ui;

  var state = {
    project: null,
    timeline: null,
    chars: {}
  };

  var el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(text) {
    if (el.statusBadge) el.statusBadge.textContent = text;
  }

  function toast(message, kind) {
    UI.toast(el.toast, message, kind);
  }

  function sizeOf(key) {
    for (var i = 0; i < CS.SIZES.length; i++) if (CS.SIZES[i].key === key) return CS.SIZES[i];
    return CS.SIZES[0];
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
      if (!el.saveState) return;
      el.saveState.textContent = 'সেভ হয়েছে ✓';
      clearTimeout(scheduleSave._t);
      scheduleSave._t = setTimeout(function () {
        if (el.saveState) el.saveState.textContent = 'অটো-সেভ চালু';
      }, 1800);
    },
    700
  );

  /* -------------------------------------------------------------- সেটিংস --- */

  function buildSelects() {
    el.sizeSelect.innerHTML = '';
    CS.SIZES.forEach(function (s) {
      var opt = document.createElement('option');
      opt.value = s.key;
      opt.textContent = s.label;
      el.sizeSelect.appendChild(opt);
    });
    el.transitionSelect.innerHTML = '';
    CS.TRANSITIONS.forEach(function (tr) {
      var tOpt = document.createElement('option');
      tOpt.value = tr.key;
      tOpt.textContent = tr.label;
      el.transitionSelect.appendChild(tOpt);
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
    if (CS.player.getTimeline()) CS.player.renderAt(CS.player.getTime());
    else CS.renderer.renderFrame(0);
  }

  /* ------------------------------------------------------------- টাইমলাইন --- */

  function buildTimeline(options) {
    var opts = options || {};
    var parsed = CS.parser.parseScript(state.project.script);
    state.timeline = parsed;

    // স্ক্রিপ্টে নতুন চরিত্র এলে ডিফল্ট চেহারা যোগ হয় (পুরোনো বাছাই থাকে)
    parsed.characters.forEach(function (name) {
      if (!state.project.chars[name]) {
        var ch = CS.characters.get(name);
        state.project.chars[name] = {
          name: name,
          style: ch.style,
          skin: ch.skin,
          hair: ch.hair,
          dress: ch.dress
        };
      }
    });

    rebuildChars();
    UI.buildTimelineList(
      el.timelineList,
      parsed,
      function (sec) {
        CS.player.seek(sec);
      },
      function (index) {
        if (CS.controlsTts && CS.controlsTts.speakLine) CS.controlsTts.speakLine(index);
      }
    );
    UI.buildCharCards({
      container: el.charList,
      names: parsed.characters,
      chars: state.chars,
      onChange: changeCharacter
    });
    UI.buildSceneTags(el.sceneTags, parsed);

    el.charCount.textContent = U.bn(parsed.characters.length) + ' জন';
    el.charEmpty.hidden = parsed.characters.length > 0;
    el.timelineInfo.textContent = parsed.lines.length
      ? U.bn(parsed.lines.length) + ' লাইন · ' + U.clock(parsed.duration)
      : 'খালি টাইমলাইন';

    CS.player.setTimeline(parsed);
    if (opts.toStart) CS.player.seek(0);

    if (opts.announce) {
      setStatus('টাইমলাইন তৈরি হয়েছে');
      toast('টাইমলাইন তৈরি হয়েছে — ' + U.bn(parsed.lines.length) + ' লাইন, ' + U.clock(parsed.duration), 'ok');
    }
    if (parsed.warnings.length) toast(parsed.warnings[0].text, 'err');
    if (CS.controls.updateDurationNote) CS.controls.updateDurationNote();
    scheduleSave();
  }

  function rebuildChars() {
    if (!state.timeline) return;
    state.chars = CS.characters.buildMap(state.timeline.characters, state.project.chars);
    CS.renderer.setTimeline(state.timeline, state.chars);
  }

  /** চরিত্রের রং বা ধরন বদলালে */
  function changeCharacter(name, field, value, canvas) {
    var rec = state.project.chars[name] || { name: name };
    rec[field] = value;

    if (field === 'style') {
      var defaults = CS.characters.get(name, { style: value });
      rec.skin = rec.skin || defaults.skin;
      rec.hair = value === 'old' ? '#d9d9d9' : defaults.hair;
      rec.dress = rec.dress || defaults.dress;
    }
    state.project.chars[name] = rec;
    rebuildChars();

    if (field === 'style') {
      UI.buildCharCards({
        container: el.charList,
        names: state.timeline.characters,
        chars: state.chars,
        onChange: changeCharacter
      });
    } else if (canvas && state.chars[name]) {
      CS.characters.drawPortrait(canvas.getContext('2d'), state.chars[name], canvas.width, canvas.height, 0.7);
    }
    CS.player.renderAt(CS.player.getTime());
    scheduleSave();
  }

  /* ---------------------------------------------------------------- ইভেন্ট --- */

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
      buildTimeline({ announce: true, toStart: true });
    });

    el.exampleBtn.addEventListener('click', function () {
      var current = el.scriptInput.value.trim();
      if (current && current !== CS.DEFAULT_SCRIPT.trim()) {
        if (!global.confirm('উদাহরণ ফিরিয়ে আনলে আপনার বর্তমান স্ক্রিপ্ট মুছে যাবে। নিশ্চিত?')) return;
      }
      el.scriptInput.value = CS.DEFAULT_SCRIPT;
      state.project.script = CS.DEFAULT_SCRIPT;
      buildTimeline({ announce: true, toStart: true });
    });

    el.sizeSelect.addEventListener('change', function () {
      state.project.size = el.sizeSelect.value;
      applySize();
      scheduleSave();
      toast('আকার: ' + sizeOf(state.project.size).label);
    });

    el.transitionSelect.addEventListener('change', function () {
      CS.renderer.setTransition(el.transitionSelect.value);
      try {
        global.localStorage.setItem('cartoon-studio-transition-v1', el.transitionSelect.value);
      } catch (e) {
        /* চুপচাপ */
      }
      CS.player.renderAt(CS.player.getTime());
    });

    el.fpsSelect.addEventListener('change', function () {
      state.project.fps = Number(el.fpsSelect.value);
      scheduleSave();
    });

    el.playBtn.addEventListener('click', function () {
      CS.player.toggle();
    });

    el.restartBtn.addEventListener('click', function () {
      CS.player.restart();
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
  }

  /** দৃশ্য বদলের পছন্দ (localStorage) প্রয়োগ */
  function applyTransition() {
    var saved = null;
    try {
      saved = global.localStorage && global.localStorage.getItem('cartoon-studio-transition-v1');
    } catch (e) {
      saved = null;
    }
    var valid = false;
    CS.TRANSITIONS.forEach(function (tr) {
      if (tr.key === saved) valid = true;
    });
    var mode = valid ? saved : CS.DEFAULT_TRANSITION;
    el.transitionSelect.value = mode;
    CS.renderer.setTransition(mode);
  }

  /* --------------------------------------------------------------- প্রয়োগ --- */

  function applyProject(project) {
    state.project = ST.sanitize(project);
    el.scriptInput.value = state.project.script;
    el.sizeSelect.value = state.project.size;
    el.fpsSelect.value = String(state.project.fps);
    applySize();
    buildTimeline({ announce: true, toStart: true });
    ST.save(state.project);
  }

  function init() {
    el = {
      scriptInput: $('scriptInput'),
      sizeSelect: $('sizeSelect'),
      fpsSelect: $('fpsSelect'),
      sizeHint: $('sizeHint'),
      transitionSelect: $('transitionSelect'),
      exportInfo: $('exportInfo'),
      exName: $('exName'),
      exType: $('exType'),
      exLength: $('exLength'),
      exSize: $('exSize'),
      exNote: $('exNote'),
      buildBtn: $('buildBtn'),
      exampleBtn: $('exampleBtn'),
      charList: $('charList'),
      charCount: $('charCount'),
      charEmpty: $('charEmpty'),
      micBtn: $('micBtn'),
      micStopBtn: $('micStopBtn'),
      audioFile: $('audioFile'),
      ttsBtn: $('ttsBtn'),
      ttsStopBtn: $('ttsStopBtn'),
      ttsRefreshBtn: $('ttsRefreshBtn'),
      ttsVoiceSelect: $('ttsVoiceSelect'),
      ttsRate: $('ttsRate'),
      ttsPitch: $('ttsPitch'),
      ttsRateVal: $('ttsRateVal'),
      ttsPitchVal: $('ttsPitchVal'),
      ttsStatus: $('ttsStatus'),
      musicFile: $('musicFile'),
      musicClearBtn: $('musicClearBtn'),
      musicVolume: $('musicVolume'),
      musicVolVal: $('musicVolVal'),
      musicInfo: $('musicInfo'),
      volumeRange: $('volumeRange'),
      volumeVal: $('volumeVal'),
      durationNote: $('durationNote'),
      micMeter: $('micMeter'),
      micTime: $('micTime'),
      micWave: $('micWave'),
      voiceClearBtn: $('voiceClearBtn'),
      voiceState: $('voiceState'),
      voiceInfo: $('voiceInfo'),
      saveJsonBtn: $('saveJsonBtn'),
      loadJsonInput: $('loadJsonInput'),
      resetBtn: $('resetBtn'),
      saveState: $('saveState'),
      stage: $('stage'),
      playBtn: $('playBtn'),
      restartBtn: $('restartBtn'),
      timeLabel: $('timeLabel'),
      durationLabel: $('durationLabel'),
      scrub: $('scrub'),
      recordBtn: $('recordBtn'),
      recordStopBtn: $('recordStopBtn'),
      recordStatus: $('recordStatus'),
      wcLine: $('wcLine'),
      wcToggle: $('wcToggle'),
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
    CS.player.init({
      playBtn: el.playBtn,
      timeLabel: el.timeLabel,
      durationLabel: el.durationLabel,
      scrub: el.scrub,
      onStatus: setStatus,
      onLine: function (index, playing) {
        UI.highlightLine(el.timelineList, index, playing);
      }
    });

    applySize();
    applyTransition();
    bindEvents();
    buildTimeline();
    CS.shortcuts.bind({
      onBeforeUnload: function () {
        ST.save(state.project);
      }
    });

    CS.controls.init({
      el: el,
      toast: toast,
      setStatus: setStatus,
      getTimeline: function () { return state.timeline; },
      getProject: function () { return state.project; }
    });
    CS.controls.bind();

    CS.controlsTts.init({
      el: el,
      toast: toast,
      setStatus: setStatus,
      getTimeline: function () { return state.timeline; }
    });
    CS.controlsTts.bind();
    CS.renderer.renderFrame(0);

    if (!ST.available()) el.saveState.textContent = 'সেভ বন্ধ (ব্রাউজার)';
    setStatus('প্রস্তুত');

    setTimeout(function () {
      toast('স্বাগতম! ▶️ চেপে প্রিভিউ দেখুন, তারপর ⏺️ রেকর্ড করুন।', 'ok');
    }, 700);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
