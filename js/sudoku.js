/* Судоку 3×3 на нива: на ниво N липсват N полета (ниво 9 – целият квадрат).
   Задачите се редуват: картинки → цифри → картинки → букви → картинки → ...
   Всяко ниво е 10 задачи. Темите и съдържанието са в js/content.js.
   Отговорът се приема, ако спазва правилото (всяко точно веднъж в ред и колона)
   и квадратът още може да се довърши – така всяко вярно подреждане се зачита. */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var MAX_LEVEL = 9;
  var STORAGE_KEY = "sudoku-progress-v1";

  var THEMES = Content.THEMES;
  var MIX = "mix"; // всички теми, на смени

  var $ = function (id) { return document.getElementById(id); };
  var gridEl = $("grid");
  var optionsEl = $("options");
  var progressEl = $("progress");
  var scoreEl = $("score");
  var levelBtn = $("level-btn");
  var finishEl = $("finish");
  var levelsEl = $("levels");
  var themesEl = $("themes");
  var themeBtn = $("theme-btn");

  var state = null;
  var advanceTimer = null;
  var lastTheme = null;

  /* ---------- Запазен напредък (само в този браузър) ---------- */

  function loadProgress() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data && typeof data.level === "number") {
        if (!data.best) data.best = {};
        if (!data.theme) data.theme = MIX;
        return data;
      }
    } catch (e) { /* няма достъп до хранилището */ }
    return { level: 1, best: {}, theme: MIX };
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) { /* няма значение */ }
  }

  var progress = loadProgress();

  /* ---------- Помощни ---------- */

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function pick(arr, count, exclude) {
    var pool = arr.filter(function (x) { return !exclude || exclude.indexOf(x) === -1; });
    return shuffle(pool).slice(0, count);
  }

  /* Случаен латински квадрат 3×3 (всички 12 са възможни). */
  function latinSquare(symbols) {
    var rows = shuffle([0, 1, 2]);
    var cols = shuffle([0, 1, 2]);
    var square = [];
    for (var r = 0; r < 3; r++) {
      square.push([]);
      for (var c = 0; c < 3; c++) square[r].push(symbols[(rows[r] + cols[c]) % 3]);
    }
    return square;
  }

  function conflictsAt(board, r, c, sym) {
    var found = [];
    for (var k = 0; k < 3; k++) {
      if (k !== c && board[r][k] === sym) found.push({ r: r, c: k, where: "row" });
      if (k !== r && board[k][c] === sym) found.push({ r: k, c: c, where: "col" });
    }
    return found;
  }

  /* Може ли квадратът да се довърши с тези символи? (пълно изброяване – най-много 3^9) */
  function completable(board, symbols) {
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        if (board[r][c] !== null) continue;
        for (var i = 0; i < symbols.length; i++) {
          if (conflictsAt(board, r, c, symbols[i]).length) continue;
          board[r][c] = symbols[i];
          var ok = completable(board, symbols);
          board[r][c] = null;
          if (ok) return true;
        }
        return false;
      }
    }
    return true;
  }

  // Темите се редуват по вид: момичешка → момчешка → неутрална → ...
  // (започва от случаен вид), а в рамките на вида темата е случайна, без повторение подред.
  var TONES = ["girl", "boy", "neutral"];
  var toneIndex = Math.floor(Math.random() * TONES.length);

  function themeById(id) {
    return THEMES.filter(function (t) { return t.id === id; })[0] || null;
  }

  function nextTheme() {
    var chosen = themeById(progress.theme);
    if (chosen) return chosen;
    var tone = TONES[toneIndex++ % TONES.length];
    var pool = THEMES.filter(function (t) { return t.tone === tone && t !== lastTheme; });
    lastTheme = pool[Math.floor(Math.random() * pool.length)];
    return lastTheme;
  }

  function setTone(tone) {
    document.body.classList.remove("theme-neutral", "theme-girl", "theme-boy");
    document.body.classList.add("theme-" + tone);
  }

  // Картинки на четните задачи; между тях последователно цифри и букви.
  function kindFor(index) {
    if (index % 2 === 0) return "pic";
    return ((index - 1) / 2) % 2 === 0 ? "num" : "let";
  }

  function makeTask(level, index) {
    var kind = kindFor(index);
    var theme = kind === "pic" ? nextTheme() : null;
    var source = kind === "pic" ? theme.items : kind === "num" ? Content.NUMBERS : Content.LETTERS;
    var symbols;
    if (theme && theme.always) {
      // Напр. българското знаме винаги участва в темата „Знамена“.
      symbols = shuffle([theme.always].concat(pick(source, 2, [theme.always])));
    } else {
      symbols = pick(source, 3);
    }
    var square = latinSquare(symbols);

    var cells = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, level);
    var board = square.map(function (row) { return row.slice(); });
    var empty = {};
    cells.forEach(function (i) {
      board[Math.floor(i / 3)][i % 3] = null;
      empty[i] = true;
    });

    // Ако и трите символа се виждат в квадрата, добавяме един „чужд“ като 4-ти отговор.
    // Иначе детето няма как да знае кои три са позволени, затова показваме само тях.
    var visible = {};
    board.forEach(function (row) { row.forEach(function (s) { if (s !== null) visible[s] = true; }); });
    var allVisible = symbols.every(function (s) { return visible[s]; });
    var options = symbols.slice();
    if (allVisible) options.push(pick(source, 1, symbols)[0]);

    return {
      kind: kind,
      tone: theme ? theme.tone : "neutral",
      symbols: symbols,
      board: board,
      empty: empty,
      options: shuffle(options),
      active: null,
      mistakes: 0
    };
  }

  /* ---------- Рисуване ---------- */

  function cellEl(r, c) {
    return gridEl.querySelector('[data-r="' + r + '"][data-c="' + c + '"]');
  }

  function remaining() {
    var n = 0;
    state.task.board.forEach(function (row) { row.forEach(function (s) { if (s === null) n++; }); });
    return n;
  }

  function renderHeader() {
    levelBtn.textContent = "Ниво " + state.level + " ▾";
    renderThemeButton();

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
    gridEl.className = "grid kind-" + task.kind;
    optionsEl.className = "options kind-" + task.kind + " count-" + task.options.length;
    gridEl.innerHTML = "";
    optionsEl.innerHTML = "";

    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        var cell = document.createElement("div");
        cell.className = "cell";
        cell.setAttribute("role", "gridcell");
        cell.dataset.r = r;
        cell.dataset.c = c;
        if (task.board[r][c] === null) {
          cell.classList.add("empty");
          cell.textContent = "?";
          cell.addEventListener("click", onCellClick);
        } else {
          Content.render(cell, task.board[r][c]);
        }
        gridEl.appendChild(cell);
      }
    }

    task.options.forEach(function (sym) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      Content.render(btn, sym);
      btn.addEventListener("click", function () { choose(sym, btn); });
      optionsEl.appendChild(btn);
    });

    setTone(task.tone);
    gridEl.classList.add("enter");
    renderHeader();
    selectNextEmpty(-1);
  }

  /* ---------- Избор на празно поле ---------- */

  function setActive(r, c) {
    var task = state.task;
    gridEl.querySelectorAll(".cell.active").forEach(function (e) { e.classList.remove("active"); });
    task.active = { r: r, c: c };
    cellEl(r, c).classList.add("active");
    // Забранените отговори важат само за полето, за което са дадени.
    optionsEl.querySelectorAll(".option").forEach(function (b) {
      b.disabled = false;
      b.classList.remove("wrong", "right");
    });
  }

  // Следващото празно поле след позиция `from` (по редове), с връщане в началото.
  function selectNextEmpty(from) {
    var board = state.task.board;
    for (var step = 1; step <= 9; step++) {
      var i = (from + step + 9) % 9;
      var r = Math.floor(i / 3), c = i % 3;
      if (board[r][c] === null) { setActive(r, c); return true; }
    }
    return false;
  }

  function onCellClick(e) {
    if (state.locked) return;
    var r = +e.currentTarget.dataset.r, c = +e.currentTarget.dataset.c;
    if (state.task.board[r][c] !== null) return;
    setActive(r, c);
  }

  /* ---------- Логика ---------- */

  function flash(elements, cls, ms) {
    elements.forEach(function (e) { e.classList.add(cls); });
    setTimeout(function () {
      elements.forEach(function (e) { e.classList.remove(cls); });
    }, ms);
  }

  function choose(sym, btn) {
    var task = state.task;
    if (state.locked || btn.disabled || !task.active) return;
    var r = task.active.r, c = task.active.c;
    var board = task.board;

    var conflicts = conflictsAt(board, r, c, sym);
    var foreign = task.symbols.indexOf(sym) === -1;
    var deadEnd = false;
    if (!conflicts.length && !foreign) {
      board[r][c] = sym;
      deadEnd = !completable(board, task.symbols);
      board[r][c] = null;
    }

    if (conflicts.length || foreign || deadEnd) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      // Без текст: светват полетата, където този символ вече го има.
      flash(conflicts.map(function (x) { return cellEl(x.r, x.c); }), "conflict", 1400);
      return;
    }

    // Вярно
    board[r][c] = sym;
    var cell = cellEl(r, c);
    Content.render(cell, sym);
    cell.classList.remove("empty", "active");
    cell.classList.add("solved");
    cell.removeEventListener("click", onCellClick);
    Sounds.correct();

    if (remaining() > 0) {
      selectNextEmpty(r * 3 + c);
      return;
    }

    // Квадратът е готов.
    state.locked = true;
    task.active = null;
    btn.classList.add("right");
    flash(Array.prototype.slice.call(gridEl.querySelectorAll(".cell")), "glow", 1100);
    var first = task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) {
      state.stars++;
      starBurst();
    }
    renderHeader();
    advanceTimer = setTimeout(next, 1500);
  }

  function starBurst() {
    var box = gridEl.getBoundingClientRect();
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
    if (state.index >= TASKS_PER_LEVEL) {
      finishLevel();
      return;
    }
    state.task = makeTask(state.level, state.index);
    state.locked = false;
    renderTask();
  }

  function finishLevel() {
    renderHeader();
    var level = state.level;
    var stars = state.stars;
    progress.best[level] = Math.max(progress.best[level] || 0, stars);
    progress.level = Math.min(MAX_LEVEL, Math.max(progress.level, level + 1));
    saveProgress();

    var last = level === MAX_LEVEL;
    $("finish-title").textContent = last ? "Супер!" : "Браво!";
    $("finish-level").textContent = last
      ? "Мина всички " + MAX_LEVEL + " нива!"
      : "Ниво " + level + " е минато!";
    var starsHtml = "";
    for (var i = 0; i < stars; i++) starsHtml += Content.star();
    $("finish-stars").innerHTML = stars > 0 ? starsHtml : '<span class="finish-muscle">💪</span>';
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
    themesEl.hidden = true;
    state = {
      level: level,
      index: 0,
      stars: 0,
      results: [],
      locked: false,
      task: makeTask(level, 0)
    };
    renderTask();
  }

  /* ---------- Избор на ниво ---------- */

  function openLevels() {
    var list = $("levels-list");
    list.innerHTML = "";
    for (var n = 1; n <= MAX_LEVEL; n++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "level-tile";
      if (n === state.level) b.classList.add("current");
      var best = progress.best[n];
      if (best !== undefined) b.classList.add("done");
      // Неиграно ниво: само номерът в средата. Играно: номер и звезди отдолу.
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

  // Изтрива запазения напредък и започва от ниво 1 (с потвърждение, за да не стане случайно).
  function resetProgress() {
    progress = { level: 1, best: {}, theme: progress.theme };
    saveProgress();
    showResetQuestion(false);
    startLevel(1);
  }

  /* ---------- Избор на тема ---------- */

  function renderThemeButton() {
    var chosen = themeById(progress.theme);
    themeBtn.innerHTML = '<span class="theme-icon"></span><span class="theme-caret">▾</span>';
    var icon = themeBtn.firstChild;
    if (chosen) Content.render(icon, chosen.items[0]);
    else icon.textContent = "🎨";
  }

  function themeTile(id, name, iconItem, tone) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "theme-tile tone-" + tone;
    if (progress.theme === id) b.classList.add("current");
    b.innerHTML = '<span class="theme-tile-icon"></span><span class="theme-tile-name"></span>';
    if (iconItem) Content.render(b.firstChild, iconItem);
    else b.firstChild.textContent = "🎨";
    b.lastChild.textContent = name;
    b.addEventListener("click", function () { chooseTheme(id); });
    return b;
  }

  function openThemes() {
    var list = $("themes-list");
    list.innerHTML = "";
    list.appendChild(themeTile(MIX, "Всички", null, "mix"));
    THEMES.forEach(function (t) { list.appendChild(themeTile(t.id, t.name, t.items[0], t.tone)); });
    themesEl.hidden = false;
  }

  function chooseTheme(id) {
    progress.theme = id;
    saveProgress();
    themesEl.hidden = true;
    renderThemeButton();
    // Ако сега е задача с картинки и още не е решена, сменяме я веднага с новата тема.
    if (state.task.kind === "pic" && !state.locked) {
      state.task = makeTask(state.level, state.index);
      renderTask();
    }
  }

  $("score-star").innerHTML = Content.star();
  themeBtn.addEventListener("click", openThemes);
  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { $(btn.dataset.close).hidden = true; });
  });
  levelBtn.addEventListener("click", openLevels);
  $("reset").addEventListener("click", function () { showResetQuestion(true); });
  $("reset-no").addEventListener("click", function () { showResetQuestion(false); });
  $("reset-yes").addEventListener("click", resetProgress);
  $("again").addEventListener("click", function () { startLevel(state.level); });
  $("next-level").addEventListener("click", function () { startLevel(Math.min(MAX_LEVEL, state.level + 1)); });
  $("finish-levels").addEventListener("click", function () { finishEl.hidden = true; openLevels(); });
  gridEl.addEventListener("animationend", function (e) {
    if (e.target === gridEl) gridEl.classList.remove("enter");
  });

  // Започваме от първото още неминато ниво.
  startLevel(Math.min(MAX_LEVEL, Math.max(1, progress.level)));
})();
