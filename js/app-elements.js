/*!
 * app-elements.js — HTML-এর সব element একবারই খুঁজে ম্যাপে রাখা
 *
 * app.js থেকে আলাদা (ফাইল ছোট রাখতে)। `CS.appElements()` ম্যাপটা ফেরায়।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});

  function $(id) {
    return global.document.getElementById(id);
  }

  var MAP = {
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
    ttsAutoVoice: $('ttsAutoVoice'),
    ttsAutoNote: $('ttsAutoNote'),
    autoVoiceToggle: $('autoVoiceToggle'),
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

  CS.appElements = function () {
    return MAP;
  };
})(typeof window !== 'undefined' ? window : globalThis);
