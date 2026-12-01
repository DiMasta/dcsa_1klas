/* Награди и обща статистика за всички игри.
   - Rewards.levelDone(level, maxLevel, stars, cb): записва звездите, пуска лабиринт-награда
     за това ниво и след него дава диамант с произволен цвят; cb(color) показва „Браво!“.
   - Rewards.totals(): { stars, diamonds: [цветове] } – за менюто.
   - Rewards.resetAll(): нулира нивата на всички игри, звездите и диамантите.
   - Rewards.diamond(color), Rewards.star(): иконки.
   Лабиринтът: детето води героя от началото до целта – с пръст (героят следва пръста)
   или със стрелките (задържане = продължава). Бутонът в средата започва отначало
   (с потвърждение). Лабиринтът расте с нивото. */
window.Rewards = (function () {
  "use strict";

  var KEY = "rewards-v1";
  var GAME_KEYS = ["sudoku-progress-v1", "pyramid-progress-v1", "figures-progress-v1", "chain-progress-v1",
                   "sequence-progress-v1", "calc-progress-v1", "maze-progress-v1"];
  var COLORS = ["#e8333a", "#ff9a3c", "#ffd23f", "#3cb54a", "#2ec4b6", "#3a8dff", "#a77bf3", "#ff6fae"];
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* ---------- Статистика ---------- */

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d.stars === "number") return { stars: d.stars, diamonds: d.diamonds || [] };
    } catch (e) { /* няма достъп */ }
    return { stars: 0, diamonds: [] };
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* няма значение */ } }

  function addStars(n) { var d = load(); d.stars += n; save(d); }
  function addDiamond(c) { var d = load(); d.diamonds.push(c); save(d); }
  function totals() { return load(); }
  function resetAll() {
    try {
      GAME_KEYS.concat([KEY]).forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* няма значение */ }
  }

  /* ---------- Иконки ---------- */

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  // Диамант с фасети в даден цвят.
  function diamond(color, cls) {
    var light = shade(color, 70), dark = shade(color, -45);
    return '<svg class="diamond' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<polygon points="22,18 78,18 96,40 50,94 4,40" fill="' + color + '" stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round"/>' +
      '<polygon points="22,18 36,40 4,40" fill="' + light + '"/>' +
      '<polygon points="36,40 64,40 50,18" fill="' + light + '" opacity=".8"/>' +
      '<polygon points="64,40 96,40 78,18" fill="' + dark + '" opacity=".6"/>' +
      '<polygon points="4,40 36,40 50,94" fill="' + light + '" opacity=".45"/>' +
      '<polygon points="64,40 96,40 50,94" fill="' + dark + '" opacity=".55"/>' +
      '<path d="M22 18 L36 40 L50 18 L64 40 L78 18 M4 40 L96 40 M36 40 L50 94 L64 40" fill="none" stroke="#1b1b1b" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="96,40 50,94 4,40 22,18 78,18" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round"/>' +
      '<ellipse cx="30" cy="28" rx="5" ry="3" fill="#fff" opacity=".8" transform="rotate(-30 30 28)"/></svg>';
  }

  var starN = 0;
  function star(cls) {
    var id = "rw-star-" + (starN++);
    return '<svg class="star-icon' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff176"/>' +
      '<stop offset=".55" stop-color="#ffcd1f"/><stop offset="1" stop-color="#ff9f00"/></linearGradient></defs>' +
      '<polygon points="50.0,8.0 61.2,37.6 92.8,39.1 68.1,58.9 76.5,89.4 50.0,72.0 23.5,89.4 31.9,58.9 7.2,39.1 38.8,37.6" fill="url(#' + id + ')" stroke="#111" stroke-width="5" stroke-linejoin="round"/>' +
      '<ellipse cx="42" cy="44" rx="6" ry="3.2" fill="#fff" opacity=".75" transform="rotate(-35 42 44)"/></svg>';
  }

  /* ---------- Лабиринт ---------- */

  var LEVEL_SIZES = [4, 5, 6, 7, 8, 9];   // „стаи“ на страна; мрежата е 2n+1

  var THEMES = [
    { name: "river",    floor: "#7cc8f5", wall: "#9bd37a", deco: ["🌳", "🌾", "🪨", "🌿"], from: "🚣", to: "🏝️", pen: "#ffffff" },
    { name: "forest",   floor: "#e3c79a", wall: "#3f8f45", deco: ["🌲", "🌳", "🍄", "🌲"], from: "🦊", to: "🏡", pen: "#c0262d" },
    { name: "ski",      floor: "#ffffff", wall: "#bcd9f2", deco: ["🌲", "⛰️", "❄️", "🌲"], from: "⛷️", to: "🏁", pen: "#1f5fc0" },
    { name: "race",     floor: "#8d8f96", wall: "#5fbf5a", deco: ["🚧", "🌳", "🏁", "🌳"], from: "🏎️", to: "🏆", pen: "#ffd23f" },
    { name: "dragon",   floor: "#e9d8b4", wall: "#6b4f8f", deco: ["🪨", "🔥", "🦴", "🪨"], from: "🐉", to: "🏰", pen: "#ff6a00" },
    { name: "princess", floor: "#ffe3ef", wall: "#7fc77a", deco: ["🌷", "🌹", "🌸", "🌼"], from: "👸", to: "🏰", pen: "#d6246e" },
    { name: "bee",      floor: "#fff3c4", wall: "#9fdc7a", deco: ["🌼", "🌸", "🌻", "🌷"], from: "🐝", to: "🌻", pen: "#e0a800" },
    { name: "unicorn",  floor: "#f3e8ff", wall: "#b9a3f0", deco: ["☁️", "⭐", "🌈", "☁️"], from: "🦄", to: "🌈", pen: "#8a3fd1" },
    { name: "space",    floor: "#2b3a75", wall: "#101a3f", deco: ["⭐", "🪐", "☄️", "⭐"], from: "🚀", to: "🪐", pen: "#7ef0ff" },
    { name: "farm",     floor: "#e8d39b", wall: "#8dcf6a", deco: ["🌾", "🌻", "🌳", "🌾"], from: "🐷", to: "🏠", pen: "#c0262d" }
  ];

  function rand(n) { return Math.floor(Math.random() * n); }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = rand(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function el(name, attrs, text) {
    var e = document.createElementNS(SVG_NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }

  // Перфектен лабиринт (рекурсивно връщане) + няколко пробива за разклонения.
  function generate(n, extra) {
    var S = 2 * n + 1, grid = [];
    for (var y = 0; y < S; y++) { grid.push([]); for (var x = 0; x < S; x++) grid[y].push(1); }
    var stack = [[0, 0]], seen = { "0,0": true };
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
    for (var k = 0; k < extra; k++) {
      var wx = 1 + rand(S - 2), wy = 1 + rand(S - 2);
      if (grid[wy][wx] === 1 && ((wx % 2 === 0 && wy % 2 === 1) || (wx % 2 === 1 && wy % 2 === 0))) grid[wy][wx] = 0;
    }
    return grid;
  }

  function farthest(grid, sx, sy) {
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
    return far;
  }

  var maze = null;   // текущият лабиринт (за автоматичните проверки)

  // Лабиринт за ниво 1..6 в прозорец над играта; done(color) – след наградата.
  function playMaze(mazeLevel, done) {
    var n = LEVEL_SIZES[Math.max(1, Math.min(LEVEL_SIZES.length, mazeLevel)) - 1];
    var grid = generate(n, mazeLevel >= 3 ? Math.floor(n / 2) : 0), S = grid.length;
    var edge = [];
    for (var i = 0; i < n; i++) edge.push([2 * i + 1, 1], [2 * i + 1, S - 2], [1, 2 * i + 1], [S - 2, 2 * i + 1]);
    var start = edge[rand(edge.length)], goal = farthest(grid, start[0], start[1]);
    var th = THEMES[rand(THEMES.length)];
    var color = COLORS[rand(COLORS.length)];
    var t = { S: S, grid: grid, start: start, goal: goal, path: [start], locked: false };
    maze = t;

    // Прозорецът
    var ov = document.createElement("div");
    ov.className = "maze-overlay";
    ov.innerHTML = '<div class="maze-card"><div class="maze-title">Награда: стигни до ' + th.to +
      ' и вземи ' + diamond(color, "title-diamond") + '</div><div class="maze"></div><div class="dpad"></div></div>';
    document.body.appendChild(ov);
    var mazeEl = ov.querySelector(".maze"), padEl = ov.querySelector(".dpad");

    // Рисуване
    var svg = el("svg", { viewBox: "0 0 " + S + " " + S, class: "maze-svg" });
    svg.appendChild(el("rect", { x: 0, y: 0, width: S, height: S, fill: th.floor }));
    var walls = el("g", { fill: th.wall });
    var decoG = el("g", { class: "deco", "font-size": 0.78 });
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      if (!grid[y][x]) continue;
      walls.appendChild(el("rect", { x: x - 0.01, y: y - 0.01, width: 1.02, height: 1.02 }));
      if (rand(5) === 0) decoG.appendChild(el("text", { x: x + 0.5, y: y + 0.55 }, th.deco[rand(4)]));
    }
    svg.appendChild(walls);
    svg.appendChild(decoG);
    var goalG = el("g", { class: "goal" });
    goalG.appendChild(el("text", { x: goal[0] + 0.5, y: goal[1] + 0.58, class: "emoji", "font-size": 1.7 }, th.to));
    svg.appendChild(goalG);
    var pathLine = el("polyline", { class: "trail", fill: "none", stroke: th.pen, "stroke-width": 0.36, "stroke-linecap": "round", "stroke-linejoin": "round" });
    var pathDots = el("g", { fill: th.pen });
    svg.appendChild(pathLine);
    svg.appendChild(pathDots);
    var hero = el("text", { class: "emoji hero", "font-size": 1.2 }, th.from);
    svg.appendChild(hero);
    mazeEl.appendChild(svg);

    function draw() {
      pathLine.setAttribute("points", t.path.map(function (c) { return (c[0] + 0.5) + "," + (c[1] + 0.5); }).join(" "));
      pathDots.innerHTML = "";
      t.path.forEach(function (c, k) { if (k > 0) pathDots.appendChild(el("circle", { cx: c[0] + 0.5, cy: c[1] + 0.5, r: 0.14 })); });
      var end = t.path[t.path.length - 1];
      hero.setAttribute("x", end[0] + 0.5);
      hero.setAttribute("y", end[1] + 0.56);
    }
    function isOpen(c) { return c[0] >= 0 && c[1] >= 0 && c[0] < S && c[1] < S && !grid[c[1]][c[0]]; }
    function inPath(c) { for (var k = 0; k < t.path.length; k++) if (same(t.path[k], c)) return k; return -1; }

    function step(d) {
      if (t.locked) return;
      var p = t.path, last = p[p.length - 1], nxt = [last[0] + d[0], last[1] + d[1]];
      if (p.length > 1 && same(p[p.length - 2], nxt)) { p.pop(); draw(); return; }
      if (!isOpen(nxt) || inPath(nxt) >= 0) return;
      p.push(nxt);
      draw();
      if (same(nxt, goal)) win();
    }

    // героят следва пръста по пътечката
    function follow(c) {
      if (t.locked) return;
      var idx = inPath(c);
      if (idx >= 0) { if (idx < t.path.length - 1) { t.path = t.path.slice(0, idx + 1); draw(); } return; }
      var moved = false;
      for (var guard = 0; guard < S * S; guard++) {
        var last = t.path[t.path.length - 1];
        if (same(last, goal) || same(last, c)) break;
        var dx = c[0] - last[0], dy = c[1] - last[1], moves = [];
        if (dx) moves.push([Math.sign(dx), 0, Math.abs(dx)]);
        if (dy) moves.push([0, Math.sign(dy), Math.abs(dy)]);
        moves.sort(function (a, b) { return b[2] - a[2]; });
        var took = false;
        for (var m = 0; m < moves.length; m++) {
          var nxt = [last[0] + moves[m][0], last[1] + moves[m][1]];
          if (isOpen(nxt) && inPath(nxt) < 0) { t.path.push(nxt); took = moved = true; break; }
        }
        if (!took) break;
      }
      if (moved) { draw(); if (same(t.path[t.path.length - 1], goal)) win(); }
    }

    function cellAt(ev) {
      var r = svg.getBoundingClientRect();
      var x = Math.floor((ev.clientX - r.left) / r.width * S), y = Math.floor((ev.clientY - r.top) / r.height * S);
      return x < 0 || y < 0 || x >= S || y >= S ? null : [x, y];
    }
    var drawing = false;
    svg.addEventListener("pointerdown", function (ev) {
      var c = cellAt(ev);
      if (!c || t.locked) return;
      drawing = true;
      svg.setPointerCapture(ev.pointerId);
      follow(c);
      ev.preventDefault();
    });
    svg.addEventListener("pointermove", function (ev) { if (drawing) { var c = cellAt(ev); if (c) follow(c); } });
    svg.addEventListener("pointerup", function () { drawing = false; });
    svg.addEventListener("pointercancel", function () { drawing = false; });

    // Стрелки (задържане = продължава) и започни отначало в средата
    function hold(btn, fn) {
      var timer = null;
      function stop() { clearTimeout(timer); btn.classList.remove("held"); }
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        stop();
        btn.classList.add("held");
        fn();
        (function loop(delay) { timer = setTimeout(function () { fn(); loop(140); }, delay); })(350);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { btn.addEventListener(ev, stop); });
      btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    }
    [["up", "▲", [0, -1]], ["left", "◀", [-1, 0]], ["restart", "↺"], ["right", "▶", [1, 0]], ["down", "▼", [0, 1]]].forEach(function (b) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pad pad-" + b[0];
      btn.textContent = b[1];
      if (b[2]) hold(btn, function () { step(b[2]); });
      else btn.addEventListener("click", askRestart);
      padEl.appendChild(btn);
    });

    function askRestart() {
      if (t.locked || t.path.length <= 1) return;
      var box = document.createElement("div");
      box.className = "confirm";
      box.innerHTML = '<p>Започваме отначало?</p><div class="confirm-btns">' +
        '<button type="button" class="big-btn big-btn-danger">Да</button><button type="button" class="big-btn">Не</button></div>';
      var btns = box.querySelectorAll("button");
      btns[0].addEventListener("click", function () { box.remove(); t.path = [start]; draw(); });
      btns[1].addEventListener("click", function () { box.remove(); });
      box.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      mazeEl.appendChild(box);
    }

    function onKey(e) {
      var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (d) { step(d); e.preventDefault(); }
    }
    document.addEventListener("keydown", onKey);

    function win() {
      t.locked = true;
      drawing = false;
      document.removeEventListener("keydown", onKey);
      if (window.Sounds) Sounds.correct();
      addDiamond(color);
      mazeEl.classList.add("won");
      var gem = document.createElement("div");
      gem.className = "gem-burst";
      gem.innerHTML = diamond(color);
      mazeEl.appendChild(gem);
      setTimeout(function () {
        ov.classList.add("closing");
        setTimeout(function () { ov.remove(); maze = null; done(color); }, 300);
      }, 1900);
    }

    draw();
  }

  /* Край на ниво в игра: звезди → лабиринт → диамант → „Браво!“ */
  function levelDone(level, maxLevel, stars, show) {
    addStars(stars);
    var mazeLevel = maxLevel <= LEVEL_SIZES.length ? level : Math.max(1, Math.round(level * LEVEL_SIZES.length / maxLevel));
    playMaze(mazeLevel, show);
  }

  return {
    levelDone: levelDone,
    playMaze: playMaze,
    totals: totals,
    resetAll: resetAll,
    diamond: diamond,
    star: star,
    COLORS: COLORS,
    debug: function () { return maze; }
  };
})();
