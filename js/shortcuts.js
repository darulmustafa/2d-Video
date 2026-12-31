/*!
 * shortcuts.js — কীবোর্ড শর্টকাট ও ট্যাব-সংশ্লিষ্ট আচরণ
 *
 * Space → চালান/থামান, R → শুরু থেকে।
 * টেক্সটএরিয়া/ইনপুট/সিলেক্টে লেখার সময় শর্টকাট কাজ করে না।
 * ট্যাব আবার দেখা গেলে প্লেব্যাকের ঘড়ি রিসেট হয় (সময় লাফ দেয় না)।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});
  var S = (CS.shortcuts = {});

  var bound = false;

  /**
   * @param {Object} opts { onBeforeUnload:Function }
   */
  S.bind = function (opts) {
    if (bound) return;
    bound = true;
    var o = opts || {};

    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.code === 'Space') {
        ev.preventDefault();
        CS.player.toggle();
      } else if (ev.key === 'r' || ev.key === 'R') {
        ev.preventDefault();
        CS.player.restart();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) CS.player.resyncClock();
    });

    global.addEventListener('beforeunload', function () {
      if (o.onBeforeUnload) o.onBeforeUnload();
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
