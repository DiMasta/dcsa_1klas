/* Меню: обща статистика (звезди и диаманти от всички игри), съкровище и нулиране на всичко. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  // Под всяка карта – съкровището от тази игра: ⭐ брой и събраните диаманти.
  var strips = [];
  document.querySelectorAll(".game-card").forEach(function (card) {
    var id = (card.getAttribute("href") || "").split(".html")[0];
    var slot = document.createElement("div");
    slot.className = "game-slot";
    card.parentNode.insertBefore(slot, card);
    slot.appendChild(card);
    var strip = document.createElement("div");
    strip.className = "game-treasure";
    slot.appendChild(strip);
    strips.push({ id: id, el: strip });
  });

  function renderStrips(t) {
    var MAX = 3;
    strips.forEach(function (s) {
      var g = (t.games || {})[s.id] || { stars: 0, diamonds: [] };
      var html = "";
      if (g.stars) html += '<span class="gt-stars">' + Rewards.star() + g.stars + "</span>";
      if (g.diamonds.length) {
        var max = g.stars >= 100 ? MAX - 1 : MAX;   // трицифрено число – един диамант по-малко
        html += '<span class="gt-gems">' + g.diamonds.slice(-max).map(function (c) { return Rewards.diamond(c); }).join("") +
          (g.diamonds.length > max ? '<b>+' + (g.diamonds.length - max) + "</b>" : "") + "</span>";
      }
      s.el.innerHTML = html;
      s.el.classList.toggle("empty", !html);
    });
  }

  function render() {
    var t = Rewards.totals();
    renderStrips(t);
    $("stat-star").innerHTML = Rewards.star();
    $("stat-gem").innerHTML = Rewards.diamond(t.diamonds.length ? t.diamonds[t.diamonds.length - 1] : "#3a8dff");
    $("stat-stars").textContent = t.stars;
    $("stat-gems").textContent = t.diamonds.length;
    // първият диамант е изненада – броячът се появява чак след него
    $("stat-gem-wrap").hidden = t.diamonds.length === 0;
  }

  function openTreasure() {
    var t = Rewards.totals();
    $("treasure-sum").innerHTML = '<span class="ts">' + Rewards.star() + t.stars + "</span>" +
      (t.diamonds.length ? '<span class="ts">' + Rewards.diamond(t.diamonds[t.diamonds.length - 1]) + t.diamonds.length + "</span>" : "");
    $("treasure-gems").innerHTML = t.diamonds.length
      ? t.diamonds.map(function (c) { return Rewards.diamond(c); }).join("")
      : '<p class="finish-text">Мини цяло ниво в някоя игра – там те чака изненада!</p>';
    $("treasure").hidden = false;
  }

  $("stats").addEventListener("click", openTreasure);
  $("reset-all").addEventListener("click", function () { $("reset-dialog").hidden = false; });
  $("reset-no").addEventListener("click", function () { $("reset-dialog").hidden = true; });
  $("reset-yes").addEventListener("click", function () {
    Rewards.resetAll();
    $("reset-dialog").hidden = true;
    render();
  });
  document.querySelectorAll("[data-close]").forEach(function (b) {
    b.addEventListener("click", function () { $(b.dataset.close).hidden = true; });
  });
  // При връщане назад към менюто – свежи числа
  window.addEventListener("pageshow", render);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });
  window.addEventListener("storage", render);
  render();
})();
