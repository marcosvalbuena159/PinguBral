// ═══════════════════════════════════════════════════════
//  THALIA · mago · alcance corto · la mentalista
//  css asociado: css/personajes/thalia.css
//
//  Maga que pelea con los PUÑOS (cuerpo a cuerpo).
//  Pasiva (ataque normal): puños rápidos; cada 3.er puño suelta una onda mental (+daño mágico y ralentiza).
//  Q  Pulso Mental     proyectil ancho y algo lento: si toca al rival lo ATURDE (no puede controlarse) y le hace daño.
//  W  Bloqueo Mental   le hace daño mágico y ENFRÍA sus habilidades (las manda a enfriamiento).
//  E  Dominio Mental   el rival pasa a ser ALIADO unos segundos: no puede dañar a Thalia ni a su base.
//                      (el motor: p.charm = {por, t}; ver aliados() en pvp.js) Su ataque normal pasa a apuntar
//                      a SU PROPIA base, y mientras dura Thalia ataca más rápido para tumbar la torre.
//
//                      EN SUPERVIVENCIA: controla a los pingüinos negros que tenga cerca (hasta THALIA_SV_MAX, menos
//                      al Rey Negro, que resiste). Los controlados pelean de su lado contra los demás y la siguen.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const THALIA_ONDA_DANO = 6;      // daño extra del 3.er puño
const THALIA_ATURDE    = 62;     // frames de aturdimiento del Pulso Mental (60 = 1 s)
const THALIA_ENFRIA    = 0.3;    // el Bloqueo manda cada habilidad rival a (40 % de su enfriamiento + 40 frames)…
const THALIA_ENFRIA_MIN = 40;    // …(sin pasar de su enfriamiento completo)
const THALIA_DOM_T     = 255;    // duración del Dominio Mental (4,25 s)
const THALIA_DOM_ATK   = 1.3;    // velocidad de ataque de Thalia mientras domina
const THALIA_SV_MAX    = 6;      // Supervivencia: a cuántos pingüinos negros controla a la vez (los más cercanos)
const THALIA_SV_T      = 420;    // Supervivencia: cuánto dura el control sobre cada uno (7 s)

// ── Diseño propio: espirales hipnóticas, runas y ojos místicos (nada de aros genéricos) ──
// = explosion() sin el aro genérico: mismo consumo de aleatorios, así la simulación no cambia
function thaChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// Espiral hipnótica de tres brazos
function thaEspiral(c, x, y, R, giro, alpha, col) {
  c.save(); c.lineCap = "round"; c.strokeStyle = col; c.lineWidth = 2.2; c.shadowColor = col; c.shadowBlur = 8;
  for (let arm = 0; arm < 3; arm++) { c.globalAlpha = alpha * (1 - arm * .18); c.beginPath(); for (let t = 0; t <= 22; t++) { const u = t / 22, a = giro + arm * 2.094 + u * 5, r = R * u; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .82); } c.stroke(); }
  c.restore();
}
// Ojo místico (almendra con iris)
function thaOjo(c, x, y, w, abierto, col) {
  c.save(); c.shadowColor = col; c.shadowBlur = 8; c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - w * .62 * abierto, x + w, y); c.quadraticCurveTo(x, y + w * .62 * abierto, x - w, y); c.fill();
  c.fillStyle = col; c.beginPath(); c.arc(x, y, w * .3 * Math.min(1, abierto + .2), 0, 6.283); c.fill(); c.fillStyle = "#14001f"; c.beginPath(); c.arc(x, y, w * .13, 0, 6.283); c.fill(); c.restore();
}
// Espiral que se abre en un punto (o sigue a alguien) con un ojo en el centro
function thaEspiralFx(x, y, R, frames, col, quien) {
  if (SIM) return;
  effects.push({ x, y, col, t: "thaEspiral", l: frames, ml: frames, dib(c, ef, a) {
    const k = 1 - a, px = quien && !quien.dead ? quien.cx : x, py = quien && !quien.dead ? quien.cy : y; c.save(); c.globalAlpha = 1;
    thaEspiral(c, px, py, R * (.25 + .75 * Math.min(1, k * 2.6)), k * 10, Math.min(1, a * 2.4), col); thaOjo(c, px, py, 8 + 3 * Math.min(1, k * 3), Math.min(1, k * 4) * Math.min(1, a * 3), col); c.restore();
  } });
}
// Onda mental del 3.er puño: arcos de onda que se abren hacia el rival
function thaOnda(x, y) {
  if (SIM) return;
  effects.push({ x, y, col: "#d46bff", t: "thaOnda", l: 20, ml: 20, dib(c, ef, a) {
    const k = 1 - a; c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = "#d46bff"; c.shadowBlur = 8;
    for (let i = 0; i < 3; i++) { const r = 8 + k * 30 + i * 7, an = frame * .15 + i * 2.1; c.strokeStyle = "rgba(233,162,255," + (a * (1 - i * .22)) + ")"; c.lineWidth = 3 - i * .6; c.beginPath(); c.arc(x, y, r, an, an + 1.9); c.stroke(); c.beginPath(); c.arc(x, y, r, an + 3.14, an + 5.04); c.stroke(); }
    c.restore();
  } });
}
// Aturdido: estrellas-glifo que orbitan la cabeza mientras dura
function thaAturdido(v, frames) {
  if (SIM) return;
  effects.push({ x: v.cx, y: v.cy, col: "#e9a2ff", t: "thaAturde", l: frames, ml: frames, dib(c, ef, a) {
    if (v.dead) return; const k = 1 - a, f = Math.min(1, a * 4), px = v.cx, py = v.cy - 22; c.save(); c.globalAlpha = f; c.shadowColor = "#d46bff"; c.shadowBlur = 8;
    for (let i = 0; i < 4; i++) { const an = frame * .17 + i * 1.571, sx = px + Math.cos(an) * 15, sy = py + Math.sin(an) * 5, z = 3 + Math.sin(an) * 1.2; c.fillStyle = i % 2 ? "#ffd0f4" : "#e9a2ff"; c.beginPath(); c.moveTo(sx, sy - z); c.lineTo(sx + z * .35, sy - z * .35); c.lineTo(sx + z, sy); c.lineTo(sx + z * .35, sy + z * .35); c.lineTo(sx, sy + z); c.lineTo(sx - z * .35, sy + z * .35); c.lineTo(sx - z, sy); c.lineTo(sx - z * .35, sy - z * .35); c.closePath(); c.fill(); }
    c.strokeStyle = "rgba(233,162,255,.8)"; c.lineWidth = 1.8; c.beginPath(); for (let t = 0; t <= 14; t++) { const u = t / 14, an = frame * -.2 + u * 9; c.lineTo(px + Math.cos(an) * u * 8, py - 12 + Math.sin(an) * u * 3); } c.stroke();
    c.restore();
  } });
}
// Bloqueo Mental: círculo de runas (mismo radio que el daño) que se cierra
function thaRunasDib(c, z) {
  const k = 1 - z.t / z.t0, R = z.r; c.save(); c.shadowColor = "#e9a2ff"; c.shadowBlur = 8;
  c.fillStyle = "rgba(212,107,255," + (.08 + k * .16) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(233,162,255,.85)"; c.lineWidth = 2.2; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  c.strokeStyle = "rgba(255,208,244," + (.4 + k * .5) + ")"; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.283 + k * 2.2, r = R * (.82 - .22 * k); i ? c.lineTo(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r) : c.moveTo(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r); } c.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 - k * 1.5, r0 = R * .9, r1 = R * (i % 2 ? .97 : 1.05); c.beginPath(); c.moveTo(z.x + Math.cos(a) * r0, z.y + Math.sin(a) * r0); c.lineTo(z.x + Math.cos(a) * r1, z.y + Math.sin(a) * r1); c.stroke(); }
  thaOjo(c, z.x, z.y, R * .3, Math.min(1, k * 3), "#d46bff"); c.restore();
}
// Habilidades enfriadas: reloj de arena que gira sobre el rival
function thaReloj(v) {
  if (SIM) return;
  effects.push({ x: v.cx, y: v.cy, col: "#e9a2ff", t: "thaReloj", l: 60, ml: 60, dib(c, ef, a) {
    if (v.dead) return; const k = 1 - a, x = v.cx, y = v.cy - 34, w = 8, h = 12, giro = k > .8 ? (k - .8) / .2 * Math.PI : 0; c.save(); c.globalAlpha = Math.min(1, a * 3); c.translate(x, y); c.rotate(giro); c.shadowColor = "#d46bff"; c.shadowBlur = 8;
    c.fillStyle = "rgba(233,162,255,.25)"; c.strokeStyle = "#ffd0f4"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-w, -h); c.lineTo(w, -h); c.lineTo(1.4, 0); c.lineTo(w, h); c.lineTo(-w, h); c.lineTo(-1.4, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#d46bff"; const arriba = (1 - Math.min(1, k * 1.1)) * (h - 2); c.beginPath(); c.moveTo(-w + 3, -h + 2 + (h - 2 - arriba)); c.lineTo(w - 3, -h + 2 + (h - 2 - arriba)); c.lineTo(0, -1); c.closePath(); c.fill();
    c.fillRect(-1, -1, 2, h - 2 + 1); c.beginPath(); c.moveTo(-w + 3, h - 1); c.lineTo(w - 3, h - 1); c.lineTo(0, h - 1 - (h - 4) * Math.min(1, k * 1.1)); c.closePath(); c.fill();
    c.restore();
  } });
}

// Supervivencia: control mental de varios pingüinos negros a la vez (los más cercanos; el Rey Negro resiste)
function thaliaDominioHorda(p, sk) {
  const cerca = HORDA.filter(h => !h.dead && !h.charm && !(h.nace > 0) && dst(p, h) <= sk.rango);
  const lista = cerca.filter(h => h.tipo !== "jefe").sort((a, b) => dst(p, a) - dst(p, b)).slice(0, THALIA_SV_MAX);
  if (!lista.length) { if (cerca.length) addFl(p.cx, p.cy - 30, "👑 EL REY NEGRO RESISTE", sk.col); return false; }   // sin objetivos no gasta el enfriamiento
  grito(p, "💞 DOMINIO MENTAL!", sk.col); sfx("buff"); shk(4, 10);
  thaEspiralFx(p.cx, p.cy, 54, 30, sk.col, p);
  estado(p, "atk", THALIA_DOM_ATK, THALIA_SV_T);
  for (const m of lista) {
    m.charm = { por: p, t: THALIA_SV_T }; m.stun = 0; m.encanto = null; m._ed = null;
    thaEspiralFx(m.cx, m.cy, 36, 26, sk.col, m); addFl(m.cx, m.cy - 22, "💞 ALIADO", sk.col);
    for (let i = 0; i < 6; i++) addPt(m.cx, m.cy, "#ffd0f4", (Math.random() - .5) * 5, -1 - Math.random() * 3, 3, 30);
  }
  p._edF = -1;
}
function thaliaControlados(p) { return (MUNDO && MUNDO.sv) ? HORDA.filter(h => !h.dead && h.charm && h.charm.por === p) : [enemigoDe(p)].filter(e => e.charm && e.charm.por === p); }

registrarPersonaje("thalia", {
  nombre:    "Thalia",
  categoria: "mago",
  alcance:   "corto",
  color:     "#d46bff",
  icono:     "🐧",
  imagen:    "imagenes/thalia.png",
  lore:      "La mentalista. Nunca levanta la voz ni necesita un arma: le basta mirar a los ojos. Lee la mente de sus rivales, les apaga las ideas y, cuando quiere, los convence de que están de su lado.",

  stats: { vida: 62, resistencia: 46, ataque: 70, magia: 90 },

  arena: {
    hp: 230, spd: 3.1, hat: "#3b1458", body: "#1d0830",
    pills: [{ t: "Mago", c: "#8a44cc" }, { t: "Mente", c: "#d46bff" }],
    pasiva: "Puños mentales: pelea cuerpo a cuerpo con golpes rápidos; cada 3.er puño suelta una onda mental (+6 de daño mágico y ralentiza al rival).",

    ataque: {
      tipo: "melee", alcance: 50, cd: 29, dano: 7,
      alGolpear(p, e) {
        p.s.golpes = (p.s.golpes || 0) + 1;
        if (p.s.golpes % 3 === 0) {
          dmgP(e, THALIA_ONDA_DANO, p); estado(e, "slow", .7, 40);
          thaOnda(e.cx, e.cy); addFl(e.cx, e.cy - 16, "🧠 ONDA MENTAL", "#e9a2ff");
          for (let i = 0; i < 6; i++) addPt(e.cx, e.cy, "#e9a2ff", (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.5, 20);
        }
      },
    },

    iniciar(p) { p.s = { golpes: 0 }; },
    recurso(p) {
      const cs = thaliaControlados(p);
      if (cs.length) { const t = Math.max(...cs.map(c => c.charm.t)); return { pct: t / ((MUNDO && MUNDO.sv) ? THALIA_SV_T : THALIA_DOM_T), txt: "💞 Dominio " + (cs.length > 1 ? cs.length + " · " : "") + (t / 60).toFixed(1) + " s", col: "#ff9be8" }; }
      return { pct: ((p.s.golpes || 0) % 3) / 3, txt: "👊 Puños " + ((p.s.golpes || 0) % 3) + "/3", col: "#d46bff" };
    },

    skills: [
      { e: "🌀", n: "Pulso Mental", cd: 480, rango: 340, dano: 18, golpes: 1, col: "#d46bff",
        desc: "Lanza una onda de mente, ancha y no muy rápida: si toca al rival lo aturde (no puede controlarse) y le hace daño.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌀 PULSO MENTAL!", sk.col); sfx("zap");
          proyectil(p, { ang: a.ang, vel: 5.6, rango: sk.rango, dano: sk.dano, r: 20, col: sk.col, tipo: "pulso",
            alGolpear(pr, v) {
              aturdir(v, THALIA_ATURDE); addFl(v.cx, v.cy - 20, "😵 ATURDIDO", "#e9a2ff"); thaChispas(v.cx, v.cy, sk.col); shk(3, 8);
              thaEspiralFx(v.cx, v.cy, 34, 22, "#e9a2ff", v); thaAturdido(v, THALIA_ATURDE);
            } });
        } },

      { e: "🧠", n: "Bloqueo Mental", cd: 640, rango: 300, dano: 20, golpes: 1, col: "#e9a2ff",
        desc: "Daño mágico a distancia y ENFRÍA las habilidades del rival: las manda a enfriamiento y no puede usarlas un buen rato.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); if (!a.enRango) return false;          // sin rival a la vista no gasta el enfriamiento
          grito(p, "🧠 BLOQUEO MENTAL!", sk.col); sfx("freeze");
          const tz = telegrafo(a.tx, a.ty, 70, 14, sk.col, () => {
            const v = enemigoDe(p); thaEspiralFx(a.tx, a.ty, 50, 18, sk.col); shk(3, 8);
            if (!areaDano(p, a.tx, a.ty, 70, sk.dano)) return;
            v.skills.forEach((s, i) => { v.cd[i] = Math.min(s.cd, Math.max(v.cd[i], 0) + Math.round(s.cd * THALIA_ENFRIA) + THALIA_ENFRIA_MIN); });
            addFl(v.cx, v.cy - 20, "⏳ HABILIDADES ENFRIADAS", sk.col); thaReloj(v);
            for (let i = 0; i < 10; i++) addPt(v.cx, v.cy, "#f3d0ff", (Math.random() - .5) * 4, -Math.random() * 3, 2.6, 26);
          }, p);
          if (!SIM) tz.dib = thaRunasDib;
        } },

      { e: "💞", n: "Dominio Mental", cd: 1600, rango: 300, dano: 0, golpes: 0, col: "#ff9be8",
        desc: "Convierte al rival en su ALIADO 4,25 s: no puede atacar a Thalia ni a su torre (su ataque apunta a su propia torre). Thalia ataca más rápido y no puede dañarlo. EN SUPERVIVENCIA controla hasta 6 pingüinos negros cercanos durante 7 s: pelean de su lado contra los demás (el Rey Negro resiste).",
        usar(p, e, sk) {
          if (MUNDO && MUNDO.sv) return thaliaDominioHorda(p, sk);
          const a = apuntar(p, e, sk.rango); if (!a.enRango || e.charm) return false;
          grito(p, "💞 DOMINIO MENTAL!", sk.col); sfx("buff"); shk(4, 10);
          e.charm = { por: p, t: THALIA_DOM_T };
          estado(p, "atk", THALIA_DOM_ATK, THALIA_DOM_T);
          thaEspiralFx(e.cx, e.cy, 58, 34, sk.col, e); thaEspiralFx(p.cx, p.cy, 36, 22, sk.col, p);
          addFl(e.cx, e.cy - 22, "💞 ALIADO", sk.col);
          for (let i = 0; i < 14; i++) addPt(e.cx, e.cy, "#ffd0f4", (Math.random() - .5) * 5, -1 - Math.random() * 3, 3, 34);
        } },
    ],

    dibujo: {
      ojo: "#ff9be8",
      proy: {
        pulso(c, pr) {                          // onda mental: aros que laten y un ojo en el centro
          const t = frame * .2, R = pr.r, ang = Math.atan2(pr.vy, pr.vx);
          for (let i = 3; i >= 1; i--) { c.globalAlpha = .13 * (4 - i); c.strokeStyle = "rgba(233,162,255,1)"; c.lineWidth = 2; c.beginPath(); c.arc(pr.x - Math.cos(ang) * i * 12, pr.y - Math.sin(ang) * i * 12, R * (1 - i * .16), 0, 6.283); c.stroke(); } c.globalAlpha = 1;   // estela de ecos
          c.shadowColor = pr.col; c.shadowBlur = 16;
          c.fillStyle = "rgba(212,107,255,.22)"; c.beginPath(); c.arc(pr.x, pr.y, R, 0, 6.283); c.fill();
          for (let i = 0; i < 3; i++) {
            c.strokeStyle = "rgba(233,162,255," + (.85 - i * .22) + ")"; c.lineWidth = 3 - i * .7;
            c.beginPath(); c.arc(pr.x, pr.y, R * (1 - i * .24) + Math.sin(t + i * 1.3) * 1.6, 0, 6.283); c.stroke();
          }
          c.translate(pr.x, pr.y); c.rotate(ang); c.shadowBlur = 6;
          c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 0, R * .55, R * .3, 0, 0, 6.283); c.fill();
          c.fillStyle = "#b300ff"; c.beginPath(); c.arc(R * .06, 0, R * .21, 0, 6.283); c.fill();
          c.fillStyle = "#14001f"; c.beginPath(); c.arc(R * .06, 0, R * .09, 0, 6.283); c.fill();
        },
      },
      aura(c, p, x, y, s) {                     // volutas mentales alrededor suyo
        c.save(); c.lineCap = "round"; c.shadowColor = "#d46bff"; c.shadowBlur = 6;
        for (let i = 0; i < 2; i++) { const a = frame * .07 + i * Math.PI; c.strokeStyle = "rgba(233,162,255,.32)"; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 21 + i * 2, a, a + 1.2); c.stroke(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) {                 // tercer ojo dorado en el gorro
        c.save(); c.shadowColor = "#ffd166"; c.shadowBlur = 6;
        c.shadowBlur = 6 + 5 * Math.sin(frame * .12); c.fillStyle = "#ffe08a"; c.beginPath(); c.ellipse(0, y + 6, 4.4, 2.6, 0, 0, 6.283); c.fill();
        c.fillStyle = "#7a1fb0"; c.beginPath(); c.arc(0, y + 6, 1.5, 0, 6.283); c.fill();
        c.restore();
      },
      extra(c, p, x, y, s) {                    // puños que brillan
        c.save(); c.shadowColor = "#ff9be8"; c.shadowBlur = 8; c.fillStyle = "rgba(255,170,240,.85)";
        const pulso = 2.3 + Math.sin(frame * .18) * .5;
        c.beginPath(); c.arc(-14, 5, pulso, 0, 6.283); c.fill(); c.beginPath(); c.arc(14, 5, pulso, 0, 6.283); c.fill();
        c.restore();
      },
      mundo(ctx, p) {                           // hilo mental entre Thalia y su(s) aliado(s) controlado(s)
        if (p.dead) return;
        for (const e of thaliaControlados(p)) if (!e.dead) hiloMental(ctx, p, e);
      },
    },
  },
});

function hiloMental(ctx, p, e) {
        const t = frame * .12, k = Math.min(1, e.charm.t / 30);
        ctx.save(); ctx.lineCap = "round"; ctx.shadowColor = "#ff6bd6"; ctx.shadowBlur = 10;
        for (let j = 0; j < 2; j++) {
          ctx.globalAlpha = (.55 - j * .2) * k; ctx.strokeStyle = j ? "#ffd0f4" : "#ff9be8"; ctx.lineWidth = 3 - j * 1.4; ctx.beginPath();
          for (let i = 0; i <= 16; i++) {
            const u = i / 16, x = p.cx + (e.cx - p.cx) * u, y = p.cy + (e.cy - p.cy) * u, n = Math.hypot(e.cx - p.cx, e.cy - p.cy) || 1;
            const w = Math.sin(u * 9 + t * (j ? -1 : 1)) * 6 * Math.sin(u * Math.PI), nx = -(e.cy - p.cy) / n, ny = (e.cx - p.cx) / n;
            i ? ctx.lineTo(x + nx * w, y + ny * w) : ctx.moveTo(x + nx * w, y + ny * w);
          }
          ctx.stroke();
        }
        ctx.restore();
}
