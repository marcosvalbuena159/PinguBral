// ═══════════════════════════════════════════════════════
//  AERYN · soporte · alcance largo · arquera sanadora   (personaje NUEVO)
//  css asociado: css/personajes/aeryn.css
// ═══════════════════════════════════════════════════════
const AERYN_CURA_FLECHA = 3;   // vida que recupera por cada flecha de Flechas Vitales que acierta
const AERYN_CURA_RAFAGA = 3;   // vida por pulso de Ráfaga Reparadora (6 pulsos)
const AERYN_CURA_LLUVIA = 5;   // vida por pulso de Lluvia de Luz (8 pulsos)
const AERYN_LLUVIA_SLOW  = 0.8;    // ralentización del rival dentro de la Lluvia de Luz

// ── Diseño propio: luz dorada, plumas de flecha y brotes de curación (nada de aros genéricos) ──
const AER_ROSA = "#ff5d8f", AER_ORO = "#ffe9a0", AER_VERDE = "#66dd88";
function aerEstrella(c, x, y, r, rot, pts) { c.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = rot + i * Math.PI / pts, rr = i % 2 ? r * .42 : r; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
function aerCruz(c, x, y, r, col, al) { c.fillStyle = col; c.globalAlpha = al; c.beginPath(); c.rect(x - r * .32, y - r, r * .64, r * 2); c.rect(x - r, y - r * .32, r * 2, r * .64); c.fill(); c.globalAlpha = 1; }
// = explosion() sin el aro genérico: mismo consumo de aleatorios, así la simulación no cambia
function aerChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// Cruces verdes de curación que vuelan de la víctima a Aeryn
function aerCuraVuelo(v, p) {
  if (SIM) return;
  const x0 = v.cx, y0 = v.cy;
  effects.push({ x: x0, y: y0, col: AER_VERDE, t: "aerCura", l: 22, ml: 22, dib(c, ef, a) {
    const k = 1 - a; c.save(); c.globalAlpha = 1; c.shadowColor = AER_VERDE; c.shadowBlur = 8;
    for (let i = 0; i < 3; i++) { const u = Math.max(0, Math.min(1, k * 1.25 - i * .12)), x = x0 + (p.cx - x0) * u + Math.sin(u * 6 + i * 2) * 6, y = y0 + (p.cy - y0) * u - Math.sin(u * Math.PI) * 14; aerCruz(c, x, y, 4 - i * .6, i ? "#b8ffcf" : "#66dd88", a * 1.2); }
    c.restore();
  } });
}
// Flecha del cielo (Lluvia de Luz): lanza dorada con estela de luz que cae sobre el punto marcado
function aerFlechaCielo(x, y, frames) {
  if (SIM) return;
  effects.push({ x, y, col: AER_ORO, t: "aerCielo", l: frames, ml: frames, dib(c, ef, a) {
    const k = 1 - a, h = a * 230, tx = x + a * 40, ty = y - h; c.save(); c.globalAlpha = 1; c.shadowColor = AER_ORO; c.shadowBlur = 12;
    const g = c.createLinearGradient(tx, ty - 90, tx, ty); g.addColorStop(0, "rgba(255,233,160,0)"); g.addColorStop(1, "rgba(255,244,207,.75)"); c.fillStyle = g;
    c.beginPath(); c.moveTo(tx - 5, ty - 90 - 20); c.lineTo(tx + 5, ty - 90 - 20); c.lineTo(tx + 1.5, ty); c.lineTo(tx - 1.5, ty); c.closePath(); c.fill();
    c.fillStyle = "#fff4cf"; c.beginPath(); c.moveTo(x + 0 * k + a * 40 - 0, ty + 12); c.lineTo(tx - 6, ty - 4); c.lineTo(tx + 6, ty - 4); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,233,160," + (.3 + .3 * k) + ")"; c.beginPath(); c.ellipse(x, y, 16 * k + 4, 8 * k + 2, 0, 0, 6.283); c.fill();
    c.restore();
  } });
}
// Marcador de la Lluvia de Luz: sello solar al radio real que se va llenando
function aerSelloDib(c, z) {
  const k = 1 - z.t / (z.t0 || z.t || 1), R = z.r; c.globalAlpha = 1; c.shadowColor = AER_ORO; c.shadowBlur = 8;
  c.fillStyle = "rgba(255,233,160," + (.06 + .16 * k) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,233,160,.85)"; c.lineWidth = 2; c.setLineDash([9, 6]); c.lineDashOffset = -frame * .6; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke(); c.setLineDash([]);
  c.strokeStyle = "rgba(255,244,207," + (.4 + .5 * k) + ")"; c.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + frame * .01, r0 = R * (.25 + .2 * k), r1 = R * (.85 - .1 * Math.sin(i * 2 + frame * .1)); c.beginPath(); c.moveTo(z.x + Math.cos(a) * r0, z.y + Math.sin(a) * r0); c.lineTo(z.x + Math.cos(a) * r1, z.y + Math.sin(a) * r1); c.stroke(); }
  c.fillStyle = "rgba(255,244,207," + (.5 + .4 * k) + ")"; aerEstrella(c, z.x, z.y, 14 + 8 * k, frame * .03, 8); c.fill();
}
// Zona de la Lluvia de Luz: haces dorados que caen, destellos y cruces verdes que suben
function aerLluviaDib(c, z) {
  const R = z.r, f = Math.min(1, z.t / 40, (frame - (z.nace || frame)) / 14 + .15), t = frame * .05; c.globalAlpha = 1; c.shadowColor = AER_ORO; c.shadowBlur = 10;
  const g = c.createRadialGradient(z.x, z.y, 4, z.x, z.y, R); g.addColorStop(0, "rgba(255,244,207," + (.4 * f) + ")"); g.addColorStop(.7, "rgba(255,233,160," + (.2 * f) + ")"); g.addColorStop(1, "rgba(255,233,160," + (.05 * f) + ")");
  c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,233,160," + (.8 * f) + ")"; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  c.shadowBlur = 0; c.lineCap = "round";
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + (i % 3), rr = R * (.15 + ((i * 37) % 80) / 100), u = (t * (.5 + (i % 4) * .12) + i * .31) % 1, px = z.x + Math.cos(a) * rr, py = z.y + Math.sin(a) * rr * .75;
    c.strokeStyle = "rgba(255,244,207," + (.75 * f * (1 - u)) + ")"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px - 3, py - 40 + u * 40); c.lineTo(px, py - 8 + u * 40 - 40 + 8); c.stroke(); c.lineWidth = 0;
    c.fillStyle = "rgba(255,255,255," + (.8 * f * u) + ")"; c.beginPath(); c.arc(px, py - 40 + u * 40 + 2, 1.6, 0, 6.283); c.fill(); }
  for (let i = 0; i < 5; i++) { const a = i * 1.7 + 1, rr = R * (.2 + (i * 17 % 60) / 100), u = (t * .6 + i * .23) % 1; aerCruz(c, z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr * .75 - u * 18, 3, "#66dd88", f * (1 - u) * .9); }
}
// Viento reparador de la Ráfaga: espiral de plumas rosas y brotes verdes alrededor de Aeryn
function aerVientoDib(c, z) {
  const p = z.dueno; if (!p || p.dead) return; const k = Math.min(1, z.t / 20), t = frame * .22, x = p.cx, y = p.cy + 10;
  c.globalAlpha = 1; c.shadowColor = AER_ROSA; c.shadowBlur = 8; c.lineCap = "round";
  for (let arm = 0; arm < 2; arm++) { c.strokeStyle = arm ? "rgba(255,208,224," + (.8 * k) + ")" : "rgba(255,93,143," + (.7 * k) + ")"; c.lineWidth = 2.2; c.beginPath();
    for (let i = 0; i <= 14; i++) { const u = i / 14, an = arm * 3.14 + u * 4.6 + t; c.lineTo(x + Math.cos(an) * (26 - 10 * u), y - u * 36 + Math.sin(an) * (26 - 10 * u) * .38); } c.stroke(); }
  c.shadowBlur = 0;
  for (let i = 0; i < 4; i++) { const u = (t * .12 + i * .25) % 1, an = i * 1.57 + t * .6; aerCruz(c, x + Math.cos(an) * 20 * (1 - u * .4), y - u * 34 + Math.sin(an) * 7, 2.6, "#66dd88", k * (1 - u)); }
}

registrarPersonaje("aeryn", {
  nombre:    "Aeryn",
  categoria: "soporte",
  alcance:   "largo",
  color:     "#ff5d8f",
  icono:     "🐧",
  imagen:    "imagenes/aeryn.png",
  lore:      "Arquera de las llanuras heladas. Nunca falla dos veces el mismo tiro: si la flecha rebota, ya había calculado dónde.",

  stats: { vida: 64, resistencia: 44, ataque: 62, magia: 80 },

  arena: {
    hp: 235, spd: 3.1, hat: "#5a0f2a", body: "#2a0615",
    pills: [{ t: "Soporte", c: "#cc3366" }, { t: "Arquera", c: "#aa2a55" }, { t: "Largo alcance", c: "#882244" }],
    pasiva: "Ojo de halcón: su ataque normal dispara flechas a larga distancia; cada 3.ª flecha hace +60 % de daño y, si acierta, la cura 4 de vida.",

    ataque: {
      tipo: "rango", alcance: 330, cd: 34, dano: 7, vel: 16, r: 3.5, col: "#ffb0c8", proy: "flecha", sfx: "spear",
      alDisparar(p, e, pr) {
        p.s.n++;
        if (p.s.n % 3 === 0) { pr.dano = Math.round(pr.dano * 1.6); pr.col = "#ff5d8f"; pr.r = 4.5; pr.alGolpear = () => { curar(p, 4); }; }
      },
    },

    iniciar(p) { p.s = { n: 0 }; },

    skills: [
      { e: "🏹", n: "Flechas Vitales", cd: 360, rango: 380, dano: 6, golpes: 5, col: "#ff8fb3",
        desc: "Cinco flechas en abanico que rebotan una vez en un muro. Cada flecha que acierta al rival la cura " + AERYN_CURA_FLECHA + " de vida (hasta " + 5 * AERYN_CURA_FLECHA + ").",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🏹 FLECHAS VITALES!", "#ff8fb3"); sfx("spear");
          for (let i = 0; i < 5; i++) proyectil(p, { ang: a.ang + (i - 2) * .16, vel: 14, rango: sk.rango, dano: sk.dano, r: 4, col: "#ff8fb3", tipo: "flecha", rebotes: 1,
            alGolpear(pr, en) { if (curar(p, AERYN_CURA_FLECHA) > 0) { addPt(en.cx, en.cy, "#66dd88", (p.cx - en.cx) / 16, (p.cy - en.cy) / 16, 3, 18); aerCuraVuelo(en, p); } } });
        } },
      { e: "💨", n: "Ráfaga Reparadora", cd: 420, rango: 360, dano: 4, golpes: 12, col: "#ffd0e0",
        desc: "Cuatro ráfagas de 3 flechas muy rápidas que siguen al rival. Mientras dispara se cura " + AERYN_CURA_RAFAGA + " cada 0,2 s (" + 6 * AERYN_CURA_RAFAGA + " en total).",
        usar(p, e, sk) {
          grito(p, "💨 RÁFAGA!", "#ffd0e0"); sfx("spear"); estado(p, "slow", .6, 30);
          zona({ x: p.cx, y: p.cy, r: 0, t: 72, cada: 12, sigue: true, dueno: p, dib: SIM ? undefined : aerVientoDib, alTick() { curar(p, AERYN_CURA_RAFAGA); addPt(p.cx, p.cy, "#66dd88", 0, -1.4, 2, 16); } });
          for (let b = 0; b < 4; b++) luego(b * 6, () => {
            const a = apuntar(p, e, sk.rango); sfx("spear");
            for (let i = -1; i <= 1; i++) proyectil(p, { ang: a.ang + i * .07, vel: 19, rango: sk.rango, dano: sk.dano, r: 3, col: "#ffd0e0", tipo: "flecha" });
          }, p);
        } },
      { e: "🌟", n: "Lluvia de Luz", cd: 1800, rango: 0, dano: 5, golpes: 8, col: "#ffe9a0",
        desc: "Dispara una flecha al cielo que cae y explota sobre ella (o sobre un aliado): deja 4 s una zona que cura " + AERYN_CURA_LLUVIA + " cada 0,5 s a quien esté dentro; al rival que entre le daña " + 5 + " y lo RALENTIZA (×" + AERYN_LLUVIA_SLOW + ").",
        usar(p, e, sk) {
          const aliados = [p];     // 1 vs 1: el único aliado es ella. Con 2 vs 2 se elige aquí al compañero.
          const obj = aliados[0], x = obj.cx, y = obj.cy;
          grito(p, "🌟 LLUVIA DE LUZ!", "#ffe9a0"); sfx("thunder");
          const tz = telegrafo(x, y, 120, 34, "#ffe9a0", null, p); aerFlechaCielo(x, y, 34); if (!SIM) tz.dib = aerSelloDib;
          luego(34, () => {
            aerChispas(x, y, "#ffe9a0"); shk(4, 10); sfx("boom");
            if (!SIM) effects.push({ x, y, col: AER_ORO, t: "aerDestello", l: 26, ml: 26, dib(c, ef, a) { const k = 1 - a; c.globalAlpha = 1; c.shadowColor = AER_ORO; c.shadowBlur = 12;
              c.fillStyle = "rgba(255,255,255," + (.6 * Math.max(0, 1 - k * 3)) + ")"; c.beginPath(); c.arc(x, y, 120 * Math.min(1, k * 3), 0, 6.283); c.fill();
              c.strokeStyle = "rgba(255,244,207," + a + ")"; c.lineWidth = 3; c.lineCap = "round"; for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, r0 = 16 + k * 30, r1 = r0 + 22 + (i % 2) * 22; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .75); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .75); c.stroke(); }
              c.fillStyle = "rgba(255,244,207," + a + ")"; aerEstrella(c, x, y - k * 24, 18 * a + 4, k * 2, 4); c.fill(); } });
            zona({ x, y, r: 120, t: 240, cada: 30, col: "#ffe9a0", dueno: p, nace: frame, dib: SIM ? undefined : aerLluviaDib,
              alTick(z) {
                aliados.forEach(al => { if (enRadio(al, z.x, z.y, z.r)) curar(al, AERYN_CURA_LLUVIA); });
                enZona(p, z.x, z.y, z.r).forEach(en => { dmgP(en, sk.dano, p, { dot: true }); estado(en, "slow", AERYN_LLUVIA_SLOW, 40); });   // el rival que pisa la luz va más lento
                for (let i = 0; i < 3; i++) addPt(z.x + (Math.random() - .5) * z.r * 1.7, z.y + (Math.random() - .5) * z.r * 1.7, "#ffe9a0", 0, 1.2, 3, 22);
              } });
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ff5d8f",
      proy: {
        flecha(c, pr) {   // asta con punta de luz y plumas; la 3.ª flecha (más gruesa) deja una estela de corazones de luz
          const ang = Math.atan2(pr.vy, pr.vx), fuerte = pr.r > 4.2, grande = fuerte ? 1.35 : 1;
          if (fuerte) for (let i = 1; i <= 4; i++) { c.globalAlpha = .5 / i; c.fillStyle = "#ffd0e0"; c.beginPath(); c.arc(pr.x - Math.cos(ang) * i * 8, pr.y - Math.sin(ang) * i * 8 + Math.sin(frame * .3 + i) * 2, 2.8 - i * .4, 0, 6.283); c.fill(); } c.globalAlpha = 1;
          c.translate(pr.x, pr.y); c.rotate(ang); c.scale(grande, grande); c.strokeStyle = pr.col; c.lineWidth = 2; c.shadowColor = pr.col; c.shadowBlur = fuerte ? 12 : 6; c.lineCap = "round";
          c.beginPath(); c.moveTo(-9, 0); c.lineTo(7, 0); c.stroke();
          c.fillStyle = "#fff4f8"; c.beginPath(); c.moveTo(12, 0); c.lineTo(5, -3.4); c.lineTo(7, 0); c.lineTo(5, 3.4); c.closePath(); c.fill();
          c.fillStyle = pr.col; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-9, 0); c.lineTo(-14, sg * 4); c.lineTo(-8, sg * 1.2); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-6, 0); c.lineTo(-10.5, sg * 3.6); c.lineTo(-4.5, sg * 1); c.closePath(); c.fill(); }
        },
        flechaE(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.strokeStyle = "#ffd0e0"; c.lineWidth = 3.5; c.shadowColor = "#ff5d8f"; c.shadowBlur = 16; c.beginPath(); c.moveTo(-16, 0); c.lineTo(10, 0); c.stroke(); c.fillStyle = "#ff5d8f"; c.beginPath(); c.moveTo(18, 0); c.lineTo(8, -6); c.lineTo(8, 6); c.closePath(); c.fill(); c.fillStyle = "#aee6ff"; c.beginPath(); c.arc(-14, 0, 3, 0, 6.283); c.fill(); },
      },
      aura(c, p, x, y, s) {   // destellos dorados que titilan alrededor: la luz que cura
        c.save(); c.shadowColor = AER_ORO; c.shadowBlur = 6;
        for (let i = 0; i < 3; i++) { const an = frame * .03 + i * 2.094, tw = .5 + .5 * Math.sin(frame * .13 + i * 2); c.fillStyle = "rgba(255,244,207," + (.35 + .5 * tw) + ")"; aerEstrella(c, Math.cos(an) * 22, -2 + Math.sin(an) * 20, 1.6 + 1.6 * tw, an, 4); c.fill(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) { c.strokeStyle = "#ff5d8f"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + s * .62, y - s * .02); c.quadraticCurveTo(x + s * .95, y - s * .25, x + s * .85, y - s * .4); c.stroke(); },
      extra(c, p, x, y, s) { // arco
        const f = p.facing > 0 ? 1 : -1, bx = x + s / 2 + f * s * .52, by = y + s * .5, r = s * .32, ex = bx + f * r * Math.cos(1.2), ey = r * Math.sin(1.2);
        c.strokeStyle = "#ffb0c8"; c.lineWidth = 2; c.shadowColor = "#ff5d8f"; c.shadowBlur = 5; c.beginPath(); c.arc(bx, by, r, f > 0 ? -1.2 : Math.PI - 1.2, f > 0 ? 1.2 : Math.PI + 1.2); c.stroke();
        c.lineWidth = 1; c.strokeStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.moveTo(ex, by - ey); c.lineTo(ex, by + ey); c.stroke();
      },
    },
  },
});
