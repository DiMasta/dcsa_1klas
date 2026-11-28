/* Судоку 3×3: в квадрата липсва едно поле, детето избира от 4 възможности.
   Задачите се редуват – с картинки и с числа. */
(function () {
  "use strict";

  var TASKS_PER_ROUND = 10;

  var PICTURES = ["🍎", "🍌", "🍓", "🍇", "🍐", "⭐", "🎄", "⛄", "🎁", "🐶",
                  "🐱", "🐰", "🦊", "🐸", "🚗", "⚽", "🌸", "🎈", "🐟", "🦋"];
  var NUMBERS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

  var gridEl = document.getElementById("grid");
  var optionsEl = document.getElementById("options");
  var hintEl = document.getElementById("hint");
  var progressEl = document.getElementById("progress");
  var scoreEl = document.getElementById("score");
  var finishEl = document.getElementById("finish");

  var state = null;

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

  /* Случаен латински квадрат 3×3: всеки символ точно веднъж във всеки ред и колона.
     Цикличният квадрат с разбъркани редове и колони дава всички 12 възможни. */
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

  function makeTask(index) {
    var kind = index % 2 === 0 ? "pic" : "num";
    var source = kind === "pic" ? PICTURES : NUMBERS;
    var symbols = pick(kind === "num" ? NUMBERS.slice(1) : PICTURES, 3);
    var square = latinSquare(symbols);
    var missing = { r: Math.floor(Math.random() * 3), c: Math.floor(Math.random() * 3) };
    var answer = square[missing.r][missing.c];
    // Отговори: верният, другите два от квадрата и един, който го няма в квадрата.
    var extra = pick(source, 1, symbols)[0];
    return {
      kind: kind,
      symbols: symbols,
      square: square,
      missing: missing,
      answer: answer,
      options: shuffle(symbols.concat([extra])),
      mistakes: 0
    };
  }

  /* ---------- Рисуване ---------- */

  function renderProgress() {
    progressEl.innerHTML = "";
    for (var i = 0; i < TASKS_PER_ROUND; i++) {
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

  function cellAt(r, c) {
    return gridEl.querySelector('[data-r="' + r + '"][data-c="' + c + '"]');
  }

  function renderTask() {
    var task = state.task;
    gridEl.className = "grid kind-" + task.kind;
    optionsEl.className = "options kind-" + task.kind;
    gridEl.innerHTML = "";
    optionsEl.innerHTML = "";
    hintEl.textContent = "";
    hintEl.className = "hint";

    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        var cell = document.createElement("div");
        cell.className = "cell";
        cell.setAttribute("role", "gridcell");
        cell.dataset.r = r;
        cell.dataset.c = c;
        if (r === task.missing.r && c === task.missing.c) {
          cell.classList.add("missing");
          cell.textContent = "?";
        } else {
          cell.textContent = task.square[r][c];
        }
        gridEl.appendChild(cell);
      }
    }

    task.options.forEach(function (sym) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.textContent = sym;
      btn.addEventListener("click", function () { choose(sym, btn); });
      optionsEl.appendChild(btn);
    });

    gridEl.classList.add("enter");
    renderProgress();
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
    if (state.locked || btn.disabled) return;
    var m = task.missing;

    if (sym === task.answer) {
      state.locked = true;
      var cell = cellAt(m.r, m.c);
      cell.textContent = sym;
      cell.classList.remove("missing");
      cell.classList.add("solved");
      btn.classList.add("right");

      var line = [];
      for (var i = 0; i < 3; i++) {
        if (i !== m.c) line.push(cellAt(m.r, i));
        if (i !== m.r) line.push(cellAt(i, m.c));
      }
      flash(line, "glow", 1100);

      var first = task.mistakes === 0;
      state.results[state.index] = first ? "first" : "later";
      if (first) state.stars++;
      hintEl.textContent = first ? "Браво! ⭐" : "Точно така!";
      hintEl.className = "hint hint-good";
      renderProgress();
      Sounds.correct();

      setTimeout(next, 1500);
      return;
    }

    // Грешен отговор: показваме къде вече има такъв символ.
    task.mistakes++;
    btn.disabled = true;
    btn.classList.add("wrong");
    Sounds.wrong();

    var inRow = null, inCol = null;
    for (var k = 0; k < 3; k++) {
      if (k !== m.c && task.square[m.r][k] === sym) inRow = cellAt(m.r, k);
      if (k !== m.r && task.square[k][m.c] === sym) inCol = cellAt(k, m.c);
    }
    var conflicts = [inRow, inCol].filter(Boolean);

    if (inRow) hintEl.textContent = "В този ред вече има " + sym;
    else if (inCol) hintEl.textContent = "В тази колона вече има " + sym;
    else hintEl.textContent = sym + " го няма в квадрата. Тук са само " + task.symbols.join(" ");
    hintEl.className = "hint hint-bad";
    flash(conflicts, "conflict", 1400);
  }

  function next() {
    state.index++;
    if (state.index >= TASKS_PER_ROUND) {
      finish();
      return;
    }
    state.task = makeTask(state.index);
    state.locked = false;
    renderTask();
  }

  function finish() {
    renderProgress();
    var stars = state.stars;
    document.getElementById("finish-stars").textContent =
      stars > 0 ? new Array(stars + 1).join("⭐") : "💪";
    document.getElementById("finish-text").textContent =
      "Реши всички " + TASKS_PER_ROUND + " задачи! " + stars + " от тях – от първия път.";
    finishEl.hidden = false;
    Sounds.finish();
  }

  function startRound() {
    finishEl.hidden = true;
    state = {
      index: 0,
      stars: 0,
      results: [],
      locked: false,
      task: makeTask(0)
    };
    renderTask();
  }

  document.getElementById("again").addEventListener("click", startRound);
  gridEl.addEventListener("animationend", function () { gridEl.classList.remove("enter"); });

  startRound();
})();
