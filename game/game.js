"use strict";
/* Lantern Row — a spot-the-difference night market.
   Six hand-drawn canvas stalls, each painted twice: the original and its
   mischievous twin. Every scene is deterministic, offline, asset-free. */

const W = 620, H = 672;
const params = new URLSearchParams(location.search);
const PALETTE = params.get("palette") || "teal";

/* ---------- tiny drawing toolkit ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const TAU = Math.PI * 2;
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } }
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, col, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function shadow(c, x, y, rx, ry = 9) { ell(c, x, y, rx, ry, "rgba(0,0,0,.32)"); }
function text(c, s, x, y, size, col, align = "center", font = "Georgia, serif", weight = "bold") {
  c.fillStyle = col; c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function speckle(c, seed, n, x0, y0, x1, y1, col, aMax = .16) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    c.globalAlpha = .04 + r() * aMax; c.fillStyle = col;
    c.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1 + r() * 2.4, 1 + r() * 2.4);
  }
  c.globalAlpha = 1;
}
function star4(c, x, y, r, col) {
  poly(c, [[x, y - r], [x + r * .24, y - r * .24], [x + r, y], [x + r * .24, y + r * .24],
           [x, y + r], [x - r * .24, y + r * .24], [x - r, y], [x - r * .24, y - r * .24]], col);
}
function heart(c, x, y, s, col) {
  c.beginPath();
  c.moveTo(x, y + s * .85);
  c.bezierCurveTo(x - s * 1.25, y + s * .1, x - s * .72, y - s * .95, x, y - s * .32);
  c.bezierCurveTo(x + s * .72, y - s * .95, x + s * 1.25, y + s * .1, x, y + s * .85);
  c.fillStyle = col; c.fill();
}

/* ---------- shared market props ---------- */
function awning(c, colA, colB, y = 0, h = 86, scallop = 31) {
  const sw = W / 12;
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? colB : colA;
    c.fillRect(i * sw, y, sw + 1, h);
    c.beginPath(); c.arc(i * sw + sw / 2, y + h, sw / 2, 0, Math.PI); c.fill();
    c.fillStyle = "rgba(255,255,255,.13)"; c.fillRect(i * sw, y, 5, h);
    c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(i * sw + sw - 6, y, 6, h);
  }
  c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(0, y + h + scallop - 7, W, 7);
  for (let i = 0; i < 12; i++) circ(c, i * sw + sw / 2, y + h + scallop - 4, 3.2, "#ffd98a");
}
function stringLights(c, y0, sag, n, seed, darkAt = -1, cols = ["#ffd35e", "#ff9d5c", "#7fe3d4", "#ff7d9c"]) {
  const r = rng(seed);
  c.beginPath(); c.moveTo(-6, y0);
  c.quadraticCurveTo(W / 2, y0 + sag * 2, W + 6, y0);
  c.strokeStyle = "rgba(20,12,6,.75)"; c.lineWidth = 2.4; c.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, x = -6 + (W + 12) * t;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
    line(c, x, y, x, y + 9, "rgba(20,12,6,.8)", 2);
    if (i === darkAt) { circ(c, x, y + 15, 6, "#3a4750"); circ(c, x - 2, y + 13, 1.8, "rgba(255,255,255,.35)"); }
    else {
      const col = cols[Math.floor(r() * cols.length)];
      glow(c, x, y + 15, 21, col + "55");
      circ(c, x, y + 15, 6.4, col); circ(c, x - 2, y + 12.6, 2, "rgba(255,255,255,.9)");
    }
  }
}
function lantern(c, x, y, r, body, rib = "rgba(90,20,10,.45)", glyph = "福") {
  line(c, x, y - r - 34, x, y - r + 4, "rgba(30,16,8,.85)", 2.6);
  glow(c, x, y, r * 2.15, "rgba(255,176,66,.30)");
  ell(c, x, y, r, r * .88, body);
  c.save(); c.beginPath(); c.ellipse(x, y, r, r * .88, 0, 0, TAU); c.clip();
  c.strokeStyle = rib; c.lineWidth = 1.7;
  for (const k of [-.66, -.33, 0, .33, .66]) {
    c.beginPath(); c.ellipse(x, y, Math.max(3, r * Math.abs(k) + 2), r * .88, 0, 0, TAU); c.stroke();
  }
  grad(c, x - r, y - r, r * 2, r * 2, [[0, "rgba(255,255,255,.34)"], [.45, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,.30)"]]);
  c.restore();
  rr(c, x - r * .34, y - r * .98, r * .68, 9, 3); c.fillStyle = "#8a5a1d"; c.fill();
  rr(c, x - r * .34, y + r * .88, r * .68, 9, 3); c.fillStyle = "#8a5a1d"; c.fill();
  if (glyph) text(c, glyph, x, y + 1, r * .72, "rgba(255,236,180,.95)");
  line(c, x, y + r * .98, x, y + r + 16, "#c0392b", 3);
  for (let i = -2; i <= 2; i++) line(c, x, y + r + 14, x + i * 4, y + r + 34, "#e0a83c", 2.2);
}
function jar(c, x, y, w, h, body, lid = "#8a5a1d", fillCol = null, fillLvl = .62) {
  shadow(c, x, y + h + 3, w * .55, 5);
  rr(c, x - w / 2, y, w, h, 8); c.fillStyle = body; c.fill();
  if (fillCol) { rr(c, x - w / 2 + 3, y + h * (1 - fillLvl), w - 6, h * fillLvl - 3, 6); c.fillStyle = fillCol; c.fill(); }
  c.fillStyle = "rgba(255,255,255,.38)"; rr(c, x - w / 2 + 4, y + 6, 6, h - 14, 3); c.fill();
  rr(c, x - w / 2 - 2, y - 9, w + 4, 12, 4); c.fillStyle = lid; c.fill();
  c.fillStyle = "rgba(255,255,255,.28)"; c.fillRect(x - w / 2 - 2, y - 9, w + 4, 3);
}
function bottle(c, x, y, h, body, label = "#ffe9bd") {
  shadow(c, x, y + 3, 15, 4.5);
  rr(c, x - 13, y - h * .62, 26, h * .62, 7); c.fillStyle = body; c.fill();
  poly(c, [[x - 13, y - h * .58], [x - 5, y - h * .86], [x + 5, y - h * .86], [x + 13, y - h * .58]], body);
  c.fillStyle = body; c.fillRect(x - 5, y - h, 10, h * .16);
  rr(c, x - 6.5, y - h - 7, 13, 9, 2.5); c.fillStyle = "#a9742c"; c.fill();
  rr(c, x - 9.5, y - h * .46, 19, h * .26, 3); c.fillStyle = label; c.fill();
  c.fillStyle = "rgba(255,255,255,.42)"; rr(c, x - 10, y - h * .58, 4.5, h * .5, 2); c.fill();
}
function bookRow(c, x, y, n, seed, hBase = 58) {
  const r = rng(seed), cols = ["#c0392b", "#2471a3", "#229954", "#b7950b", "#7d3c98", "#ca6f1e", "#148f77", "#a93226"];
  let cx = x;
  for (let i = 0; i < n; i++) {
    const w = 13 + r() * 10, h = hBase * (.82 + r() * .34);
    rr(c, cx, y - h, w, h, 2.5); c.fillStyle = cols[Math.floor(r() * cols.length)]; c.fill();
    c.fillStyle = "rgba(255,233,189,.85)"; c.fillRect(cx + 2.5, y - h + 7, w - 5, 3.4);
    c.fillRect(cx + 2.5, y - 13, w - 5, 3.4);
    c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(cx + w - 3.5, y - h, 3.5, h);
    cx += w + 2.6;
  }
  return cx;
}
function crate(c, x, y, w, h, col = "#9c6b34") {
  shadow(c, x + w / 2, y + h + 4, w * .56, 7);
  rr(c, x, y, w, h, 5); c.fillStyle = col; c.fill();
  c.strokeStyle = "rgba(60,34,10,.65)"; c.lineWidth = 3; c.strokeRect(x + 3, y + 3, w - 6, h - 6);
  line(c, x + 3, y + h / 2, x + w - 3, y + h / 2, "rgba(60,34,10,.5)", 3);
  line(c, x + 4, y + 4, x + w - 4, y + h - 4, "rgba(60,34,10,.34)", 3.4);
  line(c, x + w - 4, y + 4, x + 4, y + h - 4, "rgba(60,34,10,.34)", 3.4);
  c.fillStyle = "rgba(255,230,180,.20)"; c.fillRect(x, y, w, 5);
}
function plantPot(c, x, y, s, leaf = "#2e9e62", pot = "#b3542e") {
  const r = rng(x * 7 + y);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (r() - .5) * 1.9, len = s * (0.75 + r() * .65);
    const ex = x + Math.cos(a) * len, ey = y - s * .55 + Math.sin(a) * len;
    line(c, x, y - s * .5, ex, ey, "#1e7a48", 3);
    ell(c, ex, ey, s * .21, s * .11, leaf, a + .5);
    ell(c, ex - 2, ey - 2, s * .1, s * .05, "rgba(255,255,255,.25)", a + .5);
  }
  poly(c, [[x - s * .42, y - s * .55], [x + s * .42, y - s * .55], [x + s * .3, y], [x - s * .3, y]], pot);
  rr(c, x - s * .48, y - s * .68, s * .96, s * .17, 3); c.fillStyle = pot; c.fill();
  c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x - s * .48, y - s * .68, s * .96, 3.5);
}
function cat(c, x, y, s, fur = "#3d4451", scarf = true, tailUp = true, hat = false) {
  shadow(c, x, y + 4, s * 1.05, 7);
  c.beginPath();
  if (tailUp) { c.moveTo(x + s * .72, y - s * .18); c.quadraticCurveTo(x + s * 1.55, y - s * .5, x + s * 1.42, y - s * 1.35); }
  else { c.moveTo(x + s * .72, y - s * .12); c.quadraticCurveTo(x + s * 1.6, y + s * .06, x + s * 1.95, y - s * .18); }
  c.strokeStyle = fur; c.lineWidth = s * .3; c.lineCap = "round"; c.stroke();
  ell(c, x, y - s * .42, s * .86, s * .52, fur);
  ell(c, x - s * .1, y - s * .3, s * .5, s * .3, "rgba(255,255,255,.10)");
  circ(c, x - s * .72, y - s * .92, s * .5, fur);
  poly(c, [[x - s * 1.12, y - s * 1.18], [x - s * 1.02, y - s * 1.62], [x - s * .66, y - s * 1.3]], fur);
  poly(c, [[x - s * .62, y - s * 1.32], [x - s * .34, y - s * 1.66], [x - s * .26, y - s * 1.14]], fur);
  poly(c, [[x - s * 1.02, y - s * 1.24], [x - s * .97, y - s * 1.46], [x - s * .76, y - s * 1.28]], "#e89bb0");
  circ(c, x - s * .88, y - s * .94, s * .085, "#ffd35e"); circ(c, x - s * .54, y - s * .94, s * .085, "#ffd35e");
  circ(c, x - s * .88, y - s * .94, s * .038, "#14181d"); circ(c, x - s * .54, y - s * .94, s * .038, "#14181d");
  poly(c, [[x - s * .76, y - s * .78], [x - s * .66, y - s * .78], [x - s * .71, y - s * .7]], "#e89bb0");
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++)
    line(c, x - s * .71 + d * s * .16, y - s * .74 + i * s * .07, x - s * .71 + d * s * .52, y - s * .8 + i * s * .11, "rgba(255,255,255,.55)", 1.4);
  ell(c, x - s * .62, y - s * .05, s * .3, s * .13, fur); ell(c, x + s * .28, y - s * .05, s * .3, s * .13, fur);
  if (scarf) {
    c.beginPath(); c.ellipse(x - s * .66, y - s * .52, s * .44, s * .2, -.25, 0, TAU);
    c.fillStyle = "#c0392b"; c.fill();
    rr(c, x - s * .42, y - s * .5, s * .24, s * .52, 4); c.fillStyle = "#a93226"; c.fill();
    c.fillStyle = "#ffd35e"; c.fillRect(x - s * .42, y - s * .12, s * .24, 3.4);
  }
  if (hat) {
    ell(c, x - s * .72, y - s * 1.34, s * .52, s * .15, "#fdf6e9");
    rr(c, x - s * 1.06, y - s * 1.86, s * .68, s * .56, 9); c.fillStyle = "#fdf6e9"; c.fill();
    circ(c, x - s * .92, y - s * 1.88, s * .27, "#fdf6e9"); circ(c, x - s * .52, y - s * 1.9, s * .29, "#fdf6e9");
    c.fillStyle = "rgba(0,0,0,.08)"; c.fillRect(x - s * 1.06, y - s * 1.44, s * .68, 4);
  }
}
function signBoard(c, x, y, w, h, title, sub, bg = "#4a2c14", fg = "#ffd98a") {
  shadow(c, x, y + h / 2 + 6, w * .52, 7);
  rr(c, x - w / 2, y - h / 2, w, h, 12); c.fillStyle = bg; c.fill();
  c.strokeStyle = "#d9a441"; c.lineWidth = 3; rr(c, x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 9); c.stroke();
  speckle(c, x + y, 46, x - w / 2, y - h / 2, x + w / 2, y + h / 2, "#000", .1);
  text(c, title, x, y - (sub ? 11 : 0), Math.min(26, w / (title.length * .8)), fg);
  if (sub) text(c, sub, x, y + 17, 12.5, "#a8e6dd", "center", "Trebuchet MS, sans-serif");
  for (const dx of [-w / 2 + 13, w / 2 - 13]) circ(c, x + dx, y - h / 2 + 13, 3.4, "#e8b45a");
}
function counterFront(c, y, colA = "#6e4520", colB = "#59371a") {
  grad(c, 0, y, W, H - y, [[0, colA], [1, colB]]);
  for (let x = 14; x < W; x += 62) {
    rr(c, x, y + 16, 48, H - y - 34, 7);
    c.strokeStyle = "rgba(30,17,6,.55)"; c.lineWidth = 3; c.stroke();
    c.fillStyle = "rgba(255,225,170,.07)"; c.fillRect(x + 3, y + 19, 42, 7);
  }
  speckle(c, 991, 260, 0, y, W, H, "#000", .12);
  c.fillStyle = "#8a5a2b"; c.fillRect(0, y - 9, W, 13);
  c.fillStyle = "rgba(255,235,190,.4)"; c.fillRect(0, y - 9, W, 3.4);
  c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, y + 4, W, 6);
}
function floorTiles(c, y, colA = "#274b57", colB = "#1d3a44") {
  for (let row = 0; row < 4; row++) for (let i = 0; i < 10; i++) {
    c.fillStyle = (i + row) % 2 ? colA : colB;
    const yy = y + row * ((H - y) / 4);
    poly(c, [[i * 68 - row * 12, yy], [i * 68 + 66 - row * 12, yy], [i * 68 + 58 - row * 12, yy + (H - y) / 4], [i * 68 - 8 - row * 12, yy + (H - y) / 4]], c.fillStyle);
  }
  speckle(c, 733, 200, 0, y, W, H, "#fff", .05);
}
function bunting(c, y, n, seed, skip = -1) {
  const cols = ["#e74c3c", "#f2b950", "#2ec4b6", "#ff7d9c", "#7d5ba6", "#57cc99"];
  c.beginPath(); c.moveTo(-4, y); c.quadraticCurveTo(W / 2, y + 74, W + 4, y);
  c.strokeStyle = "rgba(20,12,6,.7)"; c.lineWidth = 2.2; c.stroke();
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    const t = (i + .5) / n, x = -4 + (W + 8) * t;
    const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + 74) + t * t * y;
    poly(c, [[x - 15, yy], [x + 15, yy + 2], [x, yy + 34]], cols[i % cols.length]);
    poly(c, [[x - 15, yy], [x, yy + 34], [x - 4, yy + 3]], "rgba(0,0,0,.16)");
  }
}
function steam(c, x, y, s, col = "rgba(235,250,248,.75)", flip = 1) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    c.lineWidth = 5.5 - Math.abs(i) * 1.2;
    c.beginPath();
    c.moveTo(x + i * s * .42, y);
    c.bezierCurveTo(x + i * s * .42 - 13 * flip, y - s * .4, x + i * s * .42 + 14 * flip, y - s * .68, x + i * s * .42 - 6 * flip, y - s);
    c.stroke();
  }
}
function vignette(c) {
  const g = c.createRadialGradient(W / 2, H / 2 - 30, H * .34, W / 2, H / 2, H * .86);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(2,10,14,.42)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

/* ---------- scene 1 · Lantern Noodle Stall (cover) ---------- */
function paintNoodles(c, alt) {
  const A = id => alt.has(id);
  const pal = PALETTE === "plum"
    ? { wall: ["#3a1740", "#571f4d", "#2a1030"], awn: ["#8e2a5c", "#f6d8a8"], lamp: "#ff5d8f" }
    : PALETTE === "dawn"
    ? { wall: ["#173a5e", "#1f5a74", "#122c48"], awn: ["#e07a2e", "#fbe3b8"], lamp: "#ffb84d" }
    : { wall: ["#0d3d47", "#14606a", "#0a2e38"], awn: ["#b23a2e", "#f6d8a8"], lamp: "#e74c3c" };
  grad(c, 0, 0, W, H, [[0, pal.wall[1]], [.55, pal.wall[0]], [1, pal.wall[2]]]);
  for (let x = 0; x < W; x += 46) { c.fillStyle = "rgba(255,255,255,.045)"; c.fillRect(x, 90, 22, 440); }
  speckle(c, 41, 320, 0, 90, W, 540, "#ffe9bd", .05);
  // distant rooftops + moon peeking over the awning line
  poly(c, [[0, 128], [70, 96], [140, 128], [210, 100], [300, 128], [390, 98], [470, 128], [550, 102], [620, 128], [620, 150], [0, 150]], "rgba(4,20,26,.55)");
  awning(c, pal.awn[0], pal.awn[1], 0, 74);
  stringLights(c, 118, 30, 13, 7, A("bulb") ? 4 : -1);
  stringLights(c, 150, 24, 11, 19);
  lantern(c, 88, 216, 44, pal.lamp, "rgba(90,20,10,.45)", "麺");
  lantern(c, 532, 208, 40, A("lantern") ? "#1abc9c" : "#f2b950", "rgba(110,60,8,.45)", "灯");
  lantern(c, 310, 168, 27, "#ff8c42", "rgba(110,50,8,.45)", "夜");
  signBoard(c, 310, 238, 252, 62, "LANTERN NOODLES", "hand-pulled · since the first moon");
  // hanging fish sign
  line(c, 428, 276, 428, 296, "rgba(30,16,8,.85)", 2.4);
  c.save(); c.translate(428, 312); if (A("fish")) c.scale(-1, 1);
  ell(c, 0, 0, 30, 14, "#e8b45a"); poly(c, [[26, 0], [44, -13], [44, 13]], "#c9963c");
  circ(c, -17, -3, 3.6, "#24313a"); c.strokeStyle = "rgba(120,70,10,.6)"; c.lineWidth = 2;
  for (const dx of [-6, 4, 14]) { c.beginPath(); c.arc(dx, 0, 9, -1.1, 1.1); c.stroke(); }
  c.restore();
  // menu board
  rr(c, 34, 292, 138, 178, 10); c.fillStyle = "#fdf3da"; c.fill();
  c.strokeStyle = "#8a5a2b"; c.lineWidth = 5; rr(c, 34, 292, 138, 178, 10); c.stroke();
  text(c, "MENU", 103, 316, 19, "#8a3b12");
  line(c, 52, 332, 154, 332, "#d9a441", 2.4);
  const items = [["Dragon soup", A("price") ? "17" : "12"], ["Dumplings", "9"], ["Chili noodles", "11"], ["Jade greens", "7"], ["Anise tea", "5"]];
  items.forEach(([name, price], i) => {
    text(c, name, 50, 354 + i * 24, 12.5, "#4a3421", "left", "Trebuchet MS, sans-serif", "600");
    text(c, price, 156, 354 + i * 24, 13.5, "#b23a2e", "right", "Trebuchet MS, sans-serif");
  });
  // shelf of jars + bottles, right
  c.fillStyle = "#6e4520"; c.fillRect(452, 392, 152, 10);
  c.fillStyle = "rgba(255,235,190,.35)"; c.fillRect(452, 392, 152, 3);
  jar(c, 476, 344, 34, 46, "rgba(190,230,225,.5)", "#b23a2e", "#e74c3c");
  jar(c, 518, 338, 38, 52, "rgba(190,230,225,.5)", "#2471a3", "#f2b950");
  bottle(c, 562, 392, 66, "#1e8449"); bottle(c, 590, 392, 54, "#7d3c98");
  plantPot(c, 50, 538, 34);
  // chili + garlic strings
  for (const [sx, kind] of [[196, "chili"], [452, "garlic"]]) {
    line(c, sx, 292, sx, 448, "rgba(40,24,10,.8)", 2.2);
    for (let i = 0; i < 6; i++) {
      const yy = 308 + i * 24;
      if (kind === "chili") {
        if (A("chili") && i === 3) continue;
        c.save(); c.translate(sx + (i % 2 ? 8 : -8), yy); c.rotate(i % 2 ? .5 : -.5);
        ell(c, 0, 8, 6.5, 15, "#d63a2a"); ell(c, -2, 3, 2.4, 8, "rgba(255,255,255,.4)");
        poly(c, [[-4, -6], [4, -6], [0, -13]], "#229954"); c.restore();
      } else {
        ell(c, sx + (i % 2 ? 7 : -7), yy + 6, 9, 12, "#f3e6cf");
        line(c, sx + (i % 2 ? 7 : -7), yy - 6, sx + (i % 2 ? 7 : -7), yy - 13, "#c9b48a", 2.4);
      }
    }
  }
  // the great pot
  shadow(c, 310, 528, 128, 15);
  glow(c, 310, 448, 150, "rgba(255,150,50,.20)");
  steam(c, 310, 356, 74, "rgba(235,250,248,.8)", A("steam") ? -1 : 1);
  ell(c, 310, 452, 112, 78, "#37424c");
  ell(c, 310, 436, 112, 66, "#4a5864");
  ell(c, 310, 424, 98, 52, "#5d6d7a");
  ell(c, 310, 420, 90, 45, "#e8a33c");
  ell(c, 310, 420, 90, 45, "rgba(255,220,140,.35)");
  const r1 = rng(88);
  for (let i = 0; i < 26; i++) {
    const a = r1() * TAU, rad = Math.sqrt(r1());
    ell(c, 310 + Math.cos(a) * rad * 78, 420 + Math.sin(a) * rad * 36, 7 + r1() * 8, 3.4, i % 3 ? "#f7d774" : "#c0392b", a);
  }
  for (let i = 0; i < 7; i++) ell(c, 252 + i * 19, 406 + (i % 2) * 12, 9, 5, "#fdf3da", i * .4);
  // ladle + lifted noodles
  line(c, 392, 330, 344, 408, "#8a5a2b", 7);
  ell(c, 340, 414, 17, 10, "#a9742c", .5);
  c.strokeStyle = "#f7d774"; c.lineWidth = 3.4;
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.moveTo(330 + i * 5, 412);
    c.quadraticCurveTo(326 + i * 6, 442, 332 + i * 5, 466); c.stroke();
  }
  // lid leaning beside, knob is a difference
  ell(c, 196, 486, 52, 30, "#5d6d7a", -.35); ell(c, 196, 480, 44, 23, "#71828f", -.35);
  circ(c, 196, 462, 10, A("knob") ? "#8e44ad" : "#e8b45a");
  circ(c, 192, 458, 3.4, "rgba(255,255,255,.8)");
  // burner flames
  for (let i = 0; i < 9; i++) {
    const fx = 238 + i * 18;
    poly(c, [[fx - 8, 532], [fx, 506 - (i % 3) * 6], [fx + 8, 532]], i % 2 ? "#ff8c42" : "#ffd35e");
  }
  counterFront(c, 540);
  // bowls on the counter
  const bowl = (x, y, s, egg) => {
    shadow(c, x, y + 16, 44 * s, 7);
    poly(c, [[x - 46 * s, y], [x + 46 * s, y], [x + 30 * s, y + 30 * s], [x - 30 * s, y + 30 * s]], "#fdf6e9");
    ell(c, x, y, 46 * s, 13 * s, "#e8a33c");
    c.strokeStyle = "#f7d774"; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - 22 * s + i * 14 * s, y, 8 * s, .2, 2.9); c.stroke(); }
    ell(c, x - 20 * s, y - 2, 10 * s, 6 * s, "#57cc99", -.4);
    if (egg) { ell(c, x + 18 * s, y - 3, 12 * s, 8.5 * s, "#fff8ea"); circ(c, x + 18 * s, y - 3, 5 * s, "#f39c2c"); }
    c.fillStyle = "#b23a2e"; c.fillRect(x - 46 * s, y + 8 * s, 92 * s, 4.4 * s);
    line(c, x + 22 * s, y - 4, x + 52 * s, y - 30 * s, "#8a5a2b", 3.4);
    line(c, x + 30 * s, y - 2, x + 58 * s, y - 24 * s, "#8a5a2b", 3.4);
  };
  bowl(140, 566, 1, !A("egg"));
  bowl(268, 578, .82, true);
  // steamer stack
  for (let i = 0; i < 3; i++) {
    ell(c, 392, 592 - i * 21, 47, 15, i % 2 ? "#d9b078" : "#c9a05e");
    c.strokeStyle = "rgba(120,80,30,.55)"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(392, 592 - i * 21, 47, 15, 0, .15, Math.PI - .15); c.stroke();
  }
  ell(c, 392, 528, 40, 13, "#e6c48c");
  for (let i = 0; i < 5; i++) ell(c, 366 + i * 13, 526 - (i % 2) * 5, 8, 6, "#fff6e0");
  steam(c, 392, 512, 40, "rgba(235,250,248,.55)");
  // crates + cat with scarf
  crate(c, 470, 556, 118, 84); crate(c, 486, 486, 92, 72, "#8a5f30");
  for (let i = 0; i < 6; i++) circ(c, 496 + (i % 3) * 30, 548 - Math.floor(i / 3) * 4, 13, i % 2 ? "#f39c2c" : "#e67e22");
  cat(c, 534, 490, 44, "#4c5768", !A("scarf"), true);
  // stool front-left, cushion is a difference
  shadow(c, 54, 656, 42, 8);
  ell(c, 54, 622, 40, 14, A("stool") ? "#1e9e7a" : "#c0392b");
  ell(c, 54, 617, 40, 13, A("stool") ? "#27c79a" : "#e74c3c");
  for (const dx of [-26, 26]) line(c, 54 + dx, 630, 54 + dx * 1.25, 660, "#6e4520", 6);
  plantPot(c, 592, 664, 34, "#37b06a", "#2471a3");
  vignette(c);
}

/* ---------- scene 2 · Spice & Tea Cart ---------- */
function paintSpice(c, alt) {
  const A = id => alt.has(id);
  grad(c, 0, 0, W, H, [[0, "#4a2138"], [.55, "#5e2a3a"], [1, "#331626"]]);
  for (let x = 0; x < W; x += 52) { c.fillStyle = "rgba(255,210,160,.05)"; c.fillRect(x, 96, 26, 430); }
  speckle(c, 57, 300, 0, 96, W, 540, "#ffd9a0", .05);
  // pointed canopy
  for (let i = 0; i < 10; i++) {
    poly(c, [[310, 6], [i * 66 - 20, 108], [i * 66 + 46, 108]], i % 2 ? "#f0d3a0" : "#8e2a4e");
  }
  circ(c, 310, 10, 9, "#e8b45a"); star4(c, 310, 10, 17, "rgba(255,211,94,.8)");
  for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(i * 66 + 13, 108, 33, 0, Math.PI); c.fillStyle = i % 2 ? "#f0d3a0" : "#8e2a4e"; c.fill(); }
  stringLights(c, 138, 26, 12, 23, -1, ["#ffd35e", "#ffb84d", "#ff9d9d"]);
  signBoard(c, 310, 196, 262, 58, "SPICE & TEA", "ground at dusk · brewed by moonlight", "#3d1e2e");
  lantern(c, 76, 238, 34, "#e67e22", "rgba(110,50,8,.45)", "茶");
  lantern(c, 548, 238, 34, "#c0392b", "rgba(90,20,10,.45)", "香");
  // shelves of jars both sides
  for (const sx of [36, 452]) {
    for (const sy of [330, 428]) {
      c.fillStyle = "#5e3a1e"; c.fillRect(sx, sy, 132, 9);
      c.fillStyle = "rgba(255,235,190,.3)"; c.fillRect(sx, sy, 132, 3);
    }
  }
  jar(c, 62, 282, 36, 46, "rgba(240,220,190,.45)", "#8e2a4e", "#c0392b");
  jar(c, 104, 276, 38, 52, "rgba(240,220,190,.45)", A("lid") ? "#1abc9c" : "#b7950b", "#f39c2c");
  jar(c, 146, 284, 34, 44, "rgba(240,220,190,.45)", "#2471a3", "#57cc99");
  jar(c, 62, 380, 36, 46, "rgba(240,220,190,.45)", "#7d3c98", "#8e44ad");
  jar(c, 104, 374, 38, 52, "rgba(240,220,190,.45)", "#c0392b", "#e67e22");
  jar(c, 146, 382, 34, 44, "rgba(240,220,190,.45)", "#1e8449", "#2e9e62");
  bottle(c, 478, 330, 62, "#935116"); bottle(c, 512, 330, 72, "#6c3483"); bottle(c, 546, 330, 56, "#117a65");
  jar(c, 482, 382, 36, 44, "rgba(240,220,190,.45)", "#b7950b", "#d4ac0d");
  jar(c, 524, 376, 38, 50, "rgba(240,220,190,.45)", "#a93226", "#cb4335");
  plantPot(c, 574, 428, 36, "#57cc99", "#8e2a4e");
  // herb bundles hanging centre-left / right
  for (const [hx, gone] of [[238, A("herb")], [382, false]]) {
    line(c, hx, 228, hx, 256, "rgba(40,24,10,.85)", 2.4);
    if (!gone) for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + (i - 4) * .17;
      line(c, hx, 258, hx + Math.cos(a) * 46, 258 + Math.sin(a) * 46, "#2e7d4f", 3.4);
      ell(c, hx + Math.cos(a) * 48, 258 + Math.sin(a) * 48, 9, 4.6, i % 2 ? "#37b06a" : "#57cc99", a);
    }
    circ(c, hx, 256, 6, "#a9742c");
  }
  // brass scale centre
  shadow(c, 310, 512, 92, 12);
  line(c, 310, 300, 310, 486, "#a9742c", 7);
  poly(c, [[262, 512], [358, 512], [338, 484], [282, 484]], "#8a5a1d");
  circ(c, 310, 292, 13, "#e8b45a"); star4(c, 310, 292, 20, "rgba(255,211,94,.55)");
  const tilt = A("weight") ? .1 : -.045;
  c.save(); c.translate(310, 306); c.rotate(tilt);
  line(c, -108, 0, 108, 0, "#c9963c", 6);
  for (const dx of [-108, 108]) {
    line(c, dx, 0, dx - 26, 52, "rgba(60,40,14,.8)", 2.2);
    line(c, dx, 0, dx + 26, 52, "rgba(60,40,14,.8)", 2.2);
    c.beginPath(); c.ellipse(dx, 56, 40, 13, 0, 0, Math.PI); c.fillStyle = "#d9a441"; c.fill();
    ell(c, dx, 56, 40, 9, "#f2cd7e");
  }
  // spice heap left pan, brass weights right pan
  poly(c, [[-108, 56], [-136, 56], [-108, 18], [-80, 56]], A("heap") ? "#57cc99" : "#e67e22");
  poly(c, [[-108, 56], [-108, 18], [-80, 56]], "rgba(0,0,0,.16)");
  if (!A("weight")) { rr(c, 88, 26, 20, 30, 4); c.fillStyle = "#7a5a24"; c.fill(); circ(c, 98, 22, 7, "#a9742c"); }
  rr(c, 112, 36, 16, 20, 3.4); c.fillStyle = "#8a6a2c"; c.fill();
  c.restore();
  // chalkboard price
  rr(c, 196, 420, 104, 82, 8); c.fillStyle = "#22332e"; c.fill();
  c.strokeStyle = "#8a5a2b"; c.lineWidth = 5; rr(c, 196, 420, 104, 82, 8); c.stroke();
  text(c, "SAFFRON", 248, 442, 14, "#fdf3da", "center", "Trebuchet MS, sans-serif");
  text(c, A("chalk") ? "48" : "42", 248, 472, 26, "#ffd35e", "center", "Trebuchet MS, sans-serif");
  text(c, "per pinch", 248, 492, 10.5, "#a8e6dd", "center", "Trebuchet MS, sans-serif", "600");
  // parrot on perch right
  line(c, 492, 470, 492, 540, "#6e4520", 7); line(c, 462, 472, 524, 472, "#8a5a2b", 7);
  const parrot = A("parrot") ? "#2471a3" : "#27ae60";
  ell(c, 494, 438, 21, 30, parrot, .18);
  circ(c, 486, 406, 16, parrot);
  poly(c, [[472, 404], [454, 412], [472, 420]], "#f39c2c");
  circ(c, 482, 402, 3.6, "#fff"); circ(c, 482, 402, 1.9, "#14181d");
  ell(c, 500, 440, 13, 24, A("parrot") ? "#7d3c98" : "#e74c3c", .3);
  poly(c, [[502, 462], [522, 522], [508, 524], [492, 468]], A("parrot") ? "#1a5276" : "#1e8449");
  ell(c, 488, 430, 10, 16, "rgba(255,255,255,.22)", .2);
  counterFront(c, 540, "#5e3a1e", "#472a14");
  // spice sacks with coloured cones along the counter
  const sacks = [[70, "#c0392b"], [150, "#f39c2c"], [232, A("cone") ? "#57cc99" : "#8e44ad"], [392, "#e67e22"], [474, "#d4ac0d"]];
  for (const [sx, col] of sacks) {
    shadow(c, sx, 640, 44, 8);
    poly(c, [[sx - 40, 640], [sx - 34, 578], [sx + 34, 578], [sx + 40, 640]], "#c9a876");
    poly(c, [[sx - 40, 640], [sx - 34, 578], [sx, 578], [sx, 640]], "rgba(0,0,0,.13)");
    ell(c, sx, 578, 35, 11, "#a98a5c");
    poly(c, [[sx - 30, 578], [sx, 522], [sx + 30, 578]], col);
    poly(c, [[sx, 522], [sx + 30, 578], [sx + 4, 578]], "rgba(0,0,0,.18)");
    speckle(c, sx, 40, sx - 26, 536, sx + 26, 576, "#fff", .18);
    rr(c, sx - 19, 600, 38, 22, 3); c.fillStyle = "#fdf3da"; c.fill();
    line(c, sx - 12, 608, sx + 12, 608, "#8a6a44", 2.6); line(c, sx - 8, 616, sx + 8, 616, "#8a6a44", 2.6);
  }
  // teapot + cups front centre
  shadow(c, 312, 638, 58, 9);
  ell(c, 312, 606, 46, 34, "#117a65"); ell(c, 312, 592, 34, 20, "#17a589");
  circ(c, 312, 574, 8, "#e8b45a");
  poly(c, [[270, 600], [238, 578], [246, 566], [276, 586]], "#0e6655");
  c.beginPath(); c.arc(362, 604, 20, -1.2, 1.25); c.strokeStyle = "#0e6655"; c.lineWidth = 8; c.stroke();
  star4(c, 312, 606, 13, "#ffd35e");
  steam(c, 244, 560, 34, "rgba(235,250,248,.6)");
  for (const [cx, gone] of [[398, false], [438, A("cup")]]) {
    if (gone) continue;
    poly(c, [[cx - 17, 612], [cx + 17, 612], [cx + 12, 634], [cx - 12, 634]], "#fdf6e9");
    ell(c, cx, 612, 17, 5.5, "#b9770e");
    c.fillStyle = "#8e2a4e"; c.fillRect(cx - 16, 622, 32, 4);
  }
  cat(c, 560, 648, 34, "#5d4037", false, false);
  vignette(c);
}

/* ---------- scene 3 · Kite & Toy Stall ---------- */
function paintKites(c, alt) {
  const A = id => alt.has(id);
  grad(c, 0, 0, W, H, [[0, "#1b2a5e"], [.55, "#24356e"], [1, "#141f45"]]);
  const r0 = rng(1234);
  for (let i = 0; i < 130; i++) { const x = r0() * W, y = 92 + r0() * 400; circ(c, x, y, .8 + r0() * 1.7, "rgba(255,244,200,.75)"); }
  circ(c, 556, 150, 30, "#fdf3da"); circ(c, 544, 142, 26, "#24356e");
  awning(c, "#2471a3", "#f6d8a8", 0, 72);
  bunting(c, 104, 11, 5);
  signBoard(c, 310, 196, 270, 58, "KITES & WONDERS", "wind-up moons · paper storms", "#1c2c52");
  stringLights(c, 240, 22, 11, 41, -1, ["#ffd35e", "#7fe3d4", "#ff9d9d"]);
  for (const [px, py, rot] of [[206, 300, .5], [420, 286, -.4], [310, 430, .25]]) {
    c.save(); c.translate(px, py); c.rotate(rot);
    poly(c, [[-26, 0], [28, -9], [6, 12]], "#fdf6e9");
    poly(c, [[-26, 0], [6, 12], [-4, 3]], "#d9c8e8");
    c.restore();
  }
  // big diamond kites left + right
  const kite = (x, y, s, colA, colB, tailBows, flipMoon) => {
    line(c, x, y + s, x - 26, y + s + 118, "rgba(255,255,255,.5)", 1.8);
    for (let i = 0; i < tailBows; i++) {
      const tx = x - 6 - i * 6, ty = y + s + 26 + i * 26;
      poly(c, [[tx, ty], [tx - 13, ty - 7], [tx - 13, ty + 8]], i % 2 ? colB : colA);
      poly(c, [[tx, ty], [tx + 13, ty - 7], [tx + 13, ty + 8]], i % 2 ? colA : colB);
    }
    poly(c, [[x, y - s], [x + s * .72, y], [x, y + s], [x - s * .72, y]], colA);
    poly(c, [[x, y - s], [x + s * .72, y], [x, y]], colB);
    poly(c, [[x, y + s], [x - s * .72, y], [x, y]], "rgba(0,0,0,.16)");
    line(c, x, y - s, x, y + s, "rgba(30,20,10,.55)", 2.6);
    line(c, x - s * .72, y, x + s * .72, y, "rgba(30,20,10,.55)", 2.6);
    c.save(); c.translate(x, y - s * .34); if (flipMoon) c.scale(-1, 1);
    circ(c, 0, 0, s * .2, "#fdf3da"); circ(c, s * .09, -s * .05, s * .17, colA);
    c.restore();
    star4(c, x, y + s * .42, s * .17, "#ffd35e");
  };
  kite(104, 322, 82, "#e74c3c", "#f2b950", A("tailbow") ? 2 : 4, false);
  kite(516, 322, 82, "#2ec4b6", "#7d5ba6", 4, A("moonflip"));
  kite(310, 318, 58, "#ff7d9c", "#f6d8a8", 3, false);
  // pinwheels on sticks
  const pinwheel = (x, y, s, cols, rot) => {
    line(c, x, y, x, y + 74, "#8a5a2b", 4.4);
    for (let i = 0; i < 6; i++) {
      const a = rot + i * TAU / 6;
      poly(c, [[x, y], [x + Math.cos(a) * s, y + Math.sin(a) * s],
               [x + Math.cos(a + .62) * s * .62, y + Math.sin(a + .62) * s * .62]], cols[i % cols.length]);
    }
    circ(c, x, y, 6.5, "#e8b45a"); circ(c, x - 2, y - 2, 2.2, "#fff3d6");
  };
  pinwheel(196, 452, 40, ["#e74c3c", "#f2b950", "#2ec4b6"], .4);
  pinwheel(428, 452, 40, A("pinwheel") ? ["#2471a3", "#7d5ba6", "#ff7d9c"] : ["#57cc99", "#f2b950", "#e74c3c"], 1.1);
  // balloon bunch centre-left
  const balloons = [[238, 262, "#e74c3c"], [272, 244, "#f2b950"], [258, 292, A("balloon") ? "#2ec4b6" : "#ff7d9c"], [292, 276, "#7d5ba6"]];
  for (const [bx, by, col] of balloons) {
    c.beginPath(); c.moveTo(bx, by + 30); c.quadraticCurveTo(bx + 8, by + 66, 262, 356);
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.7; c.stroke();
    ell(c, bx, by, 23, 29, col); ell(c, bx - 8, by - 11, 7, 11, "rgba(255,255,255,.45)", -.4);
    poly(c, [[bx - 5, by + 29], [bx + 5, by + 29], [bx, by + 37]], col);
  }
  // shelf: toy train, teddy, drum, ball
  c.fillStyle = "#4a3566"; c.fillRect(28, 528, 564, 11);
  c.fillStyle = "rgba(255,235,190,.3)"; c.fillRect(28, 528, 564, 3.4);
  // train
  shadow(c, 118, 532, 86, 8);
  rr(c, 48, 478, 74, 36, 7); c.fillStyle = "#c0392b"; c.fill();
  rr(c, 96, 452, 34, 34, 6); c.fillStyle = "#2471a3"; c.fill();
  rr(c, 102, 459, 20, 17, 3); c.fillStyle = "#bfe8f5"; c.fill();
  c.fillStyle = "#37424c"; c.fillRect(56, 452, 15, 28); ell(c, 63, 450, 13, 6, "#37424c");
  steam(c, 63, 442, 34, "rgba(255,255,255,.65)");
  circ(c, 82, 500, 11, "#f2b950"); text(c, A("trainnum") ? "9" : "7", 82, 501, 14, "#7a3b12", "center", "Trebuchet MS, sans-serif");
  rr(c, 132, 486, 58, 28, 6); c.fillStyle = "#229954"; c.fill();
  for (let i = 0; i < 4; i++) circ(c, 144 + i * 13, 484, 8, ["#f39c2c", "#e74c3c", "#7d3c98", "#2ec4b6"][i]);
  for (const wx of [62, 96, 146, 176]) { circ(c, wx, 520, 11, "#26313a"); circ(c, wx, 520, 4.4, "#e8b45a"); }
  // teddy
  shadow(c, 262, 532, 44, 8);
  ell(c, 262, 492, 34, 38, "#a9744f"); ell(c, 262, 500, 19, 24, "#e6c9a0");
  circ(c, 262, 442, 27, "#a9744f");
  circ(c, 240, 422, 12, "#a9744f"); circ(c, 284, 422, 12, "#a9744f");
  circ(c, 240, 422, 6, "#e6c9a0"); circ(c, 284, 422, 6, "#e6c9a0");
  ell(c, 262, 452, 13, 9.5, "#e6c9a0"); circ(c, 262, 447, 4.6, "#4a2c14");
  circ(c, 251, 438, 3.6, "#241a10"); circ(c, 273, 438, 3.6, "#241a10");
  ell(c, 226, 486, 13, 24, "#a9744f", .5); ell(c, 298, 486, 13, 24, "#a9744f", -.5);
  ell(c, 238, 526, 16, 10, "#a9744f"); ell(c, 286, 526, 16, 10, "#a9744f");
  if (!A("bowtie")) {
    poly(c, [[262, 472], [240, 460], [240, 484]], "#c0392b");
    poly(c, [[262, 472], [284, 460], [284, 484]], "#c0392b");
    circ(c, 262, 472, 6.5, "#922b21");
  }
  // drum + sticks
  shadow(c, 392, 532, 48, 8);
  rr(c, 352, 472, 80, 54, 8); c.fillStyle = A("drum") ? "#2471a3" : "#c0392b"; c.fill();
  ell(c, 392, 472, 40, 11, "#fdf3da"); ell(c, 392, 526, 40, 9, "rgba(0,0,0,.25)");
  c.strokeStyle = "#f2d492"; c.lineWidth = 3;
  for (let i = 0; i < 5; i++) { line(c, 360 + i * 16, 480, 368 + i * 16, 518, "#f2d492", 3); line(c, 368 + i * 16, 480, 360 + i * 16, 518, "#f2d492", 3); }
  line(c, 372, 470, 344, 428, "#c9a05e", 5); circ(c, 342, 426, 7, "#e74c3c");
  line(c, 412, 470, 440, 428, "#c9a05e", 5); circ(c, 442, 426, 7, "#e74c3c");
  // striped ball + yo-yos + books right
  shadow(c, 492, 532, 36, 8);
  circ(c, 492, 494, 36, "#f2b950");
  c.save(); c.beginPath(); c.arc(492, 494, 36, 0, TAU); c.clip();
  c.fillStyle = A("ball") ? "#2ec4b6" : "#e74c3c";
  c.fillRect(492 - 36, 494 - 9, 72, 18);
  c.fillStyle = "#2471a3"; c.fillRect(492 - 9, 494 - 36, 18, 72);
  ell(c, 478, 476, 12, 7, "rgba(255,255,255,.55)", -.6);
  c.restore();
  bookRow(c, 536, 528, 4, 31, 64);
  counterFront(c, 546, "#3d2c5e", "#2c1f47");
  // front row: spinning tops, marbles jar, toy boat
  for (const [tx, col] of [[92, "#e74c3c"], [168, "#2ec4b6"], [244, "#f2b950"]]) {
    shadow(c, tx, 632, 30, 7);
    poly(c, [[tx - 28, 586], [tx + 28, 586], [tx, 630]], col);
    ell(c, tx, 586, 28, 8.5, "#fdf3da");
    line(c, tx, 586, tx, 562, "#8a5a2b", 5); circ(c, tx, 558, 7, col);
    c.strokeStyle = "rgba(255,255,255,.65)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(tx - 19, 600); c.lineTo(tx + 19, 600); c.stroke();
  }
  jar(c, 360, 566, 62, 72, "rgba(200,230,250,.4)", "#7d5ba6", null);
  const rm = rng(64);
  for (let i = 0; i < 22; i++) circ(c, 338 + rm() * 44, 592 + rm() * 40, 6.5, ["#e74c3c", "#2ec4b6", "#f2b950", "#ff7d9c", "#57cc99"][i % 5]);
  // toy boat
  shadow(c, 500, 640, 74, 9);
  poly(c, [[436, 606], [564, 606], [540, 640], [460, 640]], "#8a5a2b");
  c.fillStyle = "#c0392b"; c.fillRect(436, 600, 128, 9);
  line(c, 500, 600, 500, 516, "#6e4520", 6);
  poly(c, [[506, 522], [506, 592], [552, 592]], "#fdf3da");
  poly(c, [[494, 532], [494, 592], [458, 592]], "#f2b950");
  poly(c, [[500, 516], [528, 524], [500, 534]], "#e74c3c");
  circ(c, 478, 622, 6, "#ffd35e"); circ(c, 500, 622, 6, "#ffd35e"); circ(c, 522, 622, 6, "#ffd35e");
  cat(c, 76, 664, 30, "#2c3550", false, true);
  vignette(c);
}

/* ---------- scene 4 · Fruit & Flower Stall ---------- */
function paintFruit(c, alt) {
  const A = id => alt.has(id);
  grad(c, 0, 0, W, H, [[0, "#14532d"], [.55, "#1b6a3c"], [1, "#0d3a20"]]);
  for (let x = 0; x < W; x += 46) { c.fillStyle = "rgba(255,255,220,.05)"; c.fillRect(x, 92, 23, 440); }
  speckle(c, 71, 300, 0, 92, W, 540, "#eaffea", .05);
  awning(c, "#1e8449", "#fdf3da", 0, 74);
  stringLights(c, 120, 28, 13, 29, -1, ["#ffd35e", "#a9dfbf", "#ffb84d"]);
  signBoard(c, 310, 192, 280, 58, "ORCHARD & BLOOM", "picked at sunset · still dewy", "#14401f");
  lantern(c, 72, 250, 32, "#f39c2c", "rgba(110,60,8,.45)", "果");
  lantern(c, 552, 250, 32, "#ff7d9c", "rgba(120,30,60,.45)", "花");
  // hanging banana bunch left
  line(c, 150, 232, 150, 262, "rgba(40,60,20,.9)", 4);
  const bananas = A("banana") ? 4 : 6;
  for (let i = 0; i < bananas; i++) {
    const a = -.85 + i * (1.7 / Math.max(1, bananas - 1));
    c.save(); c.translate(150, 264); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(16, 34, 6, 72);
    c.quadraticCurveTo(-4, 36, -8, 2); c.closePath();
    c.fillStyle = i % 2 ? "#f7d774" : "#f2c94c"; c.fill();
    c.strokeStyle = "rgba(150,110,20,.5)"; c.lineWidth = 1.8; c.stroke();
    c.restore();
  }
  circ(c, 150, 262, 8, "#7a5a24");
  // grape clusters right
  for (const gx of [452, 498]) {
    line(c, gx, 232, gx, 256, "rgba(40,60,20,.9)", 3.4);
    ell(c, gx + 12, 252, 15, 8, "#2e9e62", .5);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - (row > 1 ? 1 : 0); i++)
      circ(c, gx - 18 + i * 13 + row * 4, 272 + row * 15, 8.5,
        gx === 498 && A("grapes") ? (row % 2 ? "#7fb069" : "#a7c957") : (row % 2 ? "#7d3c98" : "#9350b8"));
    circ(c, gx - 14, 266, 2.6, "rgba(255,255,255,.7)");
  }
  // butterfly (wing colour is a difference)
  c.save(); c.translate(368, 286); c.rotate(-.25);
  const wing = A("butterfly") ? "#2ec4b6" : "#ff7d9c";
  ell(c, -14, -8, 16, 10, wing, -.6); ell(c, 14, -8, 16, 10, wing, .6);
  ell(c, -11, 8, 12, 8, A("butterfly") ? "#2471a3" : "#e75480", .5);
  ell(c, 11, 8, 12, 8, A("butterfly") ? "#2471a3" : "#e75480", -.5);
  ell(c, 0, 0, 4.4, 14, "#33241a");
  line(c, 0, -12, -10, -24, "#33241a", 2); line(c, 0, -12, 10, -24, "#33241a", 2);
  circ(c, -7, -7, 3, "#fff3d6"); circ(c, 7, -7, 3, "#fff3d6");
  c.restore();
  // flower buckets mid row
  const bucket = (x, y, kinds) => {
    shadow(c, x, y + 58, 46, 8);
    const r = rng(x);
    for (let i = 0; i < 14; i++) {
      const fx = x - 40 + r() * 80, fy = y - 46 - r() * 52;
      line(c, x + (fx - x) * .3, y + 6, fx, fy + 8, "#1e7a48", 3.2);
      ell(c, (x + fx) / 2 + 6, (y + fy) / 2, 10, 4.6, "#37b06a", -.7);
      const kind = kinds[i % kinds.length];
      if (kind === "sun") {
        for (let p = 0; p < 10; p++) {
          const a = p * TAU / 10;
          ell(c, fx + Math.cos(a) * 13, fy + Math.sin(a) * 13, 9, 4.4, "#f7b731", a);
        }
        circ(c, fx, fy, 9.5, "#6e4520");
        for (let d = 0; d < 7; d++) circ(c, fx - 5 + (d % 3) * 5, fy - 4 + Math.floor(d / 3) * 5, 1.5, "#3d2712");
      } else if (kind === "tulip") {
        poly(c, [[fx - 9, fy + 10], [fx - 10, fy - 8], [fx - 4, fy - 2], [fx, fy - 12], [fx + 4, fy - 2], [fx + 10, fy - 8], [fx + 9, fy + 10]], kind === "tulip" ? "#e75480" : "#e74c3c");
      } else {
        for (let p = 0; p < 6; p++) {
          const a = p * TAU / 6;
          ell(c, fx + Math.cos(a) * 8.5, fy + Math.sin(a) * 8.5, 7.5, 5, "#fdf6e9", a);
        }
        circ(c, fx, fy, 5, "#f39c2c");
      }
    }
    poly(c, [[x - 40, y], [x + 40, y], [x + 31, y + 58], [x - 31, y + 58]], "#2a7a8c");
    poly(c, [[x - 40, y], [x, y], [x, y + 58], [x - 31, y + 58]], "rgba(255,255,255,.16)");
    c.fillStyle = "#f2b950"; c.fillRect(x - 37, y + 20, 74, 7);
    c.fillStyle = "#1d5a68"; c.fillRect(x - 42, y - 6, 84, 10);
    c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x - 42, y - 6, 84, 3);
  };
  bucket(108, 448, ["tulip", "daisy"]);
  bucket(310, 458, ["sun", "tulip", "daisy"]);
  bucket(512, 448, ["daisy", "tulip"]);
  // hero sunflower with centre difference, front of middle bucket
  c.save(); c.translate(310, 372);
  for (let p = 0; p < 12; p++) {
    const a = p * TAU / 12;
    ell(c, Math.cos(a) * 26, Math.sin(a) * 26, 17, 7.5, "#f7b731", a);
  }
  circ(c, 0, 0, 19, A("suncentre") ? "#935116" : "#5e3a14");
  const rs = rng(9);
  for (let i = 0; i < 26; i++) { const a = rs() * TAU, rad = Math.sqrt(rs()) * 15; circ(c, Math.cos(a) * rad, Math.sin(a) * rad, 1.9, A("suncentre") ? "#f7d774" : "#33200c"); }
  c.restore();
  counterFront(c, 536, "#4c5e2a", "#39491f");
  // fruit crates front
  const fruitCrate = (x, col, leafMissing) => {
    crate(c, x, 580, 132, 76, "#8a6a3a");
    const r = rng(x * 3);
    for (let i = 0; i < 8; i++) {
      const fx = x + 20 + (i % 4) * 31, fy = 574 - Math.floor(i / 4) * 24 + r() * 5;
      circ(c, fx, fy, 16.5, col);
      ell(c, fx - 6, fy - 7, 5.5, 3.6, "rgba(255,255,255,.5)", -.6);
      line(c, fx, fy - 15, fx + 3, fy - 22, "#5e3a14", 3);
      if (!(leafMissing && i === 5)) ell(c, fx + 10, fy - 20, 8.5, 4.2, "#37b06a", -.5);
    }
  };
  fruitCrate(28, "#f39c2c", A("leaf"));
  fruitCrate(460, "#e74c3c", false);
  // watermelon slices centre
  shadow(c, 310, 650, 88, 10);
  const melon = (x, y, s, seeds) => {
    c.beginPath(); c.arc(x, y, 46 * s, 0, Math.PI); c.closePath();
    c.fillStyle = "#1e8449"; c.fill();
    c.beginPath(); c.arc(x, y, 40 * s, 0, Math.PI); c.closePath(); c.fillStyle = "#d5f0c0"; c.fill();
    c.beginPath(); c.arc(x, y, 35 * s, 0, Math.PI); c.closePath(); c.fillStyle = "#ef5d6a"; c.fill();
    if (seeds) for (const [dx, dy] of [[-20, 14], [-7, 24], [8, 22], [20, 12], [0, 10], [-14, 30], [15, 30]])
      ell(c, x + dx * s, y + dy * s, 2.6 * s, 4 * s, "#33241a");
  };
  melon(268, 596, 1, !A("seeds"));
  melon(356, 604, .82, true);
  ell(c, 310, 588, 52, 30, "#229954"); ell(c, 310, 582, 52, 26, "#27ae60");
  c.strokeStyle = "rgba(10,70,35,.6)"; c.lineWidth = 5;
  for (const dx of [-34, -16, 0, 16, 34]) { c.beginPath(); c.moveTo(310 + dx, 560); c.quadraticCurveTo(310 + dx * 1.12, 588, 310 + dx, 610); c.stroke(); }
  // juice jars + straw difference, price tag
  jar(c, 196, 566, 40, 56, "rgba(255,230,190,.45)", "#c0392b", "#f39c2c", .8);
  if (!A("straw")) line(c, 204, 560, 222, 516, "#e75480", 6);
  jar(c, 424, 566, 40, 56, "rgba(255,230,190,.45)", "#1e8449", "#ef5d6a", .8);
  line(c, 432, 560, 450, 516, "#2ec4b6", 6);
  c.save(); c.translate(112, 540); c.rotate(-.09);
  rr(c, -44, -19, 88, 38, 6); c.fillStyle = "#fdf3da"; c.fill();
  c.strokeStyle = "#b9770e"; c.lineWidth = 2.6; rr(c, -44, -19, 88, 38, 6); c.stroke();
  text(c, A("pricetag") ? "3 for 14" : "3 for 10", 0, 1, 16.5, "#8a3b12", "center", "Trebuchet MS, sans-serif");
  c.restore();
  cat(c, 566, 540, 32, "#8a6a4a", false, true);
  vignette(c);
}

/* ---------- scene 5 · The Moon Reader's Tent ---------- */
function paintFortune(c, alt) {
  const A = id => alt.has(id);
  grad(c, 0, 0, W, H, [[0, "#2c1650"], [.55, "#3b1f63"], [1, "#1e0f38"]]);
  const r0 = rng(2024);
  for (let i = 0; i < 110; i++) { const x = r0() * W, y = 80 + r0() * 430; circ(c, x, y, .8 + r0() * 1.8, "rgba(255,240,200,.8)"); if (i % 9 === 0) star4(c, x, y, 6, "rgba(255,220,140,.8)"); }
  // draped curtain swags
  for (let i = 0; i < 5; i++) {
    const x = i * 128 - 20;
    c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 64, 108, x + 128, 0);
    c.quadraticCurveTo(x + 64, 62, x, 0); c.closePath();
    c.fillStyle = i % 2 ? "#5b2a86" : "#6d359e"; c.fill();
    c.strokeStyle = "#d9a441"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 64, 108, x + 128, 0); c.stroke();
  }
  for (const sx of [0, W]) {
    poly(c, [[sx, 0], [sx + (sx ? -64 : 64), 0], [sx + (sx ? -34 : 34), H], [sx, H]], "#4a2272");
    for (let i = 0; i < 6; i++) line(c, sx + (sx ? -10 - i * 8 : 10 + i * 8), 60, sx + (sx ? -8 - i * 5 : 8 + i * 5), H - 30, "rgba(0,0,0,.28)", 5);
    c.fillStyle = "#d9a441"; c.fillRect(sx ? W - 40 : 26, 330, 14, 40);
  }
  // tassels (one missing is a difference)
  for (let i = 0; i < 5; i++) {
    if (A("tassel") && i === 3) continue;
    const x = i * 128 + 44, y = 78 - Math.abs(i - 2) * 6;
    line(c, x, y - 16, x, y, "#d9a441", 3);
    circ(c, x, y + 3, 6, "#e8b45a");
    for (let k = -2; k <= 2; k++) line(c, x, y + 7, x + k * 4.4, y + 30, "#d9a441", 2.4);
  }
  signBoard(c, 310, 150, 292, 58, "THE MOON READER", "fortunes · tea leaves · lost keys found", "#2a1548");
  // hanging moon + stars mobile
  line(c, 96, 196, 96, 238, "rgba(255,230,170,.6)", 2);
  c.save(); c.translate(96, 268); if (A("moonflip")) c.scale(-1, 1);
  circ(c, 0, 0, 30, "#f7d774"); circ(c, 13, -7, 25, "#341b5c");
  circ(c, -14, 12, 4, "rgba(180,130,40,.5)"); circ(c, -6, -16, 3, "rgba(180,130,40,.5)");
  c.restore();
  for (const [sx, sy, s] of [[150, 232, 13], [66, 326, 10], [140, 340, 8]]) {
    line(c, sx, sy - 42, sx, sy - s, "rgba(255,230,170,.5)", 1.8);
    star4(c, sx, sy, s, "#ffd35e");
  }
  // owl on a stand right
  line(c, 524, 396, 524, 520, "#4a2c5e", 8); line(c, 488, 398, 562, 398, "#6d359e", 8);
  ell(c, 524, 352, 36, 46, "#7a5a8e"); ell(c, 524, 366, 23, 31, "#cdb4dd");
  circ(c, 524, 306, 29, "#8a6aa0");
  poly(c, [[500, 288], [496, 262], [518, 280]], "#7a5a8e");
  poly(c, [[548, 288], [552, 262], [530, 280]], "#7a5a8e");
  circ(c, 512, 304, 11, "#fdf3da"); circ(c, 536, 304, 11, "#fdf3da");
  if (A("owlwink")) { line(c, 505, 304, 519, 304, "#33241a", 3.4); }
  else { circ(c, 512, 304, 5, "#241a30"); circ(c, 510, 302, 1.7, "#fff"); }
  circ(c, 536, 304, 5, "#241a30"); circ(c, 534, 302, 1.7, "#fff");
  poly(c, [[518, 314], [530, 314], [524, 324]], "#f39c2c");
  ell(c, 490, 352, 14, 34, "#6a4a7e", .24); ell(c, 558, 352, 14, 34, "#6a4a7e", -.24);
  for (let i = 0; i < 4; i++) ell(c, 512 + (i % 2) * 24, 348 + Math.floor(i / 2) * 20, 7, 4.4, "rgba(90,60,110,.55)");
  line(c, 510, 396, 510, 406, "#f39c2c", 4); line(c, 538, 396, 538, 406, "#f39c2c", 4);
  // potion shelf left
  c.fillStyle = "#3d2160"; c.fillRect(52, 452, 150, 10);
  bottle(c, 82, 452, 78, A("potion") ? "#e75480" : "#2ec4b6");
  bottle(c, 122, 452, 62, "#7d3c98"); bottle(c, 158, 452, 86, "#2471a3");
  jar(c, 192, 404, 30, 46, "rgba(220,200,250,.4)", "#d9a441", "#ffd35e", .7);
  bookRow(c, 58, 540, 6, 47, 66);
  c.fillStyle = "#3d2160"; c.fillRect(52, 540, 150, 10);
  // crystal ball on draped table, centre
  shadow(c, 310, 648, 190, 16);
  poly(c, [[150, 512], [470, 512], [506, 672], [114, 672]], "#5b2a86");
  poly(c, [[150, 512], [310, 512], [310, 672], [114, 672]], "rgba(255,255,255,.06)");
  for (let i = 0; i < 7; i++) line(c, 168 + i * 47, 518, 150 + i * 54, 668, "rgba(0,0,0,.25)", 6);
  ell(c, 310, 512, 162, 26, "#6d359e"); ell(c, 310, 506, 162, 24, "#7d44b0");
  for (let i = 0; i < 9; i++) star4(c, 190 + i * 30, 566 + (i % 3) * 34, 7, "rgba(255,211,94,.75)");
  glow(c, 310, 392, 168, "rgba(150,110,255,.42)");
  // stand
  poly(c, [[262, 506], [358, 506], [336, 462], [284, 462]], "#8a5a1d");
  ell(c, 310, 462, 52, 13, "#d9a441"); ell(c, 310, 506, 58, 11, "#6e4520");
  for (const dx of [-38, 0, 38]) circ(c, 310 + dx, 486, 7, "#e75480");
  // the ball
  const bg = c.createRadialGradient(278, 348, 12, 310, 392, 86);
  bg.addColorStop(0, "rgba(235,225,255,.95)"); bg.addColorStop(.45, "rgba(150,120,235,.78)"); bg.addColorStop(1, "rgba(70,40,140,.92)");
  c.beginPath(); c.arc(310, 392, 82, 0, TAU); c.fillStyle = bg; c.fill();
  c.save(); c.beginPath(); c.arc(310, 392, 82, 0, TAU); c.clip();
  const rb = rng(515);
  for (let i = 0; i < 42; i++) { const x = 240 + rb() * 140, y = 322 + rb() * 140; circ(c, x, y, 1 + rb() * 2.4, "rgba(255,255,255,.85)"); }
  ell(c, 310, 448, 86, 34, "rgba(190,160,255,.35)");
  if (A("crystal")) { star4(c, 310, 392, 34, "#ffe9a8"); star4(c, 310, 392, 17, "#fff7dd"); }
  else {
    circ(c, 310, 392, 30, "#ffe9a8"); circ(c, 326, 382, 25, "rgba(110,80,200,.92)");
    star4(c, 348, 356, 11, "#fff7dd");
  }
  ell(c, 272, 344, 30, 15, "rgba(255,255,255,.65)", -.65);
  c.restore();
  c.beginPath(); c.arc(310, 392, 82, 0, TAU); c.strokeStyle = "rgba(230,215,255,.75)"; c.lineWidth = 2.6; c.stroke();
  // candles either side (one flame snuffed is a difference)
  const candle = (x, y, h, lit) => {
    shadow(c, x, y + 6, 30, 7);
    rr(c, x - 15, y - h, 30, h, 6); c.fillStyle = "#f3e6cf"; c.fill();
    c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(x + 6, y - h, 9, h);
    ell(c, x, y - h, 15, 5, "#fff6e0");
    for (const dx of [-9, 4, 11]) { rr(c, x + dx - 3, y - h, 6, 16 + Math.abs(dx), 3); c.fillStyle = "#f3e6cf"; c.fill(); }
    ell(c, x, y + 3, 27, 8, "#8a5a1d");
    if (lit) {
      glow(c, x, y - h - 20, 52, "rgba(255,180,70,.5)");
      ell(c, x, y - h - 17, 8.5, 17, "#ffb84d"); ell(c, x, y - h - 13, 4.4, 10, "#ffe9a8");
    } else {
      c.strokeStyle = "rgba(220,220,235,.65)"; c.lineWidth = 3; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, y - h - 4); c.quadraticCurveTo(x + 10, y - h - 22, x + 2, y - h - 40); c.stroke();
    }
  };
  candle(196, 512, 74, !A("candle"));
  candle(424, 512, 92, true);
  candle(466, 518, 56, true);
  // tarot fan on the table (card symbol is a difference)
  for (const i of [0, 4, 1, 3, 2]) {
    c.save(); c.translate(310, 612); c.rotate((i - 2) * .21); c.translate(0, -52);
    rr(c, -27, -42, 54, 84, 7); c.fillStyle = "#fdf3da"; c.fill();
    c.strokeStyle = "#7d44b0"; c.lineWidth = 2.6; rr(c, -27, -42, 54, 84, 7); c.stroke();
    rr(c, -21, -36, 42, 72, 5); c.fillStyle = ["#2c1650", "#5b2a86", "#1b2a5e", "#6d1f4d", "#14401f"][i]; c.fill();
    if (i === 2) {
      if (A("card")) heart(c, 0, -2, 15, "#ff7d9c");
      else { circ(c, 0, -4, 14, "#ffd35e"); circ(c, 0, -4, 9, "#f39c2c"); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; line(c, Math.cos(a) * 16, -4 + Math.sin(a) * 16, Math.cos(a) * 22, -4 + Math.sin(a) * 22, "#ffd35e", 3); } }
    } else if (i % 2) star4(c, 0, -4, 14, "#ffe9a8");
    else { circ(c, 0, -4, 13, "#f7d774"); circ(c, 6, -8, 11, ["#2c1650", "#5b2a86", "#1b2a5e", "#6d1f4d", "#14401f"][i]); }
    text(c, ["I", "II", "III", "IV", "V"][i], 0, 28, 12, "#ffe9a8", "center", "Georgia, serif");
    c.restore();
  }
  // rug diamonds (one colour is a difference)
  for (let i = 0; i < 6; i++) {
    const x = 92 + i * 88;
    poly(c, [[x, 646], [x + 24, 660], [x, 672], [x - 24, 660]], i === 4 && A("rug") ? "#2ec4b6" : "#d9a441");
  }
  cat(c, 92, 640, 34, "#241a30", false, true);
  vignette(c);
}

/* ---------- scene 6 · Sugar Moon Bakery (rooftop finale) ---------- */
function paintBakery(c, alt) {
  const A = id => alt.has(id);
  grad(c, 0, 0, W, H, [[0, "#2a1a4a"], [.5, "#4a2560"], [1, "#241238"]]);
  const r0 = rng(777);
  for (let i = 0; i < 90; i++) circ(c, r0() * W, 84 + r0() * 300, .8 + r0() * 1.7, "rgba(255,240,200,.8)");
  circ(c, 74, 150, 27, "#fdf3da"); circ(c, A("moonphase") ? 58 : 86, 142, 23, "#38205c");
  // ferris wheel backdrop right
  const fx = 468, fy = 268, fr = 138;
  glow(c, fx, fy, 190, "rgba(255,140,190,.18)");
  line(c, fx, fy, fx - 84, 512, "rgba(200,170,230,.75)", 7);
  line(c, fx, fy, fx + 84, 512, "rgba(200,170,230,.75)", 7);
  c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.strokeStyle = "rgba(255,205,230,.9)"; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.arc(fx, fy, fr * .68, 0, TAU); c.strokeStyle = "rgba(255,205,230,.45)"; c.lineWidth = 3; c.stroke();
  const cabinCols = ["#e74c3c", "#f2b950", "#2ec4b6", "#ff7d9c", "#57cc99", "#7d5ba6", "#f39c2c", "#2471a3"];
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + .2, x = fx + Math.cos(a) * fr, y = fy + Math.sin(a) * fr;
    line(c, fx, fy, x, y, "rgba(230,200,245,.55)", 3);
    circ(c, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 4.4, "#ffd35e");
    const col = i === 2 && A("cabin") ? "#fdf3da" : cabinCols[i];
    line(c, x, y, x, y + 12, "rgba(230,200,245,.8)", 3);
    rr(c, x - 19, y + 12, 38, 30, 9); c.fillStyle = col; c.fill();
    rr(c, x - 13, y + 18, 26, 15, 4); c.fillStyle = "rgba(255,244,200,.92)"; c.fill();
    poly(c, [[x - 21, y + 13], [x, y + 1], [x + 21, y + 13]], "rgba(0,0,0,.3)");
  }
  circ(c, fx, fy, 17, "#e8b45a"); star4(c, fx, fy, 24, "rgba(255,211,94,.8)");
  awning(c, "#8e2a5c", "#fdf3da", 0, 72);
  bunting(c, 102, 11, 11, A("flag") ? 7 : -1);
  signBoard(c, 196, 178, 252, 58, "SUGAR MOON", A("signsub") ? "cakes · cocoa · open till 9" : "cakes · cocoa · open till 8", "#3d1740");
  lantern(c, 64, 268, 30, "#ff7d9c", "rgba(120,30,60,.45)", "甘");
  // gingerbread house left
  shadow(c, 128, 512, 96, 12);
  rr(c, 58, 398, 140, 110, 8); c.fillStyle = "#9c5a2e"; c.fill();
  speckle(c, 31, 90, 58, 398, 198, 508, "#5e3418", .2);
  poly(c, [[44, 404], [128, 322], [212, 404]], "#7a4423");
  c.strokeStyle = "#fdf6e9"; c.lineWidth = 9; c.lineCap = "round";
  c.beginPath(); c.moveTo(48, 400); c.lineTo(128, 326); c.lineTo(208, 400); c.stroke();
  for (let i = 0; i < 7; i++) circ(c, 62 + i * 22, 392 - Math.abs(i - 3) * -0 - (3 - Math.abs(i - 3)) * 21, 6, ["#e74c3c", "#2ec4b6", "#f2b950"][i % 3]);
  rr(c, 108, 448, 40, 60, 16); c.fillStyle = "#5e3418"; c.fill();
  circ(c, 140, 480, 4, "#ffd35e");
  for (const wx of [82, 174]) {
    rr(c, wx - 16, 428, 32, 32, 6);
    c.fillStyle = wx === 174 && A("window") ? "#3a2a1a" : "#ffd98a"; c.fill();
    c.strokeStyle = "#fdf6e9"; c.lineWidth = 4; rr(c, wx - 16, 428, 32, 32, 6); c.stroke();
    line(c, wx, 428, wx, 460, "#fdf6e9", 3.4); line(c, wx - 16, 444, wx + 16, 444, "#fdf6e9", 3.4);
  }
  circ(c, 128, 386, 13, "#fdf6e9"); heart(c, 128, 386, 7.5, "#e75480");
  // cake stand centre with dome
  shadow(c, 310, 528, 96, 12);
  ell(c, 310, 512, 92, 15, "#d9c8e8"); ell(c, 310, 506, 92, 14, "#efe6f7");
  line(c, 310, 512, 310, 532, "#b8a4cc", 9); ell(c, 310, 536, 44, 9, "#b8a4cc");
  // layered cake
  rr(c, 248, 452, 124, 52, 9); c.fillStyle = "#fdf0f5"; c.fill();
  rr(c, 248, 486, 124, 18, 8); c.fillStyle = "#f6c6d8"; c.fill();
  rr(c, 264, 410, 92, 46, 9); c.fillStyle = "#fff7ea"; c.fill();
  c.fillStyle = "#ff9ebb";
  c.beginPath(); c.moveTo(264, 410); c.lineTo(356, 410); c.lineTo(356, 424);
  for (let i = 0; i < 6; i++) c.quadraticCurveTo(348 - i * 15, 438, 341 - i * 15, 424);
  c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) circ(c, 258 + i * 17.5, 470, 6.5, ["#e75480", "#7d3c98", "#2ec4b6"][i % 3]);
  if (!A("cherry")) {
    circ(c, 310, 396, 13, "#d63a4a"); ell(c, 305, 390, 4.6, 3, "rgba(255,255,255,.75)", -.6);
    c.beginPath(); c.moveTo(312, 385); c.quadraticCurveTo(324, 368, 336, 366);
    c.strokeStyle = "#5e3a14"; c.lineWidth = 3.4; c.stroke();
    ell(c, 340, 368, 10, 5, "#37b06a", -.4);
  }
  for (const dx of [-34, 34]) { circ(c, 310 + dx, 404, 9, "#d63a4a"); ell(c, 306 + dx, 400, 3.4, 2.2, "rgba(255,255,255,.75)", -.6); }
  // glass dome arc + knob difference
  c.beginPath(); c.ellipse(310, 506, 104, 138, 0, Math.PI, TAU);
  c.strokeStyle = "rgba(220,240,255,.55)"; c.lineWidth = 3.4; c.stroke();
  c.beginPath(); c.ellipse(310, 506, 104, 138, 0, Math.PI * 1.08, Math.PI * 1.42);
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 6; c.stroke();
  circ(c, 310, 362, 11, A("domeknob") ? "#2ec4b6" : "#e8b45a");
  circ(c, 306, 358, 3.6, "rgba(255,255,255,.85)");
  counterFront(c, 546, "#5e2a4e", "#47203c");
  // cupcake tiers left front
  shadow(c, 104, 646, 76, 9);
  ell(c, 104, 632, 74, 13, "#d9c8e8"); ell(c, 104, 592, 56, 11, "#e6daf2"); ell(c, 104, 556, 40, 9, "#efe6f7");
  line(c, 104, 560, 104, 632, "#b8a4cc", 7);
  const cupcake = (x, y, s, frost) => {
    poly(c, [[x - 17 * s, y], [x + 17 * s, y], [x + 12 * s, y + 24 * s], [x - 12 * s, y + 24 * s]], "#c9963c");
    for (let i = -2; i <= 2; i++) line(c, x + i * 6.4 * s, y + 2, x + i * 4.6 * s, y + 22 * s, "rgba(110,70,20,.55)", 2.2);
    ell(c, x, y - 4 * s, 18 * s, 10 * s, frost);
    ell(c, x, y - 13 * s, 12.5 * s, 8.5 * s, frost);
    ell(c, x, y - 21 * s, 7 * s, 6 * s, frost);
    circ(c, x, y - 29 * s, 4.6 * s, "#d63a4a");
    for (let i = 0; i < 5; i++) circ(c, x - 11 * s + i * 5.5 * s, y - 8 * s + (i % 2) * 4 * s, 1.7 * s, "#fff");
  };
  cupcake(104, 540, .92, "#ff9ebb");
  cupcake(72, 578, .95, "#a8e6dd"); cupcake(138, 578, .95, A("frosting") ? "#7d5ba6" : "#ffd35e");
  cupcake(56, 618, 1, "#ff9ebb"); cupcake(104, 620, 1, "#fdf6e9"); cupcake(152, 618, 1, "#a8e6dd");
  // lollipop jar centre-right
  jar(c, 300, 576, 76, 70, "rgba(240,220,250,.4)", "#8e2a5c", null);
  const lollis = [[272, 512, "#e74c3c"], [300, 496, A("lollipop") ? "#2ec4b6" : "#ff7d9c"], [328, 512, "#f2b950"], [286, 532, "#7d5ba6"], [316, 532, "#57cc99"]];
  for (const [lx, ly, col] of lollis) {
    line(c, lx, ly + 20, 300 + (lx - 300) * .4, 620, "#fdf6e9", 4.4);
    circ(c, lx, ly, 23, col);
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 4;
    c.beginPath();
    for (let t = 0; t < TAU * 2.2; t += .35) {
      const rad = 2 + t * 2.6, px = lx + Math.cos(t) * rad, py = ly + Math.sin(t) * rad;
      if (t === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    ell(c, lx - 8, ly - 10, 7, 4, "rgba(255,255,255,.5)", -.6);
  }
  // cocoa mugs + baker cat right
  for (const [mx, col] of [[420, "#c0392b"], [470, "#2471a3"]]) {
    shadow(c, mx, 644, 32, 7);
    rr(c, mx - 24, 600, 48, 42, 8); c.fillStyle = col; c.fill();
    ell(c, mx, 600, 24, 7.5, "#6e3b1e"); ell(c, mx, 599, 17, 5, "#8a5a2b");
    circ(c, mx - 6, 598, 5.5, "#fdf6e9"); circ(c, mx + 7, 600, 4.4, "#fdf6e9");
    c.beginPath(); c.arc(mx + 30, 620, 13, -1.2, 1.2); c.strokeStyle = col; c.lineWidth = 7; c.stroke();
    steam(c, mx, 588, 30, "rgba(255,240,230,.6)");
    star4(c, mx, 622, 9, "#ffd35e");
  }
  crate(c, 512, 596, 92, 62, "#6d359e");
  cat(c, 556, 598, 38, "#4a3a52", false, true, true);
  vignette(c);
}

/* ---------- scene registry ---------- */
const SCENES = [
  { name: "Lantern Noodle Stall", paint: paintNoodles, diffs: [
    { id: "bulb", x: 213, y: 160, r: 30, label: "a string bulb has gone dark" },
    { id: "lantern", x: 532, y: 208, r: 48, label: "the gold lantern turned jade" },
    { id: "price", x: 140, y: 354, r: 32, label: "dragon soup quietly costs more" },
    { id: "fish", x: 428, y: 312, r: 42, label: "the hanging fish swims the other way" },
    { id: "chili", x: 204, y: 380, r: 32, label: "one chili slipped off the string" },
    { id: "steam", x: 310, y: 318, r: 46, label: "the pot steam curls backwards" },
    { id: "knob", x: 196, y: 462, r: 32, label: "the lid knob turned amethyst" },
    { id: "egg", x: 158, y: 563, r: 34, label: "the egg vanished from the bowl" },
    { id: "scarf", x: 505, y: 467, r: 36, label: "the cat lost its red scarf" },
    { id: "stool", x: 54, y: 620, r: 42, label: "the stool cushion changed colour" },
  ]},
  { name: "Spice & Tea Cart", paint: paintSpice, diffs: [
    { id: "lid", x: 104, y: 272, r: 34, label: "a jar lid turned turquoise" },
    { id: "herb", x: 238, y: 286, r: 42, label: "a herb bundle is missing" },
    { id: "weight", x: 408, y: 340, r: 42, label: "a brass weight left the scale" },
    { id: "chalk", x: 248, y: 472, r: 36, label: "saffron got pricier overnight" },
    { id: "parrot", x: 494, y: 428, r: 48, label: "the parrot changed its feathers" },
    { id: "cone", x: 232, y: 550, r: 44, label: "the purple spice turned green" },
    { id: "cup", x: 438, y: 622, r: 34, label: "a tea cup wandered off" },
    { id: "heap", x: 202, y: 356, r: 40, label: "the spice heap on the scale changed" },
  ]},
  { name: "Kites & Wonders", paint: paintKites, diffs: [
    { id: "balloon", x: 258, y: 292, r: 40, label: "a balloon changed colour" },
    { id: "moonflip", x: 516, y: 294, r: 42, label: "the kite moon faces the other way" },
    { id: "tailbow", x: 92, y: 472, r: 46, label: "two bows fell off the kite tail" },
    { id: "pinwheel", x: 428, y: 452, r: 48, label: "the pinwheel was repainted" },
    { id: "trainnum", x: 82, y: 500, r: 32, label: "the little train renumbered itself" },
    { id: "bowtie", x: 262, y: 472, r: 36, label: "the teddy lost its bow tie" },
    { id: "drum", x: 392, y: 500, r: 50, label: "the drum turned blue" },
    { id: "ball", x: 492, y: 494, r: 46, label: "the ball's stripe changed colour" },
  ]},
  { name: "Orchard & Bloom", paint: paintFruit, diffs: [
    { id: "banana", x: 150, y: 302, r: 54, label: "two bananas are missing" },
    { id: "butterfly", x: 368, y: 286, r: 42, label: "the butterfly changed its wings" },
    { id: "grapes", x: 498, y: 292, r: 46, label: "a bunch of grapes turned green" },
    { id: "suncentre", x: 310, y: 372, r: 44, label: "the sunflower heart changed" },
    { id: "leaf", x: 84, y: 536, r: 36, label: "an orange lost its leaf" },
    { id: "pricetag", x: 112, y: 540, r: 46, label: "the price tag was rewritten" },
    { id: "straw", x: 210, y: 540, r: 38, label: "a straw vanished from the juice" },
    { id: "seeds", x: 268, y: 618, r: 46, label: "the watermelon lost its seeds" },
  ]},
  { name: "The Moon Reader", paint: paintFortune, diffs: [
    { id: "tassel", x: 428, y: 84, r: 38, label: "a curtain tassel is missing" },
    { id: "moonflip", x: 96, y: 268, r: 44, label: "the hanging moon flipped" },
    { id: "owlwink", x: 512, y: 304, r: 34, label: "the owl is winking" },
    { id: "potion", x: 82, y: 414, r: 44, label: "a potion turned pink" },
    { id: "crystal", x: 310, y: 392, r: 58, label: "the crystal ball shows a star" },
    { id: "candle", x: 196, y: 428, r: 42, label: "a candle was snuffed out" },
    { id: "card", x: 310, y: 560, r: 46, label: "the middle card changed its sign" },
    { id: "rug", x: 444, y: 658, r: 38, label: "a rug diamond turned teal" },
  ]},
  { name: "Sugar Moon Bakery", paint: paintBakery, diffs: [
    { id: "moonphase", x: 74, y: 150, r: 42, label: "the moon changed its phase" },
    { id: "flag", x: 419, y: 150, r: 42, label: "a bunting flag is missing" },
    { id: "signsub", x: 196, y: 192, r: 46, label: "the bakery stays open an hour later" },
    { id: "domeknob", x: 310, y: 362, r: 34, label: "the dome knob turned teal" },
    { id: "cherry", x: 310, y: 398, r: 38, label: "the top cherry is gone" },
    { id: "cabin", x: 441, y: 428, r: 42, label: "a ferris cabin turned white" },
    { id: "window", x: 174, y: 444, r: 38, label: "a gingerbread window went dark" },
    { id: "lollipop", x: 300, y: 496, r: 42, label: "a lollipop changed flavour" },
    { id: "frosting", x: 138, y: 562, r: 40, label: "a cupcake got purple frosting" },
  ]},
];

/* ---------- game state ---------- */
const $ = id => document.getElementById(id);
const cvA = $("cvA"), cvB = $("cvB");
const state = {
  scene: 0, found: new Set(), score: 1450, combo: 3, mistakes: 0,
  hints: 3, time: 87, over: false, won: false, cleared: new Set(),
  hintId: null, hintUntil: 0, missMark: null, lens: false, muted: false,
  cross: null, startedAt: Date.now(),
};
const scene = () => SCENES[state.scene];
const remaining = () => scene().diffs.length - state.found.size;

let audio = null;
function tone(freq, t0, dur, type = "sine", gain = .12) {
  if (state.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + t0 + dur);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + t0); o.stop(audio.currentTime + t0 + dur);
  } catch (e) { /* sound is optional */ }
}
const sfx = {
  find: () => { tone(880, 0, .16); tone(1174, .09, .2); tone(1568, .18, .26, "sine", .09); },
  miss: () => tone(196, 0, .22, "triangle", .14),
  hint: () => { tone(1318, 0, .14); tone(1760, .1, .18); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * .11, .34, "sine", .11)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * .16, .3, "triangle", .11)),
};

function drawMarkers(c, now) {
  for (const d of scene().diffs) {
    if (!state.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(now / 320) * .045;
    c.beginPath(); c.arc(d.x, d.y, d.r * .92 * pulse, 0, TAU);
    c.strokeStyle = "rgba(255,211,94,.95)"; c.lineWidth = 4.4; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, d.r * .92 * pulse + 4, 0, TAU);
    c.strokeStyle = "rgba(60,30,5,.55)"; c.lineWidth = 2; c.stroke();
    const bx = d.x + d.r * .66, by = d.y - d.r * .66;
    circ(c, bx, by, 13.5, "#37b06a");
    c.beginPath(); c.arc(bx, by, 13.5, 0, TAU); c.strokeStyle = "#dff5e4"; c.lineWidth = 2.6; c.stroke();
    c.beginPath(); c.moveTo(bx - 6, by + .5); c.lineTo(bx - 1.6, by + 5); c.lineTo(bx + 6.6, by - 5.4);
    c.strokeStyle = "#fff"; c.lineWidth = 3.6; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
  }
  if (state.hintId && now < state.hintUntil) {
    const d = scene().diffs.find(v => v.id === state.hintId);
    if (d) {
      const k = ((now % 900) / 900);
      c.beginPath(); c.arc(d.x, d.y, d.r * (0.55 + k * 0.75), 0, TAU);
      c.strokeStyle = `rgba(127,227,212,${.95 - k * .7})`; c.lineWidth = 5; c.stroke();
      star4(c, d.x, d.y - d.r - 12, 11, "#7fe3d4");
    }
  }
  if (state.missMark && now < state.missMark.until) {
    const { x, y } = state.missMark;
    c.strokeStyle = "#ff6b5e"; c.lineWidth = 6; c.lineCap = "round";
    line(c, x - 15, y - 15, x + 15, y + 15, "#ff6b5e", 6);
    line(c, x + 15, y - 15, x - 15, y + 15, "#ff6b5e", 6);
    c.beginPath(); c.arc(x, y, 25, 0, TAU); c.strokeStyle = "rgba(255,107,94,.65)"; c.lineWidth = 3; c.stroke();
  }
}
function render(now = performance.now()) {
  const alt = new Set(scene().diffs.map(d => d.id));
  for (const [cv, side] of [[cvA, false], [cvB, true]]) {
    const c = cv.getContext("2d");
    c.clearRect(0, 0, W, H);
    scene().paint(c, side ? alt : new Set());
    drawMarkers(c, now);
    if (side && state.cross) {
      const { x, y } = state.cross;
      c.beginPath(); c.arc(x, y, 26, 0, TAU);
      c.strokeStyle = "rgba(255,233,189,.95)"; c.lineWidth = 3; c.stroke();
      line(c, x - 36, y, x - 14, y, "rgba(255,233,189,.9)", 3);
      line(c, x + 14, y, x + 36, y, "rgba(255,233,189,.9)", 3);
      line(c, x, y - 36, x, y - 14, "rgba(255,233,189,.9)", 3);
      line(c, x, y + 14, x, y + 36, "rgba(255,233,189,.9)", 3);
    }
  }
}
function fmtTime(s) { return Math.floor(s / 60) + ":" + String(Math.max(0, s % 60)).padStart(2, "0"); }
function say(msg) { $("message").textContent = msg; }
function syncHud() {
  $("hudRemain").textContent = remaining();
  $("hudFound").textContent = state.found.size + " / " + scene().diffs.length;
  $("hudTime").textContent = fmtTime(state.time);
  $("chipTime").classList.toggle("low", state.time <= 20 && !state.over);
  $("hudScore").textContent = state.score;
  $("hudCombo").textContent = "×" + Math.max(1, state.combo);
  $("hudMiss").textContent = "♥".repeat(Math.max(0, 3 - state.mistakes)) + "♡".repeat(Math.min(3, state.mistakes));
  $("hintLeft").textContent = state.hints + " left · −200";
  $("sceneName").textContent = (state.scene + 1) + " · " + scene().name;
  document.querySelectorAll(".tab").forEach((el, i) => {
    el.classList.toggle("on", i === state.scene);
    el.classList.toggle("done", state.cleared.has(i));
  });
}
function loadScene(i, fresh = true) {
  state.scene = i; state.found = new Set(); state.mistakes = 0;
  state.hints = 3; state.time = 120; state.over = false; state.won = false;
  state.hintId = null; state.missMark = null; state.combo = 0;
  $("overlay").classList.remove("show");
  if (fresh) say(scene().diffs.length + " differences hide in the " + scene().name + ". Click either picture.");
  syncHud(); render();
}
function endScene(won, reason) {
  state.over = true; state.won = won;
  if (won) {
    state.cleared.add(state.scene);
    const bonus = 300 + state.time * 5 + state.hints * 100;
    state.score += bonus;
    $("ovStars").textContent = state.mistakes === 0 && state.hints === 3 ? "★★★" : state.mistakes <= 1 ? "★★☆" : "★☆☆";
    $("ovTitle").textContent = state.cleared.size === SCENES.length ? "Lantern Row Complete!" : "Stall Cleared!";
    $("ovText").textContent = "Every difference found in the " + scene().name +
      ". Time bonus +" + bonus + " · Score " + state.score +
      (state.cleared.size === SCENES.length ? " · All six stalls cleared — the market twins surrender." :
        " · " + state.cleared.size + " of " + SCENES.length + " stalls cleared.");
    $("ovNext").textContent = state.scene === SCENES.length - 1 ? "↻ Back to Stall 1" : "Next Stall →";
    sfx.win();
  } else {
    $("ovStars").textContent = "☆☆☆";
    $("ovTitle").textContent = reason === "time" ? "The Lanterns Dim…" : "The Twin Wins This Round";
    $("ovText").textContent = remaining() + " difference" + (remaining() === 1 ? "" : "s") +
      " still hid in the " + scene().name + ". Score " + state.score + ". Try the stall again.";
    $("ovNext").textContent = "↻ Retry Stall";
    sfx.lose();
  }
  $("overlay").classList.add("show");
  say(won ? "Stall cleared — every difference found." : "The twin keeps " + remaining() + " secret" + (remaining() === 1 ? "" : "s") + ".");
  syncHud(); render();
}
function handleClick(x, y) {
  if (state.over) return "over";
  let best = null, bestDist = 1e9;
  for (const d of scene().diffs) {
    if (state.found.has(d.id)) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r + 13 && dist < bestDist) { best = d; bestDist = dist; }
  }
  if (best) {
    state.found.add(best.id);
    state.combo += 1;
    const pts = 200 + (state.combo - 1) * 50;
    state.score += pts;
    if (state.hintId === best.id) state.hintId = null;
    sfx.find();
    say("Found — " + best.label + ". +" + pts + (remaining() ? " · " + remaining() + " to go." : ""));
    syncHud(); render();
    if (remaining() === 0) endScene(true);
    return "found:" + best.id;
  }
  state.mistakes += 1; state.combo = 0; state.score = Math.max(0, state.score - 100);
  state.missMark = { x, y, until: performance.now() + 950 };
  sfx.miss();
  say(state.mistakes >= 3 ? "Three mistakes — the twin keeps its secrets." :
    "Not there — the twins agree at that spot. −100 · " + (3 - state.mistakes) + " mistakes left.");
  syncHud(); render();
  if (state.mistakes >= 3) endScene(false, "mistakes");
  return "miss";
}
function useHint() {
  if (state.over || state.hints <= 0) { if (state.hints <= 0) say("No hints left in this stall."); return null; }
  const left = scene().diffs.filter(d => !state.found.has(d.id));
  if (!left.length) return null;
  const d = left[Math.floor(Math.random() * left.length)];
  state.hints -= 1; state.score = Math.max(0, state.score - 200); state.combo = 0;
  state.hintId = d.id; state.hintUntil = performance.now() + 2600;
  sfx.hint();
  say("The lanterns flicker near something that changed… −200");
  syncHud(); render();
  return d.id;
}
/* pointer + lens */
function panelPos(cv, ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H, r };
}
for (const [cv, lensId] of [[cvA, "lensA"], [cvB, "lensB"]]) {
  cv.addEventListener("click", ev => { const p = panelPos(cv, ev); handleClick(p.x, p.y); });
  cv.addEventListener("mousemove", ev => {
    const lens = $(lensId);
    if (!state.lens) { lens.style.display = "none"; return; }
    const p = panelPos(cv, ev), panel = cv.parentElement.getBoundingClientRect();
    lens.style.display = "block";
    lens.style.left = (ev.clientX - panel.left - 95) + "px";
    lens.style.top = (ev.clientY - panel.top - 95) + "px";
    const lc = lens.querySelector("canvas").getContext("2d");
    lc.fillStyle = "#123"; lc.fillRect(0, 0, 380, 380);
    lc.drawImage(cv, p.x - 72, p.y - 72, 144, 144, 0, 0, 380, 380);
  });
  cv.addEventListener("mouseleave", () => { $(lensId).style.display = "none"; });
}
$("btnHint").addEventListener("click", useHint);
$("btnRestart").addEventListener("click", () => { loadScene(state.scene); say("Fresh twin, fresh eyes — " + scene().diffs.length + " differences to find."); });
$("ovNext").addEventListener("click", () => {
  if (!state.won) loadScene(state.scene);
  else loadScene((state.scene + 1) % SCENES.length);
});
$("ovAgain").addEventListener("click", () => loadScene(state.scene));
const tabs = $("tabs");
SCENES.forEach((s, i) => {
  const b = document.createElement("button");
  b.className = "tab"; b.textContent = i + 1; b.title = s.name;
  b.addEventListener("click", () => loadScene(i));
  tabs.appendChild(b);
});
document.addEventListener("keydown", ev => {
  const k = ev.key.toLowerCase();
  if (k === "h") useHint();
  else if (k === "r") loadScene(state.scene);
  else if (k === "m") { state.muted = !state.muted; say(state.muted ? "Sound off." : "Sound on."); }
  else if (k === "l") { state.lens = !state.lens; say(state.lens ? "Magnifier on — hover a picture." : "Magnifier off."); }
  else if (/^[1-6]$/.test(k)) loadScene(Number(k) - 1);
  else if (k.startsWith("arrow")) {
    ev.preventDefault();
    state.cross = state.cross || { x: W / 2, y: H / 2 };
    const step = ev.shiftKey ? 42 : 17;
    if (k === "arrowleft") state.cross.x = Math.max(8, state.cross.x - step);
    if (k === "arrowright") state.cross.x = Math.min(W - 8, state.cross.x + step);
    if (k === "arrowup") state.cross.y = Math.max(8, state.cross.y - step);
    if (k === "arrowdown") state.cross.y = Math.min(H - 8, state.cross.y + step);
    render();
  } else if ((k === "enter" || k === " ") && state.cross) {
    ev.preventDefault(); handleClick(state.cross.x, state.cross.y);
  }
});
/* clock + gentle marker pulse */
setInterval(() => {
  if (state.over || params.has("test")) return;
  state.time -= 1;
  if (state.time <= 0) { state.time = 0; syncHud(); endScene(false, "time"); return; }
  syncHud();
}, 1000);
(function loop(now) { render(now); requestAnimationFrame(loop); })(performance.now());

/* ---------- staged states for screenshots + cover ---------- */
function stageCover() {
  state.scene = 0; state.found = new Set(["scarf", "egg", "stool"]);
  state.score = 1450; state.combo = 3; state.mistakes = 0; state.hints = 3;
  state.time = 87; state.over = false;
  say("Three found — seven still hide among the lanterns.");
  syncHud(); render();
}
const shot = params.get("shot");
if (shot && /^scene[1-6]$/.test(shot)) {
  const idx = Number(shot.slice(5)) - 1;
  loadScene(idx, false);
  const staged = idx === 2 ? ["bowtie", "balloon", "drum"] : SCENES[idx].diffs.slice(0, 3).map(d => d.id);
  state.found = new Set(staged); state.score = 980; state.combo = 3; state.time = 74;
  say("Three found — " + remaining() + " still hide in the " + scene().name + ".");
  syncHud(); render();
} else if (shot === "fortune") {
  loadScene(4, false);
  state.found = new Set(["candle", "owlwink", "potion"]); state.score = 1120; state.combo = 3; state.time = 66;
  state.hintId = "crystal"; state.hintUntil = performance.now() + 60000;
  say("The lanterns flicker near something that changed…");
  syncHud(); render();
} else if (shot === "win") {
  loadScene(5, false);
  state.found = new Set(SCENES[5].diffs.map(d => d.id));
  state.cleared = new Set([0, 1, 2, 3, 4]); state.score = 6840; state.time = 41;
  endScene(true);
} else {
  stageCover();
}

/* ---------- self-test (?test=1) + hooks for the maker ---------- */
window.__game = { state, SCENES, handleClick, useHint, loadScene, remaining };
if (params.has("test")) {
  const out = [], ok = (name, cond) => out.push((cond ? "PASS " : "FAIL ") + name);
  loadScene(0, false);
  ok("scene1 has 10 diffs", scene().diffs.length === 10);
  ok("all scenes 8-10 diffs", SCENES.every(s => s.diffs.length >= 8 && s.diffs.length <= 10));
  ok("diff coords inside panel", SCENES.every(s => s.diffs.every(d => d.x > 0 && d.x < W && d.y > 0 && d.y < H)));
  const d0 = scene().diffs[0];
  ok("click finds diff", handleClick(d0.x, d0.y) === "found:" + d0.id && remaining() === 9);
  ok("re-click found spot is a miss", handleClick(d0.x, d0.y) === "miss" && state.mistakes === 1);
  const hinted = useHint();
  ok("hint targets an unfound diff", !!hinted && !state.found.has(hinted) && state.hints === 2);
  for (const d of [...scene().diffs]) if (!state.found.has(d.id)) handleClick(d.x, d.y);
  ok("finding all wins the scene", state.over && state.won && state.cleared.has(0));
  loadScene(1, false);
  ok("scene switch resets", state.scene === 1 && remaining() === 8 && state.mistakes === 0);
  handleClick(4, 4); handleClick(616, 668); handleClick(4, 668);
  ok("three mistakes lose the scene", state.over && !state.won);
  loadScene(5, false);
  ok("restart clears overlay state", !state.over && remaining() === 9);
  stageCover();
  ok("cover stages 3 found / 7 remain", state.found.size === 3 && remaining() === 7);
  const el = $("testout");
  el.style.display = "block";
  el.textContent = out.join("\n") + "\n" + (out.every(l => l.startsWith("PASS")) ? "ALL PASS" : "SOME FAILED");
  document.title = out.every(l => l.startsWith("PASS")) ? "TEST ALL PASS" : "TEST FAILED";
}
