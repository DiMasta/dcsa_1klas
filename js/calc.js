/* Смятане: четири вида задачи, които се редуват.
     missing  – липсващо число: 4 + ? = 7, 9 = ? − 1, 9 − 3 − ? = 2;
     compare  – сравняване: 7 − 4 ? 9 − 5  (<, =, >);
     signs    – липсващи знаци: 5 ? 8 ? 3  (+, −, =); приема се всяко вярно подреждане;
     pictures – картинки вместо числа: 1 + 1 = 🍎, 4 + 🍎 + 2 = 🍌 … после 🍎 = ?, 🍌 = ?
   Всички числа (и междинните резултати) са от 0 до 10. На ниво N има N неизвестни. */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var STORAGE_KEY = "calc-progress-v1";
  var STAR_DELAY = 450;
  var MAX_LEVEL = 6;
  var KINDS = ["missing", "compare", "signs", "pictures"];
  var TONES = ["girl", "boy", "neutral"];
  var MINUS = "−";

  var $ = function (id) { return document.getElementById(id); };
  var calcEl = $("calc");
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

  // Теми с емоджи (за картинките в равенствата и за фона)
  var THEMES = Content.THEMES.filter(function (t) {
    return t.items.every(function (x) { return x.indexOf(":") === -1; }) && t.items.length >= 5;
  });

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

  function rand(n) { return Math.floor(Math.random() * n); }
  function randIn(a, b) { return a + rand(b - a + 1); }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = rand(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  /* ---------- Токени ----------
     { t: "num", v } | { t: "op", v } | { t: "pic", p } (номер на картинка) |
     { t: "blank", kind: "num" | "sign" | "cmp", ans, row } */
  function N(v) { return { t: "num", v: v }; }
  function O(v) { return { t: "op", v: v }; }

  // Израз от две или три числа с + и −, всички междинни резултати в 0..10.
  function expr(terms) {
    for (var tries = 0; tries < 200; tries++) {
      var vals = [randIn(1, 10)], ops = [], cur = vals[0], ok = true;
      for (var i = 1; i < terms; i++) {
        var plus = rand(2) === 0;
        var b = plus ? randIn(0, 10 - cur) : randIn(0, cur);
        if (b === 0 && rand(3)) { ok = false; break; }
        vals.push(b); ops.push(plus ? "+" : MINUS);
        cur = plus ? cur + b : cur - b;
      }
      if (ok) return { vals: vals, ops: ops, value: cur };
    }
    return { vals: [2, 3], ops: ["+"], value: 5 };
  }

  function exprTokens(e) {
    var out = [N(e.vals[0])];
    for (var i = 0; i < e.ops.length; i++) { out.push(O(e.ops[i])); out.push(N(e.vals[i + 1])); }
    return out;
  }

  /* ---------- Видове задачи ---------- */

  function makeMissing(level) {
    var rows = [], count = Math.min(level, 5);
    for (var r = 0; r < count; r++) {
      var terms = level >= 3 && rand(2) ? 3 : 2;
      var e = expr(terms);
      var toks = exprTokens(e).concat([O("="), N(e.value)]);
      // кое липсва: резултатът (ниво 1) или едно от числата
      var numIdx = toks.map(function (t, i) { return t.t === "num" ? i : -1; }).filter(function (i) { return i >= 0; });
      var pick = level === 1 ? numIdx[numIdx.length - 1] : numIdx[rand(numIdx.length)];
      // при „− ? “ със 0 отговорът е еднозначен; при „a + ? = a“ – също (0)
      toks[pick] = { t: "blank", kind: "num", ans: toks[pick].v };
      // от ниво 2 понякога равенството е обърнато: 9 = ? − 1
      if (level >= 2 && rand(3) === 0) {
        var eq = toks.findIndex(function (t) { return t.t === "op" && t.v === "="; });
        toks = toks.slice(eq + 1).concat([O("=")], toks.slice(0, eq));
      }
      rows.push(toks);
    }
    return { kind: "missing", rows: rows };
  }

  function makeCompare(level) {
    var rows = [], count = Math.min(level, 5), signs = [];
    for (var r = 0; r < count; r++) {
      var a, b;
      if (level === 1) { a = expr(1); b = expr(1); }
      else { a = expr(rand(4) ? 2 : 1); b = expr(2); }
      // понякога равни (за „=“)
      if (rand(4) === 0 && level >= 2) {
        for (var t = 0; t < 50 && a.value !== b.value; t++) b = expr(2);
      }
      var ans = a.value > b.value ? ">" : a.value < b.value ? "<" : "=";
      signs.push(ans);
      if (rand(2)) { var x = a; a = b; b = x; ans = ans === ">" ? "<" : ans === "<" ? ">" : "="; signs[r] = ans; }
      rows.push(exprTokens(a).concat([{ t: "blank", kind: "cmp", ans: ans }], exprTokens(b)));
    }
    return { kind: "compare", rows: rows };
  }

  /* Знаци: числа с празни места между тях; точно едно „=“; смята се отляво надясно,
     междинните резултати не стават отрицателни. */
  function evalSide(nums, ops) {
    var cur = nums[0];
    for (var i = 0; i < ops.length; i++) {
      cur = ops[i] === "+" ? cur + nums[i + 1] : cur - nums[i + 1];
      if (cur < 0) return null;
    }
    return cur;
  }
  function validSigns(nums, ops) {
    var eq = ops.indexOf("=");
    if (eq < 0 || ops.lastIndexOf("=") !== eq) return false;
    var l = evalSide(nums.slice(0, eq + 1), ops.slice(0, eq));
    var r = evalSide(nums.slice(eq + 1), ops.slice(eq + 1));
    return l !== null && r !== null && l === r;
  }
  // Може ли редът да се довърши с текущите избори?
  function signsCompletable(row) {
    var nums = [], ops = [];
    row.forEach(function (t) {
      if (t.t === "num") nums.push(t.v);
      else if (t.t === "op") ops.push(t.v);
      else ops.push(t.chosen || null);
    });
    var open = [];
    ops.forEach(function (o, i) { if (o === null) open.push(i); });
    var choices = ["+", MINUS, "="];
    function rec(k) {
      if (k === open.length) return validSigns(nums, ops);
      for (var c = 0; c < 3; c++) { ops[open[k]] = choices[c]; if (rec(k + 1)) { ops[open[k]] = null; return true; } }
      ops[open[k]] = null;
      return false;
    }
    return rec(0);
  }

  function makeSignsRow(blanksWanted) {
    // 3 числа → 2 места; 4 числа → 3 места (едно от тях може да е дадено)
    for (var tries = 0; tries < 300; tries++) {
      var count = blanksWanted >= 3 ? 4 : 3;
      var e = expr(count - 1);
      // a op b = c  или  c = a op b, или при 4 числа: a op b op c = d / a op b = c op d
      var nums, ops;
      if (count === 3) {
        if (rand(2)) { nums = [e.vals[0], e.vals[1], e.value]; ops = [e.ops[0], "="]; }
        else { nums = [e.value, e.vals[0], e.vals[1]]; ops = ["=", e.ops[0]]; }
      } else {
        var f = expr(2);
        if (rand(2) && e.vals.length >= 3) { nums = e.vals.concat([e.value]); ops = e.ops.concat(["="]); }
        else {
          var g = expr(2);
          for (var k = 0; k < 80 && g.value !== f.value; k++) g = expr(2);
          if (g.value !== f.value) continue;
          nums = f.vals.concat(g.vals); ops = [f.ops[0], "=", g.ops[0]];
        }
      }
      if (nums.some(function (x) { return x === 0; })) continue;   // 0 прави знаците нееднозначни
      var row = [], blankIdx = shuffle(ops.map(function (_, i) { return i; })).slice(0, Math.min(blanksWanted, ops.length));
      for (var i = 0; i < nums.length; i++) {
        row.push(N(nums[i]));
        if (i < ops.length) {
          if (blankIdx.indexOf(i) >= 0) row.push({ t: "blank", kind: "sign", ans: ops[i] });
          else row.push(O(ops[i]));
        }
      }
      return { row: row, blanks: blankIdx.length };
    }
    return { row: [N(5), { t: "blank", kind: "sign", ans: "=" }, N(2), O("+"), N(3)], blanks: 1 };
  }

  function makeSigns(level) {
    var rows = [], left = level;
    while (left > 0 && rows.length < 5) {
      var want = level <= 2 ? 1 : Math.min(left, level >= 5 ? 3 : 2);
      var r = makeSignsRow(want);
      rows.push(r.row);
      left -= r.blanks;
    }
    return { kind: "signs", rows: rows };
  }

  /* Картинки: всяко равенство въвежда една нова картинка; всички стойности 0..10. */
  function makePictures(level) {
    var k = Math.min(level, 5), vals = [], rows = [];
    for (var p = 0; p < k; p++) {
      for (var tries = 0; tries < 300; tries++) {
        var v = rand(5) === 0 ? 0 : randIn(1, 10);
        // първи член: по-ранна картинка (ако има) или число
        var usePic = p > 0 && rand(4) !== 0;
        var t1 = usePic ? { t: "pic", p: rand(p) } : N(randIn(0, 10));
        var t1v = usePic ? vals[t1.p] : t1.v;
        var toks = null;
        if (rand(2) || p === 0) {
          // резултат: t1 ± n (± m) = P
          var diff = v - t1v, three = level >= 4 && rand(2);
          if (three) {
            var m = randIn(1, 3), sgn = rand(2) ? 1 : -1;
            var n = diff - sgn * m;
            if (Math.abs(n) > 10) continue;
            var mid = t1v + n;
            if (mid < 0 || mid > 10 || (n === 0)) continue;
            toks = [t1, O(n >= 0 ? "+" : MINUS), N(Math.abs(n)), O(sgn > 0 ? "+" : MINUS), N(m), O("="), { t: "pic", p: p }];
          } else {
            if (diff === 0 && rand(2)) continue;
            toks = [t1, O(diff >= 0 ? "+" : MINUS), N(Math.abs(diff)), O("="), { t: "pic", p: p }];
          }
        } else {
          // неизвестната е отляво: t1 ± P = c
          var plus = rand(2) === 0;
          var c = plus ? t1v + v : t1v - v;
          if (c < 0 || c > 10) continue;
          toks = [t1, O(plus ? "+" : MINUS), { t: "pic", p: p }, O("="), N(c)];
        }
        if (p === 0 && toks.some(function (x) { return x.t === "pic" && x.p !== 0; })) continue;
        vals.push(v);
        rows.push(toks);
        break;
      }
    }
    // въпросите: 🍎 = ?, 🍌 = ? …
    var asks = vals.map(function (v, i) { return [{ t: "pic", p: i }, O("="), { t: "blank", kind: "num", ans: v }]; });
    return { kind: "pictures", rows: rows, asks: asks, count: vals.length };
  }

  function makeTask(level, index, keepTheme) {
    var kind = KINDS[index % KINDS.length];
    var task = kind === "missing" ? makeMissing(level)
      : kind === "compare" ? makeCompare(level)
      : kind === "signs" ? makeSigns(level)
      : makePictures(level);
    var tone = TONES[toneTurn++ % 3];
    var pool = THEMES.filter(function (t) { return t.tone === tone; });
    task.theme = keepTheme || pool[rand(pool.length)];
    task.pics = shuffle(task.theme.items.slice()).slice(0, 5);
    // списък с празните места (по ред)
    task.blanks = [];
    task.rows.concat(task.asks || []).forEach(function (row, r) {
      row.forEach(function (tk) { if (tk.t === "blank") { tk.row = r; task.blanks.push(tk); } });
    });
    task.mistakes = 0;
    task.active = 0;
    return task;
  }

  /* ---------- Рисуване ---------- */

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

  function tokenEl(tk, task) {
    var el = document.createElement("span");
    if (tk.t === "num") { el.className = "tk num"; el.textContent = tk.v; }
    else if (tk.t === "op") { el.className = "tk op"; el.textContent = tk.v; }
    else if (tk.t === "pic") { el.className = "tk pic"; Content.render(el, task.pics[tk.p]); }
    else {
      el.className = "tk blank blank-" + tk.kind;
      tk.el = el;
      fillBlank(tk);
      el.addEventListener("click", function () {
        if (state.locked || tk.done) return;
        setActive(task.blanks.indexOf(tk));
      });
    }
    return el;
  }

  function fillBlank(tk) {
    tk.el.textContent = tk.done ? (tk.chosen || tk.ans) : "?";
    tk.el.classList.toggle("done", !!tk.done);
  }

  function renderCalc() {
    var task = state.task;
    calcEl.innerHTML = "";
    calcEl.className = "calc enter kind-" + task.kind;
    var lines = [];
    task.rows.forEach(function (row) { lines.push([row]); });
    if (task.asks) {
      // въпросите – по 2 или 3 на ред
      var per = task.asks.length <= 3 ? task.asks.length : Math.ceil(task.asks.length / 2);
      for (var i = 0; i < task.asks.length; i += per) lines.push(task.asks.slice(i, i + per).map(function (a) { return a; }));
    }
    var cols = 0;
    lines.forEach(function (groups) {
      var c = groups.reduce(function (s, g) { return s + g.length + 0.6; }, -0.6);
      cols = Math.max(cols, c);
    });
    calcEl.style.setProperty("--cols", cols);
    calcEl.style.setProperty("--lines", lines.length + (task.asks ? 0.4 : 0));

    lines.forEach(function (groups, li) {
      var line = document.createElement("div");
      line.className = "calc-line" + (task.asks && li >= task.rows.length ? " asks" : "");
      if (task.asks && li === task.rows.length) line.classList.add("first-ask");
      groups.forEach(function (g) {
        var grp = document.createElement("span");
        grp.className = "grp";
        g.forEach(function (tk) { grp.appendChild(tokenEl(tk, task)); });
        line.appendChild(grp);
      });
      calcEl.appendChild(line);
    });
  }

  function renderTask() {
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.pics);
    renderCalc();
    renderHeader();
    selectNext();
  }

  /* ---------- Отговори ---------- */

  function selectNext() {
    var b = state.task.blanks;
    for (var i = 0; i < b.length; i++) if (!b[i].done) { setActive(i); return; }
  }

  function setActive(i) {
    var task = state.task;
    task.active = i;
    calcEl.querySelectorAll(".blank.active").forEach(function (e) { e.classList.remove("active"); });
    task.blanks[i].el.classList.add("active");
    renderOptions();
  }

  function renderOptions() {
    var tk = state.task.blanks[state.task.active];
    var opts;
    if (tk.kind === "cmp") opts = ["<", "=", ">"];
    else if (tk.kind === "sign") opts = ["+", MINUS, "="];
    else {
      opts = [tk.ans];
      shuffle([-1, 1, -2, 2, 3, -3]).forEach(function (d) {
        var v = tk.ans + d;
        if (v >= 0 && v <= 10 && opts.length < 4 && opts.indexOf(v) === -1) opts.push(v);
      });
      opts.sort(function (a, b) { return a - b; });
    }
    optionsEl.innerHTML = "";
    optionsEl.className = "options kind-num" + (opts.length === 3 ? " three" : "");
    opts.forEach(function (val) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "option";
      b.textContent = val;
      b.addEventListener("click", function () { choose(val, b); });
      optionsEl.appendChild(b);
    });
  }

  function isRight(tk, val) {
    if (tk.kind !== "sign") return val === tk.ans;
    // знаци: приема се всеки избор, с който редът още може да стане вярно равенство
    tk.chosen = val;
    var ok = signsCompletable(state.task.rows[tk.row]);
    if (!ok) tk.chosen = null;
    return ok;
  }

  function choose(val, btn) {
    var task = state.task;
    if (state.locked || btn.disabled) return;
    var tk = task.blanks[task.active];
    if (!isRight(tk, val)) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      var line = tk.el.closest(".calc-line");
      line.classList.remove("shake"); void line.offsetWidth; line.classList.add("shake");
      return;
    }
    tk.done = true;
    if (tk.kind !== "sign") tk.chosen = val;
    fillBlank(tk);
    tk.el.classList.remove("active");
    tk.el.classList.add("solved");
    Sounds.correct();

    if (task.blanks.some(function (b) { return !b.done; })) { selectNext(); return; }

    state.locked = true;
    btn.classList.add("right");
    calcEl.querySelectorAll(".calc-line").forEach(function (l) { l.classList.add("glow"); });
    var first = task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) { state.stars++; Rewards.addStars(1); setTimeout(starBurst, STAR_DELAY); }
    renderHeader();
    advanceTimer = setTimeout(next, first ? STAR_DELAY + 1300 : 1500);
  }

  function starBurst() {
    var box = calcEl.getBoundingClientRect();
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
    state.task = makeTask(state.level, state.index, state.levelTheme);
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
    // звездите се записват, после идва лабиринтът-награда и диамантът
    Rewards.levelDone(level, MAX_LEVEL, stars, function (color) {
      if (color) $("finish-stars").insertAdjacentHTML("beforeend", '<span class="finish-gem">' + Rewards.diamond(color) + "</span>");
      finishEl.hidden = false;
      Sounds.finish();
    });
  }

  function startLevel(level) {
    clearTimeout(advanceTimer);
    finishEl.hidden = true;
    levelsEl.hidden = true;
    state = { level: level, index: 0, stars: 0, results: [], locked: false, levelTheme: null, task: null };
    state.task = makeTask(level, 0, null);
    renderTask();
  }

  // 🎲 – друга тема (картинки и фон) до края на нивото; задачата остава същата
  function reroll() {
    var cur = state.task.theme;
    var pool = THEMES.filter(function (t) { return t !== cur; });
    state.levelTheme = pool[rand(pool.length)];
    state.task.theme = state.levelTheme;
    state.task.pics = shuffle(state.levelTheme.items.slice()).slice(0, 5);
    var active = state.task.active;
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.pics);
    renderCalc();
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
