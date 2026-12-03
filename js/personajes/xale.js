// ═══════════════════════════════════════════════════════
//  XALE · soporte · alcance medio · campos de fuerza        (antes "Campos de Fuerza")
//  css asociado: css/personajes/xale.css
//  Sus escudos ahora son REALES: absorben daño antes de la vida.
// ═══════════════════════════════════════════════════════
registrarPersonaje("xale", {
  nombre:    "Xale",
  categoria: "soporte",
  alcance:   "medio",
  color:     "#a078ff",
  icono:     "🐧",
  imagen:    "imagenes/xale.png",
  lore:      "Científico y mago. Protege con tecnología de escudos energéticos mientras castiga a sus enemigos con precisión.",

  stats: { vida: 68, resistencia: 70, ataque: 45, magia: 85 },

  arena: {
    hp: 225, spd: 2.9, hat: "#1e0a4a", body: "#100520",
    pills: [{ t: "Soporte", c: "#9966ff" }, { t: "Escudos", c: "#7a44cc" }, { t: "Mago", c: "#5522aa" }],
    pasiva: "Campo propio: genera 20 de escudo cada 4 s (hasta 60). Su ataque normal es un pulso de energía.",

    ataque: { tipo: "rango", alcance: 190, cd: 42, dano: 7, vel: 11, r: 5, col: "#c0a0ff", proy: "pulso", sfx: "ice" },

    iniciar(p) { p.s = { reg: 0 }; },
    tick(p) {
      if (++p.s.reg >= 240) { p.s.reg = 0; if (p.escudo < 60) { darEscudo(p, 20, 0, 60); addFl(p.cx, p.cy - 20, "🔮 +20", "#a078ff"); anillo(p.cx, p.cy, 24, "#a078ff", 14); } }
    },
    recurso(p) { return { pct: Math.min(1, p.escudo / 60), txt: "🔮 " + Math.round(p.escudo), col: "#a078ff" }; },

    skills: [
      { e: "🔮", n: "Campo Curvo", cd: 330, rango: 380, dano: 13, golpes: 2, col: "#c0a0ff",
        desc: "Tres proyectiles que salen abiertos y se curvan hacia el rival.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🔮 ¡CAMPO CURVO!", "#c0a0ff"); sfx("ice");
          for (let j = 0; j < 3; j++) {
            let h = a.ang + (j - 1) * .5;     // sale abierto y se va curvando hacia el rival
            proyectil(p, { ang: h, vel: 10, rango: sk.rango, dano: sk.dano, r: 6, col: "#c0a0ff", tipo: "pulso",
              tick(pr) {
                const en = enemigoDe(p), mx = (!en.dead && !hidden(en, p)) ? en.cx : a.tx, my = (!en.dead && !hidden(en, p)) ? en.cy : a.ty;
                if (Math.hypot(mx - pr.x, my - pr.y) > 30) { let dd = Math.atan2(my - pr.y, mx - pr.x) - h; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); h += dd * .09; }
                pr.vx = Math.cos(h) * pr.vel; pr.vy = Math.sin(h) * pr.vel;
              } });
          }
        } },
      { e: "💜", n: "Compresión", cd: 420, rango: 300, dano: 18, golpes: 1, col: "#dd88ff",
        desc: "Marca un punto: tras un instante comprime lo que haya dentro (daño, inmoviliza 1 s y sigue dañando).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💜 COMPRESIÓN!", "#dd88ff"); sfx("pull");
          telegrafo(a.tx, a.ty, 65, 28, "#dd88ff", () => {
            addFx(a.tx, a.ty, "#dd88ff", "buff_ring"); shk(4, 9); sfx("pull");
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 65, sk.dano)) { inmovilizar(en, 60); dot(en, p, { tag: "compresion", dano: 4, cada: 20, dur: 100, col: "#aa44ff" }); addFl(en.cx, en.cy - 16, "💜 APLASTADO", "#dd88ff"); }
          }, p);
        } },
      { e: "🛡️", n: "Campo Masivo", cd: 960, rango: 95, dano: 18, golpes: 1, col: "#ffffff",
        desc: "Gran escudo de 70 (4 s), cura 45 de vida y repele al rival cercano.",
        usar(p, e, sk) {
          grito(p, "🛡️ CAMPO MASIVO!", "#fff"); sfx("buff"); shk(5, 12);
          darEscudo(p, 70, 240, 130); curar(p, 45);
          addFx(p.cx, p.cy, "#a078ff", "explosion"); addFx(p.cx, p.cy, "#ffffff", "buff_ring");
          for (let i = 0; i < 20; i++) { const an = i / 20 * 6.283, r = 40 + Math.random() * 40; addPt(p.cx + Math.cos(an) * r, p.cy + Math.sin(an) * r, "#a078ff", Math.cos(an) * 2, Math.sin(an) * 2, 4, 45); }
          const en = enemigoDe(p);
          if (areaDano(p, p.cx, p.cy, sk.rango, sk.dano)) empujar(en, Math.atan2(en.cy - p.cy, en.cx - p.cx), 60, 8);
        } },
    ],

    dibujo: {
      ojo: "#c0a0ff",
      proy: {
        pulso(c, pr) { const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 3); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#c0a0ff"); g.addColorStop(1, "rgba(160,120,255,0)"); c.fillStyle = g; c.shadowColor = "#a078ff"; c.shadowBlur = 11; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill(); },
      },
    },
  },
});
