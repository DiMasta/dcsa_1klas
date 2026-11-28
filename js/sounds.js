/* Кратки звуци, синтезирани в браузъра (без звукови файлове). */
window.Sounds = (function () {
  "use strict";

  var ctx = null;

  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, duration, type, volume) {
    var a = audio();
    if (!a) return;
    var t0 = a.currentTime + start;
    var osc = a.createOscillator();
    var gain = a.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.18, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  return {
    correct: function () {
      tone(660, 0, 0.18, "triangle");
      tone(880, 0.12, 0.28, "triangle");
    },
    wrong: function () {
      tone(240, 0, 0.22, "square", 0.06);
      tone(200, 0.12, 0.25, "square", 0.06);
    },
    finish: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        tone(f, i * 0.13, 0.35, "triangle");
      });
    }
  };
})();
