/* Логика: разпознаване на връзки между предмети. Видовете задачи се редуват:
     big     – колко са ГОЛЕМИТЕ (или малките) в редица от предмети, букви, цифри, фигури;
     pattern – кое продължава поредицата (АБ, ААБ, АББ, АБВ, ААББ, големи/малки);
     odd     – кое е различното (друг вид, цвят, форма, размер, буква сред цифри) – докосва се в редицата;
     group   – колко са плодовете / животните / буквите … сред смесени неща;
     shape   – колко са червените / кръговете / големите триъгълници …;
     sort    – къде отива този предмет (при коя група).
   С нивото растат броят на нещата и сложността на признаците. */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var STORAGE_KEY = "logic-progress-v1";
  var STAR_DELAY = 450;
  var MAX_LEVEL = 6;
  var KINDS = ["big", "pattern", "odd", "group", "shape", "sort"];
  var TONES = ["girl", "boy", "neutral"];

  /* ---------- Категории (с множествено число за въпроса) ---------- */
  var CATS = [
    { id: "fruit",   pl: "плодовете",   items: ["🍎", "🍌", "🍓", "🍇", "🍐", "🍊", "🍉", "🍒", "🍋", "🍑"] },
    { id: "veg",     pl: "зеленчуците", items: ["🥕", "🥦", "🥒", "🌽", "🧅", "🥔", "🍆", "🫑"] },
    { id: "animal",  pl: "животните",   items: ["🐶", "🐱", "🦊", "🐸", "🐻", "🐼", "🦁", "🐵", "🐷", "🐮"] },
    { id: "car",     pl: "колите",      items: ["🚗", "🚕", "🚙", "🚌", "🚓", "🚑", "🚒", "🚜"] },
    { id: "toy",     pl: "играчките",   items: ["🧸", "🪀", "🪁", "🎈", "🧩", "🪅", "🎲", "🛴"] },
    { id: "flower",  pl: "цветята",     items: ["🌸", "🌻", "🌷", "🌹", "🌼", "🌺"] },
    { id: "clothes", pl: "дрехите",     items: ["👕", "👖", "👗", "🧦", "🧤", "🧣", "👒", "🧢"] }
  ];
  var LETTERS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЯ".split("");
  var DIGITS = "123456789".split("");

  /* ---------- Цветни фигури ---------- */
  var COLORS = [
    { c: "#e8333a", pl: "червените" }, { c: "#3a8dff", pl: "сините" },
    { c: "#3cb54a", pl: "зелените" },  { c: "#ffd23f", pl: "жълтите" }
  ];
  var SHAPES = [
    { s: "circle", pl: "кръговете", pl2: "кръгове" }, { s: "triangle", pl: "триъгълниците", pl2: "триъгълници" },
    { s: "square", pl: "квадратите", pl2: "квадрати" }, { s: "heart", pl: "сърцата", pl2: "сърца" },
    { s: "star", pl: "звездите", pl2: "звезди" }
  ];
  function shapeSvg(s, color) {
    var body;
    if (s === "circle") body = '<circle cx="50" cy="50" r="40"/>';
    else if (s === "triangle") body = '<polygon points="50,10 92,88 8,88"/>';
    else if (s === "square") body = '<rect x="12" y="12" width="76" height="76" rx="6"/>';
    else if (s === "heart") body = '<path d="M50 88 C18 64 6 46 16 30 C26 14 44 18 50 32 C56 18 74 14 84 30 C94 46 82 64 50 88 Z"/>';
    else body = '<polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="' + color + '" stroke="#1b1b1b" stroke-width="6" stroke-linejoin="round">' + body + "</g></svg>";
  }

  var $ = function (id) { return document.getElementById(id); };
  var stageEl = $("logic");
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

  function rand(n) { return Math.floor(Math.random() * n); }
  function randIn(a, b) { return a + rand(b - a + 1); }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = rand(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function pick(arr) { return arr[rand(arr.length)]; }
  function pickN(arr, n) { return shuffle(arr.slice()).slice(0, n); }

  /* ---------- Знаци (токени) ----------
     { t: "emoji"|"text"|"shape", v, big, color?, shape? } */
  function E(v, big) { return { t: "emoji", v: v, big: big !== false }; }
  function T(v, big) { return { t: "text", v: v, big: big !== false }; }
  function S(shape, color, big) { return { t: "shape", shape: shape, color: color, big: big !== false }; }
  function key(tk) { return [tk.t, tk.v, tk.shape, tk.color, tk.big].join("|"); }

  /* ---------- Задачи ---------- */

  // Колко са големите (или малките)?
  function makeBig(level) {
    var n = Math.min(10, 4 + level), small = level >= 5 && rand(2) === 0;
    var pool;
    if (level === 1) { var e = pick(pick(CATS).items); pool = function () { return E(e); }; }
    else if (level === 2) { var two = pickN(pick(CATS).items, 2); pool = function () { return E(pick(two)); }; }
    else if (level === 3) { var syms = pickN(LETTERS.concat(DIGITS), 3); pool = function () { return T(pick(syms)); }; }
    else if (level === 4) { var sh = pickN(SHAPES, 2), col = pick(COLORS).c; pool = function () { return S(pick(sh).s, col); }; }
    else {
      var mix = [function () { return E(pick(pick(CATS).items)); }, function () { return T(pick(LETTERS.concat(DIGITS))); },
                 function () { return S(pick(SHAPES).s, pick(COLORS).c); }];
      pool = function () { return pick(mix)(); };
    }
    var bigCount, items;
    for (var t = 0; t < 50; t++) {
      items = [];
      for (var i = 0; i < n; i++) { var tk = pool(); tk.big = rand(2) === 0; items.push(tk); }
      bigCount = items.filter(function (x) { return x.big; }).length;
      var want = small ? n - bigCount : bigCount;
      if (want >= 1 && want <= n - 1) break;
    }
    var ans = small ? n - bigCount : bigCount;
    return { kind: "big", q: small ? "Колко са МАЛКИТЕ?" : "Колко са ГОЛЕМИТЕ?", hint: small ? "small" : "big",
             row: items, answer: ans, numeric: true };
  }

  // Кое продължава?
  function makePattern(level) {
    var units = level === 1 ? ["AB"] : level === 2 ? ["AB", "AAB", "ABB"] : level === 3 ? ["ABB", "ABC", "AAB"]
      : level === 4 ? ["AABB", "ABC", "ABCC"] : ["AB", "AAB", "ABC", "AABB", "ABBC"];
    var unit = pick(units), letters = unit.split("").filter(function (c, i, a) { return a.indexOf(c) === i; });
    var sizeMode = level >= 5 && rand(2) === 0;   // поредица по размер: един и същ предмет, голям/малък
    var map = {};
    if (sizeMode) {
      var e = pick(pick(CATS).items), sizes = { A: true, B: false, C: true };
      if (letters.length === 3) { var e2 = pick(pick(CATS).items); letters.forEach(function (L) { map[L] = L === "C" ? E(e2, true) : E(e, sizes[L]); }); }
      else letters.forEach(function (L) { map[L] = E(e, sizes[L]); });
    } else {
      var src = level >= 4 && rand(2) ? pickN(SHAPES, 3).map(function (s, i) { return S(s.s, COLORS[i].c); })
        : level === 3 && rand(2) ? pickN(LETTERS.concat(DIGITS), 3).map(function (x) { return T(x); })
        : pickN(pick(CATS).items, 3).map(function (x) { return E(x); });
      letters.forEach(function (L, i) { map[L] = src[i]; });
    }
    var len = Math.min(10, Math.max(unit.length * 2 + 1, 5 + Math.floor(level / 2)));
    var seq = [];
    for (var i = 0; i < len; i++) seq.push(map[unit[i % unit.length]]);
    var answer = map[unit[len % unit.length]];
    var opts = [answer];
    letters.forEach(function (L) { if (key(map[L]) !== key(answer)) opts.push(map[L]); });
    if (sizeMode) opts.push(Object.assign({}, answer, { big: !answer.big }));
    var foreign = answer.t === "shape" ? S(pick(SHAPES).s, "#a77bf3") : answer.t === "text" ? T(pick(LETTERS)) : E(pick(pick(CATS).items));
    opts.push(foreign);
    var seen = {}, uniq = [];
    opts.forEach(function (o) { var k = key(o); if (!seen[k]) { seen[k] = 1; uniq.push(o); } });
    return { kind: "pattern", q: "Кое продължава?", hint: "pattern", row: seq.concat([{ t: "blank" }]),
             answer: answer, options: shuffle(uniq.slice(0, 4)) };
  }

  // Кое е различното? (докосва се в редицата)
  function makeOdd(level) {
    var n = level <= 2 ? 4 : 5, items = [], odd;
    var type = level === 1 ? "cat" : level === 2 ? pick(["cat", "color"]) : level === 3 ? pick(["cat", "color", "letter"])
      : pick(["cat", "color", "shape", "size", "letter"]);
    if (type === "cat") {
      var two = pickN(CATS, 2);
      items = pickN(two[0].items, n - 1).map(function (x) { return E(x); });
      odd = E(pick(two[1].items));
    } else if (type === "color") {
      var sh = pick(SHAPES).s, cs = pickN(COLORS, 2);
      for (var i = 0; i < n - 1; i++) items.push(S(sh, cs[0].c));
      odd = S(sh, cs[1].c);
    } else if (type === "shape") {
      var ss = pickN(SHAPES, 2), c = pick(COLORS).c;
      for (var j = 0; j < n - 1; j++) items.push(S(ss[0].s, c));
      odd = S(ss[1].s, c);
    } else if (type === "size") {
      var e = pick(pick(CATS).items), bigOdd = rand(2) === 0;
      for (var k = 0; k < n - 1; k++) items.push(E(e, !bigOdd));
      odd = E(e, bigOdd);
    } else {
      var lettersOdd = rand(2) === 0;
      items = pickN(lettersOdd ? DIGITS : LETTERS, n - 1).map(function (x) { return T(x); });
      odd = T(pick(lettersOdd ? LETTERS : DIGITS));
    }
    var at = rand(n);
    items.splice(at, 0, odd);
    return { kind: "odd", q: "Кое е различното?", hint: "odd", row: items, answerIndex: at, tapRow: true };
  }

  // Колко са плодовете / животните / буквите …?
  function makeGroup(level) {
    var n = Math.min(10, 4 + level), items = [], target, q, count;
    if (level >= 3 && rand(3) === 0) {
      var letters = rand(2) === 0;
      count = randIn(1, n - 2);
      for (var i = 0; i < n; i++) items.push(T(pick(i < count === letters ? LETTERS : DIGITS)));
      q = letters ? "Колко са БУКВИТЕ?" : "Колко са ЦИФРИТЕ?";
      target = letters ? T("А") : T("1");
    } else {
      var cats = pickN(CATS, level >= 4 ? 3 : 2), tc = cats[0];
      count = randIn(1, n - 2);
      for (var j = 0; j < n; j++) items.push(E(pick(j < count ? tc.items : pick(cats.slice(1)).items)));
      q = "Колко са " + tc.pl.toUpperCase() + "?";
      target = E(tc.items[0]);
    }
    if (level >= 5) items.forEach(function (x) { x.big = rand(3) > 0; });   // и различни размери, за да обърка
    return { kind: "group", q: q, hint: "group", hintItem: target, row: shuffle(items), answer: count, numeric: true };
  }

  // Колко са червените / кръговете / големите триъгълници / червените сърца?
  function makeShape(level) {
    var n = Math.min(10, 4 + level), items = [], q, test, sample;
    var mode = level === 1 ? "shape" : level === 2 ? "color" : level === 3 ? pick(["shape", "color"])
      : level === 4 ? pick(["color", "shape"]) : pick(["bigShape", "colorShape"]);
    var sh = pick(SHAPES), col = pick(COLORS);
    var shapes = pickN(SHAPES, level <= 2 ? 2 : 3), colors = pickN(COLORS, level <= 2 ? 2 : 3);
    if (shapes.indexOf(sh) < 0) shapes[0] = sh;
    if (colors.indexOf(col) < 0) colors[0] = col;
    for (var t = 0; t < 60; t++) {
      items = [];
      for (var i = 0; i < n; i++) {
        var s = pick(shapes).s, c = mode === "shape" && level === 1 ? col.c : pick(colors).c;
        items.push(S(s, mode === "color" && level === 2 ? c : c, level >= 3 ? rand(2) === 0 : true));
      }
      if (mode === "shape") test = function (x) { return x.shape === sh.s; };
      else if (mode === "color") test = function (x) { return x.color === col.c; };
      else if (mode === "bigShape") test = function (x) { return x.shape === sh.s && x.big; };
      else test = function (x) { return x.shape === sh.s && x.color === col.c; };
      var cnt = items.filter(test).length;
      if (cnt >= 1 && cnt <= n - 1) break;
    }
    if (mode === "shape") { q = "Колко са " + sh.pl.toUpperCase() + "?"; sample = S(sh.s, "#ffffff"); }
    else if (mode === "color") { q = "Колко са " + col.pl.toUpperCase() + "?"; sample = S("circle", col.c); }
    else if (mode === "bigShape") { q = "Колко са ГОЛЕМИТЕ " + sh.pl2.toUpperCase() + "?"; sample = S(sh.s, "#ffffff"); }
    else { q = "Колко са " + col.pl.toUpperCase() + " " + sh.pl2.toUpperCase() + "?"; sample = S(sh.s, col.c); }
    return { kind: "shape", q: q, hint: "group", hintItem: sample, row: items, answer: items.filter(test).length, numeric: true };
  }

  // Къде отива? – предметът и 3–4 групи с примери
  function makeSort(level) {
    var k = level <= 2 ? 3 : 4, cats = pickN(CATS, k), right = cats[0];
    var item = pick(right.items);
    var groups = cats.map(function (c) {
      var ex = pickN(c.items.filter(function (x) { return x !== item; }), 3);
      return { cat: c.id, items: ex.map(function (x) { return E(x); }) };
    });
    return { kind: "sort", q: "Къде отива?", hint: "sort", row: [E(item)], answer: right.id, options: shuffle(groups), groups: true };
  }

  function makeTask(level, index) {
    var kind = KINDS[index % KINDS.length];
    var task = kind === "big" ? makeBig(level) : kind === "pattern" ? makePattern(level) : kind === "odd" ? makeOdd(level)
      : kind === "group" ? makeGroup(level) : kind === "shape" ? makeShape(level) : makeSort(level);
    task.tone = TONES[toneTurn++ % 3];
    task.mistakes = 0;
    return task;
  }

  /* ---------- Рисуване ---------- */

  function tokenEl(tk, cls) {
    var el = document.createElement("span");
    el.className = "tok " + (tk.big === false ? "small" : "big") + (cls ? " " + cls : "");
    if (tk.t === "emoji") { el.classList.add("emoji"); el.textContent = tk.v; }
    else if (tk.t === "text") { el.classList.add("txt"); el.textContent = tk.v; }
    else if (tk.t === "shape") { el.classList.add("shp"); el.innerHTML = shapeSvg(tk.shape, tk.color); }
    else { el.classList.add("blank"); el.textContent = "?"; }
    return el;
  }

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

  function hintEl(task) {
    var h = document.createElement("div");
    h.className = "q-hint";
    if (task.hint === "big") { h.appendChild(tokenEl(S("circle", "#ffd23f", true), "hl")); h.appendChild(tokenEl(S("circle", "#ffd23f", false), "dim")); }
    else if (task.hint === "small") { h.appendChild(tokenEl(S("circle", "#ffd23f", true), "dim")); h.appendChild(tokenEl(S("circle", "#ffd23f", false), "hl")); }
    else if (task.hint === "group" && task.hintItem) h.appendChild(tokenEl(Object.assign({}, task.hintItem, { big: true }), "hl"));
    else if (task.hint === "odd") h.textContent = "🔍";
    else if (task.hint === "pattern") h.textContent = "➡️";
    else if (task.hint === "sort") h.textContent = "🧺";
    return h;
  }

  function renderStage() {
    var task = state.task;
    stageEl.innerHTML = "";
    stageEl.className = "logic enter kind-" + task.kind;
    var q = document.createElement("div");
    q.className = "question-line";
    q.appendChild(hintEl(task));
    var txt = document.createElement("span");
    txt.className = "q-text";
    txt.textContent = task.q;
    q.appendChild(txt);
    stageEl.appendChild(q);

    // дълга редица – в два равни реда (центрирани)
    var n = task.row.length, per = n > 6 ? Math.ceil(n / 2) : n;
    var wrap = document.createElement("div");
    wrap.className = "rows";
    wrap.style.setProperty("--n", per);
    var row = null;
    task.row.forEach(function (tk, i) {
      if (i % per === 0) { row = document.createElement("div"); row.className = "row"; wrap.appendChild(row); }
      var el = tokenEl(tk);
      if (task.tapRow) {
        el.classList.add("tap");
        el.addEventListener("click", function () { choose(i, el); });
      }
      row.appendChild(el);
    });
    stageEl.appendChild(wrap);
  }

  function renderOptions() {
    var task = state.task;
    optionsEl.innerHTML = "";
    optionsEl.className = "options logic-options kind-" + task.kind;
    if (task.tapRow) { optionsEl.innerHTML = '<p class="tap-note">👆 Докосни го горе</p>'; return; }
    var opts;
    if (task.numeric) {
      opts = [task.answer];
      shuffle([-1, 1, -2, 2, 3]).forEach(function (d) {
        var v = task.answer + d;
        if (v >= 0 && v <= 10 && opts.length < 4 && opts.indexOf(v) === -1) opts.push(v);
      });
      opts.sort(function (a, b) { return a - b; });
    } else opts = task.options;
    opts.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "option";
      if (task.numeric) b.textContent = o;
      else if (task.groups) { b.classList.add("group-opt"); o.items.forEach(function (it) { b.appendChild(tokenEl(Object.assign({}, it, { big: true }))); }); }
      else b.appendChild(tokenEl(o));
      b.addEventListener("click", function () { choose(o, b); });
      optionsEl.appendChild(b);
    });
  }

  function renderTask() {
    setTone(state.task.tone);
    renderStage();
    renderOptions();
    renderHeader();
  }

  /* ---------- Логика ---------- */

  function isRight(task, val) {
    if (task.tapRow) return val === task.answerIndex;
    if (task.numeric) return val === task.answer;
    if (task.groups) return val.cat === task.answer;
    return key(val) === key(task.answer);
  }

  function choose(val, btn) {
    var task = state.task;
    if (state.locked || btn.disabled) return;
    if (!isRight(task, val)) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      return;
    }
    state.locked = true;
    btn.classList.add("right");
    if (task.kind === "pattern") {
      var blank = stageEl.querySelector(".tok.blank");
      if (blank) blank.replaceWith(tokenEl(task.answer, "solved"));
    }
    if (task.numeric) {
      // показваме кои са били преброени
      var test = task.kind === "big" ? function (x) { return task.hint === "small" ? !x.big : x.big; } : null;
      if (test) stageEl.querySelectorAll(".rows .tok").forEach(function (el, i) { if (test(task.row[i])) el.classList.add("counted"); });
    }
    Sounds.correct();
    var first = task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) { state.stars++; Rewards.addStars(1); setTimeout(starBurst, STAR_DELAY); }
    renderHeader();
    advanceTimer = setTimeout(next, first ? STAR_DELAY + 1300 : 1500);
  }

  function starBurst() {
    var box = stageEl.getBoundingClientRect();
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
    state = { level: level, index: 0, stars: 0, results: [], locked: false, task: null };
    state.task = makeTask(level, 0);
    renderTask();
  }

  // 🎲 – друга задача от същия вид
  function reroll() {
    if (state.locked) return;
    var keep = state.task.kind;
    state.task = makeTask(state.level, KINDS.indexOf(keep));
    renderTask();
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

  window.LogicDebug = { task: function () { return state.task; } };
  startLevel(Math.min(MAX_LEVEL, Math.max(1, progress.level)));
})();
