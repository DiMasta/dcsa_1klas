/* Меню: обща статистика (звезди и диаманти от всички игри), съкровище и нулиране на всичко. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  function render() {
    var t = Rewards.totals();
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
