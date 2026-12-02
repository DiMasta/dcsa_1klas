/* Пирамиди: всяка тухличка е „сбор“ от двете под нея.
   Задачите се редуват: картинки → числа → картинки → букви → картинки → ...
     num   – числа от 0 до 10;
     combo – 2 реда, логическа комбинация: 🐰 + 🧣 = зайче с шал, червено + зелено =
             коледна топка в тези цветове, 🪜 + 🚚 = 🚒 (виж js/characters.js);
     count – картинки за броене, до 4 в тухличка (🍎🍎 + 🍎 = 🍎🍎🍎);
     seq   – картинките на двете долни тухлички заедно (в редица или една над друга);
     word  – 2 реда, истински срички и думи (М + А = МА, ЛИ + СА = ЛИСА).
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
  var PIC_ROWS = 3;      // картинките заедно стигат до 3 реда – най-много 4 във върха
  var COUNT_MAX = 4;     // най-много картинки в една тухличка при броенето (2 реда)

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

  // Редуване: картинки на всяка втора задача, между тях числа и букви.
  // Картинките се въртят: комбинация, заедно, комбинация, броене;
  // комбинациите: обличане, цветове, предмети.
  var PIC_ORDER = ["combo", "seq", "combo", "count"];
  var COMBO_ORDER = ["dress", "color", "things"];
  var picTurn = rand(PIC_ORDER.length);
  var comboTurn = rand(COMBO_ORDER.length);
  var otherTurn = 0;   // първо числа, после букви
  // Картинковите задачи се редуват по вид: момичешка → момчешка → неутрална,
  // за да се сменя и фонът: розов, син, зелен.
  var TONES = ["girl", "boy", "neutral"];
  var toneTurn = rand(TONES.length);

  var $ = function (id) { return document.getElementById(id); };
  var pyrEl = $("pyramid");
  var optionsEl = $("options");
  var progressEl = $("progress");
  var scoreEl = $("score");
  var levelBtn = $("level-btn");
  var finishEl = $("finish");
  var levelsEl = $("levels");
  var themeBtn = $("theme-btn");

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

  function pickTheme(tone) {
    var pool = PIC_THEMES.filter(function (t) { return !tone || t.tone === tone; });
    return pool[rand(pool.length)];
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

  // Кой вид е задачата под този номер: картинки → числа → картинки → букви → ...
  function kindFor(index) {
    if (index % 2 === 0) return PIC_ORDER[picTurn++ % PIC_ORDER.length];
    return (otherTurn++ % 2) ? "word" : "num";
  }

  // Пирамида (всички стойности) за даден вид и брой редове.
  function makeValues(kind, rows, extra) {
    if (kind === "num") return randomNumbers(rows, MAX_VALUE, true);
    if (kind === "count") return randomNumbers(2, COUNT_MAX, false);
    if (kind === "seq") {
      var items = shuffle(extra.theme.items.slice()).slice(0, rows);
      return buildFromBase(items.map(function (x) { return [x]; }));
    }
    if (kind === "combo") {
      var c = extra.combo;
      return [[c.top], rand(2) ? [c.a, c.b] : [c.b, c.a]];
    }
    // word: буква + буква = сричка, или сричка + сричка = дума
    if (extra.wordMode === "syllable") {
      var cons = CONSONANTS[rand(CONSONANTS.length)], vow = VOWELS[rand(VOWELS.length)];
      return [[cons + vow], [cons, vow]];
    }
    var w = WORDS[rand(WORDS.length)];
    return [[w[0] + w[1]], [w[0], w[1]]];
  }

  // Случайна комбинация от дадения вид.
  // Цветовете са само неутрални – за момичешка/момчешка задача се взима друг вид.
  function makeCombo(type, tone) {
    if (type === "color" && tone !== "neutral") type = rand(2) ? "dress" : "things";
    if (type === "dress" || type === "things") {
      var list = (type === "dress" ? Combos.dress : Combos.things).filter(function (x) { return x.tone === tone; });
      var d = list[rand(list.length)];
      return { type: type, a: d.a, b: d.b, top: d.top, tone: tone };
    }
    var cols = shuffle(Combos.colors.slice());
    var obj = Combos.objects[rand(Combos.objects.length)];
    return { type: type, obj: obj, a: "color:" + cols[0], b: "color:" + cols[1], top: Combos.colorObject(obj, cols[0], cols[1]) };
  }

  function makeTask(level, index, forcedKind) {
    var cfg = LEVELS[level - 1];
    var kind = forcedKind === "ladder" ? "combo" : (forcedKind || kindFor(index));
    var rows = cfg.rows, hidden = cfg.hidden;
    var extra = {};
    var tone = "neutral";
    if (kind === "seq" || kind === "count" || kind === "combo") {
      tone = (state && state.levelTheme) ? state.levelTheme.tone : TONES[toneTurn++ % TONES.length];
    }
    if (kind === "seq" || kind === "count") {
      extra.theme = (state && state.levelTheme) || pickTheme(tone);
      extra.item = extra.theme.items[rand(extra.theme.items.length)];
      extra.layout = rand(2) ? "v" : "h";
    }
    if (kind === "seq") {
      rows = Math.min(rows, PIC_ROWS);
      hidden = Math.min(hidden, rows === 2 ? 1 : 3);
    }
    if (kind === "count" || kind === "combo" || kind === "word") {
      rows = 2;
      hidden = 1;
    }
    // от ниво 2 комбинациите са стълбички от няколко стъпки (цвят+цвят=топка → +дете=футболист → +дете=отбор)
    if (kind === "combo" && level >= 2) return makeLadder(level, tone);
    if (kind === "combo") extra.combo = makeCombo(COMBO_ORDER[comboTurn++ % COMBO_ORDER.length], tone);
    if (kind === "word") extra.wordMode = level === 1 || rand(3) === 0 ? "syllable" : "word";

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
            theme: extra.theme || null, item: extra.item, layout: extra.layout || "h",
            combo: extra.combo || null, tone: tone
          };
        }
      }
    }
    throw new Error("Не успях да направя пирамида");
  }

  /* Стълбичка: редове от върха надолу; във всеки ред [резултат, ново нещо], най-долу двете начални.
     Резултатът (ред r, 0) = сбор от двете тухлички под него (ред r+1: 0 и 1). Липсват резултатите. */
  var ladderTurn = rand(2);
  function makeLadder(level, tone) {
    var steps = level >= 4 ? 3 : 2;
    var useFootball = steps === 3 ? rand(3) > 0 : (ladderTurn++ % 2 === 0);
    var L = useFootball ? Ladders.football(steps, tone) : Ladders.emoji(steps);
    var values = L.rows, shown = values.map(function (row) { return row.slice(); });
    var hide = Math.min(steps, level >= 3 ? steps : 1 + rand(steps));
    // скриваме резултатите отгоре надолу; на ниво 2 – понякога само горния
    for (var r = 0; r < hide; r++) shown[r][0] = null;
    return { kind: "ladder", values: values, shown: shown, active: null, mistakes: 0, ladder: L,
             theme: null, tone: useFootball ? L.tone : (L.tone || tone), layout: "h" };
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
    el.classList.remove("txt", "swatch");
    el.style.removeProperty("background");
    if (typeof v === "string" && v.indexOf("color:") === 0) {
      // Цветна тухличка (или бутон) – целият е в този цвят.
      el.classList.add("swatch");
      el.style.background = v.slice(6);
      return;
    }
    if (task.kind === "num") {
      el.textContent = v;
      return;
    }
    if (task.kind === "word") {
      Content.letters(el, v);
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
    } else if (task.kind === "combo" || task.kind === "ladder") {
      box.className = "vals seq seq-h combo";
      box.style.setProperty("--k", 1);
      box.appendChild(pic(v));
    } else {
      box.className = "vals seq seq-" + task.layout;
      box.style.setProperty("--k", v.length);
      v.forEach(function (it) { box.appendChild(pic(it)); });
    }
    el.appendChild(box);
  }

  /* Грешни отговори за комбинация: други резултати от същия вид (за горната тухличка)
     или други съставки (за долна), без такива, които също биха били верни. */
  function comboDistractors(task, r, correct) {
    var c = task.combo, out = [];
    if (c.type === "color") {
      var A = c.a.slice(6), B = c.b.slice(6);
      var others = shuffle(Combos.colors.filter(function (x) { return x !== A && x !== B; }));
      if (r === 0) {
        out.push(Combos.colorObject(c.obj, A, others[0]));
        out.push(Combos.colorObject(c.obj, others[1], B));
        out.push(Combos.colorObject(c.obj, others[2], others[3]));
      } else {
        others.forEach(function (x) { out.push("color:" + x); });
      }
      return out;
    }
    var list = c.type === "dress" ? Combos.dress : Combos.things;
    var known = r === 0 ? null : task.values[1][0] === correct ? task.values[1][1] : task.values[1][0];
    var pool = [];
    list.forEach(function (x) {
      if (r === 0) {
        // предпочитаме резултати с една обща съставка – по-трудно и по-логично
        var share = x.a === c.a || x.b === c.b || x.a === c.b || x.b === c.a;
        pool.push({ v: x.top, w: share ? 2 : 1 });
      } else {
        [x.a, x.b].forEach(function (v) {
          // не предлагаме съставка, която с известната би дала същия резултат
          var alsoRight = list.some(function (y) {
            return y.top === c.top && ((y.a === known && y.b === v) || (y.b === known && y.a === v));
          });
          if (!alsoRight && v !== known) pool.push({ v: v, w: (v.indexOf("svg:") === 0) === (correct.indexOf("svg:") === 0) ? 2 : 1 });
        });
      }
    });
    shuffle(pool).sort(function (p, q) { return q.w - p.w; }).forEach(function (p) {
      if (p.v !== correct && out.indexOf(p.v) === -1) out.push(p.v);
    });
    return out.slice(0, 6);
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

    if (task.kind === "ladder") {
      task.ladder.alt(task.values.length - 1 - r, i).forEach(add);
    } else if (task.kind === "combo") {
      comboDistractors(task, r, correct).forEach(add);
    } else if (task.kind === "num" || task.kind === "count") {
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

  function renderTask() {
    var task = state.task;
    var rowsCount = task.values.length;
    pyrEl.innerHTML = "";
    pyrEl.style.setProperty("--n", rowsCount);
    pyrEl.className = "pyr enter kind-" + task.kind + (task.kind === "seq" ? " layout-" + task.layout : "");
    setTone(task.tone);
    if (task.kind === "ladder") {
      // стълбичка: всеки резултат е над двете тухлички, от които е; новото е до него
      pyrEl.classList.add("ladder");
      pyrEl.style.setProperty("--lw", task.ladder.steps * 0.5 + 1.5);
    }
    task.shown.forEach(function (row, r) {
      var rowEl = document.createElement("div");
      rowEl.className = "pyr-row";
      if (task.kind === "ladder") rowEl.style.setProperty("--off", (rowsCount - 1 - r) === 0 ? 0 : ((rowsCount - 1 - r) * 0.5));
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
    var s = state.task.shown.map(function (row) { return row.concat([undefined]).map(function (v) { return v === undefined ? null : v; }); });
    var n = s.length;
    if (r < n - 1 && s[r + 1][i] !== null && s[r + 1][i + 1] !== null) return true;
    if (r > 0 && i > 0 && s[r - 1][i - 1] !== null && s[r][i - 1] !== null) return true;
    if (r > 0 && i < r && s[r - 1][i] !== null && s[r][i + 1] !== null) return true;
    return false;
  }

  // Тухличките, от които се пресмята дадена (за подсказка при грешка).
  function helpers(r, i) {
    var s = state.task.shown.map(function (row) { return row.concat([undefined]).map(function (v) { return v === undefined ? null : v; }); });
    var n = s.length;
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
      state.stars++; Rewards.addStars(1);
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

  /* ---------- Зарче: друга тема / друга комбинация ---------- */

  function isPic(kind) { return kind === "combo" || kind === "ladder" || kind === "seq" || kind === "count"; }

  function reroll() {
    var cur = state.levelTheme || state.task.theme;
    var pool = PIC_THEMES.filter(function (t) { return t !== cur; });
    state.levelTheme = pool[rand(pool.length)];   // важи до края на нивото
    if (isPic(state.task.kind) && !state.locked) {
      state.task = makeTask(state.level, state.index, state.task.kind);
      renderTask();
    }
    themeBtn.classList.remove("spin");
    void themeBtn.offsetWidth;
    themeBtn.classList.add("spin");
  }
  themeBtn.addEventListener("click", reroll);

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
