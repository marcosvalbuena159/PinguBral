// ═══════════════════════════════════════════════════════
//  KIRO · tanque · alcance corto · controlador del viento
//  css asociado: css/personajes/kiro.css
//
//  Q  Tornado      lanza un tornado: daña y LEVANTA al rival un instante (aturdido por los aires).
//                  Desde el nivel 5 lanza DOS tornados seguidos (el 2.º sale ya apuntado de nuevo).
//  W  Corriente    rival LEJOS → lo ATRAE hacia él · rival CERCA → lo ALEJA y le hace daño
//                  (si lo estrella contra un muro, +daño).
//  E  Huracán      se convierte en huracán unos segundos: MUCHO daño en área, recibe menos daño,
//                  va más rápido y va ACERCANDO al rival poco a poco.
//  Pasiva (ataque normal): ráfagas de corto alcance; cada acierto le da un poco de velocidad (Brisa).
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const KIRO_LVL_DOBLE   = 5;     // desde este nivel el Tornado sale doble
const KIRO_LEVITAR     = 42;    // frames que el rival queda en el aire (60 = 1 s)
const KIRO_BRISA       = 0.06;  // +6 % de velocidad por acierto…
const KIRO_BRISA_MAX   = 4;     // …hasta 4 aciertos seguidos (+24 %)
const KIRO_CERCA       = 150;   // por debajo de esta distancia la Corriente EMPUJA; por encima ATRAE
const KIRO_HUR_T       = 300;   // duración del Huracán (5 s)
const KIRO_HUR_R       = 92;    // radio del Huracán
const KIRO_HUR_VEL     = 1.35;  // velocidad extra mientras es huracán
const KIRO_HUR_RED     = 0.6;   // recibe 40 % menos de daño mientras es huracán
const KIRO_HUR_ATRAE   = 235;   // a qué distancia empieza a arrastrar al rival
const KIRO_HUR_FUERZA  = 1.05;  // px por frame con los que lo arrastra (el rival, caminando, avanza ~3)

registrarPersonaje("kiro", {
  nombre:    "Kiro",
  categoria: "tanque",
  alcance:   "medio",
  color:     "#5fe0cc",
  icono:     "🐧",
  imagen:    "imagenes/kiro.png",
  lore:      "Nació en el ojo de una tormenta polar y el viento nunca lo soltó. Dobla las corrientes con las aletas: empuja, arrastra, levanta… y cuando se enfurece, él mismo es la tormenta.",

  stats: { vida: 90, resistencia: 78, ataque: 58, magia: 74 },

  arena: {
    hp: 226, spd: 2.7, hat: "#0e4a52", body: "#06262c",
    pills: [{ t: "Tanque", c: "#2a9a96" }, { t: "Viento", c: "#5fe0cc" }],
    pasiva: "Brisa: sus ráfagas son de corto alcance; cada acierto le da +6 % de velocidad (hasta 4 veces seguidas).",

    ataque: {
      tipo: "rango", alcance: 150, cd: 38, dano: 9, vel: 11, r: 5, col: "#c9fff4", proy: "rafaga", sfx: "wave",
      alGolpear(a, e) {                      // a = proyectil (o Kiro si fuese cuerpo a cuerpo)
        const p = a.owner || a; if (!p || !p.s) return;
        const s = p.s;
        s.brisa = (frame - (s.brisaF || -999) > 190) ? 1 : Math.min(KIRO_BRISA_MAX, (s.brisa || 0) + 1);
        s.brisaF = frame;
        estado(p, "vel", 1 + KIRO_BRISA * s.brisa, 200);
      },
    },

    iniciar(p) { p.s = { brisa: 0, brisaF: -999 }; },
    recurso(p) {
      const n = (frame - p.s.brisaF <= 190) ? p.s.brisa : 0;
      return { pct: n / KIRO_BRISA_MAX, txt: "🍃 Brisa " + n + "/" + KIRO_BRISA_MAX + (p.fx.red ? "   🌪️ HURACÁN" : ""), col: "#5fe0cc" };
    },

    skills: [
      { e: "🌪️", n: "Tornado", cd: 420, rango: 340, dano: 16, golpes: 1, col: "#8ff0e0",
        desc: "Lanza un tornado: daña y levanta al rival por los aires (queda aturdido un instante). Desde el nivel 5 lanza DOS tornados seguidos.",
        usar(p, e, sk) {
          const doble = p.lvl >= KIRO_LVL_DOBLE;
          const lanzar = () => {
            const rv = enemigoDe(p), a = apuntar(p, rv, sk.rango);
            sfx("wave"); addFx(p.cx, p.cy, sk.col, "buff_ring");
            proyectil(p, { ang: a.ang, vel: 7.5, rango: sk.rango, dano: sk.dano, r: 13, col: sk.col, tipo: "tornado",
              alGolpear(pr, v) {
                if (v.dead) return;                                                    // el golpe lo mató: nada que levantar
                if (v.levit) { v.stun += 18; v.levit.t += 18; v.levit.t0 += 18; }       // 2.º tornado: alarga el vuelo
                else levantar(v, KIRO_LEVITAR);
                addFl(v.cx, v.cy - 20, "🌪️ LEVANTADO", sk.col); explosion(v.cx, v.cy, sk.col); shk(4, 8);
                for (let i = 0; i < 8; i++) addPt(v.cx, v.cy, "#d8fff8", (Math.random() - .5) * 3, -1.5 - Math.random() * 2, 3, 34);
              } });
          };
          grito(p, doble ? "🌪️🌪️ TORNADOS!" : "🌪️ TORNADO!", sk.col);
          lanzar();
          if (doble) luego(16, lanzar, p);
        } },

      { e: "💨", n: "Corriente", cd: 660, rango: 330, dano: 14, golpes: 1, col: "#6fd6ff",
        desc: "Si el rival está lejos, lo ATRAE hacia ti. Si está cerca, lo ALEJA de un empujón y le hace daño (más si lo estrella contra un muro).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          if (!a.enRango) return false;                            // sin rival a la vista: no gasta el enfriamiento
          const cerca = a.d <= KIRO_CERCA;
          sfx("pull");
          if (cerca) {
            grito(p, "💨 EMPUJÓN!", sk.col); anillo(p.cx, p.cy, KIRO_CERCA, sk.col, 14); addFx(p.cx, p.cy, sk.col, "shockwave");
            dmgP(e, sk.dano, p);
            empujar(e, a.ang, 150, 9, (v, choco) => { if (choco) { dmgP(v, 9, p); addFl(v.cx, v.cy - 18, "💥 CONTRA EL MURO", sk.col); explosion(v.cx, v.cy, sk.col); } });
          } else {
            grito(p, "🌀 ATRAER!", sk.col); anillo(p.cx, p.cy, sk.rango, sk.col, 18);
            dmgP(e, Math.round(sk.dano * .6), p);
            empujar(e, a.ang + Math.PI, Math.max(30, a.d - 52), 10, v => { estado(v, "slow", .75, 50); });
          }
          for (let i = 0; i < 14; i++) {                           // estela de viento entre los dos
            const t = Math.random(), x = p.cx + (e.cx - p.cx) * t, y = p.cy + (e.cy - p.cy) * t, s = cerca ? 1 : -1;
            addPt(x, y, "#e8fffb", Math.cos(a.ang) * 3.5 * s, Math.sin(a.ang) * 3.5 * s, 2.4, 22);
          }
        } },

      { e: "🌀", n: "Huracán", cd: 1500, rango: 0, dano: 6, golpes: 20, col: "#4fe0d0",
        desc: "Se vuelve huracán 5 s: hace MUCHO daño a su alrededor, recibe 40 % menos de daño, corre más y arrastra al rival hacia su centro poco a poco.",
        usar(p, e, sk) {
          grito(p, "🌀 HURACÁN!", sk.col); sfx("quake"); shk(5, 14); anillo(p.cx, p.cy, KIRO_HUR_R, sk.col, 20); addFx(p.cx, p.cy, sk.col, "shockwave");
          estado(p, "vel", KIRO_HUR_VEL, KIRO_HUR_T); estado(p, "red", KIRO_HUR_RED, KIRO_HUR_T);
          zona({ x: p.cx, y: p.cy, r: KIRO_HUR_R, t: KIRO_HUR_T, cada: 1, col: sk.col, dueno: p, sigue: true,
            alTick(z) {
              const rv = enemigoDe(p); if (rv.dead) return;
              const d = Math.hypot(rv.cx - z.x, rv.cy - z.y);
              if (d < KIRO_HUR_ATRAE && d > 24 && !rv.jumping && !rv.imp) {          // lo va acercando poco a poco
                const k = KIRO_HUR_FUERZA / d; mover(rv, (z.x - rv.cx) * k, (z.y - rv.cy) * k);
              }
              z.n = (z.n || 0) + 1;
              if (z.n % 15 === 0 && enRadio(rv, z.x, z.y, z.r)) {
                if (dmgP(rv, sk.dano, p)) { addFx(rv.cx, rv.cy, sk.col); for (let i = 0; i < 3; i++) addPt(rv.cx, rv.cy, "#d8fff8", (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.5, 20); }
              }
              if (z.n % 6 === 0) addPt(z.x + (Math.random() - .5) * z.r * 1.4, z.y + (Math.random() - .5) * z.r * 1.4, "#d8fff8", Math.cos(z.n) * 2, Math.sin(z.n) * 2, 2, 24);
            },
            dib(c, z) {                                                              // el huracán se ve girando alrededor de Kiro
              const t = frame * .16, k = Math.min(1, (z.t0 - z.t) / 14, z.t / 18);
              c.globalAlpha = .22 * k; c.fillStyle = z.col; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 6.283); c.fill();
              c.lineCap = "round"; c.shadowColor = z.col; c.shadowBlur = 10;
              for (let i = 0; i < 9; i++) {
                const rr = z.r * (.25 + i / 11), a0 = t * (1.5 - i * .08) + i * 1.9;
                c.globalAlpha = (.75 - i * .05) * k; c.strokeStyle = i % 2 ? "#e8fffb" : z.col; c.lineWidth = 3.2 - i * .18;
                c.beginPath(); c.arc(z.x, z.y, rr, a0, a0 + 1.7); c.stroke();
              }
              c.globalAlpha = .5 * k; c.strokeStyle = z.col; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 6.283); c.stroke();
            } });
        } },
    ],

    dibujo: {
      ojo: "#7fffee",
      proy: {
        rafaga(c, pr) {                       // ráfaga: dos rayas de viento curvas
          const a = Math.atan2(pr.vy, pr.vx); c.translate(pr.x, pr.y); c.rotate(a);
          c.strokeStyle = "#e8fffb"; c.lineWidth = 2.2; c.lineCap = "round"; c.shadowColor = pr.col; c.shadowBlur = 8;
          c.beginPath(); c.moveTo(-11, -3); c.quadraticCurveTo(-2, -7, 7, -2); c.stroke();
          c.beginPath(); c.moveTo(-9, 3); c.quadraticCurveTo(0, 7, 9, 2); c.stroke();
        },
        tornado(c, pr) {                      // embudo giratorio
          const t = frame * .35, R = pr.r;
          c.fillStyle = "rgba(20,60,64,.28)"; c.beginPath(); c.ellipse(pr.x, pr.y + R * .9, R * .9, R * .32, 0, 0, 6.283); c.fill();
          c.shadowColor = pr.col; c.shadowBlur = 12; c.lineCap = "round";
          for (let i = 0; i < 7; i++) {
            const f = i / 6, y = pr.y + R * .8 - f * R * 2.2, w = R * (.3 + f * .95), off = Math.sin(t + i * 1.3) * R * .22;
            c.strokeStyle = i % 2 ? "#e8fffb" : pr.col; c.globalAlpha = .95 - f * .25; c.lineWidth = 2.6;
            c.beginPath(); c.ellipse(pr.x + off, y, w, w * .3, 0, Math.PI * .1, Math.PI * .95); c.stroke();
          }
        },
      },
      aura(c, p, x, y, s) {                   // brisa: hilos de viento mientras acumula velocidad
        const n = (frame - p.s.brisaF <= 190) ? p.s.brisa : 0; if (!n || p.fx.red) return;
        c.save(); c.strokeStyle = "rgba(210,255,248," + (.25 + n * .1) + ")"; c.lineWidth = 1.4; c.lineCap = "round";
        for (let i = 0; i < n; i++) { const a = frame * .12 + i * 1.6; c.beginPath(); c.arc(0, 0, 21 + i * 1.5, a, a + 1.1); c.stroke(); }
        c.restore();
      },
      extra(c, p, x, y, s) {                  // huracán: bandas de viento cruzando al pingüino
        if (!p.fx.red) return;
        c.save(); c.lineCap = "round"; c.shadowColor = "#4fe0d0"; c.shadowBlur = 8;
        for (let i = 0; i < 5; i++) {
          const f = i / 4, a = frame * .3 + i * 1.4, w = 8 + f * 12;
          c.strokeStyle = i % 2 ? "rgba(232,255,251,.9)" : "rgba(79,224,208,.9)"; c.lineWidth = 2.2;
          c.beginPath(); c.ellipse(Math.sin(a) * 2, y + 6 + f * 22, w, w * .3, 0, Math.PI * .05, Math.PI * .95); c.stroke();
        }
        c.restore();
      },
    },
  },
});
