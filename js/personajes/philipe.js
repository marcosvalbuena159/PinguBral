// ═══════════════════════════════════════════════════════
//  PHILIPE · mago · alcance largo · el telequinético
//  css asociado: css/personajes/philipe.css
//
//  Pasiva (ataque normal, piedras lanzadas con la mente, 300 px): "Mente sobre Materia"
//      cada 4.º ataque contra el rival lanza una ROCA grande: el doble de daño y lo empuja un poco.
//  Q  Lluvia de Piedras   levanta tres piedras y las lanza en abanico hacia el rival.
//  W  Levitar             flota 1,5 s: los proyectiles lo atraviesan, +35 % de velocidad y su siguiente ataque es una roca.
//  E  Colapso Telequinético  marca una zona; un instante después LEVANTA al rival, lo deja inmovilizado en el aire
//                         ~1,1 s y lo ESTRELLA contra el suelo: mucho daño y lo ralentiza un poco.
//                         Mientras está en el aire Philipe le sigue pegando sin que pueda hacer nada.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const PHI_ROCA_CADA   = 4;      // cada cuántos ataques sale la roca
const PHI_ROCA_DMG    = 2;      // la roca hace ×2
const PHI_ROCA_EMPUJE = 46;     // px que empuja al rival
const PHI_Q_ANGULO    = 0.13;   // apertura del abanico (radianes)
const PHI_W_T         = 90;     // duración de Levitar (1,5 s)
const PHI_W_VEL       = 1.35;   // +35 % de velocidad
const PHI_E_R         = 105;    // radio de la zona del Colapso
const PHI_E_AVISO     = 30;     // frames de aviso antes de levantar (0,5 s)
const PHI_E_AIRE      = 66;     // frames que queda levantado e inmóvil (1,1 s)
const PHI_E_SLOW      = 0.7;    // después del golpe va al 70 % de velocidad…
const PHI_E_SLOW_T    = 120;    // …durante 2 s

const PHI_ROSA = "#ff62b4", PHI_ROSA_CL = "#ffb0e0", PHI_MORADO = "#7a2a9a";

// ── dibujos auxiliares ──
function phiPiedra(c, x, y, R, rot, col) {       // piedra facetada con brillo rosa
  c.save(); c.translate(x, y); c.rotate(rot);
  c.shadowColor = PHI_ROSA; c.shadowBlur = 9;
  const g = c.createLinearGradient(-R, -R, R, R); g.addColorStop(0, "#c9bfd4"); g.addColorStop(1, "#6a5a7a");
  c.fillStyle = g; c.beginPath();
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = R * (.78 + ((i * 53) % 5) * .06); i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.ellipse(-R * .25, -R * .3, R * .28, R * .14, -.5, 0, 6.283); c.fill();
  c.restore();
}
function phiDibLevantar(c, z, p) {               // campo rosa alrededor del rival levantado, con piedras que giran
  const v = enemigoDe(p); if (!v || v.dead) return;
  const el = z.t0 - z.t, k = Math.min(1, el / 8, z.t / 10), t = frame * .09, h = levAlt(v);
  c.save(); c.globalAlpha = .85 * k;
  c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 12; c.lineWidth = 2;
  for (let i = 0; i < 2; i++) { c.globalAlpha = (.7 - i * .3) * k; c.beginPath(); c.ellipse(v.cx, v.cy - h * .4, 26 + i * 9 + Math.sin(t * 2 + i) * 2, 11 + i * 4, 0, 0, 6.283); c.stroke(); }
  c.shadowBlur = 0; c.globalAlpha = k;
  for (let i = 0; i < 5; i++) { const a = t * (i % 2 ? 1 : -1) + i * 1.257, rr = 30 + (i % 3) * 5; phiPiedra(c, v.cx + Math.cos(a) * rr, v.cy - h * .4 + Math.sin(a) * rr * .45, 3.4 + (i % 2), a * 2, PHI_ROSA); }
  c.globalAlpha = .28 * k; c.fillStyle = "#220a1e"; c.beginPath(); c.ellipse(v.cx, v.cy + 12, 15 - h * .18, 6 - h * .07, 0, 0, 6.283); c.fill();   // su sombra se queda en el suelo
  c.restore();
}

registrarPersonaje("philipe", {
  nombre:    "Philipe",
  categoria: "mago",
  alcance:   "largo",
  color:     PHI_ROSA,
  icono:     "🧠",
  imagen:    "imagenes/philipe.png",
  lore:      "Pasó años en una cueva helada moviendo piedras solo con la mente. Cuando perdió la paciencia aprendió que también se puede mover al que estorba.",

  stats: { vida: 52, resistencia: 38, ataque: 66, magia: 96 },

  arena: {
    hp: 205, spd: 3.1, hat: "#5a1d78", body: "#2a0d3a",
    pills: [{ t: "Mago", c: "#aa44cc" }, { t: "Telequinesis", c: "#ff62b4" }, { t: "Largo alcance", c: "#8a3a9a" }],
    pasiva: "Mente sobre Materia: sus ataques son piedras lanzadas con la mente. Cada 4.º ataque lanza una ROCA: el doble de daño y empuja al rival.",

    ataque: {
      tipo: "rango", alcance: 300, cd: 38, dano: 10, vel: 12, r: 5, col: PHI_ROSA_CL, proy: "piedra", sfx: "wave",
    },

    iniciar(p) { p.s = { n: 0, flota: 0 }; },
    tick(p) {
      const s = p.s; if (s.flota > 0) s.flota--;
      if (s.flota > 0 && !SIM && frame % 4 === 0) addPt(p.cx + (Math.random() - .5) * 16, p.cy + 14, PHI_ROSA, 0, .5, 2.4, 18);
    },
    recurso(p) { return { pct: p.s.n / PHI_ROCA_CADA, txt: "🪨 " + p.s.n + "/" + PHI_ROCA_CADA, col: PHI_ROSA }; },

    // cada 4.º ataque contra el rival sale la roca (el motor llama a esto en cada golpe normal al rival)
    ataqueEspecial(p, e, A) {
      if (++p.s.n < PHI_ROCA_CADA) return A;
      p.s.n = 0;
      return { ...A, dano: A.dano * PHI_ROCA_DMG, r: 9, vel: 10, proy: "roca", col: PHI_ROSA,
        alGolpear(pr, v) {
          if (v.dead) return;
          empujar(v, Math.atan2(pr.vy, pr.vx), PHI_ROCA_EMPUJE, 6);
          addFl(v.cx, v.cy - 18, "🪨 ROCA", PHI_ROSA); explosion(v.cx, v.cy, PHI_ROSA);
        } };
    },

    skills: [
      { e: "🪨", n: "Lluvia de Piedras", cd: 330, rango: 360, dano: 11, golpes: 3, col: PHI_ROSA,
        desc: "Levanta tres piedras y las lanza en abanico hacia el rival.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🪨 PIEDRAS!", sk.col); sfx("wave"); addFx(p.cx, p.cy, sk.col, "buff_ring");
          for (let i = -1; i <= 1; i++) luego((i + 1) * 4, () => {
            if (p.dead) return;
            const b = apuntar(p, enemigoDe(p), sk.rango);
            proyectil(p, { ang: b.ang + i * PHI_Q_ANGULO, vel: 13, rango: sk.rango, dano: sk.dano, r: 7, col: sk.col, tipo: "piedra" });
          }, p);
        } },

      { e: "🌀", n: "Levitar", cd: 420, rango: 0, dano: 0, golpes: 0, col: PHI_ROSA_CL,
        desc: "Flota 1,5 s: los proyectiles lo atraviesan y corre +35 % más rápido. Su siguiente ataque normal será una ROCA.",
        usar(p, e, sk) {
          grito(p, "🌀 LEVITAR!", sk.col); sfx("buff");
          p.esqProy = PHI_W_T; p.s.flota = PHI_W_T; p.s.n = PHI_ROCA_CADA - 1;
          estado(p, "vel", PHI_W_VEL, PHI_W_T);
          anillo(p.cx, p.cy, 34, sk.col, 14); addFx(p.cx, p.cy, sk.col, "buff_ring");
          for (let i = 0; i < 10; i++) addPt(p.cx, p.cy + 8, PHI_ROSA, (Math.random() - .5) * 3, -Math.random() * 2.5, 3, 24);
        } },

      { e: "🧠", n: "Colapso Telequinético", cd: 1500, rango: 380, dano: 50, golpes: 1, col: "#ff3fa4",
        desc: "Marca una zona: al instante LEVANTA al rival, lo deja inmovilizado en el aire 1,1 s y lo estrella contra el suelo: mucho daño y lo ralentiza 2 s. Mientras está en el aire, Philipe le sigue pegando.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🧠 COLAPSO!", sk.col); sfx("freeze"); shk(3, 8);
          telegrafo(a.tx, a.ty, PHI_E_R, PHI_E_AVISO, sk.col, () => {
            const v = enemigoDe(p); if (p.dead) return;
            addFx(a.tx, a.ty, sk.col, "shockwave"); anillo(a.tx, a.ty, PHI_E_R, PHI_ROSA_CL, 16);
            if (!enRadio(v, a.tx, a.ty, PHI_E_R)) return;                   // el rival salió de la zona a tiempo
            levantar(v, PHI_E_AIRE);
            if (!v.levit) { addFl(v.cx, v.cy - 18, "🛡️ RESISTE", "#cccccc"); return; }   // inmune a controles (p. ej. forma líquida)
            addFl(v.cx, v.cy - 20, "🧠 LEVANTADO", sk.col); sfx("pull");
            zona({ x: v.cx, y: v.cy, r: 50, t: PHI_E_AIRE, cada: 0, dueno: p, dib: (c, z) => phiDibLevantar(c, z, p) });
            luego(PHI_E_AIRE, () => {                                       // ¡al suelo!
              const w = enemigoDe(p); if (w.dead) return;
              const d = dmgP(w, sk.dano, p);
              estado(w, "slow", PHI_E_SLOW, PHI_E_SLOW_T);
              addFx(w.cx, w.cy, sk.col, "shockwave"); anillo(w.cx, w.cy, 80, PHI_ROSA_CL, 18); sfx("quake"); shk(10, 20);
              addFl(w.cx, w.cy - 22, "💥 ¡AL SUELO!", "#fff");
              for (let i = 0; i < 16; i++) addPt(w.cx, w.cy + 8, i % 2 ? "#c9bfd4" : PHI_ROSA, (Math.random() - .5) * 7, -Math.random() * 3.5, 4, 30);
            }, p);
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ffd0f0",
      proy: {
        piedra(c, pr) { phiPiedra(c, pr.x, pr.y, pr.r + 1.5, frame * .25 + pr.x * .05, PHI_ROSA); },
        roca(c, pr) {
          phiPiedra(c, pr.x, pr.y, pr.r + 3, frame * .18, PHI_ROSA);
          if (!SIM && Math.random() < .5) addPt(pr.x, pr.y, PHI_ROSA, (Math.random() - .5) * 1.5, (Math.random() - .5) * 1.5, 2.4, 16);
        },
      },
      suelo(c, p) {                                  // al levitar su sombra queda en el suelo y él flota un poco por encima
        if (!(p.s.flota > 0)) return;
        const q = Math.min(1, p.s.flota / 12), t = frame * .1;
        c.save(); c.globalAlpha = .35 * q; c.fillStyle = "#220a1e"; c.beginPath(); c.ellipse(p.cx, p.cy + CS * .62, CS * .5, CS * .17, 0, 0, 6.283); c.fill();
        c.globalAlpha = .55 * q; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.4; c.beginPath(); c.ellipse(p.cx, p.cy + CS * .62, CS * (.6 + Math.sin(t) * .06), CS * .21, 0, 0, 6.283); c.stroke(); c.restore();
      },
      aura(c, p, x, y, s) {                          // al levitar, un aro rosa lo rodea
        if (!(p.s.flota > 0)) return;
        const q = Math.min(1, p.s.flota / 14);
        c.save(); c.globalAlpha = .6 * q; c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 12; c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, 22 + Math.sin(frame * .2) * 1.5, 0, 6.283); c.stroke(); c.restore();
      },
      sombrero(c, p, x, y, s) {                      // cristal flotante sobre el gorro (el "tercer ojo")
        const t = frame * .08, h = -24 + Math.sin(t) * 1.6;
        c.save(); c.shadowColor = PHI_ROSA; c.shadowBlur = 8; c.fillStyle = PHI_ROSA_CL;
        c.beginPath(); c.moveTo(0, h - 5); c.lineTo(3.4, h); c.lineTo(0, h + 5); c.lineTo(-3.4, h); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.moveTo(0, h - 5); c.lineTo(1.4, h); c.lineTo(0, h + 1.5); c.lineTo(-1.2, h); c.closePath(); c.fill(); c.restore();
      },
      extra(c, p, x, y, s) {                         // piedras que orbitan: una por cada ataque cargado (3 + la roca lista)
        const n = p.s.n, t = frame * .06, lista = n >= PHI_ROCA_CADA - 1;
        for (let i = 0; i < n; i++) { const a = t + i * (6.283 / Math.max(3, n)), rr = 23; phiPiedra(c, Math.cos(a) * rr, 2 + Math.sin(a) * rr * .55, lista ? 4.6 : 3.2, a * 2, PHI_ROSA); }
      },
    },
  },
});
