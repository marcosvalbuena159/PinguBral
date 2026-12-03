// ═══════════════════════════════════════════════════════
//  ALEC · tanque · alcance corto · fuerza bruta        (antes "Fortachón")
//  css asociado: css/personajes/alec.css
// ═══════════════════════════════════════════════════════
registrarPersonaje("alec", {
  nombre:    "Alec",
  categoria: "tanque",
  alcance:   "corto",
  color:     "#e8a020",
  icono:     "🐧",
  imagen:    "imagenes/alec.png",
  lore:      "Entrenó décadas bajo las cascadas de krill de las Islas Meridionales. Su fuerza bruta puede partir icebergs de un golpe.",

  stats: { vida: 93, resistencia: 75, ataque: 92, magia: 20 },

  arena: {
    hp: 325, spd: 2.4, hat: "#3a2000", body: "#1a0e00",
    pills: [{ t: "Tanque++", c: "#996600" }, { t: "Cuerpo a cuerpo", c: "#664400" }],
    pasiva: "Pisotón: su ataque normal es cuerpo a cuerpo y sacude el suelo con cada golpe.",

    ataque: {
      tipo: "melee", alcance: 54, cd: 38, dano: 11,
      alGolpear(p, e) { addFx(p.cx, p.cy + CS * .5, "#e8a020", "quake"); shk(1, 3); },
    },

    iniciar(p) { p.s = { bestia: 0 }; },
    tick(p) { if (p.s.bestia > 0) p.s.bestia--; },

    skills: [
      { e: "💪", n: "Modo Bestia", cd: 840, rango: 0, dano: 0, golpes: 0, col: "#e8a020",
        desc: "3 s: +35 % de daño, +10 % de velocidad y un escudo de 60.",
        usar(p, e, sk) {
          grito(p, "💪 MODO BESTIA!", "#e8a020"); sfx("buff"); p.s.bestia = 180;
          estado(p, "dmg", 1.35, 180); estado(p, "vel", 1.1, 180); darEscudo(p, 60, 180, 60);
          addFx(p.cx, p.cy, "#e8a020", "buff_ring"); for (let i = 0; i < 10; i++) addPt(p.cx, p.cy, "#ffcc44", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 4, 35);
        } },
      { e: "🪝", n: "Agarre", cd: 420, rango: 260, dano: 16, golpes: 1, col: "#cc8800",
        desc: "Lanza una cadena: si acierta, arrastra al rival hasta él, le hace daño y lo inmoviliza 1 s.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🪝 AGARRE!", "#cc8800"); sfx("pull");
          proyectil(p, { ang: a.ang, vel: 14, rango: sk.rango, dano: sk.dano, r: 8, col: "#cc8800", tipo: "cadena",
            alGolpear(pr, en) {
              const d = dst(p, en), ang = Math.atan2(p.cy - en.cy, p.cx - en.cx);
              empujar(en, ang, Math.max(0, d - 50), 10, () => { inmovilizar(en, 60); addFl(en.cx, en.cy - 16, "🪝 ATRAPADO", "#cc8800"); });
            } });
        } },
      { e: "💥", n: "Salto Brutal", cd: 1080, rango: 300, dano: 38, golpes: 1, col: "#ff6600",
        desc: "Salta hasta el punto marcado y aterriza con un impacto: daño y ralentiza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💥 SALTO BRUTAL!", "#ff6600"); sfx("boom");
          saltar(p, a.tx, a.ty, { frames: 36, altura: 100, alAterrizar(pp) {
            addFx(pp.cx, pp.cy, "#ff6600", "shockwave"); for (let i = 0; i < 18; i++) addPt(pp.cx, pp.cy, "#ff8844", (Math.random() - .5) * 7, (Math.random() - .5) * 7, 5, 40); shk(9, 22);
            if (areaDano(p, pp.cx, pp.cy, 105, sk.dano)) { estado(enemigoDe(p), "slow", .6, 90); addFl(enemigoDe(p).cx, enemigoDe(p).cy - 16, "💥 IMPACTO!", "#ff6600"); }
          } });
        } },
    ],

    dibujo: {
      ojo: "#111",
      proy: {
        cadena(c, pr) { const o = pr.owner; c.strokeStyle = "#aa7700"; c.lineWidth = 2.5; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(o.cx, o.cy); c.lineTo(pr.x, pr.y); c.stroke(); c.setLineDash([]); c.fillStyle = "#e8a020"; c.shadowColor = "#cc8800"; c.shadowBlur = 8; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); },
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 3, 1, x + s / 2, y + s / 2, s * .58); bg.addColorStop(0, "#3a2800"); bg.addColorStop(1, "#1a0e00");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .55, s * .58, 0, 0, 6.283); c.fill();
        c.shadowColor = p.color; c.shadowBlur = p.s.bestia > 0 ? 18 : 11; c.strokeStyle = p.color + "99"; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0; return true;
      },
      sombrero(c, p, x, y, s) { c.fillStyle = "#e8a020"; c.beginPath(); c.ellipse(x + s / 2, y - s * .06, s * .2, s * .07, 0, 0, 6.283); c.fill(); for (let i = 0; i < 3; i++) c.fillRect(x + s * .34 + i * (s * .16), y - s * .16, s * .08, s * .12); },
      extra(c, p, x, y, s) { c.fillStyle = "#3a2800"; c.beginPath(); c.ellipse(x + s * .1, y + s * .54, 6, 10, .47, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(x + s * .9, y + s * .54, 6, 10, -.47, 0, 6.283); c.fill(); c.fillStyle = "#e8a020"; c.beginPath(); c.arc(x + (p.facing > 0 ? s * .96 : s * .04), y + s * .58, 5, 0, 6.283); c.fill(); },
    },
  },
});
