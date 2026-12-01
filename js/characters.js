/* Собствени герои, нарисувани като SVG (viewBox 0 0 100 100) в комиксов стил:
   черен контур и плътни цветове. Всеки герой в тема се различава по цвят и белег,
   за да се разпознава и на малките бутони. Добавят се като нови теми в Content. */
(function () {
  "use strict";

  var INK = "#1b1b1b";
  var S = ' stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

  function eye(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + INK + '"/>' +
      '<circle cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.35) + '" r="' + (r * 0.35) + '" fill="#fff"/>';
  }

  function bigEye(x, y, r, look) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"' + S + '/>' +
      eye(x + (look || 0), y + 1, r * 0.48);
  }

  /* ---------- Кученца ---------- */
  function puppy(o) {
    var out = "";
    if (o.ears === "up") {
      out += '<path d="M24 46 L22 14 L44 32 Z" fill="' + o.ear + '"' + S + '/>' +
             '<path d="M76 46 L78 14 L56 32 Z" fill="' + o.ear + '"' + S + '/>';
    } else {
      out += '<ellipse cx="22" cy="46" rx="11" ry="21" transform="rotate(18 22 46)" fill="' + o.ear + '"' + S + '/>' +
             '<ellipse cx="78" cy="46" rx="11" ry="21" transform="rotate(-18 78 46)" fill="' + o.ear + '"' + S + '/>';
    }
    if (o.hat) {
      out += '<path d="M40 30 L50 4 L60 30 Z" fill="' + o.hat + '"' + S + '/>' +
             '<circle cx="50" cy="5" r="4" fill="#fff"' + S + '/>';
    }
    out += '<ellipse cx="50" cy="56" rx="30" ry="28" fill="' + o.fur + '"' + S + '/>';
    if (o.spot) out += '<ellipse cx="38" cy="50" rx="10" ry="9" fill="' + o.spot + '"/>';
    out += '<ellipse cx="50" cy="67" rx="15" ry="11" fill="' + o.muzzle + '"' + S + '/>' +
           eye(38, 50, 4.5) + eye(62, 50, 4.5) +
           '<ellipse cx="50" cy="61" rx="5.5" ry="4" fill="' + INK + '"/>' +
           '<path d="M43 69 Q50 75 57 69" fill="none"' + S + '/>';
    if (o.tongue) out += '<path d="M47 72 Q50 82 53 72 Z" fill="#ff7aa2"' + S + '/>';
    if (o.bow) {
      out += '<path d="M60 26 L72 20 L72 34 Z M84 26 L72 20 L72 34 Z" fill="' + o.bow + '"' + S + '/>' +
             '<circle cx="72" cy="27" r="3.5" fill="' + o.bow + '"' + S + '/>';
    }
    if (o.collar) {
      out += '<path d="M30 80 Q50 90 70 80 L70 86 Q50 96 30 86 Z" fill="' + o.collar + '"' + S + '/>' +
             '<circle cx="50" cy="93" r="4.5" fill="#ffd23f"' + S + '/>';
    }
    return out;
  }

  var PUPPIES = [
    { fur: "#c68a4e", ear: "#7a4a22", muzzle: "#f2d7b0", tongue: true },
    { fur: "#f6e3bd", ear: "#d49a5a", muzzle: "#fff6e6", spot: "#b5773f", bow: "#ff5fa2" },
    { fur: "#b9c0ca", ear: "#6b7380", muzzle: "#e8ebf0", ears: "up", collar: "#2f7fe0" },
    { fur: "#ffffff", ear: "#2b2b2b", muzzle: "#f1f1f1", spot: "#2b2b2b", collar: "#e23b3b" },
    { fur: "#f4a259", ear: "#a65a1e", muzzle: "#ffe2c2", hat: "#7bd13b", tongue: true },
    { fur: "#4a4a4a", ear: "#262626", muzzle: "#f3f3f3", ears: "up", collar: "#3cb54a" }
  ];

  /* ---------- Котенца ---------- */
  function kitten(o) {
    var out =
      '<path d="M22 50 L24 12 L46 32 Z" fill="' + o.fur + '"' + S + '/>' +
      '<path d="M78 50 L76 12 L54 32 Z" fill="' + o.fur + '"' + S + '/>' +
      '<path d="M27 40 L28 22 L39 32 Z M73 40 L72 22 L61 32 Z" fill="#ffb3c7"/>' +
      '<ellipse cx="50" cy="58" rx="32" ry="27" fill="' + o.fur + '"' + S + '/>';
    if (o.patch) out += '<path d="M62 36 Q80 40 80 58 Q70 52 60 50 Z" fill="' + o.patch + '"/>';
    if (o.patch2) out += '<path d="M22 60 Q24 44 36 40 Q38 52 30 64 Z" fill="' + o.patch2 + '"/>';
    if (o.stripes) {
      out += '<path d="M42 33 L44 42 M50 31 L50 41 M58 33 L56 42" stroke="' + o.stripes + '" stroke-width="3.5" stroke-linecap="round"/>';
    }
    out += o.happy
      ? '<path d="M33 56 Q38 50 43 56 M57 56 Q62 50 67 56" fill="none"' + S + '/>'
      : '<ellipse cx="38" cy="55" rx="4.5" ry="6.5" fill="' + INK + '"/><circle cx="36.5" cy="52.5" r="1.6" fill="#fff"/>' +
        '<ellipse cx="62" cy="55" rx="4.5" ry="6.5" fill="' + INK + '"/><circle cx="60.5" cy="52.5" r="1.6" fill="#fff"/>';
    out += '<path d="M46.5 64 L53.5 64 L50 68 Z" fill="#ff7aa2"' + S + '/>' +
           '<path d="M42 71 Q46 75 50 70 Q54 75 58 71" fill="none"' + S + '/>' +
           '<path d="M14 62 L32 65 M14 71 L32 69 M86 62 L68 65 M86 71 L68 69" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>' +
           '<circle cx="31" cy="66" r="4" fill="#ffb3c7" opacity=".7"/><circle cx="69" cy="66" r="4" fill="#ffb3c7" opacity=".7"/>';
    if (o.crown) {
      out += '<path d="M36 34 L36 18 L43 26 L50 14 L57 26 L64 18 L64 34 Z" fill="#ffd23f"' + S + '/>';
    }
    if (o.bow) {
      out += '<path d="M14 30 L28 22 L28 38 Z M42 30 L28 22 L28 38 Z" fill="' + o.bow + '"' + S + '/>' +
             '<circle cx="28" cy="30" r="4" fill="' + o.bow + '"' + S + '/>';
    }
    if (o.flower) {
      out += '<g transform="translate(72 30)">' +
        '<circle cx="0" cy="-7" r="5" fill="' + o.flower + '"' + S + '/><circle cx="7" cy="0" r="5" fill="' + o.flower + '"' + S + '/>' +
        '<circle cx="0" cy="7" r="5" fill="' + o.flower + '"' + S + '/><circle cx="-7" cy="0" r="5" fill="' + o.flower + '"' + S + '/>' +
        '<circle cx="0" cy="0" r="4" fill="#ffd23f"' + S + '/></g>';
    }
    return out;
  }

  var KITTENS = [
    { fur: "#f5a04a", stripes: "#c0661c" },
    { fur: "#a9b1bd", happy: true },
    { fur: "#ffffff", bow: "#ff4f9a" },
    { fur: "#3d3d46", crown: true },
    { fur: "#ffffff", patch: "#f5a04a", patch2: "#3d3d46", happy: true },
    { fur: "#d9b8f5", flower: "#ff7ab8" }
  ];

  /* ---------- Чудовищенца ---------- */
  function monster(o) {
    var out = "";
    if (o.horns === 2) {
      out += '<path d="M28 34 L22 8 L42 26 Z M72 34 L78 8 L58 26 Z" fill="#fff4d6"' + S + '/>';
    } else if (o.horns === 1) {
      out += '<path d="M42 24 L50 2 L58 24 Z" fill="#fff4d6"' + S + '/>';
    }
    if (o.antennae) {
      out += '<path d="M38 28 L30 8 M62 28 L70 8" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
             '<circle cx="30" cy="8" r="5" fill="' + o.antennae + '"' + S + '/><circle cx="70" cy="8" r="5" fill="' + o.antennae + '"' + S + '/>';
    }
    out += o.shape === "square"
      ? '<rect x="16" y="22" width="68" height="70" rx="22" fill="' + o.body + '"' + S + '/>'
      : '<path d="M50 20 C78 20 88 44 86 66 C84 88 68 94 50 94 C32 94 16 88 14 66 C12 44 22 20 50 20 Z" fill="' + o.body + '"' + S + '/>';
    if (o.spots) {
      out += '<circle cx="26" cy="74" r="5" fill="' + o.spots + '"/><circle cx="76" cy="70" r="6" fill="' + o.spots + '"/>' +
             '<circle cx="70" cy="34" r="4" fill="' + o.spots + '"/>';
    }
    if (o.eyes === 1) out += bigEye(50, 46, 14, 2);
    else if (o.eyes === 3) out += bigEye(32, 48, 8, 1) + bigEye(50, 38, 9, 1) + bigEye(68, 48, 8, 1);
    else out += bigEye(37, 46, 10, 2) + bigEye(63, 46, 10, 2);
    if (o.mouth === "teeth") {
      out += '<path d="M30 68 Q50 86 70 68 Z" fill="#7a1f2b"' + S + '/>' +
             '<path d="M36 70 L40 77 L44 72 M56 72 L60 77 L64 70" fill="#fff" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (o.mouth === "zigzag") {
      out += '<path d="M30 72 L36 66 L42 72 L48 66 L54 72 L60 66 L66 72 L70 68" fill="none"' + S + '/>';
    } else if (o.mouth === "open") {
      out += '<ellipse cx="50" cy="72" rx="9" ry="7" fill="#7a1f2b"' + S + '/>';
    } else if (o.mouth === "tongue") {
      out += '<path d="M36 68 Q50 80 64 68" fill="none"' + S + '/>' +
             '<path d="M46 73 Q50 84 56 72 Z" fill="#ff7aa2"' + S + '/>';
    } else {
      out += '<path d="M34 68 Q50 82 66 68" fill="none"' + S + '/>';
    }
    return out;
  }

  var MONSTERS = [
    { body: "#7ed957", eyes: 2, spots: "#4fa83a", mouth: "teeth" },
    { body: "#a77bf3", eyes: 3, horns: 2, mouth: "open" },
    { body: "#ff9a3c", eyes: 2, horns: 2, mouth: "teeth", shape: "square" },
    { body: "#4fb3ff", eyes: 2, antennae: "#ffd23f", mouth: "open" },
    { body: "#ff8fc7", eyes: 2, spots: "#e0569b", mouth: "tongue" },
    { body: "#ffd23f", eyes: 1, horns: 1, mouth: "zigzag", shape: "square" }
  ];

  /* ---------- Роботчета ---------- */
  function robot(o) {
    var out = "";
    if (o.antennas === 2) {
      out += '<path d="M36 22 L30 6 M64 22 L70 6" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
             '<circle cx="30" cy="6" r="4.5" fill="' + o.light + '"' + S + '/><circle cx="70" cy="6" r="4.5" fill="' + o.light + '"' + S + '/>';
    } else {
      out += '<path d="M50 22 L50 8" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
             '<circle cx="50" cy="7" r="5.5" fill="' + o.light + '"' + S + '/>';
    }
    out += '<rect x="8" y="44" width="10" height="20" rx="3" fill="' + o.ear + '"' + S + '/>' +
           '<rect x="82" y="44" width="10" height="20" rx="3" fill="' + o.ear + '"' + S + '/>' +
           '<rect x="16" y="22" width="68" height="64" rx="14" fill="' + o.body + '"' + S + '/>' +
           '<rect x="24" y="30" width="52" height="40" rx="9" fill="#e9f6ff"' + S + '/>';
    if (o.eyes === "visor") {
      out += '<rect x="30" y="40" width="40" height="12" rx="6" fill="#28c9ff"' + S + '/>' +
             '<rect x="35" y="43" width="10" height="4" rx="2" fill="#fff"/>';
    } else if (o.eyes === "square") {
      out += '<rect x="32" y="38" width="12" height="12" rx="2" fill="' + INK + '"/>' +
             '<rect x="56" y="38" width="12" height="12" rx="2" fill="' + INK + '"/>';
    } else if (o.eyes === "one") {
      out += '<circle cx="50" cy="46" r="10" fill="#fff"' + S + '/><circle cx="50" cy="46" r="5" fill="#ff4f4f"/>';
    } else if (o.eyes === "big") {
      out += bigEye(38, 45, 8, 1) + bigEye(62, 45, 8, 1);
    } else {
      out += eye(38, 45, 5) + eye(62, 45, 5);
    }
    if (o.mouth === "grill") {
      out += '<rect x="36" y="58" width="28" height="8" rx="2" fill="#fff"' + S + '/>' +
             '<path d="M43 58 L43 66 M50 58 L50 66 M57 58 L57 66" stroke="' + INK + '" stroke-width="2"/>';
    } else if (o.mouth === "led") {
      out += '<path d="M38 59 Q50 68 62 59" fill="none" stroke="#2ecc71" stroke-width="4" stroke-linecap="round"/>';
    } else {
      out += '<path d="M40 60 Q50 66 60 60" fill="none"' + S + '/>';
    }
    out += '<circle cx="26" cy="78" r="3" fill="' + INK + '"/><circle cx="74" cy="78" r="3" fill="' + INK + '"/>';
    if (o.heart) {
      out += '<path d="M50 83 C44 77 40 80 42 76 C43 73 48 73 50 76 C52 73 57 73 58 76 C60 80 56 77 50 83 Z" fill="#ff4f6d"/>';
    }
    return out;
  }

  var ROBOTS = [
    { body: "#b9c3cf", ear: "#8592a3", light: "#ff4f4f", eyes: "dots" },
    { body: "#4f8dff", ear: "#2f5fbf", light: "#ffd23f", eyes: "visor", mouth: "led" },
    { body: "#ff5a4f", ear: "#b8322a", light: "#7ed957", eyes: "square", mouth: "grill", antennas: 2 },
    { body: "#ffd23f", ear: "#d1a20e", light: "#4fb3ff", eyes: "big" },
    { body: "#5fd16b", ear: "#2f9e3f", light: "#ff8fc7", eyes: "one", mouth: "grill" },
    { body: "#ff9a3c", ear: "#c4661b", light: "#a77bf3", eyes: "dots", mouth: "led", heart: true, antennas: 2 }
  ];

  /* ---------- Балони ---------- */
  // Всеки балон е с различен цвят и форма; връвчицата е обща.
  function balloon(o) {
    var c = o.color, out = "";
    var string = '<path d="M50 ' + o.knotY + ' Q44 ' + (o.knotY + 8) + ' 52 ' + (o.knotY + 14) +
      ' T48 98" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>';
    var knot = '<path d="M46 ' + (o.knotY + 4) + ' L50 ' + (o.knotY - 1) + ' L54 ' + (o.knotY + 4) + ' Z" fill="' + c + '"' + S + '/>';
    var body;
    if (o.shape === "heart") {
      body = '<path d="M50 78 C20 58 12 40 22 26 C32 13 46 18 50 30 C54 18 68 13 78 26 C88 40 80 58 50 78 Z" fill="' + c + '"' + S + '/>';
    } else if (o.shape === "star") {
      body = '<path d="M50 6 L60 30 L86 32 L66 49 L73 75 L50 61 L27 75 L34 49 L14 32 L40 30 Z" fill="' + c + '"' + S + '/>';
    } else if (o.shape === "long") {
      body = '<ellipse cx="50" cy="42" rx="17" ry="36" fill="' + c + '"' + S + '/>';
    } else {
      body = '<ellipse cx="50" cy="38" rx="28" ry="32" fill="' + c + '"' + S + '/>';
    }
    out += string + knot + body;
    if (o.dots) {
      out += '<circle cx="40" cy="30" r="4" fill="' + o.dots + '"/><circle cx="60" cy="26" r="4" fill="' + o.dots + '"/>' +
             '<circle cx="54" cy="46" r="4" fill="' + o.dots + '"/><circle cx="36" cy="50" r="4" fill="' + o.dots + '"/>' +
             '<circle cx="66" cy="50" r="3.5" fill="' + o.dots + '"/>';
    }
    if (o.stripes) {
      out += '<path d="M28 28 Q50 40 72 28 M27 44 Q50 56 73 44" fill="none" stroke="' + o.stripes + '" stroke-width="6" stroke-linecap="round"/>';
    }
    if (o.face) {
      out += eye(41, 36, 3.5) + eye(59, 36, 3.5) + '<path d="M42 48 Q50 55 58 48" fill="none"' + S + '/>';
    }
    // отблясък
    var hx = o.shape === "long" ? 43 : o.shape === "heart" ? 30 : o.shape === "star" ? 42 : 36;
    var hy = o.shape === "long" ? 20 : o.shape === "heart" ? 30 : o.shape === "star" ? 30 : 20;
    out += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="4" ry="7" transform="rotate(25 ' + hx + ' ' + hy + ')" fill="#fff" opacity=".7"/>';
    return out;
  }

  var BALLOONS = [
    { color: "#e8333a", knotY: 70 },
    { color: "#ff6fae", shape: "heart", knotY: 78 },
    { color: "#ffd23f", shape: "star", knotY: 72 },
    { color: "#5fd16b", shape: "long", knotY: 78 },
    { color: "#3a8dff", dots: "#ffffff", knotY: 70 },
    { color: "#a77bf3", stripes: "#ffe066", knotY: 70 },
    { color: "#ff9a3c", face: true, knotY: 70 }
  ];

  /* ---------- Обличане: животно + аксесоар (за комбинациите в пирамидите) ---------- */
  function bunny() {
    return '<ellipse cx="38" cy="24" rx="8" ry="21" transform="rotate(-8 38 24)" fill="#ffffff"' + S + '/>' +
      '<ellipse cx="62" cy="24" rx="8" ry="21" transform="rotate(8 62 24)" fill="#ffffff"' + S + '/>' +
      '<ellipse cx="38" cy="26" rx="3.5" ry="14" transform="rotate(-8 38 26)" fill="#ffb3c7"/>' +
      '<ellipse cx="62" cy="26" rx="3.5" ry="14" transform="rotate(8 62 26)" fill="#ffb3c7"/>' +
      '<ellipse cx="50" cy="62" rx="28" ry="25" fill="#ffffff"' + S + '/>' +
      eye(40, 58, 4.5) + eye(60, 58, 4.5) +
      '<path d="M46.5 66 L53.5 66 L50 70 Z" fill="#ff7aa2"' + S + '/>' +
      '<path d="M42 73 Q46 77 50 72 Q54 77 58 73" fill="none"' + S + '/>' +
      '<rect x="47" y="74" width="6" height="6" rx="1" fill="#fff"' + S + '/>' +
      '<circle cx="31" cy="68" r="4" fill="#ffb3c7" opacity=".7"/><circle cx="69" cy="68" r="4" fill="#ffb3c7" opacity=".7"/>';
  }

  // Котки и кученца без аксесоари; anchor: къде са главата, очите и вратът.
  var ANIMALS = {
    bunny:  { draw: bunny, top: 38, eyeY: 58, eyeL: 40, eyeR: 60, neck: 86 },
    kitten: { draw: function () { return kitten({ fur: "#a9b1bd" }); }, top: 32, eyeY: 55, eyeL: 38, eyeR: 62, neck: 84 },
    puppy:  { draw: function () { return puppy({ fur: "#c68a4e", ear: "#7a4a22", muzzle: "#f2d7b0" }); }, top: 29, eyeY: 50, eyeL: 38, eyeR: 62, neck: 83 }
  };

  var ACCESSORIES = {
    scarf: { tone: "neutral", emoji: "🧣", draw: function (a) {
      var y = a.neck;
      return '<path d="M22 ' + (y - 6) + ' Q50 ' + (y + 6) + ' 78 ' + (y - 6) + ' L78 ' + (y + 3) + ' Q50 ' + (y + 15) + ' 22 ' + (y + 3) + ' Z" fill="#e8333a"' + S + '/>' +
        '<path d="M60 ' + (y + 4) + ' L70 ' + (y + 2) + ' L72 ' + Math.min(y + 15, 97) + ' L62 ' + Math.min(y + 16, 98) + ' Z" fill="#e8333a"' + S + '/>' +
        '<path d="M36 ' + (y + 1) + ' L36 ' + (y + 8) + ' M50 ' + (y + 3) + ' L50 ' + (y + 10) + ' M64 ' + (y + 1) + ' L64 ' + (y + 8) + '" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
    } },
    crown: { tone: "girl", emoji: "👑", draw: function (a) {
      var t = a.top;
      return '<path d="M36 ' + (t + 4) + ' L36 ' + (t - 14) + ' L43 ' + (t - 6) + ' L50 ' + (t - 18) + ' L57 ' + (t - 6) + ' L64 ' + (t - 14) + ' L64 ' + (t + 4) + ' Z" fill="#ffd23f"' + S + '/>' +
        '<circle cx="50" cy="' + (t - 2) + '" r="3" fill="#e8333a"/>';
    } },
    bow: { tone: "girl", emoji: "🎀", draw: function (a) {
      var t = a.top + 4;
      return '<path d="M16 ' + t + ' L30 ' + (t - 8) + ' L30 ' + (t + 8) + ' Z M44 ' + t + ' L30 ' + (t - 8) + ' L30 ' + (t + 8) + ' Z" fill="#ff4f9a"' + S + '/>' +
        '<circle cx="30" cy="' + t + '" r="4" fill="#ff4f9a"' + S + '/>';
    } },
    hat: { tone: "boy", emoji: "🎩", draw: function (a) {
      var t = a.top + 3;
      return '<rect x="30" y="' + (t - 4) + '" width="40" height="7" rx="3" fill="#2b2b2b"' + S + '/>' +
        '<rect x="37" y="' + (t - 26) + '" width="26" height="23" rx="3" fill="#2b2b2b"' + S + '/>' +
        '<rect x="37" y="' + (t - 10) + '" width="26" height="5" fill="#e8333a"/>';
    } },
    glasses: { tone: "boy", emoji: "👓", draw: function (a) {
      var y = a.eyeY;
      return '<circle cx="' + a.eyeL + '" cy="' + y + '" r="9" fill="#bfe3ff" fill-opacity=".45" stroke="' + INK + '" stroke-width="3"/>' +
        '<circle cx="' + a.eyeR + '" cy="' + y + '" r="9" fill="#bfe3ff" fill-opacity=".45" stroke="' + INK + '" stroke-width="3"/>' +
        '<path d="M' + (a.eyeL + 9) + ' ' + y + ' Q50 ' + (y - 4) + ' ' + (a.eyeR - 9) + ' ' + y + '" fill="none" stroke="' + INK + '" stroke-width="3"/>';
    } },
    flower: { tone: "girl", emoji: "🌸", draw: function (a) {
      var t = a.top + 6;
      return '<g transform="translate(70 ' + t + ')">' +
        '<circle cx="0" cy="-7" r="5" fill="#ff7ab8"' + S + '/><circle cx="7" cy="0" r="5" fill="#ff7ab8"' + S + '/>' +
        '<circle cx="0" cy="7" r="5" fill="#ff7ab8"' + S + '/><circle cx="-7" cy="0" r="5" fill="#ff7ab8"' + S + '/>' +
        '<circle cx="0" cy="0" r="4" fill="#ffd23f"' + S + '/></g>';
    } }
  };

  var DRESS = [];
  Object.keys(ANIMALS).forEach(function (an) {
    var A = ANIMALS[an];
    Content.registerSvg("plain-" + an, A.draw());
    Object.keys(ACCESSORIES).forEach(function (ac) {
      Content.registerSvg(an + "-" + ac, A.draw() + ACCESSORIES[ac].draw(A));
      DRESS.push({ a: "svg:plain-" + an, b: ACCESSORIES[ac].emoji, top: "svg:" + an + "-" + ac, tone: ACCESSORIES[ac].tone });
    });
  });

  /* ---------- Цветове: два цвята → предмет с тези цветове ---------- */
  var COLORS = ["#e8333a", "#3cb54a", "#3a8dff", "#ffd23f", "#a77bf3", "#ff9a3c", "#ff6fae"];

  var OBJECTS = {
    ornament: function (a, b) {
      return '<rect x="43" y="6" width="14" height="10" rx="2" fill="#c9a227"' + S + '/>' +
        '<path d="M46 6 Q50 -2 54 6" fill="none"' + S + '/>' +
        '<defs><clipPath id="co"><circle cx="50" cy="56" r="38"/></clipPath></defs>' +
        '<g clip-path="url(#co)"><rect x="0" y="0" width="100" height="100" fill="' + a + '"/>' +
        '<rect x="0" y="44" width="100" height="24" fill="' + b + '"/></g>' +
        '<circle cx="50" cy="56" r="38" fill="none"' + S + '/>' +
        '<ellipse cx="36" cy="38" rx="6" ry="9" transform="rotate(35 36 38)" fill="#fff" opacity=".6"/>';
    },
    egg: function (a, b) {
      return '<defs><clipPath id="ce"><path d="M50 6 C76 6 88 48 86 66 C84 86 68 96 50 96 C32 96 16 86 14 66 C12 48 24 6 50 6 Z"/></clipPath></defs>' +
        '<g clip-path="url(#ce)"><rect x="0" y="0" width="100" height="100" fill="' + a + '"/>' +
        '<path d="M0 52 L12 42 L24 52 L36 42 L48 52 L60 42 L72 52 L84 42 L100 52 L100 66 L84 56 L72 66 L60 56 L48 66 L36 56 L24 66 L12 56 L0 66 Z" fill="' + b + '"/></g>' +
        '<path d="M50 6 C76 6 88 48 86 66 C84 86 68 96 50 96 C32 96 16 86 14 66 C12 48 24 6 50 6 Z" fill="none"' + S + '/>';
    },
    ball: function (a, b) {
      return '<defs><clipPath id="cb"><circle cx="50" cy="50" r="42"/></clipPath></defs>' +
        '<g clip-path="url(#cb)"><rect x="0" y="0" width="100" height="100" fill="' + a + '"/>' +
        '<path d="M50 50 L50 0 L100 0 Z M50 50 L100 50 L100 100 Z M50 50 L50 100 L0 100 Z M50 50 L0 50 L0 0 Z" fill="' + b + '"/></g>' +
        '<circle cx="50" cy="50" r="42" fill="none"' + S + '/>' +
        '<circle cx="50" cy="50" r="7" fill="#fff"' + S + '/>';
    },
    umbrella: function (a, b) {
      return '<path d="M50 50 L50 86 Q50 94 42 92" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M8 52 Q10 12 50 10 Q90 12 92 52 Q82 44 71 52 Q60 44 50 52 Q40 44 29 52 Q18 44 8 52 Z" fill="' + a + '"' + S + '/>' +
        '<path d="M50 10 Q38 22 29 52 Q40 44 50 52 Z M50 10 Q62 22 71 52 Q82 44 92 52 Q90 12 50 10 Z" fill="' + b + '"' + S + '/>';
    },
    kite: function (a, b) {
      return '<path d="M50 90 Q56 94 52 98 M50 90 Q44 92 48 96" fill="none" stroke="' + INK + '" stroke-width="2"/>' +
        '<path d="M50 4 L82 40 L50 90 Z" fill="' + a + '"' + S + '/>' +
        '<path d="M50 4 L18 40 L50 90 Z" fill="' + b + '"' + S + '/>' +
        '<path d="M18 40 L82 40" stroke="' + INK + '" stroke-width="3"/>';
    }
  };

  // Предметът с цветове a и b; рисува се при нужда (id съдържа цветовете).
  function colorObject(obj, a, b) {
    var id = obj + "-" + a.slice(1) + "-" + b.slice(1);
    Content.registerSvg(id, OBJECTS[obj](a, b).replace(/id="c(\w)"/g, 'id="c$1-' + id + '"').replace(/url\(#c(\w)\)/g, "url(#c$1-" + id + ")"));
    return "svg:" + id;
  }

  /* ---------- Предмети: две неща правят трето ---------- */
  // [съставка, съставка, резултат, вид: girl / boy / neutral – за цвета на фона]
  var THINGS = [
    ["🪜", "🚚", "🚒", "boy"], ["☁️", "💧", "🌧️", "neutral"], ["☀️", "🌧️", "🌈", "girl"], ["❄️", "🥕", "⛄", "neutral"],
    ["🐝", "🌸", "🍯", "girl"], ["🍅", "🧀", "🍕", "boy"], ["🌽", "🔥", "🍿", "boy"], ["🥛", "❄️", "🍦", "girl"],
    ["🍞", "🧀", "🥪", "neutral"], ["🔑", "🔒", "🔓", "boy"], ["✏️", "📄", "📝", "neutral"], ["🌱", "💧", "🌻", "girl"],
    ["☁️", "⚡", "⛈️", "boy"], ["🏠", "🌲", "🏡", "girl"], ["🎂", "🎈", "🥳", "girl"], ["☀️", "☁️", "⛅", "neutral"]
  ];

  /* ---------- Стълбички: комбинации на няколко стъпки (за високите нива на пирамидите) ----------
     Всяка стъпка: (резултат от предишната) + (нещо ново) = следващ резултат.
     Футбол: цвят + цвят = топка → топка + дете = футболист → футболист + дете = отбор. */

  var SKIN = ["#f6d3b3", "#e8b98f", "#c68a5a"];
  var HAIR = ["#3b2a1a", "#8a5a2b", "#e0b24a", "#1b1b1b"];
  var SHIRT = ["#3a8dff", "#e8333a", "#3cb54a", "#ffd23f", "#a77bf3", "#ff6fae", "#ff9a3c"];

  function ballSvg(cx, cy, r, a, b) {
    var q = function (x1, y1, x2, y2) {
      return '<path d="M' + cx + " " + cy + " L" + x1 + " " + y1 + " A" + r + " " + r + " 0 0 1 " + x2 + " " + y2 + ' Z" fill="' + b + '"/>';
    };
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + a + '"/>' +
      q(cx, cy - r, cx + r, cy) + q(cx, cy + r, cx - r, cy) +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none"' + S + '/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.22) + '" fill="#fff"' + S + '/>';
  }

  // Дете (момче или момиче) в рамка 100×100
  function kid(o) {
    var out = "";
    if (o.girl) {
      out += '<circle cx="31" cy="26" r="8" fill="' + o.hair + '"' + S + '/><circle cx="69" cy="26" r="8" fill="' + o.hair + '"' + S + '/>';
    }
    out += '<rect x="40" y="76" width="8" height="18" rx="3" fill="#2b3a75"' + S + '/>' +
           '<rect x="52" y="76" width="8" height="18" rx="3" fill="#2b3a75"' + S + '/>' +
           '<path d="M36 52 L24 70 M64 52 L76 70" stroke="' + o.skin + '" stroke-width="7" stroke-linecap="round"/>' +
           '<path d="M36 52 L24 70 M64 52 L76 70" stroke="' + INK + '" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".25"/>' +
           (o.girl
             ? '<path d="M38 46 L62 46 L70 80 L30 80 Z" fill="' + o.shirt + '"' + S + '/>'
             : '<rect x="35" y="46" width="30" height="34" rx="7" fill="' + o.shirt + '"' + S + '/>') +
           '<circle cx="50" cy="30" r="16" fill="' + o.skin + '"' + S + '/>' +
           (o.girl
             ? '<path d="M34 28 Q36 12 50 12 Q64 12 66 28 Q58 20 50 20 Q42 20 34 28 Z" fill="' + o.hair + '"' + S + '/>' +
               '<circle cx="62" cy="15" r="4" fill="#ff6fae"' + S + '/>'
             : '<path d="M34 27 Q35 12 50 12 Q66 12 66 27 Q60 19 50 21 Q40 19 34 27 Z" fill="' + o.hair + '"' + S + '/>') +
           '<circle cx="44" cy="31" r="2.2" fill="' + INK + '"/><circle cx="56" cy="31" r="2.2" fill="' + INK + '"/>' +
           '<path d="M44 37 Q50 42 56 37" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>';
    return out;
  }

  function makeKid(girl, used) {
    for (var t = 0; t < 30; t++) {
      var o = { girl: girl, skin: SKIN[Math.floor(Math.random() * SKIN.length)],
                hair: HAIR[Math.floor(Math.random() * HAIR.length)], shirt: SHIRT[Math.floor(Math.random() * SHIRT.length)] };
      var id = (girl ? "g" : "b") + [o.skin, o.hair, o.shirt].join("").replace(/#/g, "");
      if (!used || used.indexOf(id) === -1) { o.id = id; return o; }
    }
    return null;
  }

  function reg(id, body) { Content.registerSvg(id, body); return "svg:" + id; }
  function kidItem(k) { return reg("kid-" + k.id, kid(k)); }
  function ballItem(a, b) { return reg("lball-" + a.slice(1) + b.slice(1), ballSvg(50, 50, 40, a, b)); }
  function playerItem(k, a, b) {
    return reg("player-" + k.id + a.slice(1) + b.slice(1),
      '<g transform="translate(-10 -2)">' + kid(k) + "</g>" + ballSvg(76, 80, 15, a, b));
  }
  function teamItem(k1, k2, a, b) {
    return reg("team-" + k1.id + k2.id + a.slice(1) + b.slice(1),
      '<g transform="translate(-4 14) scale(0.66)">' + kid(k1) + '</g><g transform="translate(38 14) scale(0.66)">' + kid(k2) + "</g>" +
      ballSvg(50, 84, 12, a, b));
  }

  // Футболна стълбичка. steps: 2 (до футболист) или 3 (до отбор).
  // rows: от върха надолу; във всеки ред [резултат, ново нещо]; най-долу [цвят, цвят].
  function footballLadder(steps, tone) {
    var cols = COLORS.slice().sort(function () { return Math.random() - .5; });
    var A = cols[0], B = cols[1];
    var g1 = tone === "girl" ? true : tone === "boy" ? false : Math.random() < .5;
    var k1 = makeKid(g1), k2 = makeKid(tone === "neutral" ? !g1 : g1, [k1.id]);
    var ball = ballItem(A, B), player = playerItem(k1, A, B);
    var levels = [["color:" + A, "color:" + B], [ball, kidItem(k1)], [player, kidItem(k2)], [teamItem(k1, k2, A, B)]];
    var rows = levels.slice(0, steps + 1).reverse();
    rows[0] = [rows[0][0]];
    if (steps === 2) rows[0] = [player];
    // грешни отговори за всяка позиция: [ред от долу, индекс]
    function alt(level, i) {
      var o = cols.slice(2), out = [];
      if (level === 0) return o.slice(0, 4).map(function (c) { return "color:" + c; });
      if (level === 1 && i === 0) return [ballItem(A, o[0]), ballItem(o[1], B), ballItem(o[2], o[3])];
      if (i === 1) {
        var other = makeKid(!g1, [k1.id, k2.id]), other2 = makeKid(g1, [k1.id, k2.id]);
        return [kidItem(other), kidItem(other2), ball];
      }
      if (level === 2) {
        var kx = makeKid(!g1, [k1.id]);
        return [playerItem(kx, A, B), playerItem(k1, o[0], o[1]), ballItem(A, B)];
      }
      var ky = makeKid(!g1, [k1.id, k2.id]);
      return [teamItem(k1, ky, A, B), teamItem(k1, k2, o[0], o[1]), player];
    }
    return { rows: rows, steps: steps, alt: alt, tone: tone };
  }

  // Стълбички с емоджи: [а, б, резултат1, ново, резултат2 (, ново, резултат3)]
  var EMOJI_LADDERS = [
    ["🥚", "🔥", "🍳", "🧑", "🧑‍🍳", "neutral"],
    ["🪜", "🚚", "🚒", "🧑", "🧑‍🚒", "boy"],
    ["🌱", "💧", "🌷", "🐝", "🍯", "girl"],
    ["☀️", "☁️", "⛅", "💧", "🌦️", "☀️", "🌈", "neutral"]
  ];
  function emojiLadder(steps) {
    var pool = EMOJI_LADDERS.filter(function (l) { return (l.length - 2) / 2 >= steps; });
    var L = pool[Math.floor(Math.random() * pool.length)];
    var levels = [[L[0], L[1]]];
    for (var s2 = 1; s2 <= steps; s2++) levels.push(s2 < steps ? [L[2 * s2], L[2 * s2 + 1]] : [L[2 * s2]]);
    var rows = levels.reverse();
    var all = [];
    EMOJI_LADDERS.forEach(function (x) { x.slice(0, -1).forEach(function (e) { if (all.indexOf(e) === -1) all.push(e); }); });
    function alt(level, i) {
      var mine = L.slice(0, -1);
      return all.filter(function (e) { return mine.indexOf(e) === -1; }).sort(function () { return Math.random() - .5; })
        .slice(0, 2).concat(mine.filter(function (e) { return e !== rows[rows.length - 1 - level][i]; }).slice(0, 2));
    }
    return { rows: rows, steps: steps, alt: alt, tone: L[L.length - 1] };
  }

  window.Ladders = { football: footballLadder, emoji: emojiLadder };

  window.Combos = {
    dress: DRESS,
    things: THINGS.map(function (t) { return { a: t[0], b: t[1], top: t[2], tone: t[3] }; }),
    colors: COLORS,
    objects: Object.keys(OBJECTS),
    colorObject: colorObject
  };

  /* ---------- Регистриране ---------- */
  function add(prefix, list, draw) {
    return list.map(function (o, i) {
      var id = prefix + (i + 1);
      Content.registerSvg(id, draw(o));
      return "svg:" + id;
    });
  }

  Content.addThemes([
    { id: "puppies",  name: "Кученца",     tone: "neutral", items: add("puppy", PUPPIES, puppy) },
    { id: "kittens",  name: "Котенца",     tone: "girl",    items: add("kitten", KITTENS, kitten) },
    { id: "monsters", name: "Чудовищенца", tone: "boy",     items: add("monster", MONSTERS, monster) },
    { id: "robots",   name: "Роботчета",   tone: "boy",     items: add("robot", ROBOTS, robot) },
    { id: "balloons", name: "Балони",      tone: "neutral", items: add("balloon", BALLOONS, balloon) }
  ]);
})();
