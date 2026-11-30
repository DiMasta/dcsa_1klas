/* Съдържание за игрите: теми с картинки, цифри, букви, знамена и общата звезда.
   Елемент от тема може да бъде:
     - емоджи, напр. "🍎";
     - "flag:bg" – знаме, нарисувано тук като SVG;
     - "svg:puppy1" – собствен герой, нарисуван в js/characters.js;
     - "img:img/pes-patrul/chase.png" – собствена картинка (файл в хранилището). */
window.Content = (function () {
  "use strict";

  /* tone определя цвета на фона: girl – розово, boy – синьо, neutral – зелено. */
  var THEMES = [
    { id: "fruits",     name: "Плодове",    tone: "neutral", items: ["🍎", "🍌", "🍓", "🍇", "🍐", "🍊", "🍉", "🍒", "🍋", "🍑"] },
    { id: "vegetables", name: "Зеленчуци",  tone: "neutral", items: ["🥕", "🥦", "🍅", "🥒", "🌽", "🧅", "🥔", "🍆", "🫑", "🧄"] },
    { id: "christmas",  name: "Коледа",     tone: "neutral", items: ["🎄", "🎅", "⛄", "🎁", "🔔", "⭐", "🦌", "🍪", "🧦", "❄️"] },
    { id: "easter",     name: "Великден",   tone: "neutral", items: ["🥚", "🐰", "🐣", "🌷", "🧺", "🌼", "🦋", "🐑"] },
    { id: "animals",    name: "Животни",    tone: "neutral", items: ["🐶", "🐱", "🦊", "🐸", "🐻", "🐼", "🦁", "🐵", "🐷", "🐮"] },
    { id: "flags",      name: "Знамена",    tone: "neutral", always: "flag:bg",
      items: ["flag:bg", "flag:de", "flag:fr", "flag:it", "flag:ro", "flag:nl", "flag:at", "flag:pl",
              "flag:ua", "flag:jp", "flag:se", "flag:dk", "flag:fi", "flag:ch", "flag:ee"] },
    { id: "toys",       name: "Играчки",    tone: "neutral", items: ["🚂", "🧸", "🪀", "🪁", "🎈", "🛴", "🚲", "🧩", "🎨", "🪅"] },
    { id: "flowers",    name: "Цветя",      tone: "neutral", items: ["🌸", "🌻", "🌷", "🌹", "🌼", "💐", "🌺"] },
    { id: "princesses", name: "Принцеси",   tone: "girl",    items: ["👸", "👑", "🏰", "🦄", "🧚", "💎", "🪄", "💍", "🌹"] },
    { id: "dolls",      name: "Кукли",      tone: "girl",    items: ["🪆", "👗", "🎀", "🧸", "👒", "👛", "👠", "💄"] },
    { id: "masha",      name: "Маша и Мечока", tone: "girl", items: ["👧", "🐻", "🍯", "🍓", "🌲", "🍄", "🐰", "🐺", "🐧"] },
    { id: "cars",       name: "Коли",       tone: "boy",     items: ["🚗", "🚕", "🚙", "🚌", "🏎️", "🚓", "🚑", "🚒", "🚜"] },
    { id: "football",   name: "Футбол",     tone: "boy",     items: ["⚽", "🥅", "👟", "🏆", "🧤", "🥇", "🎽", "🏟️", "📣"] },
    { id: "pawpatrol",  name: "Пес Патрул", tone: "boy",     items: ["🐶", "🚓", "🚒", "🚁", "🏗️", "🛟", "♻️", "🦴", "🐾"] },
    { id: "blaze",      name: "Пламъчко и машините", tone: "boy", items: ["🛻", "🔥", "🏁", "🏆", "⛽", "🔧", "🚚", "🚙", "⚡"] },
    { id: "bluey",      name: "Блуи",       tone: "neutral", items: ["🐕", "🏡", "🎈", "🎨", "🧸", "🪁", "🍦", "🛝", "🦴"] },
    { id: "barbapapa",  name: "Барбароните", tone: "neutral", items: ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "🟤", "⚫", "⚪"] }
  ];

  var NUMBERS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  // Главни букви без Й, Щ, Ъ и Ь, които лесно се бъркат или не стоят самостоятелно.
  var LETTERS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЮЯ".split("");

  /* ---------- Знамена (SVG, 30×20) ---------- */

  function hBands(colors) {
    var h = 20 / colors.length, out = "";
    colors.forEach(function (c, i) { out += '<rect x="0" y="' + (i * h) + '" width="30" height="' + (h + 0.05) + '" fill="' + c + '"/>'; });
    return out;
  }
  function vBands(colors) {
    var w = 30 / colors.length, out = "";
    colors.forEach(function (c, i) { out += '<rect x="' + (i * w) + '" y="0" width="' + (w + 0.05) + '" height="20" fill="' + c + '"/>'; });
    return out;
  }
  function nordic(bg, cross) {
    return '<rect width="30" height="20" fill="' + bg + '"/>' +
      '<rect x="8" y="0" width="5" height="20" fill="' + cross + '"/>' +
      '<rect x="0" y="7.5" width="30" height="5" fill="' + cross + '"/>';
  }

  var FLAGS = {
    bg: hBands(["#ffffff", "#00966e", "#d62612"]),
    de: hBands(["#000000", "#dd0000", "#ffce00"]),
    nl: hBands(["#ae1c28", "#ffffff", "#21468b"]),
    at: hBands(["#ed2939", "#ffffff", "#ed2939"]),
    ee: hBands(["#0072ce", "#000000", "#ffffff"]),
    pl: hBands(["#ffffff", "#dc143c"]),
    ua: hBands(["#0057b7", "#ffd700"]),
    fr: vBands(["#0055a4", "#ffffff", "#ef4135"]),
    it: vBands(["#009246", "#ffffff", "#ce2b37"]),
    ro: vBands(["#002b7f", "#fcd116", "#ce1126"]),
    jp: '<rect width="30" height="20" fill="#ffffff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    se: nordic("#006aa7", "#fecc02"),
    dk: nordic("#c8102e", "#ffffff"),
    fi: nordic("#ffffff", "#002f6c"),
    ch: '<rect width="30" height="20" fill="#da291c"/>' +
        '<rect x="13" y="4" width="4" height="12" fill="#ffffff"/><rect x="9" y="8" width="12" height="4" fill="#ffffff"/>'
  };

  function flagSvg(code) {
    return '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">' + (FLAGS[code] || "") +
      '<rect x="0.3" y="0.3" width="29.4" height="19.4" fill="none" stroke="#14286b" stroke-width="0.6"/></svg>';
  }

  /* Собствени герои (SVG), регистрирани от js/characters.js. */
  var SVGS = {};

  function registerSvg(id, body) {
    SVGS[id] = '<svg class="char" viewBox="0 0 100 100" aria-hidden="true">' + body + "</svg>";
  }

  function addThemes(list) {
    list.forEach(function (t) { THEMES.push(t); });
  }

  /* Шарени букви: всяка буква винаги е в един и същ цвят, за да не се бъркат с цифрите
     (З и 3, О и 0). Гласните са в топли цветове (червено, оранжево, розово),
     съгласните – в студени (синьо, зелено, лилаво), така в сричката МА двете се различават. */
  var VOWEL_COLORS = { "А": "#c0262d", "О": "#e0571b", "У": "#d6246e", "Е": "#b8338f", "И": "#c4501a",
                       "Ъ": "#c0262d", "Ю": "#d6246e", "Я": "#e0571b" };
  var CONS_COLORS = ["#1f5fc0", "#2f9e3f", "#8a3fd1", "#0f8a8a", "#3b4fd8"];
  var CONSONANTS_ORDER = "БВГДЖЗЙКЛМНПРСТФХЦЧШЩЬ";

  function letterColor(ch) {
    if (VOWEL_COLORS[ch]) return VOWEL_COLORS[ch];
    var i = CONSONANTS_ORDER.indexOf(ch);
    return i >= 0 ? CONS_COLORS[i % CONS_COLORS.length] : null;
  }

  function letters(el, text) {
    el.innerHTML = "";
    // Буквите са в обща обвивка, за да стоят на един ред в тухличката.
    var word = document.createElement("span");
    word.className = "ltrs";
    el.appendChild(word);
    text.split("").forEach(function (ch) {
      var sp = document.createElement("span");
      sp.className = "ltr";
      sp.textContent = ch;
      var col = letterColor(ch);
      if (col) sp.style.color = col;
      word.appendChild(sp);
    });
  }

  /* Слага елемент (емоджи, знаме, герой, картинка или букви) в даден HTML елемент. */
  function render(el, item) {
    if (/^[А-ЯЁ]+$/.test(item)) {
      letters(el, item);
    } else if (item.indexOf("svg:") === 0) {
      el.innerHTML = SVGS[item.slice(4)] || "";
    } else if (item.indexOf("flag:") === 0) {
      el.innerHTML = flagSvg(item.slice(5));
    } else if (item.indexOf("img:") === 0) {
      el.innerHTML = "";
      var img = document.createElement("img");
      img.className = "pic";
      img.src = item.slice(4);
      img.alt = "";
      el.appendChild(img);
    } else {
      el.textContent = item;
    }
  }

  /* Общата звезда за цялата игра (символът #star е описан в страницата). */
  function star(cls) {
    return '<svg class="star-icon' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<use href="#star"/></svg>';
  }

  return {
    THEMES: THEMES,
    NUMBERS: NUMBERS,
    LETTERS: LETTERS,
    render: render,
    letters: letters,
    star: star,
    registerSvg: registerSvg,
    addThemes: addThemes
  };
})();
