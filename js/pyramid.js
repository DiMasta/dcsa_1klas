/* Пирамиди: всяка тухличка е „сбор“ от двете под нея.
   Задачите се редуват: картинки → числа → букви → картинки → ...
     num   – числа от 0 до 10;
     count – картинки за броене (🍎🍎 + 🍎 = 🍎🍎🍎);
     seq   – картинките на двете долни тухлички заедно (в редица или една над друга);
     word  – 2 реда, истински срички и думи (М + А = МА, ЛИ + СА = ЛИСА);
     chain – букви една след друга (М, А, Ш → МА, АШ → МААШ).
   На ниво N липсват до N тухлички. Всяка задача се решава стъпка по стъпка
   (от две известни тухлички в една тройка) – това се проверява при създаването ѝ. */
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
  var PIC_ROWS = 3;      // картинките и веригите стигат до 3 реда, иначе върхът е претъпкан
  var COUNT_MAX = 8;     // най-много картинки в една тухличка при броенето

  // Срички и думи от две срички (главни букви)
  var CONSONANTS = "МТБДЛРКВНПСЗ".split("");
  var VOWELS = "АОУЕИ".split("");
  var WORDS = [
    ["МА", "МА"], ["ТА", "ТЕ"], ["БА", "БА"], ["ДЯ", "ДО"], ["ЛИ", "СА"], ["РИ", "БА"],
    ["КО", "ЗА"], ["ВО", "ДА"], ["ЛУ", "НА"], ["КО", "ЛА"], ["ЗИ", "МА"], ["РО", "ЗА"],
    ["СО", "ВА"], ["ВА", "ЗА"], ["ЖА", "БА"], ["КУ", "ЧЕ"], ["МЕ", "ЧЕ"], ["ПИ", "ЛЕ"],
    ["ДИ", "НЯ"], ["КИ", "НО"], ["КА", "ФЕ"], ["ЛИ", "МОН"], ["ЛЕ", "ВА"], ["ПА", "ТЕ"],
    ["СИ", "НЕ"], ["ЛО", "ДКА"], ["ПЧЕ", "ЛА"], ["ТОР", "ТА"]
  ];
  var SYLLABLES = [];
  WORDS.forEach(function (w) { w.forEach(function (x) { if (SYLLABLES.indexOf(x) === -1) SYLLABLES.push(x); }); });

  // Картинки за пирамидите: всички теми (вкл. знамена и нарисуваните герои)
  var PIC_THEMES = Content.THEMES;

  // Редуване на видовете и вариантите
  var KIND_ORDER = ["pic", "num", "let"];
  var picTurn = Math.random() < 0.5 ? 0 : 1;   // seq / count
  var letTurn = Math.random() < 0.5 ? 0 : 1;   // word / chain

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

  // „Сбор“ на две тухлички: числа се събират, низове и редици от картинки се долепят.
  function join(a, b) {
    return Array.isArray(a) ? a.concat(b) : a + b;
  }

  // Пирамида като масив от редове: rows[0] е върхът, последният ред е основата.
  function buildFromBase(base) {
    var rows = [base];
    while (rows[0].length > 1) {
      var below = rows[0], above = [];
      for (var i = 0; i < below.length - 1; i++) above.push(join(below[i], below[i + 1]));
      rows.unshift(above);
    }
    return rows;
  }

  function same(a, b) {
    return Array.isArray(a) ? a.join("|") === b.join("|") : a === b;
  }

  function pickTheme() {
    return PIC_THEMES[rand(PIC_THEMES.length)];
  }

  // Случайна пирамида с числа: всички ≤ max, върхът поне 4, най-много една нула.
  function randomNumbers(n, max, allowZero) {
    for (var tries = 0; tries < 5000; tries++) {
      var base = [];
      for (var i = 0; i < n; i++) {
        var hi = n === 2 ? max : n === 3 ? Math.ceil(max / 2) + 1 : 4;
        base.push(allowZero ? rand(hi) : 1 + rand(hi - 1));
      }
      var rows = buildFromBase(base);
      var all = [].concat.apply([], rows);
      var zeros = all.filter(function (v) { return v === 0; }).length;
      if (rows[0][0] <= max && rows[0][0] >= 3 && zeros <= 1) return rows;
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

  // Кой вид е задачата под този номер: картинки → числа → букви → ...
  function kindFor(index) {
    var k = KIND_ORDER[index % 3];
    if (k === "pic") return (picTurn++ % 2) ? "count" : "seq";
    if (k === "let") return (letTurn++ % 2) ? "chain" : "word";
    return "num";
  }

  // Пирамида (всички стойности) за даден вид и брой редове.
  function makeValues(kind, rows, extra) {
    if (kind === "num") return randomNumbers(rows, MAX_VALUE, true);
    if (kind === "count") return randomNumbers(rows, COUNT_MAX, false);
    if (kind === "seq") {
      var items = shuffle(extra.theme.items.slice()).slice(0, rows);
      return buildFromBase(items.map(function (x) { return [x]; }));
    }
    if (kind === "word") {
      if (extra.wordMode === "syllable") {
        return buildFromBase([CONSONANTS[rand(CONSONANTS.length)], VOWELS[rand(VOWELS.length)]]);
      }
      return buildFromBase(WORDS[rand(WORDS.length)].slice());
    }
    // chain: съгласна-гласна-съгласна или гласна-съгласна-гласна, за да има срички на втория ред
    var c = function () { return CONSONANTS[rand(CONSONANTS.length)]; };
    var v = function () { return VOWELS[rand(VOWELS.length)]; };
    var base = rand(2) ? [c(), v(), c()] : [v(), c(), v()];
    return buildFromBase(base.slice(0, rows));
  }

  function makeTask(level, index) {
    var cfg = LEVELS[level - 1];
    var kind = kindFor(index);
    var rows = cfg.rows, hidden = cfg.hidden;
    var extra = {};
    if (kind === "seq" || kind === "count") {
      extra.theme = pickTheme();
      extra.item = extra.theme.items[rand(extra.theme.items.length)];
      extra.layout = rand(2) ? "v" : "h";
    }
    if (kind === "seq" || kind === "count" || kind === "chain") {
      rows = Math.min(rows, PIC_ROWS);
      hidden = Math.min(hidden, rows === 2 ? 1 : 3);
    }
    if (kind === "word") {
      rows = 2;
      hidden = 1;
      extra.wordMode = level === 1 || rand(3) === 0 ? "syllable" : "word";
    }

    for (var attempt = 0; attempt < 200; attempt++) {
      var values = makeValues(kind, rows, extra);
      var cells = [];
      values.forEach(function (row, r) { row.forEach(function (_, i) { cells.push([r, i]); }); });
      for (var t = 0; t < 300; t++) {
        var hid = shuffle(cells.slice()).slice(0, hidden);
        if (solvableStepByStep(rows, hid)) {
          var shown = values.map(function (row) { return row.slice(); });
          hid.forEach(function (p) { shown[p[0]][p[1]] = null; });
          return {
            kind: kind, values: values, shown: shown, active: null, mistakes: 0,
            theme: extra.theme || null, item: extra.item, layout: extra.layout || "h"
          };
        }
      }
    }
    throw new Error("Не успях да направя пирамида");
  }

  /* ---------- Съдържание на тухличка или бутон ---------- */

  function pic(item) {
    var sp = document.createElement("span");
    sp.className = "pi";
    Content.render(sp, item);
    return sp;
  }

  function renderValue(el, v, task) {
    el.innerHTML = "";
    el.classList.remove("txt");
    if (task.kind === "num") {
      el.textContent = v;
      return;
    }
    if (task.kind === "word" || task.kind === "chain") {
      el.textContent = v;
      el.classList.add("txt");
      el.style.setProperty("--len", Math.max(2, v.length));
      return;
    }
    var box = document.createElement("span");
    if (task.kind === "count") {
      // Широката тухличка – в редица (до 4) или в два реда; квадратният бутон – в квадрат.
      var square = el.classList.contains("option");
      var cols = square ? Math.ceil(Math.sqrt(v)) : (v <= 4 ? v : Math.ceil(v / 2));
      box.className = "vals count";
      box.style.setProperty("--c", cols);
      box.style.setProperty("--r", Math.ceil(v / cols));
      for (var i = 0; i < v; i++) box.appendChild(pic(task.item));
    } else {
      box.className = "vals seq seq-" + task.layout;
      box.style.setProperty("--k", v.length);
      v.forEach(function (it) { box.appendChild(pic(it)); });
    }
    el.appendChild(box);
  }

  /* 3 грешни отговора, подобни на верния. */
  function distractors(task, r, i, correct) {
    var out = [];
    function add(x) {
      if (x === null || x === undefined) return;
      if (typeof x === "number" && (x < (task.kind === "count" ? 1 : 0) || x > (task.kind === "count" ? COUNT_MAX : MAX_VALUE))) return;
      if (same(x, correct)) return;
      if (out.some(function (o) { return same(o, x); })) return;
      out.push(x);
    }
    var n = task.values.length;
    var left = r < n - 1 ? task.values[r + 1][i] : null;
    var right = r < n - 1 ? task.values[r + 1][i + 1] : null;

    if (task.kind === "num" || task.kind === "count") {
      shuffle([-1, 1, -2, 2, -3, 3]).forEach(function (d) { add(correct + d); });
    } else if (task.kind === "seq") {
      var pool = task.theme.items.filter(function (x) { return correct.indexOf(x) === -1; });
      if (left) add(right.concat(left));                       // разменени
      if (correct.length > 1) add(correct.slice().reverse());   // наобратно
      add(correct.slice(0, -1).concat([pool[0]]));              // грешна последна
      add([pool[1]].concat(correct.slice(1)));                  // грешна първа
      if (correct.length > 1) add(correct.slice(1));            // липсва една
      shuffle(pool).forEach(function (x) { add([x]); });
    } else {
      var letters = CONSONANTS.concat(VOWELS);
      if (left) add(right + left);
      if (correct.length > 1) add(correct.split("").reverse().join(""));
      if (task.kind === "word" && r === 1 && correct.length > 1) shuffle(SYLLABLES.slice()).forEach(add);
      for (var k = 0; k < 20 && out.length < 6; k++) {
        var pos = rand(correct.length);
        add(correct.slice(0, pos) + letters[rand(letters.length)] + correct.slice(pos + 1));
      }
    }
    return shuffle(out).slice(0, 3);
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

  function setTone(tone) {
    document.body.classList.remove("theme-neutral", "theme-girl", "theme-boy");
    document.body.classList.add("theme-" + tone);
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
    pyrEl.className = "pyr enter kind-" + task.kind + (task.kind === "seq" ? " layout-" + task.layout : "");
    setTone(task.theme ? task.theme.tone : "neutral");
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
          renderValue(b, v, task);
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

  // 4 отговора: верният и три подобни (за числата – подредени по големина).
  function renderOptions() {
    var task = state.task, a = task.active;
    var correct = task.values[a.r][a.i];
    var opts = [correct].concat(distractors(task, a.r, a.i, correct));
    if (task.kind === "num" || task.kind === "count") opts.sort(function (x, y) { return x - y; });
    else shuffle(opts);

    optionsEl.innerHTML = "";
    optionsEl.className = "options kind-" + task.kind;
    opts.forEach(function (val) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      renderValue(btn, val, task);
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

    if (!same(val, task.values[r][i])) {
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
    renderValue(b, val, task);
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
    state.task = makeTask(state.level, state.index);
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
    state = { level: level, index: 0, stars: 0, results: [], locked: false, task: makeTask(level, 0) };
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
