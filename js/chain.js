/* Верижка: започва от число, всяка стрелка е сметка (+3, −2), а всяка следваща
   кутийка е натрупаният резултат. Числата са от 0 до 10.
   На ниво N има N стъпки и N неизвестни – обикновено резултатите, а от ниво 3 понякога
   и числото на една стрелка (колко сме прибавили/извадили).
   Верижката се вие като змийка: по 3 кутийки на ред. Всяка верижка има тема:
   от какво започваме и до какво стигаме (🐰 → 🥕). */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var STORAGE_KEY = "chain-progress-v1";
  var STAR_DELAY = 450;
  var MAX_VALUE = 10;
  var MAX_LEVEL = 6;

  // from → to; bg – малките картинки по фона за тази тема
  var THEMES = [
    { from: "🐰", to: "🥕", tone: "neutral", bg: ["🐰", "🥕", "🌱", "🌼", "🐾"] },
    { from: "🐿️", to: "🌰", tone: "neutral", bg: ["🐿️", "🌰", "🍂", "🌳", "🍄"] },
    { from: "🐶", to: "🦴", tone: "neutral", bg: ["🐶", "🦴", "🐾", "🎾", "🏠"] },
    { from: "🐟", to: "🐚", tone: "neutral", bg: ["🐟", "🐚", "🐠", "🐙", "🌊"] },
    { from: "🐝", to: "🌸", tone: "girl", bg: ["🐝", "🌸", "🌼", "🍯", "🌷"] },
    { from: "👸", to: "🏰", tone: "girl", bg: ["👸", "🏰", "👑", "💎", "✨"] },
    { from: "🦋", to: "🌷", tone: "girl", bg: ["🦋", "🌷", "🌸", "🌺", "🍃"] },
    { from: "🦄", to: "🌈", tone: "girl", bg: ["🦄", "🌈", "⭐", "☁️", "💖"] },
    { from: "🚂", to: "🏁", tone: "boy", bg: ["🚂", "🏁", "🚃", "🛤️", "🚦"] },
    { from: "🚀", to: "🌙", tone: "boy", bg: ["🚀", "🌙", "⭐", "🪐", "🛸"] },
    { from: "⚽", to: "🥅", tone: "boy", bg: ["⚽", "🥅", "👟", "🏆", "🧤"] },
    { from: "🚒", to: "🔥", tone: "boy", bg: ["🚒", "🔥", "🧯", "🚨", "🪜"] }
  ];
  var TONES = ["girl", "boy", "neutral"];

  // Разположение (в единици на viewBox 300 × 300): 3 колони, до 3 реда, змийка.
  // Между кутийките има 60 единици място – там са стрелката и сметката, без да се застъпват.
  var COLS = [40, 150, 260], ROWS = [40, 150, 260], BOX = 50, W = 300, H = 300;

  var $ = function (id) { return document.getElementById(id); };
  var chainEl = $("chain");
  var optionsEl = $("options");
  var progressEl = $("progress");
  var scoreEl = $("score");
  var levelBtn = $("level-btn");
  var themeBtn = $("theme-btn");
  var finishEl = $("finish");
  var levelsEl = $("levels");

  var state = null;
  var advanceTimer = null;
  var toneTurn = Math.floor(Math.random() * 3);

  /* ---------- Напредък ---------- */

  function loadProgress() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data && typeof data.level === "number") return { level: data.level, best: data.best || {} };
    } catch (e) { /* няма достъп */ }
    return { level: 1, best: {} };
  }
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) { /* няма значение */ }
  }
  var progress = loadProgress();

  /* ---------- Помощни ---------- */

  function rand(n) { return Math.floor(Math.random() * n); }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = rand(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  function pickTheme(tone) {
    var pool = THEMES.filter(function (t) { return t.tone === tone; });
    return pool[rand(pool.length)];
  }

  /* ---------- Задача ---------- */

  // totals[0] е началото; ops[i] (i ≥ 1) е сметката по стрелката към totals[i].
  function makeTask(level, keepTheme) {
    var steps = level, maxOp = level <= 2 ? 4 : 6;
    var totals, ops;
    for (var tries = 0; tries < 500; tries++) {
      totals = [1 + rand(9)];
      ops = [null];
      var ok = true;
      for (var i = 1; i <= steps; i++) {
        var cur = totals[i - 1], choices = [];
        for (var n = 1; n <= maxOp; n++) {
          if (cur + n <= MAX_VALUE) choices.push(n);
          if (cur - n >= 0) choices.push(-n);
        }
        // да не се връщаме веднага обратно (+3 после −3)
        choices = choices.filter(function (c) { return !ops[i - 1] || c !== -ops[i - 1]; });
        if (!choices.length) { ok = false; break; }
        var op = choices[rand(choices.length)];
        ops.push(op);
        totals.push(cur + op);
      }
      // и събиране, и изваждане във верижката (при повече от една стъпка)
      if (ok && (steps === 1 || (ops.some(function (o) { return o > 0; }) && ops.some(function (o) { return o < 0; })))) break;
    }

    // Неизвестни: всички резултати; от ниво 3 понякога едно число на стрелка вместо резултата му.
    var hidden = [];
    for (var k = 1; k <= steps; k++) hidden.push({ kind: "total", i: k });
    if (level >= 3 && rand(2)) {
      var j = 2 + rand(steps - 1);
      hidden[j - 1] = { kind: "op", i: j };
    }

    var tone = TONES[toneTurn++ % 3];
    return {
      totals: totals, ops: ops, hidden: hidden,
      theme: keepTheme || pickTheme(tone),
      known: {}, active: 0, mistakes: 0
    };
  }

  function answerOf(task, h) {
    return h.kind === "total" ? task.totals[h.i] : Math.abs(task.ops[h.i]);
  }
  function isHidden(task, kind, i) {
    return task.hidden.some(function (h, n) { return h.kind === kind && h.i === i && !task.known[n]; });
  }
  function hiddenIndex(task, kind, i) {
    for (var n = 0; n < task.hidden.length; n++) if (task.hidden[n].kind === kind && task.hidden[n].i === i) return n;
    return -1;
  }

  /* ---------- Рисуване ---------- */

  function pos(i) {
    var row = Math.floor(i / 3), c = i % 3;
    return { x: COLS[row % 2 === 0 ? c : 2 - c], y: ROWS[row] };
  }
  function pct(v, total) { return (v / total * 100) + "%"; }

  function setTone(tone) {
    document.body.classList.remove("theme-neutral", "theme-girl", "theme-boy");
    document.body.classList.add("theme-" + tone);
  }

  function renderHeader() {
    levelBtn.textContent = "Ниво " + state.level + " ▾";
    if (!themeBtn.firstChild) themeBtn.innerHTML = '<span class="theme-dice">🎲</span>';
    progressEl.innerHTML = "";
    for (var i = 0; i < TASKS_PER_LEVEL; i++) {
      var dot = document.createElement("span");
      dot.className = "dot";
      var res = state.results[i];
      if (res === "first") dot.classList.add("dot-first");
      else if (res === "later") dot.classList.add("dot-later");
      else if (i === state.index) dot.classList.add("dot-current");
      progressEl.appendChild(dot);
    }
    scoreEl.textContent = state.stars;
  }

  function renderChain() {
    var task = state.task, n = task.totals.length;
    var rows = Math.ceil(n / 3);
    // по-късите верижки са центрирани – височината на мястото не се променя
    var dy = (H - (ROWS[rows - 1] - ROWS[0] + 2 * ROWS[0])) / 2;
    var dx = 0;
    if (n < 3) {
      var xs = []; for (var q = 0; q < n; q++) xs.push(pos(q).x);
      dx = W / 2 - (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    }

    chainEl.innerHTML = "";
    chainEl.className = "chain enter tone-" + task.theme.tone;

    var svg = '<svg class="chain-lines" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' +
      '<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
      '<path d="M0 0 L10 5 L0 10 Z" fill="#1b1b1b"/></marker></defs>';
    var labels = [];
    for (var i = 1; i < n; i++) {
      var a = pos(i - 1), b = pos(i);
      a.y += dy; b.y += dy; a.x += dx; b.x += dx;
      // връзките се редуват: права, крива, права, крива…
      var curved = i % 2 === 0;
      var d, lx, ly;
      if (a.y === b.y) {
        var dir = b.x > a.x ? 1 : -1;
        var x1 = a.x + dir * (BOX / 2 + 3), x2 = b.x - dir * (BOX / 2 + 6);
        lx = (a.x + b.x) / 2; ly = a.y - 10;
        if (curved) {
          // вълничка в същия коридор между кутийките (не пресича сметката)
          var yy = a.y + 12;
          d = "M" + x1 + " " + yy + " C" + (x1 + dir * 22) + " " + (yy - 22) + " " + (x2 - dir * 22) + " " + (yy + 22) + " " + x2 + " " + yy;
        } else {
          d = "M" + x1 + " " + (a.y + 12) + " L" + x2 + " " + (a.y + 12);
        }
      } else {
        var out = a.x === COLS[2] + dx ? 1 : -1;   // накъде е краят на картата
        lx = a.x - out * 42; ly = (a.y + b.y) / 2;
        if (curved) {
          var y1 = a.y + BOX / 2 + 3, y2 = b.y - BOX / 2 - 6;
          d = "M" + a.x + " " + y1 + " C" + (a.x + 22) + " " + (y1 + 22) + " " + (b.x - 22) + " " + (y2 - 22) + " " + b.x + " " + y2;
        } else {
          d = "M" + a.x + " " + (a.y + BOX / 2 + 3) + " L" + b.x + " " + (b.y - BOX / 2 - 6);
        }
      }
      svg += '<path d="' + d + '" class="link" fill="none" marker-end="url(#arrow)"/>';
      labels.push({ i: i, x: lx, y: ly });
    }
    svg += "</svg>";
    chainEl.insertAdjacentHTML("beforeend", svg);

    // Кутийки
    for (var k = 0; k < n; k++) {
      var p = pos(k);
      p.x += dx;
      var box = document.createElement("div");
      box.className = "station" + (k === 0 ? " start" : "") + (k === n - 1 ? " end" : "");
      box.dataset.kind = "total";
      box.dataset.i = k;
      box.style.left = pct(p.x - BOX / 2, W);
      box.style.top = pct(p.y + dy - BOX / 2, H);
      fillStation(box, task, "total", k);
      if (k === 0 || k === n - 1) {
        var badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = k === 0 ? task.theme.from : task.theme.to;
        box.appendChild(badge);
      }
      chainEl.appendChild(box);
    }

    // Сметките по стрелките
    labels.forEach(function (l) {
      var op = document.createElement("div");
      op.className = "op " + (task.ops[l.i] > 0 ? "plus" : "minus");
      op.dataset.kind = "op";
      op.dataset.i = l.i;
      op.style.left = pct(l.x, W);
      op.style.top = pct(l.y, H);
      fillStation(op, task, "op", l.i);
      chainEl.appendChild(op);
    });

    chainEl.querySelectorAll(".empty").forEach(function (e) { e.addEventListener("click", onEmptyClick); });
  }

  function fillStation(el, task, kind, i) {
    var sign = kind === "op" ? (task.ops[i] > 0 ? "+" : "−") : "";
    var hiddenNow = isHidden(task, kind, i);
    el.classList.toggle("empty", hiddenNow);
    el.innerHTML = '<span class="val">' + sign + (hiddenNow ? "?" : (kind === "op" ? Math.abs(task.ops[i]) : task.totals[i])) + "</span>";
  }

  function elFor(h) {
    return chainEl.querySelector('[data-kind="' + h.kind + '"][data-i="' + h.i + '"]');
  }

  function renderTask() {
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.theme.bg);
    renderChain();
    renderHeader();
    selectNext();
  }

  /* ---------- Активно неизвестно и отговори ---------- */

  function selectNext() {
    var task = state.task;
    for (var n = 0; n < task.hidden.length; n++) if (!task.known[n]) { setActive(n); return; }
  }

  function setActive(n) {
    var task = state.task;
    task.active = n;
    chainEl.querySelectorAll(".active").forEach(function (e) { e.classList.remove("active"); });
    elFor(task.hidden[n]).classList.add("active");
    renderOptions();
  }

  function onEmptyClick(e) {
    if (state.locked) return;
    var n = hiddenIndex(state.task, e.currentTarget.dataset.kind, +e.currentTarget.dataset.i);
    if (n >= 0 && !state.task.known[n]) setActive(n);
  }

  function renderOptions() {
    var task = state.task, h = task.hidden[task.active];
    var correct = answerOf(task, h);
    var lo = h.kind === "op" ? 1 : 0;
    var cand = [];
    if (h.kind === "total") {
      var wrongWay = task.totals[h.i - 1] - task.ops[h.i];   // объркан знак
      cand.push(wrongWay);
    }
    shuffle([-1, 1, -2, 2, 3, -3]).forEach(function (d) { cand.push(correct + d); });
    var opts = [correct];
    cand.forEach(function (v) {
      if (v >= lo && v <= MAX_VALUE && opts.indexOf(v) === -1 && opts.length < 4) opts.push(v);
    });
    for (var v = lo; opts.length < 4; v++) if (opts.indexOf(v) === -1) opts.push(v);
    opts.sort(function (a, b) { return a - b; });

    optionsEl.innerHTML = "";
    optionsEl.className = "options kind-num";
    opts.forEach(function (val) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "option";
      b.textContent = val;
      b.addEventListener("click", function () { choose(val, b); });
      optionsEl.appendChild(b);
    });
  }

  /* ---------- Логика ---------- */

  function flash(elements, cls, ms) {
    elements.forEach(function (e) { if (e) e.classList.add(cls); });
    setTimeout(function () { elements.forEach(function (e) { if (e) e.classList.remove(cls); }); }, ms);
  }

  function choose(val, btn) {
    var task = state.task;
    if (state.locked || btn.disabled) return;
    var h = task.hidden[task.active];
    if (val !== answerOf(task, h)) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      // подсказка: светват предишната кутийка и стрелката (или двете кутийки при стрелка)
      var hint = h.kind === "total"
        ? [elFor({ kind: "total", i: h.i - 1 }), elFor({ kind: "op", i: h.i })]
        : [elFor({ kind: "total", i: h.i - 1 }), elFor({ kind: "total", i: h.i })];
      flash(hint, "hint", 1400);
      return;
    }
    task.known[task.active] = true;
    var el = elFor(h);
    fillStation(el, task, h.kind, h.i);
    el.classList.remove("active");
    el.classList.add("solved");
    Sounds.correct();

    var left = task.hidden.filter(function (_, n) { return !task.known[n]; }).length;
    if (left) { selectNext(); return; }

    state.locked = true;
    btn.classList.add("right");
    flash(Array.prototype.slice.call(chainEl.querySelectorAll(".station, .op")), "glow", 1100);
    var first = task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) { state.stars++; setTimeout(starBurst, STAR_DELAY); }
    renderHeader();
    advanceTimer = setTimeout(next, first ? STAR_DELAY + 1300 : 1500);
  }

  function starBurst() {
    var box = chainEl.getBoundingClientRect();
    var star = document.createElement("div");
    star.className = "star-burst";
    star.innerHTML = Content.star();
    star.style.left = (box.left + box.width / 2) + "px";
    star.style.top = (box.top + box.height / 2) + "px";
    document.body.appendChild(star);
    setTimeout(function () { star.remove(); }, 1200);
  }

  function next() {
    state.index++;
    if (state.index >= TASKS_PER_LEVEL) { finishLevel(); return; }
    state.task = makeTask(state.level, state.levelTheme);
    state.locked = false;
    renderTask();
  }

  function finishLevel() {
    renderHeader();
    var level = state.level, stars = state.stars;
    progress.best[level] = Math.max(progress.best[level] || 0, stars);
    progress.level = Math.min(MAX_LEVEL, Math.max(progress.level, level + 1));
    saveProgress();
    var last = level === MAX_LEVEL;
    $("finish-title").textContent = last ? "Супер!" : "Браво!";
    $("finish-level").textContent = last ? "Мина всички " + MAX_LEVEL + " нива!" : "Ниво " + level + " е минато!";
    var html = "";
    for (var i = 0; i < stars; i++) html += Content.star();
    $("finish-stars").innerHTML = stars > 0 ? html : '<span class="finish-muscle">💪</span>';
    var nextBtn = $("next-level");
    nextBtn.hidden = last;
    nextBtn.textContent = "➡ Ниво " + (level + 1);
    finishEl.hidden = false;
    Sounds.finish();
  }

  function startLevel(level) {
    clearTimeout(advanceTimer);
    finishEl.hidden = true;
    levelsEl.hidden = true;
    state = { level: level, index: 0, stars: 0, results: [], locked: false, levelTheme: null, task: null };
    state.task = makeTask(level, null);
    renderTask();
  }

  // 🎲 – друга тема (от какво до какво), важи до края на нивото; числата остават.
  function reroll() {
    var cur = state.task.theme;
    var pool = THEMES.filter(function (t) { return t !== cur; });
    state.levelTheme = pool[rand(pool.length)];
    state.task.theme = state.levelTheme;
    var active = state.task.active;
    renderChain();
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.theme.bg);
    if (!state.locked) setActive(active);
    themeBtn.classList.remove("spin");
    void themeBtn.offsetWidth;
    themeBtn.classList.add("spin");
  }

  /* ---------- Нива ---------- */

  function openLevels() {
    var list = $("levels-list");
    list.innerHTML = "";
    list.style.setProperty("--count", MAX_LEVEL);
    for (var n = 1; n <= MAX_LEVEL; n++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "level-tile";
      if (n === state.level) b.classList.add("current");
      var best = progress.best[n];
      if (best !== undefined) b.classList.add("done");
      b.innerHTML = '<span class="level-num">' + n + "</span>" +
        (best !== undefined ? '<span class="level-best">' + Content.star() + best + "</span>" : "");
      b.addEventListener("click", startLevel.bind(null, n));
      list.appendChild(b);
    }
    showResetQuestion(false);
    levelsEl.hidden = false;
  }

  function showResetQuestion(show) {
    $("reset").hidden = show;
    $("reset-question").hidden = !show;
    $("reset-yes").hidden = !show;
    $("reset-no").hidden = !show;
  }

  $("score-star").innerHTML = Content.star();
  levelBtn.addEventListener("click", openLevels);
  themeBtn.addEventListener("click", reroll);
  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { $(btn.dataset.close).hidden = true; });
  });
  $("reset").addEventListener("click", function () { showResetQuestion(true); });
  $("reset-no").addEventListener("click", function () { showResetQuestion(false); });
  $("reset-yes").addEventListener("click", function () {
    progress = { level: 1, best: {} };
    saveProgress();
    startLevel(1);
  });
  $("again").addEventListener("click", function () { startLevel(state.level); });
  $("next-level").addEventListener("click", function () { startLevel(Math.min(MAX_LEVEL, state.level + 1)); });
  $("finish-levels").addEventListener("click", function () { finishEl.hidden = true; openLevels(); });

  startLevel(Math.min(MAX_LEVEL, Math.max(1, progress.level)));
})();
