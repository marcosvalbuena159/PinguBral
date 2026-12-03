// ═══════════════════════════════════════════════════════
//  RONAN · tanque · alcance corto · meteoritos        (antes "Chili")
//  css asociado: css/personajes/ronan.css
// ═══════════════════════════════════════════════════════
const METEORITO_T = 36;   // frames que tarda en caer el meteorito (antes 55): más rápido = más difícil de esquivar

registrarPersonaje("ronan", {
  nombre:    "Ronan",
  categoria: "tanque",
  alcance:   "corto",
  color:     "#e8573a",
  icono:     "🐧",
  imagen:    "imagenes/ronan.png",
  lore:      "Domador de meteoritos. Nació bajo una lluvia de estrellas fugaces en las grietas volcánicas del Sur y desde entonces las rocas del cielo le obedecen.",

  stats: { vida: 88, resistencia: 80, ataque: 66, magia: 58 },

  arena: {
    hp: 250, spd: 2.7, hat: "#4a1608", body: "#240a04",
    pills: [{ t: "Tanque", c: "#cc4422" }, { t: "Meteoritos", c: "#883322" }],
    pasiva: "Impacto meteórico: su ataque normal es cuerpo a cuerpo; cada 3.er golpe a un rival suelta un fragmento que hace +60 % de daño.",

    ataque: {
      tipo: "melee", alcance: 56, cd: 42, dano: 11,
      alGolpear(p, e) {
        p.s.golpes = (p.s.golpes || 0) + 1;
        if (p.s.golpes % 3 === 0) { dmgP(e, 11 * .6, p); explosion(e.cx, e.cy, "#ff7a3c"); addFl(e.cx, e.cy - 16, "☄️ FRAGMENTO", "#ff7a3c"); }
      },
    },

    iniciar(p) { p.s = { golpes: 0 }; },

    skills: [
      { e: "💥", n: "Estallido Meteórico", cd: 300, rango: 105, dano: 30, golpes: 1, col: "#ff7a3c",
        desc: "Estalla como un meteorito a su alrededor: daño y empuje.",
        usar(p, e, sk) {
          grito(p, "💥 ESTALLIDO!", "#ff7a3c"); sfx("fire_exp"); anillo(p.cx, p.cy, sk.rango, "#ff7a3c", 16);
          luego(16, () => {
            explosion(p.cx, p.cy, "#ff7a3c"); addFx(p.cx, p.cy, "#ff7a3c", "shockwave"); shk(6, 14);
            if (areaDano(p, p.cx, p.cy, sk.rango, sk.dano)) empujar(enemigoDe(p), Math.atan2(enemigoDe(p).cy - p.cy, enemigoDe(p).cx - p.cx), 70, 8);
          }, p);
        } },
      { e: "☄️", n: "Dash Meteórico", cd: 360, rango: 200, dano: 18, golpes: 1, col: "#ffaa44",
        desc: "Se lanza como un meteoro: si choca con el rival le hace daño y lo empuja.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "☄️ DASH!", "#ffaa44"); sfx("hook");
          let golpeo = false;
          dash(p, { ang: a.ang, dist: Math.min(sk.rango, Math.max(60, a.d)), frames: 12,
            alFrame(pp) { addPt(pp.cx, pp.cy, "#ff7a3c", 0, 0, 4, 18); if (!golpeo && !e.dead && dst(pp, e) < 42) { golpeo = true; dmgP(e, sk.dano, pp); empujar(e, a.ang, 55, 7); estado(e, "slow", .7, 60); pp.imp = null; explosion(e.cx, e.cy, "#ffaa44"); } } });
        } },
      { e: "🌠", n: "Meteorito", cd: 1200, rango: 380, dano: 34, golpes: 1, col: "#e8573a",
        desc: "Invoca un meteorito que cae rápido: daño e inmoviliza. Deja un cráter que ralentiza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌠 METEORITO!", "#e8573a"); sfx("bomb");
          telegrafo(a.tx, a.ty, 75, METEORITO_T, "#e8573a", null, p); caida(a.tx, a.ty, "#ff7a3c", METEORITO_T, 20);
          luego(METEORITO_T, () => {
            explosion(a.tx, a.ty, "#ff7a3c"); addFx(a.tx, a.ty, "#ff7a3c", "shockwave"); shk(8, 18); sfx("boom");
            if (areaDano(p, a.tx, a.ty, 75, sk.dano)) { inmovilizar(enemigoDe(p), 90); addFl(a.tx, a.ty - 20, "🌠 INMOVILIZADO", "#ff7a3c"); }
            zona({ x: a.tx, y: a.ty, r: 52, t: 120, cada: 20, col: "#e8573a", dueno: p,
              alTick(z) { if (enRadio(enemigoDe(p), z.x, z.y, z.r)) estado(enemigoDe(p), "slow", .6, 30); } });
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ff5a2a",
      cuerpo(c, p, x, y, s) { // roca volcánica con grietas de lava
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 3, 1, x + s / 2, y + s / 2, s * .58); bg.addColorStop(0, "#4a2a1e"); bg.addColorStop(1, "#1c0b06");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .54, s * .57, 0, 0, 6.283); c.fill();
        c.shadowColor = "#ff5a2a"; c.shadowBlur = 10; c.strokeStyle = "#ff7a3c99"; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0;
        c.strokeStyle = "#ff7a3c88"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + s * .15, y + s * .5); c.lineTo(x + s * .3, y + s * .62); c.moveTo(x + s * .85, y + s * .45); c.lineTo(x + s * .7, y + s * .6); c.stroke(); return true;
      },
    },
  },
});
