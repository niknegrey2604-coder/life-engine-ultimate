/* LIFE ENGINE: ULTIMATE — procedural SVG graphics. No external images. */
var GFX = (function () {
  var SKINS = ["#f3d2b5", "#e7b48a", "#d39a6a", "#a86d45", "#7c4e34", "#4e3024"];
  var HAIR_COLORS = {
    black: ["#1c1c1c", "#3a3a3a"],
    brown: ["#5a3416", "#8a5a32"],
    blonde: ["#e4c56a", "#f3e0a0"],
    red: ["#a33b18", "#d4653a"],
    auburn: ["#6e2c12", "#a34b28"],
    platinum: ["#d5dbe6", "#f4f7fb"],
    gray: ["#aeb4c0", "#e4e7ee"],
    blue: ["#2c3f86", "#5d74c9"]
  };
  var EYES = ["#3a2918", "#3d6eae", "#2d6a4f", "#6a4a2a", "#7d8794", "#1e4e8c"];
  var HAIR_STYLES = ["bald", "buzz", "short", "medium", "long", "curly", "afro", "bun", "mohawk", "ponytail"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function hash(s) {
    var h = 2166136261;
    var str = String(s);
    for (var i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      return a / 4294967296;
    };
  }

  function pick(rand, arr) {
    return arr[Math.floor(rand() * arr.length)];
  }

  function svg(w, h, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">' + body + "</svg>";
  }

  function uid() {
    return "g" + Math.floor(Math.random() * 1e9).toString(36) + Date.now().toString(36).slice(-4);
  }

  function bandOf(age) {
    if (age <= 3) return "baby";
    if (age <= 12) return "child";
    if (age <= 17) return "teen";
    if (age <= 35) return "young";
    if (age <= 59) return "mid";
    return "old";
  }

  function expressionOf(happiness, stress) {
    if (stress > 80 && happiness < 48) return "angry";
    if (happiness < 30) return "sad";
    if (stress > 88) return "shock";
    if (happiness > 66) return "happy";
    return "neutral";
  }

  function randomLook(seed, gender, age) {
    var rand = rng(typeof seed === "number" ? seed : hash(seed || "life"));
    var g = gender === "f" ? "f" : "m";
    var styles = HAIR_STYLES.slice();
    var style = pick(rand, g === "f"
      ? ["long", "medium", "curly", "bun", "ponytail", "short", "afro", "buzz"]
      : ["short", "buzz", "medium", "curly", "afro", "mohawk", "bald", "ponytail"]);
    if ((age || 0) > 68 && rand() < 0.45) style = "bald";
    var colors = ["black", "brown", "blonde", "red", "auburn", "platinum"];
    if (rand() < 0.06) colors.push("blue");
    return {
      seed: typeof seed === "number" ? seed : hash(seed || "life"),
      skin: Math.floor(rand() * SKINS.length),
      hairStyle: style,
      hairColor: pick(rand, colors),
      eye: Math.floor(rand() * EYES.length),
      face: pick(rand, ["round", "oval", "square", "heart"]),
      beard: g === "m" && (age || 20) > 18 && rand() < 0.35,
      glasses: rand() < 0.18,
      scar: rand() < 0.08,
      tattoo: rand() < 0.1,
      freckles: rand() < 0.22,
      brow: pick(rand, ["soft", "straight", "thick"])
    };
  }

  function hairPair(look, age) {
    var key = look.hairColor || "brown";
    if (age >= 78) key = "gray";
    else if (age >= 55 && key !== "blue") {
      if (age >= 68) key = "gray";
    }
    return HAIR_COLORS[key] || HAIR_COLORS.brown;
  }

  function avatar(opts) {
    var o = opts || {};
    var age = Math.max(0, o.age || 0);
    var look = o.look || randomLook(o.seed || 1, o.gender || "m", age);
    var band = bandOf(age);
    var expr = o.expression || expressionOf(o.happiness == null ? 60 : o.happiness, o.stress == null ? 20 : o.stress);
    var id = uid();
    var cx = 100;
    var R = { baby: 50, child: 44, teen: 40, young: 36, mid: 37, old: 38 }[band];
    var cy = { baby: 118, child: 110, teen: 106, young: 102, mid: 104, old: 108 }[band];
    var skin = SKINS[look.skin] || SKINS[0];
    var skinDeep = shade(skin, -28);
    var hair = hairPair(look, age);
    var eye = EYES[look.eye] || EYES[0];
    var outfit = o.outfit || (band === "baby" ? "baby" : band === "child" ? "kid" : "casual");
    var faceRx = look.face === "square" ? R * 0.96 : look.face === "heart" ? R * 0.9 : look.face === "round" ? R * 1.02 : R * 0.92;
    var faceRy = look.face === "round" ? R * 1.05 : look.face === "square" ? R * 0.98 : R;
    if (band === "baby") { faceRx = R * 1.05; faceRy = R * 1.08; }
    var grayStreak = age >= 55 && look.hairColor !== "gray";
    var beard = !!(look.beard && age >= 16 && band !== "baby" && band !== "child");
    var glasses = !!look.glasses && age > 5;
    var parts = [];
    parts.push(defs(id, skin, hair, outfit));
    parts.push('<defs><radialGradient id="' + id + '-bg" cx="50%" cy="30%" r="70%"><stop offset="0%" stop-color="' + glowFor(outfit) + '"/><stop offset="100%" stop-color="rgba(0,0,0,0)"/></radialGradient></defs>');
    parts.push('<circle cx="100" cy="120" r="96" fill="url(#' + id + '-bg)"/>');
    parts.push(hairBack(look.hairStyle, id, cx, cy, R, band));
    parts.push(body(outfit, band, cy, R, id, o));
    parts.push('<rect x="' + (cx - 8) + '" y="' + (cy + faceRy * 0.72) + '" width="16" height="20" rx="6" fill="' + skin + '"/>');
    parts.push(ear(cx - faceRx - 2, cy + 4, skin, band));
    parts.push(ear(cx + faceRx + 2, cy + 4, skin, band, true));
    parts.push('<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + faceRx + '" ry="' + faceRy + '" fill="url(#' + id + '-skin)"/>');
    if (look.freckles && age < 60) parts.push(freckles(cx, cy, R));
    if (band === "old") parts.push(wrinkles(cx, cy, R));
    parts.push(eyes(cx, cy, R, eye, expr, band, id));
    parts.push(brows(cx, cy, R, look.brow, expr, id));
    parts.push(nose(cx, cy, R, skinDeep, band));
    parts.push(mouth(cx, cy, R, expr, band));
    if (expr === "happy" && band !== "baby") parts.push('<ellipse cx="' + (cx - R * 0.55) + '" cy="' + (cy + R * 0.28) + '" rx="7" ry="4" fill="#e07a8a" opacity="0.35"/><ellipse cx="' + (cx + R * 0.55) + '" cy="' + (cy + R * 0.28) + '" rx="7" ry="4" fill="#e07a8a" opacity="0.35"/>');
    if (beard) parts.push(beardPath(cx, cy, faceRx, faceRy, id));
    parts.push(hairFront(look.hairStyle, id, cx, cy, R, band));
    if (grayStreak && look.hairStyle !== "bald") parts.push('<path d="M' + (cx - 8) + ' ' + (cy - R + 6) + ' q6 18 2 36" stroke="#f2f4f8" stroke-width="2" fill="none" opacity="0.85"/>');
    if (glasses) parts.push(glassesPath(cx, cy, R));
    if (look.scar) parts.push('<path d="M' + (cx + R * 0.25) + ' ' + (cy - 6) + ' l8 16" stroke="#9a4d5c" stroke-width="2" fill="none" stroke-linecap="round"/>');
    if (o.crown) parts.push(crown(cx, cy, R));
    if (o.chain) parts.push('<path d="M' + (cx - 28) + ' ' + (cy + R + 34) + ' q28 16 56 0" fill="none" stroke="#e7c56a" stroke-width="4"/><circle cx="' + cx + '" cy="' + (cy + R + 48) + '" r="5" fill="#e7c56a"/>');
    if (outfit === "coat") parts.push('<path d="M78 ' + (cy + R + 28) + ' h44 v8 h-18 v22 h-8 v-22 h-18z" fill="#dbeafe" stroke="#94a3b8" stroke-width="1"/><circle cx="100" cy="' + (cy + R + 36) + '" r="3" fill="#64748b"/>');
    if (look.tattoo && age > 16) parts.push('<path d="M' + (cx + 34) + ' ' + (cy + R + 46) + ' l6 -8 l6 8 l-6 3z" fill="#1f2937" opacity="0.8"/>');
    return svg(200, 260, parts.join(""));
  }

  function shade(hex, amt) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = Math.max(0, Math.min(255, parseInt(h.slice(0, 2), 16) + amt));
    var g = Math.max(0, Math.min(255, parseInt(h.slice(2, 4), 16) + amt));
    var b = Math.max(0, Math.min(255, parseInt(h.slice(4, 6), 16) + amt));
    return "#" + [r, g, b].map(function (v) { return v.toString(16).padStart(2, "0"); }).join("");
  }

  function glowFor(outfit) {
    var map = {
      prison: "#fb923c", coat: "#7dd3fc", jersey: "#34d399", hoodie: "#a78bfa",
      suit: "#38bdf8", blacksuit: "#fbbf24", royal: "#facc15", stage: "#f472b6",
      robe: "#c4b5fd", uniform: "#60a5fa", baby: "#fbcfe8", kid: "#86efac", casual: "#22d3ee"
    };
    return map[outfit] || "#22d3ee";
  }

  function defs(id, skin, hair) {
    return '<defs>' +
      '<linearGradient id="' + id + '-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + shade(skin, 24) + '"/><stop offset="100%" stop-color="' + shade(skin, -12) + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + hair[1] + '"/><stop offset="100%" stop-color="' + hair[0] + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.2"/><stop offset="100%" stop-color="#000000" stop-opacity="0.25"/></linearGradient>' +
      "</defs>";
  }

  function ear(x, y, skin, band, flip) {
    var rx = band === "baby" ? 8 : 6;
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (rx + 3) + '" fill="' + shade(skin, -10) + '"/>' +
      '<ellipse cx="' + (x + (flip ? -2 : 2)) + '" cy="' + y + '" rx="2" ry="4" fill="' + shade(skin, -25) + '" opacity="0.5"/>';
  }

  function hairBack(style, id, cx, cy, R) {
    var f = "url(#" + id + "-hair)";
    if (style === "bald" || style === "mohawk") return "";
    if (style === "buzz") return '<ellipse cx="' + cx + '" cy="' + (cy - 4) + '" rx="' + (R + 2) + '" ry="' + (R + 6) + '" fill="' + f + '"/>';
    if (style === "afro") return '<circle cx="' + cx + '" cy="' + (cy - 8) + '" r="' + (R + 18) + '" fill="' + f + '"/>';
    if (style === "curly") {
      var s = "";
      for (var i = 0; i < 9; i++) {
        var a = Math.PI + (i / 8) * Math.PI;
        s += '<circle cx="' + (cx + Math.cos(a) * (R + 4)) + '" cy="' + (cy - 8 + Math.sin(a) * (R * 0.85)) + '" r="' + (R * 0.42) + '" fill="' + f + '"/>';
      }
      return s;
    }
    if (style === "long" || style === "ponytail") {
      return '<path d="M' + (cx - R + 2) + " " + (cy - 6) + " C" + (cx - R - 16) + " " + (cy + 70) + "," + (cx - 20) + " " + (cy + 110) + "," + (cx - 16) + " " + (cy + 124) +
        " L" + (cx + 16) + " " + (cy + 124) + " C" + (cx + 20) + " " + (cy + 110) + "," + (cx + R + 16) + " " + (cy + 70) + "," + (cx + R - 2) + " " + (cy - 6) + ' Z" fill="' + f + '"/>';
    }
    if (style === "bun") {
      return '<ellipse cx="' + cx + '" cy="' + (cy - 6) + '" rx="' + (R + 4) + '" ry="' + (R + 8) + '" fill="' + f + '"/><circle cx="' + cx + '" cy="' + (cy - R - 8) + '" r="16" fill="' + f + '"/>';
    }
    return '<path d="M' + (cx - R - 2) + " " + (cy + 8) + " Q" + cx + " " + (cy - R - 28) + " " + (cx + R + 2) + " " + (cy + 8) + " Q" + cx + " " + (cy - 4) + " " + (cx - R - 2) + " " + (cy + 8) + '" fill="' + f + '"/>';
  }

  function hairFront(style, id, cx, cy, R) {
    var f = "url(#" + id + "-hair)";
    if (style === "bald") return '<path d="M' + (cx - R * 0.7) + " " + (cy - R * 0.7) + " Q" + cx + " " + (cy - R - 2) + " " + (cx + R * 0.55) + " " + (cy - R * 0.55) + '" fill="none" stroke="' + f + '" stroke-width="3" opacity="0.35"/>';
    if (style === "mohawk") return '<path d="M' + (cx - 10) + " " + (cy + 4) + " L" + cx + " " + (cy - R - 26) + " L" + (cx + 10) + " " + (cy + 4) + ' Z" fill="' + f + '"/>';
    if (style === "buzz" || style === "afro" || style === "curly") return "";
    if (style === "ponytail") return '<ellipse cx="' + (cx + R + 8) + '" cy="' + (cy + 10) + '" rx="8" ry="26" fill="' + f + '" transform="rotate(20 ' + (cx + R + 8) + ' ' + (cy + 10) + ')"/>';
    return '<path d="M' + (cx - R + 4) + " " + (cy - 8) + " Q" + cx + " " + (cy - 2) + " " + (cx + R - 4) + " " + (cy - 10) + " Q" + (cx + 10) + " " + (cy - R - 6) + " " + (cx - R + 6) + " " + (cy - R + 8) + ' Z" fill="' + f + '"/>';
  }

  function eyes(cx, cy, R, color, expr, band, id) {
    var y = cy - R * 0.08;
    var gap = R * 0.38;
    var w = band === "baby" ? 11 : 9;
    var h = expr === "shock" ? 12 : expr === "happy" ? 7 : 8;
    if (expr === "sad") h = 7;
    var left = eyeOne(cx - gap, y, w, h, color, expr, id);
    var right = eyeOne(cx + gap, y, w, h, color, expr, id);
    return left + right;
  }

  function eyeOne(x, y, w, h, color, expr) {
    var lid = expr === "happy" ? '<path d="M' + (x - w) + " " + y + " Q" + x + " " + (y + h) + " " + (x + w) + " " + y + '" fill="none" stroke="#1f2937" stroke-width="2.4" stroke-linecap="round"/>' : "";
    if (expr === "happy") {
      return '<path d="M' + (x - w) + " " + (y + 2) + " Q" + x + " " + (y + h + 2) + " " + (x + w) + " " + (y + 2) + '" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round"/>';
    }
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + h + '" fill="#fff"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (h * 0.62) + '" fill="' + color + '"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (h * 0.32) + '" fill="#0f172a"/>' +
      '<circle cx="' + (x + 2) + '" cy="' + (y - 2) + '" r="1.6" fill="#fff"/>' + lid;
  }

  function brows(cx, cy, R, brow, expr, id) {
    var y = cy - R * 0.38;
    var gap = R * 0.38;
    var col = "url(#" + id + "-hair)";
    var thick = brow === "thick" ? 3.4 : 2.4;
    function one(x, dir) {
      var lift = expr === "angry" ? dir * 8 : expr === "sad" ? -dir * 7 : expr === "shock" ? -6 : 0;
      return '<path d="M' + (x - 12) + " " + (y + lift) + " Q" + x + " " + (y - 8) + " " + (x + 12) + " " + (y - lift * 0.3) + '" fill="none" stroke="' + col + '" stroke-width="' + thick + '" stroke-linecap="round"/>';
    }
    return one(cx - gap, 1) + one(cx + gap, -1);
  }

  function nose(cx, cy, R, skinDeep, band) {
    var y = cy + R * 0.18;
    var s = band === "baby" ? 0.7 : 1;
    return '<path d="M' + cx + " " + (y - 8 * s) + " Q" + (cx + 7 * s) + " " + (y + 6 * s) + " " + cx + " " + (y + 8 * s) + " Q" + (cx - 7 * s) + " " + (y + 6 * s) + " " + cx + " " + (y - 2) + '" fill="none" stroke="' + skinDeep + '" stroke-width="2" stroke-linecap="round" opacity="0.7"/>';
  }

  function mouth(cx, cy, R, expr, band) {
    var y = cy + R * 0.48;
    var lip = band === "baby" ? "#e58b98" : "#c46374";
    if (expr === "happy") return '<path d="M' + (cx - 16) + " " + y + " Q" + cx + " " + (y + 18) + " " + (cx + 16) + " " + y + '" fill="none" stroke="' + lip + '" stroke-width="3" stroke-linecap="round"/><path d="M' + (cx - 10) + " " + (y + 2) + " Q" + cx + " " + (y + 12) + " " + (cx + 10) + " " + (y + 2) + '" fill="#fff" opacity="0.85"/>';
    if (expr === "sad") return '<path d="M' + (cx - 14) + " " + (y + 10) + " Q" + cx + " " + (y - 6) + " " + (cx + 14) + " " + (y + 10) + '" fill="none" stroke="' + lip + '" stroke-width="3" stroke-linecap="round"/>';
    if (expr === "angry") return '<path d="M' + (cx - 14) + " " + (y + 6) + " L" + (cx + 14) + " " + (y + 6) + '" stroke="' + lip + '" stroke-width="3" stroke-linecap="round"/>';
    if (expr === "shock") return '<ellipse cx="' + cx + '" cy="' + (y + 6) + '" rx="8" ry="10" fill="#7f1d1d"/><ellipse cx="' + cx + '" cy="' + (y + 8) + '" rx="4" ry="5" fill="#fda4af"/>';
    return '<path d="M' + (cx - 12) + " " + (y + 4) + " Q" + cx + " " + (y + 8) + " " + (cx + 12) + " " + (y + 4) + '" fill="none" stroke="' + lip + '" stroke-width="2.6" stroke-linecap="round"/>';
  }

  function freckles(cx, cy, R) {
    var dots = [[-18, 8], [-12, 14], [-22, 16], [16, 10], [22, 16], [12, 18]];
    return dots.map(function (d) {
      return '<circle cx="' + (cx + d[0]) + '" cy="' + (cy + R * 0.15 + d[1] * 0.3) + '" r="1.3" fill="#9a6b4f" opacity="0.55"/>';
    }).join("");
  }

  function wrinkles(cx, cy, R) {
    var y = cy - R * 0.55;
    return '<path d="M' + (cx - 16) + " " + y + ' q8 4 16 0" stroke="#8d6a58" stroke-width="1" fill="none" opacity="0.6"/>' +
      '<path d="M' + (cx + 4) + " " + (y + 6) + ' q8 4 16 0" stroke="#8d6a58" stroke-width="1" fill="none" opacity="0.5"/>' +
      '<path d="M' + (cx - 28) + " " + (cy - 4) + ' q6 2 10 6" stroke="#8d6a58" stroke-width="1" fill="none" opacity="0.45"/>' +
      '<path d="M' + (cx + 18) + " " + (cy - 4) + ' q-2 4 -10 6" stroke="#8d6a58" stroke-width="1" fill="none" opacity="0.45"/>';
  }

  function beardPath(cx, cy, rx, ry, id) {
    return '<path d="M' + (cx - rx * 0.72) + " " + (cy + ry * 0.2) + " Q" + cx + " " + (cy + ry + 18) + " " + (cx + rx * 0.72) + " " + (cy + ry * 0.2) + " Q" + cx + " " + (cy + ry * 0.15) + " " + (cx - rx * 0.72) + " " + (cy + ry * 0.2) + '" fill="url(#' + id + '-hair)" opacity="0.92"/>';
  }

  function glassesPath(cx, cy, R) {
    var y = cy - R * 0.05;
    var g = R * 0.36;
    return '<circle cx="' + (cx - g) + '" cy="' + y + '" r="12" fill="none" stroke="#0f172a" stroke-width="2.2"/>' +
      '<circle cx="' + (cx + g) + '" cy="' + y + '" r="12" fill="none" stroke="#0f172a" stroke-width="2.2"/>' +
      '<path d="M' + (cx - g + 12) + " " + y + " H" + (cx + g - 12) + '" stroke="#0f172a" stroke-width="2"/>';
  }

  function crown(cx, cy, R) {
    var y = cy - R - 8;
    return '<path d="M' + (cx - 28) + " " + (y + 16) + " L" + (cx - 22) + " " + y + " L" + (cx - 10) + " " + (y + 12) + " L" + cx + " " + (y - 10) + " L" + (cx + 10) + " " + (y + 12) + " L" + (cx + 22) + " " + y + " L" + (cx + 28) + " " + (y + 16) + ' Z" fill="#facc15" stroke="#b45309" stroke-width="1.5"/>' +
      '<circle cx="' + cx + '" cy="' + (y - 8) + '" r="2.5" fill="#ef4444"/>';
  }

  function body(outfit, band, cy, R, id) {
    var top = cy + R * 0.85;
    var colors = {
      casual: ["#334155", "#22d3ee"],
      kid: ["#0f766e", "#5eead4"],
      hoodie: ["#312e81", "#818cf8"],
      suit: ["#1e293b", "#38bdf8"],
      blacksuit: ["#111827", "#a78bfa"],
      coat: ["#f8fafc", "#38bdf8"],
      jersey: ["#064e3b", "#34d399"],
      prison: ["#c2410c", "#fdba74"],
      royal: ["#4c1d95", "#facc15"],
      stage: ["#831843", "#fb7185"],
      robe: ["#1e1b4b", "#c4b5fd"],
      uniform: ["#1e3a8a", "#93c5fd"],
      baby: ["#9d174d", "#fbcfe8"]
    };
    var pair = colors[outfit] || colors.casual;
    var shoulder = band === "baby" ? 46 : band === "child" ? 58 : 78;
    var d = '<path d="M' + (100 - shoulder) + " 250 L" + (100 - shoulder + 10) + " " + (top + 20) + " Q100 " + top + " " + (100 + shoulder - 10) + " " + (top + 20) + " L" + (100 + shoulder) + ' 250 Z" fill="' + pair[0] + '"/>';
    d += '<path d="M' + (100 - shoulder) + " 250 L" + (100 - shoulder + 10) + " " + (top + 20) + " Q100 " + (top + 10) + " " + (100 + shoulder - 10) + " " + (top + 20) + " L" + (100 + shoulder) + ' 250 Z" fill="url(#' + id + '-cloth)"/>';
    if (outfit === "suit" || outfit === "blacksuit" || outfit === "royal") {
      d += '<path d="M100 ' + (top + 18) + " L86 250 H96 L100 " + (top + 48) + ' L104 250 H114 Z" fill="' + pair[1] + '"/>';
      d += '<path d="M100 ' + (top + 22) + ' l-8 16 h16 z" fill="#f8fafc"/>';
    }
    if (outfit === "jersey") {
      d += '<text x="100" y="' + (top + 78) + '" text-anchor="middle" font-size="28" font-family="Segoe UI, sans-serif" fill="' + pair[1] + '" font-weight="700">10</text>';
    }
    if (outfit === "prison") {
      for (var i = 0; i < 6; i++) d += '<path d="M' + (40 + i * 18) + ' ' + (top + 30) + ' l14 80" stroke="#7c2d12" stroke-width="6" opacity="0.45"/>';
    }
    if (outfit === "hoodie") {
      d += '<path d="M70 ' + (top + 24) + " Q100 " + (top + 70) + " 130 " + (top + 24) + '" fill="none" stroke="' + pair[1] + '" stroke-width="3"/>';
    }
    if (outfit === "uniform") {
      d += '<circle cx="78" cy="' + (top + 42) + '" r="5" fill="#fbbf24"/><path d="M92 ' + (top + 36) + ' h28" stroke="#bfdbfe" stroke-width="3"/>';
    }
    if (outfit === "robe") {
      d += '<path d="M100 ' + (top + 24) + ' v90" stroke="#e9d5ff" stroke-width="3"/><rect x="70" y="' + (top + 18) + '" width="60" height="10" fill="#e9d5ff"/>';
    }
    if (outfit === "royal") {
      d += '<path d="M62 ' + (top + 36) + ' H138" stroke="#facc15" stroke-width="6"/><circle cx="100" cy="' + (top + 36) + '" r="4" fill="#b45309"/>';
    }
    if (outfit === "stage") {
      d += '<path d="M74 ' + (top + 40) + ' q26 20 52 0" fill="none" stroke="#fb7185" stroke-width="4"/>';
    }
    if (outfit === "baby") {
      d += '<circle cx="100" cy="' + (top + 48) + '" r="6" fill="#fbcfe8" stroke="#9d174d"/>';
    }
    return d;
  }

  var SCENES = {
    communal: { kind: "interior", wall: "#c4b5a5", floor: "#8a6a45", windows: 1, poor: true, lamp: "#fbbf24" },
    khrushchev: { kind: "city", night: false, blocks: [[20, 70, "#d6c4a8", 6], [90, 96, "#c9b79a", 5], [150, 80, "#b7a48c", 6]], trees: true },
    studio: { kind: "interior", wall: "#e7e5e4", floor: "#a8a29e", windows: 1, plant: true },
    flat: { kind: "city", blocks: [[24, 78, "#94a3b8", 8], [100, 60, "#64748b", 10], [160, 90, "#475569", 7]], trees: true },
    loft: { kind: "interior", wall: "#44403c", floor: "#292524", windows: 2, brick: true, plant: true },
    townhouse: { kind: "city", blocks: [[50, 88, "#b45309", 3, true], [120, 70, "#1e3a8a", 3, true]], trees: true },
    suburb: { kind: "city", blocks: [[40, 110, "#fca5a5", 2, true], [120, 100, "#93c5fd", 2, true]], trees: true, lawn: true },
    penthouse: { kind: "city", night: true, blocks: [[16, 40, "#0f172a", 12], [80, 24, "#1e293b", 16], [150, 50, "#111827", 11]], glow: true },
    villa: { kind: "villa" },
    mansion: { kind: "villa", grand: true },
    castle: { kind: "castle" },
    island: { kind: "island" },
    skyscraper: { kind: "city", night: true, blocks: [[70, 18, "#082f49", 18]], glow: true },
    office: { kind: "interior", wall: "#0f172a", floor: "#1e293b", windows: 3, screens: true },
    warehouse: { kind: "interior", wall: "#57534e", floor: "#44403c", crates: true },
    farm: { kind: "farm" },
    hotel: { kind: "city", night: true, blocks: [[60, 36, "#7c2d12", 9]], glow: true, sign: "HOTEL" },
    nightclub: { kind: "club" },
    clinic: { kind: "hospital" },
    garage: { kind: "interior", wall: "#52525b", floor: "#3f3f46", car: true },
    eco: { kind: "city", blocks: [[60, 90, "#166534", 3, true]], trees: true, lawn: true, solar: true },
    dubai: { kind: "city", night: true, blocks: [[40, 30, "#0ea5e9", 14], [110, 16, "#fbbf24", 18]], glow: true, desert: true },
    monaco: { kind: "coast" },
    hospital: { kind: "hospital" },
    prison: { kind: "prison" },
    exchange: { kind: "exchange" },
    stadium: { kind: "stadium" },
    university: { kind: "campus" },
    casino: { kind: "casino" },
    palace: { kind: "castle", palace: true },
    cafe: { kind: "cafe" },
    sedan: { kind: "car", body: "#1d4ed8", roof: "#0f172a" },
    rusty: { kind: "car", body: "#b45309", roof: "#7c2d12", rust: true },
    sport: { kind: "car", body: "#e11d48", roof: "#111827", low: true, spoiler: true },
    supercar: { kind: "car", body: "#facc15", roof: "#111827", low: true, spoiler: true, glow: true },
    moto: { kind: "moto" },
    limo: { kind: "car", body: "#111827", roof: "#020617", long: true },
    yacht: { kind: "yacht" },
    sail: { kind: "sail" },
    jet: { kind: "jet" },
    heli: { kind: "heli" },
    bike: { kind: "bike" },
    auction: { kind: "auction" },
    court: { kind: "court" },
    park: { kind: "park" },
    beach: { kind: "beach" },
    alps: { kind: "alps" },
    citynight: { kind: "city", night: true, blocks: [[20, 50, "#1e1b4b", 10], [90, 30, "#312e81", 13], [150, 60, "#0f172a", 9]], glow: true },
    wedding: { kind: "wedding" },
    babyroom: { kind: "interior", wall: "#fbcfe8", floor: "#fde68a", crib: true },
    lab: { kind: "lab" },
    stage: { kind: "stage" },
    dojo: { kind: "dojo" }
  };

  function scene(name) {
    var cfg = SCENES[name] || SCENES.flat;
    var id = uid();
    var skyA = cfg.night ? "#020617" : "#7dd3fc";
    var skyB = cfg.night ? "#312e81" : "#e0f2fe";
    if (cfg.kind === "beach" || cfg.kind === "island" || cfg.kind === "coast") { skyA = "#38bdf8"; skyB = "#fef3c7"; }
    if (cfg.kind === "alps") { skyA = "#bae6fd"; skyB = "#f8fafc"; }
    var bg = '<defs><linearGradient id="' + id + '-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + skyA + '"/><stop offset="100%" stop-color="' + skyB + '"/></linearGradient></defs>';
    bg += '<rect width="320" height="180" fill="url(#' + id + '-sky)"/>';
    if (cfg.night) bg += stars();
    bg += drawKind(cfg, id);
    return svg(320, 180, bg);
  }

  function stars() {
    var s = "";
    for (var i = 0; i < 18; i++) s += '<circle cx="' + ((i * 47) % 310 + 6) + '" cy="' + ((i * 29) % 70 + 6) + '" r="' + (i % 3 === 0 ? 1.6 : 1) + '" fill="#fff" opacity="0.8"/>';
    return s;
  }

  function drawKind(cfg, id) {
    if (cfg.kind === "city") return drawCity(cfg);
    if (cfg.kind === "interior") return drawInterior(cfg);
    if (cfg.kind === "car") return drawCar(cfg);
    if (cfg.kind === "villa") return drawVilla(cfg);
    if (cfg.kind === "castle") return drawCastle(cfg);
    if (cfg.kind === "island") return drawIsland();
    if (cfg.kind === "coast") return drawCoast();
    if (cfg.kind === "prison") return drawPrison();
    if (cfg.kind === "hospital") return drawHospital();
    if (cfg.kind === "exchange") return drawExchange();
    if (cfg.kind === "stadium") return drawStadium();
    if (cfg.kind === "campus") return drawCampus();
    if (cfg.kind === "casino") return drawCasino();
    if (cfg.kind === "cafe") return drawCafe();
    if (cfg.kind === "club") return drawClub();
    if (cfg.kind === "farm") return drawFarm();
    if (cfg.kind === "yacht") return drawYacht();
    if (cfg.kind === "sail") return drawSail();
    if (cfg.kind === "jet") return drawJet();
    if (cfg.kind === "heli") return drawHeli();
    if (cfg.kind === "moto") return drawMoto();
    if (cfg.kind === "bike") return drawBike();
    if (cfg.kind === "auction") return drawAuction();
    if (cfg.kind === "court") return drawCourt();
    if (cfg.kind === "park") return drawPark();
    if (cfg.kind === "beach") return drawBeach();
    if (cfg.kind === "alps") return drawAlps();
    if (cfg.kind === "wedding") return drawWedding();
    if (cfg.kind === "lab") return drawLab();
    if (cfg.kind === "stage") return drawStage();
    if (cfg.kind === "dojo") return drawDojo();
    return drawCity({ blocks: [[40, 80, "#64748b", 6]] });
  }

  function winGrid(x, y, w, h, floors, night) {
    var s = "";
    var rows = floors;
    var cols = Math.max(2, Math.floor(w / 14));
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var on = night ? ((r + c) % 3 !== 0) : true;
        s += '<rect x="' + (x + 4 + c * ((w - 8) / cols)) + '" y="' + (y + 6 + r * ((h - 10) / rows)) + '" width="6" height="8" rx="1" fill="' + (on ? (night ? "#fde68a" : "#bae6fd") : "#1e293b") + '" opacity="' + (on ? 0.95 : 0.4) + '"/>';
      }
    }
    return s;
  }

  function drawCity(cfg) {
    var ground = cfg.desert ? "#d6b48c" : cfg.lawn ? "#4ade80" : "#334155";
    var s = '<rect x="0" y="140" width="320" height="40" fill="' + ground + '"/>';
    if (!cfg.desert) s += '<rect x="0" y="150" width="320" height="8" fill="#1f2937"/>';
    (cfg.blocks || []).forEach(function (b) {
      var x = b[0], top = b[1], color = b[2], floors = b[3], peaked = b[4];
      var h = 140 - top;
      s += '<rect x="' + x + '" y="' + top + '" width="70" height="' + h + '" fill="' + color + '"/>';
      if (peaked) s += '<polygon points="' + x + "," + top + " " + (x + 35) + "," + (top - 18) + " " + (x + 70) + "," + top + '" fill="' + shade(color, -20) + '"/>';
      s += winGrid(x, peaked ? top : top, 70, h, Math.min(floors, 8), cfg.night);
    });
    if (cfg.glow) s += '<rect x="0" y="138" width="320" height="6" fill="#22d3ee" opacity="0.35"/>';
    if (cfg.trees) {
      s += tree(18, 140) + tree(250, 142) + tree(300, 144);
    }
    if (cfg.solar) s += '<rect x="78" y="78" width="34" height="8" fill="#1e3a8a" transform="rotate(-8 95 82)"/>';
    if (cfg.sign) s += '<rect x="74" y="28" width="78" height="16" rx="2" fill="#ef4444"/><text x="113" y="40" text-anchor="middle" font-size="10" fill="#fff" font-family="Segoe UI,sans-serif">' + esc(cfg.sign) + "</text>";
    s += '<rect x="40" y="156" width="26" height="10" rx="2" fill="#f43f5e"/><circle cx="46" cy="166" r="3" fill="#111"/><circle cx="60" cy="166" r="3" fill="#111"/>';
    return s;
  }

  function tree(x, y) {
    return '<rect x="' + (x + 6) + '" y="' + (y - 16) + '" width="4" height="16" fill="#78350f"/><circle cx="' + (x + 8) + '" cy="' + (y - 22) + '" r="12" fill="#166534"/>';
  }

  function drawInterior(cfg) {
    var s = '<rect width="320" height="180" fill="' + cfg.wall + '"/><rect y="120" width="320" height="60" fill="' + cfg.floor + '"/>';
    if (cfg.brick) {
      for (var r = 0; r < 6; r++) for (var c = 0; c < 10; c++) s += '<rect x="' + (c * 32 + (r % 2 ? 10 : 0)) + '" y="' + (r * 16) + '" width="30" height="14" fill="none" stroke="#292524" opacity="0.35"/>';
    }
    var n = cfg.windows || 1;
    for (var i = 0; i < n; i++) {
      var x = 36 + i * 90;
      s += '<rect x="' + x + '" y="28" width="54" height="40" fill="' + (cfg.screens ? "#22d3ee" : "#bae6fd") + '" stroke="#0f172a"/>';
      if (cfg.screens) s += '<path d="M' + (x + 6) + ' 58 L' + (x + 20) + ' 40 L' + (x + 30) + ' 50 L' + (x + 48) + ' 34" fill="none" stroke="#083344" stroke-width="2"/>';
      else s += '<path d="M' + (x + 27) + ' 28 v40 M' + x + ' 48 h54" stroke="#0f172a" opacity="0.4"/>';
    }
    if (cfg.poor) s += '<rect x="20" y="92" width="70" height="28" fill="#a16207"/><rect x="200" y="100" width="90" height="20" fill="#78716c"/>';
    if (cfg.plant) s += '<rect x="270" y="96" width="8" height="24" fill="#78350f"/><circle cx="274" cy="90" r="14" fill="#16a34a"/>';
    if (cfg.lamp) s += '<path d="M40 70 h30 l-6 16 h-18z" fill="' + cfg.lamp + '"/><rect x="52" y="86" width="4" height="20" fill="#444"/>';
    if (cfg.crates) s += '<rect x="40" y="90" width="40" height="30" fill="#b45309"/><rect x="90" y="100" width="50" height="20" fill="#92400e"/>';
    if (cfg.car) s += drawCar({ body: "#2563eb", roof: "#0f172a", mini: true });
    if (cfg.crib) s += '<rect x="110" y="88" width="90" height="40" rx="8" fill="#fff" stroke="#be185d"/><path d="M120 88 q35 -28 70 0" fill="none" stroke="#be185d" stroke-width="3"/>';
    s += '<rect x="0" y="118" width="320" height="4" fill="#000" opacity="0.15"/>';
    return s;
  }

  function drawCar(cfg) {
    var y = cfg.mini ? 130 : 108;
    var x = cfg.mini ? 70 : 36;
    var len = cfg.long ? 230 : cfg.low ? 210 : 200;
    var h = cfg.low ? 28 : 34;
    var s = "";
    if (!cfg.mini) {
      s += '<rect x="0" y="150" width="320" height="30" fill="#1f2937"/>';
      s += '<path d="M0 150 Q80 146 160 150 T320 150" fill="none" stroke="#94a3b8" stroke-dasharray="8 8"/>';
    }
    s += '<path d="M' + (x + 30) + " " + y + " L" + (x + 70) + " " + (y - 26) + " H" + (x + len - 70) + " L" + (x + len - 30) + " " + y + ' Z" fill="' + (cfg.roof || "#111") + '"/>';
    s += '<rect x="' + x + '" y="' + y + '" width="' + len + '" height="' + h + '" rx="10" fill="' + cfg.body + '"/>';
    s += '<rect x="' + (x + 62) + '" y="' + (y - 22) + '" width="46" height="20" fill="#7dd3fc" opacity="0.85"/>';
    s += '<rect x="' + (x + len - 110) + '" y="' + (y - 22) + '" width="46" height="20" fill="#7dd3fc" opacity="0.7"/>';
    if (cfg.spoiler) s += '<path d="M' + (x + len - 16) + " " + y + ' l18 -16 h10 l-6 16" fill="' + cfg.body + '"/>';
    if (cfg.rust) s += '<circle cx="' + (x + 40) + '" cy="' + (y + 16) + '" r="8" fill="#7c2d12" opacity="0.7"/><circle cx="' + (x + 120) + '" cy="' + (y + 10) + '" r="5" fill="#9a3412" opacity="0.6"/>';
    var wy = y + h;
    s += wheel(x + 48, wy) + wheel(x + len - 48, wy);
    if (cfg.glow) s += '<rect x="' + (x + 8) + '" y="' + (y + 10) + '" width="8" height="6" fill="#fef08a"/><rect x="' + (x + len - 16) + '" y="' + (y + 10) + '" width="8" height="6" fill="#ef4444"/>';
    return s;
  }

  function wheel(x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="16" fill="#111"/><circle cx="' + x + '" cy="' + y + '" r="7" fill="#9ca3af"/>';
  }

  function drawVilla(cfg) {
    var s = '<rect y="130" width="320" height="50" fill="#4ade80"/>';
    s += tree(20, 140) + tree(280, 138);
    s += '<rect x="70" y="70" width="180" height="70" fill="' + (cfg.grand ? "#f8fafc" : "#fef3c7") + '" stroke="#b45309"/>';
    s += '<polygon points="60,70 160,28 260,70" fill="#b45309"/>';
    s += '<rect x="145" y="100" width="28" height="40" fill="#7c2d12"/>';
    s += winGrid(80, 78, 50, 36, 2, false) + winGrid(190, 78, 50, 36, 2, false);
    s += '<rect x="40" y="108" width="28" height="32" fill="#0ea5e9" opacity="0.8"/><rect x="250" y="108" width="28" height="32" fill="#0ea5e9" opacity="0.8"/>';
    if (cfg.grand) s += '<rect x="150" y="48" width="20" height="18" fill="#fef3c7"/><path d="M146 48 h28 v-10 h-28z" fill="#b45309"/>';
    return s;
  }

  function drawCastle(cfg) {
    var wall = cfg.palace ? "#e7e5e4" : "#94a3b8";
    var s = '<rect y="145" width="320" height="35" fill="#65a30d"/>';
    s += '<rect x="40" y="78" width="240" height="70" fill="' + wall + '"/>';
    [40, 90, 200, 250].forEach(function (x) {
      s += '<rect x="' + x + '" y="48" width="36" height="100" fill="' + shade(wall, -15) + '"/>';
      s += '<rect x="' + x + '" y="40" width="8" height="12" fill="' + shade(wall, -25) + '"/><rect x="' + (x + 14) + '" y="40" width="8" height="12" fill="' + shade(wall, -25) + '"/><rect x="' + (x + 28) + '" y="40" width="8" height="12" fill="' + shade(wall, -25) + '"/>';
    });
    s += '<rect x="140" y="108" width="40" height="40" fill="#44403c"/><path d="M140 108 h40 v-16 h-40z" fill="#7f1d1d"/>';
    s += '<polygon points="150,20 160,8 170,20" fill="#facc15"/>';
    s += '<path d="M40 120 H280" stroke="#64748b" stroke-width="3"/>';
    return s;
  }

  function drawIsland() {
    var s = '<rect y="100" width="320" height="80" fill="#0ea5e9"/>';
    s += '<path d="M0 120 Q40 110 80 122 T160 118 T240 124 T320 116 V180 H0 Z" fill="#0284c7" opacity="0.7"/>';
    s += '<ellipse cx="170" cy="132" rx="70" ry="22" fill="#fde68a"/>';
    s += '<path d="M150 132 Q154 80 158 132" stroke="#166534" stroke-width="4" fill="none"/>';
    s += '<circle cx="164" cy="86" r="16" fill="#22c55e"/><circle cx="148" cy="96" r="12" fill="#16a34a"/>';
    s += '<rect x="196" y="112" width="22" height="14" fill="#f8fafc"/><polygon points="196,112 207,100 218,112" fill="#b91c1c"/>';
    s += '<path d="M40 150 q20 8 10 0" fill="none" stroke="#fff" opacity="0.6"/>';
    return s;
  }

  function drawCoast() {
    return drawIsland() + '<rect x="230" y="70" width="46" height="62" fill="#f8fafc"/><rect x="236" y="78" width="34" height="8" fill="#38bdf8"/>';
  }

  function drawPrison() {
    var s = '<rect width="320" height="180" fill="#94a3b8"/>';
    s += '<rect x="30" y="40" width="260" height="110" fill="#475569"/>';
    s += '<rect x="120" y="90" width="80" height="60" fill="#1f2937"/>';
    for (var i = 0; i < 7; i++) s += '<rect x="' + (128 + i * 10) + '" y="90" width="3" height="60" fill="#cbd5e1"/>';
    s += '<rect x="70" y="20" width="8" height="50" fill="#334155"/><rect x="240" y="20" width="8" height="50" fill="#334155"/>';
    s += '<path d="M60 24 H258" stroke="#e2e8f0" stroke-width="3"/><path d="M78 24 l8 10 l8 -10 l8 10 l8 -10" fill="none" stroke="#e2e8f0" stroke-width="2"/>';
    s += '<circle cx="40" cy="30" r="8" fill="#fbbf24"/><path d="M40 38 v70" stroke="#fbbf24" stroke-width="3"/>';
    return s;
  }

  function drawHospital() {
    var s = '<rect y="140" width="320" height="40" fill="#cbd5e1"/><rect x="50" y="36" width="220" height="110" fill="#f8fafc" stroke="#94a3b8"/>';
    s += '<rect x="140" y="48" width="40" height="40" fill="#ef4444"/><rect x="154" y="54" width="12" height="28" fill="#fff"/><rect x="146" y="62" width="28" height="12" fill="#fff"/>';
    s += winGrid(60, 100, 90, 40, 2, false) + winGrid(170, 100, 90, 40, 2, false);
    s += '<rect x="146" y="112" width="28" height="34" fill="#0ea5e9"/>';
    return s;
  }

  function drawExchange() {
    var s = '<rect width="320" height="180" fill="#082f49"/>';
    s += '<polyline points="20,120 60,100 90,110 130,70 170,90 210,40 250,60 300,30" fill="none" stroke="#22d3ee" stroke-width="3"/>';
    s += '<polyline points="20,140 70,130 110,150 160,100 220,120 300,80" fill="none" stroke="#a78bfa" stroke-width="2"/>';
    for (var i = 0; i < 5; i++) s += '<rect x="' + (24 + i * 58) + '" y="' + (150 - (i % 3) * 12) + '" width="40" height="8" fill="#0ea5e9" opacity="0.4"/>';
    s += '<text x="20" y="28" fill="#e2e8f0" font-size="14" font-family="Segoe UI,sans-serif">MARKET</text>';
    return s;
  }

  function drawStadium() {
    var s = '<ellipse cx="160" cy="110" rx="120" ry="50" fill="#166534"/><ellipse cx="160" cy="110" rx="90" ry="34" fill="#4ade80"/>';
    s += '<ellipse cx="160" cy="108" rx="130" ry="58" fill="none" stroke="#e5e7eb" stroke-width="14"/>';
    s += '<rect x="70" y="100" width="180" height="6" fill="#fff" opacity="0.8"/>';
    s += '<circle cx="160" cy="104" r="14" fill="none" stroke="#fff"/>';
    s += '<rect x="250" y="40" width="8" height="50" fill="#111"/><circle cx="254" cy="36" r="10" fill="#f8fafc"/>';
    return s;
  }

  function drawCampus() {
    var s = '<rect y="140" width="320" height="40" fill="#65a30d"/>';
    s += '<rect x="40" y="70" width="100" height="74" fill="#b45309"/><polygon points="30,70 90,36 150,70" fill="#7f1d1d"/>';
    s += '<rect x="180" y="84" width="100" height="60" fill="#1e3a8a"/><polygon points="170,84 230,52 290,84" fill="#1e40af"/>';
    s += '<rect x="80" y="100" width="20" height="44" fill="#fef3c7"/>';
    s += tree(160, 148);
    return s;
  }

  function drawCasino() {
    var s = '<rect width="320" height="180" fill="#3b0764"/>';
    s += '<rect x="30" y="40" width="260" height="100" rx="8" fill="#111827" stroke="#facc15" stroke-width="3"/>';
    s += '<text x="160" y="78" text-anchor="middle" fill="#facc15" font-size="22" font-family="Segoe UI,sans-serif">777</text>';
    ["#ef4444", "#22c55e", "#eab308"].forEach(function (c, i) {
      s += '<circle cx="' + (70 + i * 28) + '" cy="120" r="10" fill="' + c + '"/>';
    });
    s += '<rect x="180" y="104" width="80" height="22" rx="4" fill="#f8fafc"/><text x="220" y="120" text-anchor="middle" font-size="11" fill="#111" font-family="Segoe UI,sans-serif">ROULETTE</text>';
    return s;
  }

  function drawCafe() {
    var s = '<rect width="320" height="120" fill="#fed7aa"/><rect y="120" width="320" height="60" fill="#44403c"/>';
    s += '<rect x="40" y="48" width="70" height="50" fill="#7dd3fc" stroke="#444"/>';
    s += '<ellipse cx="200" cy="110" rx="34" ry="10" fill="#292524"/><rect x="184" y="70" width="32" height="40" fill="#f5f5f4"/><path d="M216 86 h14 q8 10 -2 18" fill="none" stroke="#a8a29e" stroke-width="3"/>';
    s += '<rect x="250" y="90" width="40" height="30" fill="#d6d3d1"/><circle cx="262" cy="100" r="4" fill="#b45309"/><circle cx="276" cy="104" r="4" fill="#b45309"/>';
    s += '<text x="48" y="36" font-size="16" fill="#9a3412" font-family="Segoe UI,sans-serif">CAFÉ</text>';
    return s;
  }

  function drawClub() {
    var s = '<rect width="320" height="180" fill="#1e1b4b"/>';
    s += '<polygon points="40,180 70,40 100,180" fill="#22d3ee" opacity="0.25"/>';
    s += '<polygon points="200,180 250,20 300,180" fill="#e879f9" opacity="0.28"/>';
    s += '<circle cx="120" cy="120" r="16" fill="#111"/><circle cx="160" cy="112" r="16" fill="#111"/><circle cx="200" cy="120" r="16" fill="#111"/>';
    s += '<rect x="70" y="150" width="180" height="10" fill="#4c1d95"/>';
    s += '<text x="160" y="40" text-anchor="middle" fill="#f9a8d4" font-size="18" font-family="Segoe UI,sans-serif">NIGHT</text>';
    return s;
  }

  function drawFarm() {
    var s = '<rect y="90" width="320" height="90" fill="#84cc16"/>';
    s += '<rect x="40" y="70" width="90" height="50" fill="#b91c1c"/><polygon points="30,70 85,36 140,70" fill="#7f1d1d"/>';
    s += '<rect x="70" y="90" width="18" height="30" fill="#fef3c7"/>';
    s += '<rect x="180" y="60" width="70" height="60" fill="#a16207"/><polygon points="175,60 215,30 255,60" fill="#78350f"/>';
    s += '<circle cx="270" cy="130" r="10" fill="#fff"/><circle cx="290" cy="134" r="8" fill="#fff"/><rect x="282" y="120" width="3" height="16" fill="#a16207"/>';
    return s;
  }

  function drawYacht() {
    var s = '<rect y="110" width="320" height="70" fill="#0369a1"/>';
    s += '<path d="M30 120 Q160 150 290 118" fill="none" stroke="#bae6fd" opacity="0.5"/>';
    s += '<path d="M70 120 L250 120 L230 142 H90 Z" fill="#f8fafc"/>';
    s += '<rect x="140" y="86" width="70" height="34" fill="#0f172a"/><rect x="150" y="92" width="18" height="12" fill="#7dd3fc"/><rect x="174" y="92" width="18" height="12" fill="#7dd3fc"/>';
    s += '<rect x="188" y="70" width="4" height="20" fill="#94a3b8"/>';
    return s;
  }

  function drawSail() {
    var s = '<rect y="120" width="320" height="60" fill="#0284c7"/>';
    s += '<path d="M150 130 L210 130 L190 144 H160 Z" fill="#78350f"/>';
    s += '<rect x="186" y="50" width="3" height="82" fill="#444"/>';
    s += '<polygon points="189,52 189,110 250,110" fill="#f8fafc"/><polygon points="183,60 183,120 130,120" fill="#e2e8f0"/>';
    return s;
  }

  function drawJet() {
    var s = '<rect width="320" height="180" fill="#bae6fd"/>';
    s += '<ellipse cx="80" cy="40" rx="40" ry="12" fill="#fff"/><ellipse cx="200" cy="30" rx="50" ry="14" fill="#fff"/>';
    s += '<path d="M20 100 H230 L260 92 L230 108 H200 L170 78 H150 L170 108 H70 L40 86 H60 Z" fill="#e2e8f0" stroke="#334155"/>';
    s += '<path d="M120 100 L90 124 H130 Z" fill="#94a3b8"/>';
    s += '<rect x="40" y="96" width="10" height="6" fill="#0ea5e9"/>';
    return s;
  }

  function drawHeli() {
    var s = '<rect y="140" width="320" height="40" fill="#4ade80"/>';
    s += '<ellipse cx="170" cy="110" rx="46" ry="22" fill="#1d4ed8"/>';
    s += '<rect x="210" y="102" width="40" height="8" fill="#1e3a8a"/><rect x="244" y="90" width="4" height="28" fill="#111"/>';
    s += '<rect x="120" y="70" width="110" height="4" fill="#111"/><rect x="168" y="60" width="4" height="28" fill="#111"/>';
    s += '<rect x="150" y="100" width="16" height="10" fill="#7dd3fc"/>';
    s += '<path d="M150 128 l-10 16 h20z" fill="#1e3a8a"/><path d="M190 128 l-8 16 h18z" fill="#1e3a8a"/>';
    return s;
  }

  function drawMoto() {
    var s = '<rect y="150" width="320" height="30" fill="#334155"/>';
    s += wheel(110, 140) + wheel(210, 140);
    s += '<path d="M118 140 L150 100 H190 L214 140" fill="none" stroke="#111" stroke-width="6"/>';
    s += '<path d="M150 100 H200 L214 88" stroke="#ef4444" stroke-width="8" fill="none"/>';
    s += '<circle cx="168" cy="108" r="6" fill="#fbbf24"/>';
    return s;
  }

  function drawBike() {
    var s = '<rect y="150" width="320" height="30" fill="#86efac"/>';
    s += '<circle cx="120" cy="130" r="22" fill="none" stroke="#111" stroke-width="4"/>';
    s += '<circle cx="200" cy="130" r="22" fill="none" stroke="#111" stroke-width="4"/>';
    s += '<path d="M120 130 L160 90 L200 130 L160 130 Z" fill="none" stroke="#0f766e" stroke-width="4"/>';
    s += '<path d="M160 90 L160 70" stroke="#111" stroke-width="3"/>';
    return s;
  }

  function drawAuction() {
    var s = '<rect width="320" height="180" fill="#fef3c7"/>';
    s += '<rect x="40" y="40" width="160" height="100" fill="#1e293b" stroke="#b45309" stroke-width="6"/>';
    s += '<circle cx="120" cy="90" r="28" fill="#fbbf24"/><text x="120" y="96" text-anchor="middle" font-size="16" fill="#78350f" font-family="Segoe UI,sans-serif">ART</text>';
    s += '<rect x="220" y="70" width="50" height="70" fill="#78350f"/><rect x="232" y="40" width="8" height="40" fill="#444"/><circle cx="236" cy="36" r="14" fill="#ef4444"/>';
    return s;
  }

  function drawCourt() {
    var s = '<rect width="320" height="180" fill="#e7e5e4"/>';
    s += '<rect x="30" y="30" width="180" height="120" fill="#1e3a8a"/>';
    s += '<rect x="50" y="70" width="140" height="16" fill="#f8fafc"/>';
    s += '<text x="120" y="64" text-anchor="middle" fill="#fde68a" font-size="16" font-family="Segoe UI,sans-serif">LEX</text>';
    s += '<rect x="230" y="50" width="60" height="80" fill="#92400e"/><rect x="248" y="40" width="24" height="16" fill="#fbbf24"/>';
    return s;
  }

  function drawPark() {
    var s = '<rect y="120" width="320" height="60" fill="#4ade80"/>';
    s += tree(40, 130) + tree(90, 136) + tree(230, 132) + tree(280, 140);
    s += '<ellipse cx="160" cy="150" rx="40" ry="10" fill="#0ea5e9"/>';
    s += '<rect x="150" y="100" width="6" height="30" fill="#444"/><path d="M156 102 q20 8 8 16" fill="#f43f5e"/>';
    return s;
  }

  function drawBeach() {
    var s = '<rect y="90" width="320" height="40" fill="#38bdf8"/><rect y="125" width="320" height="55" fill="#fde68a"/>';
    s += '<circle cx="260" cy="40" r="18" fill="#facc15"/>';
    s += '<path d="M40 150 q30 -20 40 0 q20 -24 46 0" fill="none" stroke="#fff" stroke-width="3"/>';
    s += '<polygon points="120,140 160,100 200,140" fill="#fb7185" opacity="0.85"/>';
    s += '<rect x="156" y="140" width="4" height="18" fill="#444"/>';
    return s;
  }

  function drawAlps() {
    var s = "";
    s += '<polygon points="0,150 70,50 140,150" fill="#64748b"/>';
    s += '<polygon points="90,150 180,36 270,150" fill="#475569"/>';
    s += '<polygon points="168,70 180,36 196,74" fill="#fff"/>';
    s += '<polygon points="200,150 270,70 320,150" fill="#334155"/>';
    s += '<rect y="150" width="320" height="30" fill="#e2e8f0"/>';
    s += '<rect x="40" y="120" width="36" height="30" fill="#b91c1c"/><polygon points="36,120 58,100 80,120" fill="#7f1d1d"/>';
    return s;
  }

  function drawWedding() {
    var s = '<rect width="320" height="180" fill="#fff1f2"/>';
    s += '<rect x="70" y="70" width="70" height="70" fill="#1e293b"/><rect x="180" y="70" width="70" height="70" fill="#f8fafc" stroke="#fb7185"/>';
    s += '<circle cx="104" cy="92" r="12" fill="#f3d2b5"/><circle cx="214" cy="92" r="12" fill="#e7b48a"/>';
    s += '<path d="M150 110 h20" stroke="#f43f5e" stroke-width="3"/><circle cx="160" cy="110" r="4" fill="#facc15"/>';
    s += '<text x="160" y="48" text-anchor="middle" fill="#be185d" font-size="18" font-family="Segoe UI,sans-serif">WEDDING</text>';
    return s;
  }

  function drawLab() {
    var s = '<rect width="320" height="180" fill="#ecfeff"/>';
    s += '<rect x="30" y="40" width="260" height="100" fill="#fff" stroke="#0891b2"/>';
    s += '<rect x="50" y="70" width="16" height="50" fill="#67e8f9"/><rect x="74" y="90" width="16" height="30" fill="#a78bfa"/><rect x="98" y="60" width="16" height="60" fill="#34d399"/>';
    s += '<circle cx="200" cy="90" r="24" fill="none" stroke="#0e7490" stroke-width="6"/><path d="M216 106 l20 20" stroke="#0e7490" stroke-width="6"/>';
    s += '<path d="M150 50 h40" stroke="#ef4444" stroke-width="4"/>';
    return s;
  }

  function drawStage() {
    var s = '<rect width="320" height="180" fill="#111827"/>';
    s += '<polygon points="40,40 160,150 40,150" fill="#facc15" opacity="0.25"/>';
    s += '<polygon points="280,40 160,150 280,150" fill="#f472b6" opacity="0.25"/>';
    s += '<rect x="60" y="120" width="200" height="16" fill="#7c3aed"/>';
    s += '<circle cx="160" cy="92" r="18" fill="#f3d2b5"/><rect x="144" y="108" width="32" height="20" fill="#be185d"/>';
    s += '<text x="160" y="36" text-anchor="middle" fill="#fff" font-size="16" font-family="Segoe UI,sans-serif">LIVE</text>';
    return s;
  }

  function drawDojo() {
    var s = '<rect width="320" height="110" fill="#fef3c7"/><rect y="110" width="320" height="70" fill="#d6d3d1"/>';
    s += '<rect x="40" y="30" width="240" height="16" fill="#b91c1c"/>';
    s += '<circle cx="120" cy="100" r="16" fill="#1d4ed8"/><circle cx="200" cy="100" r="16" fill="#fff" stroke="#111"/>';
    s += '<path d="M104 130 q16 16 32 0" fill="none" stroke="#1d4ed8" stroke-width="4"/><path d="M184 130 q16 16 32 0" fill="none" stroke="#111" stroke-width="4"/>';
    return s;
  }

  function icon(name) {
    var id = uid();
    var paths = {
      baby: '<circle cx="32" cy="28" r="12" fill="#f3d2b5"/><path d="M20 58 q12 -16 24 0" fill="#fb7185"/>',
      school: '<path d="M8 28 L32 16 L56 28 L32 40 Z" fill="#38bdf8"/><rect x="26" y="40" width="12" height="14" fill="#1e293b"/>',
      book: '<path d="M10 16 h20 v34 H10 a6 6 0 0 0 0 -12z" fill="#a78bfa"/><path d="M54 16 H34 v34 h20 a6 6 0 0 1 0 -12z" fill="#22d3ee"/>',
      heart: '<path d="M32 54 L12 32 a12 12 0 0 1 20 -12 a12 12 0 0 1 20 12 Z" fill="#fb7185"/>',
      coin: '<circle cx="32" cy="32" r="18" fill="#facc15" stroke="#b45309" stroke-width="3"/><text x="32" y="38" text-anchor="middle" font-size="16" fill="#78350f" font-family="Segoe UI,sans-serif">$</text>',
      mask: '<path d="M12 18 h40 v20 a20 20 0 0 1 -40 0z" fill="#111827"/><circle cx="24" cy="30" r="5" fill="#e2e8f0"/><circle cx="40" cy="30" r="5" fill="#e2e8f0"/>',
      siren: '<rect x="22" y="30" width="20" height="16" rx="3" fill="#1e3a8a"/><path d="M26 30 L32 14 L38 30" fill="#ef4444"/><rect x="16" y="46" width="32" height="6" fill="#111"/>',
      pulse: '<path d="M6 34 H20 L26 18 L34 48 L40 34 H58" fill="none" stroke="#34d399" stroke-width="4"/>',
      briefcase: '<rect x="12" y="24" width="40" height="28" rx="3" fill="#0f766e"/><path d="M24 24 v-6 h16 v6" fill="none" stroke="#115e59" stroke-width="3"/>',
      star: '<polygon points="32,8 38,24 56,24 42,34 48,52 32,42 16,52 22,34 8,24 26,24" fill="#facc15"/>',
      gavel: '<rect x="10" y="40" width="36" height="8" rx="2" fill="#b45309" transform="rotate(-30 28 44)"/><rect x="30" y="18" width="18" height="10" rx="2" fill="#78350f" transform="rotate(-30 39 23)"/>',
      crown: '<path d="M10 44 L16 22 L26 34 L32 14 L38 34 L48 22 L54 44 Z" fill="#facc15" stroke="#b45309"/>',
      plane: '<path d="M8 36 H28 L40 24 V32 H56 L40 40 H28 Z" fill="#38bdf8"/>',
      home: '<polygon points="8,30 32,12 56,30" fill="#fb7185"/><rect x="18" y="30" width="28" height="22" fill="#e2e8f0"/>',
      car: '<rect x="10" y="30" width="44" height="14" rx="3" fill="#2563eb"/><circle cx="20" cy="46" r="5" fill="#111"/><circle cx="44" cy="46" r="5" fill="#111"/>',
      music: '<circle cx="22" cy="44" r="8" fill="#a78bfa"/><circle cx="42" cy="38" r="8" fill="#a78bfa"/><path d="M30 44 V16 h20 v22" stroke="#a78bfa" stroke-width="4" fill="none"/>',
      pill: '<rect x="12" y="26" width="40" height="16" rx="8" fill="#fff" stroke="#111"/><rect x="12" y="26" width="20" height="16" rx="8" fill="#ef4444"/>',
      flame: '<path d="M32 6 Q44 24 40 36 Q52 40 36 58 Q10 44 22 30 Q18 22 32 6" fill="#fb923c"/>',
      ring: '<circle cx="32" cy="32" r="14" fill="none" stroke="#facc15" stroke-width="6"/><circle cx="32" cy="14" r="5" fill="#60a5fa"/>',
      users: '<circle cx="24" cy="24" r="8" fill="#38bdf8"/><circle cx="42" cy="26" r="7" fill="#a78bfa"/><path d="M8 52 q16 -16 32 0" fill="#38bdf8"/><path d="M34 52 q12 -12 22 0" fill="#a78bfa"/>',
      skull: '<circle cx="32" cy="28" r="14" fill="#e5e7eb"/><rect x="22" y="40" width="20" height="10" rx="2" fill="#e5e7eb"/><circle cx="26" cy="28" r="3" fill="#111"/><circle cx="38" cy="28" r="3" fill="#111"/>',
      trophy: '<path d="M22 14 h20 v12 a10 10 0 0 1 -20 0z" fill="#facc15"/><path d="M22 18 h-8 v4 a8 8 0 0 0 8 6zM42 18 h8 v4 a8 8 0 0 1 -8 6z" fill="#eab308"/><rect x="28" y="38" width="8" height="10" fill="#b45309"/>',
      chip: '<rect x="14" y="18" width="36" height="28" rx="4" fill="#111827"/><rect x="24" y="26" width="16" height="12" fill="#22d3ee"/><path d="M20 18 v-6 M32 18 v-6 M44 18 v-6 M20 46 v6 M32 46 v6 M44 46 v6" stroke="#94a3b8" stroke-width="2"/>',
      scale: '<rect x="30" y="14" width="4" height="34" fill="#94a3b8"/><path d="M12 22 H52" stroke="#94a3b8" stroke-width="3"/><path d="M12 22 l-6 14 h20 z" fill="#fbbf24"/><path d="M52 22 l-8 18 h18 z" fill="#38bdf8"/>',
      dice: '<rect x="14" y="14" width="36" height="36" rx="6" fill="#f8fafc" stroke="#111"/><circle cx="26" cy="26" r="3" fill="#111"/><circle cx="38" cy="38" r="3" fill="#111"/>',
      globe: '<circle cx="32" cy="32" r="18" fill="#38bdf8" stroke="#0f172a"/><path d="M14 32 h36 M32 14 c6 8 6 28 0 36 c-6 -8 -6 -28 0 -36" fill="none" stroke="#0f172a"/>',
      alert: '<path d="M32 8 L58 54 H6 Z" fill="#fbbf24" stroke="#111"/><rect x="29" y="24" width="6" height="16" fill="#111"/><circle cx="32" cy="46" r="3" fill="#111"/>',
      sport: '<circle cx="32" cy="32" r="16" fill="#fff" stroke="#111"/><path d="M16 32 h32 M32 16 c8 10 8 22 0 32 M32 16 c-8 10 -8 22 0 32" fill="none" stroke="#111"/>',
      mic: '<rect x="24" y="10" width="16" height="26" rx="8" fill="#e2e8f0"/><path d="M18 28 a14 14 0 0 0 28 0" fill="none" stroke="#111" stroke-width="3"/><rect x="30" y="42" width="4" height="10" fill="#111"/>',
      robot: '<rect x="16" y="20" width="32" height="26" rx="4" fill="#64748b"/><circle cx="26" cy="32" r="3" fill="#22d3ee"/><circle cx="38" cy="32" r="3" fill="#22d3ee"/><rect x="28" y="10" width="8" height="10" fill="#94a3b8"/>',
      dna: '<path d="M22 8 c20 16 0 24 20 40" fill="none" stroke="#34d399" stroke-width="3"/><path d="M42 8 c-20 16 0 24 -20 40" fill="none" stroke="#a78bfa" stroke-width="3"/>',
      bank: '<rect x="12" y="28" width="40" height="24" fill="#e2e8f0"/><polygon points="8,28 32,12 56,28" fill="#94a3b8"/><rect x="18" y="34" width="6" height="18" fill="#64748b"/><rect x="29" y="34" width="6" height="18" fill="#64748b"/><rect x="40" y="34" width="6" height="18" fill="#64748b"/>',
      cuffs: '<circle cx="22" cy="32" r="10" fill="none" stroke="#94a3b8" stroke-width="4"/><circle cx="42" cy="32" r="10" fill="none" stroke="#94a3b8" stroke-width="4"/><rect x="28" y="29" width="8" height="6" fill="#94a3b8"/>',
      grave: '<rect x="22" y="16" width="20" height="36" rx="10" fill="#64748b"/><rect x="12" y="48" width="40" height="6" fill="#334155"/>',
      rocket: '<path d="M32 6 c10 10 12 24 12 36 H20 C20 30 22 16 32 6z" fill="#e2e8f0"/><circle cx="32" cy="24" r="5" fill="#38bdf8"/><path d="M20 36 l-8 10 12 -4zM44 36 l8 10 -12 -4z" fill="#fb7185"/>',
      paw: '<circle cx="32" cy="40" r="10" fill="#fdba74"/><circle cx="18" cy="28" r="5" fill="#fdba74"/><circle cx="28" cy="20" r="5" fill="#fdba74"/><circle cx="40" cy="20" r="5" fill="#fdba74"/><circle cx="48" cy="30" r="5" fill="#fdba74"/>',
      storm: '<path d="M14 36 h28 a10 10 0 0 0 0 -20 a14 14 0 0 0 -26 6 a8 8 0 0 0 -2 14z" fill="#cbd5e1"/><path d="M30 36 l-6 14 h8 l-4 10 12 -16 h-8z" fill="#facc15"/>',
      gift: '<rect x="14" y="28" width="36" height="24" fill="#fb7185"/><rect x="28" y="28" width="8" height="24" fill="#fecdd3"/><path d="M32 28 c-8 -16 -20 -4 -8 0 c8 -12 16 -4 8 0z" fill="#be185d"/>',
      knife: '<path d="M12 44 L40 16 l6 6 L18 50z" fill="#e5e7eb"/><rect x="14" y="44" width="16" height="6" rx="2" fill="#78350f" transform="rotate(-45 22 47)"/>'
    };
    var inner = paths[name] || paths.star;
    return svg(64, 64, '<rect width="64" height="64" rx="14" fill="rgba(15,23,42,0.35)"/>' + inner);
  }

  function spark(values, opts) {
    var o = opts || {};
    var w = o.w || 280;
    var h = o.h || 88;
    var vals = (values || []).filter(function (v) { return isFinite(v); });
    if (vals.length < 2) vals = [vals[0] || 1, vals[0] || 1];
    var min = Math.min.apply(null, vals);
    var max = Math.max.apply(null, vals);
    var span = max - min || 1;
    var color = o.color || (vals[vals.length - 1] >= vals[0] ? "#34d399" : "#fb7185");
    var pts = vals.map(function (v, i) {
      var x = (i / (vals.length - 1)) * (w - 8) + 4;
      var y = h - 6 - ((v - min) / span) * (h - 16);
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    var fill = pts + " " + (w - 4) + "," + (h - 2) + " 4," + (h - 2);
    return svg(w, h, '<polyline points="' + fill + '" fill="' + color + '" opacity="0.18"/><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linejoin="round"/>');
  }

  function tomb(opts) {
    var o = opts || {};
    var name = esc(o.name || "Неизвестный");
    var years = esc(o.years || "");
    var title = esc(o.title || "");
    return svg(320, 200,
      '<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1f2937"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>' +
      '<rect width="320" height="200" fill="url(#tg)"/>' +
      '<rect y="160" width="320" height="40" fill="#111827"/>' +
      '<path d="M110 150 V70 a50 50 0 0 1 100 0 V150 Z" fill="#64748b" stroke="#e2e8f0"/>' +
      '<text x="160" y="108" text-anchor="middle" fill="#0f172a" font-size="12" font-family="Segoe UI,sans-serif">' + name + "</text>" +
      '<text x="160" y="126" text-anchor="middle" fill="#0f172a" font-size="11" font-family="Segoe UI,sans-serif">' + years + "</text>" +
      '<text x="160" y="186" text-anchor="middle" fill="#facc15" font-size="13" font-family="Segoe UI,sans-serif">' + title + "</text>"
    );
  }

  function skyline() {
    var s = '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#020617"/><stop offset="55%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>';
    s += '<rect width="1200" height="700" fill="url(#sk)"/>';
    s += '<circle cx="980" cy="90" r="36" fill="#fde68a" opacity="0.9"/>';
    for (var i = 0; i < 40; i++) s += '<circle cx="' + ((i * 97) % 1180 + 10) + '" cy="' + ((i * 53) % 280 + 10) + '" r="' + (i % 4 === 0 ? 1.8 : 1) + '" fill="#fff"/>';
    var blocks = [[40, 320, 90, 380, "#0ea5e9"], [140, 220, 70, 480, "#a78bfa"], [220, 280, 100, 420, "#22d3ee"], [340, 160, 80, 540, "#818cf8"], [430, 250, 120, 450, "#38bdf8"], [560, 200, 90, 500, "#c084fc"], [670, 300, 140, 400, "#67e8f9"], [820, 180, 100, 520, "#22d3ee"], [940, 260, 80, 440, "#a78bfa"], [1040, 140, 110, 560, "#38bdf8"]];
    blocks.forEach(function (b) {
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="' + b[4] + '" opacity="0.22"/>';
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="#020617" opacity="0.55"/>';
      var floors = Math.floor(b[3] / 28);
      for (var f = 0; f < floors; f++) {
        for (var c = 0; c < Math.floor(b[2] / 16); c++) {
          if ((f + c) % 3 === 0) continue;
          s += '<rect x="' + (b[0] + 6 + c * 16) + '" y="' + (b[1] + 10 + f * 26) + '" width="8" height="12" fill="' + (c % 2 ? "#fde68a" : "#67e8f9") + '" opacity="0.85"/>';
        }
      }
    });
    s += '<rect y="620" width="1200" height="80" fill="#020617"/>';
    s += '<rect y="600" width="1200" height="4" fill="#22d3ee" opacity="0.7"/>';
    return svg(1200, 700, s);
  }

  function patient() {
    return svg(300, 420,
      '<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#134e4a"/><stop offset="100%" stop-color="#042f2e"/></linearGradient></defs>' +
      '<rect width="300" height="420" rx="16" fill="url(#pg)"/>' +
      '<ellipse cx="150" cy="78" rx="36" ry="42" fill="#f3d2b5"/>' +
      '<rect x="132" y="112" width="36" height="20" fill="#f3d2b5"/>' +
      '<path d="M70 150 Q150 120 230 150 L250 300 Q150 340 50 300 Z" fill="#99f6e4" stroke="#ccfbf1"/>' +
      '<path d="M150 150 V310" stroke="#0f766e" stroke-dasharray="4 3" opacity="0.7"/>' +
      '<ellipse class="organ" data-organ="heart" cx="168" cy="200" rx="16" ry="18" fill="#fb7185" opacity="0.9"/>' +
      '<ellipse class="organ" data-organ="lung" cx="120" cy="196" rx="22" ry="28" fill="#7dd3fc" opacity="0.85"/>' +
      '<ellipse class="organ" data-organ="liver" cx="176" cy="250" rx="26" ry="16" fill="#c2410c" opacity="0.9"/>' +
      '<ellipse class="organ" data-organ="gut" cx="130" cy="268" rx="24" ry="18" fill="#fbbf24" opacity="0.9"/>' +
      '<text x="150" y="390" text-anchor="middle" fill="#ccfbf1" font-size="13" font-family="Segoe UI,sans-serif">Операционное поле</text>'
    );
  }

  return {
    esc: esc,
    hash: hash,
    rng: rng,
    avatar: avatar,
    randomLook: randomLook,
    scene: scene,
    icon: icon,
    spark: spark,
    tomb: tomb,
    skyline: skyline,
    patient: patient,
    styles: HAIR_STYLES,
    expressionOf: expressionOf
  };
})();
