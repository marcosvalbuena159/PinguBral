// ═══════════════════════════════════════════════════════
//  TILAY · tanque · alcance corto · el que se derrite
//  css asociado: css/personajes/tilay.css
//
//  Pasiva (ataque normal, cuerpo a cuerpo): cada 4 golpes forman un ciclo.
//      2.º golpe → una parte de él se vuelve LÍQUIDO y queda como un charco (ralentiza al rival que lo pise).
//      4.º golpe → ese líquido REGRESA a él y le restaura vida.
//  Q  Succión Líquida   roba vida del rival en forma de líquido: se cura, se hace GRANDE y hace más daño un rato.
//  W  Forma Líquida     se derrite y se desliza: no recibe daño ni controles y va más rápido (no ataca mientras tanto).
//  E  Esencia Líquida   la definitiva: durante unos segundos su esencia queda "viva". Si muere en ese tiempo NO revive:
//                       se deshace en CINCO CHARCOS que saltan uno tras otro hacia el rival más cercano,
//                       le hacen daño al caer y lo ralentizan. Cada charco avisa dónde va a caer (se puede esquivar).
//                       (motor: arena.alMorir(p) lanza los charcos; no usan zona() porque el dueño ya está muerto)
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const TILAY_CURA       = 0.07;   // fracción de su vida máxima que recupera cuando el líquido regresa (pasiva)
const TILAY_CHARCO_T   = 600;    // cuánto dura el charco si no lo recoge (10 s)
const TILAY_CHARCO_R   = 42;     // radio del charco
const TILAY_CHARCO_SLOW = 0.78;  // el rival dentro del charco va al 78 % de velocidad
const TILAY_Q_ROBO     = 0.9;    // fracción del daño de la Q que se convierte en vida
const TILAY_Q_T        = 360;    // duración de "grande" (6 s)
const TILAY_Q_DMG      = 1.3;    // +30 % de daño mientras es grande
const TILAY_Q_TAM      = 1.35;   // tamaño al que crece
const TILAY_W_T        = 110;    // duración de la forma líquida (1,8 s)
const TILAY_W_VEL      = 1.5;    // +50 % de velocidad
const TILAY_E_T        = 720;    // cuánto tiempo está "activa" la esencia esperando una muerte (12 s)
const TILAY_CHARCOS    = 5;      // en cuántos charcos se deshace al morir
const TILAY_CH_DANO    = 15;     // daño de cada charco al caer
const TILAY_CH_R       = 50;     // radio del impacto
const TILAY_CH_VUELO   = 36;     // frames que dura cada salto (0,6 s)
const TILAY_CH_AVISO   = 18;     // frames antes de caer en los que ya no persigue: el punto de caída queda fijo y avisado
const TILAY_CH_SEP     = 9;      // frames entre un charco y el siguiente
const TILAY_CH_SLOW    = 0.7;    // el rival golpeado va al 70 % de velocidad…
const TILAY_CH_SLOW_T  = 70;     // …durante ~1,2 s

// ── Diseño propio: salpicaduras, remolinos y columnas de agua (sin aros genéricos) ──
const TILAY_AGUA = "#7fb4ff", TILAY_AGUA_CL = "#d6ebff";
function tilayGota(c, x, y, r, a, ang) {                                       // gota con brillo
  c.save(); c.translate(x, y); c.rotate(ang || 0); c.globalAlpha = a; c.fillStyle = "rgba(111,170,255,1)";
  c.beginPath(); c.moveTo(0, -r * 1.7); c.quadraticCurveTo(r * 1.1, -r * .2, 0, r); c.quadraticCurveTo(-r * 1.1, -r * .2, 0, -r * 1.7); c.fill();
  c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.arc(-r * .3, -r * .2, r * .28, 0, 6.283); c.fill(); c.restore();
}
// Corona de salpicadura: gotas que saltan en abanico, ondas en el suelo y un charquito que se seca
function tilayCorona(x, y, R, frames, mancha) {
  if (SIM) return;
  effects.push({ x, y, col: TILAY_AGUA, t: "tilayCorona", l: frames, ml: frames, dib(c, ef, a) {
    const k = 1 - a; c.save(); c.globalAlpha = 1; c.shadowColor = "#4f8cff"; c.shadowBlur = 8;
    if (mancha) { c.fillStyle = "rgba(79,140,255," + (.4 * a) + ")"; c.beginPath(); c.ellipse(x, y, R * .8 * Math.min(1, k * 4 + .3), R * .45 * Math.min(1, k * 4 + .3), 0, 0, 6.283); c.fill(); }
    for (let i = 0; i < 2; i++) { const u = Math.max(0, Math.min(1, k * 1.35 - i * .22)); c.strokeStyle = "rgba(214,235,255," + (.85 * (1 - u)) + ")"; c.lineWidth = 2.4 - i * .7; c.beginPath(); c.ellipse(x, y, R * (.2 + u * .8), R * (.2 + u * .8) * .56, 0, 0, 6.283); c.stroke(); }
    c.shadowBlur = 0; const n = 12;
    for (let i = 0; i < n; i++) { const an = i / n * 6.283 + .35, sp = R * (.5 + (i % 3) * .17) * Math.min(1, k * 1.6), alt = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (16 + (i % 4) * 6);
      tilayGota(c, x + Math.cos(an) * sp, y + Math.sin(an) * sp * .56 - alt, 3.1 * (1 - k * .45), Math.min(1, a * 2.2), Math.cos(an) * .5 * (k - .5)); }
    c.restore();
  } });
}
// Remolino en espiral que sube por el cuerpo de p (forma líquida)
function tilayVortice(p, frames, sube) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: TILAY_AGUA, t: "tilayVortice", l: frames, ml: frames, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy + 14, alt = 30 * Math.min(1, k * 2.4), tapa = sube ? 1 : 1 - k * .6;
    c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = "#4f8cff"; c.shadowBlur = 8;
    for (let arm = 0; arm < 3; arm++) for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? "rgba(214,235,255," + (a * .9) + ")" : "rgba(79,140,255," + (a * .75) + ")"; c.lineWidth = pass ? 1.4 : 3.6; c.beginPath();
      for (let t = 0; t <= 16; t++) { const u = t / 16, an = arm * 2.094 + u * 4.4 + k * (sube ? 11 : -11), r = (34 - 24 * u) * tapa; c.lineTo(x + Math.cos(an) * r, y - u * alt + Math.sin(an) * r * .4); }
      c.stroke();
    }
    c.restore();
  } });
}
// Columna de agua viva que sube desde los pies (esencia)
function tilayColumna(p, frames) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: TILAY_AGUA, t: "tilayColumna", l: frames, ml: frames, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy + 16, h = 66 * Math.min(1, k * 3.2), w = 19 * (1 - k * .3); c.save(); c.globalAlpha = 1;
    const g = c.createLinearGradient(0, y, 0, y - h - 1); g.addColorStop(0, "rgba(111,170,255," + (a * .6) + ")"); g.addColorStop(1, "rgba(214,235,255,0)"); c.fillStyle = g;
    c.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10; c.lineTo(x - w * (1 - u * .35) + Math.sin(u * 7 - frame * .3) * 2.2, y - h * u); }
    for (let i = 10; i >= 0; i--) { const u = i / 10; c.lineTo(x + w * (1 - u * .35) + Math.sin(u * 7 - frame * .3 + 2) * 2.2, y - h * u); } c.closePath(); c.fill();
    c.strokeStyle = "rgba(214,235,255," + (a * .85) + ")"; c.lineWidth = 2; c.shadowColor = "#4f8cff"; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y, w * 1.25, w * .5, 0, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 7; i++) { const u = (k * 1.7 + i * .15) % 1; c.fillStyle = "rgba(235,245,255," + (a * .9 * (1 - u * .6)) + ")"; c.beginPath(); c.arc(x + Math.sin(i * 2.3 + u * 6) * w * .7, y - u * h, 1.6 + (i % 3) * .8, 0, 6.283); c.fill(); }
    for (let i = 0; i < 3; i++) { const an = frame * .12 + i * 2.094; tilayGota(c, x + Math.cos(an) * (w + 8), y - h * .55 + Math.sin(an) * 7, 2.8, a, 0); }
    c.restore();
  } });
}
// Hilo de agua que viaja de la víctima a Tilay (succión)
function tilaySorbo(v, p, frames) {
  if (SIM) return;
  effects.push({ x: v.cx, y: v.cy, col: TILAY_AGUA, t: "tilaySorbo", l: frames, ml: frames, dib(c, ef, a) {
    const k = 1 - a, x0 = v.cx, y0 = v.cy, x1 = p.cx, y1 = p.cy, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = "#4f8cff"; c.shadowBlur = 8;
    for (let pass = 0; pass < 2; pass++) { c.strokeStyle = pass ? "rgba(214,235,255," + (a * .85) + ")" : "rgba(79,140,255," + (a * .7) + ")"; c.lineWidth = pass ? 1.8 : 5 * a + 1; c.beginPath();
      for (let i = 0; i <= 16; i++) { const u = i / 16, w = Math.sin(u * Math.PI) * Math.sin(u * 9 - frame * .35) * 5 * a; c.lineTo(x0 + dx * u + nx * w, y0 + dy * u + ny * w); } c.stroke(); }
    c.shadowBlur = 0; for (let i = 0; i < 5; i++) { const u = (k * 1.6 + i * .2) % 1, w = Math.sin(u * 9 + i) * 3; tilayGota(c, x0 + dx * u + nx * w, y0 + dy * u + ny * w, 2.8 * (1 - u * .4), a, Math.atan2(dy, dx) + 1.57); }
    c.restore();
  } });
}
// Se hincha: contorno de gelatina que se expande + burbujas
function tilayHincha(p, frames) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: TILAY_AGUA, t: "tilayHincha", l: frames, ml: frames, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy + 2; c.save(); c.globalAlpha = 1; c.shadowColor = "#4f8cff"; c.shadowBlur = 8;
    for (let j = 0; j < 2; j++) { const q = Math.max(0, Math.min(1, k * 1.3 - j * .2)); c.strokeStyle = "rgba(190,225,255," + (.85 * (1 - q)) + ")"; c.lineWidth = 3 - j; c.beginPath();
      for (let i = 0; i <= 22; i++) { const an = i / 22 * 6.283, r = (20 + q * 20) * (1 + Math.sin(an * 5 + frame * .35) * .07 * (1 - q)); i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * 1.1) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r * 1.1); } c.closePath(); c.stroke(); }
    c.shadowBlur = 0; for (let i = 0; i < 6; i++) { const u = (k * 1.5 + i * .17) % 1; c.fillStyle = "rgba(235,245,255," + (a * .85) + ")"; c.beginPath(); c.arc(x + Math.sin(i * 2.1) * 16, y + 18 - u * 40, 1.8 + (i % 3) * .7, 0, 6.283); c.fill(); }
    c.restore();
  } });
}
// Oleada de agua del golpe: media luna que barre hacia delante
function tilayOla(p) {
  if (SIM) return;
  const dir = p.facing || 1, x = p.cx + dir * 30, y = p.cy;
  effects.push({ x, y, col: TILAY_AGUA, t: "tilayOla", l: 14, ml: 14, dib(c, ef, a) {
    const k = 1 - a; c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = "#4f8cff"; c.shadowBlur = 8;
    for (let j = 0; j < 2; j++) { c.strokeStyle = j ? "rgba(214,235,255," + (a * .9) + ")" : "rgba(79,140,255," + (a * .7) + ")"; c.lineWidth = j ? 1.6 : 5 * a + 1; c.beginPath(); c.arc(x - dir * 18, y, 28 + k * 9, dir > 0 ? -.9 + k * .4 : 3.14 - .9 + k * -.4, dir > 0 ? .9 + k * .4 : 3.14 + .9 - k * .4); c.stroke(); }
    c.shadowBlur = 0; for (let i = 0; i < 4; i++) { const an = (i - 1.5) * .5, r = 30 + k * 16 + i * 2; tilayGota(c, x - dir * 18 + Math.cos(dir > 0 ? an : 3.14 - an) * r, y + Math.sin(an) * r - k * 4, 2.4, a * .9, 0); }
    c.restore();
  } });
}

// ── pasiva: soltar y recoger el líquido ──
function tilaySoltar(p, x, y) {
  if (p.s.charco) tilayQuitarCharco(p.s.charco);
  p.s.charco = zona({ x, y, r: TILAY_CHARCO_R, t: TILAY_CHARCO_T, cada: 6, dueno: p, col: "#4f8cff", nace: frame, charcoTilay: true,
    alTick(z) { enZona(p, z.x, z.y, z.r).forEach(v => estado(v, "slow", TILAY_CHARCO_SLOW, 14)); },
    dib: tilayDibCharco });
  addFl(x, y - 14, "💧 LÍQUIDO", "#7fb4ff"); tilayCorona(x, y, 36, 22);
  for (let i = 0; i < 7; i++) addPt(x, y, "#7fb4ff", (Math.random() - .5) * 4, -Math.random() * 3, 3, 24);
}
function tilayQuitarCharco(z) { z.t = 0; const i = zonas.indexOf(z); if (i >= 0) zonas.splice(i, 1); }
function tilayRecoger(p) {
  const z = p.s.charco; p.s.charco = null;
  if (!z || z.t <= 0) return;
  const fx = z.x, fy = z.y, fr = clamp(Math.round(Math.hypot(p.cx - fx, p.cy - fy) / 13), 8, 28);
  tilayQuitarCharco(z);
  if (!SIM) effects.push({ x: fx, y: fy, col: "#7fb4ff", t: "liquidoVuelve", l: fr, ml: fr, dib: (c, ef, a) => {
    const u = 1 - a, x = fx + (p.cx - fx) * u, y = fy + (p.cy - fy) * u - Math.sin(u * Math.PI) * 16, r = 7 + Math.sin(u * Math.PI) * 3;
    c.globalAlpha = .95; c.fillStyle = "#6aa5ff"; c.shadowColor = "#4f8cff"; c.shadowBlur = 12; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .3, 0, 6.283); c.fill();
  } });
  luego(fr, () => {
    if (p.dead) return;
    const c = curar(p, Math.round(p.maxHp * TILAY_CURA));
    tilayHincha(p, 18); sfx("buff");
    for (let i = 0; i < 8; i++) addPt(p.cx, p.cy, "#9cc6ff", (Math.random() - .5) * 4, -Math.random() * 3, 3, 22);
    if (!c) addFl(p.cx, p.cy - 14, "💧 REGRESA", "#7fb4ff");
  }, p);
}
// Al morir con la esencia activa: cinco charcos saltan hacia el rival. El dueño ya está muerto, así que se usa luego() SIN dueño.
function tilayCharcos(p) {
  const ox = p.cx, oy = p.cy;
  addFl(ox, oy - 26, "💠 ¡SE DESHACE!", "#a0d8ff"); tilayCorona(ox, oy, 74, 36, true); tilayVortice({ cx: ox, cy: oy, dead: false }, 30, false); sfx("freeze"); shk(5, 12);
  for (let i = 0; i < 22; i++) addPt(ox, oy, "#7fb4ff", (Math.random() - .5) * 7, -Math.random() * 4, 4, 36);
  for (let i = 0; i < TILAY_CHARCOS; i++) luego(4 + i * TILAY_CH_SEP, () => {
    const v = enemigoDe(p); if (!v || v.dead) return;            // sin rival vivo no hay a dónde saltar
    const ch = { sx: ox + (Math.random() - .5) * 16, sy: oy + (Math.random() - .5) * 10, tx: v.cx, ty: v.cy, fija: false, t0: frame };
    const dd = i ? 8 + Math.random() * 30 : 0, aa = Math.random() * 6.283;
    luego(TILAY_CH_VUELO - TILAY_CH_AVISO, () => { const w = enemigoDe(p); if (w && !w.dead) { ch.tx = w.cx + Math.cos(aa) * dd; ch.ty = w.cy + Math.sin(aa) * dd; } ch.fija = true; });
    luego(TILAY_CH_VUELO, () => {
      const w = enemigoDe(p);
      tilayCorona(ch.tx, ch.ty, TILAY_CH_R * 1.2, 26, true); sfx("water_ray");
      for (let j = 0; j < 9; j++) addPt(ch.tx, ch.ty, "#9cc6ff", (Math.random() - .5) * 5, -Math.random() * 3.5, 3, 22);
      if (w && !w.dead && areaDano(p, ch.tx, ch.ty, TILAY_CH_R, TILAY_CH_DANO)) { estado(w, "slow", TILAY_CH_SLOW, TILAY_CH_SLOW_T); shk(3, 6); }
    });
    if (SIM) return;
    effects.push({ x: ox, y: oy, col: "#7fb4ff", t: "charcoSalta", l: TILAY_CH_VUELO, ml: TILAY_CH_VUELO, dib: (c, ef, a) => {
      const u = 1 - a, v2 = enemigoDe(p), ax = ch.fija || !v2 ? ch.tx : v2.cx, ay = ch.fija || !v2 ? ch.ty : v2.cy;
      const x = ch.sx + (ax - ch.sx) * u, y = ch.sy + (ay - ch.sy) * u, h = Math.sin(u * Math.PI) * 70;
      if (ch.fija) {                                           // aviso del punto de caída
        c.globalAlpha = .35 + .35 * u; c.strokeStyle = "#bfe0ff"; c.lineWidth = 2; c.setLineDash([5, 5]); c.lineDashOffset = -frame;
        c.beginPath(); c.ellipse(ch.tx, ch.ty, TILAY_CH_R, TILAY_CH_R * .6, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
      }
      c.globalAlpha = .3; c.fillStyle = "#14298a"; c.beginPath(); c.ellipse(x, y + 4, 11 - h * .05, 5 - h * .02, 0, 0, 6.283); c.fill();   // sombra
      const R = 9 + Math.sin(u * 9) * 1.2, sq = 1 + Math.cos(u * Math.PI) * .12;
      c.globalAlpha = .95; const g = c.createRadialGradient(x - 3, y - h - 3, 1, x, y - h, R * 1.3); g.addColorStop(0, "#d6ebff"); g.addColorStop(.5, "#5fa8ff"); g.addColorStop(1, "#2a4fd0");
      c.fillStyle = g; c.shadowColor = "#4f8cff"; c.shadowBlur = 12; c.beginPath(); c.ellipse(x, y - h, R / sq, R * sq, 0, 0, 6.283); c.fill(); c.shadowBlur = 0;
      c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(x - R * .3, y - h - R * .35, R * .3, R * .17, -.3, 0, 6.283); c.fill();
    } });
  });
}
function tilayCrecer(p) { p.s.grande = TILAY_Q_T; estado(p, "dmg", TILAY_Q_DMG, TILAY_Q_T); }

// ── dibujo ──
function tilayDibCharco(c, z) {        // charco brillante con ondas
  const k = Math.min(1, z.t / 50, (frame - z.nace) / 10 + .1), R = z.r, t = frame * .07;
  c.globalAlpha = .9 * k;
  const g = c.createRadialGradient(z.x - R * .2, z.y - R * .12, 2, z.x, z.y, R);
  g.addColorStop(0, "rgba(190,225,255,.85)"); g.addColorStop(.55, "rgba(79,140,255,.62)"); g.addColorStop(1, "rgba(29,59,176,.5)");
  c.shadowColor = "#4f8cff"; c.shadowBlur = 10; c.fillStyle = g; c.beginPath();
  for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283, rr = R * (1 + Math.sin(a * 3 + t) * .06); const px = z.x + Math.cos(a) * rr, py = z.y + Math.sin(a) * rr * .56; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.closePath(); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.3;
  for (let i = 0; i < 2; i++) { const u = ((t * .5 + i * .5) % 1); c.globalAlpha = .6 * k * (1 - u); c.beginPath(); c.ellipse(z.x, z.y, R * .25 + u * R * .6, (R * .25 + u * R * .6) * .56, 0, 0, 6.283); c.stroke(); }
  c.globalAlpha = .8 * k; c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(z.x - R * .3, z.y - R * .2, R * .2, R * .07, -.3, 0, 6.283); c.fill();
}

registrarPersonaje("tilay", {
  nombre:    "Tilay",
  categoria: "tanque",
  alcance:   "corto",
  color:     "#3d7bff",
  icono:     "🐧",
  imagen:    "imagenes/tilay.png",
  lore:      "Nació de un glaciar que se derritió y nunca terminó de decidir qué forma tener. Se deshace, se desliza y se vuelve a juntar: golpearlo es como pelear contra la marea.",

  stats: { vida: 92, resistencia: 74, ataque: 60, magia: 62 },

  arena: {
    hp: 252, spd: 2.8, hat: "#1b3a8a", body: "#0d1f5c",
    pills: [{ t: "Tanque", c: "#2a58c8" }, { t: "Líquido", c: "#3d7bff" }],
    pasiva: "Marea: su ataque es cuerpo a cuerpo. Al 2.º golpe una parte de él se vuelve líquido (un charco que ralentiza) y al 4.º ese líquido regresa y le restaura " + Math.round(TILAY_CURA * 100) + " % de su vida.",

    ataque: { tipo: "melee", alcance: 52, cd: 40, dano: 10 },

    iniciar(p) { p.s = { golpes: 0, charco: null, grande: 0, esencia: 0, forma: null, rhp: 0 }; },

    // cuenta cada ataque normal (también contra bases), no solo los que dañan al rival
    alAtacar(p, e, A, obj) {
      p.s.golpes++; tilayOla(p);
      const k = p.s.golpes % 4;
      if (k === 2) tilaySoltar(p, obj === "jugador" ? e.cx : p.cx + p.facing * 34, obj === "jugador" ? e.cy : p.cy);
      else if (k === 0) tilayRecoger(p);
    },

    recurso(p) {
      const s = p.s;
      if (s.esencia > 0) return { pct: s.esencia / TILAY_E_T, txt: "💠 Esencia " + (s.esencia / 60).toFixed(1) + " s", col: "#a0d8ff" };
      if (s.charco && s.charco.t > 0) return { pct: (s.golpes % 4 - 2) / 2, txt: "💧 Recoger " + (s.golpes % 4 - 2) + "/2", col: "#4f8cff" };
      return { pct: (s.golpes % 4) / 2, txt: "💧 Soltar " + (s.golpes % 4) + "/2", col: "#3d7bff" };
    },

    tick(p, e) {
      const s = p.s;
      if (s.esencia > 0) s.esencia--;
      if (s.grande > 0) s.grande--;
      const obj = s.grande > 0 ? TILAY_Q_TAM : 1;
      p.escala += (obj - p.escala) * .12; if (Math.abs(p.escala - obj) < .004) p.escala = obj;
      if (s.charco && s.charco.t <= 0) s.charco = null;
      if (s.forma === "w") {
        if (!SIM && frame % 2 === 0) addPt(p.cx + (Math.random() - .5) * 14, p.cy + 10, "#7fb4ff", 0, -.4, 3, 20);
        if (p.liquido <= 0) { s.forma = null; tilayVortice(p, 26, false); tilayCorona(p.cx, p.cy + 12, 34, 20); addFl(p.cx, p.cy - 22, "💧", "#7fb4ff"); }
      }
    },

    // E: si muere con la esencia activa NO revive: se deshace en cinco charcos que saltan hacia el rival (el motor llama a alMorir justo después de matarlo)
    alMorir(p) {
      if (!(p.s.esencia > 0)) return;
      p.s.esencia = 0; p.s.grande = 0; p.s.forma = null;
      tilayCharcos(p);
    },

    skills: [
      { e: "🫧", n: "Succión Líquida", cd: 480, rango: 300, dano: 16, golpes: 1, col: "#5fa8ff",
        desc: "Chorro de líquido que roba vida: Tilay se cura con el 90 % del daño, se hace GRANDE (×1,35) y hace +30 % de daño durante 6 s.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🫧 SUCCIÓN!", sk.col); sfx("pull");
          proyectil(p, { ang: a.ang, vel: 11, rango: sk.rango, dano: sk.dano, r: 9, col: sk.col, tipo: "chorro",
            alGolpear(pr, v, d) {
              curar(p, Math.max(1, Math.round(d * TILAY_Q_ROBO))); tilayCrecer(p);
              for (let i = 0; i < 10; i++) addPt(v.cx, v.cy, "#7fb4ff", (p.cx - v.cx) / 13, (p.cy - v.cy) / 13, 3, 20);   // el líquido viaja hacia él
              addFl(p.cx, p.cy - 28, "⬆ GRANDE", "#9cc6ff"); tilaySorbo(v, p, 24); tilayHincha(p, 26);
            } });
        } },

      { e: "🌊", n: "Forma Líquida", cd: 720, rango: 0, dano: 0, golpes: 0, col: "#6fd0ff",
        desc: "Se derrite 1,8 s y se desliza: no recibe daño ni controles y corre +50 % más rápido. No ataca ni lanza habilidades mientras es líquido.",
        usar(p, e, sk) {
          grito(p, "🌊 LÍQUIDO!", sk.col); sfx("water_ray");
          p.liquido = TILAY_W_T; p.s.forma = "w"; p.rooted = 0; p.imp = null; delete p.fx.slow;
          estado(p, "vel", TILAY_W_VEL, TILAY_W_T);
          tilayVortice(p, 30, true); tilayCorona(p.cx, p.cy + 12, 38, 22);
          for (let i = 0; i < 12; i++) addPt(p.cx, p.cy, "#7fb4ff", (Math.random() - .5) * 5, -Math.random() * 3, 3, 24);
        } },

      { e: "💠", n: "Esencia Líquida", cd: 1800, rango: 0, dano: TILAY_CH_DANO, golpes: TILAY_CHARCOS, col: "#a0d8ff", copiable: false,
        desc: "Durante 12 s su esencia queda viva: si muere, NO revive; se deshace en 5 charcos que saltan uno tras otro hacia el rival más cercano, le hacen " + TILAY_CH_DANO + " de daño cada uno al caer y lo ralentizan.",
        usar(p, e, sk) {
          if (p.s.esencia > 0) return false;                  // ya está activa: no gasta el enfriamiento
          grito(p, "💠 ESENCIA!", sk.col); sfx("shield_on"); shk(3, 8);
          p.s.esencia = TILAY_E_T;
          tilayColumna(p, 44); tilayCorona(p.cx, p.cy + 14, 46, 28);
          for (let i = 0; i < 14; i++) addPt(p.cx, p.cy, "#bfe0ff", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 28);
        } },
    ],

    dibujo: {
      ojo: "#bfe0ff",
      proy: {
        chorro(c, pr) {                          // gota alargada que deja cola
          const ang = Math.atan2(pr.vy, pr.vx), R = pr.r;
          c.translate(pr.x, pr.y); c.rotate(ang); c.shadowColor = "#4f8cff"; c.shadowBlur = 12;
          c.fillStyle = "rgba(79,140,255,.35)"; c.beginPath(); c.moveTo(-R * 3.4, 0); c.quadraticCurveTo(-R * 1.2, -R * .9, R * .2, -R * .8); c.lineTo(R * .2, R * .8); c.quadraticCurveTo(-R * 1.2, R * .9, -R * 3.4, 0); c.fill();
          const g = c.createRadialGradient(-R * .2, -R * .3, 1, 0, 0, R * 1.3); g.addColorStop(0, "#d6ebff"); g.addColorStop(.5, "#5fa8ff"); g.addColorStop(1, "#2a4fd0");
          c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R * 1.25, R, 0, 0, 6.283); c.fill();
          c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(-R * .3, -R * .35, R * .38, R * .2, -.3, 0, 6.283); c.fill();
        },
      },
      suelo(c, p) {                              // charquito de agua bajo sus pies
        if (p.liquido > 0) return;
        const e = p.escala || 1, t = frame * .06;
        c.save(); c.globalAlpha = .55; c.fillStyle = "rgba(79,140,255,.5)"; c.beginPath(); c.ellipse(p.cx + 1, p.cy + CS * .5 + 2 + (e - 1) * CS * .5, CS * .62 * e, CS * .2 * e, 0, 0, 6.283); c.fill();
        c.strokeStyle = "rgba(190,225,255,.6)"; c.lineWidth = 1; const u = (t % 1); c.globalAlpha = .5 * (1 - u); c.beginPath(); c.ellipse(p.cx + 1, p.cy + CS * .5 + 2 + (e - 1) * CS * .5, CS * (.3 + u * .5) * e, CS * (.1 + u * .17) * e, 0, 0, 6.283); c.stroke(); c.restore();
      },
      aura(c, p, x, y, s) {                      // esencia activa: aro de agua y gotas que giran
        if (p.s.grande > 0) {                    // grande: contorno de gelatina que ondula y burbujas que suben
          const q = Math.min(1, p.s.grande / 40), t = frame * .1; c.save(); c.globalAlpha = .4 * q; c.strokeStyle = "#9cc6ff"; c.lineWidth = 2; c.beginPath();
          for (let i = 0; i <= 20; i++) { const an = i / 20 * 6.283, r = 22 + Math.sin(an * 4 + t * 2) * 1.6; i ? c.lineTo(Math.cos(an) * r, 2 + Math.sin(an) * r * 1.08) : c.moveTo(Math.cos(an) * r, 2 + Math.sin(an) * r * 1.08); } c.closePath(); c.stroke();
          c.fillStyle = "#e6f2ff"; for (let i = 0; i < 3; i++) { const u = (t * .3 + i * .33) % 1; c.globalAlpha = .6 * q * (1 - u); c.beginPath(); c.arc(Math.sin(i * 3.1 + t) * 10, 16 - u * 34, 1.6 + i * .4, 0, 6.283); c.fill(); } c.restore();
        }
        if (!(p.s.esencia > 0)) return;
        const q = Math.min(1, p.s.esencia / 60), t = frame * .08;
        c.save(); c.globalAlpha = .45 + .4 * q; c.strokeStyle = "#bfe0ff"; c.lineWidth = 2; c.shadowColor = "#7fb4ff"; c.shadowBlur = 12;
        c.beginPath(); c.arc(0, 2, 23 + Math.sin(t * 2) * 1.5, 0, 6.283); c.stroke(); c.shadowBlur = 0;
        for (let i = 0; i < 4; i++) { const a = t + i * 1.571; tilayGota(c, Math.cos(a) * 24, 2 + Math.sin(a) * 24 * .8, 2.6, .9, a + 1.57); }
        c.globalAlpha = .5; c.strokeStyle = "#e6f2ff"; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 18; i++) { const an = i / 18 * 6.283 + t * 1.6, r = 18 + Math.sin(an * 5 + t * 4) * 1.6; i ? c.lineTo(Math.cos(an) * r, 2 + Math.sin(an) * r) : c.moveTo(Math.cos(an) * r, 2 + Math.sin(an) * r); } c.stroke();
        c.restore();
      },
      cuerpo(c, p, x, y, s) {                    // cuerpo de gelatina de agua: translúcido, con brillo, burbujas y gotas
        const t = frame * .09, pts = [], N = 16;
        for (let i = 0; i < N; i++) { const a = i / N * 6.283, rx = 15.6 + Math.sin(t * 1.3 + i * 1.9) * .85, ry = 18 + Math.cos(t + i * 1.3) * .85; pts.push([Math.cos(a) * rx, 2 + Math.sin(a) * ry]); }
        const trazo = () => { c.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s0 = m(pts[N - 1], pts[0]); c.moveTo(s0[0], s0[1]); for (let i = 0; i < N; i++) { const q = m(pts[i], pts[(i + 1) % N]); c.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]); } c.closePath(); };
        c.save(); c.globalAlpha = .93;
        const g = c.createRadialGradient(-5, -6, 2, 0, 2, 23); g.addColorStop(0, "#9cc6ff"); g.addColorStop(.45, "#3d7bff"); g.addColorStop(1, "#14298a");
        c.fillStyle = g; trazo(); c.fill();
        c.shadowColor = "#4f8cff"; c.shadowBlur = 9; c.strokeStyle = "rgba(190,225,255,.8)"; c.lineWidth = 1.5; c.stroke(); c.shadowBlur = 0;
        c.save(); trazo(); c.clip();                                         // burbujas por dentro
        for (let i = 0; i < 4; i++) { const u = ((t * .35 + i * .27) % 1), bx = Math.sin(i * 2.3 + t * .4) * 9, by = 16 - u * 32, r = 1.2 + (i % 3) * .5; c.fillStyle = "rgba(220,240,255," + (.55 * (1 - Math.abs(u - .5) * 1.4)).toFixed(2) + ")"; c.beginPath(); c.arc(bx, by, r, 0, 6.283); c.fill(); }
        c.restore();
        c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(-8, -8, 4.6, 2.4, -.6, 0, 6.283); c.fill();
        for (const [dx, ph] of [[-8, 0], [0, 1.7], [9, 3.1]]) {                // gotas que cuelgan y caen
          const u = ((t * .45 + ph) % 1), len = 2.5 + Math.sin(u * 3.14) * 4;
          c.fillStyle = "rgba(111,170,255,.9)"; c.beginPath(); c.moveTo(dx - 2, 17.5); c.quadraticCurveTo(dx, 17.5 + len * 1.5, dx + 2, 17.5); c.fill();
          if (u > .72) { c.beginPath(); c.arc(dx, 20 + (u - .72) * 40, 1.4, 0, 6.283); c.fill(); }
        }
        c.restore(); return true;
      },
      sombrero(c, p, x, y, s) {                  // gotita en el gorro
        c.save(); c.fillStyle = "rgba(190,225,255,.9)"; c.shadowColor = "#7fb4ff"; c.shadowBlur = 5;
        c.beginPath(); c.moveTo(0, -27); c.quadraticCurveTo(3.4, -22.5, 0, -20.4); c.quadraticCurveTo(-3.4, -22.5, 0, -27); c.fill(); c.restore();
      },
      forma(c, p, x, y, s) {                     // forma líquida: un charco con ojos que se desliza
        if (!(p.liquido > 0)) return false;
        const t = frame * .14, k = Math.min(1, p.liquido / 8, (TILAY_W_T - p.liquido) / 8 + .3);
        const rx = 19 * (.6 + .4 * k), ry = 9 + Math.sin(t) * 1.2;
        c.save(); c.globalAlpha = .88; c.shadowColor = "#4f8cff"; c.shadowBlur = 14;
        const g = c.createRadialGradient(-4, 4, 2, 0, 10, rx); g.addColorStop(0, "#b9dcff"); g.addColorStop(.55, "#3d7bff"); g.addColorStop(1, "#1a36a8");
        c.fillStyle = g; c.beginPath();
        for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283, r = 1 + Math.sin(a * 4 + t) * .08 + Math.sin(a * 2 - t * .7) * .06; const px = Math.cos(a) * rx * r, py = 11 + Math.sin(a) * ry * r; i ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.closePath(); c.fill(); c.shadowBlur = 0;
        c.beginPath(); c.ellipse(0, 6, rx * .55, ry * 1.25, 0, 0, 6.283); c.fill();   // bulto de "cabeza" mientras se desliza
        c.strokeStyle = "rgba(210,235,255,.8)"; c.lineWidth = 1.3; for (let i = 0; i < 2; i++) { const u = ((t * .12 + i * .5) % 1); c.globalAlpha = .6 * (1 - u); c.beginPath(); c.ellipse(0, 11, rx * (.5 + u * .7), ry * (.5 + u * .7), 0, 0, 6.283); c.stroke(); }
        c.globalAlpha = 1; const ex = p.facing * 3.6, ey = 5;
        for (const dx of [-3.8, 3.8]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(ex + dx, ey, 2.7, 0, 6.283); c.fill(); c.fillStyle = "#14298a"; c.beginPath(); c.arc(ex + dx + p.facing * .8, ey + .3, 1.3, 0, 6.283); c.fill(); }
        c.restore(); return true;
      },
    },
  },
});
