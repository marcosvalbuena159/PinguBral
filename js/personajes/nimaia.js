// ═══════════════════════════════════════════════════════
//  NIMAIA · mago · alcance medio · tierra y naturaleza        (antes "Naturaleza")
//  css asociado: css/personajes/nimaia.css
//  Ya NO controla el aire: solo tierra y naturaleza.
// ═══════════════════════════════════════════════════════
registrarPersonaje("nimaia", {
  nombre:    "Nimaia",
  categoria: "mago",
  alcance:   "medio",
  color:     "#66dd44",
  icono:     "🐧",
  imagen:    "imagenes/nimaia.png",
  lore:      "Guardiana del último bosque verde del Ártico. Su magia es anterior incluso a los pingüinos: la tierra se mueve y las raíces despiertan cuando ella lo pide.",

  stats: { vida: 66, resistencia: 60, ataque: 55, magia: 88 },

  arena: {
    hp: 201, spd: 3, hat: "#1a3a0a", body: "#0a1e04",
    pills: [{ t: "Mago", c: "#338822" }, { t: "Tierra", c: "#8a6020" }, { t: "Naturaleza", c: "#44aa22" }],
    pasiva: "Espinas venenosas: su ataque normal lanza una espina que envenena (daño por tiempo, no se acumula).",

    ataque: {
      tipo: "rango", alcance: 210, cd: 36, dano: 8, vel: 12, r: 4, col: "#88dd44", proy: "espina", sfx: "pull",
      alDisparar(p, e, pr) { pr.alGolpear = (pp, en) => dot(en, p, { tag: "veneno", dano: 2, cada: 20, dur: 100, col: "#66dd44" }); },
    },

    skills: [
      { e: "🪨", n: "Terremoto", cd: 330, rango: 220, dano: 30, golpes: 1, col: "#aa8844",
        desc: "La tierra se levanta en el punto marcado: daño, aturde un instante y lanza al rival hacia atrás.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🪨 TERREMOTO!", "#aa8844"); sfx("quake");
          telegrafo(a.tx, a.ty, 100, 20, "#aa8844", () => {
            addFx(a.tx, a.ty, "#aa8844", "quake"); shk(5, 12); for (let i = 0; i < 14; i++) addPt(a.tx + (Math.random() - .5) * 80, a.ty, "#8a6020", (Math.random() - .5) * 5, -Math.random() * 4, 4, 30);
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 100, sk.dano)) { inmovilizar(en, 40); empujar(en, Math.atan2(en.cy - a.ty, en.cx - a.tx), 70, 8); addFl(en.cx, en.cy - 16, "🪨 LANZADO!", "#aa8844"); }
          }, p);
        } },
      { e: "🌿", n: "Enredadera", cd: 420, rango: 380, dano: 16, golpes: 1, col: "#44cc22",
        desc: "Una enredadera que inmoviliza al rival 2 s y lo envenena.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌿 ENREDADERA!", "#44cc22"); sfx("pull");
          proyectil(p, { ang: a.ang, vel: 10, rango: sk.rango, dano: sk.dano, r: 8, col: "#44cc22", tipo: "vid",
            alGolpear(pr, en) { inmovilizar(en, 120); dot(en, p, { tag: "veneno", dano: 2, cada: 20, dur: 100, col: "#66dd44" }); addFl(en.cx, en.cy - 16, "🌿 ATRAPADO", "#44cc22"); } });
        } },
      { e: "🌳", n: "Bosque Espinoso", cd: 960, rango: 115, dano: 7, golpes: 6, col: "#88ff44",
        desc: "3,5 s: raíces y espinas alrededor de ella; dañan y ralentizan al rival y la curan.",
        usar(p, e, sk) {
          grito(p, "🌳 BOSQUE!", "#88ff44"); sfx("buff"); shk(3, 8);
          zona({ x: p.cx, y: p.cy, r: sk.rango, t: 210, cada: 20, sigue: true, dueno: p, col: "#66dd44",
            alTick(z) { const en = enemigoDe(p); if (enRadio(en, z.x, z.y, z.r)) { dmgP(en, sk.dano, p, { dot: true }); estado(en, "slow", .5, 30); } curar(p, 5); addPt(z.x + (Math.random() - .5) * z.r * 1.6, z.y + (Math.random() - .5) * z.r * 1.6, "#66dd44", 0, -1, 3, 18); } });
        } },
    ],

    dibujo: {
      ojo: "#88ff44",
      proy: {
        espina(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.fillStyle = "#88dd44"; c.shadowColor = "#66dd44"; c.shadowBlur = 8; c.beginPath(); c.moveTo(9, 0); c.lineTo(-5, 3); c.lineTo(-5, -3); c.closePath(); c.fill(); },
        vid(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.strokeStyle = "#44cc22"; c.lineWidth = 4; c.shadowColor = "#66dd44"; c.shadowBlur = 8; c.beginPath(); c.moveTo(-8, 0); c.bezierCurveTo(-4, -5, 4, 5, 8, 0); c.stroke(); c.strokeStyle = "#88ff44"; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, 0); c.bezierCurveTo(-2, -4, 2, 4, 6, 0); c.stroke(); },
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 4, 1, x + s / 2, y + s / 2, s * .52); bg.addColorStop(0, "#0e2808"); bg.addColorStop(1, "#0a1e04");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .48, s * .56, 0, 0, 6.283); c.fill();
        c.shadowColor = "#66dd44"; c.shadowBlur = 10; c.strokeStyle = "#66dd4488"; c.lineWidth = 1.6; c.stroke(); c.shadowBlur = 0;
        c.fillStyle = "rgba(80,200,40,.3)"; c.beginPath(); c.ellipse(x + s * .18, y + s * .28, 5, 9, .4, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(x + s * .82, y + s * .28, 5, 9, -.4, 0, 6.283); c.fill(); return true;
      },
    },
  },
});
