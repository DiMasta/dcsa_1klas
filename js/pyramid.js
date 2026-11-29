/* Пирамиди: всяка тухличка е сбор от двете под нея. Числата са от 0 до 10.
   На ниво N липсват N тухлички; пирамидата расте с нивото.
   Всяка задача се решава стъпка по стъпка (едно събиране или изваждане наведнъж),
   без налучкване – това се проверява при създаването ѝ. */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var STORAGE_KEY = "pyramid-progress-v1";
  var STAR_DELAY = 450;
  var MAX_VALUE = 10;

  // Ниво → брой редове на пирамидата и брой липсващи тухлички.
  var LEVELS = [
    { rows: 2, hidden: 1 },
    { rows: 3, hidden: 2 },
    { rows: 3, hidden: 3 },
    { rows: 4, hidden: 4 },
    { rows: 4, hidden: 5 },
    { rows: 4, hidden: 6 }
  ];
  var MAX_LEVEL = LEVELS.length;

  var $ = function (id) { return document.getElementById(id); };
  var pyrEl = $("pyramid");
  var optionsEl = $("options");
  var progressEl = $("progress");
  var scoreEl = $("score");
  var levelBtn = $("level-btn");
  var finishEl = $("finish");
  var levelsEl = $("levels");

  var state = null;
  var advanceTimer = null;

  /* ---------- Запазен напредък ---------- */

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
    for (var i = arr.length - 1; i > 0; i--) {
      var j = rand(i + 1);
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // Пирамида като масив от редове: rows[0] е върхът, последният ред е основата.
  function buildFromBase(base) {
    var rows = [base];
    while (rows[0].length > 1) {
      var below = rows[0], above = [];
      for (var i = 0; i < below.length - 1; i++) above.push(below[i] + below[i + 1]);
      rows.unshift(above);
    }
    return rows;
  }

  // Случайна пирамида: всички числа ≤ 10, върхът поне 4, най-много една нула.
  function randomPyramid(n) {
    for (var tries = 0; tries < 5000; tries++) {
      var base = [];
      for (var i = 0; i < n; i++) base.push(rand(n === 2 ? 10 : n === 3 ? 6 : 4));
      var rows = buildFromBase(base);
      var all = [].concat.apply([], rows);
      var zeros = all.filter(function (v) { return v === 0; }).length;
      if (rows[0][0] <= MAX_VALUE && rows[0][0] >= 4 && zeros <= 1) return rows;
    }
    return buildFromBase(n === 2 ? [2, 3] : n === 3 ? [1, 2, 1] : [1, 1, 1, 1]);
  }

  // Всички „тройки“: тухличка отгоре и двете под нея (горе = ляво + дясно).
  function triads(rowsCount) {
    var list = [];
    for (var r = 0; r < rowsCount - 1; r++) {
      for (var i = 0; i <= r; i++) list.push([[r, i], [r + 1, i], [r + 1, i + 1]]);
    }
    return list;
  }

  function key(p) { return p[0] + "," + p[1]; }

  // Може ли да се реши стъпка по стъпка: всеки път има тройка с точно едно неизвестно.
  function solvableStepByStep(rowsCount, hidden) {
    var unknown = {};
    hidden.forEach(function (p) { unknown[key(p)] = true; });
    var left = hidden.length, tri = triads(rowsCount), progressMade = true;
    while (left && progressMade) {
      progressMade = false;
      tri.forEach(function (t) {
        var u = t.filter(function (p) { return unknown[key(p)]; });
        if (u.length === 1) { delete unknown[key(u[0])]; left--; progressMade = true; }
      });
    }
    return left === 0;
  }

  function makeTask(level) {
    var cfg = LEVELS[level - 1];
    for (var attempt = 0; attempt < 200; attempt++) {
      var values = randomPyramid(cfg.rows);
      var cells = [];
      values.forEach(function (row, r) { row.forEach(function (_, i) { cells.push([r, i]); }); });
      for (var t = 0; t < 300; t++) {
        var hidden = shuffle(cells.slice()).slice(0, cfg.hidden);
        if (solvableStepByStep(cfg.rows, hidden)) {
          var shown = values.map(function (row) { return row.slice(); });
          hidden.forEach(function (p) { shown[p[0]][p[1]] = null; });
          return { values: values, shown: shown, active: null, mistakes: 0 };
        }
      }
    }
    throw new Error("Не успях да направя пирамида");
  }

  /* ---------- Рисуване ---------- */

  function brickEl(r, i) {
    return pyrEl.querySelector('[data-r="' + r + '"][data-i="' + i + '"]');
  }

  function remaining() {
    var n = 0;
    state.task.shown.forEach(function (row) { row.forEach(function (v) { if (v === null) n++; }); });
    return n;
  }

  function renderHeader() {
    levelBtn.textContent = "Ниво " + state.level + " ▾";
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

  function renderTask() {
    var task = state.task;
    var rowsCount = task.values.length;
    pyrEl.innerHTML = "";
    pyrEl.style.setProperty("--n", rowsCount);
    pyrEl.className = "pyr enter";
    task.shown.forEach(function (row, r) {
      var rowEl = document.createElement("div");
      rowEl.className = "pyr-row";
      row.forEach(function (v, i) {
        var b = document.createElement("div");
        b.className = "brick row-" + (rowsCount - 1 - r);
        b.dataset.r = r;
        b.dataset.i = i;
        if (v === null) {
          b.classList.add("empty");
          b.textContent = "?";
          b.addEventListener("click", onBrickClick);
        } else {
          b.textContent = v;
        }
        rowEl.appendChild(b);
      });
      pyrEl.appendChild(rowEl);
    });
    renderHeader();
    selectNext();
  }

  /* ---------- Избор на празна тухличка и отговори ---------- */

  // Има ли достатъчно известни числа, за да се пресметне тази тухличка?
  function derivable(r, i) {
    var s = state.task.shown, n = s.length;
    if (r < n - 1 && s[r + 1][i] !== null && s[r + 1][i + 1] !== null) return true;
    if (r > 0 && i > 0 && s[r - 1][i - 1] !== null && s[r][i - 1] !== null) return true;
    if (r > 0 && i < r && s[r - 1][i] !== null && s[r][i + 1] !== null) return true;
    return false;
  }

  // Тухличките, от които се пресмята дадена (за подсказка при грешка).
  function helpers(r, i) {
    var s = state.task.shown, n = s.length;
    if (r < n - 1 && s[r + 1][i] !== null && s[r + 1][i + 1] !== null) return [[r + 1, i], [r + 1, i + 1]];
    if (r > 0 && i > 0 && s[r - 1][i - 1] !== null && s[r][i - 1] !== null) return [[r - 1, i - 1], [r, i - 1]];
    if (r > 0 && i < r && s[r - 1][i] !== null && s[r][i + 1] !== null) return [[r - 1, i], [r, i + 1]];
    return [];
  }

  // Следващата празна тухличка: първо такава, която вече може да се пресметне (отдолу нагоре).
  function selectNext() {
    var s = state.task.shown, first = null;
    for (var r = s.length - 1; r >= 0; r--) {
      for (var i = 0; i < s[r].length; i++) {
        if (s[r][i] !== null) continue;
        if (derivable(r, i)) { setActive(r, i); return; }
        if (!first) first = [r, i];
      }
    }
    if (first) setActive(first[0], first[1]);
  }

  function setActive(r, i) {
    var task = state.task;
    pyrEl.querySelectorAll(".brick.active").forEach(function (e) { e.classList.remove("active"); });
    task.active = { r: r, i: i };
    brickEl(r, i).classList.add("active");
    renderOptions();
  }

  // 4 отговора: верният и три близки числа (0–10).
  function renderOptions() {
    var a = state.task.active;
    var correct = state.task.values[a.r][a.i];
    var pool = [-1, 1, -2, 2, -3, 3]
      .map(function (d) { return correct + d; })
      .filter(function (v) { return v >= 0 && v <= MAX_VALUE; });
    var opts = [correct].concat(shuffle(pool.slice(0, 4)).slice(0, 3));
    for (var v = 0; opts.length < 4; v++) if (opts.indexOf(v) === -1) opts.push(v);
    opts.sort(function (x, y) { return x - y; });

    optionsEl.innerHTML = "";
    optionsEl.className = "options kind-num";
    opts.forEach(function (val) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.textContent = val;
      btn.addEventListener("click", function () { choose(val, btn); });
      optionsEl.appendChild(btn);
    });
  }

  function onBrickClick(e) {
    if (state.locked) return;
    var r = +e.currentTarget.dataset.r, i = +e.currentTarget.dataset.i;
    if (state.task.shown[r][i] !== null) return;
    setActive(r, i);
  }

  /* ---------- Логика ---------- */

  function flash(elements, cls, ms) {
    elements.forEach(function (e) { e.classList.add(cls); });
    setTimeout(function () { elements.forEach(function (e) { e.classList.remove(cls); }); }, ms);
  }

  function choose(val, btn) {
    var task = state.task;
    if (state.locked || btn.disabled || !task.active) return;
    var r = task.active.r, i = task.active.i;

    if (val !== task.values[r][i]) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      // Подсказка: светват тухличките, от които се пресмята.
      flash(helpers(r, i).map(function (p) { return brickEl(p[0], p[1]); }), "hint", 1400);
      return;
    }

    task.shown[r][i] = val;
    var b = brickEl(r, i);
    b.textContent = val;
    b.classList.remove("empty", "active");
    b.classList.add("solved");
    b.removeEventListener("click", onBrickClick);
    Sounds.correct();

    if (remaining() > 0) { selectNext(); return; }

    state.locked = true;
    task.active = null;
    btn.classList.add("right");
    flash(Array.prototype.slice.call(pyrEl.querySelectorAll(".brick")), "glow", 1100);
    var first = task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) {
      state.stars++;
      setTimeout(starBurst, STAR_DELAY);
    }
    renderHeader();
    advanceTimer = setTimeout(next, first ? STAR_DELAY + 1300 : 1500);
  }

  function starBurst() {
    var box = pyrEl.getBoundingClientRect();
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
    state.task = makeTask(state.level);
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
    state = { level: level, index: 0, stars: 0, results: [], locked: false, task: makeTask(level) };
    renderTask();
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
  pyrEl.addEventListener("animationend", function (e) { if (e.target === pyrEl) pyrEl.classList.remove("enter"); });

  startLevel(Math.min(MAX_LEVEL, Math.max(1, progress.level)));
})();
