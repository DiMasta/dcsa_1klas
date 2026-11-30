/* Лабиринт: детето рисува пътя квадратче по квадратче от героя до целта –
   с пръст по лабиринта или със стрелките (подредени като „плюс“). Връщането назад
   по пътя го изтрива. Бутонът в средата на стрелките започва отначало (с потвърждение).
   Звезда – ако пътят е намерен, без да се започва отначало.
   Лабиринтът е „блоков“: стените са квадратчета (дървета, скали, вода…), пътеките – също.
   С всяко ниво лабиринтът расте. */
(function () {
  "use strict";

  var TASKS_PER_LEVEL = 5;
  var STORAGE_KEY = "maze-progress-v1";
  var STAR_DELAY = 450;
  var LEVEL_SIZES = [4, 5, 6, 7, 8, 9];   // брой „стаи“ на страна; мрежата е 2n+1
  var MAX_LEVEL = LEVEL_SIZES.length;
  var TONES = ["girl", "boy", "neutral"];
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* Теми: цвят на пътеката и стените, украса по стените, герой → цел, цвят на молива. */
  var THEMES = [
    { name: "river",   tone: "neutral", floor: "#7cc8f5", wall: "#9bd37a", deco: ["🌳", "🌾", "🪨", "🌿"], from: "🚣", to: "🏝️", pen: "#ffffff", bg: ["🐟", "🦆", "🌊", "🐸", "🪷"] },
    { name: "forest",  tone: "neutral", floor: "#e3c79a", wall: "#3f8f45", deco: ["🌲", "🌳", "🍄", "🌲"], from: "🦊", to: "🏡", pen: "#c0262d", bg: ["🌲", "🍄", "🦔", "🐿️", "🍂"] },
    { name: "ski",     tone: "boy",     floor: "#ffffff", wall: "#bcd9f2", deco: ["🌲", "⛰️", "❄️", "🌲"], from: "⛷️", to: "🏁", pen: "#1f5fc0", bg: ["⛷️", "🏂", "❄️", "⛄", "🏔️"] },
    { name: "race",    tone: "boy",     floor: "#8d8f96", wall: "#5fbf5a", deco: ["🚧", "🌳", "🏁", "🌳"], from: "🏎️", to: "🏆", pen: "#ffd23f", bg: ["🏎️", "🏁", "🏆", "🚦", "🛞"] },
    { name: "dragon",  tone: "boy",     floor: "#e9d8b4", wall: "#6b4f8f", deco: ["🪨", "🔥", "🦴", "🪨"], from: "🐉", to: "💎", pen: "#ff6a00", bg: ["🐉", "🔥", "💎", "🏰", "🗡️"] },
    { name: "princess", tone: "girl",   floor: "#ffe3ef", wall: "#7fc77a", deco: ["🌷", "🌹", "🌸", "🌼"], from: "👸", to: "🏰", pen: "#d6246e", bg: ["👸", "🏰", "👑", "💎", "✨"] },
    { name: "bee",     tone: "girl",    floor: "#fff3c4", wall: "#9fdc7a", deco: ["🌼", "🌸", "🌻", "🌷"], from: "🐝", to: "🌻", pen: "#e0a800", bg: ["🐝", "🌼", "🍯", "🌸", "🌻"] },
    { name: "unicorn", tone: "girl",    floor: "#f3e8ff", wall: "#b9a3f0", deco: ["☁️", "⭐", "🌈", "☁️"], from: "🦄", to: "🌈", pen: "#8a3fd1", bg: ["🦄", "🌈", "⭐", "☁️", "💖"] },
    { name: "space",   tone: "boy",     floor: "#2b3a75", wall: "#101a3f", deco: ["⭐", "🪐", "☄️", "⭐"], from: "🚀", to: "🪐", pen: "#7ef0ff", bg: ["🚀", "🪐", "⭐", "🛸", "🌙"] },
    { name: "farm",    tone: "neutral", floor: "#e8d39b", wall: "#8dcf6a", deco: ["🌾", "🌻", "🌳", "🌾"], from: "🐷", to: "🏠", pen: "#c0262d", bg: ["🐷", "🐮", "🐔", "🌾", "🚜"] }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var mazeEl = $("maze");
  var toolsEl = $("options");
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
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = rand(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  /* ---------- Генериране ---------- */

  // Перфектен лабиринт (рекурсивно връщане) + няколко пробива за повече разклонения.
  function generate(n, extraOpenings) {
    var S = 2 * n + 1, grid = [];
    for (var y = 0; y < S; y++) { grid.push([]); for (var x = 0; x < S; x++) grid[y].push(1); }
    var stack = [[0, 0]], seen = {};
    seen["0,0"] = true;
    grid[1][1] = 0;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var nb = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).filter(function (d) {
        var nx = cur[0] + d[0], ny = cur[1] + d[1];
        return nx >= 0 && ny >= 0 && nx < n && ny < n && !seen[nx + "," + ny];
      });
      if (!nb.length) { stack.pop(); continue; }
      var d = nb[0], nx2 = cur[0] + d[0], ny2 = cur[1] + d[1];
      seen[nx2 + "," + ny2] = true;
      grid[2 * cur[1] + 1 + d[1]][2 * cur[0] + 1 + d[0]] = 0;
      grid[2 * ny2 + 1][2 * nx2 + 1] = 0;
      stack.push([nx2, ny2]);
    }
    // няколко допълнителни отвора – повече от един път, но с „капани“
    for (var k = 0; k < extraOpenings; k++) {
      var wx = 1 + rand(S - 2), wy = 1 + rand(S - 2);
      if (grid[wy][wx] === 1 && ((wx % 2 === 0 && wy % 2 === 1) || (wx % 2 === 1 && wy % 2 === 0))) grid[wy][wx] = 0;
    }
    return grid;
  }

  // Най-отдалечената клетка (по пътя) от дадена.
  function bfs(grid, sx, sy) {
    var S = grid.length, dist = {}, q = [[sx, sy]], far = [sx, sy];
    dist[sx + "," + sy] = 0;
    while (q.length) {
      var c = q.shift(), dc = dist[c[0] + "," + c[1]];
      if (dc > dist[far[0] + "," + far[1]]) far = c;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var x = c[0] + d[0], y = c[1] + d[1];
        if (x < 0 || y < 0 || x >= S || y >= S || grid[y][x] || dist[x + "," + y] !== undefined) return;
        dist[x + "," + y] = dc + 1;
        q.push([x, y]);
      });
    }
    return { far: far, dist: dist };
  }

  function makeTask(level, keepTheme) {
    var n = LEVEL_SIZES[level - 1];
    var grid = generate(n, level >= 3 ? Math.floor(n / 2) : 0);
    var S = grid.length;
    // старт в стая на ръба, цел – най-далечната стая от него
    var edge = [];
    for (var i = 0; i < n; i++) edge.push([2 * i + 1, 1], [2 * i + 1, S - 2], [1, 2 * i + 1], [S - 2, 2 * i + 1]);
    var s = edge[rand(edge.length)];
    var g = bfs(grid, s[0], s[1]).far;
    var tone = TONES[toneTurn++ % 3];
    var pool = THEMES.filter(function (t) { return t.tone === tone; });
    var theme = keepTheme || pool[rand(pool.length)];
    var deco = {};
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) if (grid[y][x] && rand(5) === 0) deco[x + "," + y] = rand(4);
    return { n: n, S: S, grid: grid, start: s, goal: g, path: [s], theme: theme, deco: deco, erased: false };
  }

  /* ---------- Рисуване ---------- */

  function el(name, attrs, text) {
    var e = document.createElementNS(SVG_NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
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

  var svg, pathLine, pathDots, heroEl;

  function renderMaze() {
    var t = state.task, th = t.theme, S = t.S;
    mazeEl.innerHTML = "";
    mazeEl.className = "maze enter theme-" + th.name;
    svg = el("svg", { viewBox: "0 0 " + S + " " + S, class: "maze-svg" });
    svg.appendChild(el("rect", { x: 0, y: 0, width: S, height: S, fill: th.floor }));
    var walls = el("g", { fill: th.wall });
    var decoG = el("g", { class: "deco", "font-size": 0.78, "text-anchor": "middle", "dominant-baseline": "central" });
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      if (!t.grid[y][x]) continue;
      walls.appendChild(el("rect", { x: x - 0.01, y: y - 0.01, width: 1.02, height: 1.02 }));
      var d = t.deco[x + "," + y];
      if (d !== undefined) decoG.appendChild(el("text", { x: x + 0.5, y: y + 0.55 }, th.deco[d]));
    }
    svg.appendChild(walls);
    svg.appendChild(decoG);
    // целта
    // целта – по-голяма от квадратчето, без фон, и пулсира
    var goalG = el("g", { class: "goal" });
    goalG.appendChild(el("text", { x: t.goal[0] + 0.5, y: t.goal[1] + 0.58, class: "emoji", "font-size": 1.7 }, th.to));
    svg.appendChild(goalG);
    // пътят
    pathLine = el("polyline", { class: "trail", fill: "none", stroke: th.pen, "stroke-width": 0.36, "stroke-linecap": "round", "stroke-linejoin": "round" });
    pathDots = el("g", { fill: th.pen });
    svg.appendChild(pathLine);
    svg.appendChild(pathDots);
    heroEl = el("text", { class: "emoji hero", "font-size": 1.2 }, th.from);
    svg.appendChild(heroEl);
    mazeEl.appendChild(svg);
    attachPointer();
    drawPath();
  }

  function drawPath() {
    var t = state.task;
    pathLine.setAttribute("points", t.path.map(function (c) { return (c[0] + 0.5) + "," + (c[1] + 0.5); }).join(" "));
    pathDots.innerHTML = "";
    t.path.forEach(function (c, i) {
      if (i > 0) pathDots.appendChild(el("circle", { cx: c[0] + 0.5, cy: c[1] + 0.5, r: 0.14 }));
    });
    var end = t.path[t.path.length - 1];
    heroEl.setAttribute("x", end[0] + 0.5);
    heroEl.setAttribute("y", end[1] + 0.56);
  }

  // Стрелки като „плюс“; в средата – започни отначало.
  function renderTools() {
    toolsEl.innerHTML = "";
    toolsEl.className = "options dpad";
    [
      { id: "up", label: "▲", dir: [0, -1], name: "Нагоре" },
      { id: "left", label: "◀", dir: [-1, 0], name: "Наляво" },
      { id: "restart", label: "↺", name: "Започни отначало" },
      { id: "right", label: "▶", dir: [1, 0], name: "Надясно" },
      { id: "down", label: "▼", dir: [0, 1], name: "Надолу" }
    ].forEach(function (b) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option pad pad-" + b.id;
      btn.textContent = b.label;
      btn.setAttribute("aria-label", b.name);
      if (b.dir) holdToRepeat(btn, function () { step(b.dir); });
      else btn.addEventListener("click", askRestart);
      toolsEl.appendChild(btn);
    });
  }

  // Задържане на стрелка: стъпка веднага, после още стъпки, докато е натисната.
  function holdToRepeat(btn, fn) {
    var timer = null;
    function stop() { clearTimeout(timer); timer = null; btn.classList.remove("held"); }
    btn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      stop();
      btn.classList.add("held");
      fn();
      (function loop(delay) {
        timer = setTimeout(function () { fn(); loop(140); }, delay);
      })(350);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { btn.addEventListener(ev, stop); });
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    // клавиатура (Enter/интервал върху бутона)
    btn.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
  }

  // Една стъпка със стрелка: напред по свободна пътечка или назад по пътя.
  function step(d) {
    if (state.locked) return;
    var t = state.task, p = t.path, last = p[p.length - 1];
    var nxt = [last[0] + d[0], last[1] + d[1]];
    if (nxt[0] < 0 || nxt[1] < 0 || nxt[0] >= t.S || nxt[1] >= t.S) return;
    if (p.length > 1 && same(p[p.length - 2], nxt)) { p.pop(); drawPath(); return; }
    if (!open(nxt) || indexInPath(nxt) >= 0) return;
    p.push(nxt);
    drawPath();
    if (same(nxt, t.goal)) win();
  }

  // Потвърждение преди да се изтрие пътят.
  function askRestart() {
    if (state.locked || state.task.path.length <= 1) return;
    var old = mazeEl.querySelector(".confirm");
    if (old) old.remove();
    var box = document.createElement("div");
    box.className = "confirm";
    box.innerHTML = '<p>Започваме отначало?</p><div class="confirm-btns">' +
      '<button type="button" class="big-btn big-btn-danger">Да</button>' +
      '<button type="button" class="big-btn">Не</button></div>';
    var btns = box.querySelectorAll("button");
    btns[0].addEventListener("click", function () { box.remove(); clearPath(); });
    btns[1].addEventListener("click", function () { box.remove(); });
    box.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    mazeEl.appendChild(box);
  }

  /* ---------- Рисуване с пръст ---------- */

  function cellAt(ev) {
    var r = svg.getBoundingClientRect(), S = state.task.S;
    var x = Math.floor((ev.clientX - r.left) / r.width * S);
    var y = Math.floor((ev.clientY - r.top) / r.height * S);
    if (x < 0 || y < 0 || x >= S || y >= S) return null;
    return [x, y];
  }

  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }
  function indexInPath(c) {
    var p = state.task.path;
    for (var i = 0; i < p.length; i++) if (same(p[i], c)) return i;
    return -1;
  }
  function open(c) { return !state.task.grid[c[1]][c[0]]; }

  /* Героят „следва“ пръста: стъпка по стъпка по пътечката към мястото на пръста,
     като избира посоката, която го доближава (първо по-голямата разлика).
     Пръстът не трябва да уцелва точно съседното квадратче. Ако пръстът е върху
     вече нарисувания път – пътят се връща до там. */
  function extendTo(c) {
    var t = state.task;
    var idx = indexInPath(c);
    if (idx >= 0) {
      if (idx < t.path.length - 1) { t.path = t.path.slice(0, idx + 1); drawPath(); }
      return;
    }
    var moved = false;
    for (var guard = 0; guard < t.S * t.S; guard++) {
      var p = t.path, last = p[p.length - 1];
      if (same(last, t.goal) || same(last, c)) break;
      var ddx = c[0] - last[0], ddy = c[1] - last[1];
      var moves = [];
      if (ddx) moves.push([Math.sign(ddx), 0, Math.abs(ddx)]);
      if (ddy) moves.push([0, Math.sign(ddy), Math.abs(ddy)]);
      moves.sort(function (a, b2) { return b2[2] - a[2]; });
      var took = false;
      for (var m = 0; m < moves.length; m++) {
        var nxt = [last[0] + moves[m][0], last[1] + moves[m][1]];
        if (open(nxt) && indexInPath(nxt) < 0) { p.push(nxt); took = true; moved = true; break; }
      }
      if (!took) break;
    }
    if (moved) {
      drawPath();
      if (same(t.path[t.path.length - 1], t.goal)) win();
    }
  }

  function clearPath() {
    if (state.locked) return;
    if (state.task.path.length > 1) state.task.erased = true;
    state.task.path = [state.task.start];
    drawPath();
  }

  var drawing = false;
  function attachPointer() {
    svg.addEventListener("pointerdown", function (ev) {
      if (state.locked) return;
      var c = cellAt(ev);
      if (!c) return;
      drawing = true;
      svg.setPointerCapture(ev.pointerId);
      extendTo(c);
      ev.preventDefault();
    });
    svg.addEventListener("pointermove", function (ev) {
      if (!drawing || state.locked) return;
      var c = cellAt(ev);
      if (!c) return;
      extendTo(c);
    });
    var stop = function () { drawing = false; };
    svg.addEventListener("pointerup", stop);
    svg.addEventListener("pointercancel", stop);
  }

  /* ---------- Край ---------- */

  function win() {
    state.locked = true;
    drawing = false;
    Sounds.correct();
    mazeEl.classList.add("won");
    var first = !state.task.erased;
    state.results[state.index] = first ? "first" : "later";
    if (first) { state.stars++; setTimeout(starBurst, STAR_DELAY); }
    renderHeader();
    advanceTimer = setTimeout(next, first ? STAR_DELAY + 1500 : 1700);
  }

  function starBurst() {
    var box = mazeEl.getBoundingClientRect();
    var star = document.createElement("div");
    star.className = "star-burst";
    star.innerHTML = Content.star();
    star.style.left = (box.left + box.width / 2) + "px";
    star.style.top = (box.top + box.height / 2) + "px";
    document.body.appendChild(star);
    setTimeout(function () { star.remove(); }, 1200);
  }

  function renderTask() {
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.theme.bg);
    renderMaze();
    renderTools();
    renderHeader();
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

  // 🎲 – друга тема (същият лабиринт и път)
  function reroll() {
    var cur = state.task.theme;
    var pool = THEMES.filter(function (t) { return t !== cur; });
    state.levelTheme = pool[rand(pool.length)];
    state.task.theme = state.levelTheme;
    setTone(state.task.theme.tone);
    if (window.Background) Background.set(state.task.theme.bg);
    renderMaze();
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

  document.addEventListener("keydown", function (e) {
    var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d && finishEl.hidden && levelsEl.hidden) { step(d); e.preventDefault(); }
  });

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

  // за автоматичните проверки
  window.MazeDebug = { task: function () { return state.task; } };

  startLevel(Math.min(MAX_LEVEL, Math.max(1, progress.level)));
})();
