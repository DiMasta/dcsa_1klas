/* Фигури: броене на триъгълници, квадрати и кръгове в картинка.
   Задачите се редуват: истинска картинка → чертеж специално за броене → ...
   Отговорите при чертежите се смятат от Shapes.analyze (виж js/shapes.js), така че са точни.
   След верен отговор фигурите светват една по една и се броят: 1, 2, 3… */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 10;
  var STORAGE_KEY = "figures-progress-v1";
  var STAR_DELAY = 450;
  var TYPES = ["tri", "sq", "circ"];

  // Ниво → трудност на картинката, най-много фигури от вид в чертежа, колко въпроса
  var LEVELS = [
    { real: 1, minMax: 1, maxMax: 3, asks: 1 },
    { real: 2, minMax: 2, maxMax: 5, asks: 2 },
    { real: 3, minMax: 3, maxMax: 8, asks: 3 },
    { real: 4, minMax: 4, maxMax: 9, asks: 3 },
    { real: 5, minMax: 5, maxMax: 99, asks: 3 }
  ];
  var MAX_LEVEL = LEVELS.length;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  var figEl = $("figure");
  var countEl = $("fig-count");
  var questionEl = $("question");
  var optionsEl = $("options");
  var progressEl = $("progress");
  var scoreEl = $("score");
  var levelBtn = $("level-btn");
  var finishEl = $("finish");
  var levelsEl = $("levels");

  var state = null;
  var advanceTimer = null;
  var realBag = [], specialBag = {};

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

  // Иконка на вид фигура за въпроса.
  function shapeIcon(t) {
    var inner = t === "tri" ? '<polygon points="12,3 22,21 2,21"/>'
      : t === "sq" ? '<rect x="3" y="3" width="18" height="18"/>'
      : '<circle cx="12" cy="12" r="9.5"/>';
    return '<svg class="shape-icon" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#1b1b1b" stroke-width="2.6" stroke-linejoin="round">' + inner + "</g></svg>";
  }
  var TYPE_NAMES = { tri: "триъгълници", sq: "квадрати", circ: "кръгове" };

  /* ---------- Задачи ---------- */

  // Обръщане/завъртане на чертежа – броят не се променя, а картинката изглежда различно.
  function transform(fig) {
    var flipX = rand(2), flipY = rand(2), swap = rand(2);
    function tp(x, y) {
      if (flipX) x = -x;
      if (flipY) y = -y;
      return swap ? [y, x] : [x, y];
    }
    return {
      id: fig.id, grid: fig.grid,
      segs: (fig.segs || []).map(function (s) { var a = tp(s[0], s[1]), b = tp(s[2], s[3]); return [a[0], a[1], b[0], b[1]]; }),
      circles: (fig.circles || []).map(function (c) { var p = tp(c[0], c[1]); return [p[0], p[1], c[2]]; })
    };
  }

  function maxCount(res) { return Math.max(res.tri.length, res.sq.length, res.circ.length); }

  function specialPool(cfg) {
    return Shapes.SPECIAL.filter(function (f) {
      var m = maxCount(Shapes.analyze(f));
      return m >= cfg.minMax && m <= cfg.maxMax;
    });
  }

  // Теглене без повторение, докато не се изчерпят всички.
  function draw(bag, source) {
    if (!bag.length) Array.prototype.push.apply(bag, shuffle(source.slice()));
    return bag.pop();
  }

  function chooseAsks(counts, n) {
    var present = TYPES.filter(function (t) { return counts[t] > 0; });
    if (present.length > n) present = shuffle(present).slice(0, n).sort(function (a, b) { return TYPES.indexOf(a) - TYPES.indexOf(b); });
    return present;
  }

  function makeTask(level, index) {
    var cfg = LEVELS[level - 1];
    var task = { mistakes: 0, q: 0, answers: {} };
    if (index % 2 === 0) {
      var gen = draw(realBag, Shapes.REAL);
      var pic = gen(cfg.real);
      task.kind = "real";
      task.pic = pic;
      task.flip = rand(2) === 1;   // огледално обърната – изглежда различно, броят е същият
      task.tone = pic.tone;
      task.items = { tri: [], sq: [], circ: [] };
      pic.parts.forEach(function (p, i) { if (task.items[p.t]) task.items[p.t].push(i); });
    } else {
      var lvlBag = specialBag[level] = specialBag[level] || [];
      var fig = transform(draw(lvlBag, specialPool(cfg)));
      task.kind = "special";
      task.fig = fig;
      task.tone = "neutral";
      task.items = Shapes.analyze(fig);
    }
    task.counts = { tri: task.items.tri.length, sq: task.items.sq.length, circ: task.items.circ.length };
    task.asks = chooseAsks(task.counts, cfg.asks);
    return task;
  }

  /* ---------- Рисуване на картинката ---------- */

  function svgEl(html, viewBox) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.classList.add("fig-svg");
    svg.innerHTML = html;
    return svg;
  }

  function renderReal(task) {
    var html = "";
    task.pic.parts.forEach(function (p, i) { html += '<g class="part" data-i="' + i + '">' + p.svg + "</g>"; });
    if (task.flip) html = '<g transform="translate(' + task.pic.w + ' 0) scale(-1 1)">' + html + "</g>";
    html += '<g class="labels"></g>';
    return svgEl(html, "0 0 " + task.pic.w + " " + task.pic.h);
  }

  function renderSpecial(task) {
    var f = task.fig, xs = [], ys = [];
    f.segs.forEach(function (s) { xs.push(s[0], s[2]); ys.push(s[1], s[3]); });
    f.circles.forEach(function (c) { xs.push(c[0] - c[2], c[0] + c[2]); ys.push(c[1] - c[2], c[1] + c[2]); });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var span = Math.max(maxX - minX, maxY - minY, 4);
    var pad = span * 0.2;   // място за брояча в ъгъла
    // поле с пропорции 6:5, както при истинските картинки
    var w = Math.max(maxX - minX + 2 * pad, (maxY - minY + 2 * pad) * 1.2);
    var h = w / 1.2;
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var vb = [cx - w / 2, cy - h / 2, w, h];
    var sw = span * 0.022;
    task.sw = sw;
    var html = "";
    if (f.grid) {
      for (var x = Math.ceil(vb[0]); x <= vb[0] + w; x++) html += '<line class="gridline" x1="' + x + '" y1="' + vb[1] + '" x2="' + x + '" y2="' + (vb[1] + h) + '"/>';
      for (var y = Math.ceil(vb[1]); y <= vb[1] + h; y++) html += '<line class="gridline" x1="' + vb[0] + '" y1="' + y + '" x2="' + (vb[0] + w) + '" y2="' + y + '"/>';
    }
    html = '<g stroke-width="' + (sw * 0.35) + '">' + html + "</g>";
    html += '<g class="hl-layer"></g>';
    html += '<g class="ink" fill="none" stroke="#1b1b1b" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round">';
    f.segs.forEach(function (s) { html += '<line x1="' + s[0] + '" y1="' + s[1] + '" x2="' + s[2] + '" y2="' + s[3] + '"/>'; });
    f.circles.forEach(function (c) { html += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"/>'; });
    html += "</g>";
    return svgEl(html, vb.join(" "));
  }

  function renderFigure() {
    var task = state.task;
    var old = figEl.querySelector("svg");
    if (old) old.remove();
    var svg = task.kind === "real" ? renderReal(task) : renderSpecial(task);
    figEl.insertBefore(svg, countEl);
    figEl.classList.remove("enter");
    void figEl.offsetWidth;
    figEl.classList.add("enter");
    countEl.hidden = true;
  }

  /* ---------- Въпрос и отговори ---------- */

  function renderQuestion() {
    var task = state.task;
    questionEl.innerHTML = "";
    task.asks.forEach(function (t, i) {
      var chip = document.createElement("div");
      chip.className = "q-chip" + (i === task.q ? " current" : "") + (task.answers[t] !== undefined ? " done" : "");
      chip.setAttribute("aria-label", "Колко " + TYPE_NAMES[t] + "?");
      chip.innerHTML = shapeIcon(t) + '<span class="q-eq">=</span><span class="q-val">' +
        (task.answers[t] !== undefined ? task.answers[t] : "?") + "</span>";
      questionEl.appendChild(chip);
    });
  }

  function renderOptions() {
    var task = state.task, t = task.asks[task.q];
    var correct = task.counts[t];
    var opts = [correct];
    shuffle([-1, 1, -2, 2, 3, -3]).forEach(function (d) {
      var v = correct + d;
      if (v >= 0 && opts.length < 4 && opts.indexOf(v) === -1) opts.push(v);
    });
    opts.sort(function (a, b) { return a - b; });
    optionsEl.innerHTML = "";
    optionsEl.className = "options kind-num";
    opts.forEach(function (v) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "option";
      b.textContent = v;
      b.addEventListener("click", function () { choose(v, b); });
      optionsEl.appendChild(b);
    });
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
    setTone(state.task.tone);
    renderFigure();
    renderQuestion();
    renderOptions();
    renderHeader();
  }

  /* ---------- Показване на намерените фигури една по една ---------- */

  function showFound(type, done) {
    var task = state.task, list = task.items[type];
    var svg = figEl.querySelector("svg");
    var n = list.length;
    if (!n) { done(); return; }
    var step = Math.max(180, Math.min(520, 2800 / n));
    countEl.hidden = false;
    countEl.innerHTML = shapeIcon(type) + '<span class="fc-num">0</span>';
    var numEl = countEl.querySelector(".fc-num");
    var i = 0;

    function next() {
      if (i >= n) {
        setTimeout(function () { clearFound(); done(); }, 700);
        return;
      }
      if (task.kind === "real") {
        var idx = list[i];
        var g = svg.querySelector('.part[data-i="' + idx + '"]');
        g.classList.add("hl");
        var c = task.pic.parts[idx].c;
        if (task.flip) c = [task.pic.w - c[0], c[1]];
        svg.querySelector(".labels").insertAdjacentHTML("beforeend",
          '<g class="num-label"><circle cx="' + c[0] + '" cy="' + c[1] + '" r="5.2"/><text x="' + c[0] + '" y="' + (c[1] + 0.3) + '">' + (i + 1) + "</text></g>");
      } else {
        var layer = svg.querySelector(".hl-layer");
        var item = list[i], sw = task.sw;
        layer.innerHTML = type === "circ"
          ? '<circle cx="' + item[0] + '" cy="' + item[1] + '" r="' + item[2] + '" class="hl-shape" stroke-width="' + (sw * 1.8) + '"/>'
          : '<polygon points="' + item.map(function (p) { return p.join(","); }).join(" ") + '" class="hl-shape" stroke-width="' + (sw * 1.8) + '"/>';
      }
      i++;
      numEl.textContent = i;
      Sounds.tick && Sounds.tick(i);
      setTimeout(next, step);
    }
    next();
  }

  function clearFound() {
    var svg = figEl.querySelector("svg");
    if (!svg) return;
    svg.querySelectorAll(".part.hl").forEach(function (g) { g.classList.remove("hl"); });
    var labels = svg.querySelector(".labels");
    if (labels) labels.innerHTML = "";
    var layer = svg.querySelector(".hl-layer");
    if (layer) layer.innerHTML = "";
    countEl.hidden = true;
  }

  /* ---------- Логика ---------- */

  function choose(v, btn) {
    var task = state.task;
    if (state.locked || btn.disabled) return;
    var t = task.asks[task.q];
    if (v !== task.counts[t]) {
      task.mistakes++;
      btn.disabled = true;
      btn.classList.add("wrong");
      Sounds.wrong();
      return;
    }
    state.locked = true;
    btn.classList.add("right");
    task.answers[t] = v;
    renderQuestion();
    Sounds.correct();
    showFound(t, function () {
      task.q++;
      if (task.q < task.asks.length) {
        state.locked = false;
        renderQuestion();
        renderOptions();
        return;
      }
      finishTask();
    });
  }

  function finishTask() {
    var first = state.task.mistakes === 0;
    state.results[state.index] = first ? "first" : "later";
    if (first) {
      state.stars++; Rewards.addStars(1);
      setTimeout(starBurst, 100);
    }
    renderHeader();
    advanceTimer = setTimeout(next, first ? 1500 : 700);
  }

  function starBurst() {
    var box = figEl.getBoundingClientRect();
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
    state = { level: level, index: 0, stars: 0, results: [], locked: false, task: null };
    state.task = makeTask(level, 0);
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

  startLevel(Math.min(MAX_LEVEL, Math.max(1, progress.level)));
})();
