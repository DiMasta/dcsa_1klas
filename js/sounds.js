/* Кратки звуци, синтезирани в браузъра (без звукови файлове),
   и бутон 🔊/🔇 за спиране на звука, който се показва на всеки екран.
   Изборът се пази в браузъра и важи за всички екрани. */
window.Sounds = (function () {
  "use strict";

  var ctx = null;
  var MUTE_KEY = "sound-muted";
  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* няма достъп */ }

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
    if (muted) return;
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

  /* ---------- Бутон за звука ---------- */

  var btn = null;

  function renderButton() {
    if (!btn) return;
    btn.textContent = muted ? "🔇" : "🔊";
    btn.setAttribute("aria-label", muted ? "Включи звука" : "Спри звука");
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    btn.classList.toggle("is-muted", muted);
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* няма значение */ }
    renderButton();
  }

  function addButton() {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "round-btn sound-btn";
    // Да не стартира играта на началния екран (там докосване навсякъде продължава).
    ["pointerup", "pointerdown", "click", "keydown"].forEach(function (ev) {
      btn.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    btn.addEventListener("click", toggle);
    // В игрите е в горната лента до „Начало“; другаде – в горния десен ъгъл.
    var home = document.querySelector(".topbar .round-btn");
    if (home) {
      var group = document.createElement("div");
      group.className = "topbar-left";
      home.parentNode.insertBefore(group, home);
      group.appendChild(home);
      group.appendChild(btn);
    } else {
      btn.classList.add("sound-corner");
      document.body.appendChild(btn);
    }
    renderButton();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addButton);
  else addButton();

  return {
    isMuted: function () { return muted; },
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
