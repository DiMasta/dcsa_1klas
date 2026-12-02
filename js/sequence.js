/* Поредица: редица от числа от 0 до 10 с липсващи числа.
   Видове редици: +1, −1, +2, −2, „планинка“ (1…7…2), +3.
   Форми и теми: балончета, капки, цветя, балони, вагончета, звезди, мъниста, кула.
   На ниво N липсват N числа (колкото позволява редицата). */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var STORAGE_KEY = "sequence-progress-v1";
  var STAR_DELAY = 450;
  var MAX_LEVEL = 6;

  var INK = "#1b1b1b";

  /* ---------- Форми (SVG 100 × 100; числото е в средата) ---------- */
  var SHAPES = {
    bubble: function (f, s) {
      return '<path d="M50 8 C76 8 92 24 92 46 C92 68 76 84 50 84 C44 84 39 83 35 82 L22 96 L26 78 C14 71 8 60 8 46 C8 24 24 8 50 8 Z" fill="' + f + '" stroke="' + s + '" stroke-width="5" stroke-linejoin="round"/>';
    },
    drop: function (f, s) {
      return '<path d="M50 12 L90 12 L90 52 A40 38 0 1 1 50 12 Z" fill="' + f + '" stroke="' + s + '" stroke-width="5" stroke-linejoin="round"/>';
    },
    flower: function (f, s) {
      var out = "";
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        out += '<circle cx="' + (50 + Math.cos(a) * 30) + '" cy="' + (50 + Math.sin(a) * 30) + '" r="18" fill="' + s + '" stroke="' + INK + '" stroke-width="3"/>';
      }
      return out + '<circle cx="50" cy="50" r="30" fill="' + f + '" stroke="' + INK + '" stroke-width="4"/>';
    },
    balloon: function (f, s) {
      return '<path d="M50 84 Q46 92 52 98" fill="none" stroke="' + INK + '" stroke-width="2.5"/>' +
        '<path d="M45 86 L50 80 L55 86 Z" fill="' + s + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<ellipse cx="50" cy="44" rx="38" ry="38" fill="' + f + '" stroke="' + s + '" stroke-width="5"/>' +
        '<ellipse cx="34" cy="26" rx="6" ry="10" transform="rotate(30 34 26)" fill="#fff" opacity=".6"/>';
    },
    wagon: function (f, s) {
      return '<rect x="6" y="18" width="88" height="62" rx="10" fill="' + f + '" stroke="' + s + '" stroke-width="5"/>' +
        '<circle cx="26" cy="86" r="10" fill="#333" stroke="' + INK + '" stroke-width="3"/><circle cx="74" cy="86" r="10" fill="#333" stroke="' + INK + '" stroke-width="3"/>';
    },
    star: function (f, s) {
      var p = [];
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 50;
        p.push((50 + Math.cos(a) * r).toFixed(1) + "," + (54 + Math.sin(a) * r).toFixed(1));
      }
      return '<polygon points="' + p.join(" ") + '" fill="' + f + '" stroke="' + s + '" stroke-width="5" stroke-linejoin="round"/>';
    },
    bead: function (f, s) {
      return '<circle cx="50" cy="50" r="42" fill="' + f + '" stroke="' + s + '" stroke-width="5"/>' +
        '<ellipse cx="34" cy="32" rx="8" ry="12" transform="rotate(35 34 32)" fill="#fff" opacity=".55"/>';
    },
    tier: null   // стъпалата на кулата се рисуват с CSS
  };

  // shape, layout (row/tower), цветове, вид (за фона) и малки картинки по фона
  var THEMES = [
    { shape: "bubble",  layout: "row",   fill: "#ffffff", stroke: "#1b1b1b", tone: "neutral", bg: ["💬", "🦜", "🐦", "🎤", "🗨️"] },
    { shape: "drop",    layout: "row",   fill: "#e6f6ff", stroke: "#2f9e3f", tone: "neutral", bg: ["💧", "☔", "🌧️", "🌈", "🐸"] },
    { shape: "flower",  layout: "row",   fill: "#fff3a3", stroke: "#ff9fc8", tone: "girl",    bg: ["🌸", "🌼", "🌷", "🦋", "🐝"] },
    { shape: "balloon", layout: "row",   fill: "#ffd0e4", stroke: "#e0569b", tone: "girl",    bg: ["🎈", "🎉", "🎁", "🎂", "🥳"] },
    { shape: "bead",    layout: "row",   fill: "#e9d8ff", stroke: "#8a3fd1", tone: "girl",    bg: ["📿", "💎", "👑", "✨", "💍"] },
    { shape: "wagon",   layout: "row",   fill: "#d6eaff", stroke: "#1f5fc0", tone: "boy",     bg: ["🚂", "🚃", "🛤️", "🚦", "🏁"] },
    { shape: "star",    layout: "row",   fill: "#fff3a3", stroke: "#e0a800", tone: "boy",     bg: ["⭐", "🌙", "🚀", "🪐", "🛸"] },
    { shape: "tier",    layout: "tower", fill: "#ffffff", stroke: "#7a9a4a", tone: "neutral", bg: ["🐫", "🌴", "☀️", "🏜️", "🦂"] }
  ];
  var TONES = ["girl", "boy", "neutral"];

  var $ = function (id) { return document.getElementById(id); };
  var seqEl = $("seq");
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
  var patternTurn = 0;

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
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = rand(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function range(a, b, step) {
    var out = [];
    for (var v = a; step > 0 ? v <= b : v >= b; v += step) out.push(v);
    return out;
  }

  /* ---------- Редици ----------
     Всяка функция връща { vals, keep } – keep са позициите, които винаги се виждат,
     за да може правилото да се познае еднозначно (напр. последното число се вижда,
     иначе 2 3 4 5 6 7 8 ? може да е и 9, и „планинка“ със 7). */
  var PATTERNS = {
    up1: function (hidden) {
      var len = Math.min(11, Math.max(5, hidden + 5)), start = rand(11 - len + 1);
      return { vals: range(start, start + len - 1, 1), keep: [0, 1, -1] };
    },
    down1: function (hidden) {
      var len = Math.min(11, Math.max(5, hidden + 5)), start = 10 - rand(11 - len + 1);
      return { vals: range(start, start - len + 1, -1), keep: [0, 1, -1] };
    },
    up2: function () {
      var v = rand(2) ? range(0, 10, 2) : range(1, 9, 2);
      return { vals: v, keep: [0, 1, -1] };
    },
    down2: function () {
      var v = rand(2) ? range(10, 0, -2) : range(9, 1, -2);
      return { vals: v, keep: [0, 1, -1] };
    },
    up3: function () {
      var s = rand(2);
      return { vals: range(s, s + 9, 3), keep: [0, 1, -1] };
    },
    mountain: function (hidden) {
      // нагоре с 1 до върха, после надолу с 1 (като 1 2 3 4 5 6 7 6 5 4 3 2)
      for (var t = 0; t < 200; t++) {
        var a = rand(4), peak = a + 4 + rand(10 - a - 3), b = Math.max(0, peak - 3 - rand(peak - 1));
        var vals = range(a, peak, 1).concat(range(peak - 1, b, -1));
        if (vals.length >= hidden + 6 && vals.length <= 12) {
          var p = vals.indexOf(peak);
          return { vals: vals, keep: [0, 1, p, p + 1, -1] };
        }
      }
      return { vals: [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2], keep: [0, 1, 6, 7, -1] };
    }
  };

  function capacity(name) {
    return { up1: 6, down1: 6, up2: 2, down2: 2, up3: 1, mountain: 6 }[name];
  }

  var ORDER = ["up1", "mountain", "down1", "up2", "up1", "down2", "up3", "down1"];

  function makeTask(level, keepTheme) {
    var hidden = level;
    // редица, в която се побират толкова липсващи; иначе следващата подред
    var name;
    for (var k = 0; k < ORDER.length; k++) {
      name = ORDER[patternTurn++ % ORDER.length];
      if (capacity(name) >= hidden) break;
    }
    if (capacity(name) < hidden) name = "up1";
    var tone = TONES[toneTurn++ % 3];
    var theme = keepTheme;
    if (!theme) {
      var pool = THEMES.filter(function (t) { return t.tone === tone; });
      theme = pool[rand(pool.length)];
    }
    var pat = PATTERNS[name](hidden);
    // кулата: най-много 7 стъпала
    if (theme.layout === "tower" && pat.vals.length > 7) {
      var other = THEMES.filter(function (t) { return t.tone === theme.tone && t.layout === "row"; });
      theme = keepTheme && keepTheme.layout === "row" ? keepTheme : other[rand(other.length)];
    }
    var keep = pat.keep.map(function (k) { return k < 0 ? pat.vals.length + k : k; });
    var free = [];
    pat.vals.forEach(function (_, i) { if (keep.indexOf(i) === -1) free.push(i); });
    var hid = shuffle(free).slice(0, Math.min(hidden, free.length)).sort(function (a, b) { return a - b; });
    return { name: name, vals: pat.vals, hidden: hid, known: {}, active: 0, mistakes: 0, theme: theme };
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

  function isHidden(task, i) {
    var n = task.hidden.indexOf(i);
    return n >= 0 && !task.known[n];
  }

  function shapeSvg(theme, fill) {
    var f = SHAPES[theme.shape];
    return f ? '<svg class="shape" viewBox="0 0 100 100" aria-hidden="true">' + f(fill, theme.stroke) + "</svg>" : "";
  }

  function itemFill(task, i) {
    if (isHidden(task, i)) return "#ffffff";
    return task.solved && task.solved[i] ? "#b9f2be" : task.theme.fill;
  }

  function fillItem(el, task, i) {
    var hiddenNow = isHidden(task, i);
    el.classList.toggle("empty", hiddenNow);
    el.innerHTML = shapeSvg(task.theme, itemFill(task, i)) + '<span class="num">' + (hiddenNow ? "?" : task.vals[i]) + "</span>";
  }

  function renderSeq() {
    var task = state.task, n = task.vals.length, theme = task.theme;
    seqEl.innerHTML = "";
    seqEl.className = "seq enter layout-" + theme.layout + " shape-" + theme.shape;
    // по редове, равномерно: до 5 – един ред; 6–8 – два реда; 9–12 – три реда
    var perRow = theme.layout === "tower" ? 1 : n <= 5 ? n : n <= 8 ? Math.ceil(n / 2) : Math.ceil(n / 3);
    seqEl.style.setProperty("--per", perRow);
    seqEl.style.setProperty("--n", n);
    var row = null;
    for (var i = 0; i < n; i++) {
      if (i % perRow === 0) {
        row = document.createElement("div");
        row.className = "seq-row";
        seqEl.appendChild(row);
      }
      var it = document.createElement("div");
      it.className = "item";
      it.dataset.i = i;
      if (theme.layout === "tower") it.style.setProperty("--k", i);
      fillItem(it, task, i);
      it.addEventListener("click", onItemClick);
      row.appendChild(it);
    }
  }

  function itemEl(i) { return seqEl.querySelector('.item[data-i="' + i + '"]'); }

  function renderTask() {
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.theme.bg);
    renderSeq();
    renderHeader();
    selectNext();
  }

  /* ---------- Неизвестни и отговори ---------- */

  function selectNext() {
    var task = state.task;
    for (var n = 0; n < task.hidden.length; n++) if (!task.known[n]) { setActive(n); return; }
  }

  function setActive(n) {
    var task = state.task;
    task.active = n;
    seqEl.querySelectorAll(".active").forEach(function (e) { e.classList.remove("active"); });
    itemEl(task.hidden[n]).classList.add("active");
    renderOptions();
  }

  function onItemClick(e) {
    if (state.locked) return;
    var n = state.task.hidden.indexOf(+e.currentTarget.dataset.i);
    if (n >= 0 && !state.task.known[n]) setActive(n);
  }

  function renderOptions() {
    var task = state.task, i = task.hidden[task.active];
    var correct = task.vals[i];
    var opts = [correct];
    // съседите и числата около верния (типични грешки)
    var cand = [];
    if (i > 0) cand.push(task.vals[i - 1]);
    if (i < task.vals.length - 1) cand.push(task.vals[i + 1]);
    shuffle([-1, 1, -2, 2, 3]).forEach(function (d) { cand.push(correct + d); });
    cand.forEach(function (v) { if (v >= 0 && v <= 10 && opts.indexOf(v) === -1 && opts.length < 4) opts.push(v); });
    for (var v = 0; opts.length < 4; v++) if (opts.indexOf(v) === -1) opts.push(v);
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

  function flash(elements, cls, ms) {
    elements.forEach(function (e) { if (e) e.classList.add(cls); });
    setTimeout(function () { elements.forEach(function (e) { if (e) e.classList.remove(cls); }); }, ms);
  }

  function choose(val, btn) {
    var task = state.task;
    if (state.locked || btn.disabled) return;
    var i = task.hidden[task.active];
    if (val !== task.vals[i]) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      // подсказка: светват най-близките видими числа отляво и отдясно
      var near = [];
      for (var l = i - 1; l >= 0; l--) if (!isHidden(task, l)) { near.push(itemEl(l)); break; }
      for (var r = i + 1; r < task.vals.length; r++) if (!isHidden(task, r)) { near.push(itemEl(r)); break; }
      flash(near, "hint", 1400);
      return;
    }
    task.known[task.active] = true;
    task.solved = task.solved || {};
    task.solved[i] = true;
    var el = itemEl(i);
    fillItem(el, task, i);
    el.classList.remove("active");
    el.classList.add("solved");
    Sounds.correct();

    if (task.hidden.some(function (_, n) { return !task.known[n]; })) { selectNext(); return; }

    state.locked = true;
    btn.classList.add("right");
    flash(Array.prototype.slice.call(seqEl.querySelectorAll(".item")), "glow", 1100);
    var first = task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) { state.stars++; Rewards.addStars(1); setTimeout(starBurst, STAR_DELAY); }
    renderHeader();
    advanceTimer = setTimeout(next, first ? STAR_DELAY + 1300 : 1500);
  }

  function starBurst() {
    var box = seqEl.getBoundingClientRect();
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
    state.task = makeTask(level, null);
    renderTask();
  }

  // 🎲 – друга форма и тема до края на нивото (числата остават)
  function reroll() {
    var cur = state.task.theme, n = state.task.vals.length;
    var pool = THEMES.filter(function (t) { return t !== cur && (t.layout === "row" || n <= 7); });
    state.levelTheme = pool[rand(pool.length)];
    state.task.theme = state.levelTheme;
    var active = state.task.active;
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.theme.bg);
    renderSeq();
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
