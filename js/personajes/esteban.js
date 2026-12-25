// ═══════════════════════════════════════════════════════
//  ESTEBAN · mago · alcance largo · rayos        (antes "Eléctrico")
//  css asociado: css/personajes/esteban.css
//
//  Pasiva "Carga estática"  cada chispa suya que acierta suma una carga; con la 5.ª ELECTROCUTA: descarga extra e INMOVILIZA 0,2 s.
//                           (antes esto era su Descarga: ahora es parte de su ataque normal)
//  Q  Reacción en Cadena    6 s: sus chispas saltan. Si hay más enemigos cerca del objetivo, también les pega (menos daño);
//                           si el objetivo está solo, le pega DOS veces (la segunda con menos daño).
//  W  Cuerpo Electrificante 4,5 s de velocidad extra, SIN escudo. Quien choque con su cuerpo recibe una descarga e inmoviliza 0,2 s.
//  E  Tormenta              zona de rayos que SE MUEVE CON ÉL.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const EST_CARGAS      = 5;      // golpes necesarios para electrocutar
const EST_DEC         = 300;    // las cargas se pierden tras 5 s sin acertar
const EST_ELEC_DANO   = 20;     // descarga extra de la electrocución
const EST_INMOV       = 12;     // 0,2 s inmovilizado (electrocución y choque)
const EST_Q_T         = 360;    // Reacción en Cadena: 6 s
const EST_Q_R         = 150;    // a cuántos px del objetivo salta la chispa
const EST_Q_MAX       = 3;      // a cuántos enemigos más salta como máximo
const EST_Q_PCT       = 0.6;    // daño de la chispa que salta (% del golpe)
const EST_Q_2DO       = 0.6;    // segundo golpe si el objetivo está solo (% del golpe)
const EST_Q_DEMORA    = 9;      // frames hasta el segundo golpe
const EST_W_T         = 270;    // Cuerpo Electrificante: 4,5 s
const EST_W_VEL       = 1.4;    // +40 % de velocidad
const EST_W_DANO      = 5;      // descarga al chocar con él
const EST_W_TOQUE     = 80;     // un mismo enemigo solo se electrocuta cada 80 frames
const EST_E_T         = 255;    // Tormenta: 3,5 s
const EST_E_R         = 200;    // radio (centrado en él)

// Estado propio (lo crea al vuelo: así funciona aunque otro personaje —Leyla— copie su ataque o sus habilidades)
function estS(p) { const s = p.s; if (s.cargas === undefined) { s.cargas = 0; s.dec = 0; s.forma = 0; s.cadenaHasta = 0; } return s; }
function estCarga(p, tope) { const s = estS(p); s.cargas = Math.min(tope, s.cargas + 1); s.dec = EST_DEC; }

// Arco eléctrico entre dos puntos (dibujo determinista: no usa Math.random)
function estArcoDib(c, z) {
  const k = z.t / z.t0, n = 6, dx = z.x2 - z.x, dy = z.y2 - z.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  c.save(); c.globalAlpha = Math.min(1, k * 1.6); c.strokeStyle = "#fffbb0"; c.lineWidth = 2.4; c.shadowColor = "#ffe844"; c.shadowBlur = 12; c.beginPath(); c.moveTo(z.x, z.y);
  for (let i = 1; i < n; i++) { const t = i / n, o = Math.sin(i * 7.3 + z.seed + z.t * 1.9) * 9; c.lineTo(z.x + dx * t + nx * o, z.y + dy * t + ny * o); }
  c.lineTo(z.x2, z.y2); c.stroke(); c.restore();
}
function estArco(x1, y1, x2, y2) { if (!SIM) zona({ x: x1, y: y1, x2, y2, r: 0, t: 9, cada: 0, seed: (x1 + y2) % 17, dib: estArcoDib }); }

// ── Diseño propio: rayos ramificados, jaulas de chispas y nubes de tormenta ──
function estFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#ffe844", t: "estFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; c.shadowColor = "#ffe844"; c.shadowBlur = 10; fn(c, 1 - a, a); c.restore(); } }); }
// Rayo quebrado entre dos puntos (determinista: depende de la semilla y el frame)
function estRayoLinea(c, x0, y0, x1, y1, seed, w, col, n) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); c.moveTo(x0, y0);
  for (let i = 1; i < n; i++) { const t = i / n, o = Math.sin(i * 7.3 + seed + Math.floor(frame / 2) * 1.7) * Math.min(14, L * .12); c.lineTo(x0 + dx * t + nx * o, y0 + dy * t + ny * o); } c.lineTo(x1, y1); c.stroke();
}
// Electrocución: seis rayos salen del rival y unas chispas lo "enjaulan" mientras está inmóvil
function estDescarga(en, frames) {
  if (SIM) return;
  effects.push({ x: en.cx, y: en.cy, col: "#ffe844", t: "estDescarga", l: frames || 14, ml: frames || 14, dib(c, ef, a) {
    if (en.dead) return; const k = 1 - a, x = en.cx, y = en.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#ffe844"; c.shadowBlur = 10;
    c.fillStyle = "rgba(255,251,176," + (.5 * Math.max(0, 1 - k * 3)) + ")"; c.beginPath(); c.arc(x, y, 24, 0, 6.283); c.fill();
    for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + .4, L = 20 + (i % 3) * 7; estRayoLinea(c, x + Math.cos(an) * 6, y + Math.sin(an) * 6, x + Math.cos(an) * L, y + Math.sin(an) * L, i * 3, 2.4 * a + .6, i % 2 ? "rgba(255,251,176," + a + ")" : "rgba(170,255,255," + a + ")", 4); }
    c.strokeStyle = "rgba(255,251,176," + (.8 * a) + ")"; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const an = frame * .4 + i * 2.09; c.beginPath(); c.arc(x, y, 18 + Math.sin(frame * .8 + i) * 2, an, an + 1); c.stroke(); }
    c.restore();
  } });
}
// Chispazo pequeño (impacto de la cadena)
function estChispazo(x, y) {
  estFx(x, y, 9, (c, k, a) => { c.strokeStyle = "rgba(255,251,176," + a + ")"; c.lineWidth = 2; c.lineCap = "round"; for (let i = 0; i < 6; i++) { const an = i * 1.0472 + .3, r0 = 2 + k * 4, r1 = r0 + 6 + (i % 2) * 5 + k * 8; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an + .3) * (r0 + r1) / 2, y + Math.sin(an + .3) * (r0 + r1) / 2); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); } });
}
// Rayo que cae del cielo con ramificaciones, mancha de quemado y estrella de impacto
function estRayoCielo(x, y) {
  estFx(x, y, 16, (c, k, a) => { const top = y - 230;
    c.fillStyle = "rgba(60,40,0," + (.35 * a) + ")"; c.beginPath(); c.ellipse(x, y, 22, 10, 0, 0, 6.283); c.fill();
    c.globalAlpha = Math.min(1, a * 2.2); estRayoLinea(c, x, top, x, y, x * .1, 9 * a + 2, "rgba(255,240,120,.55)", 10); estRayoLinea(c, x, top, x, y, x * .1, 3.4 * a + 1, "#ffffff", 10);
    estRayoLinea(c, x + 1, y - 120, x + 36, y - 60, 3, 2, "rgba(255,251,176,.9)", 4); estRayoLinea(c, x - 1, y - 90, x - 30, y - 40, 7, 1.8, "rgba(255,251,176,.9)", 4); c.globalAlpha = 1;
    c.fillStyle = "rgba(255,251,176," + a + ")"; c.beginPath(); for (let i = 0; i < 14; i++) { const an = i * .4488, r = (i % 2 ? 7 : 20) * (.6 + k); i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * .6) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r * .6); } c.closePath(); c.fill(); });
}
// Marcador de impacto: círculo de estática que se carga (radio real)
function estMarcaDib(c, z) {
  const k = 1 - z.t / (z.t0 || z.t || 1), R = z.r; c.globalAlpha = 1; c.shadowColor = "#ffe844"; c.shadowBlur = 8;
  c.fillStyle = "rgba(255,245,138," + (.05 + .2 * k) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,245,138,.9)"; c.lineWidth = 1.8; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  for (let i = 0; i < 4; i++) { const an = i * 1.5708 + k * 4; estRayoLinea(c, z.x + Math.cos(an) * R, z.y + Math.sin(an) * R, z.x + Math.cos(an + 1.5708) * R, z.y + Math.sin(an + 1.5708) * R, i * 5, 1.2, "rgba(255,251,176," + (.35 + .5 * k) + ")", 5); }
}
// Reacción en Cadena (lanzamiento): rayos que se enlazan en eslabones alrededor de Esteban
function estEslabones(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#ffe844", t: "estEslabones", l: 28, ml: 28, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#ffe844"; c.shadowBlur = 8; c.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) { const an = i * 1.5708 + k * 4, d = 18 + k * 18; c.save(); c.translate(x + Math.cos(an) * d, y + Math.sin(an) * d * .85); c.rotate(an); c.strokeStyle = (i % 2 ? "rgba(255,251,176," : "rgba(170,255,255,") + a + ")"; c.beginPath(); c.ellipse(0, 0, 8, 4, 0, 0, 6.283); c.stroke(); c.restore(); }
    for (let i = 0; i < 4; i++) { const a0 = i * 1.5708 + k * 4, a1 = (i + 1) * 1.5708 + k * 4, d = 18 + k * 18; estRayoLinea(c, x + Math.cos(a0) * d, y + Math.sin(a0) * d * .85, x + Math.cos(a1) * d, y + Math.sin(a1) * d * .85, i * 2, 1.6, "rgba(255,251,176," + (.8 * a) + ")", 4); }
    c.restore();
  } });
}
// Cuerpo Electrificante (lanzamiento): sobrecarga en espiral que sube por el cuerpo
function estSobrecarga(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#aaffff", t: "estSobrecarga", l: 26, ml: 26, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy + 16; c.save(); c.globalAlpha = 1; c.shadowColor = "#aaffff"; c.shadowBlur = 10; c.lineCap = "round";
    for (let arm = 0; arm < 3; arm++) { c.strokeStyle = (arm % 2 ? "rgba(255,251,176," : "rgba(170,255,255,") + a + ")"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, an = arm * 2.094 + u * 6 + k * 9, r = 22 - u * 6; const px = x + Math.cos(an) * r, py = y - u * 40 * Math.min(1, k * 2.4) + Math.sin(an) * r * .35; i ? c.lineTo(px + Math.sin(i * 5 + frame) * 1.4, py) : c.moveTo(px, py); } c.stroke(); }
    c.restore();
  } });
}
// Tormenta que lo sigue: borde de nubarrones, destellos internos y estática
function estNubeDib(c, z) {
  const R = z.r, k = Math.min(1, (z.t0 - z.t) / 20, z.t / 24); c.globalAlpha = k; c.shadowBlur = 0;
  const g = c.createRadialGradient(z.x, z.y, R * .3, z.x, z.y, R); g.addColorStop(0, "rgba(60,50,90,0)"); g.addColorStop(.8, "rgba(60,50,90,.12)"); g.addColorStop(1, "rgba(40,34,70,.32)"); c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  for (let i = 0; i < 22; i++) { const an = i / 22 * 6.283 + frame * .004, rr = R * (.95 + Math.sin(i * 3.1 + frame * .02) * .04); c.fillStyle = "rgba(54,46,86," + (.5 * k) + ")"; c.beginPath(); c.arc(z.x + Math.cos(an) * rr, z.y + Math.sin(an) * rr * .96, 10 + (i % 3) * 3, 0, 6.283); c.fill(); }
  c.shadowColor = "#ffe844"; c.shadowBlur = 8; c.strokeStyle = "rgba(255,232,68," + (.55 * k) + ")"; c.lineWidth = 1.6; c.setLineDash([10, 9]); c.lineDashOffset = -frame * .6; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke(); c.setLineDash([]);
  if (Math.floor(frame / 7) % 3 === 0) { const i = Math.floor(frame / 7) % 22, an = i / 22 * 6.283; c.globalAlpha = k * .8; estRayoLinea(c, z.x + Math.cos(an) * R, z.y + Math.sin(an) * R, z.x + Math.cos(an + 2.2) * R * .8, z.y + Math.sin(an + 2.2) * R * .8, i, 1.6, "rgba(255,251,176,.9)", 6); }
}

// Electrocución (5.ª carga): descarga extra e inmoviliza
function estElectrocutar(p, en) {
  dmgP(en, EST_ELEC_DANO, p); inmovilizar(en, EST_INMOV);
  addFl(en.cx, en.cy - 20, "⚡ ELECTROCUTADO", "#ffe844"); estDescarga(en, 16); sfx("zap"); shk(2, 5);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; addPt(en.cx, en.cy, i % 2 ? "#fffbb0" : "#ffe844", Math.cos(a) * 3, Math.sin(a) * 3, 2.6, 18); }
}
// Reacción en cadena: salta a los enemigos cercanos al objetivo; si está solo, golpea dos veces
function estCadena(p, en, dano) {
  const cerca = enemigosDe(p).filter(o => o !== en && !o.dead && !hidden(o, p) && Math.hypot(o.cx - en.cx, o.cy - en.cy) <= EST_Q_R)
    .sort((a, b) => Math.hypot(a.cx - en.cx, a.cy - en.cy) - Math.hypot(b.cx - en.cx, b.cy - en.cy)).slice(0, EST_Q_MAX);
  if (cerca.length) {
    for (const o of cerca) { estArco(en.cx, en.cy, o.cx, o.cy); dmgP(o, Math.max(1, dano * EST_Q_PCT), p); estChispazo(o.cx, o.cy); }
  } else {
    luego(EST_Q_DEMORA, () => {
      if (en.dead || hidden(en, p)) return;
      estArco(p.cx, p.cy, en.cx, en.cy); enBasico(() => dmgP(en, Math.max(1, dano * EST_Q_2DO), p)); estChispazo(en.cx, en.cy); addPt(en.cx, en.cy, "#ffe844", 0, -1, 2.4, 14);
    }, p);
  }
}
// Cuerpo eléctrico: chispas alrededor mientras dura
function estCuerpoDib(c, z) {
  const k = Math.min(1, z.t / 30), n = 7; c.save(); c.globalAlpha = .85 * k; c.strokeStyle = "#fffbb0"; c.lineWidth = 1.8; c.shadowColor = "#ffe844"; c.shadowBlur = 10;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + frame * .21, r0 = 15, r1 = 24 + Math.sin(frame * .9 + i * 2.1) * 6, j = Math.sin(frame * 1.3 + i * 5.7) * .22;
    c.beginPath(); c.moveTo(z.x + Math.cos(a) * r0, z.y + Math.sin(a) * r0); c.lineTo(z.x + Math.cos(a + j) * (r0 + r1) / 2, z.y + Math.sin(a + j) * (r0 + r1) / 2); c.lineTo(z.x + Math.cos(a - j) * r1, z.y + Math.sin(a - j) * r1); c.stroke();
  }
  c.globalAlpha = .22 * k; c.fillStyle = "#ffe844"; c.beginPath(); c.arc(z.x, z.y, 22, 0, 6.283); c.fill(); c.restore();
}

registrarPersonaje("esteban", {
  nombre:    "Esteban",
  categoria: "mago",
  alcance:   "largo",
  color:     "#ffe844",
  icono:     "🐧",
  imagen:    "imagenes/esteban.png",
  lore:      "Un accidente en un laboratorio antártico lo transformó en conductor de rayos. Ahora controla tormentas con la mente.",

  stats: { vida: 58, resistencia: 35, ataque: 70, magia: 95 },

  arena: {
    hp: 200, spd: 3.2, hat: "#5a4400", body: "#2a1e00",
    pills: [{ t: "Mago", c: "#aa8800" }, { t: "Largo alcance", c: "#886600" }],
    pasiva: "Carga estática: cada chispa suya que acierta suma una carga; con el 5.º golpe ELECTROCUTA: descarga extra e inmoviliza 0,2 s (las cargas se pierden tras 5 s sin acertar).",

    ataque: {
      tipo: "rango", alcance: 300, cd: 40, dano: 10, vel: 13, r: 4, col: "#ffe844", proy: "chispa", sfx: "zap",
      alDisparar(p, e, pr) {
        pr.alGolpear = (q, en) => {
          const s = estS(p); s.dec = EST_DEC;
          if (++s.cargas >= EST_CARGAS) { s.cargas = 0; estElectrocutar(p, en); }
          else addPt(p.cx, p.cy, "#ffe844", 0, -1, 2, 12);
          if (frame < s.cadenaHasta) estCadena(p, en, q.dano);
        };
      },
    },

    iniciar(p) { p.s = { cargas: 0, dec: 0, forma: 0, cadenaHasta: 0 }; },
    tick(p) { const s = estS(p); if (s.cargas > 0 && --s.dec <= 0) s.cargas = 0; if (s.forma > 0) s.forma--; },
    recurso(p) { const s = estS(p), cad = s.cadenaHasta - frame; return { pct: s.cargas / EST_CARGAS, txt: "⚡ " + s.cargas + "/" + EST_CARGAS + (cad > 0 ? " · 🔗 " + (cad / 60).toFixed(1) + " s" : ""), col: "#ffe844" }; },

    skills: [
      { e: "🔗", n: "Reacción en Cadena", cd: 600, rango: 0, dano: 0, golpes: 0, col: "#ffe844",
        desc: "6 s: sus chispas saltan en cadena. Si hay más enemigos cerca del objetivo, la chispa también les pega (" + Math.round(EST_Q_PCT * 100) + " % del daño). Si el objetivo está solo, le pega DOS veces: la segunda con " + Math.round(EST_Q_2DO * 100) + " % del daño.",
        usar(p, e, sk) {
          const s = estS(p); s.cadenaHasta = frame + EST_Q_T;
          grito(p, "🔗 CADENA!", "#ffe844"); sfx("zap"); estEslabones(p);
          for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; addPt(p.cx, p.cy, i % 2 ? "#fffbb0" : "#ffe844", Math.cos(a) * 3.4, Math.sin(a) * 3.4, 2.4, 20); }
        } },
      { e: "🔵", n: "Cuerpo Electrificante", cd: 480, rango: 0, dano: 0, golpes: 0, col: "#aaffff",
        desc: "4,5 s con +40 % de velocidad (sin escudo) y el cuerpo electrificado: quien choque con él recibe una descarga de " + EST_W_DANO + " y queda inmovilizado 0,2 s.",
        usar(p, e, sk) {
          const s = estS(p); s.forma = EST_W_T;
          grito(p, "🔵 ELECTRIFICADO!", "#aaffff"); sfx("zap"); estado(p, "vel", EST_W_VEL, EST_W_T); estCarga(p, EST_CARGAS - 1);
          estSobrecarga(p);
          zona({ x: p.cx, y: p.cy, r: 22, t: EST_W_T, cada: 2, sigue: true, dueno: p, dib: estCuerpoDib, toques: new Map(),
            alTick(z) {
              for (const en of enemigosDe(p)) {
                if (en.dead || en.dodging || Math.hypot(en.cx - p.cx, en.cy - p.cy) > CS * 1.2) continue;
                if ((z.toques.get(en) || 0) > frame) continue;
                z.toques.set(en, frame + EST_W_TOQUE);
                dmgP(en, EST_W_DANO, p); inmovilizar(en, EST_INMOV); addFl(en.cx, en.cy - 18, "⚡ DESCARGA", "#aaffff"); estDescarga(en, 12); sfx("zap");
                estArco(p.cx, p.cy, en.cx, en.cy);
              }
            } });
        } },
      { e: "🌩️", n: "Tormenta", cd: 950, rango: 270, dano: 16, golpes: 3, col: "#ffff44",
        desc: "Una tormenta que SE MUEVE CON ÉL durante 4 s: caen rayos al azar a su alrededor (se ven un instante antes).",
        usar(p, e, sk) {
          grito(p, "🌩️ TORMENTA!", "#ffff44"); sfx("thunder"); shk(4, 10);
          zona({ x: p.cx, y: p.cy, r: EST_E_R, t: EST_E_T, cada: 20, sigue: true, col: "#ffe844", dueno: p, dib: SIM ? undefined : estNubeDib,
            alTick(z) {
              const ens = enZona(p, z.x, z.y, z.r), mira = ens.length > 0 && (z.n = (z.n || 0) + 1) % 2 === 0, en = mira ? (ens.length > 1 ? ens[(Math.random() * ens.length) | 0] : ens[0]) : null;   // 1 de cada 2 rayos va hacia un rival
              const ang = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (mira ? 28 : z.r - 30), bx = (mira ? en.cx : z.x) + Math.cos(ang) * d, by = (mira ? en.cy : z.y) + Math.sin(ang) * d;
              const tz = telegrafo(bx, by, 36, 16, "#fff58a", () => {
                estRayoCielo(bx, by); shk(2, 4); sfx("zap");
                if (areaDano(p, bx, by, 36, sk.dano)) estCarga(p, EST_CARGAS - 1);
              }, p);
              if (!SIM) tz.dib = estMarcaDib;
            } });
        } },
    ],

    dibujo: {
      ojo: "#ffcc00",
      proy: {
        chispa(c, pr) {   // chispa con cola de zigzag eléctrico
          const a = Math.atan2(pr.vy, pr.vx); c.save(); c.shadowColor = "#ffff88"; c.shadowBlur = 12;
          estRayoLinea(c, pr.x - Math.cos(a) * 20, pr.y - Math.sin(a) * 20, pr.x, pr.y, pr.x * .3, 2, "rgba(255,251,176,.85)", 4);
          c.fillStyle = "#ffe844"; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(pr.x, pr.y, pr.r * .45, 0, 6.283); c.fill(); c.restore();
        },
        rayo(c, pr) { c.strokeStyle = "#fffbb0"; c.lineWidth = 3; c.shadowColor = "#ffe844"; c.shadowBlur = 14; c.beginPath(); const a = Math.atan2(pr.vy, pr.vx), ca = Math.cos(a), sa = Math.sin(a);
          c.moveTo(pr.x - ca * 14, pr.y - sa * 14); c.lineTo(pr.x - ca * 4 - sa * 5, pr.y - sa * 4 + ca * 5); c.lineTo(pr.x + ca * 3 + sa * 5, pr.y + sa * 3 - ca * 5); c.lineTo(pr.x + ca * 12, pr.y + sa * 12); c.stroke(); },
      },
      aura(c, p, x, y, s) {
        if (p.s.forma > 0) { c.shadowColor = p.color; c.shadowBlur = 24; c.strokeStyle = p.color + "aa"; c.lineWidth = 2.5; c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2 + 8, 0, 6.283); c.stroke(); c.shadowBlur = 0; }
        if (p.s.cadenaHasta > frame) {                          // Reacción en Cadena: chispas que saltan alrededor
          c.save(); c.strokeStyle = "#fffbb0"; c.lineWidth = 1.6; c.shadowColor = "#ffe844"; c.shadowBlur = 8;
          for (let i = 0; i < 3; i++) { const a = frame * .11 + i * 2.09, r = s / 2 + 10; c.beginPath(); c.moveTo(x + s / 2 + Math.cos(a) * r, y + s / 2 + Math.sin(a) * r); c.lineTo(x + s / 2 + Math.cos(a + .35) * (r + 7), y + s / 2 + Math.sin(a + .35) * (r + 7)); c.lineTo(x + s / 2 + Math.cos(a + .1) * (r + 13), y + s / 2 + Math.sin(a + .1) * (r + 13)); c.stroke(); }
          c.restore();
        }
      },
      extra(c, p, x, y, s) { const n = p.s.cargas | 0; for (let i = 0; i < n; i++) { const ang = (i / EST_CARGAS) * 6.283 - 1.57, cr = s / 2 + 7; c.fillStyle = n >= EST_CARGAS - 1 && frame % 10 < 5 ? "#ffffff" : "#ffe844"; c.shadowColor = "#ffe844"; c.shadowBlur = 5; c.beginPath(); c.arc(x + s / 2 + Math.cos(ang) * cr, y + s / 2 + Math.sin(ang) * cr, 2.5, 0, 6.283); c.fill(); } },
    },
  },
});
