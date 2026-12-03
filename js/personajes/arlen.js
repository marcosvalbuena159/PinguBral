// ═══════════════════════════════════════════════════════
//  ARLEN · "el elástico" · guerrero · alcance corto · cuerpo de goma
//  css asociado: css/personajes/arlen.css
//
//  Pasiva (ataque normal): puñetazo elástico con más alcance del que parece.
//  Q  Brazo Elástico → estira el brazo, agarra al rival y lo atrae hacia él
//  W  Cuerpo de Goma → durante un rato los proyectiles lo atraviesan sin dañarlo
//  E  Abrazo Elástico → se pega al rival: es inmune A ÉL (no a otros enemigos),
//                       lo ralentiza y, pasado un tiempo, se suelta con mucho daño
// ═══════════════════════════════════════════════════════
const ARLEN_PEGADO = 170;   // frames pegado al rival (≈ 2,8 s)
const ARLEN_ESQUIVA = 90;   // frames que dura Cuerpo de Goma (1,5 s)

registrarPersonaje("arlen", {
  nombre:    "Arlen",
  categoria: "guerrero",
  alcance:   "corto",
  color:     "#ff4fd8",
  icono:     "🐧",
  imagen:    "imagenes/arlen.png",
  lore:      "Nadie sabe cuánto mide en realidad: sus brazos llegan lejos, su cuerpo se dobla como una goma y, una vez que te agarra, no te suelta hasta que él quiere.",

  stats: { vida: 60, resistencia: 44, ataque: 90, magia: 25 },

  arena: {
    hp: 245, spd: 3.2, hat: "#6a1050", body: "#2a0622",
    pills: [{ t: "Guerrero", c: "#cc3399" }, { t: "Elástico", c: "#992277" }, { t: "Corto alcance", c: "#771a5c" }],
    pasiva: "Puño elástico: su ataque normal es un puñetazo cuerpo a cuerpo con más alcance del que aparenta (62 px).",

    ataque: {
      tipo: "melee", alcance: 62, cd: 30, dano: 9,
      alGolpear(p, e, d) {   // el brazo se estira un instante hasta el rival
        if (SIM) return;
        const x0 = p.cx, y0 = p.cy, x1 = e.cx, y1 = e.cy;
        effects.push({ x: x1, y: y1, col: "#ff4fd8", t: "puno", l: 7, ml: 7, dib(c, ef, a) { c.globalAlpha = a; c.strokeStyle = "#ff4fd8"; c.lineWidth = 5; c.lineCap = "round"; c.shadowColor = "#ff4fd8"; c.shadowBlur = 8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.fillStyle = "#ffd0f4"; c.beginPath(); c.arc(x1, y1, 5, 0, 6.283); c.fill(); } });
      },
    },

    iniciar(p) { p.s = { pegado: 0, objetivo: null, lado: 1 }; },
    recurso(p) {
      const peg = p.s.pegado > 0, esq = p.esqProy > 0;
      return { pct: peg ? p.s.pegado / ARLEN_PEGADO : esq ? p.esqProy / ARLEN_ESQUIVA : 0,
               txt: peg ? "🌀 Pegado " + (p.s.pegado / 60).toFixed(1) + "s" : esq ? "〰️ Esquivando" : "🥊 Listo", col: "#ff4fd8" };
    },

    skills: [
      { e: "🥊", n: "Brazo Elástico", cd: 330, rango: 320, dano: 16, golpes: 1, col: "#ff4fd8",
        desc: "Estira el brazo (hasta 320 px): si agarra al rival lo atrae hasta él, lo daña y lo deja inmóvil un instante.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🥊 ESTIRA!", "#ff4fd8"); sfx("hook");
          proyectil(p, { ang: a.ang, vel: 17, rango: sk.rango, dano: sk.dano, r: 8, col: "#ff4fd8", tipo: "brazo",
            alGolpear(pr, en) {
              const dist = Math.max(0, dst(p, en) - 46), ang = Math.atan2(p.cy - en.cy, p.cx - en.cx);
              empujar(en, ang, dist, 10); inmovilizar(en, 26); sfx("pull"); addFl(en.cx, en.cy - 16, "🥊 ¡AGARRADO!", "#ff4fd8");
              if (!SIM) effects.push({ x: en.cx, y: en.cy, col: "#ff4fd8", t: "brazo", l: 10, ml: 10, dib(c, ef, k) { c.globalAlpha = .9; c.strokeStyle = "#ff4fd8"; c.lineWidth = 6; c.lineCap = "round"; c.shadowColor = "#ff4fd8"; c.shadowBlur = 8; c.beginPath(); c.moveTo(p.cx, p.cy); c.lineTo(en.cx, en.cy); c.stroke(); } });
            },
            alFin(pr, motivo) {   // si no agarra nada, el brazo vuelve
              if (motivo === "golpe" || SIM) return;
              const x1 = pr.x, y1 = pr.y;
              effects.push({ x: x1, y: y1, col: "#ff4fd8", t: "brazo", l: 9, ml: 9, dib(c, ef, k) { const t = 1 - k, hx = p.cx + (x1 - p.cx) * k, hy = p.cy + (y1 - p.cy) * k; c.globalAlpha = .8; c.strokeStyle = "#ff4fd8"; c.lineWidth = 6 * (.4 + k * .6); c.lineCap = "round"; c.beginPath(); c.moveTo(p.cx, p.cy); c.lineTo(hx, hy); c.stroke(); c.fillStyle = "#ffd0f4"; c.beginPath(); c.arc(hx, hy, 6, 0, 6.283); c.fill(); } });
            } });
        } },
      { e: "〰️", n: "Cuerpo de Goma", cd: 540, rango: 0, dano: 0, golpes: 0, col: "#ffb0e8",
        desc: "Durante 1,5 s su cuerpo se dobla y los proyectiles lo atraviesan sin dañarlo (las áreas y los golpes cuerpo a cuerpo sí lo alcanzan).",
        usar(p, e, sk) {
          grito(p, "〰️ GOMA!", "#ffb0e8"); sfx("dodge"); p.esqProy = ARLEN_ESQUIVA;
          addFx(p.cx, p.cy, "#ffb0e8", "buff_ring"); for (let i = 0; i < 8; i++) addPt(p.cx, p.cy, "#ffb0e8", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 22);
        } },
      { e: "🌀", n: "Abrazo Elástico", cd: 1500, rango: 150, dano: 80, golpes: 1, col: "#ffffff",
        desc: "Se envuelve en el rival (a menos de 150 px) durante 2,8 s: es inmune a ESE rival, lo ralentiza y no puede actuar. Al soltarse hace mucho daño y retrocede.",
        usar(p, e, sk) {
          if (e.dead || hidden(e, p) || dst(p, e) > sk.rango) { grito(p, "¡Lejos!", "#999"); return false; }   // no gasta el enfriamiento
          grito(p, "🌀 ABRAZO!", "#ff4fd8"); sfx("pull"); shk(3, 8);
          const lado = p.cx < e.cx ? -1 : 1;                  // de qué lado del rival se pega
          let castiga = true;
          p.inmuneA = e; p.ocupado = 2; p.imp = null; p.s.pegado = ARLEN_PEGADO;
          addFx(e.cx, e.cy, "#ff4fd8", "buff_ring");
          // Toda la lógica vive en esta zona (no en tick), así otro personaje puede copiar la habilidad (Leyla).
          zona({ x: p.cx, y: p.cy, r: 0, t: ARLEN_PEGADO, cada: 1, dueno: p,
            alTick(z) {
              if (e.dead) { castiga = false; z.t = 0; return; }   // el rival murió: se suelta sin daño
              p.ocupado = 2; p.s.pegado = z.t;                     // pegado: no se mueve ni ataca por su cuenta
              mover(p, (e.x + lado * 9 - p.x) * .5, (e.y + 5 - p.y) * .5);   // se queda "envuelto" sobre el rival
              estado(e, "slow", .75, 6);
              z.x = p.cx; z.y = p.cy;
              if (frame % 6 === 0) addPt(e.cx, e.cy, "#ff4fd8", 0, -1, 2, 16);
            },
            alFin() {
              p.inmuneA = null; p.ocupado = 0; p.s.pegado = 0;
              if (!castiga || p.dead || e.dead) return;
              const ang = lado < 0 ? 0 : Math.PI;                 // dirección de él hacia el rival
              grito(p, "💥 ¡SNAP!", "#ff4fd8"); sfx("boom"); shk(7, 16);
              explosion(e.cx, e.cy, "#ff4fd8"); addFx(e.cx, e.cy, "#ff4fd8", "shockwave");
              if (dmgP(e, sk.dano, p)) empujar(e, ang, 70, 8);
              dash(p, { ang: ang + Math.PI, dist: 90, frames: 10 });
            },
            dib(c) {   // bandas elásticas que giran alrededor del que abraza
              c.strokeStyle = "rgba(255,79,216,.85)"; c.lineWidth = 4; c.shadowColor = "#ff4fd8"; c.shadowBlur = 10;
              for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(p.cx, p.cy, CS * .62, CS * .22, frame * .12 + k * 1.05, 0, 6.283); c.stroke(); }
            } });
        } },
    ],

    dibujo: {
      ojo: "#ff9ae8",
      proy: {
        brazo(c, pr) {   // brazo estirado desde Arlen hasta el puño
          const o = pr.owner;
          c.strokeStyle = "#ff4fd8"; c.lineWidth = 7; c.lineCap = "round"; c.shadowColor = "#ff4fd8"; c.shadowBlur = 8;
          c.beginPath(); c.moveTo(o.cx, o.cy); c.lineTo(pr.x, pr.y); c.stroke();
          c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(o.cx, o.cy - 1); c.lineTo(pr.x, pr.y - 1); c.stroke();
          c.fillStyle = "#ffd0f4"; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill();
        },
      },
      aura(c, p, x, y, s) {
        const cx = x + s / 2, cy = y + s / 2;
        if (p.esqProy > 0) {   // cuerpo de goma: contorno que ondula y se estira
          c.strokeStyle = "rgba(255,176,232,.8)"; c.lineWidth = 2.5; c.shadowColor = "#ff4fd8"; c.shadowBlur = 12;
          for (let k = 0; k < 2; k++) { c.beginPath(); c.ellipse(cx, cy, s * (.62 + Math.sin(frame * .5 + k * 2) * .1), s * (.7 - Math.sin(frame * .5 + k * 2) * .1), Math.sin(frame * .2 + k) * .25, 0, 6.283); c.stroke(); }
          c.shadowBlur = 0;
        }
      },
      extra(c, p, x, y, s) {   // "manitas" de goma a los lados del cuerpo
        const sw = Math.sin(frame * .15) * 2, cy = y + s * .62;
        c.fillStyle = "#ff4fd8"; c.shadowColor = "#ff4fd8"; c.shadowBlur = 4;
        c.beginPath(); c.ellipse(x - 2, cy + sw, 4, 6, -.3, 0, 6.283); c.fill();
        c.beginPath(); c.ellipse(x + s + 2, cy - sw, 4, 6, .3, 0, 6.283); c.fill();
        c.shadowBlur = 0;
      },
    },
  },
});
