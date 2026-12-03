// ═══════════════════════════════════════════════════════
//  NILO · guerrero · alcance medio · velocidad        (antes "Velocista")
//  css asociado: css/personajes/nilo.css
//  Recurso: inercia (0-16). Crece al correr y se suma al daño del Dash.
// ═══════════════════════════════════════════════════════
const NILO_INERCIA_MAX = 16;

registrarPersonaje("nilo", {
  nombre:    "Nilo",
  categoria: "guerrero",
  alcance:   "corto",
  color:     "#44ffcc",
  icono:     "🐧",
  imagen:    "imagenes/nilo.png",
  lore:      "Modificado genéticamente en una instalación secreta. Su velocidad supera a cualquier ser vivo conocido en el planeta.",

  stats: { vida: 57, resistencia: 38, ataque: 80, magia: 45 },

  arena: {
    hp: 210, spd: 3.9, hat: "#003322", body: "#001a12",
    pills: [{ t: "Veloz++", c: "#00aa77" }, { t: "Evasión", c: "#008855" }],
    pasiva: "Inercia: es el más veloz y deja un rastro. Mientras corre acumula inercia (hasta +16) que se suma al daño de su Dash. Su ataque normal es una daga muy rápida.",

    ataque: { tipo: "melee", alcance: 46, cd: 24, dano: 6 },

    iniciar(p) { p.s = { inercia: 0, rec: p.recorrido || 0 }; },
    tick(p) {
      const d = (p.recorrido || 0) - p.s.rec; p.s.rec = p.recorrido || 0;
      p.s.inercia = Math.min(NILO_INERCIA_MAX, p.s.inercia + d * .027);
      if (d > 0.5 && Math.random() < .4) addPt(p.cx + (Math.random() - .5) * 20, p.cy + (Math.random() - .5) * 10, "#44ffcc", 0, 0, 2, 12);
    },
    recurso(p) { return { pct: p.s.inercia / NILO_INERCIA_MAX, txt: "💨 +" + Math.floor(p.s.inercia), col: "#44ffcc" }; },

    skills: [
      { e: "🌀", n: "Esquiva", cd: 600, rango: 0, dano: 0, golpes: 0, col: "#44ffcc",
        desc: "1,3 s en los que no recibe ningún daño.",
        usar(p, e, sk) {
          grito(p, "🌀 ESQUIVA!", "#44ffcc"); sfx("dodge"); p.dodging = true; p.dodgeT = 80; estado(p, "vel", 1.2, 80);
          addFx(p.cx, p.cy, "#44ffcc", "buff_ring"); for (let i = 0; i < 8; i++) addPt(p.cx, p.cy, "#44ffcc", (Math.random() - .5) * 6, (Math.random() - .5) * 6, 3, 22);
        } },
      { e: "💨", n: "Dash", cd: 300, rango: 240, dano: 18, golpes: 1, col: "#22ddaa",
        desc: "Se lanza contra el rival (máx. 240 px): daño + inercia y lo empuja. Si lo estrella contra un muro, lo inmoviliza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango), bonus = Math.floor(p.s.inercia);
          grito(p, bonus > 0 ? "💨 DASH +" + bonus + "!" : "💫 DASH!", "#44ffcc"); sfx("dash_hit"); p.s.inercia = 0;
          let golpeo = false;
          dash(p, { ang: a.ang, dist: Math.max(70, Math.min(sk.rango, a.d)), frames: 14,
            alFrame(pp) {
              addPt(pp.cx, pp.cy, "#44ffcc", 0, 0, 3, 14);
              if (!golpeo && !e.dead && dst(pp, e) < 44) {
                golpeo = true; dmgP(e, sk.dano + bonus, pp); addFx(e.cx, e.cy, "#22ddaa"); pp.imp = null;
                empujar(e, a.ang, 90, 8, (en, choco) => { if (choco) { inmovilizar(en, 90); dmgP(en, 8, p); addFl(en.cx, en.cy - 16, "💥 MURO!", "#44ffcc"); shk(5, 12); sfx("boom"); } });
              }
            } });
        } },
      { e: "⚡", n: "Furia Veloz", cd: 1020, rango: 160, dano: 12, golpes: 5, col: "#aaffee",
        desc: "Explosión a su alrededor y 5 embestidas seguidas contra el rival si está a menos de 160 px.",
        usar(p, e, sk) {
          grito(p, "⚡ FURIA VELOZ!", "#aaffee"); sfx("frenzy"); shk(5, 12); explosion(p.cx, p.cy, "#44ffcc"); addFx(p.cx, p.cy, "#44ffcc", "explosion");
          areaDano(p, p.cx, p.cy, 90, 16);
          for (let i = 1; i <= 5; i++) luego(i * 16, () => {
            const en = enemigoDe(p); if (en.dead || p.dead || dst(p, en) > sk.rango) return;
            const ang = Math.atan2(en.cy - p.cy, en.cx - p.cx);
            if (dst(p, en) > 50) dash(p, { ang, dist: Math.min(70, dst(p, en) - 40), frames: 5 });
            addPt(p.cx, p.cy, "#44ffcc", 0, 0, 4, 20);
            luego(5, () => { if (!p.dead && !en.dead && dst(p, en) < 62) { dmgP(en, sk.dano, p); addFx(en.cx, en.cy, "#44ffcc"); sfx("frenzy"); } }, p);
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#44ffcc",
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 2, y + s / 2 - 4, 1, x + s / 2, y + s / 2, s * .48); bg.addColorStop(0, "#0a2820"); bg.addColorStop(1, "#001a12");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .42, s * .55, 0, 0, 6.283); c.fill();
        c.shadowColor = "#44ffcc"; c.shadowBlur = 10; c.strokeStyle = "#44ffcc88"; c.lineWidth = 1.5; c.stroke(); c.shadowBlur = 0;
        if (p.dodging || p.imp) { c.strokeStyle = "rgba(68,255,204,.2)"; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 5 - i * 7, y + s * .2 + i * 9); c.lineTo(x - 5 - i * 7 - 18, y + s * .2 + i * 9); c.stroke(); } }
        return true;
      },
    },
  },
});
