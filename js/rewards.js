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
                   "sequence-progress-v1", "calc-progress-v1", "logic-progress-v1", "maze-progress-v1"];
  // жълтият е махнат (беше звезда); вече събраните жълти се показват като класически диамант
  var COLORS = ["#e8333a", "#ff9a3c", "#3cb54a", "#2ec4b6", "#3a8dff", "#a77bf3", "#ff6fae"];
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* ---------- Статистика (обща и по игри) ---------- */

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d.stars === "number") return { stars: d.stars, diamonds: d.diamonds || [], games: d.games || {}, log: d.log || [] };
    } catch (e) { /* няма достъп */ }
    return { stars: 0, diamonds: [], games: {}, log: [] };
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* няма значение */ } }

  // Играта се познава по името на страницата (sudoku.html → sudoku).
  function gameId() { return (location.pathname.split("/").pop() || "").replace(/\.html$/, "") || "other"; }
  function game(d) { var id = gameId(); return (d.games[id] = d.games[id] || { stars: 0, diamonds: [] }); }

  function addStars(n) { var d = load(); d.stars += n; game(d).stars += n; save(d); renderPill(); }
  function addDiamond(c) { var d = load(); d.diamonds.push(c); game(d).diamonds.push(c); save(d); renderPill(); }
  function totals() { return load(); }

  /* ---------- Магазин: диаманти срещу звезди ---------- */
  // всеки вид диамант има своя цена (в звезди); вълшебният е почти недостижим
  var MAGIC = "magic";
  // всяка игра дава свой диамант след лабиринта
  var GAME_GEM = { sudoku: "#3a8dff", pyramid: "#ff9a3c", figures: "#3cb54a", chain: "#2ec4b6",
                   sequence: "#a77bf3", calc: "#e8333a", logic: "#ff6fae" };
  // белият – само за ниво без нито една грешка; не се купува и не се продава
  var WHITE = "white";
  // специалните се купуват с диаманти (не със звезди) и не се продават
  var SPECIALS = [
    { id: "sp-rainbow", name: "Дъгов диамант", cost: { "#3a8dff": 1, "#ff9a3c": 1, "#3cb54a": 1, "#2ec4b6": 1, "#a77bf3": 1, "#e8333a": 1, "#ff6fae": 1 } },
    { id: "sp-sun",     name: "Слънчев диамант", cost: { "#e8333a": 2, "#ff9a3c": 2, "#ff6fae": 2 } },
    { id: "sp-ocean",   name: "Морски диамант", cost: { "#3a8dff": 2, "#2ec4b6": 2, "#3cb54a": 2 } },
    { id: "sp-crown",   name: "Кристална корона", cost: { "white": 3, "sp-rainbow": 1 } }
  ];
  var SPECIAL = {};
  SPECIALS.forEach(function (x) { SPECIAL[x.id] = x; });
  var NAMES = { white: "Бял диамант", magic: "Вълшебен диамант" };
  SPECIALS.forEach(function (x) { NAMES[x.id] = x.name; });
  // за силата на зарята: колко „струва“ всеки диамант
  var VALUE = { white: 150, "sp-rainbow": 500, "sp-sun": 400, "sp-ocean": 400, "sp-crown": 1500 };
  // редът, в който се показват в съкровището
  var ORDER = ["#3a8dff", "#ff9a3c", "#3cb54a", "#2ec4b6", "#a77bf3", "#e8333a", "#ff6fae", "#ffd23f", WHITE,
               "sp-rainbow", "sp-sun", "sp-ocean", "sp-crown", MAGIC];
  var PRICES = { "#e8333a": 20, "#ff9a3c": 30, "#3cb54a": 40, "#2ec4b6": 50, "#3a8dff": 60, "#a77bf3": 80, "#ff6fae": 100, "magic": 3000 };
  // продава се за половината от цената (старите жълти – за 15)
  function sellPrice(c) { return Math.floor((PRICES[c] || 30) / 2); }
  function shopColors() { return COLORS.slice().sort(function (a, b) { return PRICES[a] - PRICES[b]; }); }
  function logTx(d, entry) { d.log.push(entry); if (d.log.length > 30) d.log = d.log.slice(-30); }
  // покупка: звездите намаляват, диамантът отива в съкровището; false – ако не стигат
  function buy(color) {
    var d = load(), price = PRICES[color];
    if (!price || d.stars < price) return false;
    logTx(d, { c: color, p: -price, before: d.stars, t: Date.now() });
    d.stars -= price;
    d.diamonds.push(color);
    save(d);
    renderPill();
    return true;
  }
  function sellable(c) { return c !== WHITE && !SPECIAL[c]; }
  function countAll(d) { var n = {}; d.diamonds.forEach(function (c) { n[c] = (n[c] || 0) + 1; }); return n; }
  // какво още липсва за специален диамант: { цвят: брой }
  function missing(id, d) {
    var have = countAll(d || load()), need = SPECIAL[id].cost, out = {};
    for (var c in need) if ((have[c] || 0) < need[c]) out[c] = need[c] - (have[c] || 0);
    return out;
  }
  // специален: дават се диамантите от цената, получава се специалният
  function buySpecial(id) {
    var sp = SPECIAL[id], d = load();
    if (!sp || Object.keys(missing(id, d)).length) return false;
    for (var c in sp.cost) for (var k = 0; k < sp.cost[c]; k++) d.diamonds.splice(d.diamonds.lastIndexOf(c), 1);
    d.diamonds.push(id);
    logTx(d, { c: id, p: 0, cost: sp.cost, before: d.stars, t: Date.now() });
    save(d);
    renderPill();
    return true;
  }
  // продажба: един диамант от този вид излиза, звездите се увеличават
  function sell(color) {
    var d = load(), i = d.diamonds.lastIndexOf(color);
    if (i < 0 || !sellable(color)) return false;
    var price = sellPrice(color);
    logTx(d, { c: color, p: price, before: d.stars, t: Date.now() });
    d.diamonds.splice(i, 1);
    d.stars += price;
    save(d);
    renderPill();
    return true;
  }
  function resetAll() {
    try {
      GAME_KEYS.concat([KEY]).forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* няма значение */ }
    renderPill();
  }

  /* ---------- Иконки ---------- */

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  /* Диаманти: всеки цвят има своя форма (сърце, триъгълник, звезда, изумруд, капка,
     класически диамант, кръгъл брилянт, шестоъгълник). Фасетите се получават от
     външния контур и по-малко негово копие в средата. */
  function ring(n, cx, cy, r, rot, ry) {
    var p = [];
    for (var i = 0; i < n; i++) {
      var a = (rot || 0) + i * 2 * Math.PI / n;
      p.push([cx + r * Math.cos(a), cy + (ry || r) * Math.sin(a)]);
    }
    return p;
  }
  var SHAPES = (function () {
    var heart = [], pear = [];
    for (var i = 0; i < 20; i++) {
      var t = i / 20 * 2 * Math.PI;
      heart.push([50 + 2.75 * 16 * Math.pow(Math.sin(t), 3),
                  46 - 2.75 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
    }
    pear.push([50, 5]);
    for (var k = 0; k <= 12; k++) {
      var a = -Math.PI / 6 + k * (Math.PI + Math.PI / 3) / 12;
      pear.push([50 + 34 * Math.cos(a), 60 + 34 * Math.sin(a)]);
    }
    return {
      "#e8333a": { pts: heart, c: [50, 50] },
      "#ff9a3c": { pts: [[50, 8], [94, 86], [6, 86]], c: [50, 60] },
      "#3cb54a": { pts: [[30, 6], [70, 6], [86, 22], [86, 78], [70, 94], [30, 94], [14, 78], [14, 22]], c: [50, 50] },
      "#2ec4b6": { pts: pear, c: [50, 60] },
      "#a77bf3": { pts: ring(12, 50, 50, 45, Math.PI / 12), c: [50, 50] },
      "#ff6fae": { pts: ring(6, 50, 50, 46, 0), c: [50, 50] }
    };
  })();

  function gemSvg(color, sh) {
    var light = shade(color, 75), dark = shade(color, -50);
    var outer = sh.pts, c = sh.c, k = 0.5;
    var inner = outer.map(function (p) { return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; });
    var P = function (arr) { return arr.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); };
    var out = '<polygon points="' + P(outer) + '" fill="' + color + '"/>';
    for (var i = 0; i < outer.length; i++) {
      var j = (i + 1) % outer.length;
      // горната лява половина по-светла, долната дясна – по-тъмна
      var my = (outer[i][1] + outer[j][1]) / 2, mx = (outer[i][0] + outer[j][0]) / 2;
      var lit = (mx - c[0]) + (my - c[1]) < 0;
      out += '<polygon points="' + P([outer[i], outer[j], inner[j], inner[i]]) + '" fill="' + (lit ? light : dark) +
        '" opacity="' + (i % 2 ? 0.55 : 0.8) + '" stroke="#1b1b1b" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    out += '<polygon points="' + P(inner) + '" fill="' + light + '" opacity=".9" stroke="#1b1b1b" stroke-width="2" stroke-linejoin="round"/>';
    out += '<polygon points="' + P(outer) + '" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round"/>';
    out += '<ellipse cx="' + (c[0] - 10) + '" cy="' + (c[1] - 10) + '" rx="5" ry="3" fill="#fff" opacity=".85" transform="rotate(-30 ' + (c[0] - 10) + " " + (c[1] - 10) + ')"/>';
    return out;
  }

  // Класическият диамант (синият)
  function classicSvg(color) {
    var light = shade(color, 70), dark = shade(color, -45);
    return '<polygon points="22,18 78,18 96,40 50,94 4,40" fill="' + color + '" stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round"/>' +
      '<polygon points="22,18 36,40 4,40" fill="' + light + '"/>' +
      '<polygon points="36,40 64,40 50,18" fill="' + light + '" opacity=".8"/>' +
      '<polygon points="64,40 96,40 78,18" fill="' + dark + '" opacity=".6"/>' +
      '<polygon points="4,40 36,40 50,94" fill="' + light + '" opacity=".45"/>' +
      '<polygon points="64,40 96,40 50,94" fill="' + dark + '" opacity=".55"/>' +
      '<path d="M22 18 L36 40 L50 18 L64 40 L78 18 M4 40 L96 40 M36 40 L50 94 L64 40" fill="none" stroke="#1b1b1b" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="96,40 50,94 4,40 22,18 78,18" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round"/>' +
      '<ellipse cx="30" cy="28" rx="5" ry="3" fill="#fff" opacity=".8" transform="rotate(-30 30 28)"/>';
  }

  /* Вълшебният диамант: дъгов брилянт със светлина зад него, въртящи се лъчи,
     проблясък, брокат и искрици. */
  var magicN = 0;
  function magicSvg() {
    var id = "rw-mg-" + (magicN++), i, out = "";
    var gem = "8,40 26,22 74,22 92,40 50,90";
    out += '<defs><linearGradient id="' + id + 'r" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#ff4fa3"/><stop offset=".28" stop-color="#ffc400"/><stop offset=".52" stop-color="#2fd9ff"/>' +
      '<stop offset=".78" stop-color="#8a5cff"/><stop offset="1" stop-color="#ff4fa3"/></linearGradient>' +
      '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#fff" stop-opacity="1"/>' +
      '<stop offset=".4" stop-color="#ff9fd0" stop-opacity=".6"/><stop offset=".7" stop-color="#8ff3ff" stop-opacity=".35"/>' +
      '<stop offset="1" stop-color="#8ff3ff" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + 'c"><polygon points="' + gem + '"/></clipPath></defs>';
    // лъчи
    out += '<g class="mg-rays" opacity=".6">';
    for (i = 0; i < 12; i++) {
      var a = i * Math.PI / 6, b = 0.08;
      out += '<polygon fill="' + ["#ffc400", "#ff4fa3", "#2fd9ff"][i % 3] + '" points="50,50 ' + (50 + 50 * Math.cos(a - b)).toFixed(1) + "," + (50 + 50 * Math.sin(a - b)).toFixed(1) + " " +
        (50 + 50 * Math.cos(a + b)).toFixed(1) + "," + (50 + 50 * Math.sin(a + b)).toFixed(1) + '"/>';
    }
    out += "</g>";
    out += '<circle class="mg-glow" cx="50" cy="52" r="46" fill="url(#' + id + 'g)"/>';
    // камъкът
    out += '<polygon points="' + gem + '" fill="url(#' + id + 'r)"/>' +
      '<g stroke="none"><polygon points="26,22 38,40 8,40" fill="#fff" opacity=".6"/>' +
      '<polygon points="38,40 62,40 50,22" fill="#fff" opacity=".4"/>' +
      '<polygon points="26,22 50,22 38,40" fill="#8ff3ff" opacity=".45"/>' +
      '<polygon points="50,22 74,22 62,40" fill="#ff8fc8" opacity=".4"/>' +
      '<polygon points="62,40 92,40 74,22" fill="#b48cff" opacity=".45"/>' +
      '<polygon points="8,40 38,40 50,90" fill="#fff" opacity=".35"/>' +
      '<polygon points="38,40 62,40 50,90" fill="#ffe066" opacity=".35"/>' +
      '<polygon points="62,40 92,40 50,90" fill="#5a2fa8" opacity=".3"/></g>' +
      // проблясък, който минава през камъка
      '<g clip-path="url(#' + id + 'c)"><polygon class="mg-shine" points="0,10 12,10 -8,95 -20,95" fill="#fff" opacity=".8"/></g>' +
      '<path d="M26 22 L38 40 L50 22 L62 40 L74 22 M8 40 L92 40 M38 40 L50 90 L62 40" fill="none" stroke="#1b1b1b" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polygon points="' + gem + '" fill="none" stroke="#1b1b1b" stroke-width="3.8" stroke-linejoin="round"/>' +
      // малка златна корона
      '<path d="M37 21 L35 8 L43.5 14 L50 4 L56.5 14 L65 8 L63 21 Z" fill="#ffcd1f" stroke="#1b1b1b" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="15" r="2.4" fill="#ff4fa3" stroke="#1b1b1b" stroke-width="1"/>' +
      '<circle cx="42" cy="17" r="1.6" fill="#2fd9ff"/><circle cx="58" cy="17" r="1.6" fill="#2fd9ff"/>';
    // брокат
    var GL = [[30, 30, "#fff"], [58, 28, "#fff"], [44, 50, "#fff3a3"], [70, 46, "#fff"], [34, 58, "#ff8fc8"], [56, 66, "#fff"],
              [48, 78, "#8ff3ff"], [20, 44, "#fff"], [80, 42, "#ffe066"], [64, 56, "#fff"], [42, 36, "#ffe066"], [52, 44, "#fff"]];
    GL.forEach(function (g, k) {
      out += '<circle class="mg-gl" cx="' + g[0] + '" cy="' + g[1] + '" r="' + (k % 3 ? 1.6 : 2.3) + '" fill="' + g[2] +
        '" style="animation-delay:' + (k * 0.17).toFixed(2) + 's"/>';
    });
    // искрици около него
    [[86, 14, 10], [13, 16, 8], [92, 72, 7], [8, 74, 7], [78, 92, 5], [22, 92, 5]].forEach(function (t, k) {
      var x = t[0], y = t[1], r = t[2];
      out += '<path class="mg-tw" style="animation-delay:' + (k * 0.33).toFixed(2) + 's" d="M' + x + " " + (y - r) + " Q" + x + " " + y + " " + (x + r) + " " + y +
        " Q" + x + " " + y + " " + x + " " + (y + r) + " Q" + x + " " + y + " " + (x - r) + " " + y + " Q" + x + " " + y + " " + x + " " + (y - r) +
        ' Z" fill="#fff" stroke="#ffd23f" stroke-width="1"/>';
    });
    return out;
  }

  /* Белият: кръгъл брилянт, бял със синкави сенки и искрица. */
  function whiteSvg() {
    return gemSvg("#eef4ff", { pts: ring(8, 50, 52, 44, Math.PI / 8), c: [50, 52] }).replace(/rgb\(188,194,205\)/g, "#b9d3f2") +
      '<path d="M82 8 Q82 18 92 18 Q82 18 82 28 Q82 18 72 18 Q82 18 82 8 Z" fill="#fff" stroke="#3a8dff" stroke-width="1.5"/>';
  }
  /* Дъговият: седем стени – по една в цвета на всяка игра. */
  function rainbowSvg() {
    var outer = ring(7, 50, 52, 46, -Math.PI / 2), inner = ring(7, 50, 52, 22, -Math.PI / 2), out = "";
    var P = function (arr) { return arr.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); };
    var cols = ["#3a8dff", "#2ec4b6", "#3cb54a", "#ffd23f", "#ff9a3c", "#e8333a", "#a77bf3"];
    for (var i = 0; i < 7; i++) {
      var j = (i + 1) % 7;
      out += '<polygon points="' + P([outer[i], outer[j], inner[j], inner[i]]) + '" fill="' + cols[i] + '" stroke="#1b1b1b" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    out += '<polygon points="' + P(inner) + '" fill="#fff" opacity=".9" stroke="#1b1b1b" stroke-width="2" stroke-linejoin="round"/>';
    out += '<polygon points="' + P(outer) + '" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round"/>';
    return out + '<ellipse cx="42" cy="44" rx="5" ry="3" fill="#fff" opacity=".9" transform="rotate(-30 42 44)"/>';
  }
  function specialSvg(id) {
    if (id === "sp-rainbow") return rainbowSvg();
    if (id === "sp-sun") {
      var pts = [];
      for (var i = 0; i < 24; i++) { var a = -Math.PI / 2 + i * Math.PI / 12, r = i % 2 ? 34 : 47; pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]); }
      return gemSvg("#ffb020", { pts: pts, c: [50, 50] }) +
        '<circle cx="50" cy="50" r="13" fill="#ffe066" stroke="#1b1b1b" stroke-width="2.5"/>' +
        '<circle cx="45" cy="45" r="3.5" fill="#fff"/>';
    }
    if (id === "sp-ocean") {
      return gemSvg("#1f9ad6", { pts: ring(12, 50, 52, 46, 0, 38), c: [50, 52] }) +
        '<path d="M14 62 Q24 54 34 62 T54 62 T74 62 T88 60" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M22 72 Q30 66 38 72 T54 72 T70 72 T80 70" fill="none" stroke="#bff3ff" stroke-width="3" stroke-linecap="round"/>';
    }
    // Кристалната корона: бяла корона с камъчета
    return gemSvg("#e3ecff", { pts: [[8, 86], [8, 30], [29, 52], [50, 12], [71, 52], [92, 30], [92, 86]], c: [50, 62] }) +
      '<rect x="8" y="76" width="84" height="10" fill="#ffd23f" stroke="#1b1b1b" stroke-width="3"/>' +
      '<circle cx="8" cy="28" r="6" fill="#e8333a" stroke="#1b1b1b" stroke-width="2.5"/>' +
      '<circle cx="50" cy="11" r="7" fill="#3a8dff" stroke="#1b1b1b" stroke-width="2.5"/>' +
      '<circle cx="92" cy="28" r="6" fill="#3cb54a" stroke="#1b1b1b" stroke-width="2.5"/>' +
      '<circle cx="50" cy="81" r="4" fill="#ff6fae" stroke="#1b1b1b" stroke-width="1.5"/>' +
      '<circle cx="28" cy="81" r="3" fill="#2ec4b6" stroke="#1b1b1b" stroke-width="1.5"/>' +
      '<circle cx="72" cy="81" r="3" fill="#a77bf3" stroke="#1b1b1b" stroke-width="1.5"/>';
  }

  function diamond(color, cls) {
    if (color === WHITE || SPECIAL[color]) {
      return '<svg class="diamond ' + (color === WHITE ? "white" : "special " + color) + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' +
        (color === WHITE ? whiteSvg() : specialSvg(color)) + "</svg>";
    }
    if (color === MAGIC) {
      return '<svg class="diamond magic' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' + magicSvg() + "</svg>";
    }
    var sh = SHAPES[color];
    return '<svg class="diamond' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' +
      (sh ? gemSvg(color, sh) : classicSvg(color)) + "</svg>";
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

  /* ---------- Бутонът „Съкровище“ – еднакъв на всеки екран (меню и игри) ----------
     ⭐ и 💎 от всички игри; диамантите се появяват след първия. Натискане – прозорецът
     „Съкровище“ с всички диаманти. */

  var pill = null, dlg = null;
  // ⭐ брой, после всеки вид диамант със своята бройка (в реда на COLORS; старите жълти – накрая)
  function summary(d, cls) {
    var counts = {}, order = ORDER;
    d.diamonds.forEach(function (c) { counts[c] = (counts[c] || 0) + 1; });
    var html = '<span class="' + cls + ' st-star">' + star() + "<b>" + d.stars + "</b></span>";
    order.forEach(function (c) {
      if (counts[c]) html += '<span class="' + cls + '">' + diamond(c) + "<b>" + counts[c] + "</b></span>";
    });
    return html;
  }
  function renderPill() {
    if (!pill) return;
    pill.innerHTML = summary(load(), "stat");
    // при много видове – на два реда (изправено); игрите оставят място отдолу
    var n = pill.children.length, two = n > 6;
    pill.classList.toggle("two-rows", two);
    pill.style.setProperty("--n", n);
    pill.style.setProperty("--cols", two ? Math.ceil(n / 2) : n);
    document.documentElement.classList.toggle("hud-two-rows", two);
    if (window.Fx && Fx.place) Fx.place();
  }
  // Картинка за бутона „Купи“: торба с парички и летящи монети със звездичка
  var MONEY_SVG = '<svg class="money-pic" viewBox="0 0 150 100" aria-hidden="true">' +
    '<g stroke="#1b1b1b" stroke-width="3.5" stroke-linejoin="round">' +
    // торбата
    '<path d="M34 42 Q12 58 16 78 Q20 96 52 96 Q84 96 88 78 Q92 58 70 42 Z" fill="#d9a441"/>' +
    '<path d="M38 43 L66 43 L76 22 Q64 30 58 19 Q52 30 46 19 Q40 30 28 22 Z" fill="#e9bd62"/>' +
    '<rect x="34" y="38" width="36" height="8" rx="4" fill="#c0262d"/>' +
    '<polygon points="52,56 56.5,65 66,66 59,72.5 61,82 52,77 43,82 45,72.5 38,66 47.5,65" fill="#fff176"/>' +
    // купчинка монети
    '<g fill="#ffcd1f"><ellipse cx="118" cy="90" rx="22" ry="7"/><rect x="96" y="80" width="44" height="10" fill="#f0a800" stroke="none"/>' +
    '<ellipse cx="118" cy="80" rx="22" ry="7"/><rect x="96" y="70" width="44" height="10" fill="#f0a800" stroke="none"/>' +
    '<ellipse cx="118" cy="70" rx="22" ry="7"/></g>' +
    '<path d="M96 70 V90 M140 70 V90" fill="none"/>' +
    '<path d="M96 90 Q118 104 140 90" fill="none"/>' +
    // летящи монети
    '<g fill="#ffcd1f"><circle cx="104" cy="30" r="13"/><circle cx="134" cy="44" r="10"/><circle cx="88" cy="12" r="8"/></g>' +
    '</g>' +
    '<g fill="#ff9f00"><polygon points="104,22 106.4,27 112,27.5 107.8,31 109,36.5 104,33.6 99,36.5 100.2,31 96,27.5 101.6,27"/>' +
    '<polygon points="134,38 135.8,41.8 140,42.2 136.8,44.8 137.7,49 134,46.8 130.3,49 131.2,44.8 128,42.2 132.2,41.8"/></g>' +
    '<g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M117 12 L121 6 M124 20 L131 18 M78 26 L72 24"/></g>' +
    '</svg>';

  function starNum(n) { return '<span class="eq-n">' + star() + "<b>" + n + "</b></span>"; }
  function sfx(kind) {
    if (!window.Sounds) return;
    if (kind === "coins") (Sounds.coins || Sounds.correct)();
    else if (Sounds[kind]) Sounds[kind]();
  }

  function treasureView() {
    var d = load(), v = dlg.querySelector(".tr-view");
    v.className = "tr-view";
    v.innerHTML = '<h2>Съкровище</h2><p class="treasure-sum">' + summary(d, "ts") + "</p>" +
      (d.diamonds.length ? "" : '<p class="finish-text treasure-hint">Мини цяло ниво в някоя игра – там те чака изненада!</p>') +
      '<button type="button" class="shop-btn">' + MONEY_SVG + "<span>Купи</span></button>";
    v.querySelector(".shop-btn").addEventListener("click", shopView);
  }

  // Магазин: два раздела – „Купи“ и „Продай“
  // Магазинът е „витрина“: диамантите стоят на рафтове, под всеки – етикет с цената.
  function shopHead(d, tab) {
    return '<button type="button" class="shop-back" aria-label="Към съкровището">←</button>' +
      '<h2>Магазин</h2><div class="shop-top"><p class="shop-have">Имаш ' + starNum(d.stars) + "</p>" +
      '<div class="shop-tabs"><button type="button" class="shop-tab' + (tab === "buy" ? " on" : "") + '" data-tab="buy">Купи</button>' +
      '<button type="button" class="shop-tab' + (tab === "sell" ? " on" : "") + '" data-tab="sell">Продай</button></div></div>' +
      '<div class="shop-list"></div><p class="shop-msg" aria-live="polite"></p>';
  }
  function wireHead(v) {
    v.querySelectorAll(".shop-tab").forEach(function (t) {
      t.addEventListener("click", function () {
        (t.dataset.tab === "sell" ? sellListView : shopView)();
      });
    });
    v.querySelector(".shop-back").addEventListener("click", treasureView);
  }
  // рафт със заглавие; връща реда, в който се слагат диамантите
  function shelf(list, title, cls) {
    var sh = document.createElement("div");
    sh.className = "shelf" + (cls ? " " + cls : "");
    sh.innerHTML = '<div class="shelf-title">' + title + '</div><div class="shelf-row"></div>';
    list.appendChild(sh);
    return sh.querySelector(".shelf-row");
  }
  // един диамант на рафта: картинката и етикет отдолу
  function gemItem(row, c, tag, poor, extra) {
    var it = document.createElement("button");
    it.type = "button";
    it.className = "gem-item" + (poor ? " poor" : "") + (extra ? " " + extra : "");
    it.innerHTML = '<span class="gem-pic">' + diamond(c) + "</span>" + tag;
    row.appendChild(it);
    return it;
  }
  function priceTag(n, plus) { return '<span class="tag">' + (plus ? "+" : "") + star() + "<b>" + n + "</b></span>"; }
  // докато е отворен магазинът: кратко съобщение отдолу, което изчезва само
  var msgTimer = null;
  function toast(v, html) {
    var m = v.querySelector(".shop-msg");
    m.innerHTML = html;
    m.classList.add("show");
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { m.classList.remove("show"); }, 2600);
  }
  function shakeIt(it) { it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); }

  function shopView() {
    var d = load(), v = dlg.querySelector(".tr-view");
    v.className = "tr-view shop";
    v.innerHTML = shopHead(d, "buy");
    wireHead(v);
    var list = v.querySelector(".shop-list");
    // 1) за звезди: 7-те диаманта на игрите и вълшебният
    var row = shelf(list, "За звезди " + star());
    shopColors().concat([MAGIC]).forEach(function (c) {
      var price = PRICES[c], poor = d.stars < price;
      var it = gemItem(row, c, priceTag(price), poor, c === MAGIC ? "legend" : "");
      it.setAttribute("aria-label", "Диамант за " + price + " звезди");
      it.addEventListener("click", function () {
        if (!poor) { buyView(c); return; }
        sfx("wrong"); shakeIt(it);
        toast(v, "Трябват още: " + price + " − " + d.stars + " = " + starNum(price - d.stars));
      });
    });
    // 2) специалните – за диаманти от игрите; лентата показва колко е събрано
    row = shelf(list, "За диаманти от игрите " + diamond("#3a8dff") + diamond("#e8333a") + diamond("#3cb54a"), "special");
    var have = countAll(d);
    SPECIALS.forEach(function (sp) {
      var need = 0, got = 0;
      for (var c in sp.cost) { need += sp.cost[c]; got += Math.min(have[c] || 0, sp.cost[c]); }
      var poor = got < need;
      var bar = '<span class="prog"><span class="prog-bar"><i style="width:' + Math.round(got / need * 100) + '%"></i></span><b>' + got + "/" + need + "</b></span>";
      var it = gemItem(row, sp.id, bar, poor);
      it.setAttribute("aria-label", sp.name + ": " + got + " от " + need);
      it.addEventListener("click", function () { specialBuyView(sp.id); });
    });
    fitList(list);
  }

  // Плочките са в em: намаляваме шрифта на списъка, докато всичко се събере без превъртане.
  function fitList(list) {
    var fs = 17;
    list.style.fontSize = fs + "px";
    while (fs > 8 && (list.scrollHeight > list.clientHeight + 1 || list.scrollWidth > list.clientWidth + 1)) {
      fs -= 0.5;
      list.style.fontSize = fs + "px";
    }
  }
  window.addEventListener("resize", function () {
    var l = dlg && !dlg.hidden && dlg.querySelector(".shop-list");
    if (l) fitList(l);
  });

  function sellListView() {
    var d = load(), v = dlg.querySelector(".tr-view"), counts = countAll(d), n = 0;
    v.className = "tr-view shop selling";
    v.innerHTML = shopHead(d, "sell");
    wireHead(v);
    var list = v.querySelector(".shop-list");
    var row = shelf(list, "Продаваш за половин цена");
    ORDER.forEach(function (c) {
      if (!counts[c] || !sellable(c)) return;
      n++;
      var it = gemItem(row, c, priceTag(sellPrice(c), true), false, c === MAGIC ? "legend" : "");
      it.querySelector(".gem-pic").insertAdjacentHTML("beforeend", '<span class="have-n">' + counts[c] + "</span>");
      it.setAttribute("aria-label", "Продай за " + sellPrice(c) + " звезди");
      it.addEventListener("click", function () { sellView(c); });
    });
    if (!n) row.innerHTML = '<p class="shelf-empty">Още нямаш диаманти за продаване.</p>';
    list.insertAdjacentHTML("beforeend", '<p class="shelf-note">Белите и специалните диаманти не се продават.</p>');
    fitList(list);
  }

  // цената на специален диамант: малки диаманти с бройки (зелено – има ги, червено – липсват)
  function costHtml(id, d) {
    var have = countAll(d), need = SPECIAL[id].cost, html = "";
    for (var c in need) {
      var ok = (have[c] || 0) >= need[c];
      html += '<span class="cost-it' + (ok ? " ok" : " no") + '">' + diamond(c) + "<b>" + Math.min(have[c] || 0, need[c]) + "/" + need[c] + "</b></span>";
    }
    return '<span class="cost">' + html + "</span>";
  }

  function specialBuyView(id) {
    var d = load(), sp = SPECIAL[id], v = dlg.querySelector(".tr-view"), busy = false;
    var can = !Object.keys(missing(id, d)).length;
    v.className = "tr-view buy";
    v.innerHTML = '<h2>' + (can ? "Купуваш ли?" : sp.name) + '</h2><div class="buy-gem">' + diamond(id) + "</div>" +
      (can ? '<p class="sp-name">' + sp.name + "</p>" : "") +
      '<p class="sp-need">' + (can ? "Даваш:" : "Трябват ти:") + "</p>" + costHtml(id, d) +
      '<div class="finish-buttons">' + (can ? '<button type="button" class="big-btn big-btn-main">Купи!</button>' : "") +
      '<button type="button" class="big-btn">' + (can ? "Не" : "← Назад") + "</button></div>";
    var btns = v.querySelectorAll(".finish-buttons .big-btn");
    btns[btns.length - 1].addEventListener("click", shopView);
    if (!can) return;
    btns[0].addEventListener("click", function () {
      if (busy || !buySpecial(id)) return;
      busy = true;
      sfx("coins");
      v.querySelector("h2").textContent = "Твой е!";
      v.querySelector(".finish-buttons").style.visibility = "hidden";
      var gem = v.querySelector(".buy-gem");
      gem.classList.add("bought");
      burst(gem);
      if (id === "sp-crown" && window.Fx && Fx.fireworks) setTimeout(Fx.fireworks, 600);
      setTimeout(function () { if (!dlg.hidden && v.classList.contains("buy")) shopView(); }, id === "sp-crown" ? 3200 : 1700);
    });
  }

  // монетки (звездички) излитат около диаманта
  function burst(gem) {
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * 2 * Math.PI + Math.random() * 0.4, r = 70 + Math.random() * 50;
      var c = document.createElement("span");
      c.className = "coin-fly";
      c.innerHTML = star();
      c.style.setProperty("--dx", Math.round(Math.cos(a) * r) + "px");
      c.style.setProperty("--dy", Math.round(Math.sin(a) * r) + "px");
      c.style.animationDelay = (i * 0.03) + "s";
      gem.appendChild(c);
    }
  }

  function buyView(color) {
    var d = load(), price = PRICES[color], v = dlg.querySelector(".tr-view"), busy = false;
    v.className = "tr-view buy";
    v.innerHTML = '<h2>Купуваш ли?</h2><div class="buy-gem' + (color === MAGIC ? " big" : "") + '">' + diamond(color) + "</div>" +
      '<p class="buy-eq">' + starNum(d.stars) + '<i>−</i>' + starNum(price) + '<i>=</i>' + starNum(d.stars - price) + "</p>" +
      '<div class="finish-buttons"><button type="button" class="big-btn big-btn-main">Купи!</button>' +
      '<button type="button" class="big-btn">Не</button></div>';
    var btns = v.querySelectorAll(".finish-buttons .big-btn");
    btns[1].addEventListener("click", shopView);
    btns[0].addEventListener("click", function () {
      if (busy || !buy(color)) return;
      busy = true;
      sfx("coins");
      v.querySelector("h2").textContent = color === MAGIC ? "Вълшебен е твой!" : "Твой е!";
      v.querySelector(".finish-buttons").style.visibility = "hidden";
      var gem = v.querySelector(".buy-gem");
      gem.classList.add("bought");
      burst(gem);
      // вълшебният – и с голяма заря
      if (color === MAGIC && window.Fx && Fx.fireworks) setTimeout(Fx.fireworks, 600);
      setTimeout(function () { if (!dlg.hidden && v.classList.contains("buy")) shopView(); }, color === MAGIC ? 3200 : 1700);
    });
  }

  function sellView(color) {
    var d = load(), price = sellPrice(color), v = dlg.querySelector(".tr-view"), busy = false;
    v.className = "tr-view buy";
    v.innerHTML = '<h2>Продаваш ли?</h2><div class="buy-gem' + (color === MAGIC ? " big" : "") + '">' + diamond(color) + "</div>" +
      '<p class="buy-eq">' + starNum(d.stars) + '<i>+</i>' + starNum(price) + '<i>=</i>' + starNum(d.stars + price) + "</p>" +
      '<div class="finish-buttons"><button type="button" class="big-btn big-btn-main">Продай!</button>' +
      '<button type="button" class="big-btn">Не</button></div>';
    var btns = v.querySelectorAll(".finish-buttons .big-btn");
    btns[1].addEventListener("click", sellListView);
    btns[0].addEventListener("click", function () {
      if (busy || !sell(color)) return;
      busy = true;
      sfx("coins");
      v.querySelector("h2").textContent = "Продадено!";
      v.querySelector(".finish-buttons").style.visibility = "hidden";
      var gem = v.querySelector(".buy-gem");
      gem.classList.add("sold");
      burst(gem);
      setTimeout(function () { if (!dlg.hidden && v.classList.contains("buy")) sellListView(); }, 1700);
    });
  }

  function openTreasure() {
    if (!dlg) {
      dlg = document.createElement("div");
      dlg.className = "overlay treasure-dialog";
      dlg.innerHTML = '<div class="overlay-card"><button class="close-btn" type="button" aria-label="Затвори">✕</button>' +
        '<div class="tr-view"></div></div>';
      dlg.querySelector(".close-btn").addEventListener("click", function () { dlg.hidden = true; });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.hidden = true; });
      document.body.appendChild(dlg);
    }
    treasureView();
    dlg.hidden = false;
  }
  function markMenuGems() {
    document.querySelectorAll(".menu .game-card").forEach(function (card) {
      var id = (card.getAttribute("href") || "").split("?")[0].replace(/\.html$/, "");
      if (!GAME_GEM[id] || card.querySelector(".card-gem")) return;
      var g = document.createElement("span");
      g.className = "card-gem";
      g.title = "В тази игра печелиш този диамант";
      g.innerHTML = diamond(GAME_GEM[id]);
      card.appendChild(g);
    });
  }
  function mountPill() {
    markMenuGems();
    if (!document.querySelector(".topbar, .menu")) return;
    pill = document.createElement("button");
    pill.type = "button";
    pill.className = "hud-stats";
    pill.setAttribute("aria-label", "Съкровище");
    pill.addEventListener("click", openTreasure);
    document.body.appendChild(pill);
    renderPill();
    window.addEventListener("pageshow", renderPill);
    window.addEventListener("storage", renderPill);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountPill);
  else mountPill();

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

  // Разстояния (по пътечките) от дадена клетка до всички останали.
  function distances(grid, sx, sy) {
    var S = grid.length, dist = {}, q = [[sx, sy]];
    dist[sx + "," + sy] = 0;
    while (q.length) {
      var c = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var x = c[0] + d[0], y = c[1] + d[1];
        if (x < 0 || y < 0 || x >= S || y >= S || grid[y][x] || dist[x + "," + y] !== undefined) return;
        dist[x + "," + y] = dist[c[0] + "," + c[1]] + 1;
        q.push([x, y]);
      });
    }
    return dist;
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
  function playMaze(mazeLevel, done, gem) {
    var n = LEVEL_SIZES[Math.max(1, Math.min(LEVEL_SIZES.length, mazeLevel)) - 1];
    var grid = generate(n, mazeLevel >= 3 ? Math.floor(n / 2) : 0), S = grid.length;
    var edge = [];
    for (var i = 0; i < n; i++) edge.push([2 * i + 1, 1], [2 * i + 1, S - 2], [1, 2 * i + 1], [S - 2, 2 * i + 1]);
    var start = edge[rand(edge.length)], goal = farthest(grid, start[0], start[1]);
    var th = THEMES[rand(THEMES.length)];
    var color = gem || COLORS[rand(COLORS.length)];
    var t = { S: S, grid: grid, start: start, goal: goal, path: [start], locked: false };
    var toGoal = distances(grid, goal[0], goal[1]), far = toGoal[start[0] + "," + start[1]] || 1;
    // „клик“ при всяка стъпка – колкото по-близо до целта, толкова по-висок тон
    function stepSound(back) {
      if (!window.Sounds || !Sounds.step) return;
      var end = t.path[t.path.length - 1];
      var d = toGoal[end[0] + "," + end[1]];
      Sounds.step(1 - Math.min(1, d / far), back);
    }
    maze = t;

    // Прозорецът
    var ov = document.createElement("div");
    ov.className = "maze-overlay";
    ov.innerHTML = '<div class="maze-card"><button class="close-btn" type="button" aria-label="Затвори">✕</button>' +
      '<div class="maze"></div><div class="dpad"></div></div>';
    document.body.appendChild(ov);
    var mazeEl = ov.querySelector(".maze"), padEl = ov.querySelector(".dpad");
    // ✕ – лабиринтът се затваря без диамант и излиза „Браво!“
    ov.querySelector(".close-btn").addEventListener("click", function () {
      if (t.locked) return;
      t.locked = true;
      document.removeEventListener("keydown", onKey);
      ov.remove(); maze = null; done(null);
    });

    // Рисуване
    // Една клетка = U единици: емоджитата се рисуват с нормален размер на шрифта
    // (при шрифт около 1 Chrome на Android понякога ги показва огромни и размазани).
    var U = 40;
    var svg = el("svg", { viewBox: "0 0 " + S * U + " " + S * U, class: "maze-svg" });
    var grid1 = el("g", { transform: "scale(" + U + ")" });
    grid1.appendChild(el("rect", { x: 0, y: 0, width: S, height: S, fill: th.floor }));
    var walls = el("g", { fill: th.wall });
    var decoG = el("g", { class: "deco", "font-size": 0.78 * U });
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      if (!grid[y][x]) continue;
      walls.appendChild(el("rect", { x: x - 0.01, y: y - 0.01, width: 1.02, height: 1.02 }));
      if (rand(5) === 0) decoG.appendChild(el("text", { x: (x + 0.5) * U, y: (y + 0.55) * U }, th.deco[rand(4)]));
    }
    grid1.appendChild(walls);
    svg.appendChild(grid1);
    svg.appendChild(decoG);
    var goalG = el("g", { class: "goal" });
    goalG.appendChild(el("text", { x: (goal[0] + 0.5) * U, y: (goal[1] + 0.58) * U, class: "emoji", "font-size": 1.7 * U }, th.to));
    svg.appendChild(goalG);
    var pathLine = el("polyline", { class: "trail", fill: "none", stroke: th.pen, "stroke-width": 0.36, "stroke-linecap": "round", "stroke-linejoin": "round" });
    var pathDots = el("g", { fill: th.pen });
    var trailG = el("g", { transform: "scale(" + U + ")" });
    trailG.appendChild(pathLine);
    trailG.appendChild(pathDots);
    svg.appendChild(trailG);
    var hero = el("text", { class: "emoji mz-hero", "font-size": 1.2 * U }, th.from);
    svg.appendChild(hero);
    mazeEl.appendChild(svg);

    function draw() {
      pathLine.setAttribute("points", t.path.map(function (c) { return (c[0] + 0.5) + "," + (c[1] + 0.5); }).join(" "));
      pathDots.innerHTML = "";
      t.path.forEach(function (c, k) { if (k > 0) pathDots.appendChild(el("circle", { cx: c[0] + 0.5, cy: c[1] + 0.5, r: 0.14 })); });
      var end = t.path[t.path.length - 1];
      hero.setAttribute("x", (end[0] + 0.5) * U);
      hero.setAttribute("y", (end[1] + 0.56) * U);
    }
    function isOpen(c) { return c[0] >= 0 && c[1] >= 0 && c[0] < S && c[1] < S && !grid[c[1]][c[0]]; }
    function inPath(c) { for (var k = 0; k < t.path.length; k++) if (same(t.path[k], c)) return k; return -1; }

    function step(d) {
      if (t.locked) return;
      var p = t.path, last = p[p.length - 1], nxt = [last[0] + d[0], last[1] + d[1]];
      if (p.length > 1 && same(p[p.length - 2], nxt)) { p.pop(); draw(); stepSound(true); return; }
      if (!isOpen(nxt) || inPath(nxt) >= 0) return;
      p.push(nxt);
      draw();
      stepSound(false);
      if (same(nxt, goal)) win();
    }

    // героят следва пръста по пътечката
    function follow(c) {
      if (t.locked) return;
      var idx = inPath(c);
      if (idx >= 0) { if (idx < t.path.length - 1) { t.path = t.path.slice(0, idx + 1); draw(); stepSound(true); } return; }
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
      if (moved) { draw(); stepSound(false); if (same(t.path[t.path.length - 1], goal)) win(); }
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
      box.innerHTML = '<button class="close-btn" type="button" aria-label="Затвори">✕</button><p>Започваме отначало?</p><div class="confirm-btns">' +
        '<button type="button" class="big-btn big-btn-danger">Да</button><button type="button" class="big-btn">Не</button></div>';
      var btns = box.querySelectorAll("button");
      btns[0].addEventListener("click", function () { box.remove(); });
      btns[1].addEventListener("click", function () { box.remove(); t.path = [start]; draw(); });
      btns[2].addEventListener("click", function () { box.remove(); });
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
  var TASKS_PER_LEVEL = 10;
  function levelDone(level, maxLevel, stars, show) {
    // звездите вече са записани една по една при решаването на задачите
    var mazeLevel = maxLevel <= LEVEL_SIZES.length ? level : Math.max(1, Math.round(level * LEVEL_SIZES.length / maxLevel));
    var perfect = stars >= TASKS_PER_LEVEL;   // всяка задача – от първия път, без грешка
    function maze() {
      playMaze(mazeLevel, function (color) {
        show(color);
        if (perfect) bonus();
      }, GAME_GEM[gameId()]);
    }
    if (!perfect) { maze(); return; }
    // без нито една грешка: веднага след последната звезда изскача белият диамант
    addDiamond(WHITE);
    whiteBurst(maze);
  }

  /* Белият диамант изскача като звездичката – в средата на играта, с лека заря около него
     и надпис „Без грешка!“; после done(). */
  function whiteBurst(done) {
    var card = document.querySelector(".card"), r = card ? card.getBoundingClientRect() : null;
    var cx = r ? r.left + r.width / 2 : innerWidth / 2, cy = r ? r.top + r.height / 2 : innerHeight / 2;
    var box = document.createElement("div");
    box.className = "white-burst";
    box.style.left = cx + "px";
    box.style.top = cy + "px";
    box.innerHTML = diamond(WHITE) + "<em>Без грешка!</em>";
    document.body.appendChild(box);
    if (window.Sounds) (Sounds.coins || Sounds.correct)();
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var stop = reduce ? function () {} : sparkles(cx, cy, box.offsetWidth * 0.62);
    setTimeout(function () { box.remove(); stop(); done(); }, 2600);
  }

  // Лека заря: няколко малки бели, сини и златни избухвания около диаманта (без тъмен фон).
  function sparkles(cx, cy, R) {
    var c = document.createElement("canvas");
    c.className = "white-sparkles";
    document.body.appendChild(c);
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    var ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    var COLS = ["#3a8dff", "#ffd23f", "#ff6fae", "#2ec4b6", "#a77bf3"], sparks = [], t0 = performance.now(), fired = 0, alive = true;
    var TIMES = [250, 600, 950, 1300, 1650];
    function burst() {
      var a = Math.random() * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.8;
      var col = COLS[Math.floor(Math.random() * COLS.length)], n = 40, sp = 3 + Math.random();
      for (var i = 0; i < n; i++) {
        var b = i / n * Math.PI * 2;
        sparks.push({ x: x, y: y, vx: Math.cos(b) * sp * (0.6 + Math.random() * 0.5), vy: Math.sin(b) * sp * (0.6 + Math.random() * 0.5),
                      life: 1, col: i % 4 ? col : "#ffd23f" });
      }
      if (window.Sounds && Sounds.boom && fired % 2 === 0) Sounds.boom();
      fired++;
    }
    function frame(now) {
      if (!alive) return;
      var el = now - t0;
      while (fired < TIMES.length && el > TIMES[fired]) burst();
      ctx.clearRect(0, 0, W, H);
      sparks = sparks.filter(function (s) {
        s.x += s.vx; s.y += s.vy; s.vy += 0.04; s.vx *= 0.97; s.vy *= 0.97; s.life -= 0.016;
        if (s.life <= 0) return false;
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.col;
        ctx.beginPath(); ctx.arc(s.x, s.y, 5 * Math.max(0.4, s.life), 0, Math.PI * 2); ctx.fill();
        return true;
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return function () { alive = false; c.remove(); };
  }

  /* Бонус диамант за ниво без нито една грешка – появява се на „Браво!“ след малко. */
  function bonus() {
    var color = WHITE;
    var host = document.getElementById("finish-stars");
    if (!host) return;
    var row = host.querySelector(".finish-gem");
    if (!row) { row = document.createElement("span"); row.className = "finish-gem"; host.appendChild(row); }
    var b = document.createElement("span");
    b.className = "gem-bonus";
    b.innerHTML = diamond(color) + "<em>Без грешка!</em>";
    setTimeout(function () { row.appendChild(b); }, 500);
  }

  // Колко струва цялото съкровище (в звезди): звездите + цената на всеки диамант
  function wealth() {
    var d = load(), w = d.stars;
    d.diamonds.forEach(function (c) { w += PRICES[c] || VALUE[c] || 30; });
    return w;
  }

  return {
    levelDone: levelDone,
    addStars: addStars,
    playMaze: playMaze,
    totals: totals,
    buy: buy,
    buySpecial: buySpecial,
    SPECIALS: SPECIALS,
    GAME_GEM: GAME_GEM,
    WHITE: WHITE,
    sell: sell,
    MAGIC: MAGIC,
    wealth: wealth,
    PRICES: PRICES,
    openTreasure: function () { openTreasure(); },
    resetAll: resetAll,
    diamond: diamond,
    star: star,
    COLORS: COLORS,
    debug: function () { return maze; }
  };
})();
