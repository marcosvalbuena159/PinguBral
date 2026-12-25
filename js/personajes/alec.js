// ═══════════════════════════════════════════════════════
//  ALEC · tanque · alcance corto · fuerza bruta        (antes "Fortachón")
//  css asociado: css/personajes/alec.css
//
//  Pasiva "Pisotón"   cada pisada que da (ALEC_PASO px andados) abre un MINITEMBLOR a sus pies: daño pequeño y ralentiza un poco.
//  Q  Modo Bestia     3 s: +35 % de daño, +10 % de velocidad y escudo.
//  W  Agarre          cadena que arrastra al rival, lo daña y lo inmoviliza. Durante ALEC_AGARRE_T tras usarla, si MATA a alguien,
//                     el CADÁVER sale despedido hacia atrás y arrolla (daño + empuje) a todos los que cruce en su camino.
//  E  Salto Brutal    salta al punto marcado: impacto con daño y ralentiza.
//  Además, como todos los que pegan de cerca, su ataque normal recibe el BONO DE CERCANÍA (ver CERCA en pvp.js).
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const ALEC_PASO         = 110;    // cada cuántos px andados se abre un minitemblor
const ALEC_PISADA_R     = 66;     // radio del minitemblor
const ALEC_PISADA_DANO  = 1;      // daño del minitemblor (pequeño a propósito: se suma a cada paso)
const ALEC_PISADA_SLOW  = 0.92;   // ralentiza un poco (×0,92 durante 0,6 s)
const ALEC_AGARRE_T     = 300;    // tras usar Agarre, 5 s para matar y lanzar el cadáver
const ALEC_CAD_DANO     = 32;     // daño del cadáver al arrollar
const ALEC_CAD_RANGO    = 380;    // hasta dónde llega
const ALEC_CAD_VEL      = 13;

// ── Diseño propio: polvo, rocas voladoras, cadenas de eslabones y cráteres ──
function alecRocaP(c, x, y, r, rot) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + i * 1.0472, rr = r * (.72 + .28 * ((i * 7) % 3) / 2); i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
function alecFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#e8a020", t: "alecFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// Nube de polvo plana que se expande por el suelo
function alecPolvo(x, y, R) {
  alecFx(x, y, 24, (c, k, a) => { for (let i = 0; i < 8; i++) { const an = i * .785 + .3, d = R * (.25 + k * .75), r = 3 + k * 8 + (i % 3) * 1.5; c.fillStyle = "rgba(196,158,104," + (.5 * a) + ")"; c.beginPath(); c.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * .45 - k * 4, r, 0, 6.283); c.fill(); } });
}
// Piedras que saltan y caen
function alecRocas(x, y, n, R, frames) {
  alecFx(x, y, frames, (c, k, a) => { for (let i = 0; i < n; i++) { const an = i / n * 6.283 + .5, d = R * k * (.5 + (i % 3) * .25), alt = Math.sin(Math.min(1, k) * Math.PI) * (16 + (i % 4) * 8);
    c.fillStyle = "rgba(122,90,53," + Math.min(1, a * 3) + ")"; c.strokeStyle = "rgba(58,40,0," + Math.min(1, a * 3) + ")"; c.lineWidth = 1.2; alecRocaP(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .5 - alt, 2.6 + (i % 3), k * (i % 2 ? 6 : -6)); c.fill(); c.stroke(); } });
}
// Estrella de impacto del puñetazo
function alecImpacto(x, y) {
  alecFx(x, y, 10, (c, k, a) => { c.shadowColor = "#ff8a1a"; c.shadowBlur = 8; c.fillStyle = "rgba(255,160,40," + a + ")"; c.beginPath();
    for (let i = 0; i < 16; i++) { const an = i * .3927 + k, r = (i % 2 ? 6 : 15 + (i % 4) * 2) * (.6 + k * .9); i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
    c.closePath(); c.fill(); c.fillStyle = "rgba(255,244,214," + a + ")"; c.beginPath(); c.arc(x, y, 5 * (1 - k * .5), 0, 6.283); c.fill(); });
}
// Cráter: grietas incandescentes al radio real, anillo de polvo y piedras
function alecCrater(x, y, R, frames) {
  alecFx(x, y, frames, (c, k, a) => {
    c.fillStyle = "rgba(60,32,6," + (.34 * a) + ")"; c.beginPath(); c.ellipse(x, y, R * .8 * Math.min(1, k * 5 + .2), R * .45 * Math.min(1, k * 5 + .2), 0, 0, 6.283); c.fill();
    c.lineCap = "round"; c.lineJoin = "round"; const ex = Math.min(1, k * 4);
    for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + .2, L = R * (.5 + (i % 3) * .25) * ex;
      for (const pass of [0, 1]) { c.strokeStyle = pass ? "rgba(255,196,80," + (a * .95) + ")" : "rgba(70,30,0," + (a * .8) + ")"; c.lineWidth = pass ? 1.4 : 4; c.shadowColor = "#ff6600"; c.shadowBlur = pass ? 8 : 0; c.beginPath(); c.moveTo(x, y);
        c.lineTo(x + Math.cos(an + .1) * L * .35, y + Math.sin(an + .1) * L * .35 * .55); c.lineTo(x + Math.cos(an - .12) * L * .7, y + Math.sin(an - .12) * L * .7 * .55); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L * .55); c.stroke(); } }
    c.shadowBlur = 0; c.strokeStyle = "rgba(226,190,138," + (.8 * a) + ")"; c.lineWidth = 7 * a + 1; c.beginPath(); c.ellipse(x, y, R * (.2 + k * .8), R * (.2 + k * .8) * .5, 0, 0, 6.283); c.stroke();
  });
  alecRocas(x, y, 9, R * .8, frames);
}
// Marca del Salto Brutal: retícula al radio real del impacto
function alecMarca(x, y, R, frames) {
  alecFx(x, y, frames, (c, k, a) => { c.shadowColor = "#ff6600"; c.shadowBlur = 8; c.strokeStyle = "rgba(255,120,30,.85)"; c.lineWidth = 2; c.setLineDash([9, 6]); c.lineDashOffset = -frame; c.beginPath(); c.ellipse(x, y, R, R * .6, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(255,102,0," + (.08 + .2 * k) + ")"; c.beginPath(); c.ellipse(x, y, R * k, R * k * .6, 0, 0, 6.283); c.fill();
    c.strokeStyle = "rgba(255,200,100,.9)"; c.lineWidth = 2.4; for (let i = 0; i < 4; i++) { const an = i * 1.5708 + .785, r0 = R * (.35 + .35 * (1 - k)), r1 = r0 + 12; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .6); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .6); c.stroke(); } });
}
// Rugido del Modo Bestia: rayas radiales irregulares, vapor y polvo
function alecRugido(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#e8a020", t: "alecRugido", l: 30, ml: 30, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = "#ff6600"; c.shadowBlur = 8;
    for (let i = 0; i < 14; i++) { const an = i / 14 * 6.283 + (i % 2) * .08, r0 = 20 + k * 20, r1 = r0 + 12 + (i % 3) * 8; c.strokeStyle = (i % 2 ? "rgba(255,196,80," : "rgba(255,120,30,") + (a * .95) + ")"; c.lineWidth = 3.2 - (i % 3) * .6; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an + .05) * (r0 + r1) / 2 + 2, y + Math.sin(an + .05) * (r0 + r1) / 2); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    c.shadowBlur = 0; for (let i = 0; i < 4; i++) { const u = (k * 1.3 + i * .2) % 1; c.fillStyle = "rgba(240,240,240," + (.5 * a * (1 - u)) + ")"; c.beginPath(); c.arc(x + (i - 1.5) * 7, y - 20 - u * 26, 3 + u * 5, 0, 6.283); c.fill(); }
    c.restore();
  } });
  alecPolvo(p.cx, p.cy + CS * .45, 52);
}
// Cadena real de eslabones entre dos puntos
function alecCadenaDib(c, x0, y0, x1, y1, al) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 4) return; const ang = Math.atan2(dy, dx), n = Math.max(2, Math.round(L / 9));
  c.save(); c.globalAlpha = al; c.lineWidth = 2; c.shadowColor = "#cc8800"; c.shadowBlur = 4;
  for (let i = 0; i <= n; i++) { const u = i / n; c.save(); c.translate(x0 + dx * u, y0 + dy * u); c.rotate(ang); c.strokeStyle = i % 2 ? "#e8b44a" : "#8a5c10"; c.fillStyle = "rgba(60,38,4,.5)"; c.beginPath(); c.ellipse(0, 0, i % 2 ? 5.4 : 4.2, i % 2 ? 2.2 : 3.2, 0, 0, 6.283); c.fill(); c.stroke(); c.restore(); }
  c.restore();
}
// La cadena sigue unida mientras arrastra al rival
function alecCadenaTira(p, v, frames) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#cc8800", t: "alecTira", l: frames, ml: frames, dib(c, ef, a) { if (p.dead || v.dead) return; alecCadenaDib(c, p.cx, p.cy, v.cx, v.cy, Math.min(1, a * 3)); } });
}
// Cadenas enrolladas alrededor del atrapado
function alecAtrapa(v, frames) {
  if (SIM) return;
  effects.push({ x: v.cx, y: v.cy, col: "#cc8800", t: "alecAtrapa", l: frames, ml: frames, dib(c, ef, a) {
    if (v.dead) return; const al = Math.min(1, a * 4), x = v.cx, y = v.cy; c.save(); c.globalAlpha = al; c.lineWidth = 2; c.shadowColor = "#cc8800"; c.shadowBlur = 4;
    for (let i = 0; i < 12; i++) { const an = i * .5236 + (1 - a) * .5, lx = x + Math.cos(an) * 19, ly = y + 2 + Math.sin(an) * 12 + (i % 2 ? 3 : -3) * Math.cos(an); c.save(); c.translate(lx, ly); c.rotate(an + 1.5708); c.strokeStyle = i % 2 ? "#e8b44a" : "#8a5c10"; c.beginPath(); c.ellipse(0, 0, i % 2 ? 4.6 : 3.6, i % 2 ? 2 : 2.8, 0, 0, 6.283); c.stroke(); c.restore(); }
    c.restore();
  } });
}

// Minitemblor de una pisada: grietas que se abren y se apagan, polvo, y el daño pequeño alrededor
function alecGrietas(c, z) {
  const k = z.t / z.t0, n = 7;
  c.save(); c.globalAlpha = Math.min(1, k * 1.4) * .75; c.strokeStyle = "#ffb840"; c.lineWidth = 1.6; c.shadowColor = "#e8a020"; c.shadowBlur = 5;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + z.rot, L = z.r * (1 - k * .55) * (.6 + (i % 3) * .2);
    c.beginPath(); c.moveTo(z.x, z.y);
    c.lineTo(z.x + Math.cos(a + .12) * L * .5, z.y + Math.sin(a + .12) * L * .5 * .55);
    c.lineTo(z.x + Math.cos(a - .1) * L * .8, z.y + Math.sin(a - .1) * L * .8 * .55);
    c.lineTo(z.x + Math.cos(a) * L, z.y + Math.sin(a) * L * .55); c.stroke();
  }
  c.restore();
}
function alecPisada(p) {
  const x = p.cx + (p.s.pie ? 9 : -9), y = p.cy + CS * .42;
  alecPolvo(x, y, ALEC_PISADA_R * .8);
  zona({ x, y, r: ALEC_PISADA_R, t: 26, cada: 0, dueno: p, rot: Math.random() * 6.283, dib: alecGrietas });
  for (let i = 0; i < 4; i++) addPt(x, y, "#c89a50", (Math.random() - .5) * 3, -Math.random() * 1.8, 3, 18);
  if (ALEC_PISADA_DANO > 0) areaDano(p, x, y, ALEC_PISADA_R, ALEC_PISADA_DANO);
  if (ALEC_PISADA_SLOW < 1) for (const en of enemigosDe(p)) if (!en.dead && enRadio(en, x, y, ALEC_PISADA_R)) estado(en, "slow", ALEC_PISADA_SLOW, 36);
}
// El cadáver sale despedido hacia atrás (lejos de Alec) y arrolla a quien cruce
function alecCadaver(p, v) {
  const ang = Math.atan2(v.cy - p.cy, v.cx - p.cx);
  grito(p, "💀 ¡CADÁVER!", "#ff8a1a"); sfx("boom"); shk(5, 12);
  proyectil(p, { x: v.cx, y: v.cy, ang, vel: ALEC_CAD_VEL, rango: ALEC_CAD_RANGO, dano: ALEC_CAD_DANO, r: 15, col: v.color || "#ccc", tipo: "cadaver", atraviesa: true, vuela: true,
    alGolpear(pr, en) {
      empujar(en, pr.ang, 46, 8); estado(en, "slow", .6, 60); addFl(en.cx, en.cy - 18, "💀 ARROLLADO", "#ff8a1a");
      alecImpacto(en.cx, en.cy); alecRocas(en.cx, en.cy, 6, 40, 22);
    } });
}

registrarPersonaje("alec", {
  nombre:    "Alec",
  categoria: "tanque",
  alcance:   "corto",
  color:     "#e8a020",
  icono:     "🐧",
  imagen:    "imagenes/alec.png",
  lore:      "Entrenó décadas bajo las cascadas de krill de las Islas Meridionales. Su fuerza bruta puede partir icebergs de un golpe.",

  stats: { vida: 93, resistencia: 75, ataque: 92, magia: 20 },

  arena: {
    hp: 295, spd: 2.4, hat: "#3a2000", body: "#1a0e00",
    pills: [{ t: "Tanque++", c: "#996600" }, { t: "Cuerpo a cuerpo", c: "#664400" }],
    pasiva: "Pisotón: sus pisadas abren minitemblores a su alrededor (daño pequeño y ralentizan un poco) y su ataque normal, cuerpo a cuerpo, sacude el suelo con cada golpe.",

    ataque: {
      tipo: "melee", alcance: 54, cd: 38, dano: 11,
      alGolpear(p, e) { alecPolvo(p.cx + p.facing * 24, p.cy + CS * .45, 34); alecImpacto(e.cx, e.cy); shk(1, 3); },
    },

    iniciar(p) { p.s = { bestia: 0, paso: p.recorrido || 0, pie: 0, agarre: 0 }; },
    tick(p) {
      if (p.s.bestia > 0) p.s.bestia--;
      if (p.s.agarre > 0) p.s.agarre--;
      if (p.dead || p.jumping) { p.s.paso = p.recorrido || 0; return; }
      const r = p.recorrido || 0;
      if (r - p.s.paso >= ALEC_PASO) { p.s.paso = r; p.s.pie ^= 1; alecPisada(p); }      // cada pisada: un minitemblor
    },
    alMatar(p, v) { if (p.s.agarre > 0) { p.s.agarre = 0; alecCadaver(p, v); } },
    recurso(p) { return p.s.agarre > 0 ? { pct: p.s.agarre / ALEC_AGARRE_T, txt: "💀 Cadáver listo " + (p.s.agarre / 60).toFixed(1) + " s", col: "#ff8a1a" } : null; },

    skills: [
      { e: "💪", n: "Modo Bestia", cd: 840, rango: 0, dano: 0, golpes: 0, col: "#e8a020",
        desc: "3 s: +35 % de daño, +10 % de velocidad y un escudo de 60.",
        usar(p, e, sk) {
          grito(p, "💪 MODO BESTIA!", "#e8a020"); sfx("buff"); p.s.bestia = 180;
          estado(p, "dmg", 1.35, 180); estado(p, "vel", 1.1, 180); darEscudo(p, 60, 180, 60);
          alecRugido(p); for (let i = 0; i < 10; i++) addPt(p.cx, p.cy, "#ffcc44", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 4, 35);
        } },
      { e: "🪝", n: "Agarre", cd: 420, rango: 260, dano: 16, golpes: 1, col: "#cc8800",
        desc: "Lanza una cadena: si acierta, arrastra al rival hasta él, le hace daño y lo inmoviliza 1 s. Durante 5 s tras usarla, si MATA a alguien, el cadáver sale despedido hacia atrás y arrolla (daño y empuje) a todos los que cruce.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🪝 AGARRE!", "#cc8800"); sfx("pull"); p.s.agarre = ALEC_AGARRE_T;
          proyectil(p, { ang: a.ang, vel: 14, rango: sk.rango, dano: sk.dano, r: 8, col: "#cc8800", tipo: "cadena",
            alGolpear(pr, en) {
              const d = dst(p, en), ang = Math.atan2(p.cy - en.cy, p.cx - en.cx); alecCadenaTira(p, en, 18);
              empujar(en, ang, Math.max(0, d - 50), 10, () => { inmovilizar(en, 60); addFl(en.cx, en.cy - 16, "🪝 ATRAPADO", "#cc8800"); alecAtrapa(en, 60); alecImpacto(en.cx, en.cy); });
            } });
        } },
      { e: "💥", n: "Salto Brutal", cd: 1080, rango: 300, dano: 38, golpes: 1, col: "#ff6600",
        desc: "Salta hasta el punto marcado y aterriza con un impacto: daño y ralentiza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💥 SALTO BRUTAL!", "#ff6600"); sfx("boom"); alecMarca(a.tx, a.ty, 105, 38); alecPolvo(p.cx, p.cy + CS * .45, 40);
          saltar(p, a.tx, a.ty, { frames: 36, altura: 100, alAterrizar(pp) {
            alecCrater(pp.cx, pp.cy, 105, 44); for (let i = 0; i < 18; i++) addPt(pp.cx, pp.cy, "#ff8844", (Math.random() - .5) * 7, (Math.random() - .5) * 7, 5, 40); shk(9, 22);
            if (areaDano(p, pp.cx, pp.cy, 105, sk.dano)) { estado(enemigoDe(p), "slow", .6, 90); addFl(enemigoDe(p).cx, enemigoDe(p).cy - 16, "💥 IMPACTO!", "#ff6600"); }
          } });
        } },
    ],

    dibujo: {
      ojo: "#111",
      proy: {
        cadaver(c, pr) {                                   // el pingüino caído, dando vueltas
          for (let i = 4; i >= 1; i--) { c.globalAlpha = .12 * (5 - i); c.fillStyle = "#ff8a1a"; c.beginPath(); c.ellipse(pr.x - pr.vx * i * 1.1, pr.y - pr.vy * i * 1.1, 11 - i, 13 - i, 0, 0, 6.283); c.fill(); } c.globalAlpha = 1;
          const a = frame * .28 + pr.x * .02; c.translate(pr.x, pr.y); c.rotate(a);
          c.shadowColor = "#ff8a1a"; c.shadowBlur = 12; c.fillStyle = "rgba(20,14,10,.9)"; c.beginPath(); c.ellipse(0, 0, 12, 14, 0, 0, 6.283); c.fill();
          c.shadowBlur = 0; c.fillStyle = "#e8e4dc"; c.beginPath(); c.ellipse(0, 3, 7, 9, 0, 0, 6.283); c.fill();
          c.fillStyle = pr.col; c.beginPath(); c.arc(0, -10, 4.5, 0, 6.283); c.fill();
          c.fillStyle = "#ff9a2a"; c.fillRect(-9, 12, 6, 3); c.fillRect(3, 12, 6, 3);
          c.strokeStyle = "#111"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-3, -11); c.lineTo(-1, -9); c.moveTo(-1, -11); c.lineTo(-3, -9); c.moveTo(1, -11); c.lineTo(3, -9); c.moveTo(3, -11); c.lineTo(1, -9); c.stroke();
        },
        cadena(c, pr) {   // cadena de eslabones con garfio de tres puntas
          const o = pr.owner, ang = Math.atan2(pr.vy, pr.vx); alecCadenaDib(c, o.cx, o.cy, pr.x, pr.y, 1);
          c.translate(pr.x, pr.y); c.rotate(ang); c.shadowColor = "#cc8800"; c.shadowBlur = 8; c.fillStyle = "#e8b44a"; c.strokeStyle = "#5a3c08"; c.lineWidth = 1.4;
          c.beginPath(); c.arc(-2, 0, 4.2, 0, 6.283); c.fill(); c.stroke();
          for (const sg of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, sg * 3); c.quadraticCurveTo(7, sg * 7.5, 11 + (sg ? 0 : 3), sg * 2.5); c.lineTo(8 + (sg ? 0 : 3), sg * 1); c.quadraticCurveTo(5, sg * 4.5, 0, sg * 1.4); c.closePath(); c.fill(); c.stroke(); }
        },
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 3, 1, x + s / 2, y + s / 2, s * .58); bg.addColorStop(0, "#3a2800"); bg.addColorStop(1, "#1a0e00");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .55, s * .58, 0, 0, 6.283); c.fill();
        c.shadowColor = p.color; c.shadowBlur = p.s.bestia > 0 ? 18 : 11; c.strokeStyle = p.color + "99"; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0;
        if (p.s.bestia > 0) {   // venas incandescentes que laten
          const q = Math.min(1, p.s.bestia / 30), lat = .6 + .4 * Math.sin(frame * .3), cx = x + s / 2, cy = y + s / 2 + 2; c.save(); c.strokeStyle = "rgba(255,110,30," + (.8 * q * lat) + ")"; c.lineWidth = 1.5; c.lineCap = "round"; c.shadowColor = "#ff6600"; c.shadowBlur = 5;
          for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(cx + sg * 4, cy - 12); c.lineTo(cx + sg * 8, cy - 4); c.lineTo(cx + sg * 6, cy + 3); c.lineTo(cx + sg * 10, cy + 10); c.stroke(); } c.restore();
        }
        return true;
      },
      aura(c, p, x, y, s) {   // Modo Bestia: lenguas de calor que suben y ojos de furia
        if (!(p.s.bestia > 0)) return; const q = Math.min(1, p.s.bestia / 30); c.save(); c.shadowColor = "#ff6600"; c.shadowBlur = 8;
        for (let i = 0; i < 5; i++) { const u = (frame * .035 + i * .2) % 1, bx = (i - 2) * 8; c.fillStyle = "rgba(255," + (110 + i * 25) + ",30," + (.55 * q * (1 - u)) + ")"; c.beginPath(); c.moveTo(bx - 3, 14 - u * 8); c.quadraticCurveTo(bx + Math.sin(frame * .2 + i) * 3, -4 - u * 28, bx, -12 - u * 36); c.quadraticCurveTo(bx + 4, -2 - u * 20, bx + 3, 14 - u * 8); c.fill(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) { c.fillStyle = "#e8a020"; c.beginPath(); c.ellipse(x + s / 2, y - s * .06, s * .2, s * .07, 0, 0, 6.283); c.fill(); for (let i = 0; i < 3; i++) c.fillRect(x + s * .34 + i * (s * .16), y - s * .16, s * .08, s * .12); },
      extra(c, p, x, y, s) { c.fillStyle = "#3a2800"; c.beginPath(); c.ellipse(x + s * .1, y + s * .54, 6, 10, .47, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(x + s * .9, y + s * .54, 6, 10, -.47, 0, 6.283); c.fill(); c.fillStyle = "#e8a020"; c.beginPath(); c.arc(x + (p.facing > 0 ? s * .96 : s * .04), y + s * .58, 5, 0, 6.283); c.fill(); },
    },
  },
});
