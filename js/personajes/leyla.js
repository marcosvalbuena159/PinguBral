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

// ── visuales: espejos, cristales rotos y ecos plateados (solo dibujo: sin Math.random ni cambios de juego) ──
function leyH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function leyFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: "#cfe8ff", t: "leyFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// copia exacta de las partículas (y el temblor) de explosion() sin el estallido genérico: mismas llamadas a Math.random que el original
function leyChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// espejo oval con marco plateado y un destello diagonal
function leyEspejo(c, x, y, rx, ry, a, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.globalAlpha = a;
  const g = c.createLinearGradient(-rx, -ry, rx, ry); g.addColorStop(0, "rgba(240,248,255,.9)"); g.addColorStop(.5, "rgba(150,190,230,.55)"); g.addColorStop(1, "rgba(235,245,255,.85)");
  c.fillStyle = g; c.strokeStyle = "#f0f8ff"; c.lineWidth = 2.4; c.shadowColor = "#cfe8ff"; c.shadowBlur = 10; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.283); c.fill(); c.stroke();
  c.shadowBlur = 0; c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.moveTo(-rx * .55, ry * .2); c.lineTo(-rx * .25, -ry * .75); c.lineTo(-rx * .08, -ry * .75); c.lineTo(-rx * .38, ry * .2); c.closePath(); c.fill();
  c.restore();
}
// esquirlas de cristal que salen disparadas de un punto
function leyEsquirlas(c, x, y, k, n, seed, R, a) {
  const e = 1 - Math.pow(1 - k, 2.2);
  for (let i = 0; i < n; i++) {
    const an = i / n * 6.283 + leyH(seed + i) * 1.1, r = R * (.4 + .6 * leyH(seed + i + 5)) * e, sz = 3 + leyH(seed + i + 11) * 3.4;
    c.save(); c.translate(x + Math.cos(an) * r, y + Math.sin(an) * r + k * 6); c.rotate(an + k * 5 * (i % 2 ? 1 : -1)); c.globalAlpha = a;
    const g = c.createLinearGradient(-sz, -sz, sz, sz); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#9fd0ff"); c.fillStyle = g; c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = .8; c.shadowColor = "#cfe8ff"; c.shadowBlur = 6;
    c.beginPath(); c.moveTo(sz * 1.5, 0); c.lineTo(-sz * .7, sz * .9); c.lineTo(-sz * .9, -sz * .5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
}
function leyGrietas(c, x, y, R, k, n, seed, a) {   // grietas de cristal desde un punto
  const g = Math.min(1, k * 2.4); c.lineCap = "round"; c.lineJoin = "miter";
  for (let i = 0; i < n; i++) {
    const a0 = i / n * 6.283 + (leyH(seed + i) - .5) * .7, L = R * (.55 + .45 * leyH(seed + i + 9)) * g, pts = [[x, y]];
    for (let j = 1; j <= 3; j++) { const aa = a0 + (leyH(seed + i * 3 + j) - .5) * .8; pts.push([x + Math.cos(aa) * L * j / 3, y + Math.sin(aa) * L * j / 3]); }
    c.shadowColor = "#9fd0ff"; c.shadowBlur = 6; c.globalAlpha = .8 * a; c.strokeStyle = "#cfe8ff"; c.lineWidth = 2.2; c.beginPath(); pts.forEach((q, j) => { if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke();
    c.shadowBlur = 0; c.globalAlpha = a; c.strokeStyle = "#ffffff"; c.lineWidth = .8; c.stroke();
  }
}
// golpe del puñal: una grieta de cristal y un destello donde pega
function leyVidrio(x, y, ang) {
  leyFx(x, y, 14, (c, k, a) => {
    leyGrietas(c, x, y, 17, k, 5, x * .3 + y * .1, a);
    c.save(); c.translate(x, y); c.rotate(ang + 1.1); c.globalAlpha = a; c.fillStyle = "#ffffff"; c.shadowColor = "#cfe8ff"; c.shadowBlur = 8; const L = 20 * Math.min(1, k * 3);
    c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -2.6 * (1 - k), L, 0); c.quadraticCurveTo(0, 2.6 * (1 - k), -L, 0); c.fill(); c.restore();
  });
}
// al copiar el ataque del rival: un espejo aparece un instante delante de ella
function leyCopia(p, e) {
  const f = e && e.cx >= p.cx ? 1 : -1;
  leyFx(p.cx, p.cy, 20, (c, k, a) => {
    const sc = Math.min(1, k * 4); leyEspejo(c, p.cx + f * 22, p.cy - 3, 7 * sc, 13 * sc, Math.min(1, a * 2.4), f * .2);
    leyEsquirlas(c, p.cx + f * 22, p.cy - 3, k, 5, f + 3, 20, Math.max(0, (k - .5) * 2) * a * 2);
  });
}
// Destello Espejo: la silueta se queda como un eco de cristal; un rayo plateado marca la dirección
function leyEco(pp) {
  const x = pp.cx, y = pp.cy;
  leyFx(x, y, 16, (c, k, a) => {
    c.globalAlpha = a * .5; const g = c.createLinearGradient(x - 12, y, x + 12, y); g.addColorStop(0, "#ffffff"); g.addColorStop(.5, "#9fd0ff"); g.addColorStop(1, "#ffffff");
    c.fillStyle = g; c.shadowColor = "#cfe8ff"; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y + 2, 12 * (1 - k * .3), 15, 0, 0, 6.283); c.fill();
    c.shadowBlur = 0; c.globalAlpha = a * .9; c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(x - 5, y + 10); c.lineTo(x - 1, y - 12); c.lineTo(x + 2, y - 12); c.lineTo(x - 2, y + 10); c.closePath(); c.fill();
  });
}
function leyRayo(p, ang) {
  const x = p.cx, y = p.cy;
  leyFx(x, y, 12, (c, k, a) => {
    const L = 80 * Math.min(1, k * 3), g = c.createLinearGradient(x, y, x + Math.cos(ang) * L, y + Math.sin(ang) * L); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255," + a.toFixed(2) + ")");
    c.strokeStyle = g; c.lineWidth = 5 * (1 - k * .6); c.lineCap = "round"; c.shadowColor = "#9fd0ff"; c.shadowBlur = 10; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); c.stroke();
  });
}
function leyMina(x, y) {   // al dejar la mina: un disco de espejo asoma con destellos
  leyFx(x, y, 22, (c, k, a) => {
    c.globalAlpha = a; c.strokeStyle = "#cfe8ff"; c.lineWidth = 2; c.shadowColor = "#cfe8ff"; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y, 8 + 16 * k, (8 + 16 * k) * .6, 0, 0, 6.283); c.stroke();
    for (let i = 0; i < 4; i++) { const an = i * 1.571 + k * 2; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x + Math.cos(an) * (6 + 10 * k), y + Math.sin(an) * (6 + 10 * k) * .6, 1.8 * (1 - k), 0, 6.283); c.fill(); }
  });
}
// la mina explota como un espejo que se hace añicos
function leyEstalla(x, y, R) {
  leyFx(x, y, 34, (c, k, a) => {
    if (k < .3) { const g = c.createRadialGradient(x, y, 2, x, y, R * (.4 + k * 2)); g.addColorStop(0, "rgba(255,255,255," + (.9 * (1 - k / .3)).toFixed(2) + ")"); g.addColorStop(1, "rgba(207,232,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * (.4 + k * 2), 0, 6.283); c.fill(); }
    leyGrietas(c, x, y, R, k, 9, x * .2 + y * .3, a);
    c.globalAlpha = a * .8; c.strokeStyle = "#e8f4ff"; c.lineWidth = 2.4; c.shadowColor = "#cfe8ff"; c.shadowBlur = 8; c.beginPath(); c.arc(x, y, R * (1 - Math.pow(1 - Math.min(1, k * 1.8), 2)), 0, 6.283); c.stroke();
    leyEsquirlas(c, x, y, k, 14, x * .1 + y * .2, R * 1.2, a);
  });
}
// Reflejo: un gran espejo muestra la silueta del rival y se rompe hacia ella
function leyReflejo(p, e) {
  const f = e && e.cx >= p.cx ? 1 : -1, col = (e && e.color) || "#cfe8ff";
  leyFx(p.cx, p.cy, 34, (c, k, a) => {
    const x = p.cx + f * 34, y = p.cy - 4, sc = Math.min(1, k * 4), quiebra = k > .62;
    if (!quiebra) {
      leyEspejo(c, x, y, 13 * sc, 24 * sc, Math.min(1, a * 3), f * .15);
      c.save(); c.globalAlpha = Math.min(1, a * 2.5) * .75; c.fillStyle = col; c.beginPath(); c.ellipse(x, y + 4, 7 * sc, 10 * sc, 0, 0, 6.283); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x - f * 1.5, y - 1, 1.3 * sc, 0, 6.283); c.fill(); c.restore();
      if (k > .45) leyGrietas(c, x, y, 20, (k - .45) * 4, 5, 7.7, Math.min(1, a * 3));
    } else { const q = (k - .62) / .38; leyEsquirlas(c, x, y, q, 16, 4.4, 40, 1 - q); }
    c.globalAlpha = a * .6; c.strokeStyle = "#cfe8ff"; c.lineWidth = 2; c.shadowColor = "#cfe8ff"; c.shadowBlur = 8; c.beginPath(); c.ellipse(p.cx, p.cy + 10, 10 + 20 * k, (10 + 20 * k) * .5, 0, 0, 6.283); c.stroke();
  });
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
      alGolpear(p, e) { addPt(e.cx, e.cy, "#cfe8ff", 0, -1, 2, 14); leyVidrio(e.cx, e.cy, Math.atan2(e.cy - p.cy, e.cx - p.cx)); },
    },

    // Cada 3.er golpe a un jugador usa el ataque normal del rival (gancho del motor)
    ataqueEspecial(p, e, A0) {
      if (p.s.golpesL < 2 || !e.A) return A0;
      leylaPrepararCopia(p, e);
      grito(p, "🪞 COPIA " + e.name.toUpperCase(), "#cfe8ff"); leyCopia(p, e);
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
          const a = apuntar(p, e, sk.rango); grito(p, "⚡ DESTELLO!", "#9fd0ff"); sfx("dodge"); leyRayo(p, a.ang);
          const dist = a.ve ? clamp(a.d - 34, 20, sk.rango) : sk.rango * .6;
          let golpeo = false;
          dash(p, { ang: a.ang, dist, frames: 9, alFrame(pp) {
            addPt(pp.cx, pp.cy, "#cfe8ff", 0, 0, 3, 14); leyEco(pp);
            if (!golpeo && a.ve && !e.dead && dst(pp, e) < CS + 10) { golpeo = true; dmgP(e, sk.dano, pp); leyVidrio(e.cx, e.cy, a.ang); pp.imp = null; }   // se detiene al tocarlo
          } });
          p.s.rapidos = LEYLA_RAPIDOS; p.s.rapT = 300; p.atkT = Math.min(p.atkT, 6);
        } },
      { e: "💣", n: "Mina Espejo", cd: 300, rango: 0, dano: 45, golpes: 1, col: "#cfe8ff",
        desc: "Deja una mina en el suelo (se arma en 0,5 s). Si el rival la pisa explota: daño en área y lo ralentiza. Si nadie la pisa se acumulan hasta 6; la 7.ª reemplaza a la más vieja.",
        usar(p, e, sk) {
          p.s.minas = p.s.minas.filter(z => zonas.includes(z));
          if (p.s.minas.length >= LEYLA_MINAS_MAX) { const vieja = p.s.minas.shift(); vieja.t = 0; }
          grito(p, "💣 MINA!", "#cfe8ff"); sfx("bomb"); leyMina(p.cx, p.cy);
          const m = zona({ x: p.cx, y: p.cy, r: 26, t: 99999, cada: 1, dueno: p, edad: 0,
            alTick(z) {
              z.edad++;
              const en = enemigoDe(p);
              if (z.edad < 30 || en.dead || en.jumping || en.dodging || en.invincible > 0) return;
              if (Math.hypot(en.cx - z.x, en.cy - z.y) < 26) {         // el rival la pisó
                leyChispas(z.x, z.y, "#cfe8ff"); leyEstalla(z.x, z.y, 58); shk(5, 12); sfx("boom");
                if (areaDano(p, z.x, z.y, 58, sk.dano)) { estado(en, "slow", .6, 70); addFl(en.cx, en.cy - 18, "💣 ¡PISÓ UNA MINA!", "#cfe8ff"); }
                z.t = 0;
              }
            },
            dib(c, z) {                                           // disco de espejo con facetas: se arma en 0,5 s y entonces brilla
              const lista = z.edad >= 30, k = Math.min(1, z.edad / 30), t = frame;
              c.save(); c.translate(z.x, z.y); c.globalAlpha = lista ? 1 : .4 + .4 * k; c.shadowColor = "#cfe8ff"; c.shadowBlur = lista ? 10 : 3;
              const g = c.createRadialGradient(-2, -2, 1, 0, 0, 10); g.addColorStop(0, "#ffffff"); g.addColorStop(.6, "#bcdcff"); g.addColorStop(1, "#6f93bb");
              c.fillStyle = g; c.beginPath(); c.arc(0, 0, 9, 0, 6.283); c.fill(); c.shadowBlur = 0;
              c.strokeStyle = "rgba(40,60,90,.5)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 1.047 + .3; c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(-Math.cos(a) * 9, -Math.sin(a) * 9); } c.stroke();
              if (lista) { const a = t * .05; c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.lineTo(Math.cos(a + 1.57) * 2, Math.sin(a + 1.57) * 2); c.lineTo(Math.cos(a + 3.14) * 11, Math.sin(a + 3.14) * 11); c.lineTo(Math.cos(a + 4.71) * 2, Math.sin(a + 4.71) * 2); c.closePath(); c.globalAlpha = .55; c.fill(); c.globalAlpha = 1; }
              else { c.strokeStyle = "#ffffff"; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 12, -1.5708, -1.5708 + 6.283 * k); c.stroke(); }
              c.fillStyle = "#1a2230"; c.beginPath(); c.arc(0, 0, 4, 0, 6.283); c.fill();
              if (lista && Math.floor(t / 20) % 2) { c.fillStyle = "#ff5a5a"; c.beginPath(); c.arc(0, 0, 2.4, 0, 6.283); c.fill(); }
              c.restore();
            } });
          p.s.minas.push(m);
        } },
      { e: "🪞", n: "Reflejo", cd: 1500, rango: 0, dano: 0, golpes: 0, col: "#cfe8ff", copiable: false,
        desc: "Copia la definitiva del rival y la lanza al instante, con su alcance y su daño. Su enfriamiento será el de la habilidad copiada. (No copia el cambio de arma de Adriana ni otro Reflejo.)",
        usar(p, e, sk) {
          const su = e.skills[2];
          if (e.dead || !su || su.copiable === false) { grito(p, "Nada que copiar", "#999"); return false; }   // no gasta el enfriamiento
          leylaPrepararCopia(p, e);
          grito(p, "🪞 REFLEJO: " + su.n, "#cfe8ff"); leyReflejo(p, e); sfx("buff");
          const r = su.usar(p, e, su);
          if (r === false) return false;
          return typeof r === "number" ? r : su.cd;   // el enfriamiento es el de la habilidad copiada
        } },
    ],

    dibujo: {
      ojo: "#cfe8ff",
      aura(c, p, x, y, s) {
        const cx = x + s / 2, cy = y + s / 2;
        if (p.s.golpesL >= 2) {   // el próximo golpe es una copia: tres fragmentos de espejo giran y un anillo plateado late
          c.save(); c.strokeStyle = "rgba(207,232,255,.7)"; c.lineWidth = 1.6; c.shadowColor = "#cfe8ff"; c.shadowBlur = 12;
          c.beginPath(); c.arc(cx, cy, s / 2 + 8 + Math.sin(frame * .3) * 2, 0, 6.283); c.stroke(); c.shadowBlur = 8;
          for (let i = 0; i < 3; i++) { const an = frame * .07 + i * 2.094; c.save(); c.translate(cx + Math.cos(an) * (s / 2 + 9), cy + Math.sin(an) * (s / 2 + 9)); c.rotate(an + 1.57); c.fillStyle = "rgba(240,248,255,.9)"; c.beginPath(); c.moveTo(0, -6); c.lineTo(3.4, 1); c.lineTo(0, 5); c.lineTo(-3.4, 1); c.closePath(); c.fill(); c.fillStyle = "rgba(150,190,230,.6)"; c.beginPath(); c.moveTo(0, -6); c.lineTo(3.4, 1); c.lineTo(0, 1); c.closePath(); c.fill(); c.restore(); }
          c.restore();
        } else if (p.s.golpesL === 1) { c.save(); c.strokeStyle = "rgba(207,232,255,.28)"; c.lineWidth = 1.4; c.setLineDash([3, 5]); c.lineDashOffset = -frame * .3; c.beginPath(); c.arc(cx, cy, s / 2 + 8, 0, 6.283); c.stroke(); c.restore(); }
        if (p.s.rapidos > 0) { c.strokeStyle = "rgba(159,208,255,.7)"; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - p.facing * (s * .6 + i * 5), cy - 8 + i * 8); c.lineTo(cx - p.facing * (s * 1.1 + i * 5), cy - 8 + i * 8); c.stroke(); } }
      },
      extra(c, p, x, y, s) {   // espejo de mano
        const f = p.facing > 0 ? 1 : -1, mx = x + s / 2 + f * s * .58, my = y + s * .52;
        c.strokeStyle = "#8fb4dd"; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my + 5); c.lineTo(mx - f * 3, my + 13); c.stroke();
        c.fillStyle = "#e8f4ff"; c.shadowColor = "#cfe8ff"; c.shadowBlur = 6; c.beginPath(); c.ellipse(mx, my, 5, 6.5, 0, 0, 6.283); c.fill();
        c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.ellipse(mx - 1.5, my - 2, 1.5, 2.5, .4, 0, 6.283); c.fill(); c.shadowBlur = 0;
        const gl = (frame % 120) / 120; if (gl < .3) { const q = gl / .3; c.save(); c.globalAlpha = Math.sin(q * 3.14); c.fillStyle = "#fff"; c.translate(mx - 5 + q * 10, my - 5 + q * 9); c.beginPath(); c.moveTo(0, -4); c.lineTo(1, 0); c.lineTo(0, 4); c.lineTo(-1, 0); c.closePath(); c.fill(); c.rotate(1.57); c.beginPath(); c.moveTo(0, -4); c.lineTo(1, 0); c.lineTo(0, 4); c.lineTo(-1, 0); c.closePath(); c.fill(); c.restore(); }
      },
    },
  },
});
