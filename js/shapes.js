/* Фигури за играта „Фигури“.
   - analyze(): намира ВСИЧКИ триъгълници и квадрати, образувани от отсечките на чертежа
     (включително скритите, като тези в задачите от състезанието). Така отговорът винаги е точен.
   - SPECIAL: чертежи „специално за броене“.
   - REAL: истински картинки (къща, влакче, ракета…), нарисувани от фигури; броят се задава
     при рисуването, а фигурите не се застъпват така, че да образуват нови. */
(function (root) {
  "use strict";

  var EPS = 1e-6;

  function key(x, y) { return (Math.round(x * 1e4) / 1e4) + "," + (Math.round(y * 1e4) / 1e4); }
  function cross(ax, ay, bx, by) { return ax * by - ay * bx; }

  /* Сливане на отсечки, които лежат на една права и се застъпват или допират. */
  function mergeSegments(segs) {
    var groups = {};
    segs.forEach(function (s) {
      var dx = s[2] - s[0], dy = s[3] - s[1], len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      if (dx < -EPS || (Math.abs(dx) < EPS && dy < 0)) { dx = -dx; dy = -dy; }
      var off = cross(dx, dy, s[0], s[1]);
      var k = (Math.round(dx * 1e5) / 1e5) + "|" + (Math.round(dy * 1e5) / 1e5) + "|" + (Math.round(off * 1e4) / 1e4);
      var t1 = dx * s[0] + dy * s[1], t2 = dx * s[2] + dy * s[3];
      (groups[k] = groups[k] || { dx: dx, dy: dy, off: off, iv: [] }).iv.push([Math.min(t1, t2), Math.max(t1, t2)]);
    });
    var out = [];
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      g.iv.sort(function (a, b) { return a[0] - b[0]; });
      var cur = null;
      function flush() {
        // точка = t·(dx,dy) + off·(-dy,dx)
        var px = -g.dy * g.off, py = g.dx * g.off;
        out.push([px + g.dx * cur[0], py + g.dy * cur[0], px + g.dx * cur[1], py + g.dy * cur[1]]);
      }
      g.iv.forEach(function (iv) {
        if (cur && iv[0] <= cur[1] + EPS) cur[1] = Math.max(cur[1], iv[1]);
        else { if (cur) flush(); cur = iv.slice(); }
      });
      if (cur) flush();
    });
    return out;
  }

  function analyze(fig) {
    var segs = mergeSegments(fig.segs || []);
    var pts = [], index = {};
    function addPt(x, y) {
      var k = key(x, y);
      if (index[k] === undefined) { index[k] = pts.length; pts.push([x, y]); }
      return index[k];
    }
    segs.forEach(function (s) { addPt(s[0], s[1]); addPt(s[2], s[3]); });
    for (var a = 0; a < segs.length; a++) {
      for (var b = a + 1; b < segs.length; b++) {
        var p = segs[a], q = segs[b];
        var rx = p[2] - p[0], ry = p[3] - p[1], sx = q[2] - q[0], sy = q[3] - q[1];
        var den = cross(rx, ry, sx, sy);
        if (Math.abs(den) < EPS) continue;
        var t = cross(q[0] - p[0], q[1] - p[1], sx, sy) / den;
        var u = cross(q[0] - p[0], q[1] - p[1], rx, ry) / den;
        if (t > -EPS && t < 1 + EPS && u > -EPS && u < 1 + EPS) addPt(p[0] + t * rx, p[1] + t * ry);
      }
    }
    // Кои точки лежат на коя отсечка; две точки са свързани, ако са на една отсечка.
    var n = pts.length, conn = [];
    for (var i = 0; i < n; i++) conn.push(new Array(n).fill(false));
    segs.forEach(function (s) {
      var rx = s[2] - s[0], ry = s[3] - s[1], len2 = rx * rx + ry * ry, on = [];
      pts.forEach(function (pt, i) {
        var d = cross(pt[0] - s[0], pt[1] - s[1], rx, ry) / Math.sqrt(len2);
        var t = ((pt[0] - s[0]) * rx + (pt[1] - s[1]) * ry) / len2;
        if (Math.abs(d) < 1e-5 && t > -EPS && t < 1 + EPS) on.push(i);
      });
      on.forEach(function (i) { on.forEach(function (j) { if (i !== j) conn[i][j] = true; }); });
    });

    var tris = [];
    for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
      if (!conn[i][j]) continue;
      for (var k = j + 1; k < n; k++) {
        if (!conn[i][k] || !conn[j][k]) continue;
        var area = cross(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1], pts[k][0] - pts[i][0], pts[k][1] - pts[i][1]);
        if (Math.abs(area) > 1e-4) tris.push([pts[i], pts[j], pts[k]]);
      }
    }

    var sqs = [], seen = {};
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      if (i === j || !conn[i][j]) continue;
      var vx = pts[j][0] - pts[i][0], vy = pts[j][1] - pts[i][1];
      var kk = index[key(pts[j][0] - vy, pts[j][1] + vx)];
      var ll = index[key(pts[i][0] - vy, pts[i][1] + vx)];
      if (kk === undefined || ll === undefined) continue;
      if (!conn[j][kk] || !conn[kk][ll] || !conn[ll][i]) continue;
      var id = [i, j, kk, ll].sort(function (x, y) { return x - y; }).join(",");
      if (seen[id]) continue;
      seen[id] = true;
      sqs.push([pts[i], pts[j], pts[kk], pts[ll]]);
    }

    return { tri: tris, sq: sqs, circ: (fig.circles || []).slice() };
  }

  /* ---------- Помощни за чертежите ---------- */
  function poly(points) {
    var s = [];
    for (var i = 0; i < points.length; i++) {
      var a = points[i], b = points[(i + 1) % points.length];
      s.push([a[0], a[1], b[0], b[1]]);
    }
    return s;
  }
  function seg(a, b) { return [[a[0], a[1], b[0], b[1]]]; }
  function sq(x, y, s) { return poly([[x, y], [x + s, y], [x + s, y + s], [x, y + s]]); }
  function regular(nSides, cx, cy, r, rot) {
    var p = [];
    for (var i = 0; i < nSides; i++) {
      var a = (rot || 0) + i * 2 * Math.PI / nSides;
      p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return p;
  }
  function cat() { return [].concat.apply([], arguments); }

  /* ---------- Специални чертежи (координати в квадратчета) ---------- */
  var hex = regular(6, 4, 4, 4, 0);
  var oct = regular(8, 4, 4, 4, Math.PI / 8);
  var SPECIAL = [
    { id: "sq-diag",     grid: true,  segs: cat(sq(0, 0, 4), seg([0, 0], [4, 4])) },
    { id: "tri-median",  grid: true,  segs: cat(poly([[0, 4], [4, 4], [2, 0]]), seg([2, 0], [2, 4])) },
    { id: "tri-sq",      grid: true,  segs: cat(poly([[0, 4], [4, 4], [2, 1]]), sq(5, 1, 3)) },
    { id: "sq-circle",   grid: false, segs: sq(0, 0, 4), circles: [[2, 2, 2], [6, 2, 1.2]] },
    { id: "sq-cross",    grid: true,  segs: cat(sq(0, 0, 4), seg([2, 0], [2, 4]), seg([0, 2], [4, 2])) },
    { id: "sq-x",        grid: true,  segs: cat(sq(0, 0, 4), seg([0, 0], [4, 4]), seg([4, 0], [0, 4])) },
    { id: "tri-2lines",  grid: true,  segs: cat(poly([[0, 4], [6, 4], [3, 0]]), seg([3, 0], [2, 4]), seg([3, 0], [4, 4])) },
    { id: "tri-mid",     grid: false, segs: cat(poly([[0, 6], [8, 6], [4, 0]]), poly([[2, 3], [6, 3], [4, 6]])) },
    { id: "diamond",     grid: true,  segs: cat(sq(0, 0, 4), poly([[2, 0], [4, 2], [2, 4], [0, 2]])) },
    { id: "nested3",     grid: true,  segs: cat(sq(0, 0, 4), poly([[2, 0], [4, 2], [2, 4], [0, 2]]), sq(1, 1, 2)) },
    { id: "hex-tri",     grid: false, segs: cat(poly(hex), poly([hex[0], hex[2], hex[4]])) },
    { id: "oct-sq",      grid: false, segs: cat(poly(oct), poly([oct[0], oct[2], oct[4], oct[6]])) },
    { id: "two-squares", grid: true,  segs: cat(sq(0, 0, 6), sq(1, 1, 3), sq(2, 2, 3)) },
    { id: "rings",       grid: false, segs: [], circles: [[2, 2, 1.6], [4.4, 2, 1.6], [6.8, 2, 1.6], [3.2, 3.6, 1.6], [5.6, 3.6, 1.6]] },
    { id: "target",      grid: false, segs: [], circles: [[3, 3, 3], [3, 3, 2], [3, 3, 0.8], [3, 1.2, 0.8], [3, 4.8, 0.8]] },
    { id: "grid-x",      grid: true,  segs: cat(sq(0, 0, 4), seg([2, 0], [2, 4]), seg([0, 2], [4, 2]), seg([0, 0], [4, 4])) },
    { id: "envelope",    grid: true,  segs: cat(sq(0, 0, 4), seg([0, 0], [2, 4]), seg([4, 0], [2, 4])) },
    { id: "house",       grid: true,  segs: cat(sq(0, 2, 4), poly([[0, 2], [4, 2], [2, 0]]), seg([0, 2], [4, 6]), seg([4, 2], [0, 6])) },
    { id: "bowtie",      grid: true,
      segs: cat(poly([[0, 2], [2, 0], [6, 0], [8, 2], [6, 4], [2, 4]]), seg([2, 0], [2, 4]), seg([6, 0], [6, 4]),
                sq(3, 1, 2), seg([2, 0], [6, 4]), seg([6, 0], [2, 4])) },
    { id: "circle-tri",  grid: false, segs: cat(poly([[1, 5.5], [7, 5.5], [4, 0.3]])), circles: [[4, 3.75, 1.7], [1.2, 1.2, 0.9], [6.8, 1.2, 0.9]] }
  ];

  /* ---------- Истински картинки ----------
     Всяка функция получава трудност 1..5 и връща { w, h, tone, parts }, където part е
     { t: "tri" | "sq" | "circ" | "x", svg, c: [x, y] } – c е мястото за номера при показване. */

  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  var INK = "#1b1b1b";
  var ST = ' stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"';

  function pSq(x, y, s, fill) {
    return { t: "sq", svg: '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + fill + '"' + ST + '/>', c: [x + s / 2, y + s / 2] };
  }
  function pRect(x, y, w, h, fill, rx) {
    return { t: "x", svg: '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"' + ST + '/>', c: [x + w / 2, y + h / 2] };
  }
  function pTri(a, b, c, fill) {
    return { t: "tri", svg: '<polygon points="' + [a, b, c].map(function (p) { return p.join(","); }).join(" ") + '" fill="' + fill + '"' + ST + '/>',
             c: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3] };
  }
  function pCirc(cx, cy, r, fill) {
    return { t: "circ", svg: '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + ST + '/>', c: [cx, cy] };
  }
  function pX(svg, c) { return { t: "x", svg: svg, c: c || [0, 0] }; }
  function pick(arr, n) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, n);
  }
  function ground(y, w) { return pX('<rect x="0" y="' + y + '" width="' + w + '" height="' + (100 - y) + '" fill="#bfe8a6"/>'); }
  function sun(x, y, r) {
    var rays = "";
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      rays += '<line x1="' + (x + Math.cos(a) * (r + 3)) + '" y1="' + (y + Math.sin(a) * (r + 3)) + '" x2="' + (x + Math.cos(a) * (r + 7)) +
        '" y2="' + (y + Math.sin(a) * (r + 7)) + '" stroke="#f2a900" stroke-width="2" stroke-linecap="round"/>';
    }
    return [pX(rays), pCirc(x, y, r, "#ffd23f")];
  }

  var REAL = [
    function house(d) {
      var p = [ground(84, 120)];
      p = p.concat(sun(100, 18, 8));
      p.push(pSq(22, 44, 40, "#ffcf8a"));
      p.push(pTri([17, 44], [67, 44], [42, 18], "#e8333a"));
      var win = pick([[27, 50], [48, 50], [27, 66], [48, 66]], Math.min(4, d));
      win.forEach(function (w) { p.push(pSq(w[0], w[1], 9, "#9fd8ff")); });
      p.push(pRect(38, 64, 8, 20, "#8a5a2b"));
      // дърво с кръгла корона и храстчета до него (кръговете не се застъпват)
      p.push(pRect(86, 58, 6, 26, "#8a5a2b"));
      p.push(pCirc(89, 48, 11, "#3cb54a"));
      var bushes = Math.min(2, ri(0, d - 1));
      [[75, 79, 5], [105, 79, 5]].slice(0, bushes).forEach(function (c) { p.push(pCirc(c[0], c[1], c[2], "#2f9e3f")); });
      return { w: 120, h: 100, tone: "neutral", parts: p };
    },
    function train(d) {
      var p = [pX('<rect x="0" y="80" width="120" height="20" fill="#d9d2c5"/><line x1="0" y1="82" x2="120" y2="82" stroke="#8a5a2b" stroke-width="2"/>')];
      var wagons = Math.min(2, Math.max(0, d - 2));
      var left = (120 - (wagons * 32 + 44)) / 2;
      for (var w = 0; w < wagons; w++) {
        var x = left + w * 32;
        p.push(pRect(x + 1, 52, 30, 19, w ? "#a77bf3" : "#3cb54a", 2));
        p.push(pSq(x + 6, 55, 8, "#e9f6ff")); p.push(pSq(x + 18, 55, 8, "#e9f6ff"));
        p.push(pCirc(x + 9, 74, 5, "#333")); p.push(pCirc(x + 23, 74, 5, "#333"));
      }
      // локомотив
      var x0 = left + wagons * 32;
      p.push(pRect(x0, 50, 34, 22, "#e8333a", 2));
      p.push(pSq(x0 + 14, 30, 20, "#3a8dff"));
      p.push(pSq(x0 + 19, 35, 10, "#e9f6ff"));
      p.push(pRect(x0 + 3, 36, 6, 14, "#555"));
      p.push(pTri([x0 + 34, 72], [x0 + 34, 58], [x0 + 44, 72], "#ffd23f"));
      var smoke = ri(1, Math.min(3, d + 1));
      [[x0 + 6, 28, 4], [x0 + 2, 19, 5], [x0 - 4, 9, 6]].slice(0, smoke).forEach(function (c) { p.push(pCirc(c[0], c[1], c[2], "#e5e5e5")); });
      p.push(pCirc(x0 + 8, 74, 6, "#333")); p.push(pCirc(x0 + 26, 74, 6, "#333"));
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function rocket(d) {
      var p = [pX('<rect x="0" y="0" width="120" height="100" fill="#1d2b5c"/>')];
      var stars = "";
      [[12, 14], [100, 20], [20, 70], [104, 80], [90, 48]].forEach(function (s) {
        stars += '<path d="M' + s[0] + ' ' + (s[1] - 4) + ' L' + (s[0] + 1.2) + ' ' + (s[1] - 1) + ' L' + (s[0] + 4) + ' ' + s[1] +
          ' L' + (s[0] + 1.2) + ' ' + (s[1] + 1) + ' L' + s[0] + ' ' + (s[1] + 4) + ' L' + (s[0] - 1.2) + ' ' + (s[1] + 1) +
          ' L' + (s[0] - 4) + ' ' + s[1] + ' L' + (s[0] - 1.2) + ' ' + (s[1] - 1) + ' Z" fill="#fff3a3"/>';
      });
      p.push(pX(stars));
      p.push(pTri([47, 80], [47, 64], [37, 86], "#e8333a"));
      p.push(pTri([73, 80], [73, 64], [83, 86], "#e8333a"));
      if (d >= 3) p.push(pTri([54, 82], [66, 82], [60, 96], "#ff9a3c"));
      p.push(pRect(47, 30, 26, 52, "#e9edf2", 3));
      p.push(pTri([47, 30], [73, 30], [60, 8], "#e8333a"));
      var wins = Math.min(3, ri(1, d));
      [[60, 42], [60, 56], [60, 70]].slice(0, wins).forEach(function (c) { p.push(pCirc(c[0], c[1], 5, "#3a8dff")); });
      if (d >= 2) p.push(pCirc(100, 82, 9, "#ff9a3c"));
      if (d >= 4) p.push(pCirc(16, 36, 6, "#a77bf3"));
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function xmasTree(d) {
      var p = [pX('<rect x="0" y="86" width="120" height="14" fill="#ffffff"/>')];
      var layers = d >= 3 ? 3 : 2;
      p.push(pRect(57, 76, 6, 10, "#8a5a2b"));
      // Долните етажи на елхата са трапци (горният етаж ги закрива), само върхът е триъгълник.
      function trap(pts) { return pX('<polygon points="' + pts.map(function (q) { return q.join(","); }).join(" ") + '" fill="#2f9e3f"' + ST + '/>', [60, pts[0][1] - 8]); }
      if (layers === 3) {
        p.push(trap([[30, 76], [90, 76], [72, 56], [48, 56]]));
        p.push(trap([[36, 56], [84, 56], [69, 38], [51, 38]]));
        p.push(pTri([42, 38], [78, 38], [60, 12], "#2f9e3f"));
      } else {
        p.push(trap([[30, 76], [90, 76], [72, 56], [48, 56]]));
        p.push(pTri([36, 56], [84, 56], [60, 28], "#2f9e3f"));
      }
      var spots = pick([[48, 68], [72, 68], [60, 60], [52, 48], [68, 48], [60, 30]].filter(function (s) { return layers === 3 || s[1] > 40; }), Math.min(5, d + 1));
      var cols = ["#e8333a", "#ffd23f", "#3a8dff", "#ff6fae", "#a77bf3"];
      spots.forEach(function (s, i) { p.push(pCirc(s[0], s[1], 3.5, cols[i % cols.length])); });
      var gifts = Math.min(3, ri(1, d));
      [[16, 74, 12, "#3a8dff"], [92, 72, 14, "#ff6fae"], [74, 78, 8, "#ffd23f"]].slice(0, gifts).forEach(function (g) { p.push(pSq(g[0], g[1], g[2], g[3])); });
      return { w: 120, h: 100, tone: "neutral", parts: p };
    },
    function snowman(d) {
      var p = [pX('<rect x="0" y="82" width="120" height="18" fill="#ffffff"/><rect x="0" y="0" width="120" height="82" fill="#dff1ff"/>')];
      var balls = d >= 2 ? 3 : 2;
      // топките само се допират (разстояние = сбор от радиусите), за да се виждат цели
      var B = [[60, 68, 14], [60, 44, 10], [60, 27, 7]];
      B.slice(0, balls).forEach(function (b) { p.push(pCirc(b[0], b[1], b[2], "#ffffff")); });
      var head = B[balls - 1];
      p.push(pX('<path d="M' + (head[0] - 5) + ' ' + (head[1] - 2) + ' q2 -3 4 0 M' + (head[0] + 1) + ' ' + (head[1] - 2) + ' q2 -3 4 0" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>'));
      // носът е изцяло в главата, шапката е над нея
      p.push(pTri([head[0] - 1, head[1] + 1], [head[0] - 1, head[1] + 4.6], [head[0] + 5.5, head[1] + 2.8], "#ff9a3c"));
      p.push(pRect(head[0] - 11, head[1] - head[2] - 4, 22, 4, "#2b2b2b"));
      p.push(pSq(head[0] - 6, head[1] - head[2] - 16, 12, "#2b2b2b"));
      var buttons = Math.min(3, ri(1, d));
      var body = B[balls - 2];
      [-5, 0, 5].slice(0, buttons).forEach(function (dy) { p.push(pCirc(body[0], body[1] + dy, 1.8, "#1b1b1b")); });
      if (d >= 3) p.push(pTri([14, 82], [34, 82], [24, 56], "#2f9e3f"));
      if (d >= 4) p.push(pTri([90, 82], [110, 82], [100, 60], "#2f9e3f"));
      return { w: 120, h: 100, tone: "neutral", parts: p };
    },
    function car(d) {
      var p = [pX('<rect x="0" y="80" width="120" height="20" fill="#9a9a9a"/><line x1="0" y1="90" x2="120" y2="90" stroke="#fff" stroke-width="2" stroke-dasharray="8 6"/>')];
      p = p.concat(sun(18, 18, 7));
      p.push(pX('<path d="M34 50 L44 34 L78 34 L88 50 Z" fill="#3a8dff"' + ST + '/>', [61, 42]));
      p.push(pRect(20, 50, 84, 22, "#3a8dff", 4));
      p.push(pSq(48, 37, 10, "#e9f6ff"));
      p.push(pSq(63, 37, 10, "#e9f6ff"));
      p.push(pCirc(40, 74, 8, "#333")); p.push(pCirc(84, 74, 8, "#333"));
      if (d >= 2) p.push(pCirc(98, 58, 3, "#ffd23f"));
      if (d >= 3) {
        p.push(pRect(108, 40, 3, 40, "#888"));
        p.push(pTri([102, 42], [117, 42], [109.5, 28], "#ffffff"));
      }
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function castle(d) {
      var p = [ground(86, 120)];
      p.push(pRect(30, 46, 60, 40, "#d9c3f5"));
      p.push(pRect(16, 34, 18, 52, "#c8a8f0"));
      p.push(pRect(86, 34, 18, 52, "#c8a8f0"));
      p.push(pTri([14, 34], [36, 34], [25, 14], "#ff6fae"));
      p.push(pTri([84, 34], [106, 34], [95, 14], "#ff6fae"));
      if (d >= 3) {
        p.push(pRect(52, 24, 16, 22, "#d9c3f5"));
        p.push(pTri([50, 24], [70, 24], [60, 8], "#ff6fae"));
      }
      p.push(pX('<path d="M52 86 L52 70 Q60 60 68 70 L68 86 Z" fill="#8a5a2b"' + ST + '/>', [60, 76]));
      var wins = Math.min(4, ri(1, d + 1));
      [[20, 44], [90, 44], [38, 54], [74, 54]].slice(0, wins).forEach(function (w) { p.push(pSq(w[0], w[1], 9, "#fff3a3")); });
      if (d >= 2) p.push(pCirc(108, 8, 5, "#ffd23f"));
      return { w: 120, h: 100, tone: "girl", parts: p };
    },
    function boat(d) {
      var p = [pX('<rect x="0" y="0" width="120" height="70" fill="#dff1ff"/><rect x="0" y="70" width="120" height="30" fill="#5fb3f0"/>')];
      p = p.concat(sun(102, 16, 8));
      p.push(pRect(57, 16, 3, 50, "#8a5a2b"));
      p.push(pTri([56, 18], [56, 62], [28, 62], "#ffffff"));
      p.push(pTri([61, 22], [61, 62], [86, 62], "#ffd23f"));
      if (d >= 3) p.push(pTri([60, 8], [60, 16], [70, 12], "#e8333a"));
      p.push(pX('<path d="M22 66 L98 66 L88 82 L32 82 Z" fill="#e8333a"' + ST + '/>', [60, 74]));
      var holes = Math.min(4, ri(1, d + 1));
      [[42, 73], [54, 73], [66, 73], [78, 73]].slice(0, holes).forEach(function (h) { p.push(pCirc(h[0], h[1], 3.5, "#e9f6ff")); });
      p.push(pX('<path d="M0 90 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#fff" stroke-width="2"/>'));
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function robot(d) {
      var p = [pX('<rect x="0" y="94" width="120" height="6" fill="#d9d2c5"/>')];
      p.push(pX('<line x1="60" y1="8" x2="60" y2="18" stroke="' + INK + '" stroke-width="2"/>'));
      p.push(pCirc(60, 7, 4, "#e8333a"));
      p.push(pSq(42, 18, 36, "#b9c3cf"));
      p.push(pCirc(52, 32, 5, "#ffffff")); p.push(pCirc(68, 32, 5, "#ffffff"));
      p.push(pTri([56, 44], [64, 44], [60, 38], "#ff9a3c"));
      p.push(pRect(50, 46, 20, 4, "#555"));
      p.push(pRect(36, 56, 48, 30, "#4f8dff", 3));
      var btns = Math.min(4, ri(1, d + 1));
      [[42, 62], [54, 62], [66, 62], [42, 74]].slice(0, btns).forEach(function (b) { p.push(pSq(b[0], b[1], 8, "#ffd23f")); });
      p.push(pRect(24, 58, 10, 24, "#b9c3cf", 4)); p.push(pRect(86, 58, 10, 24, "#b9c3cf", 4));
      if (d >= 3) { p.push(pTri([40, 95], [54, 95], [47, 86], "#555")); p.push(pTri([66, 95], [80, 95], [73, 86], "#555")); }
      return { w: 120, h: 100, tone: "boy", parts: p };
    }
,
    function fish(d) {
      var p = [pX('<rect x="0" y="0" width="120" height="100" fill="#5fb3f0"/><path d="M0 92 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 L120 100 L0 100 Z" fill="#f2d48a"/>')];
      p.push(pX('<ellipse cx="52" cy="48" rx="26" ry="17" fill="#ff9a3c"' + ST + '/>', [52, 48]));
      p.push(pTri([77, 48], [96, 34], [96, 62], "#ff9a3c"));
      p.push(pCirc(38, 44, 4, "#ffffff"));
      if (d >= 2) p.push(pTri([44, 32], [60, 32], [52, 22], "#e0571b"));
      var bubbles = Math.min(4, ri(1, d + 1));
      [[24, 26, 3], [18, 14, 4], [28, 8, 3], [12, 34, 2.5]].slice(0, bubbles).forEach(function (b) { p.push(pCirc(b[0], b[1], b[2], "#e9f6ff")); });
      if (d >= 3) { p.push(pTri([100, 92], [110, 92], [105, 72], "#3cb54a")); p.push(pTri([8, 92], [18, 92], [13, 76], "#3cb54a")); }
      if (d >= 4) p.push(pSq(60, 80, 9, "#b9c3cf"));
      return { w: 120, h: 100, tone: "neutral", parts: p };
    },
    function caterpillar(d) {
      var p = [ground(76, 120)];
      // цветята са отзад, гъсеницата е пред стъблата
      var flowers = Math.min(3, ri(0, d));
      [[14, 30], [38, 22], [100, 20]].slice(0, flowers).forEach(function (f) {
        p.push(pX('<line x1="' + f[0] + '" y1="' + (f[1] + 6) + '" x2="' + f[0] + '" y2="76" stroke="#2f9e3f" stroke-width="2"/>'));
        p.push(pCirc(f[0], f[1], 6, "#ff6fae"));
      });
      var segs = Math.min(5, 1 + d);
      var x = 90;
      for (var i = 0; i < segs; i++) { p.push(pCirc(x, 64, 9, i % 2 ? "#7ed957" : "#3cb54a")); x -= 18; }
      p.push(pX('<line x1="102" y1="40" x2="98" y2="28" stroke="' + INK + '" stroke-width="1.6"/><line x1="112" y1="40" x2="114" y2="28" stroke="' + INK + '" stroke-width="1.6"/>'));
      p.push(pCirc(108, 50, 11, "#5fd16b"));   // главата
      // хвърчило в небето
      if (d >= 3) {
        p.push(pX('<path d="M70 18 Q66 30 74 38" fill="none" stroke="' + INK + '" stroke-width="1.2"/>'));
        p.push(pTri([62, 10], [78, 10], [70, 20], "#ff9a3c"));
        p.push(pTri([62, 10], [78, 10], [70, 2], "#3a8dff"));
      }
      return { w: 120, h: 100, tone: "neutral", parts: p };
    },
    function bus(d) {
      var p = [pX('<rect x="0" y="78" width="120" height="22" fill="#9a9a9a"/>')];
      p = p.concat(sun(104, 14, 6));
      p.push(pRect(10, 34, 100, 40, "#ffd23f", 6));
      var wins = Math.min(4, 1 + d);
      for (var i = 0; i < wins; i++) p.push(pSq(18 + i * 18, 40, 12, "#9fd8ff"));
      p.push(pRect(96, 42, 10, 26, "#e9f6ff"));
      p.push(pCirc(32, 76, 8, "#333")); p.push(pCirc(88, 76, 8, "#333"));
      if (d >= 3) p.push(pCirc(106, 70, 2.5, "#e8333a"));
      if (d >= 4) p.push(pTri([2, 78], [14, 78], [8, 66], "#ff9a3c"));
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function trafficLight(d) {
      var p = [ground(88, 120)];
      p.push(pRect(56, 60, 8, 28, "#555"));
      p.push(pRect(46, 10, 28, 50, "#2b2b2b", 4));
      [["#e8333a", 20], ["#ffd23f", 35], ["#3cb54a", 50]].forEach(function (l) { p.push(pCirc(60, l[1], 6, l[0])); });
      if (d >= 2) { p.push(pTri([14, 50], [34, 50], [24, 32], "#ffffff")); p.push(pRect(23, 50, 3, 38, "#888")); }
      if (d >= 3) { p.push(pSq(88, 36, 18, "#3a8dff")); p.push(pRect(96, 54, 3, 34, "#888")); }
      if (d >= 4) p.push(pCirc(108, 12, 5, "#ffd23f"));
      if (d >= 5) p.push(pTri([4, 88], [14, 88], [9, 78], "#ff9a3c"));
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function cake(d) {
      var p = [pX('<rect x="0" y="84" width="120" height="16" fill="#f2d48a"/>')];
      p.push(pRect(24, 60, 72, 24, "#ff9fc8", 3));
      p.push(pRect(34, 40, 52, 20, "#fff3a3", 3));
      var candles = Math.min(4, ri(1, d + 1));
      var cx = [44, 54, 64, 74].slice(0, candles);
      cx.forEach(function (x) { p.push(pRect(x - 2, 26, 4, 14, "#3a8dff")); p.push(pTri([x - 3, 26], [x + 3, 26], [x, 18], "#ff9a3c")); });
      var cherries = Math.min(3, ri(0, d));
      [[32, 72], [60, 72], [88, 72]].slice(0, cherries).forEach(function (c) { p.push(pCirc(c[0], c[1], 3.5, "#e8333a")); });
      if (d >= 3) p.push(pSq(100, 70, 12, "#a77bf3"));
      return { w: 120, h: 100, tone: "girl", parts: p };
    },
    function flowers(d) {
      var p = [ground(80, 120)];
      p = p.concat(sun(16, 16, 7));
      var n = Math.min(3, 1 + Math.floor(d / 2));
      var xs = [[60], [40, 80], [24, 60, 96]][n - 1];
      xs.forEach(function (x, i) {
        p.push(pX('<line x1="' + x + '" y1="52" x2="' + x + '" y2="80" stroke="#2f9e3f" stroke-width="2.5"/>'));
        var col = ["#ff6fae", "#a77bf3", "#ff9a3c"][i];
        // листенцата около средата: допират се до нея, не я закриват
        [[0, -11], [11, 0], [0, 11], [-11, 0]].forEach(function (o) { p.push(pCirc(x + o[0], 42 + o[1], 5, col)); });
        p.push(pCirc(x, 42, 6, "#ffd23f"));
      });
      if (d >= 3) p.push(pTri([100, 80], [116, 80], [108, 66], "#3cb54a"));
      return { w: 120, h: 100, tone: "girl", parts: p };
    },
    function iceCream(d) {
      var p = [pX('<rect x="0" y="0" width="120" height="100" fill="#ffe0ee"/>')];
      var scoops = Math.min(3, 1 + Math.floor(d / 2));
      p.push(pTri([48, 66], [72, 66], [60, 96], "#e0a85a"));
      var cols = ["#ffffff", "#ff9fc8", "#8a5a2b"];
      for (var i = 0; i < scoops; i++) p.push(pCirc(60, 57 - i * 18, 9, cols[i]));   // топките се допират
      if (d >= 2) p.push(pCirc(60, 57 - (scoops - 1) * 18 - 12.5, 3, "#e8333a"));
      var extra = Math.min(2, ri(0, d - 1));
      [[16, 76, 12, "#3a8dff"], [92, 78, 12, "#ffd23f"]].slice(0, extra).forEach(function (g) { p.push(pSq(g[0], g[1], g[2], g[3])); });
      return { w: 120, h: 100, tone: "girl", parts: p };
    },
    function camping(d) {
      var p = [pX('<rect x="0" y="0" width="120" height="70" fill="#1d2b5c"/><rect x="0" y="70" width="120" height="30" fill="#3f7d3a"/>')];
      p.push(pCirc(100, 16, 7, "#fff3a3"));
      p.push(pTri([14, 82], [54, 82], [34, 44], "#ff9a3c"));
      if (d >= 2) p.push(pTri([70, 84], [104, 84], [87, 52], "#3a8dff"));
      p.push(pX('<path d="M30 79 L34 66 L38 79 Z" fill="#2b2b2b"/>', [34, 74]));
      p.push(pTri([56, 94], [68, 94], [62, 82], "#ffd23f"));
      var stars = Math.min(4, ri(0, d));
      [[14, 12], [40, 20], [64, 10], [80, 28]].slice(0, stars).forEach(function (s) { p.push(pCirc(s[0], s[1], 2, "#fff3a3")); });
      if (d >= 4) p.push(pSq(4, 86, 8, "#8a5a2b"));
      return { w: 120, h: 100, tone: "boy", parts: p };
    },
    function owl(d) {
      var p = [pX('<rect x="0" y="0" width="120" height="100" fill="#cfe9ff"/><rect x="0" y="74" width="120" height="8" rx="3" fill="#8a5a2b"/>')];
      p.push(pX('<ellipse cx="60" cy="50" rx="24" ry="26" fill="#a0703a"' + ST + '/>', [60, 56]));
      p.push(pTri([38, 30], [48, 28], [40, 16], "#a0703a"));
      p.push(pTri([82, 30], [72, 28], [80, 16], "#a0703a"));
      p.push(pCirc(50, 40, 8, "#ffffff")); p.push(pCirc(70, 40, 8, "#ffffff"));
      p.push(pTri([56, 50], [64, 50], [60, 57], "#ff9a3c"));
      if (d >= 2) p.push(pCirc(102, 18, 8, "#fff3a3"));
      var leaves = Math.min(3, ri(0, d));
      [[12, 70], [22, 64], [104, 66]].slice(0, leaves).forEach(function (l) { p.push(pTri([l[0] - 5, l[1] + 4], [l[0] + 5, l[1] + 4], [l[0], l[1] - 6], "#3cb54a")); });
      if (d >= 4) p.push(pSq(10, 10, 12, "#ffffff"));
      return { w: 120, h: 100, tone: "neutral", parts: p };
    }
  ];

  root.Shapes = { analyze: analyze, SPECIAL: SPECIAL, REAL: REAL };
})(typeof window !== "undefined" ? window : globalThis);
