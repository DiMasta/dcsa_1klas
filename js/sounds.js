/* Звуци и фонова музика, синтезирани в браузъра (без звукови файлове).
   Звукът „живее“ в рамката (index.html), която не се презарежда – екраните се показват
   вътре в нея и използват нейния звук, затова музиката не спира при смяна на екрана.
   - Кратки звуци: верен/грешен отговор, край на нивото.
   - Фонова музика: весела мелодия в до мажор (8 такта, повтаря се). Започва при първото
     докосване (браузърите не пускат звук без него). При минаване към друг екран
     продължава от същото място в мелодията.
   - Бутон 🔊/🔇 – горе вдясно на всеки екран; изборът важи за всички екрани. */
(function () {
  "use strict";

  /* ---------- Звуково ядро (по едно за рамката) ---------- */
  function createCore() {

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

  /* ---------- Фонова музика ---------- */

  var BPM = 112, EIGHTH = 60 / BPM / 2, STEPS = 64;   // 8 такта по 8 осмини
  // Мелодия (MIDI номера, null = пауза), по 8 осмини в такт
  var MELODY = [
    76, 79, 76, 72, 74, 76, 79, null,
    74, 71, 74, 79, 77, 76, 74, null,
    72, 76, 81, 79, 76, 72, 74, 76,
    77, 76, 74, 72, 74, null, 72, null,
    79, 79, 76, 79, 81, 79, 76, null,
    74, 74, 71, 74, 79, 77, 74, null,
    76, 81, 79, 76, 72, 74, 76, 79,
    77, 81, 79, 77, 76, 74, 72, null
  ];
  // Акорди по тактове: C G Am F C G Am F
  var BASS = [48, 43, 45, 41, 48, 43, 45, 41];
  var CHORDS = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]];

  var music = { on: false, timer: null, master: null, next: 0, step: 0 };
  var T0_KEY = "music-t0";

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function note(freq, t, dur, type, vol, dest) {
    var a = ctx, o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);   // меко начало – без „пукане“
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function playStep(s, t) {
    var bar = Math.floor(s / 8), pos = s % 8, dest = music.master;
    // мелодия – звънче (синус + малко обертон); ако следва пауза, нотата е по-дълга
    var m = MELODY[s];
    if (m) {
      var dur = MELODY[(s + 1) % STEPS] ? EIGHTH * 0.95 : EIGHTH * 1.9;
      note(hz(m), t, dur, "triangle", 0.09, dest);
      note(hz(m + 12), t, dur * 0.5, "sine", 0.02, dest);
    }
    // бас на 1-ва и 3-та четвъртина
    if (pos === 0 || pos === 4) note(hz(BASS[bar] + (pos === 4 ? 7 : 0)), t, EIGHTH * 1.8, "sine", 0.11, dest);
    // акорд на 2-ра и 4-та четвъртина
    if (pos === 2 || pos === 6) CHORDS[bar % 4].forEach(function (c) { note(hz(c), t, EIGHTH * 1.1, "triangle", 0.025, dest); });
  }

  function schedule() {
    while (music.next < ctx.currentTime + 0.25) {
      playStep(music.step, music.next);
      music.step = (music.step + 1) % STEPS;
      music.next += EIGHTH;
    }
  }

  function startMusic() {
    if (muted || music.on) return;
    var a = audio();
    if (!a) return;
    music.on = true;
    if (!music.master) {
      music.master = a.createGain();
      music.master.gain.value = 0.55;
      music.master.connect(a.destination);
    }
    music.master.gain.cancelScheduledValues(a.currentTime);
    music.master.gain.setValueAtTime(0.0001, a.currentTime);
    music.master.gain.exponentialRampToValueAtTime(0.55, a.currentTime + 0.6);
    // продължаваме от мястото, до което е стигнала мелодията на предишния екран
    var t0 = 0;
    try { t0 = +sessionStorage.getItem(T0_KEY) || 0; } catch (e) { /* няма значение */ }
    if (!t0) { t0 = Date.now(); try { sessionStorage.setItem(T0_KEY, String(t0)); } catch (e) { /* - */ } }
    var elapsed = (Date.now() - t0) / 1000, idx = Math.ceil(elapsed / EIGHTH);
    music.step = idx % STEPS;
    music.next = a.currentTime + (idx * EIGHTH - elapsed) + 0.05;
    schedule();
    music.timer = setInterval(schedule, 100);
  }

  function stopMusic() {
    if (!music.on) return;
    music.on = false;
    clearInterval(music.timer);
    if (ctx && music.master) {
      music.master.gain.cancelScheduledValues(ctx.currentTime);
      music.master.gain.setValueAtTime(music.master.gain.value, ctx.currentTime);
      music.master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
    }
  }

  // Скрита страница – пауза; обратно – продължава.
  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (!muted) ctx.resume();
  });

  function toggle() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* няма значение */ }
    if (muted) stopMusic();
    else startMusic();
  }

  return {
    // при всяко докосване: музиката тръгва (браузърите не пускат звук без докосване)
    gesture: function () { if (ctx && ctx.state === "suspended" && !document.hidden) ctx.resume(); startMusic(); },
    toggle: toggle,
    isMuted: function () { return muted; },
    musicOn: function () { return music.on; },
    correct: function () {
      tone(660, 0, 0.18, "triangle");
      tone(880, 0.12, 0.28, "triangle");
    },
    wrong: function () {
      tone(240, 0, 0.22, "square", 0.06);
      tone(200, 0.12, 0.25, "square", 0.06);
    },
    // стъпка в лабиринта: closeness 0 (далеч) … 1 (при целта) – тонът се качва с близостта
    step: function (closeness, back) {
      var f = back ? 330 : 440 * Math.pow(2, closeness * 1.6);
      tone(f, 0, 0.07, "square", back ? 0.025 : 0.04);
      tone(f * 2, 0, 0.04, "sine", 0.02);
    },
    // заря: нисък „бум“ и звънки искри
    boom: function () {
      tone(90 + Math.random() * 40, 0, 0.35, "sine", 0.2);
      for (var i = 0; i < 4; i++) tone(1200 + Math.random() * 1400, 0.05 + i * 0.05, 0.12, "triangle", 0.03);
    },
    // покупка: звън на монетки
    coins: function () {
      [1320, 1760, 1480, 1980, 2350].forEach(function (f, i) {
        tone(f, i * 0.07, 0.22, "triangle", 0.09);
        tone(f * 1.5, i * 0.07 + 0.01, 0.12, "sine", 0.03);
      });
      tone(523, 0.42, 0.3, "triangle", 0.12);
      tone(784, 0.5, 0.4, "triangle", 0.12);
    },
    finish: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        tone(f, i * 0.13, 0.35, "triangle");
      });
    }
  };
  }

  /* ---------- Рамка или самостоятелна страница ---------- */

  var core = null, inFrame = false;
  try {
    if (window.parent !== window && window.parent.SoundCore) { core = window.parent.SoundCore; inFrame = true; }
  } catch (e) { /* друг произход – собствен звук */ }

  // Отворен директно екран (не в рамката) – прехвърляме го в рамката, за да върви музиката.
  // (?solo го оставя самостоятелен – за проверки.)
  if (!inFrame && !window.IS_SHELL && !/[?&]solo/.test(location.search) && /\.html$/.test(location.pathname)) {
    location.replace("index.html#" + location.pathname.split("/").pop() + location.search);
    return;
  }
  if (!core) core = window.SoundCore = createCore();

  // Докосване или клавиш в този екран пуска музиката (ако не е спряна).
  // На телефон браузърът разрешава звук чак когато пръстът се вдигне (pointerup/touchend/click),
  // затова слушаме и тях – иначе музиката тръгваше едва при второто докосване.
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, function () { core.gesture(); }, true);
  });

  window.Sounds = core;

  /* ---------- Бутон за звука – горе вдясно на всеки екран ---------- */

  var btn = null;
  function renderButton() {
    var m = core.isMuted();
    btn.textContent = m ? "🔇" : "🔊";
    btn.setAttribute("aria-label", m ? "Включи звука" : "Спри звука");
    btn.setAttribute("aria-pressed", m ? "true" : "false");
    btn.classList.toggle("is-muted", m);
  }
  function addButton() {
    if (window.IS_SHELL) return;
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hud-btn hud-sound";
    // на началния екран докосването навсякъде продължава – бутонът не бива да го пуска
    ["pointerup", "click"].forEach(function (ev) { btn.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    btn.addEventListener("click", function () { core.toggle(); renderButton(); });
    document.body.appendChild(btn);
    renderButton();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addButton);
  else addButton();
})();
