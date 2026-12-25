// ═══════════════════════════════════════════════════════
//  HEILIN · guerrera · alcance corto · "la grieta" · teletransporte
//  css asociado: css/personajes/heilin.css
//
//  Pasiva (ataque normal, cuerpo a cuerpo): "Eco de Grieta". Cada vez que ella (o el rival) se teletransporta se carga de
//      energía de grieta: sus siguientes golpes salen mucho más rápido y hacen daño extra.
//  Q  Parpadeo        se teletransporta al instante hasta 260 px. Si el rival está a tiro, aparece DETRÁS de él y lo corta.
//                     (Atraviesa rocas y muros: solo importa dónde cae.)
//  W  Arrastre        abre una grieta bajo el rival (se ve el círculo 0,4 s antes). Quien siga dentro es teletransportado
//                     junto a ella, aturdido un instante.
//  E  Triple Grieta   se teletransporta TRES veces seguidas junto al rival (detrás, delante y de lado) y lo corta en cada llegada
//                     (el último tajo pega más); cada tajo lo aturde un instante. Es intocable mientras lo hace y termina con la
//                     grieta al máximo. (En Supervivencia cada llegada golpea a todos los que tenga cerca.)
//
//  Solo el ataque normal daña la base. Las habilidades NO.
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const HEI_COL = "#e05cff", HEI_CL = "#f6b8ff", HEI_CY = "#7ff3ff", HEI_OSC = "#2a0f3d";

const HEI_CARGA_GOLPES = 2;      // golpes cargados tras cada teletransporte
const HEI_CARGA_RAPIDEZ = 0.55;  // el enfriamiento del golpe cargado queda al 55 %
const HEI_CARGA_DANO = 4;        // daño extra de cada golpe cargado

const HEI_Q_RANGO = 260;         // alcance del parpadeo
const HEI_Q_DETRAS = 40;         // a cuántos px del rival aparece (por detrás)

const HEI_W_R = 56;              // radio de la grieta de arrastre
const HEI_W_AVISO = 24;          // frames de aviso (0,4 s)
const HEI_W_ATURDE = 40;         // aturdimiento al llegar (0,67 s)
const HEI_W_FRENTE = 46;         // a cuántos px de ella aparece el rival

const HEI_E_GAP = 16;            // frames entre un teletransporte y el siguiente (0,27 s)
const HEI_E_DIST = 38;           // a cuántos px del rival aparece en cada llegada
const HEI_E_RADIO = 78;          // radio del tajo en cada llegada
const HEI_E_FINAL = 1.6;         // el tercer tajo pega ×1,6
const HEI_E_ATURDE = 10;         // aturdimiento de los dos primeros tajos (0,17 s)
const HEI_E_ATURDE3 = 30;        // y del último (0,5 s)

// ── utilidades de teletransporte ────────────────────────
// ¿cabe un pingüino centrado en (x,y)?
function heiLibre(x, y) {
  const px = x - CS / 2, py = y - CS / 2;
  return px > 40 && px < CW - 40 - CS && py > 40 && py < CH - 40 - CS && !hitW(px, py, CS, CS);
}
// busca el sitio libre más cercano a (x,y) (en espiral) y devuelve {x,y} o null
function heiBuscar(x, y) {
  for (const r of [0, 10, 20, 32, 46, 62, 82]) for (let k = 0; k < (r ? 12 : 1); k++) {
    const a = k * Math.PI / 6, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
    if (heiLibre(tx, ty)) return { x: tx, y: ty };
  }
  return null;
}
// teletransporta a `ent` (centro en x,y) con un destello de salida y otro de llegada. Devuelve false si no pudo.
function heiTp(ent, x, y, col) {
  if (!ent || ent.dead || ent.jumping) return false;
  const d = heiBuscar(x, y); if (!d) return false;
  col = col || HEI_COL;
  heiCierra(ent.cx, ent.cy, col); for (let i = 0; i < 6; i++) addPt(ent.cx, ent.cy, i % 2 ? HEI_CL : col, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 3, 20);
  ent.x = d.x - CS / 2; ent.y = d.y - CS / 2; ent.imp = null; ent._fm = frame;
  heiAbre(d.x, d.y, col);
  for (let i = 0; i < 6; i++) addPt(d.x, d.y, i % 2 ? HEI_CY : col, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 22);
  return true;
}
function heiCargar(p, n) { heiAbsorbe(p); p.s.carga = Math.max(p.s.carga, n || HEI_CARGA_GOLPES); p.s.cargaT = 240; p.atkT = Math.min(p.atkT, 6); }

// ── visuales: grietas, lentes de grieta, esquirlas y tajos de cristal (solo dibujo: sin Math.random ni cambios de juego) ──
function heiH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function heiFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: HEI_COL, t: "heiFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function heiTraza(c, pts) { c.beginPath(); pts.forEach((q, i) => { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke(); }
// desgarro dentado entre dos puntos (núcleo blanco, borde cian y resplandor del color dado)
function heiRasgon(c, x1, y1, x2, y2, seed, w, a, col) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(3, Math.round(L / 13)), pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n, o = (heiH(seed + i * 1.7) - .5) * 15 * Math.sin(u * Math.PI); pts.push([x1 + dx * u + nx * o, y1 + dy * u + ny * o]); }
  c.lineJoin = "miter"; c.lineCap = "round"; c.shadowColor = col; c.shadowBlur = 12;
  c.globalAlpha = .8 * a; c.strokeStyle = col; c.lineWidth = w * 2.6; heiTraza(c, pts);
  c.shadowBlur = 0; c.globalAlpha = .9 * a; c.strokeStyle = "#bff9ff"; c.lineWidth = w * 1.3; heiTraza(c, pts);
  c.globalAlpha = a; c.strokeStyle = "#ffffff"; c.lineWidth = w * .5; heiTraza(c, pts);
}
// la "lente" de una grieta abierta: rendija vertical oscura con borde de luz
function heiLente(c, x, y, h, w, a, col) {
  if (w < .4) return;
  c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(x - w, y, x + w, y); g.addColorStop(0, HEI_CY); g.addColorStop(.5, "#14051f"); g.addColorStop(1, col);
  c.shadowColor = col; c.shadowBlur = 16; c.fillStyle = g;
  c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + w * 1.6, y, x, y + h); c.quadraticCurveTo(x - w * 1.6, y, x, y - h); c.closePath(); c.fill();
  c.shadowBlur = 0; c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.1; c.stroke(); c.restore();
}
// grietas que parten de un punto (como un cristal golpeado)
function heiGrietas(c, x, y, R, k, n, seed, a) {
  const g = Math.min(1, k * 2.4); c.lineCap = "round"; c.lineJoin = "miter";
  for (let i = 0; i < n; i++) {
    const a0 = i / n * 6.283 + (heiH(seed + i) - .5) * .7, L = R * (.55 + .45 * heiH(seed + i + 9)) * g, pts = [[x, y]];
    for (let j = 1; j <= 3; j++) { const aa = a0 + (heiH(seed + i * 3 + j) - .5) * .8; pts.push([x + Math.cos(aa) * L * j / 3, y + Math.sin(aa) * L * j / 3]); }
    c.shadowColor = HEI_COL; c.shadowBlur = 8; c.globalAlpha = .75 * a; c.strokeStyle = HEI_COL; c.lineWidth = 2.4; heiTraza(c, pts);
    c.shadowBlur = 0; c.globalAlpha = .9 * a; c.strokeStyle = "#fff0ff"; c.lineWidth = .9; heiTraza(c, pts);
  }
}
// esquirlas de cristal que salen (o entran, si `dentro`) de un punto
function heiEsquirlas(c, x, y, k, n, seed, R, a, dentro) {
  const e = dentro ? 1 - k : 1 - Math.pow(1 - k, 2.2);
  for (let i = 0; i < n; i++) {
    const an = i / n * 6.283 + heiH(seed + i) * 1.2, r = R * (.4 + .6 * heiH(seed + i + 5)) * e, sz = 2.2 + heiH(seed + i + 11) * 2.6;
    c.save(); c.translate(x + Math.cos(an) * r, y + Math.sin(an) * r - (dentro ? 0 : k * 6)); c.rotate(an + k * 4 * (i % 2 ? 1 : -1)); c.globalAlpha = a;
    c.fillStyle = i % 3 === 0 ? HEI_CY : (i % 3 === 1 ? HEI_CL : HEI_COL); c.shadowColor = HEI_COL; c.shadowBlur = 6;
    c.beginPath(); c.moveTo(sz * 1.6, 0); c.lineTo(-sz * .6, sz * .7); c.lineTo(-sz, -sz * .3); c.closePath(); c.fill(); c.restore();
  }
}
function heiCierra(x, y, col) {   // la grieta de salida: se cierra a su espalda
  heiFx(x, y, 22, (c, k, a) => {
    heiEsquirlas(c, x, y, k, 7, x * .13 + y * .07, 26, a, true);
    heiLente(c, x, y, 20 * (1 - k * .3), 9 * Math.pow(1 - k, 1.4), a, col);
    heiGrietas(c, x, y, 18, k * .5, 5, x * .31, a * .8);
  });
}
function heiAbre(x, y, col) {     // la grieta de llegada: se abre de golpe, suelta esquirlas y se cierra
  heiFx(x, y, 28, (c, k, a) => {
    const w = k < .25 ? 12 * (k / .25) : 12 * (1 - (k - .25) / .75);
    if (k < .3) { c.save(); c.globalAlpha = (1 - k / .3) * .55; c.fillStyle = col; c.beginPath(); c.arc(x, y, 8 + k * 60, 0, 6.283); c.fill(); c.restore(); }
    heiGrietas(c, x, y, 34, k, 7, x * .17 + y * .11, a);
    heiLente(c, x, y, 24, w, a, col);
    heiEsquirlas(c, x, y, k, 9, x * .09 + y * .23, 36, a, false);
  });
}
function heiHilo(x1, y1, x2, y2, col) {   // el desgarro que deja el trayecto del teletransporte
  heiFx((x1 + x2) / 2, (y1 + y2) / 2, 26, (c, k, a) => {
    heiRasgon(c, x1, y1, x2, y2, x1 * .3 + y2 * .2, 1.7 * (1 - k * .6), a * Math.min(1, k * 9 + .25), col);
  });
}
function heiGrietaFx(x, y, R) { heiFx(x, y, 18, (c, k, a) => heiGrietas(c, x, y, R, k, 5, x * .21 + y * .13, a)); }
// cuchillada de cristal: una cuchilla afilada que cruza al rival (el ángulo es el de apuntar; ella corta en diagonal)
function heiCorte(x, y, ang, col, big) {
  heiFx(x, y, big ? 16 : 12, (c, k, a) => {
    const L = (big ? 46 : 32) * (1 - Math.pow(1 - Math.min(1, k * 2.2), 2)), w = (big ? 4.5 : 3.2) * (1 - k * .7);
    c.save(); c.translate(x, y); c.rotate(ang + 1.2); c.globalAlpha = a; c.shadowColor = col; c.shadowBlur = 12; c.fillStyle = col;
    c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -w * 1.8, L, 0); c.quadraticCurveTo(0, w * 1.8, -L, 0); c.fill();
    c.shadowBlur = 0; c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(-L * .8, 0); c.quadraticCurveTo(0, -w * .7, L * .8, 0); c.quadraticCurveTo(0, w * .7, -L * .8, 0); c.fill(); c.restore();
    if (big) heiGrietas(c, x, y, 22, k, 5, x * .4 + y * .3, a * .9);
  });
}
// tajo final de la Triple Grieta: el espacio entero se quiebra alrededor del rival
function heiQuiebre(x, y, R) {
  heiFx(x, y, 40, (c, k, a) => {
    c.save(); const g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, "rgba(14,3,28,.65)"); g.addColorStop(1, "rgba(60,15,100,0)");
    c.globalAlpha = a * Math.min(1, k * 5); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill(); c.restore();
    heiGrietas(c, x, y, R, k, 11, x * .21 + y * .37, a);
    c.save(); c.globalAlpha = a * .8; c.strokeStyle = HEI_CY; c.lineWidth = 2; c.shadowColor = HEI_CY; c.shadowBlur = 10; c.beginPath(); c.arc(x, y, R * Math.min(1, k * 1.6), 0, 6.283); c.stroke(); c.restore();
    heiEsquirlas(c, x, y, k, 14, x * .1 + y * .3, R * 1.1, a, false);
  });
}
// al cargarse con el Eco de Grieta: esquirlas que entran hacia ella
function heiAbsorbe(p) { heiFx(p.cx, p.cy, 20, (c, k, a) => heiEsquirlas(c, p.cx, p.cy, k, 8, p.cx * .07, 34, a, true)); }
// durante la Triple Grieta: un torbellino de grieta bajo sus pies
function heiHaloE(p, total) {
  heiFx(p.cx, p.cy, total + 8, (c, k, a) => {
    const x = p.cx, y = p.cy + 12, f = Math.min(1, k * 8, a * 6);
    c.globalAlpha = .8 * f; c.lineWidth = 2; c.shadowColor = HEI_COL; c.shadowBlur = 10;
    c.strokeStyle = HEI_COL; c.setLineDash([5, 5]); c.lineDashOffset = -frame * 1.3; c.beginPath(); c.ellipse(x, y, 27, 12.5, 0, 0, 6.283); c.stroke();
    c.strokeStyle = HEI_CY; c.lineDashOffset = frame * 1.8; c.beginPath(); c.ellipse(x, y, 19, 8.8, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
    c.shadowBlur = 0; c.globalAlpha = .9 * f; c.fillStyle = "#e9c6ff";
    for (let i = 0; i < 6; i++) { const an = frame * .08 + i * 1.047; c.beginPath(); c.moveTo(x + Math.cos(an) * 27, y + Math.sin(an) * 12.5 - 4); c.lineTo(x + Math.cos(an) * 30, y + Math.sin(an) * 14); c.lineTo(x + Math.cos(an + .25) * 27, y + Math.sin(an + .25) * 12.5); c.closePath(); c.fill(); }
  });
}
// círculo de aviso del Arrastre: una grieta que se abre en el suelo (lo que quede dentro será arrastrado)
function heiGrietaDib(c, z) {
  const k = 1 - z.t / z.t0, R = z.r, x = z.x, y = z.y, t = frame;
  c.save();
  const g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, "rgba(10,2,22," + (.5 + .3 * k).toFixed(2) + ")"); g.addColorStop(.75, "rgba(70,20,110,.28)"); g.addColorStop(1, "rgba(127,243,255,.06)");
  c.fillStyle = g; c.beginPath();
  for (let i = 0; i < 20; i++) { const an = i / 20 * 6.283, rr = R * (i % 2 ? .86 : 1) + (heiH(i * 3.1) - .5) * 4; if (i) c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); else c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  c.closePath(); c.fill();
  c.shadowColor = HEI_CY; c.shadowBlur = 10; c.strokeStyle = "rgba(127,243,255," + (.55 + .4 * k).toFixed(2) + ")"; c.lineWidth = 2; c.stroke();
  heiGrietas(c, x, y, R + 12, Math.min(1, k * 1.6 + .25), 7, 3.7, .85);
  c.shadowBlur = 0; c.lineWidth = 1.2; c.strokeStyle = "rgba(246,184,255,.6)";
  for (let arm = 0; arm < 3; arm++) { const pts = []; for (let r = R * .92; r > 4; r -= 5) pts.push([x + Math.cos(arm * 2.094 + r * .07 - t * .09) * r, y + Math.sin(arm * 2.094 + r * .07 - t * .09) * r]); heiTraza(c, pts); }
  c.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) { const u = (t * .025 + i / 9) % 1, r = R * (1 - u), an = i * .9 + u * 5; c.globalAlpha = .6 * (1 - u); c.beginPath(); c.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, 1.6, 0, 6.283); c.fill(); }
  c.restore();
  c.save(); heiLente(c, x, y, 10 + 14 * k, 2 + 8 * k, .95, HEI_COL); c.restore();
  if (k > .78) { c.save(); c.globalAlpha = (k - .78) / .22 * .5; c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.shadowColor = HEI_CY; c.shadowBlur = 12; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.stroke(); c.restore(); }
}

registrarPersonaje("heilin", {
  nombre:    "Heilin",
  categoria: "guerrero",
  alcance:   "corto",
  color:     HEI_COL,
  icono:     "🐧",
  imagen:    "imagenes/heilin.png",
  lore:      "Nació en el borde de una grieta del hielo que nadie supo cerrar. Para ella la distancia es una sugerencia: aparece donde estás, te lleva adonde ella quiere o te manda al otro lado del mapa. Y siempre llega primero.",

  stats: { vida: 60, resistencia: 44, ataque: 86, magia: 62 },

  arena: {
    hp: 202, spd: 3.2, hat: HEI_OSC, body: "#190a28",
    pills: [{ t: "Guerrera", c: "#cf7cf0" }, { t: "Teletransporte", c: "#a95fcc" }, { t: "Corto alcance", c: "#7d4a99" }],
    pasiva: "Eco de Grieta: ataque cuerpo a cuerpo. Cada vez que se teletransporta (o teletransporta al rival) sus siguientes " + HEI_CARGA_GOLPES + " golpes salen casi al doble de rápido y hacen +" + HEI_CARGA_DANO + " de daño.",

    ataque: {
      tipo: "melee", alcance: 54, cd: 31, dano: 9,
      alGolpear(p, e) {
        addPt(e.cx, e.cy, HEI_CL, 0, -1, 2, 14); heiGrietaFx(e.cx, e.cy, 15);
        if (p.s.carga > 0) { dmgP(e, HEI_CARGA_DANO, p); heiCorte(e.cx, e.cy, Math.atan2(e.cy - p.cy, e.cx - p.cx), HEI_COL, false); for (let i = 0; i < 3; i++) addPt(e.cx, e.cy, HEI_CY, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.4, 16); }
      },
    },
    alAtacar(p, e, A, obj) {
      if (obj !== "jugador" || !(p.s.carga > 0)) return;
      p.s.carga--; p.atkT = Math.round(p.A.cd * HEI_CARGA_RAPIDEZ);
    },

    iniciar(p) { p.s = { carga: 0, cargaT: 0, fant: null }; },
    tick(p) {
      if (p.s.carga > 0 && --p.s.cargaT <= 0) p.s.carga = 0;
      if (p.s.fant && --p.s.fant.t <= 0) p.s.fant = null;
    },
    recurso(p) { return { pct: p.s.carga / HEI_CARGA_GOLPES, txt: "⚡ Grieta " + p.s.carga + "/" + HEI_CARGA_GOLPES, col: HEI_COL }; },

    skills: [
      { e: "💫", n: "Parpadeo", cd: 270, rango: HEI_Q_RANGO, dano: 14, golpes: 1, col: HEI_COL,
        desc: "Se teletransporta al instante (hasta " + HEI_Q_RANGO + " px). Si el rival está a tiro, aparece DETRÁS de él y le hace daño; si no, salta hacia donde mira. Atraviesa rocas y muros. Carga su Eco de Grieta.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango + 40), ox = p.cx, oy = p.cy;
          let dest = null, golpea = false;
          if (a.ve && a.d <= sk.rango + 40) {                       // detrás del rival, o a un lado si hay pared
            const px = -a.uy, py = a.ux;
            for (const c of [[a.ux, a.uy], [px, py], [-px, -py], [-a.ux, -a.uy]]) {
              const tx = e.cx + c[0] * HEI_Q_DETRAS, ty = e.cy + c[1] * HEI_Q_DETRAS;
              if (heiLibre(tx, ty)) { dest = { x: tx, y: ty }; golpea = true; break; }
            }
          }
          if (!dest) {                                              // hacia delante: el punto libre más lejano del trayecto
            const ang = a.ve ? a.ang : (p.facing > 0 ? 0 : Math.PI), dd = a.ve ? Math.min(sk.rango, Math.max(60, a.d - 46)) : sk.rango * .75;
            for (let d = dd; d >= 24; d -= 10) { const tx = ox + Math.cos(ang) * d, ty = oy + Math.sin(ang) * d; if (heiLibre(tx, ty)) { dest = { x: tx, y: ty }; break; } }
          }
          if (!dest) return false;                                  // todo bloqueado: no gasta el enfriamiento
          p.s.fant = { x: ox, y: oy, t: 22 };
          grito(p, "💫 PARPADEO!", HEI_COL); sfx("dodge");
          heiTp(p, dest.x, dest.y); heiHilo(ox, oy, p.cx, p.cy, HEI_COL);
          if (a.ve) p.facing = e.cx >= p.cx ? 1 : -1;
          if (golpea && !e.dead) { dmgP(e, sk.dano, p); heiCorte(e.cx, e.cy, Math.atan2(e.cy - p.cy, e.cx - p.cx), HEI_COL, true); }
          heiCargar(p);
        } },
      { e: "🌀", n: "Arrastre", cd: 420, rango: 330, dano: 12, golpes: 1, col: HEI_CY,
        desc: "Abre una grieta bajo el rival (círculo de aviso 0,4 s). Quien siga dentro es teletransportado junto a ella, aturdido " + (HEI_W_ATURDE / 60).toFixed(1) + " s, y recibe daño. Carga su Eco de Grieta.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌀 ARRASTRE!", HEI_CY); sfx("zap");
          const tz = telegrafo(a.tx, a.ty, HEI_W_R, HEI_W_AVISO, HEI_CY, () => {
            if (p.dead) return;
            const lista = enZona(p, a.tx, a.ty, HEI_W_R);
            if (!lista.length) { addFl(a.tx, a.ty - 14, "💨 vacío", "#9fe9f2"); heiCierra(a.tx, a.ty, HEI_CY); return; }
            const a0 = Math.atan2(lista[0].cy - p.cy, lista[0].cx - p.cx);
            let n = 0;
            for (const en of lista) {
              const ang = lista.length === 1 ? (p.facing > 0 ? 0 : Math.PI) : a0 + n * (6.283 / lista.length);
              const ox = en.cx, oy = en.cy;
              if (heiTp(en, p.cx + Math.cos(ang) * HEI_W_FRENTE, p.cy + Math.sin(ang) * HEI_W_FRENTE, HEI_CY)) {
                heiHilo(ox, oy, en.cx, en.cy, HEI_CY);
                aturdir(en, HEI_W_ATURDE); dmgP(en, sk.dano, p); addFl(en.cx, en.cy - 20, "🌀 ARRASTRADO", HEI_CY); n++;
              }
            }
            if (n) heiCargar(p);
          }, p);
          if (!SIM) tz.dib = heiGrietaDib;
        } },
      { e: "🕳️", n: "Triple Grieta", cd: 1800, rango: 380, dano: 22, golpes: 3, col: HEI_COL,
        desc: "Se teletransporta TRES veces seguidas junto al rival (detrás, delante y de lado, hasta 380 px) y lo corta en cada llegada: 22 + 22 + un tajo final de 35 de daño. Cada tajo lo aturde un instante. Es intocable mientras lo hace y termina con su Eco de Grieta al máximo.",
        usar(p, e, sk) {
          if (e.dead || hidden(e, p) || dst(p, e) > sk.rango) { grito(p, "¡Lejos!", "#999"); return false; }     // no gasta el enfriamiento
          grito(p, "🕳️ TRIPLE GRIETA!", HEI_COL); sfx("buff"); shk(3, 8); heiHaloE(p, HEI_E_GAP * 2 + 12);
          const total = HEI_E_GAP * 2 + 12, dir = Math.atan2(e.cy - p.cy, e.cx - p.cx);
          p.invincible = Math.max(p.invincible, total + 8); p.ocupado = Math.max(p.ocupado, total);      // intocable y concentrada mientras lo hace
          for (let k = 0; k < 3; k++) luego(k * HEI_E_GAP + 1, () => {
            if (p.dead) return;
            const t = enemigoDe(p); if (!t || t.dead) return;
            const ang = dir + [0, Math.PI, Math.PI / 2][k];                                                // detrás · delante · de lado
            p.s.fant = { x: p.cx, y: p.cy, t: 22 }; const ox = p.cx, oy = p.cy;
            if (!heiTp(p, t.cx + Math.cos(ang) * HEI_E_DIST, t.cy + Math.sin(ang) * HEI_E_DIST)) return;
            heiHilo(ox, oy, p.cx, p.cy, k === 1 ? HEI_CY : HEI_COL);
            p.facing = t.cx >= p.cx ? 1 : -1;
            const fin = k === 2, hecho = areaDano(p, p.cx, p.cy, HEI_E_RADIO, sk.dano * (fin ? HEI_E_FINAL : 1));
            const a0 = Math.atan2(t.cy - p.cy, t.cx - p.cx);
            heiCorte(t.cx, t.cy, a0 + .6, HEI_COL, fin); heiCorte(t.cx, t.cy, a0 - .6, HEI_CY, fin); if (fin) heiQuiebre(t.cx, t.cy, HEI_E_RADIO); else heiGrietaFx(t.cx, t.cy, 26);
            if (hecho) { const v = enemigoDe(p); if (v && !v.dead) aturdir(v, fin ? HEI_E_ATURDE3 : HEI_E_ATURDE); addFl(t.cx, t.cy - 22, (k + 1) + "/3" + (fin ? " 💥" : ""), HEI_CL); sfx("dash_hit"); shk(fin ? 6 : 3, 8); }
          }, p);
          luego(total, () => { heiCargar(p, HEI_CARGA_GOLPES + 1); grito(p, "⚡ GRIETA AL MÁXIMO", HEI_CL); }, p);
        } },
    ],

    dibujo: {
      ojo: HEI_CY,
      suelo(c, p) {                       // el eco que queda donde estaba antes de teletransportarse: se rasga y se deshace en esquirlas
        const f = p.s && p.s.fant; if (!f) return;
        const k = 1 - f.t / 22, a = 1 - k;
        c.save(); c.globalAlpha = a * .65; c.strokeStyle = HEI_CY; c.lineWidth = 1.6; c.shadowColor = HEI_COL; c.shadowBlur = 10; c.setLineDash([3, 3]);
        c.beginPath(); c.ellipse(f.x, f.y + 3, 13 * (1 - k * .4), 15, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
        c.fillStyle = "rgba(224,92,255,.2)"; c.fill();
        c.shadowBlur = 0; c.globalAlpha = a; c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.lineJoin = "miter";
        c.beginPath(); c.moveTo(f.x, f.y - 14); c.lineTo(f.x + 3, f.y - 6); c.lineTo(f.x - 2, f.y + 1); c.lineTo(f.x + 3, f.y + 8); c.lineTo(f.x, f.y + 16); c.stroke();
        c.restore();
        heiEsquirlas(c, f.x, f.y, k, 5, f.x * .1 + f.y, 16, a * .8, false);
      },
      aura(c, p, x, y, s) {               // con Eco de Grieta: una esquirla de cristal en órbita por cada golpe cargado
        const n = p.s && p.s.carga > 0 ? p.s.carga : 0; if (!n) return;
        const cx = x + s / 2, cy = y + s / 2, R = s / 2 + 9;
        c.save();
        for (let i = 0; i < n; i++) {
          const an = frame * .09 + i * 6.283 / n;
          c.strokeStyle = "rgba(127,243,255,.45)"; c.lineWidth = 1.5; c.shadowColor = HEI_CY; c.shadowBlur = 8; c.beginPath(); c.arc(cx, cy, R, an - .75, an); c.stroke();
          c.save(); c.translate(cx + Math.cos(an) * R, cy + Math.sin(an) * R); c.rotate(an + Math.PI / 2); c.fillStyle = i % 2 ? HEI_CY : HEI_CL; c.shadowColor = HEI_COL; c.shadowBlur = 10;
          c.beginPath(); c.moveTo(0, -6); c.lineTo(3, 0); c.lineTo(0, 6); c.lineTo(-3, 0); c.closePath(); c.fill(); c.restore();
        }
        c.restore();
      },
      extra(c, p, x, y, s) {              // cristal de grieta junto a la mano (se parte en esquirlas al cargarse) + grietas de energía en el cuerpo
        const f = p.facing > 0 ? 1 : -1, n = p.s && p.s.carga > 0 ? p.s.carga : 0, cx = x + s / 2, cy = y + s / 2;
        if (n) {
          c.save(); c.globalAlpha = .55 + .3 * Math.sin(frame * .3); c.strokeStyle = HEI_CY; c.shadowColor = HEI_COL; c.shadowBlur = 6; c.lineWidth = 1.2; c.lineJoin = "miter";
          c.beginPath(); c.moveTo(cx - 9, cy - 11); c.lineTo(cx - 5, cy - 4); c.lineTo(cx - 8, cy + 1); c.lineTo(cx - 3, cy + 8);
          c.moveTo(cx + 10, cy - 7); c.lineTo(cx + 5, cy - 1); c.lineTo(cx + 8, cy + 5); c.stroke(); c.restore();
        }
        const mx = cx + f * s * .6, my = cy + Math.sin(frame * .12) * 2;
        c.save(); c.translate(mx, my); c.rotate(frame * (.03 + .03 * n));
        c.fillStyle = HEI_COL; c.shadowColor = HEI_COL; c.shadowBlur = 8 + n * 3;
        c.beginPath(); c.moveTo(0, -6); c.lineTo(4, 0); c.lineTo(0, 6); c.lineTo(-4, 0); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.moveTo(0, -6); c.lineTo(1.6, -1); c.lineTo(-1.6, -1); c.closePath(); c.fill();
        c.restore();
        for (let i = 0; i < n; i++) {         // esquirlas satélite
          const an = -frame * .11 + i * 6.283 / n; c.save(); c.translate(mx + Math.cos(an) * 8, my + Math.sin(an) * 8); c.rotate(an); c.fillStyle = HEI_CY; c.shadowColor = HEI_CY; c.shadowBlur = 6;
          c.beginPath(); c.moveTo(2.6, 0); c.lineTo(-1.4, 1.3); c.lineTo(-1.4, -1.3); c.closePath(); c.fill(); c.restore();
        }
      },
    },
  },
});
