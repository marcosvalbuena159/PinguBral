// ═══════════════════════════════════════════════════════
//  KAEL · guerrero · alcance medio · lanza dorada        (antes "Guerrero")
//  css asociado: css/personajes/kael.css
// ═══════════════════════════════════════════════════════
registrarPersonaje("kael", {
  nombre:    "Kael",
  categoria: "guerrero",
  alcance:   "medio",
  color:     "#ffd080",
  icono:     "🐧",
  imagen:    "imagenes/kael.png",
  lore:      "(Pendiente) Guerrero de la lanza dorada: golpea rápido, golpea fuerte y se va antes de que el rival responda.",

  stats: { vida: 60, resistencia: 46, ataque: 92, magia: 20 },

  arena: {
    hp: 185, spd: 3.1, hat: "#2a1800", body: "#180e00",
    pills: [{ t: "Guerrero", c: "#cc9900" }, { t: "Lanza", c: "#aa7700" }],
    pasiva: "Lanza dorada: su ataque normal lanza una lanza a distancia media. Como buen guerrero, es de los que más daño hacen con el ataque normal.",

    ataque: { tipo: "rango", alcance: 185, cd: 37, dano: 10, vel: 14, r: 4, col: "#ffd080", proy: "lanza", sfx: "spear" },

    skills: [
      { e: "🏹", n: "Lanza Rápida", cd: 330, rango: 330, dano: 18, golpes: 1, col: "#ffd080",
        desc: "Lanza una lanza potente y durante 3 s ataca un 40 % más rápido.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🏹 ¡LANZA!", "#ffd080"); sfx("spear");
          proyectil(p, { ang: a.ang, vel: 15, rango: sk.rango, dano: sk.dano, r: 5, col: "#ffd080", tipo: "lanza" });
          estado(p, "atk", 1.4, 180); p.atkT = Math.min(p.atkT, 10);
        } },
      { e: "🛡️", n: "Postura de Combate", cd: 480, rango: 0, dano: 0, golpes: 0, col: "#ffcc44",
        desc: "3 s: escudo de 50 y +30 % de velocidad.",
        usar(p, e, sk) { grito(p, "🛡️ POSTURA!", "#ffcc44"); sfx("shield_on"); darEscudo(p, 50, 180, 50); estado(p, "vel", 1.3, 180); addFx(p.cx, p.cy, "#ffd080", "buff_ring"); } },
      { e: "💥", n: "Salto Lanza", cd: 1020, rango: 280, dano: 25, golpes: 1, col: "#ff8822",
        desc: "Salta al punto marcado: daño e inmoviliza al rival 1,7 s.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💥 SALTO LANZA!", "#ff8822"); sfx("boom");
          saltar(p, a.tx, a.ty, { frames: 32, altura: 90, alAterrizar(pp) {
            addFx(pp.cx, pp.cy, "#ffd080", "shockwave"); for (let i = 0; i < 16; i++) addPt(pp.cx, pp.cy, "#ffd080", (Math.random() - .5) * 7, (Math.random() - .5) * 7, 5, 36);
            if (areaDano(p, pp.cx, pp.cy, 90, sk.dano)) { inmovilizar(enemigoDe(p), 100); addFl(enemigoDe(p).cx, enemigoDe(p).cy - 16, "🏹 INMOVILIZADO", "#ffd080"); }
          } });
        } },
    ],

    dibujo: {
      ojo: "#ffd080",
      proy: {
        lanza(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.fillStyle = "#ffd080"; c.shadowColor = "#ffaa22"; c.shadowBlur = 8; c.beginPath(); c.moveTo(14, 0); c.lineTo(4, 3); c.lineTo(-10, 0); c.lineTo(4, -3); c.closePath(); c.fill(); c.strokeStyle = "#aa8820"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-18, 0); c.stroke(); },
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 4, 1, x + s / 2, y + s / 2, s / 2); bg.addColorStop(0, "#3a2800"); bg.addColorStop(1, "#180e00");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.fill();
        c.shadowColor = "#ffd080"; c.shadowBlur = 10; c.strokeStyle = "#ffd08099"; c.lineWidth = 1.8; c.stroke(); c.shadowBlur = 0;
        c.fillStyle = "rgba(200,140,10,.4)"; c.beginPath(); c.ellipse(x + s / 2 - (p.facing > 0 ? 4 : -4), y + s / 2 + 4, s * .3, s * .45, .2 * p.facing, 0, 6.283); c.fill(); // capa
        return true;
      },
      sombrero(c, p, x, y, s) { c.fillStyle = "#ffd080"; for (let i = 0; i < 3; i++) c.fillRect(x + s * .26 + i * (s * .24), y - s * .18, s * .12, s * .14); },
      extra(c, p, x, y, s) { const f = p.facing > 0 ? 1 : -1; c.strokeStyle = "#ffd080"; c.lineWidth = 2.5; c.shadowColor = "#ffaa22"; c.shadowBlur = 6; c.beginPath(); c.moveTo(x + s / 2 + f * s * .4, y + s * .08); c.lineTo(x + s / 2 + f * s * .7, y + s * .9); c.stroke(); c.fillStyle = "#ffee88"; c.beginPath(); c.moveTo(x + s / 2 + f * s * .4, y + s * .02); c.lineTo(x + s / 2 + f * s * .46, y + s * .14); c.lineTo(x + s / 2 + f * s * .34, y + s * .14); c.closePath(); c.fill(); },
    },
  },
});
