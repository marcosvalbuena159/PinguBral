// ═══════════════════════════════════════════════════════
//  EIDEN · mago · alcance largo · "el clonador"
//  css asociado: css/personajes/eiden.css
//
//  Pasiva (ataque normal, 305 px): "Eco" — orbe de luz. Cada golpe que acierta le quita 0,6 s de enfriamiento a Duplicados.
//  Q  Duplicados        copia a los enemigos que tiene cerca (≤ 380 px) en MINI CLONES que luchan por él durante 6 s.
//                       Cuántos: 1 + los enemigos cercanos (mínimo 2, máximo 6). Cada clon se ve como su enemigo y ataca como
//                       él (mismo tipo de ataque, a un 50 % de daño). Absorben proyectiles enemigos.
//  W  Detonación        hace estallar TODOS sus clones a la vez: cada uno daña en área y ralentiza.
//  E  Legión            3 clones por cada enemigo cercano (máx. 9), 8 s: más rápidos y fuertes (80 % del daño), le dan a Eiden
//                       un 25 % más de velocidad de ataque y, si siguen vivos al final, explotan.
//
//  Los clones son zonas (z.clon = true) que Eiden controla solas; no dañan la base. En Supervivencia cuentan a toda la horda.
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const EI_COL = "#7f8cff", EI_CL = "#c9d0ff", EI_PLATA = "#e8ecff", EI_OSC = "#1b1f4a";

const EI_CERCA = 380;          // radio en el que cuenta a los enemigos "cercanos"
const EI_MAX = 10;             // clones a la vez

const EI_ECO_CD = 36;          // cada golpe de su ataque normal acorta Duplicados 0,6 s

const EI_Q_T = 360;            // vida de los clones del Q (6 s)
const EI_Q_MIN = 2, EI_Q_MAX = 6;
const EI_Q_K = 0.5;            // daño de un clon = daño del ataque del enemigo × 0,5
const EI_Q_VEL = 2.7;
const EI_Q_HP = 30;

const EI_W_R = 54;             // radio de cada explosión
const EI_W_LENTO = .65, EI_W_LENTO_T = 70;

const EI_E_POR = 3;            // clones por enemigo cercano
const EI_E_MAX = 9;
const EI_E_T = 480;            // 8 s
const EI_E_K = 0.8;
const EI_E_VEL = 3.2;
const EI_E_HP = 45;
const EI_E_ATK = 1.25;         // velocidad de ataque de Eiden
const EI_E_EXP_R = 46, EI_E_EXP_D = 14;   // explosión final de cada clon de la Legión

// ── Diseño propio: espejos, cristales rotos y copias que se "escanean" (nada de aros genéricos) ──
function eiFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: EI_COL, t: "eiFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; c.shadowColor = EI_COL; c.shadowBlur = 8; fn(c, 1 - a, a); c.restore(); } }); }
function eiTri(c, x, y, r, rot) { c.beginPath(); c.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r); c.lineTo(x + Math.cos(rot + 2.5) * r * .7, y + Math.sin(rot + 2.5) * r * .7); c.lineTo(x + Math.cos(rot - 2.2) * r * .55, y + Math.sin(rot - 2.2) * r * .55); c.closePath(); }
// = explosion() sin el aro genérico: mismo consumo de aleatorios
function eiChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// Cristal que se rompe: esquirlas triangulares de espejo que salen disparadas (hasta el radio r)
function eiAstilla(x, y, r) {
  eiFx(x, y, 22, (c, k, a) => { for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + .4, d = (6 + (r || 18) * Math.sqrt(k)) * (.6 + (i % 3) * .25); c.fillStyle = (i % 2 ? "rgba(232,236,255," : "rgba(127,140,255,") + (.85 * a) + ")"; eiTri(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .85, 5 * (1 - k * .5), an + k * 5); c.fill(); } });
}
// Detonación de un clon: fogonazo de espejo con grietas radiales al radio real
function eiDetona(x, y, r) {
  eiFx(x, y, 24, (c, k, a) => {
    c.fillStyle = "rgba(201,208,255," + (.4 * Math.max(0, 1 - k * 3)) + ")"; c.beginPath(); c.arc(x, y, r * Math.min(1, k * 4 + .2), 0, 6.283); c.fill();
    c.strokeStyle = "rgba(232,236,255," + a + ")"; c.lineWidth = 1.8; c.lineCap = "round";
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + .2, L = r * (.55 + (i % 3) * .22) * Math.min(1, k * 3); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an + .08) * L * .5, y + Math.sin(an + .08) * L * .5); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }
    eiTri(c, x, y, 1, 0); for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + 1, d = r * (.4 + .7 * Math.sqrt(k)); c.fillStyle = "rgba(127,140,255," + (.8 * a) + ")"; eiTri(c, x + Math.cos(an) * d, y + Math.sin(an) * d, 4.5, an + k * 6); c.fill(); }
  });
}
// Portal de espejo por el que sale una copia
function eiEspejo(x, y) {
  eiFx(x, y, 18, (c, k, a) => { const h = 22 * Math.min(1, k * 4), w = 8 * (1 - k * .6);
    c.fillStyle = "rgba(201,208,255," + (.55 * a) + ")"; c.strokeStyle = "rgba(232,236,255," + (.95 * a) + ")"; c.lineWidth = 1.6; c.beginPath(); c.rect(x - w, y - h * .7, w * 2, h * 1.3); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255," + a + ")"; c.beginPath(); c.moveTo(x - w * .4, y - h * .6 + k * h); c.lineTo(x + w * .6, y - h * .2 + k * h); c.stroke(); });
}
// Tajo de espejo del clon cuerpo a cuerpo
function eiCorte(x, y, ang) {
  eiFx(x, y, 8, (c, k, a) => { c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = "round"; for (const [o, col] of [[-2, "rgba(127,140,255,"], [0, "rgba(255,255,255,"]]) { c.strokeStyle = col + a + ")"; c.lineWidth = 2.4 - Math.abs(o) * .5; c.beginPath(); c.moveTo(-4 + o, -14 + k * 4); c.lineTo(8 + o, 14 - k * 4); c.stroke(); } c.restore(); });
}
// Escaneo: un haz recorre a cada enemigo copiado (se ven cuadraditos de "píxeles")
function eiEscaneo(p, objs) {
  if (SIM) return;
  const pos = objs.map(o => o);
  effects.push({ x: p.cx, y: p.cy, col: EI_COL, t: "eiEscaneo", l: 26, ml: 26, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a; c.save(); c.globalAlpha = 1; c.shadowColor = EI_COL; c.shadowBlur = 8;
    for (const o of pos) { if (o.dead) continue; const x = o.cx, y = o.cy, sy = y - 20 + (k * 2 % 1) * 40;
      c.strokeStyle = "rgba(127,140,255," + (.5 * a) + ")"; c.lineWidth = 1.2; c.setLineDash([4, 4]); c.lineDashOffset = -frame; c.beginPath(); c.moveTo(p.cx, p.cy); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
      c.fillStyle = "rgba(201,208,255," + (.35 * a) + ")"; c.fillRect(x - 17, y - 20, 34, 40);
      c.fillStyle = "rgba(255,255,255," + (.9 * a) + ")"; c.fillRect(x - 19, sy, 38, 2.4);
      for (let i = 0; i < 6; i++) { c.fillStyle = (i % 2 ? "rgba(232,236,255," : "rgba(127,140,255,") + (.8 * a) + ")"; c.fillRect(x - 16 + ((i * 7 + frame) % 5) * 6.5, y - 18 + ((i * 11) % 6) * 6, 4, 4); } }
    c.restore();
  } });
}
// Legión: seis paneles de espejo que giran alrededor y se encienden en cadena
function eiLegion(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: EI_COL, t: "eiLegion", l: 30, ml: 30, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = EI_COL; c.shadowBlur = 8;
    for (let i = 0; i < 6; i++) { const an = i * 1.0472 + k * 3, d = 22 + k * 12, on = Math.max(0, Math.min(1, k * 4 - i * .3)); c.save(); c.translate(x + Math.cos(an) * d, y + Math.sin(an) * d * .9); c.rotate(an + 1.57); c.fillStyle = "rgba(201,208,255," + (.5 * a * on) + ")"; c.strokeStyle = "rgba(232,236,255," + (.95 * a * on) + ")"; c.lineWidth = 1.5; c.beginPath(); c.rect(-4, -9, 8, 18); c.fill(); c.stroke(); c.restore(); }
    c.restore();
  } });
}

// ── utilidades ──────────────────────────────────────────
function eiLibre(x, y) { return x > 46 && x < CW - 46 && y > 46 && y < CH - 46 && !hitW(x - 8, y - 8, 16, 16); }
function eiClones(p) { return zonas.filter(z => z.clon && z.dueno === p && z.t > 0); }
function eiCerca(p) {
  return enemigosDe(p).filter(e => !e.dead && dst(p, e) <= EI_CERCA && !hidden(e, p)).sort((a, b) => dst(p, a) - dst(p, b));
}
function eiQuitar(z) { z.explota = null; z.t = 0; }

// explota un clon (W): daño en área + lentitud
function eiExplotar(p, z, dano, r) {
  z.explota = null;
  eiChispas(z.x, z.y, EI_COL); eiDetona(z.x, z.y, r); sfx("boom");
  if (areaDano(p, z.x, z.y, r, dano)) for (const en of enZona(p, z.x, z.y, r)) estado(en, "slow", EI_W_LENTO, EI_W_LENTO_T);
  z.t = 0;
}

// crea un mini clon de `src` en (x,y)
function eiClon(p, src, x, y, o) {
  const A = src.A || { tipo: "rango", alcance: 200, cd: 40, dano: 8 }, melee = A.tipo === "melee";
  const dano = clamp((A.dano || 8) * o.k, 3, 9), alc = melee ? Math.max(34, Math.min(A.alcance, 70) * .8) : Math.min(A.alcance || 200, 250);
  const ojo = src.def && src.def.arena && src.def.arena.dibujo && src.def.arena.dibujo.ojo;
  return zona({
    x, y, r: 11, t: o.t, cada: 1, dueno: p, clon: true, edad: 0, hp: o.hp, spd: o.vel, facing: 1, mov: false, rec: 0,
    v: { body: src.body, hat: src.hat, color: src.color, ojo },
    A: { melee, alc, cd: Math.round((A.cd || 40) * 1.5), dano, vel: A.vel || 11, col: A.col || EI_CL },
    cdA: 12 + Math.floor(Math.random() * 22), explota: o.explota || null,
    alTick(z) {
      if (p.dead) return;
      z.edad++; z.mov = false;
      for (const pr of projs) {                                           // absorbe proyectiles del rival
        if (pr.muerto || pr.owner === p || Math.hypot(pr.x - z.x, pr.y - z.y) > 13) continue;
        z.hp -= pr.dano; finProy(pr, "golpe"); eiAstilla(z.x, z.y, 12); addFl(z.x, z.y - 12, "✦", EI_CL);
        if (z.hp <= 0) { eiQuitar(z); return; }
      }
      const obj = enemigosDe(p).filter(e => !e.dead && !hidden(e, p)).sort((a, b) => Math.hypot(a.cx - z.x, a.cy - z.y) - Math.hypot(b.cx - z.x, b.cy - z.y))[0];
      if (!obj) return;
      const dx = obj.cx - z.x, dy = obj.cy - z.y, d = Math.hypot(dx, dy) || 1;
      z.facing = dx >= 0 ? 1 : -1;
      if (d > z.A.alc * .85 + 6) {                                         // corre hacia él (respetando rocas y muros)
        const nx = z.x + dx / d * z.spd, ny = z.y + dy / d * z.spd;
        if (eiLibre(nx, z.y)) z.x = nx; if (eiLibre(z.x, ny)) z.y = ny;
        z.mov = true; z.rec += z.spd;
      }
      if (z.cdA > 0) { z.cdA--; return; }
      if (d <= z.A.alc + 14) {
        z.cdA = z.A.cd;
        if (z.A.melee) { if (dmgP(obj, z.A.dano, p) > 0) { eiCorte(obj.cx, obj.cy, Math.atan2(dy, dx)); } }
        else proyectil(p, { x: z.x, y: z.y, ang: Math.atan2(dy, dx), vel: z.A.vel, rango: z.A.alc + 80, dano: z.A.dano, r: 3.2, col: z.A.col, tipo: "bola" });
      }
    },
    alFin(z) {
      eiAstilla(z.x, z.y, 22); for (let i = 0; i < 6; i++) addPt(z.x, z.y, i % 2 ? EI_CL : EI_COL, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.6, 18);
      if (z.explota && !p.dead) {
        eiChispas(z.x, z.y, EI_COL); eiDetona(z.x, z.y, z.explota.r); areaDano(p, z.x, z.y, z.explota.r, z.explota.dano);
      }
    },
    dib: eiDibClon,
  });
}

// dibujo del clon: un pingüino en miniatura con la ropa del enemigo copiado y un aro violeta
function eiDibClon(c, z) {
  const a = Math.min(1, z.edad / 12, z.t / 18) * .92, v = z.v;
  c.globalAlpha = a;
  c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(z.x + 1, z.y + 10, 8, 3, 0, 0, 6.283); c.fill();
  c.strokeStyle = EI_COL; c.lineWidth = 1.3; c.shadowColor = EI_COL; c.shadowBlur = 8; c.setLineDash([3, 3]); c.lineDashOffset = -frame * .5;
  c.beginPath(); c.ellipse(z.x, z.y + 10, 11, 4, 0, 0, 6.283); c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
  const o = { body: v.body, hat: v.hat, color: v.color, ojo: v.ojo, f: z.facing, rec: z.rec, mov: z.mov };
  c.translate(z.x, z.y - 2); c.scale(.64, .64);
  pingPies(c, o); pingAletas(c, o); pingCuerpo(c, o); pingVientre(c, o); pingGorro(c, o); pingCara(c, o);
  c.fillStyle = "rgba(127,140,255,.22)"; c.beginPath(); c.ellipse(0, 2, 16, 19, 0, 0, 6.283); c.fill();      // tinte violeta de "copia"
  const gl = ((frame * .02 + z.x * .01) % 1) * 44 - 22; c.save(); c.beginPath(); c.ellipse(0, 2, 16, 19, 0, 0, 6.283); c.clip(); c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(gl - 3, -20); c.lineTo(gl + 3, -20); c.lineTo(gl - 7, 22); c.lineTo(gl - 13, 22); c.closePath(); c.fill(); c.restore();   // brillo de espejo que barre al clon
}

// ¿cuántos clones y de quién? reparte las copias entre los enemigos cercanos (los más cercanos primero)
function eiInvocar(p, cerca, n, o) {
  const vivos = eiClones(p); for (let i = 0; i < vivos.length + n - EI_MAX; i++) if (vivos[i]) eiQuitar(vivos[i]);   // al pasarse, quita los más viejos
  const base = Math.atan2(cerca[0].cy - p.cy, cerca[0].cx - p.cx);
  for (let i = 0; i < n; i++) {
    const src = cerca[i % cerca.length]; let x = p.cx, y = p.cy;
    for (let k = 0; k < 12; k++) {                                          // sitio libre en un anillo alrededor de Eiden
      const ang = base + (i - (n - 1) / 2) * (6.283 / Math.max(n, 5)) * 1.1 + k * .5, rr = 30 + (i % 2) * 10;
      const tx = p.cx + Math.cos(ang) * rr, ty = p.cy + Math.sin(ang) * rr;
      if (eiLibre(tx, ty)) { x = tx; y = ty; break; }
    }
    eiEspejo(x, y);
    eiClon(p, src, x, y, o);
  }
}

registrarPersonaje("eiden", {
  nombre:    "Eiden",
  categoria: "mago",
  alcance:   "largo",
  color:     EI_COL,
  icono:     "🐧",
  imagen:    "imagenes/eiden.png",
  lore:      "Estudió tanto a sus enemigos que aprendió a fabricarlos. Con un chasquido deja de pelear solo: cada rival que tiene delante se le multiplica en pequeñas copias obedientes, y cuantos más haya, más grande es su ejército de espejos.",

  stats: { vida: 52, resistencia: 38, ataque: 66, magia: 94 },

  arena: {
    hp: 214, spd: 3.0, hat: EI_OSC, body: "#0d1030",
    pills: [{ t: "Mago", c: "#a9b2ff" }, { t: "Clones", c: "#8590e8" }, { t: "Largo alcance", c: "#5f68b8" }],
    pasiva: "Eco: orbe de luz a larga distancia. Cada golpe que acierta le quita " + (EI_ECO_CD / 60).toFixed(1) + " s de enfriamiento a Duplicados.",

    ataque: {
      tipo: "rango", alcance: 305, cd: 40, dano: 9, vel: 13, r: 4, col: EI_COL, proy: "bola", sfx: "zap",
      alGolpear(pr, en) {
        const p = pr.owner; if (p && p.cd) p.cd[0] = Math.max(0, p.cd[0] - EI_ECO_CD);
        addPt(en.cx, en.cy, EI_CL, 0, -1, 2, 14);
      },
    },

    iniciar(p) { p.s = {}; },
    recurso(p) { const n = eiClones(p).length; return { pct: n / EI_MAX, txt: "👥 " + n + "/" + EI_MAX + " clones", col: EI_COL }; },

    skills: [
      { e: "👥", n: "Duplicados", cd: 480, rango: EI_CERCA, dano: 0, golpes: 0, col: EI_COL,
        desc: "Copia a los enemigos cercanos (≤ " + EI_CERCA + " px) en mini clones que luchan por él " + (EI_Q_T / 60) + " s. Cantidad: 1 + enemigos cercanos (mín. " + EI_Q_MIN + ", máx. " + EI_Q_MAX + "). Cada clon parece su enemigo y ataca como él (50 % del daño); absorben proyectiles.",
        usar(p, e, sk) {
          const cerca = eiCerca(p);
          if (!cerca.length) { grito(p, "Nadie a quien copiar", "#999"); return false; }
          const n = clamp(1 + cerca.length, EI_Q_MIN, EI_Q_MAX);
          grito(p, "👥 DUPLICADOS x" + n, EI_COL); sfx("buff"); eiEscaneo(p, cerca);
          eiInvocar(p, cerca, n, { t: EI_Q_T, k: EI_Q_K, vel: EI_Q_VEL, hp: EI_Q_HP });
        } },
      { e: "💥", n: "Detonación", cd: 420, rango: 0, dano: 22, golpes: 1, col: "#c9d0ff",
        desc: "Hace estallar TODOS sus clones a la vez: cada uno daña en área y ralentiza. Más clones junto al rival = mucho más daño.",
        usar(p, e, sk) {
          const cl = eiClones(p);
          if (!cl.length) { grito(p, "Sin clones", "#999"); return false; }
          grito(p, "💥 DETONACIÓN x" + cl.length, EI_CL); shk(4, 10);
          for (const z of cl) eiExplotar(p, z, sk.dano, EI_W_R);
        } },
      { e: "🪞", n: "Legión", cd: 1500, rango: EI_CERCA, dano: EI_E_EXP_D, golpes: 1, col: EI_COL,
        desc: "Crea " + EI_E_POR + " clones por enemigo cercano (máx. " + EI_E_MAX + ") durante " + (EI_E_T / 60) + " s: más rápidos y fuertes (80 % del daño). Eiden ataca un 25 % más rápido y, si siguen vivos al final, los clones explotan.",
        usar(p, e, sk) {
          const cerca = eiCerca(p);
          if (!cerca.length) { grito(p, "Nadie a quien copiar", "#999"); return false; }
          const n = clamp(EI_E_POR * cerca.length, EI_E_POR, EI_E_MAX);
          grito(p, "🪞 LEGIÓN x" + n, EI_COL); sfx("buff"); shk(3, 8); eiLegion(p); eiEscaneo(p, cerca);
          estado(p, "atk", EI_E_ATK, EI_E_T);
          eiInvocar(p, cerca, n, { t: EI_E_T, k: EI_E_K, vel: EI_E_VEL, hp: EI_E_HP, explota: { r: EI_E_EXP_R, dano: EI_E_EXP_D } });
        } },
    ],

    dibujo: {
      ojo: EI_COL,
      proy: {
        bola(c, pr) {   // orbe de luz con ecos desfasados: la "copia" del disparo que se queda atrás
          const a = Math.atan2(pr.vy, pr.vx), nx = -Math.sin(a), ny = Math.cos(a), w = Math.sin(frame * .3) * 3;
          for (let i = 1; i <= 3; i++) { c.globalAlpha = .28 / i; c.fillStyle = EI_CL; c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 7 + nx * w * i * .5, pr.y - Math.sin(a) * i * 7 + ny * w * i * .5, pr.r * (1 - i * .15), 0, 6.283); c.fill(); } c.globalAlpha = 1;
          c.shadowColor = pr.col; c.shadowBlur = 11; c.fillStyle = pr.col; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); c.shadowBlur = 0; c.fillStyle = "#fff"; c.beginPath(); c.arc(pr.x - pr.r * .25, pr.y - pr.r * .25, pr.r * .42, 0, 6.283); c.fill();
        },
      },
      aura(c, p, x, y, s) {                       // "eco": una silueta tenue desplazada, como una copia que se queda atrás
        const f = p.facing > 0 ? 1 : -1;
        c.save(); c.globalAlpha = .22 + .06 * Math.sin(frame * .15); c.fillStyle = EI_COL;
        c.beginPath(); c.ellipse(-f * 8, 3, 13, 16, 0, 0, 6.283); c.fill(); c.restore();
        c.save(); c.fillStyle = "rgba(232,236,255,.8)"; for (let i = 0; i < 2; i++) { const an = frame * .04 + i * 3.14; eiTri(c, Math.cos(an) * 22, 2 + Math.sin(an) * 19, 3, an * 2); c.fill(); } c.restore();
        if (eiClones(p).length) { c.strokeStyle = "rgba(127,140,255,.6)"; c.lineWidth = 1.6; c.setLineDash([3, 4]); c.lineDashOffset = -frame * .5; c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2 + 6, 0, 6.283); c.stroke(); c.setLineDash([]); }
      },
      extra(c, p, x, y, s) {                      // monóculo
        const f = p.facing > 0 ? 1 : -1, ex = f * 4, ey = -7.5;
        c.strokeStyle = "#e8ecff"; c.lineWidth = 1.2; c.shadowColor = EI_COL; c.shadowBlur = 6;
        c.beginPath(); c.arc(ex, ey, 5.4, 0, 6.283); c.stroke(); c.shadowBlur = 0;
        c.beginPath(); c.moveTo(ex - f * 2, ey + 5.2); c.quadraticCurveTo(ex - f * 7, ey + 13, ex - f * 9, ey + 17); c.stroke();
        c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(ex - f * 2.4, ey - 2.6, 1.3, .7, -.6, 0, 6.283); c.fill();
      },
    },
  },
});
