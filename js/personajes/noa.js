// ═══════════════════════════════════════════════════════
//  NOA · tanque · alcance corto · "la cambiaformas"
//  css asociado: css/personajes/noa.css
//
//  Pasiva (ataque normal, cuerpo a cuerpo): puñetazo. Según la FORMA que tenga cambia cómo pega.
//  Solo tiene UNA forma a la vez: cada habilidad la reemplaza (y la forma termina sola a los pocos segundos).
//  Q  Oso Pequeño      se vuelve un osito diminuto y RÁPIDO: corre mucho más y ataca casi al doble de velocidad
//                      (si el rival está lejos, se lanza a morderlo). Es más frágil: no recibe menos daño.
//  W  Mimetismo        se convierte en el OBJETO MÁS CERCANO (roca, bloque o arbusto) y se camufla: el rival no la ve ni le
//                      apunta (salvo a menos de 56 px). Va a la mitad de velocidad. Su primer golpe sale de la EMBOSCADA:
//                      mucho más daño y aturde; al golpear, el camuflaje se rompe.
//  E  Titán de Metal   se vuelve un GIGANTE de metal: recibe muchísimo menos daño, pega mucho más fuerte, no la frenan ni
//                      aturden y sus espinas dañan a quien la golpea. Va más lenta. Pisotón al transformarse.
//
//  Solo el ataque normal daña la base. Las habilidades NO.
//  Números a tocar: la tabla NOA_F y las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const NOA_COL = "#d9a066";

// red = daño recibido (×) · spd = velocidad (×) · dano / cd = daño y enfriamiento del ataque (×) · alc = alcance extra (px) · esc = tamaño
const NOA_F = {
  osito:  { n: "Oso Pequeño",    e: "🐻", col: "#c98a52", body: "#6b4528", hat: "#4a2e18", t: 390, red: 1.0, spd: 1.4, dano: 1.0, cd: .53, alc: -2, esc: .72 },
  objeto: { n: "Objeto",         e: "🪨", col: "#9aa3ad", body: null,      hat: null,      t: 330, red: 1.0, spd: .5, dano: 1.0, cd: 1.0, alc: 0, camu: true },
  titan:  { n: "Titán de Metal", e: "⚙️", col: "#b7c3d4", body: "#7d8898", hat: "#4a5260", t: 480, red: .50, spd: .74, dano: 1.65, cd: 1.1, alc: 18, esc: 1.75 },
};

const NOA_EMBOSCADA   = 1.9;     // el primer golpe desde el camuflaje hace ×1,9 de daño…
const NOA_EMB_ATURDE  = 30;      // …y aturde 0,5 s
const NOA_TITAN_ESPINA = 3;      // espinas del titán (daño a quien la golpea de cerca)

// ── visuales: metamorfosis, zarpazos, huellas, escombros y vapor (solo dibujo: sin Math.random ni cambios de juego) ──
function noaH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function noaFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: NOA_COL, t: "noaFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function noaPuff(c, x, y, r, a, col) { c.globalAlpha = a; c.fillStyle = col || "#e9e2d2"; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.globalAlpha = a * .5; c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .5, 0, 6.283); c.fill(); }
function noaEstrella(c, x, y, r, a, col) { c.save(); c.globalAlpha = a; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 6; c.translate(x, y); c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .12, -r * .12, r, 0); c.quadraticCurveTo(r * .12, r * .12, 0, r); c.quadraticCurveTo(-r * .12, r * .12, -r, 0); c.quadraticCurveTo(-r * .12, -r * .12, 0, -r); c.fill(); c.restore(); }
function noaEngranaje(c, x, y, r, rot, col, a) {   // tuerca / engranaje pequeño
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = col; c.strokeStyle = "#4a5260"; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283, rr = i % 2 ? r * .78 : r; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#2a3039"; c.beginPath(); c.arc(0, 0, r * .32, 0, 6.283); c.fill(); c.restore();
}
function noaTrozo(c, x, y, r, rot, col, a) {   // esquirla de piedra
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.moveTo(r, 0); c.lineTo(r * .2, r * .9); c.lineTo(-r, r * .3); c.lineTo(-r * .5, -r * .8); c.closePath(); c.fill(); c.restore();
}
// metamorfosis: nube de humo con cintas del color de la nueva forma y detalles propios de cada una
function noaMorph(p, key) {
  const F = NOA_F[key];
  noaFx(p.cx, p.cy, 36, (c, k, a) => {
    const x = p.cx, y = p.cy, e = 1 - Math.pow(1 - Math.min(1, k * 1.5), 2);
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + noaH(i) * .6, d = 6 + 30 * e * (.6 + .4 * noaH(i + 3)); noaPuff(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .8 - k * 6, 8 + 9 * e, a * .55); }
    c.lineCap = "round"; c.shadowColor = F.col; c.shadowBlur = 10;
    for (let j = 0; j < 3; j++) { const r = 14 + 22 * e + j * 3, a0 = k * 9 + j * 2.094; c.globalAlpha = a * .9; c.strokeStyle = F.col; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, a0, a0 + 1.5); c.stroke(); }
    c.shadowBlur = 0;
    if (key === "osito") { for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + k * 2, r = 18 + 22 * e; noaEstrella(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .8, 4 * (1 - k * .6), a, i % 2 ? "#ffe9b8" : "#ffb870"); } }
    else if (key === "objeto") { for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + .3, r = 10 + 26 * e; noaTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .7 + 14 * k * k, 3 + noaH(i) * 2, an + k * 6, i % 2 ? "#9aa3ad" : "#6e7680", a); } }
    else { for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .2, r = 14 + 40 * e; noaEngranaje(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .8 - 6 * k, 4.5 - k * 1.5, an + k * 8, "#b7c3d4", a); }
      c.strokeStyle = "#ffb060"; c.lineWidth = 2; c.shadowColor = "#ff8a30"; c.shadowBlur = 8; for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283, r1 = 12 + 50 * e * (.5 + .5 * noaH(i + 7)), r0 = Math.max(6, r1 - 10); c.globalAlpha = a; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); } }
  });
}
function noaPoof(p, col) {   // la forma termina: pequeña nube y chispas de color
  noaFx(p.cx, p.cy, 22, (c, k, a) => {
    for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283, d = 4 + 20 * k; noaPuff(c, p.cx + Math.cos(an) * d, p.cy + Math.sin(an) * d * .8, 6 + 6 * k, a * .5); }
    for (let i = 0; i < 5; i++) noaEstrella(c, p.cx + Math.cos(i * 1.26) * (8 + 18 * k), p.cy + Math.sin(i * 1.26) * (8 + 18 * k) - 10 * k, 3 * (1 - k), a, col || NOA_COL);
  });
}
// zarpazos del osito: tres rayas paralelas
function noaGarras(x, y, ang) {
  noaFx(x, y, 13, (c, k, a) => {
    const ex = Math.cos(ang + 1.0), ey = Math.sin(ang + 1.0), nx = -ey, ny = ex, L = 24 * Math.min(1, k * 3);
    c.lineCap = "round"; c.shadowColor = "#c98a52"; c.shadowBlur = 6;
    for (let i = -1; i <= 1; i++) { const ox = nx * i * 6, oy = ny * i * 6; c.globalAlpha = a; c.strokeStyle = "#fff4e0"; c.lineWidth = 3 * (1 - k * .5); c.beginPath(); c.moveTo(x + ox - ex * L, y + oy - ey * L); c.quadraticCurveTo(x + ox + nx * 3, y + oy + ny * 3, x + ox + ex * L, y + oy + ey * L); c.stroke(); }
  });
}
// puñetazo: según la forma, un golpe seco, zarpazos o un impacto pesado de metal
function noaGolpe(x, y, key, ang) {
  if (key === "osito") { noaGarras(x, y, ang); return; }
  const titan = key === "titan", col = titan ? "#b7c3d4" : "#f4e4c8";
  noaFx(x, y, titan ? 18 : 12, (c, k, a) => {
    noaEstrella(c, x, y, (titan ? 20 : 13) * (1 - k * .5), a, col);
    c.globalAlpha = a * .8; c.strokeStyle = titan ? "#e8eef6" : "#fff4e0"; c.lineWidth = titan ? 3.4 : 2.2; c.beginPath(); c.arc(x, y, 5 + (titan ? 30 : 20) * k, 0, 6.283); c.stroke();
    if (titan) for (let i = 0; i < 6; i++) { const an = ang + (i - 2.5) * .55, r = 8 + 26 * k; noaTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r + 8 * k * k, 2.6, an + k * 7, "#8d98a8", a); }
  });
}
// huella de pata que se queda en el suelo
function noaHuella(x, y, ang) {
  noaFx(x, y + 8, 38, (c, k, a) => {
    c.save(); c.translate(x, y + 8); c.rotate(ang + 1.57); c.scale(1, .8); c.globalAlpha = a * .55; c.fillStyle = "#6b4528";
    c.beginPath(); c.ellipse(0, 3, 4.6, 3.6, 0, 0, 6.283); c.fill();
    for (let i = -1.5; i <= 1.5; i++) { c.beginPath(); c.ellipse(i * 3.2, -3 - Math.abs(i) * -.6, 1.7, 2.2, 0, 0, 6.283); c.fill(); } c.restore();
  });
}
// emboscada desde el camuflaje: lluvia de esquirlas de roca y un destello con "!"
function noaEmboscada(ee) {
  const x = ee.cx, y = ee.cy;
  noaFx(x, y, 26, (c, k, a) => {
    for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + .4, r = 8 + 34 * (1 - Math.pow(1 - k, 2)) * (.6 + .4 * noaH(i)); noaTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r + 14 * k * k, 3 + noaH(i + 4) * 2.4, an + k * 7, i % 2 ? "#9aa3ad" : "#6e7680", a); }
    noaEstrella(c, x, y, 22 * (1 - k * .5), a, "#eef2f6");
    c.globalAlpha = a; c.fillStyle = "#ffffff"; c.strokeStyle = "#3a4048"; c.lineWidth = 1.2; c.font = "bold 16px Nunito,sans-serif"; c.textAlign = "center"; c.strokeText("!", x, y - 22 - 6 * k); c.fillText("!", x, y - 22 - 6 * k);
  });
}
// Pisotón del Titán: el suelo se resquebraja con brasas, anillo de polvo y escombros
function noaPisoton(p, R) {
  const x = p.cx, y = p.cy;
  noaFx(x, y, 46, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.8), 3);
    c.lineCap = "round"; c.lineJoin = "miter";
    for (let i = 0; i < 11; i++) {
      const an = i / 11 * 6.283 + noaH(i) * .4, L = R * (.4 + .4 * noaH(i + 5)) * e, pts = [[x, y]];
      for (let j = 1; j <= 3; j++) { const aa = an + (noaH(i * 3 + j) - .5) * .5; pts.push([x + Math.cos(aa) * L * j / 3, y + Math.sin(aa) * L * j / 3 * .85]); }
      c.shadowColor = "#ff8a30"; c.shadowBlur = 8; c.globalAlpha = a; c.strokeStyle = "#ff9a40"; c.lineWidth = 3; c.beginPath(); pts.forEach((q, j) => { if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke();
      c.shadowBlur = 0; c.strokeStyle = "#2a3039"; c.lineWidth = 1.4; c.stroke();
    }
    c.globalAlpha = a * .85; c.strokeStyle = "#d6deea"; c.lineWidth = 3.4 * (1 - k * .6) + 1; c.setLineDash([10, 6]); c.lineDashOffset = -k * 50; c.beginPath(); c.ellipse(x, y, R * e, R * e * .85, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283, r = R * .8 * e; noaPuff(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .85 - k * 8, 7 + 8 * k, (1 - k) * .4, "#cfc6b0"); }
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + .5, r = 12 + R * .7 * e * (.5 + .5 * noaH(i + 2)); noaTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .85 - Math.sin(k * 3.14) * 18, 3 + noaH(i) * 2.4, an + k * 6, i % 2 ? "#8d98a8" : "#5c6574", a); }
  });
}
function noaEspinas(src) {   // las espinas del Titán se clavan en quien la golpea
  noaFx(src.cx, src.cy, 12, (c, k, a) => {
    c.fillStyle = "#d6deea"; c.shadowColor = "#b7c3d4"; c.shadowBlur = 6;
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .3, r0 = 6 + 8 * k, r1 = r0 + 9 * Math.min(1, k * 2.5); c.globalAlpha = a; c.beginPath(); c.moveTo(src.cx + Math.cos(an - .12) * r0, src.cy + Math.sin(an - .12) * r0); c.lineTo(src.cx + Math.cos(an) * r1, src.cy + Math.sin(an) * r1); c.lineTo(src.cx + Math.cos(an + .12) * r0, src.cy + Math.sin(an + .12) * r0); c.closePath(); c.fill(); }
  });
}

// ── formas ──────────────────────────────────────────────
function noaBase(p) {
  const a = p.def.arena;
  p.A = Object.assign({}, a.ataque); p.spd = a.spd; p.body = a.body; p.hat = a.hat; p.camu = 0;
}
function noaSalir(p) { if (!p.s.fm) { p.camu = 0; return; } noaPoof(p, NOA_F[p.s.fm].col); p.s.fm = null; p.s.ft = 0; noaBase(p); }
function noaEntrar(p, key) {
  noaSalir(p);
  const F = NOA_F[key], b = p.def.arena.ataque;
  p.s.fm = key; p.s.ft = p.s.ft0 = F.t;
  p.A = Object.assign({}, b, { dano: b.dano * F.dano, cd: Math.round(b.cd * F.cd), alcance: b.alcance + F.alc });
  p.spd = p.def.arena.spd * F.spd;
  p.camu = F.camu ? 1 : 0;
  if (F.body) { p.body = F.body; p.hat = F.hat; }
  noaMorph(p, key);
  for (let i = 0; i < 10; i++) addPt(p.cx, p.cy, F.col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 3, 24);
}
function noaDeLejos(p, e) { return !!e && !e.dead && !hidden(e, p) && dst(p, e) > 120; }

// el obstáculo más cercano (roca, bloque del escenario o arbusto) → { k:'roca'|'bloque'|'arbusto', t }
function noaObjeto(p) {
  let mejor = null, md = 1e9;
  const dist = r => Math.hypot(p.cx - clamp(p.cx, r.x, r.x + r.w), p.cy - clamp(p.cy, r.y, r.y + r.h));
  for (const W of WALLS) {
    if (arteBorde(W)) continue;
    const d = dist(W); if (d < md) { md = d; mejor = { k: W.t === "rock" ? "roca" : "bloque", t: W.t }; }
  }
  for (const B of BUSHES) { const d = dist(B); if (d < md) { md = d; mejor = { k: "arbusto", t: "bush" }; } }
  return mejor || { k: "roca", t: "rock" };
}
const NOA_OBJ_NOMBRE = { roca: "ROCA", bloque: "BLOQUE", arbusto: "ARBUSTO" };

registrarPersonaje("noa", {
  nombre:    "Noa",
  categoria: "tanque",
  alcance:   "corto",
  color:     NOA_COL,
  icono:     "🐧",
  imagen:    "imagenes/noa.png",
  lore:      "Nadie la ha visto con la misma forma dos veces. Un día es un osito que corre más rápido que tú, al siguiente una roca que no estaba ahí, y cuando te das cuenta es una estatua de metal del tamaño de una casa. Dice que no cambia: solo se acuerda de todo lo que fue.",

  stats: { vida: 93, resistencia: 80, ataque: 58, magia: 66 },

  arena: {
    hp: 230, spd: 2.7, hat: "#7a5230", body: "#2c1c0c",
    pills: [{ t: "Tanque", c: "#d9a066" }, { t: "Cambiaformas", c: "#c58a50" }, { t: "Corto alcance", c: "#8d6338" }],
    pasiva: "Cuerpo Mutable: puñetazo cuerpo a cuerpo. Solo tiene UNA forma a la vez (Oso Pequeño, Objeto camuflado o Titán de Metal) y cada forma cambia cómo golpea, cuánto corre y cuánto daño recibe.",

    ataque: {
      tipo: "melee", alcance: 52, cd: 40, dano: 10,
      alGolpear(p, e) { addPt(e.cx, e.cy, p.s.fm ? NOA_F[p.s.fm].col : NOA_COL, 0, -1, 2, 14); noaGolpe(e.cx, e.cy, p.s.fm, Math.atan2(e.cy - p.cy, e.cx - p.cx)); },
    },
    // Desde el camuflaje, el primer golpe es una emboscada
    ataqueEspecial(p, e, A0) {
      if (p.s.fm !== "objeto") return null;
      return Object.assign({}, A0, { dano: A0.dano * NOA_EMBOSCADA, alGolpear(pp, ee) {
        aturdir(ee, NOA_EMB_ATURDE); addFl(ee.cx, ee.cy - 20, "🪨 EMBOSCADA", NOA_F.objeto.col); shk(5, 10); sfx("dash_hit"); noaEmboscada(ee);
        for (let i = 0; i < 8; i++) addPt(ee.cx, ee.cy, NOA_F.objeto.col, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 22);
      } });
    },
    alAtacar(p) { if (p.s.fm === "objeto") { grito(p, "¡SORPRESA!", NOA_F.objeto.col); noaSalir(p); } },   // atacar rompe el camuflaje

    alRecibir(p, src, dano) {
      const k = p.s.fm; if (!k) return dano;
      dano *= NOA_F[k].red;
      if (k === "titan" && src && !src.dead && dst(p, src) < 100) { dmgP(src, NOA_TITAN_ESPINA, p, { dot: true }); noaEspinas(src); }
      return dano;
    },

    iniciar(p) { p.s = { fm: null, ft: 0, ft0: 1, obj: null }; noaBase(p); },
    alMorir(p) { noaSalir(p); p.camu = 0; },
    tick(p) {
      const s = p.s, F = s.fm && NOA_F[s.fm];
      p.escala += ((F && F.esc ? F.esc : 1) - p.escala) * .15;
      if (!F) return;
      if (--s.ft <= 0) { addFl(p.cx, p.cy - 22, "↩ " + F.n + " termina", F.col); noaSalir(p); return; }
      if (s.fm === "titan") { p.stun = 0; p.rooted = 0; if (p.fx.slow) delete p.fx.slow; }
    },
    recurso(p) {
      const F = p.s.fm && NOA_F[p.s.fm];
      return F ? { pct: p.s.ft / p.s.ft0, txt: F.e + " " + F.n + (p.s.fm === "objeto" ? " (ataca para emboscar)" : ""), col: F.col } : { pct: 0, txt: "✨ Sin forma", col: NOA_COL };
    },

    skills: [
      { e: "🐻", n: "Oso Pequeño", cd: 600, rango: 190, dano: 14, golpes: 1, col: "#c98a52",
        desc: "Se vuelve un OSITO diminuto y rápido durante 6,5 s: corre un 40 % más y ataca casi al DOBLE de velocidad (pega algo menos por golpe, pero en total mucho más). Si el rival está lejos, se lanza a morderlo. Es frágil: no recibe menos daño.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          noaEntrar(p, "osito"); grito(p, "🐻 OSITO!", NOA_F.osito.col); sfx("dodge");
          if (noaDeLejos(p, e)) {
            const dist = clamp(a.d - 34, 30, 170); let golpeo = false;
            dash(p, { ang: a.ang, dist, frames: 9, alFrame(pp) {
              addPt(pp.cx, pp.cy, NOA_F.osito.col, 0, 0, 3, 14); if (frame % 3 === 0) noaHuella(pp.cx, pp.cy, a.ang);
              if (!golpeo && !e.dead && dst(pp, e) < CS + 8) { golpeo = true; dmgP(e, sk.dano, pp); noaGarras(e.cx, e.cy, a.ang); pp.imp = null; }
            } });
          }
        } },
      { e: "🪨", n: "Mimetismo", cd: 840, rango: 100, dano: 0, golpes: 0, col: "#9aa3ad",
        desc: "Se convierte en el OBJETO MÁS CERCANO (roca, bloque o arbusto) y se camufla 5,5 s: el rival no la ve ni puede apuntarle (salvo a menos de 56 px). Va a la mitad de velocidad. Su primer golpe es una EMBOSCADA: +90 % de daño y aturde 0,5 s; al golpear se rompe el camuflaje.",
        usar(p, e, sk) {
          const o = noaObjeto(p);
          noaEntrar(p, "objeto"); p.s.obj = o; p.revela = 0;
          grito(p, "🪨 " + NOA_OBJ_NOMBRE[o.k] + "!", NOA_F.objeto.col); sfx("bush");
          for (let i = 0; i < 12; i++) addPt(p.cx, p.cy + 6, i % 2 ? "#cfc6b0" : "#8a8f98", (Math.random() - .5) * 4, -Math.random() * 2.4, 3.4, 26);   // nube de polvo
        } },
      { e: "🤖", n: "Titán de Metal", cd: 1500, rango: 115, dano: 22, golpes: 1, col: "#b7c3d4", copiable: false,
        desc: "Se vuelve un GIGANTE de metal 8 s: recibe un 50 % menos de daño, pega un 65 % más fuerte, tiene escudo, es inmune a aturdimientos y ralentizaciones y sus espinas dañan a quien la golpea de cerca. Va más lenta. Al transformarse da un pisotón que daña y empuja.",
        usar(p, e, sk) {
          noaEntrar(p, "titan"); darEscudo(p, 60, 480, 90); grito(p, "⚙️ TITÁN!", NOA_F.titan.col); sfx("boom"); shk(7, 16);
          areaDano(p, p.cx, p.cy, sk.rango, sk.dano);
          for (const en of enZona(p, p.cx, p.cy, sk.rango)) empujar(en, Math.atan2(en.cy - p.cy, en.cx - p.cx), 60, 12);
          noaPisoton(p, sk.rango);
        } },
    ],

    dibujo: {
      ojo: "#2a1a08",
      // forma(): si es un objeto, dibuja SOLO el objeto (la roca/bloque/arbusto del escenario, en pequeño)
      forma(c, p, X, Y, S) {
        if (p.s.fm !== "objeto") return false;
        const E = ESCENARIOS[escArena], o = p.s.obj || { k: "roca", t: "rock" }, rng = escRng(1337);
        c.save();
        c.fillStyle = E.sombra; c.beginPath(); c.ellipse(1, 12, 15, 5, 0, 0, 6.283); c.fill();
        if (o.k === "arbusto") {
          const A = E.arbusto, hojas = [[-8, 2, 8], [8, 2, 8], [0, -4, 9], [-5, 8, 7], [6, 8, 7], [0, 5, 8]];
          for (const [x, y, r] of hojas) { c.fillStyle = A.b; c.beginPath(); c.arc(x + 1, y + 2, r, 0, 6.283); c.fill(); c.fillStyle = A.a; c.beginPath(); c.arc(x, y, r * .86, 0, 6.283); c.fill(); c.fillStyle = escAlfa(A.luz, .45); c.beginPath(); c.arc(x - r * .28, y - r * .32, r * .38, 0, 6.283); c.fill(); }
        } else if (o.k === "roca") arteRoca(c, { x: -15, y: -11, w: 30, h: 26, t: "rock" }, E, rng);
        else arteBloque(c, { x: -14, y: -12, w: 28, h: 26, t: o.t }, E, rng);
        c.restore();
        return true;
      },
      suelo(c, p) {                                          // Titán: el suelo bajo sus pies brilla al rojo y se agrieta
        if (p.dead || !p.s || p.s.fm !== "titan") return;
        const g = c.createRadialGradient(p.cx, p.cy + 12, 4, p.cx, p.cy + 12, 38); g.addColorStop(0, "rgba(255,140,50," + (.35 + .12 * Math.sin(frame * .1)).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,120,40,0)");
        c.save(); c.fillStyle = g; c.beginPath(); c.ellipse(p.cx, p.cy + 12, 38, 17, 0, 0, 6.283); c.fill(); c.restore();
      },
      aura(c, p, x, y, s) {
        const k = p.s.fm, cx = x + s / 2, cy = y + s / 2;
        if (!k) {                                             // sin forma: aro cambiante con tres chispas de color que giran
          c.strokeStyle = "hsla(" + ((frame * 3) % 360) + ",85%,68%,.55)"; c.lineWidth = 1.6; c.setLineDash([4, 5]); c.lineDashOffset = -frame * .4;
          c.beginPath(); c.arc(cx, cy, s / 2 + 5, 0, 6.283); c.stroke(); c.setLineDash([]);
          for (let i = 0; i < 3; i++) { const an = frame * .05 + i * 2.094; c.fillStyle = "hsla(" + ((frame * 3 + i * 120) % 360) + ",90%,70%,.85)"; c.beginPath(); c.arc(cx + Math.cos(an) * (s / 2 + 5), cy + Math.sin(an) * (s / 2 + 5), 2, 0, 6.283); c.fill(); }
          return;
        }
        const F = NOA_F[k];
        c.strokeStyle = F.col; c.globalAlpha = .55; c.lineWidth = 1.6; c.shadowColor = F.col; c.shadowBlur = 10;
        c.beginPath(); c.arc(cx, cy, s / 2 + 5 + Math.sin(frame * .2) * 1.5, 0, 6.283); c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
      },
      sombrero(c, p, x, y, s) {                              // orejas del osito
        const k = p.s.fm; if (!k) return;
        if (k === "osito") {
          for (const sx of [-1, 1]) { c.fillStyle = "#6b4528"; c.beginPath(); c.arc(sx * 11, -13.5, 4.8, 0, 6.283); c.fill(); c.fillStyle = "#d9a37a"; c.beginPath(); c.arc(sx * 11, -13.5, 2.3, 0, 6.283); c.fill(); }
        } else if (k === "titan") {
          c.strokeStyle = "#e4edf8"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-9, -14.5); c.lineTo(9, -14.5); c.stroke();
          c.fillStyle = "#e4edf8"; c.beginPath(); c.moveTo(-1.6, -17); c.lineTo(0, -22); c.lineTo(1.6, -17); c.closePath(); c.fill();     // antena
          c.fillStyle = "#ff6a4a"; c.shadowColor = "#ff6a4a"; c.shadowBlur = 6; c.beginPath(); c.arc(0, -22.5, 1.5, 0, 6.283); c.fill(); c.shadowBlur = 0;
        }
      },
      extra(c, p, x, y, s) {                                 // detalles del cuerpo
        const k = p.s.fm; if (!k) return; const f = p.facing > 0 ? 1 : -1;
        if (k === "osito") {                                 // garras
          c.strokeStyle = "#f4efe6"; c.lineWidth = 1.2; for (const sx of [-1, 1]) for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(sx * 16 + i * 1.8, 12); c.lineTo(sx * 16.8 + i * 2.4, 16); c.stroke(); }
        } else if (k === "titan") {                          // remaches, brillo, juntas y vapor que sale de los hombros
          for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const u = ((frame * .02 + i * .5 + (sx > 0 ? .25 : 0)) % 1); c.globalAlpha = (1 - u) * .45; c.fillStyle = "#e9eef4"; c.beginPath(); c.arc(sx * 13 + Math.sin(u * 6 + i) * 2, -4 - u * 18, 2 + u * 3.4, 0, 6.283); c.fill(); } c.globalAlpha = 1;
          c.fillStyle = "#e4edf8"; for (const a of [-1.1, -.4, .4, 1.1]) { c.beginPath(); c.arc(Math.sin(a) * 14, Math.cos(a) * 11 + 4, 1.1, 0, 6.283); c.fill(); }
          c.globalAlpha = .45; c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-9, -2); c.lineTo(-5, -4); c.lineTo(3, 14); c.lineTo(-1, 16); c.closePath(); c.fill(); c.globalAlpha = 1;
          c.strokeStyle = "rgba(40,48,60,.55)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-14, 7); c.lineTo(14, 7); c.stroke();
        }
      },
    },
  },
});
