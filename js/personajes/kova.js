// ═══════════════════════════════════════════════════════
//  KOVA · "la curandera" · soporte · alcance medio · luz y vida
//  css asociado: css/personajes/kova.css
//
//  Pasiva (ataque normal): orbes de luz. Cada 5 golpes que aciertan, Kova se cura.
//  Q  Drenaje Vital  → robo de vida (daña y se cura con parte del daño)
//  W  Égida Vital    → escudo + sus próximos 5 ataques normales pegan más fuerte
//  E  Renacer        → le devuelve el 85 % de la vida máxima a ella o a un aliado (KOVA_RENACER)
//
//  Nota sobre "aliado": hoy el modo es 1 vs 1, así que el único aliado es ella misma.
//  Cuando exista 2 vs 2 solo hay que añadir al compañero en la lista `aliados` de Renacer.
// ═══════════════════════════════════════════════════════
const KOVA_CURA_PASIVA = 14;   // vida que recupera cada 5 golpes
const KOVA_ROBO = 0.7;         // fracción del daño de Drenaje Vital que se convierte en vida
const KOVA_POT = 5;            // ataques normales potenciados por Égida Vital
const KOVA_POT_BONO = 1.6;     // el ataque potenciado hace ×1,6 de daño
const KOVA_RENACER = 0.85;     // fracción de la vida máxima que devuelve Renacer (antes 100 %)

registrarPersonaje("kova", {
  nombre:    "Kova",
  categoria: "soporte",
  alcance:   "medio",
  color:     "#c8f06a",
  icono:     "🐧",
  imagen:    "imagenes/kova.png",
  lore:      "La curandera de la colonia. Dicen que ningún pingüino ha caído mientras ella seguía en pie, y que su luz repara hasta lo que ya parecía perdido.",

  stats: { vida: 78, resistencia: 58, ataque: 34, magia: 82 },

  arena: {
    hp: 210, spd: 3.0, hat: "#2e4a0a", body: "#14240a",
    pills: [{ t: "Soporte", c: "#88bb33" }, { t: "Curandera", c: "#669922" }, { t: "A distancia", c: "#557722" }],
    pasiva: "Toque sanador: su ataque normal es un orbe de luz y cada 5 golpes que aciertan se cura " + KOVA_CURA_PASIVA + " de vida.",

    ataque: {
      tipo: "rango", alcance: 240, cd: 40, dano: 8, vel: 12, r: 4.5, col: "#d8f58a", proy: "orbe", sfx: "water_ray",
      alDisparar(p, e, pr) {
        if (p.s.pot > 0) {                                   // ataque potenciado por Égida Vital
          p.s.pot--; pr.dano = Math.round(pr.dano * KOVA_POT_BONO); pr.r += 2; pr.col = "#ffe066"; pr.tipo = "orbeOro";
        }
        pr.alFin = (q, motivo) => {                          // cuenta los golpes que aciertan (al rival o a la base)
          if (motivo !== "golpe" && motivo !== "base") return;
          if (++p.s.golpes >= 5) {
            p.s.golpes = 0;
            if (!p.dead) { curar(p, KOVA_CURA_PASIVA); anillo(p.cx, p.cy, 26, "#c8f06a", 16); sfx("buff"); }
          }
        };
      },
    },

    iniciar(p) { p.s = { golpes: 0, pot: 0, potT: 0 }; },
    tick(p) { if (p.s.pot > 0 && --p.s.potT <= 0) p.s.pot = 0; },
    recurso(p) { return { pct: p.s.golpes / 5, txt: "💚 " + p.s.golpes + "/5" + (p.s.pot > 0 ? "   ✨ x" + p.s.pot : ""), col: "#c8f06a" }; },

    skills: [
      { e: "🩸", n: "Drenaje Vital", cd: 420, rango: 360, dano: 22, golpes: 1, col: "#ff7a9a",
        desc: "Orbe que daña al rival y le roba vida: Kova recupera el 70 % del daño que hace.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🩸 DRENAJE!", "#ff7a9a"); sfx("pull");
          proyectil(p, { ang: a.ang, vel: 11, rango: sk.rango, dano: sk.dano, r: 6, col: "#ff7a9a", tipo: "drenaje",
            alGolpear(pr, en, d) {
              const c = curar(p, Math.round(d * KOVA_ROBO));
              for (let i = 0; i < 9; i++) addPt(en.cx, en.cy, "#ff7a9a", (p.cx - en.cx) / 14, (p.cy - en.cy) / 14, 3, 20);   // la vida "viaja" hacia ella
              if (c > 0) addFx(p.cx, p.cy, "#ff7a9a", "buff_ring");
            } });
        } },
      { e: "✨", n: "Égida Vital", cd: 600, rango: 0, dano: 0, golpes: 0, col: "#ffe066",
        desc: "Se da un escudo de 45 (4 s) y sus próximos 5 ataques normales hacen ×1,6 de daño (dura hasta 8 s).",
        usar(p, e, sk) {
          grito(p, "✨ ÉGIDA!", "#ffe066"); sfx("shield_on");
          darEscudo(p, 45, 240, 120); p.s.pot = KOVA_POT; p.s.potT = 480;
          addFx(p.cx, p.cy, "#ffe066", "buff_ring");
          for (let i = 0; i < 10; i++) addPt(p.cx, p.cy, "#ffe066", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 26);
        } },
      { e: "💖", n: "Renacer", cd: 4500, rango: 0, dano: 0, golpes: 0, col: "#ffe9a0",
        desc: "Tras un instante de concentración (0,6 s, queda quieta) devuelve el 85 % de la vida máxima a Kova o a un aliado y limpia ralentizaciones y daño por tiempo.",
        usar(p, e, sk) {
          const aliados = [p];     // 1 vs 1: el único aliado es ella. Con 2 vs 2 se añade aquí al compañero.
          const obj = aliados.reduce((m, a) => (a.hp / a.maxHp < m.hp / m.maxHp ? a : m));
          if (obj.dead || obj.hp >= obj.maxHp * .97) { grito(p, "Vida llena", "#999"); return false; }   // no gasta el enfriamiento
          grito(p, "💖 RENACER...", "#ffe9a0"); sfx("buff"); inmovilizar(p, 36);
          telegrafo(obj.cx, obj.cy, 46, 36, "#ffe9a0", () => {
            if (p.dead || obj.dead) return;
            curar(obj, Math.round(obj.maxHp * KOVA_RENACER)); obj.dots = []; delete obj.fx.slow; delete obj.fx.atk;
            addFx(obj.cx, obj.cy, "#ffe9a0", "explosion"); addFx(obj.cx, obj.cy, "#ffffff", "buff_ring"); sfx("respawn"); shk(4, 10);
            for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283; addPt(obj.cx + Math.cos(an) * 30, obj.cy + Math.sin(an) * 30, "#ffe9a0", -Math.cos(an) * 1.6, -Math.sin(an) * 1.6 - .5, 4, 40); }
            addFl(obj.cx, obj.cy - 28, "💖 RENACER " + Math.round(KOVA_RENACER * 100) + " %", "#ffe9a0");
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#8acc33",
      proy: {
        orbe(c, pr) { const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 4); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#d8f58a"); g.addColorStop(1, "rgba(200,240,106,0)"); c.fillStyle = g; c.shadowColor = "#c8f06a"; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill(); },
        orbeOro(c, pr) { const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 5); g.addColorStop(0, "#fff"); g.addColorStop(.45, "#ffe066"); g.addColorStop(1, "rgba(255,200,60,0)"); c.fillStyle = g; c.shadowColor = "#ffcc33"; c.shadowBlur = 16; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 4, 0, 6.283); c.fill(); },
        drenaje(c, pr) {
          c.strokeStyle = "rgba(255,110,150,.45)"; c.lineWidth = pr.r; c.lineCap = "round"; c.beginPath(); c.moveTo(pr.x - pr.vx * 2.4, pr.y - pr.vy * 2.4); c.lineTo(pr.x, pr.y); c.stroke();
          const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 3); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#ff7a9a"); g.addColorStop(1, "rgba(255,90,130,0)"); c.fillStyle = g; c.shadowColor = "#ff5a82"; c.shadowBlur = 12; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill();
        },
      },
      aura(c, p, x, y, s) {   // halo dorado mientras tiene ataques potenciados
        if (p.s.pot > 0) { c.strokeStyle = "rgba(255,224,102,.85)"; c.lineWidth = 2.5; c.shadowColor = "#ffe066"; c.shadowBlur = 14; c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2 + 10 + Math.sin(frame * .25) * 2, 0, 6.283); c.stroke(); c.shadowBlur = 0; }
      },
      extra(c, p, x, y, s) {   // cruz de curandera en el pecho
        const cx = x + s / 2, cy = y + s / 2 + 5; c.fillStyle = "#8acc33"; c.shadowColor = "#c8f06a"; c.shadowBlur = 4;
        c.fillRect(cx - 1.5, cy - 5, 3, 10); c.fillRect(cx - 5, cy - 1.5, 10, 3); c.shadowBlur = 0;
      },
    },
  },
});
