/* Общ фон за всички страници: колони с разбъркани цифри и знаци (или малки картинки
   по темата – Background.set([...])), разделени с вълнообразни линии.
   Очаква <svg id="bg" class="bg">. */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
                 "+", "−", "=", "<", ">"];

  function el(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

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
      var batch = shuffle(symbols.slice());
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

  function draw() {
    var svg = document.getElementById("bg");
    if (!svg) return;
    var w = window.innerWidth;
    var h = window.innerHeight;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.classList.toggle("pics", pictures);

    var targetCol = w < 600 ? 58 : 78;
    var cols = Math.max(4, Math.round(w / targetCol));
    var colW = w / cols;
    var fontSize = Math.min(40, colW * 0.52);
    var rowH = fontSize * 1.45;
    var rows = Math.ceil(h / rowH) + 1;

    for (var c = 0; c < cols; c++) {
      var cx = colW * (c + 0.5);
      var colSyms = columnSymbols(rows);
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
        t.textContent = colSyms[r];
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

  // По подразбиране – цифри и знаци; игрите могат да сложат малки картинки по темата.
  var symbols = DIGITS;
  var pictures = false;

  window.Background = {
    set: function (list) {
      symbols = list && list.length ? list : DIGITS;
      pictures = !!(list && list.length);
      draw();
    }
  };

  draw();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(draw, 150);
  });
})();
