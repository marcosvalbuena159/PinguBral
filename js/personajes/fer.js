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
  e.mojado = 0; dmgP(e, base * (FER_VAPOR - 1), p); addFl(e.cx, e.cy - 18, "♨️ VAPOR!", "#ffd0a0"); ferChispas(e.cx, e.cy, "#ffd0a0"); ferVaporFx(e.cx, e.cy); return true;
}

// ── Diseño propio: llamaradas, chorros de agua y nubes de vapor ──
function ferFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#ff7730", t: "ferFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// = explosion() sin el aro genérico: mismo consumo de aleatorios
function ferChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
function ferLlama(c, x, y, w, h, ph) {   // lengua de fuego
  c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .9 + Math.sin(ph) * 2, y - h * .5, x + Math.sin(ph * 1.3) * w * .5, y - h); c.quadraticCurveTo(x + w * .9 + Math.sin(ph + 2) * 2, y - h * .5, x + w, y); c.closePath(); c.fill();
}
// Llamarada de la Explosión Ígnea: columna de fuego con lenguas y brasas, al radio real
function ferLlamarada(x, y, R) {
  ferFx(x, y, 30, (c, k, a) => { c.shadowColor = "#ff5500"; c.shadowBlur = 10;
    c.fillStyle = "rgba(255,240,170," + (.6 * Math.max(0, 1 - k * 3)) + ")"; c.beginPath(); c.arc(x, y, R * Math.min(1, k * 4 + .2), 0, 6.283); c.fill();
    c.fillStyle = "rgba(70,20,0," + (.3 * a) + ")"; c.beginPath(); c.ellipse(x, y, R * .85, R * .5, 0, 0, 6.283); c.fill();
    for (let i = 0; i < 11; i++) { const an = i / 11 * 6.283, d = R * (.15 + .6 * ((i * 5) % 7) / 7) * Math.min(1, k * 3), h = (26 + (i % 4) * 12) * Math.sin(Math.min(1, k * 1.2) * 3.14) * (1 - k * .3);
      c.fillStyle = (i % 3 === 0 ? "rgba(255,230,120," : i % 2 ? "rgba(255,120,30," : "rgba(255,70,10,") + (.9 * a) + ")"; ferLlama(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .6, 6 + (i % 3) * 2, h, frame * .25 + i); }
    c.shadowBlur = 0; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + .5, d = R * (.3 + k * .6), up = k * (30 + (i % 3) * 12); c.fillStyle = "rgba(255," + (170 - i * 10) + ",60," + a + ")"; c.beginPath(); c.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * .6 - up, 2.2 - k, 0, 6.283); c.fill(); } });
}
// Géiser: columna de vapor que sube en nubes, al radio real
function ferGeiser(x, y, R) {
  ferFx(x, y, 46, (c, k, a) => { c.shadowColor = "#ffd0a0"; c.shadowBlur = 8;
    c.fillStyle = "rgba(255,230,200," + (.25 * a) + ")"; c.beginPath(); c.ellipse(x, y, R * .9, R * .5, 0, 0, 6.283); c.fill();
    const h = 120 * Math.min(1, k * 3.2); const g = c.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, "rgba(255,244,230," + (.8 * a) + ")"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(x - R * .3, y); c.lineTo(x - R * .22, y - h); c.lineTo(x + R * .22, y - h); c.lineTo(x + R * .3, y); c.closePath(); c.fill();
    c.shadowBlur = 0; for (let i = 0; i < 10; i++) { const u = (k * 2 + i * .13) % 1, side = (i % 2 ? 1 : -1), r = 9 + u * 18 + (i % 3) * 3; c.fillStyle = "rgba(255,250,240," + (.5 * a * (1 - u * .7)) + ")"; c.beginPath(); c.arc(x + side * (u * R * .5 + 4 * Math.sin(i + frame * .1)), y - u * h, r, 0, 6.283); c.fill(); }
    c.strokeStyle = "rgba(255,208,160," + (.85 * a) + ")"; c.lineWidth = 3 * a + 1; c.beginPath(); c.ellipse(x, y, R * (.2 + k * .8), R * (.2 + k * .8) * .55, 0, 0, 6.283); c.stroke(); });
}
// Marcador del Géiser: fisuras que burbujean al radio real
function ferGrietaDib(c, z) {
  const k = 1 - z.t / (z.t0 || z.t || 1), R = z.r; c.globalAlpha = 1; c.shadowColor = "#ffd0a0"; c.shadowBlur = 6;
  c.fillStyle = "rgba(255,208,160," + (.06 + .14 * k) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,208,160,.85)"; c.lineWidth = 2; c.setLineDash([8, 6]); c.lineDashOffset = -frame * .5; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke(); c.setLineDash([]);
  c.strokeStyle = "rgba(255,244,230," + (.5 + .4 * k) + ")"; c.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .4, L = R * (.3 + (i % 3) * .2); c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.x + Math.cos(an + .1) * L * .6, z.y + Math.sin(an + .1) * L * .35); c.lineTo(z.x + Math.cos(an) * L, z.y + Math.sin(an) * L * .6); c.stroke(); }
  c.shadowBlur = 0; for (let i = 0; i < 6; i++) { const u = (frame * .03 + i * .17) % 1, an = i * 1.1; c.fillStyle = "rgba(255,255,255," + (.7 * (1 - u) * (.3 + k)) + ")"; c.beginPath(); c.arc(z.x + Math.cos(an) * R * .55, z.y + Math.sin(an) * R * .3 - u * 20, 2 + u * 3, 0, 6.283); c.fill(); }
}
// Marcador de la Explosión Ígnea: círculo de brasas que se enciende
function ferBrasaDib(c, z) {
  const k = 1 - z.t / (z.t0 || z.t || 1), R = z.r; c.globalAlpha = 1; c.shadowColor = "#ff6622"; c.shadowBlur = 8;
  c.fillStyle = "rgba(255,102,34," + (.06 + .2 * k) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,150,60,.9)"; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  c.fillStyle = "rgba(255,190,80," + (.4 + .5 * k) + ")"; for (let i = 0; i < 14; i++) { const an = i / 14 * 6.283 + frame * .02, h = 4 + 8 * k * (.5 + .5 * Math.sin(frame * .3 + i * 2)); ferLlama(c, z.x + Math.cos(an) * R * .96, z.y + Math.sin(an) * R * .96, 2.4, h, frame * .3 + i); }
}
// Vapor: nube blanca que sube cuando agua y fuego se encuentran
function ferVaporFx(x, y) {
  ferFx(x, y, 34, (c, k, a) => { c.shadowColor = "#ffd0a0"; c.shadowBlur = 6; for (let i = 0; i < 7; i++) { const u = (k * 1.4 + i * .1) % 1.2, r = 8 + u * 14 + (i % 3) * 3; c.fillStyle = "rgba(255,250,242," + (.5 * a * (1 - u / 1.3)) + ")"; c.beginPath(); c.arc(x + Math.sin(i * 2.4 + k * 3) * (8 + u * 10), y - u * 34, r, 0, 6.283); c.fill(); } });
}
// Gota de agua con cola
function ferGotaProy(c, pr) {
  const a = Math.atan2(pr.vy, pr.vx);
  for (let i = 1; i <= 4; i++) { c.globalAlpha = .4 / i; c.fillStyle = "#6cc4ff"; c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 5, pr.y - Math.sin(a) * i * 5, pr.r * (1 - i * .18), 0, 6.283); c.fill(); } c.globalAlpha = 1;
  c.save(); c.translate(pr.x, pr.y); c.rotate(a); c.shadowColor = "#44aaff"; c.shadowBlur = 10; c.fillStyle = "#6cc4ff"; c.beginPath(); c.moveTo(pr.r * 1.7, 0); c.quadraticCurveTo(pr.r * .2, -pr.r * 1.1, -pr.r * .9, 0); c.quadraticCurveTo(pr.r * .2, pr.r * 1.1, pr.r * 1.7, 0); c.fill(); c.shadowBlur = 0; c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(-pr.r * .1, -pr.r * .3, pr.r * .3, 0, 6.283); c.fill(); c.restore();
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
          const tz1 = telegrafo(a.tx, a.ty, 90, 18, "#ff6622", () => {
            ferChispas(a.tx, a.ty, "#ff8844"); ferLlamarada(a.tx, a.ty, 90); shk(4, 9);
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 90, sk.dano) && !ferVapor(p, en, sk.dano)) dot(en, p, { tag: "quema", dano: 3, cada: 20, dur: 100, col: "#ff7730" });
          }, p);
          if (!SIM) tz1.dib = ferBrasaDib;
        } },
      { e: "💧", n: "Rayo de Agua", cd: 420, rango: 240, dano: 4, golpes: 7, col: "#44aaff",
        desc: "Chorro de agua durante 1,7 s que sigue al rival: lo moja y lo ralentiza.",
        usar(p, e, sk) {
          grito(p, "💧 RAYO!", "#44aaff"); sfx("water_ray"); estado(p, "slow", .7, 100);
          zona({ x: p.cx, y: p.cy, r: 0, t: 100, cada: 10, dueno: p, fin: null,
            alTick(z) {
              const a = apuntar(p, enemigoDe(p), sk.rango); z.fin = { x: a.tx, y: a.ty };
              for (const en of enemigosDe(p)) if (!en.dead && distSeg(en.cx, en.cy, p.cx, p.cy, a.tx, a.ty) < 22) { if (dmgP(en, sk.dano, p, { dot: true })) { en.mojado = 150; estado(en, "slow", .65, 30); addPt(en.cx, en.cy, "#44aaff", 0, -1, 2, 14); } }
            },
            dib(c, z) { const a = apuntar(p, enemigoDe(p), sk.rango), f = z.fin || { x: a.tx, y: a.ty };
              const dx = a.tx - p.cx, dy = a.ty - p.cy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; c.lineCap = "round"; c.shadowColor = "#88ccff"; c.shadowBlur = 11;
              for (const pass of [0, 1]) { c.strokeStyle = pass ? "#d6f4ff" : "#44aaff"; c.lineWidth = pass ? 2 : 6; c.globalAlpha = pass ? .95 : .72; c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, w = Math.sin(u * 14 - frame * .6) * 2.2 * (pass ? .6 : 1); i ? c.lineTo(p.cx + dx * u + nx * w, p.cy + dy * u + ny * w) : c.moveTo(p.cx + dx * u, p.cy + dy * u); } c.stroke(); }
              c.shadowBlur = 0; for (let i = 0; i < 7; i++) { const u = ((frame * .045 + i * .15) % 1); c.fillStyle = "rgba(235,250,255,.85)"; c.beginPath(); c.arc(p.cx + dx * u + nx * Math.sin(i * 3 + u * 9) * 5, p.cy + dy * u + ny * Math.sin(i * 3 + u * 9) * 5, 2.3, 0, 6.283); c.fill(); }
              c.globalAlpha = .8; c.fillStyle = "rgba(235,250,255,.7)"; for (let i = 0; i < 5; i++) { const an = frame * .2 + i * 1.26; c.beginPath(); c.arc(a.tx + Math.cos(an) * 9, a.ty + Math.sin(an) * 6 - ((frame + i * 5) % 14), 2.2, 0, 6.283); c.fill(); } } });
        } },
      { e: "♨️", n: "Géiser de Vapor", cd: 1080, rango: 360, dano: 38, golpes: 1, col: "#ffd0a0",
        desc: "Erupción de vapor: daño e inmoviliza. Si el rival está mojado, +40 %.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "♨️ GÉISER!", "#ffd0a0"); sfx("freeze");
          const tz2 = telegrafo(a.tx, a.ty, 105, 45, "#ffd0a0", () => {
            ferChispas(a.tx, a.ty, "#ffd0a0"); ferGeiser(a.tx, a.ty, 105); shk(7, 16); sfx("boom");
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 105, sk.dano)) { ferVapor(p, en, sk.dano); inmovilizar(en, 100); addFl(en.cx, en.cy - 22, "♨️ ATRAPADO", "#ffd0a0"); }
          }, p);
          if (!SIM) tz2.dib = ferGrietaDib;
        } },
    ],

    dibujo: {
      ojo: "#ff7730",
      proy: {
        fuego(c, pr) {   // bola de fuego con cola de llamas que ondea
          const a = Math.atan2(pr.vy, pr.vx); c.save(); c.translate(pr.x, pr.y); c.rotate(a); c.shadowColor = "#ff4400"; c.shadowBlur = 12;
          for (let i = 0; i < 3; i++) { c.fillStyle = i === 0 ? "rgba(255,80,10,.6)" : i === 1 ? "rgba(255,150,30,.8)" : "rgba(255,240,140,.95)"; const L = (22 - i * 6) + Math.sin(frame * .5 + i) * 2, w = (pr.r + 2) * (1 - i * .25); c.beginPath(); c.moveTo(pr.r * .8, 0); c.quadraticCurveTo(-L * .3, -w * 1.3, -L, Math.sin(frame * .4 + i) * 3); c.quadraticCurveTo(-L * .3, w * 1.3, pr.r * .8, 0); c.fill(); }
          c.restore();
        },
        agua(c, pr) { ferGotaProy(c, pr); },
      },
      cuerpo(c, p, x, y, s) { // mitad fuego, mitad agua
        c.save(); c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.clip(); c.fillStyle = "#4a1400"; c.fillRect(x, y, s / 2, s + 6); c.fillStyle = "#001a4a"; c.fillRect(x + s / 2, y, s / 2, s + 6); c.restore();
        c.strokeStyle = "#ffffff55"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.stroke();
        c.save(); c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.clip();
        c.strokeStyle = "rgba(255,190,90,.8)"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i <= 8; i++) { const yy = y + 2 + i * (s * .12), xx = x + s / 2 + Math.sin(frame * .15 + i * 1.3) * 2.2; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();   // la línea entre fuego y agua ondula
        c.fillStyle = "rgba(255,150,40,.5)"; for (let i = 0; i < 3; i++) { const u = (frame * .02 + i / 3) % 1; ferLlama(c, x + s * (.15 + i * .12), y + s * .98, 2.6, 7 * (1 - u) + 2, frame * .3 + i); }   // lenguas de la mitad de fuego
        c.strokeStyle = "rgba(150,215,255,.6)"; c.lineWidth = 1; for (let i = 0; i < 2; i++) { const u = (frame * .02 + i / 2) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(x + s * .72, y + s * .86, 3 + u * 9, 1.4 + u * 3, 0, 0, 6.283); c.stroke(); } c.globalAlpha = 1;   // ondas de la mitad de agua
        c.restore(); return true;
      },
      extra(c, p, x, y, s) { const t = frame * .2; c.fillStyle = "#ff6622"; c.beginPath(); c.arc(x + s * .28, y + s * .02 - Math.sin(t) * 2, 3, 0, 6.283); c.fill(); c.fillStyle = "#44aaff"; c.beginPath(); c.arc(x + s * .72, y + s * .02 - Math.cos(t) * 2, 3, 0, 6.283); c.fill(); },
    },
  },
});
