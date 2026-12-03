// ═══════════════════════════════════════════════════════
//  THALIA · mago · alcance corto · la mentalista
//  css asociado: css/personajes/thalia.css
//
//  Maga que pelea con los PUÑOS (cuerpo a cuerpo).
//  Pasiva (ataque normal): puños rápidos; cada 3.er puño suelta una onda mental (+daño mágico y ralentiza).
//  Q  Pulso Mental     proyectil ancho y algo lento: si toca al rival lo ATURDE (no puede controlarse) y le hace daño.
//  W  Bloqueo Mental   le hace daño mágico y ENFRÍA sus habilidades (las manda a enfriamiento).
//  E  Dominio Mental   el rival pasa a ser ALIADO unos segundos: no puede dañar a Thalia ni a su base.
//                      (el motor: p.charm = {por, t}; ver aliados() en pvp.js) Su ataque normal pasa a apuntar
//                      a SU PROPIA base, y mientras dura Thalia ataca más rápido para tumbar la torre.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const THALIA_ONDA_DANO = 6;      // daño extra del 3.er puño
const THALIA_ATURDE    = 62;     // frames de aturdimiento del Pulso Mental (60 = 1 s)
const THALIA_ENFRIA    = 0.3;    // el Bloqueo manda cada habilidad rival a (40 % de su enfriamiento + 40 frames)…
const THALIA_ENFRIA_MIN = 40;    // …(sin pasar de su enfriamiento completo)
const THALIA_DOM_T     = 255;    // duración del Dominio Mental (4,25 s)
const THALIA_DOM_ATK   = 1.3;    // velocidad de ataque de Thalia mientras domina

registrarPersonaje("thalia", {
  nombre:    "Thalia",
  categoria: "mago",
  alcance:   "corto",
  color:     "#d46bff",
  icono:     "🐧",
  imagen:    "imagenes/thalia.png",
  lore:      "La mentalista. Nunca levanta la voz ni necesita un arma: le basta mirar a los ojos. Lee la mente de sus rivales, les apaga las ideas y, cuando quiere, los convence de que están de su lado.",

  stats: { vida: 62, resistencia: 46, ataque: 70, magia: 90 },

  arena: {
    hp: 230, spd: 3.1, hat: "#3b1458", body: "#1d0830",
    pills: [{ t: "Mago", c: "#8a44cc" }, { t: "Mente", c: "#d46bff" }],
    pasiva: "Puños mentales: pelea cuerpo a cuerpo con golpes rápidos; cada 3.er puño suelta una onda mental (+6 de daño mágico y ralentiza al rival).",

    ataque: {
      tipo: "melee", alcance: 50, cd: 29, dano: 7,
      alGolpear(p, e) {
        p.s.golpes = (p.s.golpes || 0) + 1;
        if (p.s.golpes % 3 === 0) {
          dmgP(e, THALIA_ONDA_DANO, p); estado(e, "slow", .7, 40);
          anillo(e.cx, e.cy, 36, "#d46bff", 12); addFl(e.cx, e.cy - 16, "🧠 ONDA MENTAL", "#e9a2ff");
          for (let i = 0; i < 6; i++) addPt(e.cx, e.cy, "#e9a2ff", (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.5, 20);
        }
      },
    },

    iniciar(p) { p.s = { golpes: 0 }; },
    recurso(p) {
      const e = enemigoDe(p);
      if (e.charm && e.charm.por === p) return { pct: e.charm.t / THALIA_DOM_T, txt: "💞 Dominio " + (e.charm.t / 60).toFixed(1) + " s", col: "#ff9be8" };
      return { pct: ((p.s.golpes || 0) % 3) / 3, txt: "👊 Puños " + ((p.s.golpes || 0) % 3) + "/3", col: "#d46bff" };
    },

    skills: [
      { e: "🌀", n: "Pulso Mental", cd: 480, rango: 340, dano: 18, golpes: 1, col: "#d46bff",
        desc: "Lanza una onda de mente, ancha y no muy rápida: si toca al rival lo aturde (no puede controlarse) y le hace daño.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌀 PULSO MENTAL!", sk.col); sfx("zap");
          proyectil(p, { ang: a.ang, vel: 5.6, rango: sk.rango, dano: sk.dano, r: 20, col: sk.col, tipo: "pulso",
            alGolpear(pr, v) {
              aturdir(v, THALIA_ATURDE); addFl(v.cx, v.cy - 20, "😵 ATURDIDO", "#e9a2ff"); explosion(v.cx, v.cy, sk.col); shk(3, 8);
              anillo(v.cx, v.cy, 40, "#e9a2ff", 14);
            } });
        } },

      { e: "🧠", n: "Bloqueo Mental", cd: 640, rango: 300, dano: 20, golpes: 1, col: "#e9a2ff",
        desc: "Daño mágico a distancia y ENFRÍA las habilidades del rival: las manda a enfriamiento y no puede usarlas un buen rato.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); if (!a.enRango) return false;          // sin rival a la vista no gasta el enfriamiento
          grito(p, "🧠 BLOQUEO MENTAL!", sk.col); sfx("freeze");
          telegrafo(a.tx, a.ty, 70, 14, sk.col, () => {
            const v = enemigoDe(p); addFx(a.tx, a.ty, sk.col, "shockwave"); shk(3, 8);
            if (!areaDano(p, a.tx, a.ty, 70, sk.dano)) return;
            v.skills.forEach((s, i) => { v.cd[i] = Math.min(s.cd, Math.max(v.cd[i], 0) + Math.round(s.cd * THALIA_ENFRIA) + THALIA_ENFRIA_MIN); });
            addFl(v.cx, v.cy - 20, "⏳ HABILIDADES ENFRIADAS", sk.col); anillo(v.cx, v.cy, 46, sk.col, 16);
            for (let i = 0; i < 10; i++) addPt(v.cx, v.cy, "#f3d0ff", (Math.random() - .5) * 4, -Math.random() * 3, 2.6, 26);
          }, p);
        } },

      { e: "💞", n: "Dominio Mental", cd: 1600, rango: 300, dano: 0, golpes: 0, col: "#ff9be8",
        desc: "Convierte al rival en su ALIADO 4,25 s: no puede atacar a Thalia ni a su torre (su ataque apunta a su propia torre). Thalia ataca más rápido y no puede dañarlo.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); if (!a.enRango || e.charm) return false;
          grito(p, "💞 DOMINIO MENTAL!", sk.col); sfx("buff"); shk(4, 10);
          e.charm = { por: p, t: THALIA_DOM_T };
          estado(p, "atk", THALIA_DOM_ATK, THALIA_DOM_T);
          anillo(e.cx, e.cy, 50, sk.col, 20); anillo(p.cx, p.cy, 40, sk.col, 16); addFx(e.cx, e.cy, sk.col, "shockwave");
          addFl(e.cx, e.cy - 22, "💞 ALIADO", sk.col);
          for (let i = 0; i < 14; i++) addPt(e.cx, e.cy, "#ffd0f4", (Math.random() - .5) * 5, -1 - Math.random() * 3, 3, 34);
        } },
    ],

    dibujo: {
      ojo: "#ff9be8",
      proy: {
        pulso(c, pr) {                          // onda mental: aros que laten y un ojo en el centro
          const t = frame * .2, R = pr.r, ang = Math.atan2(pr.vy, pr.vx);
          c.shadowColor = pr.col; c.shadowBlur = 16;
          c.fillStyle = "rgba(212,107,255,.22)"; c.beginPath(); c.arc(pr.x, pr.y, R, 0, 6.283); c.fill();
          for (let i = 0; i < 3; i++) {
            c.strokeStyle = "rgba(233,162,255," + (.85 - i * .22) + ")"; c.lineWidth = 3 - i * .7;
            c.beginPath(); c.arc(pr.x, pr.y, R * (1 - i * .24) + Math.sin(t + i * 1.3) * 1.6, 0, 6.283); c.stroke();
          }
          c.translate(pr.x, pr.y); c.rotate(ang); c.shadowBlur = 6;
          c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 0, R * .55, R * .3, 0, 0, 6.283); c.fill();
          c.fillStyle = "#b300ff"; c.beginPath(); c.arc(R * .06, 0, R * .21, 0, 6.283); c.fill();
          c.fillStyle = "#14001f"; c.beginPath(); c.arc(R * .06, 0, R * .09, 0, 6.283); c.fill();
        },
      },
      aura(c, p, x, y, s) {                     // volutas mentales alrededor suyo
        c.save(); c.lineCap = "round"; c.shadowColor = "#d46bff"; c.shadowBlur = 6;
        for (let i = 0; i < 2; i++) { const a = frame * .07 + i * Math.PI; c.strokeStyle = "rgba(233,162,255,.32)"; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 21 + i * 2, a, a + 1.2); c.stroke(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) {                 // tercer ojo dorado en el gorro
        c.save(); c.shadowColor = "#ffd166"; c.shadowBlur = 6;
        c.fillStyle = "#ffe08a"; c.beginPath(); c.ellipse(0, y + 6, 4.4, 2.6, 0, 0, 6.283); c.fill();
        c.fillStyle = "#7a1fb0"; c.beginPath(); c.arc(0, y + 6, 1.5, 0, 6.283); c.fill();
        c.restore();
      },
      extra(c, p, x, y, s) {                    // puños que brillan
        c.save(); c.shadowColor = "#ff9be8"; c.shadowBlur = 8; c.fillStyle = "rgba(255,170,240,.85)";
        const pulso = 2.3 + Math.sin(frame * .18) * .5;
        c.beginPath(); c.arc(-14, 5, pulso, 0, 6.283); c.fill(); c.beginPath(); c.arc(14, 5, pulso, 0, 6.283); c.fill();
        c.restore();
      },
      mundo(ctx, p) {                           // hilo mental entre Thalia y su aliado controlado
        const e = enemigoDe(p); if (!e.charm || e.charm.por !== p || p.dead || e.dead) return;
        const t = frame * .12, k = Math.min(1, e.charm.t / 30);
        ctx.save(); ctx.lineCap = "round"; ctx.shadowColor = "#ff6bd6"; ctx.shadowBlur = 10;
        for (let j = 0; j < 2; j++) {
          ctx.globalAlpha = (.55 - j * .2) * k; ctx.strokeStyle = j ? "#ffd0f4" : "#ff9be8"; ctx.lineWidth = 3 - j * 1.4; ctx.beginPath();
          for (let i = 0; i <= 16; i++) {
            const u = i / 16, x = p.cx + (e.cx - p.cx) * u, y = p.cy + (e.cy - p.cy) * u, n = Math.hypot(e.cx - p.cx, e.cy - p.cy) || 1;
            const w = Math.sin(u * 9 + t * (j ? -1 : 1)) * 6 * Math.sin(u * Math.PI), nx = -(e.cy - p.cy) / n, ny = (e.cx - p.cx) / n;
            i ? ctx.lineTo(x + nx * w, y + ny * w) : ctx.moveTo(x + nx * w, y + ny * w);
          }
          ctx.stroke();
        }
        ctx.restore();
      },
    },
  },
});
