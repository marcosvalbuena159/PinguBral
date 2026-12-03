// ═══════════════════════════════════════════════════════
//  ESTEBAN · mago · alcance largo · rayos        (antes "Eléctrico")
//  css asociado: css/personajes/esteban.css
//  Recurso: cargas (0-5). Las gana con sus chispas y las gasta en la Descarga.
// ═══════════════════════════════════════════════════════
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
    pasiva: "Carga estática: cada chispa suya que acierta suma una carga (máx. 5; se pierden tras 5 s sin acertar). Las cargas potencian su Descarga.",

    ataque: {
      tipo: "rango", alcance: 300, cd: 40, dano: 10, vel: 13, r: 4, col: "#ffe844", proy: "chispa", sfx: "zap",
      alDisparar(p, e, pr) {
        pr.alGolpear = () => { p.s.cargas = Math.min(5, p.s.cargas + 1); p.s.dec = 300; addPt(p.cx, p.cy, "#ffe844", 0, -1, 2, 12); };
      },
    },

    iniciar(p) { p.s = { cargas: 0, dec: 0, forma: 0 }; },
    tick(p) { if (p.s.cargas > 0 && --p.s.dec <= 0) p.s.cargas = 0; if (p.s.forma > 0) p.s.forma--; },
    recurso(p) { return { pct: p.s.cargas / 5, txt: "⚡ " + p.s.cargas + "/5", col: "#ffe844" }; },

    skills: [
      { e: "⚡", n: "Descarga", cd: 270, rango: 430, dano: 30, golpes: 1, col: "#ffe844",
        desc: "Rayo que gasta todas las cargas: 20 de daño con 0-2, 32 con 3-4 y 50 con 5 (y lo inmoviliza).",
        usar(p, e, sk) {
          const c = p.s.cargas, d = c <= 2 ? 20 : c <= 4 ? 32 : 50, a = apuntar(p, e, sk.rango);
          grito(p, (c <= 2 ? "⚡" : c <= 4 ? "⚡⚡" : "⚡⚡⚡") + " " + d + (c >= 5 ? " RAÍZ!" : ""), "#ffe844"); sfx("zap");
          p.s.cargas = 0;
          proyectil(p, { ang: a.ang, vel: 15, rango: sk.rango, dano: d, r: 6, col: "#ffe844", tipo: "rayo",
            alGolpear(pr, en) { if (c >= 5) { inmovilizar(en, 70); addFl(en.cx, en.cy - 16, "⚡ PARALIZADO", "#ffe844"); } } });
        } },
      { e: "🔵", n: "Forma de Energía", cd: 420, rango: 0, dano: 0, golpes: 0, col: "#aaffff",
        desc: "1,5 s convertido en energía: escudo de 40, +40 % de velocidad y 1 carga.",
        usar(p, e, sk) {
          grito(p, "🔵 ESFERA!", "#aaffff"); sfx("zap"); p.s.forma = 90;
          darEscudo(p, 40, 90, 40); estado(p, "vel", 1.4, 90); p.s.cargas = Math.min(5, p.s.cargas + 1); p.s.dec = 300;
          addFx(p.cx, p.cy, "#aaffff", "buff_ring");
        } },
      { e: "🌩️", n: "Tormenta", cd: 1080, rango: 440, dano: 13, golpes: 3, col: "#ffff44",
        desc: "Tormenta en una zona: caen rayos al azar (se ven un instante antes).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌩️ TORMENTA!", "#ffff44"); sfx("thunder"); shk(4, 10);
          zona({ x: a.tx, y: a.ty, r: 130, t: 150, cada: 20, col: "#ffe844", dueno: p,
            alTick(z) {
              const en = enemigoDe(p), mira = !en.dead && enRadio(en, z.x, z.y, z.r) && (z.n = (z.n || 0) + 1) % 2 === 0;   // 1 de cada 2 rayos va hacia el rival
              const ang = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (mira ? 28 : z.r - 30), bx = (mira ? en.cx : z.x) + Math.cos(ang) * d, by = (mira ? en.cy : z.y) + Math.sin(ang) * d;
              telegrafo(bx, by, 36, 16, "#fff58a", () => {
                addFx(bx, by, "#ffe844", "lightning"); shk(2, 4); sfx("zap");
                if (areaDano(p, bx, by, 36, sk.dano)) { p.s.cargas = Math.min(5, p.s.cargas + 1); p.s.dec = 300; }
              }, p);
            } });
        } },
    ],

    dibujo: {
      ojo: "#ffcc00",
      proy: {
        chispa(c, pr) { c.fillStyle = "#ffe844"; c.shadowColor = "#ffff88"; c.shadowBlur = 12; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); },
        rayo(c, pr) { c.strokeStyle = "#fffbb0"; c.lineWidth = 3; c.shadowColor = "#ffe844"; c.shadowBlur = 14; c.beginPath(); const a = Math.atan2(pr.vy, pr.vx), ca = Math.cos(a), sa = Math.sin(a);
          c.moveTo(pr.x - ca * 14, pr.y - sa * 14); c.lineTo(pr.x - ca * 4 - sa * 5, pr.y - sa * 4 + ca * 5); c.lineTo(pr.x + ca * 3 + sa * 5, pr.y + sa * 3 - ca * 5); c.lineTo(pr.x + ca * 12, pr.y + sa * 12); c.stroke(); },
      },
      aura(c, p, x, y, s) { if (p.s.forma > 0) { c.shadowColor = p.color; c.shadowBlur = 24; c.strokeStyle = p.color + "aa"; c.lineWidth = 2.5; c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2 + 8, 0, 6.283); c.stroke(); c.shadowBlur = 0; } },
      extra(c, p, x, y, s) { for (let i = 0; i < p.s.cargas; i++) { const ang = (i / 5) * 6.283 - 1.57, cr = s / 2 + 7; c.fillStyle = "#ffe844"; c.shadowColor = "#ffe844"; c.shadowBlur = 5; c.beginPath(); c.arc(x + s / 2 + Math.cos(ang) * cr, y + s / 2 + Math.sin(ang) * cr, 2.5, 0, 6.283); c.fill(); } },
    },
  },
});
