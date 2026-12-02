/* Общи неща за менюто и игрите:
   - емблема „Ади и Лъчи“ долу вляво – натискане пуска заря на целия екран;
   - ✕ на всеки прозорец, който няма (напр. „Браво!“ или „Започваме всичко отначало?“). */
(function () {
  "use strict";

  /* ---------- Емблема ---------- */

  function starburst(cx, cy, rx, ry, spikes) {
    var d = "", n = spikes * 2;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * Math.PI / spikes, k = i % 2 ? 0.8 : 1;
      d += (i ? " L" : "M") + (cx + Math.cos(a) * rx * k).toFixed(1) + " " + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    return d + " Z";
  }

  function addEmblem() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "emblem";
    b.setAttribute("aria-label", "Ади и Лъчи – заря!");
    var p = starburst(60, 50, 57, 47, 14);
    b.innerHTML = '<svg viewBox="0 0 120 100" aria-hidden="true">' +
      '<path d="' + p + '" fill="#111" transform="translate(4 5)"/>' +
      '<path d="' + p + '" fill="#fff3a3" stroke="#111" stroke-width="5" stroke-linejoin="miter"/>' +
      '<g transform="rotate(-7 60 50)" font-family="Nunito, Arial, sans-serif" font-weight="900" text-anchor="middle">' +
      '<text x="60" y="48" font-size="19"><tspan fill="#d6246e">Ади</tspan> <tspan fill="#111" font-size="15">и</tspan></text>' +
      '<text x="60" y="68" font-size="19" fill="#1f5fc0">Лъчи</text></g></svg>';
    b.addEventListener("click", fireworks);
    document.body.appendChild(b);
  }

  /* ---------- Заря ---------- */

  var COLORS = ["#ff4f6d", "#ffd23f", "#3a8dff", "#3cb54a", "#ff9a3c", "#a77bf3", "#ff6fae", "#2ec4b6", "#ffffff"];
  var running = false;

  function fireworks() {
    if (running) return;
    running = true;
    var c = document.createElement("canvas");
    c.className = "fireworks";
    document.body.appendChild(c);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    var ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);

    var rockets = [], sparks = [], t0 = performance.now(), launched = 0, TOTAL = 9;
    function launch() {
      var x = W * (0.15 + Math.random() * 0.7);
      rockets.push({ x: x, y: H, vx: (Math.random() - 0.5) * 1.5, vy: -(H * 0.016 + Math.random() * H * 0.006),
                     top: H * (0.15 + Math.random() * 0.35), color: COLORS[Math.floor(Math.random() * (COLORS.length - 1))] });
      launched++;
    }
    function explode(r) {
      var n = 80, big = Math.min(W, H) * (0.009 + Math.random() * 0.004);
      var c2 = COLORS[Math.floor(Math.random() * COLORS.length)];
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, sp = big * (0.6 + Math.random() * 0.6);
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color: i % 3 ? r.color : c2 });
      }
      if (window.Sounds && Sounds.boom) Sounds.boom();
    }

    function frame(now) {
      var el = now - t0;
      if (launched < TOTAL && el > launched * 280) launch();
      // следи: старото избледнява постепенно
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      rockets = rockets.filter(function (r) {
        r.x += r.vx; r.y += r.vy; r.vy *= 0.985;
        ctx.fillStyle = "#fff3a3";
        ctx.beginPath(); ctx.arc(r.x, r.y, 4.5, 0, Math.PI * 2); ctx.fill();
        if (r.y <= r.top || r.vy > -1) { explode(r); return false; }
        return true;
      });
      sparks = sparks.filter(function (s) {
        s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.vx *= 0.98; s.vy *= 0.98; s.life -= 0.012;
        if (s.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, 4.2 * Math.max(0.5, s.life), 0, Math.PI * 2); ctx.fill();
        return true;
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      if (launched < TOTAL || rockets.length || sparks.length) requestAnimationFrame(frame);
      else { c.classList.add("done"); setTimeout(function () { c.remove(); running = false; }, 500); }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- ✕ на всеки прозорец ---------- */

  function addCloseButtons() {
    document.querySelectorAll(".overlay .overlay-card").forEach(function (card) {
      if (card.querySelector(".close-btn")) return;
      var ov = card.parentNode;
      var x = document.createElement("button");
      x.type = "button";
      x.className = "close-btn";
      x.setAttribute("aria-label", "Затвори");
      x.textContent = "✕";
      x.addEventListener("click", function () {
        ov.hidden = true;
        // след „Браво!“ – изборът на ниво, за да не остане празен екран
        if (ov.id === "finish") { var lv = document.getElementById("finish-levels"); if (lv) lv.click(); }
      });
      card.insertBefore(x, card.firstChild);
    });
  }

  function init() {
    // в игрите (изправено) емблемата е горе в средата – вж. hud.css
    if (document.querySelector(".topbar")) document.documentElement.classList.add("game-page");
    addEmblem();
    addCloseButtons();
    placeEmblem();
    window.addEventListener("resize", placeEmblem);
    if (window.ResizeObserver) {
      var card = document.querySelector(".card");
      if (card) new ResizeObserver(placeEmblem).observe(card);
    }
    setTimeout(placeEmblem, 400);
  }

  // В игрите (изправено) емблемата е точно по средата между точките за напредък и картата.
  function placeEmblem() {
    var e = document.querySelector(".emblem"), dots = document.querySelector(".topbar .progress"), card = document.querySelector(".card");
    if (!e || !dots || !card) return;
    if (innerWidth / innerHeight >= 1.2) { e.style.top = ""; e.style.left = ""; return; }
    var a = dots.getBoundingClientRect().bottom, b = card.getBoundingClientRect().top, h = e.offsetHeight;
    var c = card.getBoundingClientRect();
    e.style.top = Math.round((a + b) / 2 - h / 2) + "px";
    e.style.left = Math.round(c.left + c.width / 2) + "px";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.Fx = { fireworks: fireworks };
})();
