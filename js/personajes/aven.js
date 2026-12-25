// ═══════════════════════════════════════════════════════
//  AVEN · guerrero · alcance medio · cuchillas        (antes "Cuchillas")
//  css asociado: css/personajes/aven.css
//  Recurso: cuchillas (0-8) que giran a su alrededor (+4 % de daño cada una).
//  CUCHILLAS EN EL SUELO: su ataque normal lanza una cuchilla que se CLAVA en el suelo donde golpea;
//  la 2.ª habilidad (Atracción) las RECOGE todas de golpe (dañan al rival en el camino y le devuelven
//  cuchillas giratorias) y la definitiva (Tormenta de Filos) también deja sus cuchillas clavadas.
//  Las cuchillas del suelo son zonas (z.cuchilla) con dibujo propio: duran 15 s y desaparecen si Aven muere.
// ═══════════════════════════════════════════════════════
const AVEN_MAX = 8;
const AVEN_SUELO_MAX = 10;     // cuchillas clavadas a la vez, como MÁXIMO (la más vieja se cae al pasar el máximo)
const AVEN_SUELO_T   = 900;    // cuánto duran clavadas (15 s)

function avenSuelo(p) { return zonas.filter(z => z.cuchilla && z.dueno === p && z.t > 0); }
function avenClavar(p, x, y, esparcir) {
  if (esparcir) { const a = Math.random() * 6.283, d = 12 + Math.random() * 16, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d; if (nx > 46 && nx < CW - 46 && ny > 46 && ny < CH - 46 && !hitW(nx - 4, ny - 4, 8, 8)) { x = nx; y = ny; } }   // las que dan en el rival caen alrededor suyo
  const lista = avenSuelo(p);
  while (lista.length >= AVEN_SUELO_MAX) { const z = lista.shift(); const i = zonas.indexOf(z); if (i >= 0) zonas.splice(i, 1); }
  zona({ x, y, r: 8, t: AVEN_SUELO_T, cada: 0, dueno: p, cuchilla: true, nace: frame, lean: (Math.random() - .5) * .8, col: "#c0aaff", dib: avenDibSuelo });
  avenChispa(x, y);
}
function avenDibSuelo(c, z) {              // cuchilla clavada: sombra, filo con brillo y un aro que late
  const k = Math.min(1, z.t / 70, (frame - z.nace) / 8 + .15), pulso = .5 + .5 * Math.sin(frame * .08 + z.x);
  c.globalAlpha = k;
  c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(z.x, z.y + 2, 9, 3.2, 0, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(192,170,255," + (.18 + .22 * pulso) + ")"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(z.x, z.y + 2, 10 + pulso * 2, 4 + pulso, 0, 0, 6.283); c.stroke();
  c.translate(z.x, z.y + 2); c.rotate(z.lean); c.scale(1.25, 1.25);
  c.shadowColor = "#9977ff"; c.shadowBlur = 8 + pulso * 4;
  c.fillStyle = "#d8ccff"; c.beginPath(); c.moveTo(0, 0); c.lineTo(-3.2, -9); c.lineTo(-2.4, -15); c.lineTo(2.4, -15); c.lineTo(3.2, -9); c.closePath(); c.fill();   // hoja
  c.shadowBlur = 0; c.fillStyle = "#7a5ad8"; c.fillRect(-1, -14, 2, 12);                                                                                       // canal de la hoja
  c.fillStyle = "#3a2680"; c.fillRect(-5, -17, 10, 2.6); c.fillStyle = "#5a3cb0"; c.fillRect(-1.6, -22, 3.2, 5.4);                                              // guarda y mango
}

// ── Diseño propio: sellos arcanos, cuchillas con eco y cortes en X ──
function avenFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#c0aaff", t: "avenFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; c.shadowColor = "#9977ff"; c.shadowBlur = 8; fn(c, 1 - a, a); c.restore(); } }); }
// Destello arcano donde se clava una cuchilla
function avenChispa(x, y) {
  avenFx(x, y, 12, (c, k, a) => { c.strokeStyle = "rgba(216,204,255," + a + ")"; c.lineWidth = 1.8; c.lineCap = "round"; for (let i = 0; i < 6; i++) { const an = i * 1.0472 - 1.57, r0 = 3 + k * 5, r1 = r0 + 5 + k * 9; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .6); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .6); c.stroke(); } });
}
// Sello arcano (pentagrama) que gira bajo Aven y se expande con la Tormenta
function avenSello(p, R, frames) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#c0aaff", t: "avenSello", l: frames, ml: frames, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy + 12, r = R * Math.min(1, .25 + k * 1.4), rot = k * 3; c.save(); c.globalAlpha = 1; c.shadowColor = "#9977ff"; c.shadowBlur = 8;
    c.fillStyle = "rgba(136,102,255," + (.12 * a) + ")"; c.beginPath(); c.ellipse(x, y, r, r * .5, 0, 0, 6.283); c.fill();
    c.strokeStyle = "rgba(216,204,255," + (.9 * a) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r, r * .5, 0, 0, 6.283); c.stroke(); c.beginPath(); c.ellipse(x, y, r * .86, r * .43, 0, 0, 6.283); c.stroke();
    c.beginPath(); for (let i = 0; i <= 5; i++) { const an = rot + i * 2 * 6.283 / 5 - 1.57, px = x + Math.cos(an) * r * .86, py = y + Math.sin(an) * r * .43; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    for (let i = 0; i < 10; i++) { const an = -rot + i * .6283, r0 = r * .9, r1 = r * 1.04; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .5); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .5); c.stroke(); }
    c.restore();
  } });
}
// Corte en X sobre el rival alcanzado por el Enganche
function avenCorte(v) {
  avenFx(v.cx, v.cy, 14, (c, k, a) => { const x = v.cx, y = v.cy, L = 26 * Math.min(1, k * 4 + .2); c.lineCap = "round";
    for (const sg of [-1, 1]) { const g = c.createLinearGradient(x - L, y - sg * L, x + L, y + sg * L); g.addColorStop(0, "rgba(216,204,255,0)"); g.addColorStop(.5, "rgba(255,255,255," + a + ")"); g.addColorStop(1, "rgba(216,204,255,0)"); c.strokeStyle = g; c.lineWidth = 3.2 * a + .8; c.beginPath(); c.moveTo(x - L, y - sg * L); c.lineTo(x + L, y + sg * L); c.stroke(); } });
}
// Remolino de Atracción: líneas arcanas que convergen hacia Aven
function avenVortice(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#8866ff", t: "avenVortice", l: 26, ml: 26, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#8866ff"; c.shadowBlur = 8; c.lineCap = "round";
    for (let arm = 0; arm < 4; arm++) { c.strokeStyle = "rgba(216,204,255," + (.85 * a) + ")"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, an = arm * 1.5708 + u * 2.6 + k * 6, r = (14 + 46 * (1 - u)) * (1 - k * .7); i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * .8) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r * .8); } c.stroke(); }
    c.restore();
  } });
}

registrarPersonaje("aven", {
  nombre:    "Aven",
  categoria: "guerrero",
  alcance:   "medio",
  color:     "#c0aaff",
  icono:     "🐧",
  imagen:    "imagenes/aven.png",
  lore:      "Aprendió las artes oscuras de un antiguo hechicero. Mezcla filo y magia con una precisión quirúrgica que pocos pueden igualar.",

  stats: { vida: 65, resistencia: 40, ataque: 85, magia: 72 },

  arena: {
    hp: 245, spd: 3.1, hat: "#2a1a5a", body: "#110830",
    pills: [{ t: "Guerrero", c: "#6644cc" }, { t: "Cuchillas", c: "#442288" }],
    pasiva: "Filo vivo: su ataque normal lanza una cuchilla que se queda CLAVADA en el suelo donde golpea (máx. 10). Además genera una cuchilla giratoria cada 0,7 s (máx. 8) y cada una le da +4 % de daño.",

    ataque: {
      tipo: "rango", alcance: 180, cd: 32, dano: 7, vel: 13, r: 4, col: "#c0aaff", proy: "cuchilla", sfx: "hook",
      alDisparar(p, e, pr) {
        pr.dano = 7 * (1 + .04 * p.s.cuch);
        pr.alGolpear = () => { if (p.s.cuch < AVEN_MAX) p.s.cuch++; };
        pr.alFin = (b, motivo) => avenClavar(p, b.x, b.y, motivo === "golpe" || motivo === "base");   // al golpear (o al caer) la cuchilla queda clavada en el suelo
      },
    },

    iniciar(p) { p.s = { cuch: 3, t: 0, ang: 0 }; },
    tick(p) {
      p.s.ang += .07;
      if (++p.s.t >= 42) { p.s.t = 0; if (p.s.cuch < AVEN_MAX) p.s.cuch++; }
    },
    recurso(p) { return { pct: p.s.cuch / AVEN_MAX, txt: "🔪 " + p.s.cuch + "/" + AVEN_MAX + "   ⛏️ suelo " + avenSuelo(p).length, col: "#c0aaff" }; },

    skills: [
      { e: "🗡️", n: "Enganche", cd: 300, rango: 230, dano: 20, golpes: 1, col: "#c0aaff",
        desc: "Se lanza hacia el rival: si lo alcanza le hace daño y lo ralentiza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🗡️ ENGANCHE!", "#c0aaff"); sfx("hook");
          let golpeo = false;
          dash(p, { ang: a.ang, dist: Math.min(sk.rango, Math.max(70, a.d)), frames: 11,
            alFrame(pp) { addPt(pp.cx, pp.cy, "#c0aaff", 0, 0, 3, 14); if (!golpeo && !e.dead && dst(pp, e) < 42) { golpeo = true; avenCorte(e); dmgP(e, sk.dano, pp); estado(e, "slow", .7, 70); if (p.s.cuch < AVEN_MAX) p.s.cuch++; pp.imp = null; } } });
        } },
      { e: "🌀", n: "Atracción", cd: 330, rango: 0, dano: 9, golpes: 6, col: "#8866ff",
        desc: "Hace volar hacia él todas las cuchillas clavadas en el suelo: dañan al rival que atraviesen y cada una le devuelve una cuchilla giratoria.",
        usar(p, e, sk) {
          const suelo = avenSuelo(p);
          if (!suelo.length) { grito(p, "Sin cuchillas en el suelo", "#888"); return false; }
          grito(p, "🌀 ATRACCIÓN!", "#8866ff"); sfx("recall"); shk(3, 8); avenVortice(p);
          suelo.forEach((z, i) => {
            const x = z.x, y = z.y; z.t = 0; z.cuchilla = false;                      // la cuchilla sale del suelo
            for (let k = 0; k < 3; k++) addPt(x, y, "#d8ccff", (Math.random() - .5) * 2.5, -1 - Math.random() * 2, 2.5, 22);
            luego(i * 2, () => proyectil(p, { x, y, ang: Math.atan2(p.cy - y, p.cx - x), vel: 12.5, rango: 1400, dano: sk.dano, r: 6, col: "#c0aaff", tipo: "cuchilla", atraviesa: true, vuela: true,
              tick(pr) {
                const ang = Math.atan2(p.cy - pr.y, p.cx - pr.x); pr.vx = Math.cos(ang) * pr.vel; pr.vy = Math.sin(ang) * pr.vel;
                if (Math.hypot(p.cx - pr.x, p.cy - pr.y) < 18) { if (!p.dead && p.s.cuch < AVEN_MAX) p.s.cuch++; finProy(pr, "rango"); }
              } }), p);
          });
        } },
      { e: "💥", n: "Tormenta de Filos", cd: 1080, rango: 190, dano: 8, golpes: 4, col: "#ffffff",
        desc: "Tres oleadas de 10 cuchillas en todas direcciones; al caer quedan clavadas en el suelo para recogerlas con Atracción.",
        usar(p, e, sk) {
          grito(p, "💥 TORMENTA!", "#fff"); sfx("boom"); shk(5, 12); avenSello(p, sk.rango * .55, 44);
          for (let w = 0; w < 3; w++) luego(w * 14, () => {
            for (let i = 0; i < 10; i++) { const ang = (Math.PI * 2 / 10) * i + w * .35;
              proyectil(p, { x: p.cx + Math.cos(ang) * 22, y: p.cy + Math.sin(ang) * 22, ang, vel: 7, rango: sk.rango, dano: sk.dano, r: 5, col: "#c0aaff", tipo: "cuchilla",
                alFin: (b, motivo) => avenClavar(p, b.x, b.y, motivo === "golpe") }); }
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#8866ff",
      proy: {
        cuchilla(c, pr) {   // hoja con ecos de movimiento y filo blanco
          const ang = Math.atan2(pr.vy, pr.vx); for (let i = 3; i >= 1; i--) { c.save(); c.globalAlpha = .13 * (4 - i); c.translate(pr.x - Math.cos(ang) * i * 7, pr.y - Math.sin(ang) * i * 7); c.rotate(ang); c.fillStyle = "#9977ff"; c.beginPath(); c.moveTo(10, 0); c.lineTo(2, 3); c.lineTo(-10, 0); c.lineTo(2, -3); c.closePath(); c.fill(); c.restore(); }
          c.translate(pr.x, pr.y); c.rotate(ang); c.fillStyle = "#c0aaff"; c.shadowColor = "#9977ff"; c.shadowBlur = 9; c.beginPath(); c.moveTo(10, 0); c.lineTo(2, 3); c.lineTo(-10, 0); c.lineTo(2, -3); c.closePath(); c.fill();
          c.shadowBlur = 0; c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1; c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, 0); c.stroke();
        },
      },
      extra(c, p, x, y, s) { // cuchillas que giran
        const n = p.s.cuch; c.save(); c.strokeStyle = "rgba(192,170,255," + (.1 + .06 * Math.sin(frame * .1)) + ")"; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x + s / 2, y + s / 2, 27, 22, 0, 0, 6.283); c.stroke(); c.restore();   // órbita
        for (let i = 0; i < n; i++) { const a = p.s.ang + i * 6.283 / n, bx = x + s / 2 + Math.cos(a) * 27, by = y + s / 2 + Math.sin(a) * 22;
          c.save(); c.translate(bx, by); c.rotate(a * 2); c.fillStyle = "#c0aaff"; c.shadowColor = "#8866ff"; c.shadowBlur = 5; c.beginPath(); c.moveTo(0, -6); c.lineTo(1.5, -1.5); c.lineTo(6, 0); c.lineTo(1.5, 1.5); c.lineTo(0, 6); c.lineTo(-1.5, 1.5); c.lineTo(-6, 0); c.lineTo(-1.5, -1.5); c.closePath(); c.fill(); c.restore(); }
      },
    },
  },
});
