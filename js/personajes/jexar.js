// ═══════════════════════════════════════════════════════
//  JEXAR · soporte · alcance medio · "el controlador del metal"
//  css asociado: css/personajes/jexar.css
//
//  Pasiva (ataque normal, 240 px): "Tornillos". Cada 3 golpes que aciertan (suyos o de sus torretas) recoge 1 de CHATARRA
//      (hasta 6), que gira a su alrededor. La chatarra y todo el metal que tenga en juego alimentan su definitiva.
//  Q  Torreta de Chatarra   planta una torreta (máx. 2 a la vez, 27 s): dispara sola al rival más cercano a media distancia
//                           y, mientras Jexar está cerca, le va dando un escudito.
//  W  Muro de Metal         levanta un muro de acero 4,5 s: el rival no lo cruza. Los proyectiles FLOJOS (hasta 16 de daño)
//                           rebotan y se los devuelve; los potentes lo abollan (pierde 0,75 s de vida por golpe).
//  E  Magnetismo Total      arranca TODO el metal que ha usado (torretas, muro y chatarra) y lo lanza contra el rival:
//                           se le pega, lo RALENTIZA (más cuanto más metal) y a los 4 s EXPLOTA (más metal = más daño).
//                           Si Jexar cae antes de la explosión, las piezas se sueltan.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const JX_COL = "#e8a45a", JX_STEEL = "#b8c7d6", JX_DARK = "#2a1d12", JX_SPARK = "#ffd27a", JX_HOT = "#ff7a3a";

const JX_GOLPES_CHATARRA = 3;     // golpes por cada chatarra
const JX_CHATARRA_MAX    = 6;

const JX_Q_T      = 1620;         // vida de una torreta (27 s: el triple de lo que duraban)
const JX_Q_MAX    = 2;            // torretas a la vez
const JX_Q_ALC    = 235;          // alcance de la torreta
const JX_Q_CD     = 40;           // cadencia
const JX_Q_DMG    = 7;
const JX_Q_ESC    = 5;            // escudo que da a Jexar…
const JX_Q_ESC_C  = 120;          // …cada 2 s si está a menos de…
const JX_Q_ESC_R  = 150;          // …150 px

const JX_W_T       = 270;         // 4,5 s
const JX_W_LARGO   = 130;
const JX_W_GROSOR  = 16;
const JX_W_REFLEJA = 16;          // daño máximo de un proyectil que se devuelve
const JX_W_REF_K   = .9;          // el proyectil vuelve con el 90 % de su daño
const JX_W_ABOLLA  = 45;          // lo que pierde el muro con un proyectil potente (frames)
const JX_W_ESC     = 10;          // escudo al levantarlo

const JX_E_BASE   = 2;            // piezas que siempre aporta (su propio equipo)
const JX_E_MAX    = 10;
const JX_E_VUELO  = 22;           // frames que tardan las piezas en llegar
const JX_E_T      = 240;          // el metal se queda pegado 4 s
const JX_E_LENTO0 = .82;          // lentitud base…
const JX_E_LENTO_K = .04;         // …y lo que añade cada pieza
const JX_E_LENTO_MIN = .5;
const JX_E_DMG0   = 16, JX_E_DMG_K = 6.5, JX_E_R = 90;

// ── visuales extra: ensamblaje, soldadura, chispazos, estallido de chatarra e imán (solo dibujo: sin Math.random ni cambios de juego) ──
function jxH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function jxFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: JX_COL, t: "jxFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// rayitas de chispa que salen de un punto (soldadura / choque de metal)
function jxRayas(c, x, y, k, n, R, col, seed) {
  c.strokeStyle = col; c.lineWidth = 1.6; c.lineCap = "round"; c.globalAlpha = Math.max(0, 1 - k);
  for (let i = 0; i < n; i++) { const an = i / n * 6.283 + jxH(seed + i) * .8, r1 = R * Math.min(1, k * 1.7) * (.55 + .45 * jxH(seed + i + 7)), r0 = Math.max(0, r1 - 7 * (1 - k)); c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
}
function jxChispa(x, y) { jxFx(x, y, 12, (c, k, a) => { c.shadowColor = JX_SPARK; c.shadowBlur = 6; jxRayas(c, x, y, k, 5, 11, "#fff2c0", x * .3 + y); }); }
// torreta: las piezas vuelan, encajan y se sueldan
function jxEnsambla(x, y) {
  jxFx(x, y, 30, (c, k, a) => {
    for (let i = 0; i < 6; i++) {
      const an = i / 6 * 6.283 + .5, e = Math.min(1, k * 1.7), d = 44 * (1 - e * e), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * .8 - Math.sin(e * 3.14) * 12;
      c.globalAlpha = Math.min(1, 1 - Math.max(0, k - .75) * 4); if (i % 2) jxTuerca(c, px, py, 4, an + e * 8); else jxPlaca(c, px, py, 9, 5, an + e * 6);
    }
    if (k > .45) { const q = (k - .45) / .55; c.shadowColor = JX_SPARK; c.shadowBlur = 8; jxRayas(c, x, y - 3, q, 9, 24, JX_SPARK, 2.3); c.globalAlpha = (1 - q) * .8; c.fillStyle = "#fff6d8"; c.beginPath(); c.arc(x, y - 3, 6 * (1 - q) + 2, 0, 6.283); c.fill(); }
  });
}
// piezas que rebotan al soltarse (torreta o muro que se acaba, metal que se suelta)
function jxChatarraFx(x, y) {
  jxFx(x, y, 34, (c, k, a) => {
    for (let i = 0; i < 6; i++) {
      const dir = (i - 2.5) * .55 + jxH(i + x) * .3, v = 26 + 20 * jxH(i + 3), t = k * 1.2, px = x + Math.sin(dir) * v * t, py = y - Math.cos(dir) * v * t * .6 + 120 * t * t * .6 - 6;
      c.globalAlpha = Math.min(1, a * 2); if (i % 2) jxTuerca(c, px, py, 3.4, i + k * 10, "#8d9aa8"); else jxPlaca(c, px, py, 7, 4, i + k * 8, "#8d9aa8");
    }
  });
}
// muro: sube del suelo con polvo y chispas de soldadura a lo largo
function jxMuroSube(cx, cy, w, h, vert) {
  jxFx(cx, cy, 26, (c, k, a) => {
    const L = vert ? h : w;
    for (let i = 0; i < 8; i++) {
      const u = (i + .5) / 8 - .5, px = cx + (vert ? 0 : u * L), py = cy + (vert ? u * L : 0) + 6;
      c.globalAlpha = (1 - k) * .45; c.fillStyle = "#c9b79a"; c.beginPath(); c.arc(px + (jxH(i) - .5) * 8, py - k * 12, 3 + k * 7, 0, 6.283); c.fill();
    }
    c.shadowColor = JX_SPARK; c.shadowBlur = 6;
    for (const sd of [-1, 1]) jxRayas(c, cx + (vert ? 0 : sd * L / 2), cy + (vert ? sd * L / 2 : 0), k, 6, 20, JX_SPARK, sd + 4);
  });
}
// proyectil que choca con el muro: chasquido de acero (devuelto) o abolladura
function jxClang(x, y, rebota) {
  jxFx(x, y, 16, (c, k, a) => {
    c.shadowColor = rebota ? "#ffffff" : "#ffb27a"; c.shadowBlur = 10; jxRayas(c, x, y, k, rebota ? 9 : 6, rebota ? 18 : 13, rebota ? "#ffffff" : "#d9a066", x * .2);
    c.globalAlpha = a * .8; c.strokeStyle = rebota ? JX_SPARK : "#8d9aa8"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 3 + 12 * k, 0, 6.283); c.stroke();
  });
}
function jxDesarma(m) {   // el muro se desarma en placas que caen
  const cx = m.x + m.w / 2, cy = m.y + m.h / 2, vert = m.h > m.w, L = vert ? m.h : m.w;
  jxFx(cx, cy, 36, (c, k, a) => {
    for (let i = 0; i < 5; i++) {
      const u = (i + .5) / 5 - .5, px = cx + (vert ? (jxH(i) - .5) * 14 : u * L), py = cy + (vert ? u * L : 0) + 60 * k * k + 10 * k;
      c.globalAlpha = Math.min(1, a * 1.8); jxPlaca(c, px, py, 22, 9, (jxH(i + 4) - .5) * 2 * k, "#8d9aa8");
    }
  });
}
// Magnetismo (lanzar): un imán de herradura sobre Jexar y ondas de campo
function jxImanE(p) {
  jxFx(p.cx, p.cy, 30, (c, k, a) => {
    const x = p.cx, y = p.cy - 36 - 6 * Math.sin(k * 3);
    for (let j = 0; j < 3; j++) { const q = Math.min(1, Math.max(0, k * 1.4 - j * .18)); c.globalAlpha = (1 - q) * .7; c.strokeStyle = j % 2 ? "#ff7a8a" : "#7fb6ff"; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, y + 4, 12 + 34 * q, 7 + 20 * q, 0, 0, 6.283); c.stroke(); }
    c.globalAlpha = Math.min(1, a * 2.2); c.lineCap = "butt"; c.lineWidth = 5.5; c.strokeStyle = "#9aa8b6"; c.shadowColor = JX_SPARK; c.shadowBlur = 8;
    c.beginPath(); c.moveTo(-10 + x, y - 9); c.lineTo(-10 + x, y); c.arc(x, y, 10, Math.PI, 0, true); c.lineTo(10 + x, y - 9); c.stroke();
    c.shadowBlur = 0; c.fillStyle = "#ff4a5a"; c.fillRect(x - 12.75, y - 10, 5.5, 5); c.fillStyle = "#5a9bff"; c.fillRect(x + 7.25, y - 10, 5.5, 5);
  });
}
// el metal se le pega al rival: anillos que se cierran sobre él
function jxImanta(x, y) {
  jxFx(x, y, 28, (c, k, a) => {
    c.shadowColor = JX_SPARK; c.shadowBlur = 8; c.lineWidth = 2;
    for (let j = 0; j < 3; j++) { const q = Math.min(1, Math.max(0, k * 1.5 - j * .15)); c.globalAlpha = (1 - q) * .85; c.strokeStyle = j % 2 ? JX_SPARK : "#b8c7d6"; c.beginPath(); c.arc(x, y, 8 + 42 * (1 - q), 0, 6.283); c.stroke(); }
    jxRayas(c, x, y, k, 8, 26, "#fff2c0", 5.1);
  });
}
// Magnetismo (explosión): bola de fuego, onda de chispas y trozos de chatarra que salen disparados
function jxEstalla(x, y, R, u) {
  jxFx(x, y, 46, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
    if (k < .55) { const g = c.createRadialGradient(x, y, 2, x, y, R * (.35 + .5 * e)); g.addColorStop(0, "rgba(255,250,225," + (1 - k / .55).toFixed(2) + ")"); g.addColorStop(.45, "rgba(255,150,60," + (.85 * (1 - k / .55)).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,80,30,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * (.35 + .5 * e), 0, 6.283); c.fill(); }
    c.save(); c.globalAlpha = (1 - k) * .9; c.strokeStyle = JX_HOT; c.lineWidth = 3.4 * (1 - k) + 1; c.shadowColor = JX_HOT; c.shadowBlur = 12; c.setLineDash([9, 5]); c.lineDashOffset = -k * 40; c.beginPath(); c.arc(x, y, R * e, 0, 6.283); c.stroke(); c.restore();
    c.shadowColor = JX_SPARK; c.shadowBlur = 6; jxRayas(c, x, y, k, 16, R * 1.1, "#ffe08a", 1.7);
    for (let i = 0; i < u; i++) {
      const an = i / u * 6.283 + jxH(i) * .7, r = R * 1.15 * e * (.55 + .45 * jxH(i + 9)), px = x + Math.cos(an) * r, py = y + Math.sin(an) * r - Math.sin(k * 3.14) * 10;
      c.globalAlpha = Math.min(1, (1 - k) * 2); if (i % 3 === 0) jxTuerca(c, px, py, 4, an + k * 12, "#c9d3dd"); else jxPlaca(c, px, py, 8, 5, an + k * 9, "#9aa8b6");
    }
    for (let i = 0; i < 6; i++) { const q = Math.max(0, k - .15) / .85; c.globalAlpha = (1 - q) * .35; c.fillStyle = "#4a4038"; c.beginPath(); c.arc(x + Math.cos(i * 1.1) * R * .35 * q, y + Math.sin(i * 1.1) * R * .3 * q - q * 22, 8 + 14 * q, 0, 6.283); c.fill(); }
  });
}

// ── utilidades ──────────────────────────────────────────
function jxDifAng(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
function jxGolpe(p) {                                   // cuenta golpes que aciertan: cada 3, +1 chatarra
  const s = p.s; if (++s.golpes >= JX_GOLPES_CHATARRA) { s.golpes = 0; if (s.chatarra < JX_CHATARRA_MAX) { s.chatarra++; addPt(p.cx, p.cy, JX_SPARK, 0, -1.4, 2.4, 20); jxChispa(p.cx, p.cy - 8); } }
}
function jxMetal(p) {                                   // todo el metal que tiene en juego
  const ts = zonas.filter(z => z.torreta && z.dueno === p && z.t > 0), wl = zonas.find(z => z.muroJx && z.dueno === p && z.t > 0) || null;
  const u = Math.min(JX_E_MAX, JX_E_BASE + ts.length * 2 + (wl ? 3 : 0) + Math.floor(p.s.chatarra));
  return { ts, wl, u };
}

// ── dibujo ──────────────────────────────────────────────
function jxTuerca(c, x, y, r, rot, col) {               // tuerca hexagonal
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col || JX_STEEL; c.strokeStyle = "#5c6a78"; c.lineWidth = 1;
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = JX_DARK; c.beginPath(); c.arc(0, 0, r * .42, 0, 6.283); c.fill(); c.restore();
}
function jxPlaca(c, x, y, w, h, rot, col) {             // placa de metal con remache
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col || "#8d9aa8"; c.strokeStyle = "#4d5966"; c.lineWidth = 1;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 1.5); c.fill(); c.stroke();
  c.fillStyle = "#d7e0e8"; c.fillRect(-w / 2 + 1, -h / 2 + 1, w - 2, 1.2); c.fillStyle = "#4d5966"; c.beginPath(); c.arc(0, 0, 1.1, 0, 6.283); c.fill(); c.restore();
}
function jxDibTorreta(c, z) {
  const el = z.t0 - z.t, k = Math.min(1, el / 14), fade = Math.min(1, z.t / 22), rec = z.retro > 0 ? z.retro / 6 : 0;
  c.save(); c.globalAlpha = fade; c.translate(z.x, z.y + (1 - k) * 12);
  c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(0, 7, 13, 5, 0, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,210,122," + (.35 + .15 * Math.sin(frame * .2)).toFixed(2) + ")"; c.lineWidth = 2;                       // tiempo que le queda
  c.beginPath(); c.arc(0, 0, 17, -1.5708, -1.5708 + 6.283 * (z.t / z.t0)); c.stroke();
  c.fillStyle = "#4d5966"; c.strokeStyle = "#2a343e"; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52; c.lineTo(Math.cos(a) * 11, Math.sin(a) * 9 + 3); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = JX_COL; c.strokeStyle = "#7a4a1c"; c.beginPath(); c.roundRect(-6.5, -6, 13, 11, 3); c.fill(); c.stroke();
  c.save(); c.translate(0, -3); c.rotate(z.ang); const ret = rec * 3.5;                                                           // cabeza y cañón
  c.fillStyle = "#8d9aa8"; c.strokeStyle = "#4d5966"; c.beginPath(); c.roundRect(-3 - ret, -2.6, 17, 5.2, 1.5); c.fill(); c.stroke();
  c.fillStyle = JX_DARK; c.fillRect(11 - ret, -1.6, 3.4, 3.2);
  if (z.objetivo) { c.strokeStyle = "rgba(255,90,58,.42)"; c.lineWidth = 1; c.setLineDash([3, 4]); c.lineDashOffset = -frame; c.beginPath(); c.moveTo(14 - ret, 0); c.lineTo(86, 0); c.stroke(); c.setLineDash([]); }   // mira láser
  if (rec > .5) { const g = c.createRadialGradient(15, 0, 0, 15, 0, 8); g.addColorStop(0, "#fff"); g.addColorStop(.4, JX_SPARK); g.addColorStop(1, "rgba(255,122,58,0)"); c.fillStyle = g; c.beginPath(); c.arc(15, 0, 8, 0, 6.283); c.fill(); }
  c.restore();
  c.fillStyle = z.objetivo ? "#ff5a3a" : "#5aff8a"; c.shadowColor = c.fillStyle; c.shadowBlur = 6; c.beginPath(); c.arc(0, -8.5, 1.8 + (frame % 40 < 20 ? .5 : 0), 0, 6.283); c.fill();   // luz: roja si apunta
  c.restore();
}
function jxDibMuro(c, z) {
  const m = z.muro, vert = m.h > m.w, el = z.t0 - z.t, k = Math.min(1, el / 10), fade = Math.min(1, z.t / 20), fl = z.flash > 0 ? z.flash / 14 : 0, viejo = z.t < 60 && Math.floor(z.t / 5) % 2 === 0;
  const cx = m.x + m.w / 2, cy = m.y + m.h / 2, L = vert ? m.h : m.w, G = vert ? m.w : m.h;
  c.save(); c.globalAlpha = fade * (viejo ? .6 : 1); c.translate(cx, cy); if (vert) c.rotate(1.5708);
  c.translate(0, (1 - k) * 14);                                                                                                  // sube del suelo
  c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, G * .55, L / 2 + 3, G * .5, 0, 0, 6.283); c.fill();
  const g = c.createLinearGradient(0, -G, 0, G); g.addColorStop(0, "#d7e0e8"); g.addColorStop(.35, "#9aa8b6"); g.addColorStop(1, "#4d5966");
  c.fillStyle = g; c.strokeStyle = fl ? "#fff" : "#2a343e"; c.lineWidth = 1.6 + fl * 1.5; c.shadowColor = fl ? JX_SPARK : "#000"; c.shadowBlur = fl ? 14 : 4;
  c.beginPath(); c.roundRect(-L / 2, -G / 2 - 2, L, G + 4, 3); c.fill(); c.stroke(); c.shadowBlur = 0;
  const N = Math.max(2, Math.round(L / 28));
  c.strokeStyle = "rgba(42,52,62,.7)"; c.lineWidth = 1.2; for (let i = 1; i < N; i++) { const x = -L / 2 + i * L / N; c.beginPath(); c.moveTo(x, -G / 2 - 2); c.lineTo(x, G / 2 + 2); c.stroke(); }
  c.fillStyle = "#e9eff4"; for (let i = 0; i < N; i++) { const x = -L / 2 + (i + .5) * L / N; c.beginPath(); c.arc(x, -G / 2 + 2.2, 1.2, 0, 6.283); c.arc(x, G / 2 - 2.2, 1.2, 0, 6.283); c.fill(); }
  c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-L / 2 + 2, -G / 2, L - 4, 1.6);
  for (const sd of [-1, 1]) { c.save(); c.beginPath(); c.roundRect(sd * (L / 2) - 4, -G / 2 - 2, 8, G + 4, 2); c.clip(); c.fillStyle = JX_SPARK; c.fillRect(sd * (L / 2) - 6, -G, 12, G * 2); c.fillStyle = "#2a1d12"; for (let j = -2; j < 3; j++) { c.beginPath(); c.moveTo(sd * (L / 2) - 8, j * 7); c.lineTo(sd * (L / 2) - 2, j * 7 - 6); c.lineTo(sd * (L / 2) + 4, j * 7 - 6); c.lineTo(sd * (L / 2) - 2, j * 7 + 2); c.fill(); } c.restore(); }   // franjas de peligro
  if (z.t < 90) { c.strokeStyle = "rgba(20,25,30,.7)"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-L * .2, -G / 2); c.lineTo(-L * .12, 0); c.lineTo(-L * .24, G / 2); c.moveTo(L * .15, -G / 2); c.lineTo(L * .22, G * .1); c.stroke(); }   // grietas al final
  c.restore();
}
// piezas pegadas al rival (E)
function jxDibMetal(c, z) {
  const el = z.t0 - z.t, u = z.metal, fin = z.t < 50, p = Math.floor(z.t / 4) % 2 === 0, fade = Math.min(1, el / 6);
  c.save(); c.globalAlpha = fade;
  const g = c.createRadialGradient(z.x, z.y, 6, z.x, z.y, 30); g.addColorStop(0, "rgba(255,210,122,0)"); g.addColorStop(1, fin && p ? "rgba(255,90,40,.5)" : "rgba(184,199,214,.22)"); c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, 30, 0, 6.283); c.fill();
  for (let i = 0; i < u; i++) {
    const a = i / u * 6.283 + el * .015 + i * .7, r = 14 + (i % 3) * 3 + (fin ? Math.sin(frame * 1.3 + i) * 1.6 : 0), px = z.x + Math.cos(a) * r, py = z.y + Math.sin(a) * r * .9;
    if (i % 3 === 0) jxTuerca(c, px, py, 4.2, a + el * .03, fin && p ? JX_HOT : null); else jxPlaca(c, px, py, 8, 5, a + 1.57, fin && p ? "#d9683a" : null);
  }
  const q = z.t / z.t0;                                                                         // anillo de cuenta atrás
  c.strokeStyle = fin ? (p ? "#ff5a3a" : "#ffd27a") : "rgba(255,210,122,.55)"; c.lineWidth = 2; c.shadowColor = c.strokeStyle; c.shadowBlur = 8;
  c.beginPath(); c.arc(z.x, z.y, 24, -1.5708, -1.5708 + 6.283 * q); c.stroke();
  c.restore();
}

registrarPersonaje("jexar", {
  nombre:    "Jexar",
  categoria: "soporte",
  alcance:   "medio",
  color:     JX_COL,
  icono:     "🐧",
  imagen:    "imagenes/jexar.png",
  lore:      "Mecánico de la vieja flota pesquera de la colonia. Aprendió a mandar sobre el metal con un imán que él mismo forjó: planta torretas con chatarra, levanta muros de acero y, cuando se enfada de verdad, hace que todo lo que ha usado se le pegue al rival.",

  stats: { vida: 74, resistencia: 70, ataque: 50, magia: 68 },

  arena: {
    hp: 262, spd: 2.9, hat: "#5c3a16", body: "#2a1a0a",
    pills: [{ t: "Soporte", c: "#88bb33" }, { t: "Torretas", c: "#e8a45a" }, { t: "Metal", c: "#b8c7d6" }],
    pasiva: "Tornillos: su ataque normal lanza tuercas. Cada " + JX_GOLPES_CHATARRA + " golpes que aciertan (suyos o de sus torretas) recoge 1 de chatarra (hasta " + JX_CHATARRA_MAX + "), que alimenta su definitiva.",

    ataque: {
      tipo: "rango", alcance: 240, cd: 40, dano: 8, vel: 13, r: 4, col: JX_STEEL, proy: "tornillo", sfx: "hit",
      alGolpear(pr, en) { jxGolpe(pr.owner); jxChispa(pr.x, pr.y); },
    },

    iniciar(p) { p.s = { golpes: 0, chatarra: 0 }; },
    alMorir(p) { p.s.chatarra = 0; },
    recurso(p) {
      const m = jxMetal(p);
      return { pct: p.s.chatarra / JX_CHATARRA_MAX, txt: "🔩 " + p.s.chatarra + "/" + JX_CHATARRA_MAX + "   ⚙️ metal " + m.u, col: JX_COL };
    },

    skills: [
      { e: "🔫", n: "Torreta de Chatarra", cd: 480, rango: 120, dano: JX_Q_DMG, golpes: 1, col: JX_COL,
        desc: "Planta una torreta (máx. " + JX_Q_MAX + " a la vez, " + Math.round(JX_Q_T / 60) + " s) que dispara sola al rival a media distancia (" + JX_Q_ALC + " px) y le da a Jexar un escudito cada 2 s mientras él está cerca. Sus aciertos cuentan para la chatarra.",
        usar(p, e, sk) {
          const a = apuntar(p, e, 200), f = a.ve ? 1 : 0;
          let tx = p.cx + (f ? a.ux : p.facing) * 54, ty = p.cy + (f ? a.uy : 0) * 54;
          if (hitW(tx - 9, ty - 9, 18, 18) || tx < 52 || ty < 52 || tx > CW - 52 || ty > CH - 52) { tx = p.cx; ty = p.cy; }
          const mias = zonas.filter(z => z.torreta && z.dueno === p && z.t > 0).sort((x, y) => x.t - y.t);
          while (mias.length >= JX_Q_MAX) { const v = mias.shift(); v.t = 1; }                  // sustituye a la más vieja
          grito(p, "🔫 TORRETA!", JX_COL); sfx("buff"); shk(2, 6);
          for (let i = 0; i < 10; i++) addPt(tx, ty, i % 2 ? JX_SPARK : JX_STEEL, (Math.random() - .5) * 4, -Math.random() * 3, 2.6, 22);
          jxEnsambla(tx, ty);
          zona({ x: tx, y: ty, r: JX_Q_ALC, t: JX_Q_T, cada: 1, dueno: p, torreta: true, ang: a.ve ? a.ang : (p.facing > 0 ? 0 : Math.PI), cd: 20, esc: JX_Q_ESC_C, retro: 0, objetivo: false, dib: jxDibTorreta,
            alTick(z) {
              const en = enemigoDe(p); if (z.retro > 0) z.retro--; if (z.cd > 0) z.cd--;
              const ve = !en.dead && !hidden(en, p) && Math.hypot(en.cx - z.x, en.cy - z.y) <= JX_Q_ALC;
              z.objetivo = ve;
              if (ve) {
                const al = Math.atan2(en.cy - z.y, en.cx - z.x), da = jxDifAng(z.ang, al); z.ang += clamp(da, -.14, .14);
                if (z.cd <= 0 && Math.abs(da) < .35) {
                  z.cd = JX_Q_CD; z.retro = 6; sfx("hit");
                  proyectil(p, { x: z.x + Math.cos(z.ang) * 14, y: z.y - 3 + Math.sin(z.ang) * 14, ang: z.ang, vel: 13, rango: JX_Q_ALC + 40, dano: JX_Q_DMG, r: 3.4, col: JX_STEEL, tipo: "tornillo", alGolpear(pr) { jxGolpe(p); jxChispa(pr.x, pr.y); } });
                }
              }
              if (--z.esc <= 0) { z.esc = JX_Q_ESC_C; if (!p.dead && Math.hypot(p.cx - z.x, p.cy - z.y) <= JX_Q_ESC_R) { darEscudo(p, JX_Q_ESC, 150, 30); addPt(p.cx, p.cy - 8, JX_SPARK, 0, -1.2, 2.2, 18); } }
            },
            alFin(z) { if (z.consumida) return; sfx("hit"); jxChatarraFx(z.x, z.y); for (let i = 0; i < 8; i++) addPt(z.x, z.y, i % 2 ? "#8d9aa8" : JX_HOT, (Math.random() - .5) * 4, -Math.random() * 3, 2.6, 24); } });
        } },

      { e: "🧱", n: "Muro de Metal", cd: 660, rango: 160, dano: 0, golpes: 0, col: JX_STEEL,
        desc: "Levanta un muro de acero (4,5 s) que el rival no puede cruzar. Los proyectiles flojos (hasta " + JX_W_REFLEJA + " de daño) rebotan y se los devuelve; los potentes lo abollan y le quitan vida al muro. Da un escudito a Jexar.",
        usar(p, e, sk) {
          const ve = !e.dead && !hidden(e, p), ang = ve ? Math.atan2(e.cy - p.cy, e.cx - p.cx) : (p.facing > 0 ? 0 : Math.PI);
          const d = ve ? Math.hypot(e.cx - p.cx, e.cy - p.cy) : sk.rango, dist = clamp(d * .42, 56, sk.rango), vert = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang));
          const cx = p.cx + Math.cos(ang) * dist, cy = p.cy + Math.sin(ang) * dist, w = vert ? JX_W_GROSOR : JX_W_LARGO, h = vert ? JX_W_LARGO : JX_W_GROSOR;
          grito(p, "🧱 MURO!", JX_STEEL); sfx("quake"); shk(4, 10); darEscudo(p, JX_W_ESC, 180, 30);
          for (let i = 0; i < 12; i++) addPt(cx + (Math.random() - .5) * w * (vert ? 1 : 4), cy + (Math.random() - .5) * h * (vert ? 4 : 1), i % 2 ? "#9aa8b6" : JX_SPARK, 0, -Math.random() * 2.5, 2.8, 24);
          jxMuroSube(cx, cy, w, h, vert);
          zona({ x: cx, y: cy, r: JX_W_LARGO / 2, t: JX_W_T, cada: 1, dueno: p, muroJx: true, muro: { x: cx - w / 2, y: cy - h / 2, w, h }, dib: jxDibMuro,
            alTick(z) { if (z.flash > 0) z.flash--; },
            alAbsorber(z, pr) {
              const o = pr.owner; z.flash = 14; sfx("hit"); jxClang(pr.x, pr.y, pr.dano <= JX_W_REFLEJA);
              if (pr.dano <= JX_W_REFLEJA && (pr.refl || 0) < 2 && o && !o.dead) {                  // proyectil flojo: se lo devuelve a quien lo lanzó
                const od = o.def.arena.dibujo, dib = pr.dib || (od && od.proy && od.proy[pr.tipo]);
                const ang = Math.atan2(o.cy - pr.y, o.cx - pr.x);
                proyectil(p, { x: pr.x, y: pr.y, ang, vel: Math.max(11, Math.hypot(pr.vx, pr.vy)), rango: 420, dano: Math.max(1, Math.round(pr.dano * JX_W_REF_K)), r: pr.r, col: pr.col, tipo: pr.tipo, dib, refl: (pr.refl || 0) + 1 });
                addFl(pr.x, pr.y - 12, "↩️ DEVUELTO", JX_SPARK);
                for (let i = 0; i < 6; i++) addPt(pr.x, pr.y, JX_SPARK, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 2.2, 14);
              } else {                                                                              // proyectil potente: abolla el muro
                z.t = Math.max(1, z.t - JX_W_ABOLLA); addFl(pr.x, pr.y - 12, "💢 ABOLLADO", "#ffb27a");
                for (let i = 0; i < 6; i++) addPt(pr.x, pr.y, "#8d9aa8", (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.6, 18);
              }
            },
            alFin(z) { if (z.consumida) return; sfx("hit"); jxDesarma(z.muro); for (let i = 0; i < 14; i++) addPt(z.muro.x + z.muro.w / 2 + (Math.random() - .5) * z.muro.w, z.muro.y + z.muro.h / 2 + (Math.random() - .5) * z.muro.h, i % 2 ? "#8d9aa8" : JX_HOT, (Math.random() - .5) * 4, -Math.random() * 3, 2.8, 26); } });
        } },

      { e: "🧲", n: "Magnetismo Total", cd: 1620, rango: 300, dano: JX_E_DMG0, golpes: 1, col: JX_SPARK,
        desc: "Arranca TODO el metal que ha usado (torretas, muro y chatarra) y lo lanza contra el rival: se le pega, lo ralentiza (más cuanto más metal) y a los 4 s EXPLOTA (más metal = más daño). Si Jexar cae antes, las piezas se sueltan.",
        usar(p, e, sk) {
          if (e.dead || hidden(e, p) || dst(p, e) > sk.rango) { grito(p, "¡Lejos!", "#999"); return false; }       // no gasta el enfriamiento
          if (zonas.some(z => z.metal && z.dueno === p && z.t > 0)) return false;
          const m = jxMetal(p), u = m.u, origenes = [[p.cx, p.cy]];
          m.ts.forEach(z => { origenes.push([z.x, z.y]); z.consumida = true; z.t = 0; });
          if (m.wl) { origenes.push([m.wl.muro.x + m.wl.muro.w / 2, m.wl.muro.y + m.wl.muro.h / 2]); m.wl.consumida = true; m.wl.t = 0; }
          p.s.chatarra = 0;
          grito(p, "🧲 MAGNETISMO!", JX_SPARK); sfx("pull"); shk(5, 14); jxImanE(p);
          if (!SIM) for (let i = 0; i < u; i++) {                                                                  // piezas volando hacia el rival
            const [ox, oy] = origenes[i % origenes.length], rot = Math.random() * 6.283, ret = i * 2;
            effects.push({ x: ox, y: oy, col: JX_STEEL, t: "pieza", l: JX_E_VUELO + ret, ml: JX_E_VUELO + ret, dib: (c, ef, a) => {
              const q = clamp(((1 - a) * (JX_E_VUELO + ret) - ret) / JX_E_VUELO, 0, 1), k = q * q, x = ox + (e.cx - ox) * k, y = oy + (e.cy - oy) * k - Math.sin(q * 3.1416) * 24;
              c.globalAlpha = 1; if (i % 3 === 0) jxTuerca(c, x, y, 4.2, rot + q * 9); else jxPlaca(c, x, y, 8, 5, rot + q * 7);
            } });
          }
          luego(JX_E_VUELO + u * 2, () => {
            if (e.dead || p.dead) return;
            const lento = clamp(JX_E_LENTO0 - JX_E_LENTO_K * u, JX_E_LENTO_MIN, 1);
            sfx("hit"); shk(4, 10); jxImanta(e.cx, e.cy); addFl(e.cx, e.cy - 22, "🧲 METAL x" + u, JX_SPARK);
            zona({ x: e.cx, y: e.cy, r: JX_E_R, t: JX_E_T, cada: 1, dueno: p, metal: u, dib: jxDibMetal,
              alTick(z) {
                if (e.dead) { z.t = 0; z.suelto = true; return; }
                z.x = e.cx; z.y = e.cy; estado(e, "slow", lento, 4);
                if (z.t < 50 && z.t % 10 === 0) { sfx("zap"); addPt(e.cx, e.cy, JX_HOT, (Math.random() - .5) * 3, -1, 2.2, 14); }
              },
              alFin(z) {
                if (z.suelto || e.dead || p.dead) { jxChatarraFx(z.x, z.y); for (let i = 0; i < 8; i++) addPt(z.x, z.y, "#8d9aa8", (Math.random() - .5) * 5, -Math.random() * 3, 2.8, 26); return; }        // las piezas se sueltan
                sfx("boom"); shk(9, 20); jxEstalla(z.x, z.y, JX_E_R, z.metal);
                for (let i = 0; i < 16 + u * 2; i++) { const an = Math.random() * 6.283, v = 2 + Math.random() * 5; addPt(z.x, z.y, i % 3 === 0 ? JX_HOT : i % 3 === 1 ? JX_SPARK : "#8d9aa8", Math.cos(an) * v, Math.sin(an) * v, 3, 30); }
                const d = areaDano(p, z.x, z.y, JX_E_R, JX_E_DMG0 + z.metal * JX_E_DMG_K);
                if (d > 0) addFl(e.cx, e.cy - 22, "💥 " + d, JX_HOT);
              } });
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ffcf8a",
      proy: {
        tornillo(c, pr) {                            // tuerca que gira con estela de ecos
          const a = Math.atan2(pr.vy, pr.vx);
          for (let i = 3; i >= 1; i--) { c.globalAlpha = .28 * (1 - i / 4); jxTuerca(c, pr.x - Math.cos(a) * i * 5, pr.y - Math.sin(a) * i * 5, pr.r + 1.6 - i * .35, frame * .45 + pr.dist * .05 - i * .3, JX_STEEL); }
          c.globalAlpha = 1; jxTuerca(c, pr.x, pr.y, pr.r + 1.6, frame * .45 + pr.dist * .05, JX_STEEL);
        },
      },
      mundo(c, p) {                                      // Magnetismo en marcha: línea de campo que une a Jexar con el rival marcado
        if (p.dead) return;
        const z = zonas.find(q => q.metal && q.dueno === p && q.t > 0); if (!z) return;
        const x1 = p.cx, y1 = p.cy, x2 = z.x, y2 = z.y, L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L, fin = z.t < 50;
        c.save(); c.strokeStyle = fin ? "rgba(255,122,58,.6)" : "rgba(184,199,214,.5)"; c.lineWidth = 1.6; c.shadowColor = fin ? JX_HOT : JX_SPARK; c.shadowBlur = 6; c.setLineDash([5, 5]); c.lineDashOffset = -frame * .8;
        c.beginPath();
        for (let i = 0; i <= 24; i++) { const u = i / 24, off = Math.sin(u * Math.PI) * -14 + Math.sin(u * 14 - frame * .25) * 3 * Math.sin(u * Math.PI); const px = x1 + (x2 - x1) * u + nx * off, py = y1 + (y2 - y1) * u + ny * off; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
        c.stroke(); c.setLineDash([]); c.fillStyle = fin ? JX_HOT : "#fff2c0";
        for (let i = 0; i < 4; i++) { const u = (frame * .02 + i / 4) % 1, off = Math.sin(u * Math.PI) * -14; c.beginPath(); c.arc(x1 + (x2 - x1) * u + nx * off, y1 + (y2 - y1) * u + ny * off, 2, 0, 6.283); c.fill(); }
        c.restore();
      },
      aura(c, p, x, y, s) {                              // la chatarra recogida gira alrededor
        if (p.dead) return;
        const n = p.s.chatarra || 0, t = frame * .035;
        for (let i = 0; i < n; i++) { const a = t + i / Math.max(1, n) * 6.283, px = Math.cos(a) * 24, py = Math.sin(a) * 18 - 2; if (i % 2) jxPlaca(c, px, py, 6.5, 4.2, a + 1.5); else jxTuerca(c, px, py, 3.4, a * 2); }
      },
      sombrero(c, p, x, y, s) {                          // casco de soldador levantado con visor
        c.save(); c.fillStyle = "#6a4a1f"; c.strokeStyle = "#2a1d12"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-9, -8); c.quadraticCurveTo(0, -20, 9, -8); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = JX_COL; c.fillRect(-9, -9.5, 18, 2.4); c.strokeRect(-9, -9.5, 18, 2.4);
        c.fillStyle = "#1c1c1c"; c.strokeStyle = "#5c6a78"; c.beginPath(); c.roundRect(-5.5, -17, 11, 5, 1.8); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,210,122,.65)"; c.fillRect(-4, -15.6, 8, 1.6);
        c.restore();
      },
      extra(c, p, x, y, s) {                             // cinturón de herramientas y llave inglesa
        const f = p.facing > 0 ? 1 : -1;
        c.save(); c.fillStyle = "#5c3a16"; c.fillRect(-9, 7, 18, 3); c.fillStyle = JX_SPARK; c.fillRect(-1.5, 6.6, 3, 3.8);
        c.translate(f * 14, 4); c.rotate(f * (-.5 - (p.atkT > 28 ? (p.atkT - 28) / 14 : 0) * .8));
        c.strokeStyle = "#8d9aa8"; c.lineWidth = 2.6; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 5); c.lineTo(0, -10); c.stroke();
        c.fillStyle = "#b8c7d6"; c.strokeStyle = "#4d5966"; c.lineWidth = 1; c.beginPath(); c.arc(0, -12, 4.2, .5, 5.8); c.fill(); c.stroke();
        c.restore();
      },
    },
  },
});
