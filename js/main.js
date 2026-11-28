(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  function el(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  // Детерминиран генератор, за да изглежда балончето винаги еднакво.
  function seeded(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  /* ================= Фон ================= */

  var SYMBOLS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
                 "+", "−", "=", "<", ">"];

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // Разбъркана поредица от символи, без два еднакви един до друг.
  function columnSymbols(count) {
    var out = [];
    while (out.length < count) {
      var batch = shuffle(SYMBOLS.slice());
      if (out.length && batch[0] === out[out.length - 1]) batch.push(batch.shift());
      out = out.concat(batch);
    }
    return out.slice(0, count);
  }

  // Вертикална вълнообразна линия около x0.
  function wavePath(x0, height, amp, wavelength, phase) {
    var d = "";
    for (var y = -20; y <= height + 20; y += 6) {
      var x = x0 + amp * Math.sin((2 * Math.PI * y) / wavelength + phase);
      d += (d ? " L" : "M") + x.toFixed(1) + " " + y;
    }
    return d;
  }

  function drawBackground() {
    var svg = document.getElementById("bg");
    var w = window.innerWidth;
    var h = window.innerHeight;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var targetCol = w < 600 ? 58 : 78;
    var cols = Math.max(4, Math.round(w / targetCol));
    var colW = w / cols;
    var fontSize = Math.min(40, colW * 0.52);
    var rowH = fontSize * 1.45;
    var rows = Math.ceil(h / rowH) + 1;

    for (var c = 0; c < cols; c++) {
      var cx = colW * (c + 0.5);
      var symbols = columnSymbols(rows);
      var offset = rand(0, rowH); // колоните да не са подравнени по редове

      for (var r = 0; r < rows; r++) {
        var cy = r * rowH + offset;
        var angle = rand(-22, 22);
        var t = el("text", {
          x: cx.toFixed(1),
          y: cy.toFixed(1),
          "class": "sym",
          "font-size": fontSize.toFixed(1),
          transform: "rotate(" + angle.toFixed(1) + " " + cx.toFixed(1) + " " + cy.toFixed(1) + ")"
        });
        t.textContent = symbols[r];
        svg.appendChild(t);
      }

      if (c > 0) {
        svg.appendChild(el("path", {
          "class": "wave",
          d: wavePath(colW * c, h, Math.min(7, colW * 0.09), rand(110, 150), rand(0, Math.PI * 2))
        }));
      }
    }
  }

  /* ================= Балонче ================= */

  function starburstPath(cx, cy, rx, ry, spikes, rnd) {
    var pts = [];
    var n = spikes * 2;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.12 - Math.PI / 2;
      var outer = i % 2 === 0;
      var k = outer ? 1 + (rnd() - 0.4) * 0.16 : 0.8 + (rnd() - 0.5) * 0.06;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    // Вдлъбнатините между лъчите са леко заоблени, както при комиксовите балончета.
    var d = "";
    for (var j = 0; j < n; j++) {
      var p = pts[j];
      if (j === 0) { d += "M" + p[0].toFixed(1) + " " + p[1].toFixed(1); continue; }
      if (j % 2 === 1) {
        var prev = pts[j - 1];
        var next = pts[(j + 1) % n];
        var qx = p[0] + (cx - p[0]) * 0.04;
        var qy = p[1] + (cy - p[1]) * 0.04;
        var mx1 = (prev[0] + p[0]) / 2, my1 = (prev[1] + p[1]) / 2;
        var mx2 = (p[0] + next[0]) / 2, my2 = (p[1] + next[1]) / 2;
        d += " L" + mx1.toFixed(1) + " " + my1.toFixed(1) +
             " Q" + qx.toFixed(1) + " " + qy.toFixed(1) + " " + mx2.toFixed(1) + " " + my2.toFixed(1);
      } else {
        d += " L" + p[0].toFixed(1) + " " + p[1].toFixed(1);
      }
    }
    return d + " Z";
  }

  function drawBubble() {
    var rnd = seeded(20251213);
    var d = starburstPath(300, 252, 292, 238, 17, rnd);
    document.getElementById("bubble-shape").setAttribute("d", d);

    var shadow = document.getElementById("bubble-shadow");
    shadow.setAttribute("d", d);
    shadow.setAttribute("transform", "translate(7 9)");

    // Растерни (халфтон) точки отдолу, които стават по-големи надолу.
    var dots = document.getElementById("bubble-dots");
    var step = 17;
    for (var y = 300; y <= 520; y += step) {
      var shift = (Math.round(y / step) % 2) * step / 2;
      for (var x = 60; x <= 540; x += step) {
        var px = x + shift;
        var ex = (px - 300) / 250;
        var ey = (y - 400) / 125;
        var dist = ex * ex + ey * ey;
        if (dist > 1) continue;
        var r = 2 + 4.2 * ((y - 300) / 220) * (1 - dist * 0.6);
        dots.appendChild(el("circle", { cx: px, cy: y, r: r.toFixed(2) }));
      }
    }
  }

  /* ================= Старт ================= */

  drawBubble();
  drawBackground();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawBackground, 150);
  });
})();
