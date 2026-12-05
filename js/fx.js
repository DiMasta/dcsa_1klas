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

  /* Силата на зарята идва от съкровището: звездите + цената на диамантите.
     0 → малка заря с 3 ракети; около 400 и повече → огромна заря с финал. */
  function power() {
    var w = 0;
    try { if (window.Rewards && Rewards.wealth) w = Rewards.wealth(); } catch (e) { /* няма значение */ }
    return { w: w, p: Math.min(1, Math.sqrt(w / 400)) };
  }
  // цветовете на ракетите – от диамантите в съкровището (иначе – всички)
  function gemColors() {
    try {
      var d = Rewards.totals().diamonds;
      d = d.filter(function (c, i) { return /^#/.test(c) && d.indexOf(c) === i; });
      if (d.length) return d.concat(["#ffd23f", "#ffffff"]);
    } catch (e) { /* няма значение */ }
    return COLORS;
  }
  var TITLES = ["Заря", "Голяма заря!", "Мега заря!", "Супер мега заря!!!"];

  function fireworks() {
    if (running) return;
    running = true;
    var pw = power(), p = pw.p, pal = gemColors();
    var c = document.createElement("canvas");
    c.className = "fireworks";
    document.body.appendChild(c);
    var title = document.createElement("div");
    title.className = "fw-title";
    title.textContent = TITLES[Math.min(3, Math.floor(p * 4))];
    title.style.fontSize = "min(" + Math.round(24 + p * 22) + "px, " + (6 + p * 2.5).toFixed(1) + "vw)";
    document.body.appendChild(title);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = innerWidth, H = innerHeight, M = Math.min(W, H);
    c.width = W * dpr; c.height = H * dpr;
    var ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);

    var TOTAL = Math.round(3 + 33 * p);                 // ракети
    var GAP = 330 - 190 * p;                            // ms между тях
    var FINALE = p > 0.6 ? Math.round(6 + 14 * (p - 0.6) / 0.4) : 0;   // накрая – всички наведнъж
    var rockets = [], sparks = [], t0 = performance.now(), launched = 0, finaleDone = !FINALE, lastBoom = 0;
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function launch(xf) {
      var x = W * (xf !== undefined ? xf : 0.12 + Math.random() * 0.76);
      rockets.push({ x: x, y: H, vx: (Math.random() - 0.5) * 1.5, vy: -(H * 0.016 + Math.random() * H * 0.006),
                     top: H * (0.12 + Math.random() * 0.38), color: pick(pal) });
    }
    function boom() {
      var now = performance.now();
      if (now - lastBoom < 70) return;
      lastBoom = now;
      if (window.Sounds && Sounds.boom) Sounds.boom();
    }
    function spark(x, y, vx, vy, color, o) {
      if (sparks.length > 2600) return;
      sparks.push({ x: x, y: y, vx: vx, vy: vy, life: 1, color: color, fade: (o && o.fade) || 0.012,
                    r: (o && o.r) || 4.2, crackle: o && o.crackle, glitter: o && o.glitter });
    }
    // формата на избухването – колкото по-голямо съкровище, толкова повече видове
    function explode(r) {
      var sp = M * (0.006 + 0.009 * p + Math.random() * 0.004);
      var n = Math.round(50 + 90 * p), c2 = pick(pal), roll = Math.random();
      var kind = "ball";
      if (p > 0.25 && roll < 0.25) kind = "ring";
      else if (p > 0.4 && roll < 0.42) kind = "heart";
      else if (p > 0.5 && roll < 0.56) kind = "star";
      else if (p > 0.7 && roll < 0.7) kind = "willow";
      var i, a, k;
      for (i = 0; i < n; i++) {
        a = i / n * Math.PI * 2;
        var vx, vy, o = {};
        if (kind === "ring") { k = sp * 1.1; vx = Math.cos(a) * k; vy = Math.sin(a) * k; }
        else if (kind === "heart") {
          k = sp * 0.075;
          vx = 16 * Math.pow(Math.sin(a), 3) * k;
          vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k;
        } else if (kind === "star") {
          var t = (a * 5 / (2 * Math.PI)) % 1, rr = 0.55 + 0.45 * Math.abs(1 - 2 * t);
          vx = Math.cos(a - Math.PI / 2) * sp * rr * 1.2; vy = Math.sin(a - Math.PI / 2) * sp * rr * 1.2;
        } else if (kind === "willow") {
          k = sp * (0.5 + Math.random() * 0.6); vx = Math.cos(a) * k; vy = Math.sin(a) * k;
          o = { fade: 0.006, r: 3, glitter: true };
        } else { k = sp * (0.6 + Math.random() * 0.6); vx = Math.cos(a) * k; vy = Math.sin(a) * k; }
        // голямо съкровище – някои искри пукат още веднъж
        if (p > 0.45 && kind === "ball" && Math.random() < 0.12 * p) o.crackle = true;
        spark(r.x, r.y, vx, vy, kind === "willow" ? "#ffd23f" : (i % 3 ? r.color : c2), o);
      }
      // втори пръстен вътре при голямо съкровище
      if (p > 0.55 && kind !== "willow") {
        var m = Math.round(24 + 30 * p);
        for (i = 0; i < m; i++) { a = i / m * Math.PI * 2; spark(r.x, r.y, Math.cos(a) * sp * 0.45, Math.sin(a) * sp * 0.45, "#ffffff", { r: 3 }); }
      }
      boom();
    }

    function frame(now) {
      var el = now - t0;
      if (launched < TOTAL && el > launched * GAP) { launch(); launched++; }
      // финал: много ракети наведнъж, равномерно по ширината
      if (!finaleDone && launched >= TOTAL && el > TOTAL * GAP + 700) {
        for (var f = 0; f < FINALE; f++) launch(0.06 + 0.88 * (f + Math.random() * 0.5) / FINALE);
        finaleDone = true;
      }
      if (el > 1600) title.classList.add("out");
      // следи: старото избледнява постепенно
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      rockets = rockets.filter(function (r) {
        r.x += r.vx; r.y += r.vy; r.vy *= 0.985;
        ctx.fillStyle = "#fff3a3";
        ctx.beginPath(); ctx.arc(r.x, r.y, 3.5 + p * 2.5, 0, Math.PI * 2); ctx.fill();
        if (r.y <= r.top || r.vy > -1) { explode(r); return false; }
        return true;
      });
      var born = [];
      sparks = sparks.filter(function (s) {
        s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.vx *= 0.98; s.vy *= 0.98; s.life -= s.fade;
        if (s.crackle && s.life < 0.45) {
          s.crackle = false;
          for (var q = 0; q < 6; q++) { var a = Math.random() * Math.PI * 2; born.push([s.x, s.y, Math.cos(a) * 2.2, Math.sin(a) * 2.2]); }
          return false;
        }
        if (s.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, s.life) * (s.glitter && Math.random() < 0.3 ? 0.3 : 1);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * Math.max(0.5, s.life), 0, Math.PI * 2); ctx.fill();
        return true;
      });
      born.forEach(function (b) { spark(b[0], b[1], b[2], b[3], "#fff3a3", { r: 2.6, fade: 0.03 }); });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      if (launched < TOTAL || !finaleDone || rockets.length || sparks.length) requestAnimationFrame(frame);
      else { c.classList.add("done"); title.remove(); setTimeout(function () { c.remove(); running = false; }, 500); }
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
    // в менюто (изправено) емблемата също е горе в средата – вж. hud.css
    if (document.querySelector(".menu")) document.documentElement.classList.add("menu-page");
    addEmblem();
    addCloseButtons();
    layout();
    window.addEventListener("resize", layout);
    if (window.ResizeObserver) {
      var card = document.querySelector(".card, .menu");
      if (card) new ResizeObserver(layout).observe(card);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    setTimeout(layout, 400);
  }

  function layout() { fitCard(); placeEmblem(); }

  /* Нисък хоризонтален екран (легнал телефон): картата с играта се смалява и мести, така че
     да е изцяло между емблемата (вляво), съкровището (вдясно) и точките за напредък (горе).
     Така нищо не се застъпва и не излиза от екрана, каквато и да е играта. */
  var SHORT_LAND = window.matchMedia ? matchMedia("(min-aspect-ratio: 6/5) and (max-height: 560px)") : null;
  function fitCard() {
    var card = document.querySelector(".game .card");
    if (!card) return;
    card.style.setProperty("--fit", 1);
    card.style.setProperty("--fx", "0px");
    card.style.setProperty("--fy", "0px");
    if (!SHORT_LAND || !SHORT_LAND.matches) return;
    var r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var e = document.querySelector(".emblem"), pill = document.querySelector(".hud-stats"), dots = document.querySelector(".topbar .progress");
    var L = (e ? e.getBoundingClientRect().right : 70) + 6;
    var p = pill ? pill.getBoundingClientRect() : null;
    var R = (p && p.width && p.left > innerWidth * 0.6 ? p.left : innerWidth - 70) - 10;   // 10 – и сянката
    var T = (dots ? dots.getBoundingClientRect().bottom : 20) + 6;
    var B = innerHeight - 10;
    var s = Math.min(1, (R - L) / r.width, (B - T) / r.height);
    card.style.setProperty("--fit", s.toFixed(4));
    card.style.setProperty("--fx", Math.round((L + R) / 2 - (r.left + r.width / 2)) + "px");
    card.style.setProperty("--fy", Math.round((T + B) / 2 - (r.top + r.height / 2)) + "px");
  }

  // В игрите (изправено) емблемата е точно по средата между точките за напредък и картата.
  // Иначе (менюто, хоризонтално) – долу вляво, на една линия със средата на съкровището.
  function placeEmblem() {
    var e = document.querySelector(".emblem");
    if (!e) return;
    var dots = document.querySelector(".topbar .progress"), card = document.querySelector(".card");
    var emb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--emb")) || 62;
    e.style.width = e.style.height = e.style.top = e.style.left = e.style.bottom = "";
    if (dots && card && innerWidth / innerHeight < 1.2) {
      var a = dots.getBoundingClientRect().bottom, c = card.getBoundingClientRect(), b = c.top;
      // колкото място има между точките и картата – толкова по-голяма (в разумни граници)
      var h = Math.max(emb * 0.7, Math.min(b - a - 16, emb * 1.1));
      e.style.height = Math.round(h) + "px";
      e.style.width = Math.round(h / 0.84) + "px";
      e.style.top = Math.round((a + b) / 2 - h / 2) + "px";
      e.style.left = Math.round(c.left + c.width / 2) + "px";
      return;
    }
    // меню, изправено: горе в средата, между бутоните (🏠 🔄 … 🔊) и картите с игрите
    var first = document.querySelector(".menu .game-card");
    if (first && innerWidth / innerHeight < 1.2) {
      var top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hud-top")) || 12;
      var fb = first.getBoundingClientRect().top;
      var mh = Math.max(emb * 0.7, Math.min(fb - top - 10, emb * 1.1));
      e.style.height = Math.round(mh) + "px";
      e.style.width = Math.round(mh / 0.84) + "px";
      e.style.top = Math.round((top + fb) / 2 - mh / 2) + "px";
      return;
    }
    var pill = document.querySelector(".hud-stats");
    if (!pill) return;
    var p = pill.getBoundingClientRect();
    // съкровището е долу (а не в колоната вдясно) – емблемата застава на неговата средна линия
    if (p.height && p.bottom > innerHeight - 40 && p.left < innerWidth * 0.6) {
      e.style.bottom = "auto";
      e.style.top = Math.round(p.top + p.height / 2 - e.offsetHeight / 2) + "px";
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.Fx = { fireworks: fireworks, power: power, place: layout };
})();
