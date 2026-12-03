// ═══════════════════════════════════════════════════════
//  FER · mago · alcance medio · agua y fuego        (antes "Elemental")
//  css asociado: css/personajes/fer.css
//  Solo controla AGUA y FUEGO (ya no hielo). Su truco: lo MOJADO + fuego = VAPOR
//  (daño extra). El agua moja, el fuego quema, y juntos hacen vapor.
// ═══════════════════════════════════════════════════════
const FER_VAPOR = 1.4;        // multiplicador de daño del fuego contra alguien mojado

// Si el rival está mojado, el fuego lo evapora: daño extra y se le quita lo mojado
function ferVapor(p, e, base) {
  if (e.mojado <= 0) return false;
  e.mojado = 0; dmgP(e, base * (FER_VAPOR - 1), p); addFl(e.cx, e.cy - 18, "♨️ VAPOR!", "#ffd0a0"); explosion(e.cx, e.cy, "#ffd0a0"); return true;
}

registrarPersonaje("fer", {
  nombre:    "Fer",
  categoria: "mago",
  alcance:   "medio",
  color:     "#ff7730",
  icono:     "🐧",
  imagen:    "imagenes/fer.png",
  lore:      "Nació entre un volcán y un glaciar derretido, y nunca eligió bando: el agua y el fuego le obedecen por igual. Cuando se encuentran, el vapor decide la batalla.",

  stats: { vida: 66, resistencia: 48, ataque: 76, magia: 92 },

  arena: {
    hp: 215, spd: 3, hat: "#4a2000", body: "#001028",
    pills: [{ t: "Mago", c: "#cc5500" }, { t: "Agua y fuego", c: "#006688" }],
    pasiva: "Doble elemento: su ataque normal alterna fuego (quema) y agua (moja y ralentiza). Fuego sobre un rival mojado = VAPOR: +40 % de daño.",

    ataque: {
      tipo: "rango", alcance: 230, cd: 38, dano: 9, vel: 11, r: 5, proy: "agua", sfx: "ice",
      alDisparar(p, e, pr) {
        p.s.alt = !p.s.alt;
        if (p.s.alt) { pr.tipo = "fuego"; pr.col = "#ff7730"; pr.dano = 10;
          pr.alGolpear = (pp, en) => { if (!ferVapor(p, en, 11)) dot(en, p, { tag: "quema", dano: 2, cada: 20, dur: 80, col: "#ff7730" }); }; }
        else { pr.tipo = "agua"; pr.col = "#44aaff"; pr.dano = 7;
          pr.alGolpear = (pp, en) => { en.mojado = 150; estado(en, "slow", .8, 60); }; }
      },
    },

    iniciar(p) { p.s = { alt: false }; },

    skills: [
      { e: "🔥", n: "Explosión Ígnea", cd: 300, rango: 230, dano: 22, golpes: 1, col: "#ff6622",
        desc: "Explosión de fuego en un punto: quema. Si el rival está mojado, hace vapor (+40 %).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🔥 EXPLOSIÓN!", "#ff6622"); sfx("fire_exp");
          telegrafo(a.tx, a.ty, 90, 18, "#ff6622", () => {
            explosion(a.tx, a.ty, "#ff8844"); addFx(a.tx, a.ty, "#ff6622", "explosion"); shk(4, 9);
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 90, sk.dano) && !ferVapor(p, en, sk.dano)) dot(en, p, { tag: "quema", dano: 3, cada: 20, dur: 100, col: "#ff7730" });
          }, p);
        } },
      { e: "💧", n: "Rayo de Agua", cd: 420, rango: 240, dano: 4, golpes: 7, col: "#44aaff",
        desc: "Chorro de agua durante 1,7 s que sigue al rival: lo moja y lo ralentiza.",
        usar(p, e, sk) {
          grito(p, "💧 RAYO!", "#44aaff"); sfx("water_ray"); estado(p, "slow", .7, 100);
          zona({ x: p.cx, y: p.cy, r: 0, t: 100, cada: 10, dueno: p, fin: null,
            alTick(z) {
              const a = apuntar(p, enemigoDe(p), sk.rango); z.fin = { x: a.tx, y: a.ty }; const en = enemigoDe(p);
              if (!en.dead && distSeg(en.cx, en.cy, p.cx, p.cy, a.tx, a.ty) < 22) { if (dmgP(en, sk.dano, p, { dot: true })) { en.mojado = 150; estado(en, "slow", .65, 30); addPt(en.cx, en.cy, "#44aaff", 0, -1, 2, 14); } }
            },
            dib(c, z) { const a = apuntar(p, enemigoDe(p), sk.rango), f = z.fin || { x: a.tx, y: a.ty };
              c.strokeStyle = "#44aaff"; c.lineWidth = 5; c.shadowColor = "#88ccff"; c.shadowBlur = 11; c.globalAlpha = .72; c.beginPath(); c.moveTo(p.cx, p.cy); c.lineTo(a.tx, a.ty); c.stroke();
              c.strokeStyle = "#aaeeff"; c.lineWidth = 2; c.globalAlpha = .9; c.beginPath(); c.moveTo(p.cx, p.cy); c.lineTo(a.tx, a.ty); c.stroke(); } });
        } },
      { e: "♨️", n: "Géiser de Vapor", cd: 1080, rango: 360, dano: 38, golpes: 1, col: "#ffd0a0",
        desc: "Erupción de vapor: daño e inmoviliza. Si el rival está mojado, +40 %.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "♨️ GÉISER!", "#ffd0a0"); sfx("freeze");
          telegrafo(a.tx, a.ty, 105, 45, "#ffd0a0", () => {
            explosion(a.tx, a.ty, "#ffd0a0"); addFx(a.tx, a.ty, "#ffd0a0", "shockwave"); shk(7, 16); sfx("boom");
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 105, sk.dano)) { ferVapor(p, en, sk.dano); inmovilizar(en, 100); addFl(en.cx, en.cy - 22, "♨️ ATRAPADO", "#ffd0a0"); }
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ff7730",
      proy: {
        fuego(c, pr) { const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 3); g.addColorStop(0, "#fff088"); g.addColorStop(.5, "#ff6600"); g.addColorStop(1, "rgba(255,50,0,0)"); c.fillStyle = g; c.shadowColor = "#ff4400"; c.shadowBlur = 12; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill(); },
        agua(c, pr) { c.fillStyle = "#6cc4ff"; c.shadowColor = "#44aaff"; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); c.fillStyle = "#fff"; c.globalAlpha = .6; c.beginPath(); c.arc(pr.x - 1.5, pr.y - 1.5, 1.6, 0, 6.283); c.fill(); },
      },
      cuerpo(c, p, x, y, s) { // mitad fuego, mitad agua
        c.save(); c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.clip(); c.fillStyle = "#4a1400"; c.fillRect(x, y, s / 2, s + 6); c.fillStyle = "#001a4a"; c.fillRect(x + s / 2, y, s / 2, s + 6); c.restore();
        c.strokeStyle = "#ffffff55"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.stroke(); return true;
      },
      extra(c, p, x, y, s) { const t = frame * .2; c.fillStyle = "#ff6622"; c.beginPath(); c.arc(x + s * .28, y + s * .02 - Math.sin(t) * 2, 3, 0, 6.283); c.fill(); c.fillStyle = "#44aaff"; c.beginPath(); c.arc(x + s * .72, y + s * .02 - Math.cos(t) * 2, 3, 0, 6.283); c.fill(); },
    },
  },
});
