// ═══════════════════════════════════════════════════════
//  AERYN · soporte · alcance largo · arquera sanadora   (personaje NUEVO)
//  css asociado: css/personajes/aeryn.css
// ═══════════════════════════════════════════════════════
const AERYN_CURA_FLECHA = 3;   // vida que recupera por cada flecha de Flechas Vitales que acierta
const AERYN_CURA_RAFAGA = 3;   // vida por pulso de Ráfaga Reparadora (6 pulsos)
const AERYN_CURA_LLUVIA = 7;   // vida por pulso de Lluvia de Luz (8 pulsos)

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
            alGolpear(pr, en) { if (curar(p, AERYN_CURA_FLECHA) > 0) addPt(en.cx, en.cy, "#66dd88", (p.cx - en.cx) / 16, (p.cy - en.cy) / 16, 3, 18); } });
        } },
      { e: "💨", n: "Ráfaga Reparadora", cd: 420, rango: 360, dano: 4, golpes: 12, col: "#ffd0e0",
        desc: "Cuatro ráfagas de 3 flechas muy rápidas que siguen al rival. Mientras dispara se cura " + AERYN_CURA_RAFAGA + " cada 0,2 s (" + 6 * AERYN_CURA_RAFAGA + " en total).",
        usar(p, e, sk) {
          grito(p, "💨 RÁFAGA!", "#ffd0e0"); sfx("spear"); estado(p, "slow", .6, 30);
          zona({ x: p.cx, y: p.cy, r: 0, t: 72, cada: 12, sigue: true, dueno: p, alTick() { curar(p, AERYN_CURA_RAFAGA); addPt(p.cx, p.cy, "#66dd88", 0, -1.4, 2, 16); } });
          for (let b = 0; b < 4; b++) luego(b * 6, () => {
            const a = apuntar(p, e, sk.rango); sfx("spear");
            for (let i = -1; i <= 1; i++) proyectil(p, { ang: a.ang + i * .07, vel: 19, rango: sk.rango, dano: sk.dano, r: 3, col: "#ffd0e0", tipo: "flecha" });
          }, p);
        } },
      { e: "🌟", n: "Lluvia de Luz", cd: 1500, rango: 0, dano: 5, golpes: 8, col: "#ffe9a0",
        desc: "Dispara una flecha al cielo que cae y explota sobre ella (o sobre un aliado): deja 4 s una zona que cura " + AERYN_CURA_LLUVIA + " cada 0,5 s a quien esté dentro y daña " + 5 + " al rival que entre.",
        usar(p, e, sk) {
          const aliados = [p];     // 1 vs 1: el único aliado es ella. Con 2 vs 2 se elige aquí al compañero.
          const obj = aliados[0], x = obj.cx, y = obj.cy;
          grito(p, "🌟 LLUVIA DE LUZ!", "#ffe9a0"); sfx("thunder");
          telegrafo(x, y, 120, 34, "#ffe9a0", null, p); caida(x, y, "#ffe9a0", 34, 16);
          luego(34, () => {
            explosion(x, y, "#ffe9a0"); addFx(x, y, "#ffffff", "shockwave"); shk(4, 10); sfx("boom");
            zona({ x, y, r: 120, t: 240, cada: 30, col: "#ffe9a0", dueno: p,
              alTick(z) {
                aliados.forEach(al => { if (enRadio(al, z.x, z.y, z.r)) curar(al, AERYN_CURA_LLUVIA); });
                const en = enemigoDe(p); if (enRadio(en, z.x, z.y, z.r)) dmgP(en, sk.dano, p, { dot: true });
                for (let i = 0; i < 3; i++) addPt(z.x + (Math.random() - .5) * z.r * 1.7, z.y + (Math.random() - .5) * z.r * 1.7, "#ffe9a0", 0, 1.2, 3, 22);
              } });
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ff5d8f",
      proy: {
        flecha(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.strokeStyle = pr.col; c.lineWidth = 2; c.shadowColor = pr.col; c.shadowBlur = 6; c.beginPath(); c.moveTo(-9, 0); c.lineTo(7, 0); c.stroke(); c.fillStyle = pr.col; c.beginPath(); c.moveTo(11, 0); c.lineTo(5, -3); c.lineTo(5, 3); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-9, 0); c.lineTo(-12, -3); c.moveTo(-9, 0); c.lineTo(-12, 3); c.stroke(); },
        flechaE(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.strokeStyle = "#ffd0e0"; c.lineWidth = 3.5; c.shadowColor = "#ff5d8f"; c.shadowBlur = 16; c.beginPath(); c.moveTo(-16, 0); c.lineTo(10, 0); c.stroke(); c.fillStyle = "#ff5d8f"; c.beginPath(); c.moveTo(18, 0); c.lineTo(8, -6); c.lineTo(8, 6); c.closePath(); c.fill(); c.fillStyle = "#aee6ff"; c.beginPath(); c.arc(-14, 0, 3, 0, 6.283); c.fill(); },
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
