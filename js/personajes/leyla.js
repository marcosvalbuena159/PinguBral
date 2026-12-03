// ═══════════════════════════════════════════════════════
//  LEYLA · "la espejos" · guerrera · alcance corto · copia al rival
//  css asociado: css/personajes/leyla.css
//
//  Pasiva (ataque normal): puñal de cristal. Cada 3.er golpe COPIA el ataque normal del rival
//                          (si el rival dispara, ese tercer golpe es un disparo suyo).
//  Q  Destello Espejo → dash hacia el rival y sus próximos 2 golpes son más rápidos
//  W  Mina Espejo     → deja una mina en el suelo; explota si el rival la pisa. Acumula hasta 6
//  E  Reflejo         → copia la definitiva del rival y la usa al instante
//
//  CÓMO COPIA (para quien quiera tocar esto):
//    · Usa el MISMO código del rival, pero ejecutado por Leyla. Para que no falle, Leyla "hereda" los
//      campos de estado del rival (p.s) la primera vez que copia (leylaPrepararCopia).
//    · Una habilidad se puede copiar si no declara `copiable: false` (el Reflejo y el cambio de arma
//      de Adriana no se pueden copiar) y su código no depende de un tick() propio del personaje.
//    · El enfriamiento del Reflejo pasa a ser el de la definitiva copiada.
// ═══════════════════════════════════════════════════════
const LEYLA_MINAS_MAX = 6;     // minas que pueden acumularse en el campo
const LEYLA_RAPIDOS = 2;       // golpes rápidos que da Destello Espejo
const LEYLA_RAPIDEZ = 0.4;     // entre los dos golpes rápidos su enfriamiento de ataque queda al 40 %

function leylaPrepararCopia(p, e) {
  if (p.s.copiaDe === e.ck) return;
  const molde = Object.create(p); molde.s = {};
  if (e.def.arena.iniciar) e.def.arena.iniciar(molde, false);          // crea el estado "de fábrica" del rival
  for (const k in molde.s) if (!(k in p.s)) p.s[k] = molde.s[k];       // nunca pisa los campos propios de Leyla
  p.s.copiaDe = e.ck;
}

registrarPersonaje("leyla", {
  nombre:    "Leyla",
  categoria: "guerrero",
  alcance:   "corto",
  color:     "#cfe8ff",
  icono:     "🐧",
  imagen:    "imagenes/leyla.png",
  lore:      "La espejos. Lo que ve, lo hace suyo: el golpe que le lanzan, el poder que le muestran. Contra ella nunca peleas solo: peleas también contra ti mismo.",

  stats: { vida: 62, resistencia: 48, ataque: 84, magia: 58 },

  arena: {
    hp: 270, spd: 3.2, hat: "#33404f", body: "#161d28",
    pills: [{ t: "Guerrero", c: "#8fb4dd" }, { t: "Espejos", c: "#6f93bb" }, { t: "Corto alcance", c: "#557799" }],
    pasiva: "Puñal de cristal: ataque cuerpo a cuerpo. Cada 3.er golpe copia el ataque normal del rival (si dispara, dispara; si golpea, golpea).",

    ataque: {
      tipo: "melee", alcance: 54, cd: 32, dano: 11,
      alGolpear(p, e) { addPt(e.cx, e.cy, "#cfe8ff", 0, -1, 2, 14); },
    },

    // Cada 3.er golpe a un jugador usa el ataque normal del rival (gancho del motor)
    ataqueEspecial(p, e, A0) {
      if (p.s.golpesL < 2 || !e.A) return A0;
      leylaPrepararCopia(p, e);
      grito(p, "🪞 COPIA " + e.name.toUpperCase(), "#cfe8ff"); anillo(p.cx, p.cy, 30, "#cfe8ff", 14);
      return e.A;
    },
    // Tras cada ataque: cuenta el golpe y aplica la rapidez de Destello Espejo (gancho del motor)
    alAtacar(p, e, A, obj) {
      if (obj === "jugador") p.s.golpesL = p.s.golpesL >= 2 ? 0 : p.s.golpesL + 1;
      if (p.s.rapidos > 0 && --p.s.rapidos > 0) p.atkT = Math.round(p.A.cd * LEYLA_RAPIDEZ);   // el 1.º golpe sale casi al instante (Q) y el 2.º va con el enfriamiento corto
    },

    iniciar(p) { p.s = { golpesL: 0, rapidos: 0, rapT: 0, minas: [], copiaDe: null }; },
    tick(p) { if (p.s.rapT > 0 && --p.s.rapT <= 0) p.s.rapidos = 0; },
    recurso(p) {
      const n = p.s.minas.filter(z => zonas.includes(z)).length;
      return { pct: p.s.golpesL / 3, txt: "🪞 " + p.s.golpesL + "/3   💣 " + n + "/" + LEYLA_MINAS_MAX + (p.s.rapidos > 0 ? "   ⚡x" + p.s.rapidos : ""), col: "#cfe8ff" };
    },

    skills: [
      { e: "⚡", n: "Destello Espejo", cd: 300, rango: 230, dano: 14, golpes: 1, col: "#9fd0ff",
        desc: "Dash hacia el rival (hasta 230 px; si lo alcanza le hace daño) y sus próximos 2 golpes salen mucho más rápido.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "⚡ DESTELLO!", "#9fd0ff"); sfx("dodge");
          const dist = a.ve ? clamp(a.d - 34, 20, sk.rango) : sk.rango * .6;
          let golpeo = false;
          dash(p, { ang: a.ang, dist, frames: 9, alFrame(pp) {
            addPt(pp.cx, pp.cy, "#cfe8ff", 0, 0, 3, 14);
            if (!golpeo && a.ve && !e.dead && dst(pp, e) < CS + 10) { golpeo = true; dmgP(e, sk.dano, pp); addFx(e.cx, e.cy, "#cfe8ff"); pp.imp = null; }   // se detiene al tocarlo
          } });
          p.s.rapidos = LEYLA_RAPIDOS; p.s.rapT = 300; p.atkT = Math.min(p.atkT, 6);
        } },
      { e: "💣", n: "Mina Espejo", cd: 300, rango: 0, dano: 45, golpes: 1, col: "#cfe8ff",
        desc: "Deja una mina en el suelo (se arma en 0,5 s). Si el rival la pisa explota: daño en área y lo ralentiza. Si nadie la pisa se acumulan hasta 6; la 7.ª reemplaza a la más vieja.",
        usar(p, e, sk) {
          p.s.minas = p.s.minas.filter(z => zonas.includes(z));
          if (p.s.minas.length >= LEYLA_MINAS_MAX) { const vieja = p.s.minas.shift(); vieja.t = 0; }
          grito(p, "💣 MINA!", "#cfe8ff"); sfx("bomb");
          const m = zona({ x: p.cx, y: p.cy, r: 26, t: 99999, cada: 1, dueno: p, edad: 0,
            alTick(z) {
              z.edad++;
              const en = enemigoDe(p);
              if (z.edad < 30 || en.dead || en.jumping || en.dodging || en.invincible > 0) return;
              if (Math.hypot(en.cx - z.x, en.cy - z.y) < 26) {         // el rival la pisó
                explosion(z.x, z.y, "#cfe8ff"); addFx(z.x, z.y, "#ffffff", "shockwave"); shk(5, 12); sfx("boom");
                if (areaDano(p, z.x, z.y, 58, sk.dano)) { estado(en, "slow", .6, 70); addFl(en.cx, en.cy - 18, "💣 ¡PISÓ UNA MINA!", "#cfe8ff"); }
                z.t = 0;
              }
            },
            dib(c, z) {
              const lista = z.edad >= 30;
              c.fillStyle = lista ? "rgba(207,232,255,.9)" : "rgba(207,232,255,.35)"; c.shadowColor = "#cfe8ff"; c.shadowBlur = lista ? 8 : 2;
              c.beginPath(); c.arc(z.x, z.y, 8, 0, 6.283); c.fill();
              c.fillStyle = "#1a2230"; c.beginPath(); c.arc(z.x, z.y, 5, 0, 6.283); c.fill();
              if (lista && Math.floor(frame / 20) % 2) { c.fillStyle = "#ff5a5a"; c.beginPath(); c.arc(z.x, z.y, 2.4, 0, 6.283); c.fill(); }
            } });
          p.s.minas.push(m);
        } },
      { e: "🪞", n: "Reflejo", cd: 1500, rango: 0, dano: 0, golpes: 0, col: "#cfe8ff", copiable: false,
        desc: "Copia la definitiva del rival y la lanza al instante, con su alcance y su daño. Su enfriamiento será el de la habilidad copiada. (No copia el cambio de arma de Adriana ni otro Reflejo.)",
        usar(p, e, sk) {
          const su = e.skills[2];
          if (e.dead || !su || su.copiable === false) { grito(p, "Nada que copiar", "#999"); return false; }   // no gasta el enfriamiento
          leylaPrepararCopia(p, e);
          grito(p, "🪞 REFLEJO: " + su.n, "#cfe8ff"); addFx(p.cx, p.cy, "#cfe8ff", "buff_ring"); sfx("buff");
          const r = su.usar(p, e, su);
          if (r === false) return false;
          return typeof r === "number" ? r : su.cd;   // el enfriamiento es el de la habilidad copiada
        } },
    ],

    dibujo: {
      ojo: "#cfe8ff",
      aura(c, p, x, y, s) {
        const cx = x + s / 2, cy = y + s / 2;
        if (p.s.golpesL >= 2) {   // el próximo golpe es una copia: destello plateado
          c.strokeStyle = "rgba(207,232,255,.85)"; c.lineWidth = 2; c.shadowColor = "#cfe8ff"; c.shadowBlur = 12;
          c.beginPath(); c.arc(cx, cy, s / 2 + 8 + Math.sin(frame * .3) * 2, 0, 6.283); c.stroke(); c.shadowBlur = 0;
        }
        if (p.s.rapidos > 0) { c.strokeStyle = "rgba(159,208,255,.7)"; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - p.facing * (s * .6 + i * 5), cy - 8 + i * 8); c.lineTo(cx - p.facing * (s * 1.1 + i * 5), cy - 8 + i * 8); c.stroke(); } }
      },
      extra(c, p, x, y, s) {   // espejo de mano
        const f = p.facing > 0 ? 1 : -1, mx = x + s / 2 + f * s * .58, my = y + s * .52;
        c.strokeStyle = "#8fb4dd"; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my + 5); c.lineTo(mx - f * 3, my + 13); c.stroke();
        c.fillStyle = "#e8f4ff"; c.shadowColor = "#cfe8ff"; c.shadowBlur = 6; c.beginPath(); c.ellipse(mx, my, 5, 6.5, 0, 0, 6.283); c.fill();
        c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.ellipse(mx - 1.5, my - 2, 1.5, 2.5, .4, 0, 6.283); c.fill(); c.shadowBlur = 0;
      },
    },
  },
});
