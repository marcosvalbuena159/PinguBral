// ═══════════════════════════════════════════════════════
//  ARLEN · "el elástico" · guerrero · alcance corto · cuerpo de goma
//  css asociado: css/personajes/arlen.css
//
//  Pasiva (ataque normal): puñetazo elástico con más alcance del que parece.
//  Q  Brazo Elástico → estira el brazo, agarra al rival y lo atrae hacia él
//  W  Cuerpo de Goma → durante un rato los proyectiles lo atraviesan sin dañarlo
//  E  Abrazo Elástico → se pega al rival: es inmune A ÉL (no a otros enemigos),
//                       lo ralentiza y, pasado un tiempo, se suelta con mucho daño
// ═══════════════════════════════════════════════════════
const ARLEN_PEGADO = 170;   // frames pegado al rival (≈ 2,8 s)
const ARLEN_ESQUIVA = 90;   // frames que dura Cuerpo de Goma (1,5 s)

// ── Diseño propio: goma estirada, onomatopeyas de cómic y bandas elásticas ──
function arlFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#ff4fd8", t: "arlFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// Brazo de goma: banda ondulante que se adelgaza al estirarse
function arlBrazo(c, x0, y0, x1, y1, grosor, onda, al) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = Math.max(3, grosor * (1 - Math.min(.55, L / 800)));
  c.save(); c.globalAlpha = al; c.lineCap = "round"; c.lineJoin = "round"; c.shadowColor = "#ff4fd8"; c.shadowBlur = 8;
  for (let pass = 0; pass < 2; pass++) { c.strokeStyle = pass ? "rgba(255,255,255,.45)" : "#ff4fd8"; c.lineWidth = pass ? w * .28 : w; c.beginPath();
    for (let i = 0; i <= 18; i++) { const u = i / 18, wob = Math.sin(u * Math.PI * 3 - frame * .5) * onda * Math.sin(u * Math.PI) - (pass ? w * .2 : 0); const px = x0 + dx * u + nx * wob, py = y0 + dy * u + ny * wob; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
  c.restore();
}
function arlPuno(c, x, y, ang, r) {   // guante redondo con nudillos
  c.save(); c.translate(x, y); c.rotate(ang); c.shadowColor = "#ff4fd8"; c.shadowBlur = 10; c.fillStyle = "#ffd0f4"; c.strokeStyle = "#ff4fd8"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.stroke(); c.shadowBlur = 0;
  c.strokeStyle = "rgba(255,79,216,.75)"; c.lineWidth = 1.2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(r * .35, i * r * .4); c.lineTo(r * .92, i * r * .4); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(-r * .3, -r * .35, r * .22, 0, 6.283); c.fill(); c.restore();
}
// Onomatopeya de cómic: estrella de picos con líneas de velocidad en la dirección del golpe
function arlImpacto(x, y, ang, grande) {
  const R = grande ? 34 : 20;
  arlFx(x, y, grande ? 20 : 11, (c, k, a) => {
    c.shadowColor = "#ff4fd8"; c.shadowBlur = 10; c.fillStyle = "rgba(255,79,216," + a + ")"; c.beginPath();
    for (let i = 0; i < 20; i++) { const an = i * .3142 + .2, r = (i % 2 ? R * .45 : R * (.8 + (i % 4) * .08)) * (.5 + Math.min(1, k * 2.4) * .8); i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
    c.closePath(); c.fill(); c.fillStyle = "rgba(255,240,252," + a + ")"; c.beginPath();
    for (let i = 0; i < 20; i++) { const an = i * .3142 + .2, r = (i % 2 ? R * .2 : R * .5) * (.5 + Math.min(1, k * 2.4) * .8); i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } c.closePath(); c.fill();
    c.shadowBlur = 0; c.strokeStyle = "rgba(255,208,244," + (.8 * a) + ")"; c.lineWidth = 2; c.lineCap = "round";
    for (let j = -1; j <= 1; j++) { const ox = Math.cos(ang + 1.57) * j * 10, oy = Math.sin(ang + 1.57) * j * 10, d0 = R * .7 + k * 8, d1 = d0 + 14; c.beginPath(); c.moveTo(x + ox + Math.cos(ang + Math.PI) * d0, y + oy + Math.sin(ang + Math.PI) * d0); c.lineTo(x + ox + Math.cos(ang + Math.PI) * d1, y + oy + Math.sin(ang + Math.PI) * d1); c.stroke(); }
  });
}
// = explosion() sin el aro genérico: mismo consumo de aleatorios
function arlChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// Cuerpo de Goma: contornos de gelatina que rebotan hacia fuera
function arlBoing(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#ffb0e8", t: "arlBoing", l: 30, ml: 30, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#ff4fd8"; c.shadowBlur = 8;
    for (let j = 0; j < 3; j++) { const q = Math.max(0, Math.min(1, k * 1.5 - j * .2)); if (q <= 0) continue; c.strokeStyle = "rgba(255,176,232," + (.85 * (1 - q)) + ")"; c.lineWidth = 3 - j * .7; c.beginPath();
      for (let i = 0; i <= 24; i++) { const an = i / 24 * 6.283, w = 1 + Math.sin(an * 3 + frame * .5 + j) * .12 * (1 - q), r = (18 + q * 26) * w, sq = 1 + Math.sin(q * 9) * .18 * (1 - q); i ? c.lineTo(x + Math.cos(an) * r * sq, y + Math.sin(an) * r / sq) : c.moveTo(x + Math.cos(an) * r * sq, y + Math.sin(an) * r / sq); } c.closePath(); c.stroke(); }
    c.strokeStyle = "rgba(255,240,252," + (.8 * a) + ")"; c.lineWidth = 2; c.lineCap = "round"; for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) { const yy = y - 8 + i * 8; c.beginPath(); c.moveTo(x + sg * (24 + k * 8), yy); c.lineTo(x + sg * (34 + k * 12), yy + (i - 1) * 3); c.stroke(); }
    c.restore();
  } });
}
// Bandas elásticas que se cierran sobre el rival al empezar el abrazo
function arlEnvuelve(e) {
  if (SIM) return;
  effects.push({ x: e.cx, y: e.cy, col: "#ff4fd8", t: "arlEnvuelve", l: 18, ml: 18, dib(c, ef, a) {
    if (e.dead) return; const k = 1 - a, x = e.cx, y = e.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#ff4fd8"; c.shadowBlur = 8; c.lineCap = "round";
    for (let b = 0; b < 3; b++) { const r = 44 - 24 * Math.min(1, k * 1.5); c.strokeStyle = "rgba(255,79,216," + (.9 * a + .1) + ")"; c.lineWidth = 4.5; c.beginPath(); c.ellipse(x, y, r, r * .36, frame * .12 + b * 1.05, 0, 6.283); c.stroke(); c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y - 1, r, r * .36, frame * .12 + b * 1.05, 3.6, 4.6); c.stroke(); }
    c.restore();
  } });
}
// ¡SNAP! al soltarse: gran estrella, látigos elásticos y ondas en la dirección del empujón
function arlSnap(x, y, ang) {
  arlImpacto(x, y, ang, true);
  arlFx(x, y, 24, (c, k, a) => {
    c.shadowColor = "#ff4fd8"; c.shadowBlur = 8; c.lineCap = "round";
    for (let j = 0; j < 3; j++) { c.strokeStyle = "rgba(255," + (79 + j * 60) + ",216," + (.9 * a) + ")"; c.lineWidth = 4 - j; c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, d = u * (70 + k * 40), w = Math.sin(u * 9 - k * 12) * 6 * (1 - u) * (j - 1); const px = x + Math.cos(ang) * d - Math.sin(ang) * w, py = y + Math.sin(ang) * d + Math.cos(ang) * w; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    c.strokeStyle = "rgba(255,208,244," + (.8 * a) + ")"; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 20 + k * 46, (20 + k * 46) * .6, 0, 0, 6.283); c.stroke();
  });
}

registrarPersonaje("arlen", {
  nombre:    "Arlen",
  categoria: "guerrero",
  alcance:   "corto",
  color:     "#ff4fd8",
  icono:     "🐧",
  imagen:    "imagenes/arlen.png",
  lore:      "Nadie sabe cuánto mide en realidad: sus brazos llegan lejos, su cuerpo se dobla como una goma y, una vez que te agarra, no te suelta hasta que él quiere.",

  stats: { vida: 60, resistencia: 44, ataque: 90, magia: 25 },

  arena: {
    hp: 245, spd: 3.2, hat: "#6a1050", body: "#2a0622",
    pills: [{ t: "Guerrero", c: "#cc3399" }, { t: "Elástico", c: "#992277" }, { t: "Corto alcance", c: "#771a5c" }],
    pasiva: "Puño elástico: su ataque normal es un puñetazo cuerpo a cuerpo con más alcance del que aparenta (74 px).",

    ataque: {
      tipo: "melee", alcance: 74, cd: 30, dano: 9,
      alGolpear(p, e, d) {   // el brazo se estira un instante hasta el rival
        if (SIM) return;
        const x0 = p.cx, y0 = p.cy, x1 = e.cx, y1 = e.cy;
        effects.push({ x: x1, y: y1, col: "#ff4fd8", t: "puno", l: 8, ml: 8, dib(c, ef, a) { c.globalAlpha = 1; arlBrazo(c, p.dead ? x0 : p.cx, p.dead ? y0 : p.cy, x1, y1, 7, 4 * a, Math.min(1, a * 2)); arlPuno(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), 6 + 2 * a); } });
        arlImpacto(x1, y1, Math.atan2(y1 - y0, x1 - x0), false);
      },
    },

    iniciar(p) { p.s = { pegado: 0, objetivo: null, lado: 1 }; },
    recurso(p) {
      const peg = p.s.pegado > 0, esq = p.esqProy > 0;
      return { pct: peg ? p.s.pegado / ARLEN_PEGADO : esq ? p.esqProy / ARLEN_ESQUIVA : 0,
               txt: peg ? "🌀 Pegado " + (p.s.pegado / 60).toFixed(1) + "s" : esq ? "〰️ Esquivando" : "🥊 Listo", col: "#ff4fd8" };
    },

    skills: [
      { e: "🥊", n: "Brazo Elástico", cd: 330, rango: 320, dano: 16, golpes: 1, col: "#ff4fd8",
        desc: "Estira el brazo (hasta 320 px): si agarra al rival lo atrae hasta él, lo daña y lo deja inmóvil un instante.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🥊 ESTIRA!", "#ff4fd8"); sfx("hook");
          proyectil(p, { ang: a.ang, vel: 17, rango: sk.rango, dano: sk.dano, r: 8, col: "#ff4fd8", tipo: "brazo",
            alGolpear(pr, en) {
              const dist = Math.max(0, dst(p, en) - 46), ang = Math.atan2(p.cy - en.cy, p.cx - en.cx);
              empujar(en, ang, dist, 10); inmovilizar(en, 26); sfx("pull"); addFl(en.cx, en.cy - 16, "🥊 ¡AGARRADO!", "#ff4fd8");
              if (!SIM) { effects.push({ x: en.cx, y: en.cy, col: "#ff4fd8", t: "brazo", l: 12, ml: 12, dib(c, ef, k) { c.globalAlpha = 1; arlBrazo(c, p.cx, p.cy, en.cx, en.cy, 8, 5 * k, Math.min(1, k * 2.5)); arlPuno(c, en.cx, en.cy, Math.atan2(en.cy - p.cy, en.cx - p.cx), 7); } }); arlImpacto(en.cx, en.cy, Math.atan2(en.cy - p.cy, en.cx - p.cx), false); }
            },
            alFin(pr, motivo) {   // si no agarra nada, el brazo vuelve
              if (motivo === "golpe" || SIM) return;
              const x1 = pr.x, y1 = pr.y;
              effects.push({ x: x1, y: y1, col: "#ff4fd8", t: "brazo", l: 11, ml: 11, dib(c, ef, k) { const hx = p.cx + (x1 - p.cx) * k, hy = p.cy + (y1 - p.cy) * k; c.globalAlpha = 1; arlBrazo(c, p.cx, p.cy, hx, hy, 8 * (.5 + k * .5), 9 * (1 - k) + 2, Math.min(1, k * 2)); arlPuno(c, hx, hy, Math.atan2(p.cy - y1, p.cx - x1), 6.5); } });
            } });
        } },
      { e: "〰️", n: "Cuerpo de Goma", cd: 540, rango: 0, dano: 0, golpes: 0, col: "#ffb0e8",
        desc: "Durante 1,5 s su cuerpo se dobla y los proyectiles lo atraviesan sin dañarlo (las áreas y los golpes cuerpo a cuerpo sí lo alcanzan).",
        usar(p, e, sk) {
          grito(p, "〰️ GOMA!", "#ffb0e8"); sfx("dodge"); p.esqProy = ARLEN_ESQUIVA;
          arlBoing(p); for (let i = 0; i < 8; i++) addPt(p.cx, p.cy, "#ffb0e8", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 22);
        } },
      { e: "🌀", n: "Abrazo Elástico", cd: 1500, rango: 150, dano: 80, golpes: 1, col: "#ffffff",
        desc: "Se envuelve en el rival (a menos de 150 px) durante 2,8 s: es inmune a ESE rival, lo ralentiza y no puede actuar. Al soltarse hace mucho daño y retrocede.",
        usar(p, e, sk) {
          if (e.dead || hidden(e, p) || dst(p, e) > sk.rango) { grito(p, "¡Lejos!", "#999"); return false; }   // no gasta el enfriamiento
          grito(p, "🌀 ABRAZO!", "#ff4fd8"); sfx("pull"); shk(3, 8);
          const lado = p.cx < e.cx ? -1 : 1;                  // de qué lado del rival se pega
          let castiga = true;
          p.inmuneA = e; p.ocupado = 2; p.imp = null; p.s.pegado = ARLEN_PEGADO;
          arlEnvuelve(e);
          // Toda la lógica vive en esta zona (no en tick), así otro personaje puede copiar la habilidad (Leyla).
          zona({ x: p.cx, y: p.cy, r: 0, t: ARLEN_PEGADO, cada: 1, dueno: p,
            alTick(z) {
              if (e.dead) { castiga = false; z.t = 0; return; }   // el rival murió: se suelta sin daño
              p.ocupado = 2; p.s.pegado = z.t;                     // pegado: no se mueve ni ataca por su cuenta
              mover(p, (e.x + lado * 9 - p.x) * .5, (e.y + 5 - p.y) * .5);   // se queda "envuelto" sobre el rival
              estado(e, "slow", .75, 6);
              z.x = p.cx; z.y = p.cy;
              if (frame % 6 === 0) addPt(e.cx, e.cy, "#ff4fd8", 0, -1, 2, 16);
            },
            alFin() {
              p.inmuneA = null; p.ocupado = 0; p.s.pegado = 0;
              if (!castiga || p.dead || e.dead) return;
              const ang = lado < 0 ? 0 : Math.PI;                 // dirección de él hacia el rival
              grito(p, "💥 ¡SNAP!", "#ff4fd8"); sfx("boom"); shk(7, 16);
              arlChispas(e.cx, e.cy, "#ff4fd8"); arlSnap(e.cx, e.cy, ang);
              if (dmgP(e, sk.dano, p)) empujar(e, ang, 70, 8);
              dash(p, { ang: ang + Math.PI, dist: 90, frames: 10 });
            },
            dib(c) {   // bandas elásticas que giran alrededor del que abraza
              c.shadowColor = "#ff4fd8"; c.shadowBlur = 10; const ap = 1 + Math.sin(frame * .35) * .06;   // las bandas aprietan y sueltan
              for (let k = 0; k < 3; k++) { c.strokeStyle = "rgba(255,79,216,.88)"; c.lineWidth = 4.6; c.beginPath(); c.ellipse(p.cx, p.cy, CS * .62 * ap, CS * .22 * ap, frame * .12 + k * 1.05, 0, 6.283); c.stroke(); c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 1.2; c.beginPath(); c.ellipse(p.cx, p.cy - 1, CS * .62 * ap, CS * .22 * ap, frame * .12 + k * 1.05, 3.6, 4.6); c.stroke(); }
              if (e && !e.dead) { c.strokeStyle = "rgba(255,208,244,.85)"; c.lineWidth = 2; c.lineCap = "round"; for (let i = 0; i < 4; i++) { const an = frame * .1 + i * 1.57, r0 = CS * .8, r1 = r0 + 6 + 3 * Math.sin(frame * .4 + i); c.beginPath(); c.moveTo(e.cx + Math.cos(an) * r0, e.cy + Math.sin(an) * r0 * .8); c.lineTo(e.cx + Math.cos(an) * r1, e.cy + Math.sin(an) * r1 * .8); c.stroke(); } }   // marcas de presión
            } });
        } },
    ],

    dibujo: {
      ojo: "#ff9ae8",
      proy: {
        brazo(c, pr) {   // brazo estirado desde Arlen hasta el puño
          const o = pr.owner; arlBrazo(c, o.cx, o.cy, pr.x, pr.y, 8, 3, 1); arlPuno(c, pr.x, pr.y, Math.atan2(pr.vy, pr.vx), pr.r + 1);
        },
      },
      aura(c, p, x, y, s) {
        const cx = x + s / 2, cy = y + s / 2;
        if (p.esqProy > 0) {   // cuerpo de goma: contorno que ondula y se estira
          c.strokeStyle = "rgba(255,176,232,.8)"; c.lineWidth = 2.5; c.shadowColor = "#ff4fd8"; c.shadowBlur = 12;
          for (let k = 0; k < 2; k++) { c.beginPath(); c.ellipse(cx, cy, s * (.62 + Math.sin(frame * .5 + k * 2) * .1), s * (.7 - Math.sin(frame * .5 + k * 2) * .1), Math.sin(frame * .2 + k) * .25, 0, 6.283); c.stroke(); }
          c.shadowBlur = 0;
        }
      },
      extra(c, p, x, y, s) {   // "manitas" de goma a los lados del cuerpo
        const sw = Math.sin(frame * .15) * 2, cy = y + s * .62;
        c.fillStyle = "#ff4fd8"; c.shadowColor = "#ff4fd8"; c.shadowBlur = 4;
        c.beginPath(); c.ellipse(x - 2, cy + sw, 4, 6, -.3, 0, 6.283); c.fill();
        c.beginPath(); c.ellipse(x + s + 2, cy - sw, 4, 6, .3, 0, 6.283); c.fill();
        c.shadowBlur = 0;
      },
    },
  },
});
