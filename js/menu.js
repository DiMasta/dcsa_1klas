/* Меню: нулиране на всички нива, звезди и диаманти (с потвърждение).
   Бутоните 🏠, 🔊 и „Съкровище“ са общи за всички екрани (rewards.js, sounds.js). */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  $("reset-all").addEventListener("click", function () { $("reset-dialog").hidden = false; });
  $("reset-no").addEventListener("click", function () { $("reset-dialog").hidden = true; });
  $("reset-yes").addEventListener("click", function () {
    Rewards.resetAll();
    $("reset-dialog").hidden = true;
  });
})();
