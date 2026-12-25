// ═══════════════════════════════════════════════════════
//  KAEL · guerrero · alcance medio · lanza dorada        (antes "Guerrero")
//  css asociado: css/personajes/kael.css
// ═══════════════════════════════════════════════════════
// Pasiva dual: si el rival está CERCA golpea con la espada (rápido, menos daño por golpe); si está LEJOS lanza la lanza
// (más lenta pero con más daño). El motor usa ataqueEspecial para elegir y cdAtaque para el ritmo de cada una.
const KAEL_ESPADA_R = 95;                                                            // distancia a la que cambia a la espada
const KAEL_ESPADA = { tipo: "melee", alcance: KAEL_ESPADA_R, cd: 24, dano: 7, sfx: "hit", alGolpear(p, e) { kaelTajo(e.cx, e.cy, Math.atan2(e.cy - p.cy, e.cx - p.cx)); } };   // 2,5 golpes/s
// ── visuales: lanza dorada, destellos solares, cuchilladas y lanzas clavadas (solo dibujo: sin Math.random ni cambios de juego) ──
function kaelH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function kaelFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#ffd080", t: "kaelFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function kaelEstrella(c, x, y, r, a) {   // destello de 4 puntas
  c.save(); c.globalAlpha = a; c.fillStyle = "#fff6d8"; c.shadowColor = "#ffaa22"; c.shadowBlur = 8; c.translate(x, y);
  c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .12, -r * .12, r, 0); c.quadraticCurveTo(r * .12, r * .12, 0, r); c.quadraticCurveTo(-r * .12, r * .12, -r, 0); c.quadraticCurveTo(-r * .12, -r * .12, 0, -r); c.fill(); c.restore();
}
// lanza dorada con punta de hoja, asta y cinta roja; la dibuja el proyectil y la clavada
function kaelLanza(c, x, y, ang, esc, rojo) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(esc, esc); c.lineCap = "round";
  c.shadowColor = "#ffaa22"; c.shadowBlur = 10;
  c.strokeStyle = "#8a6420"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-24, 0); c.lineTo(6, 0); c.stroke();
  c.shadowBlur = 0; c.strokeStyle = "#ffe9a8"; c.lineWidth = .8; c.beginPath(); c.moveTo(-22, -.6); c.lineTo(5, -.6); c.stroke();
  c.strokeStyle = rojo || "#e0442a"; c.lineWidth = 2; c.beginPath(); c.moveTo(3, 0); c.quadraticCurveTo(-5, 4 + Math.sin(frame * .5) * 3, -13, 1 + Math.sin(frame * .5 + 1) * 3); c.stroke();
  c.fillStyle = "#ffd080"; c.shadowColor = "#ffaa22"; c.shadowBlur = 8; c.beginPath(); c.moveTo(17, 0); c.quadraticCurveTo(9, -5.6, 1.5, 0); c.quadraticCurveTo(9, 5.6, 17, 0); c.fill();
  c.shadowBlur = 0; c.strokeStyle = "#fffaf0"; c.lineWidth = .9; c.beginPath(); c.moveTo(14, 0); c.lineTo(4, 0); c.stroke();
  c.restore();
}
// cuchillada solar: dos medias lunas que se cruzan, con núcleo blanco y chispas
function kaelTajo(x, y, ang) {
  kaelFx(x, y, 13, (c, k, a) => {
    const e = Math.min(1, k * 2.6), ex = Math.cos(ang), ey = Math.sin(ang);
    c.lineCap = "round"; c.shadowColor = "#ffaa22"; c.shadowBlur = 10;
    [[-.55, 16], [.55, 14]].forEach((t, i) => {
      const a0 = ang + t[0], r = t[1];
      c.globalAlpha = a; c.strokeStyle = "#ffd080"; c.lineWidth = 4.2 * (1 - k * .6); c.beginPath(); c.arc(x - ex * 9, y - ey * 9, r, a0 - 1.15 * e, a0 + 1.15 * e); c.stroke();
      c.strokeStyle = "#ffffff"; c.lineWidth = 1.4; c.beginPath(); c.arc(x - ex * 9, y - ey * 9, r, a0 - 1.05 * e, a0 + 1.05 * e); c.stroke();
    });
    c.fillStyle = "#fff2c0"; c.shadowBlur = 0;
    for (let i = 0; i < 5; i++) { const an = ang + (i - 2) * .5, r = 10 + 20 * e; c.globalAlpha = a; c.beginPath(); c.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, 1.8 * (1 - k), 0, 6.283); c.fill(); }
  });
}
// impacto de la lanza: destello solar y astillas de oro
function kaelImpacto(x, y, vx, vy) {
  const ang = Math.atan2(vy, vx);
  kaelFx(x, y, 16, (c, k, a) => {
    kaelEstrella(c, x, y, 14 * (1 - k * .5), a);
    c.strokeStyle = "#ffd080"; c.lineCap = "round"; c.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const an = ang + Math.PI + (i - 2.5) * .5 + (kaelH(i + x) - .5) * .3, r1 = 5 + 16 * Math.min(1, k * 1.8), r0 = r1 - 6 * (1 - k); c.globalAlpha = a; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
  });
}
// Lanza Rápida: un rayo dorado barre la dirección del lanzamiento
function kaelEstela(p, ang) {
  const x = p.cx, y = p.cy;
  kaelFx(x, y, 14, (c, k, a) => {
    const L = 96 * Math.min(1, k * 3), g = c.createLinearGradient(x, y, x + Math.cos(ang) * L, y + Math.sin(ang) * L);
    g.addColorStop(0, "rgba(255,208,128,0)"); g.addColorStop(.6, "rgba(255,226,150," + (.7 * a).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,255,255," + a.toFixed(2) + ")");
    c.strokeStyle = g; c.lineWidth = 6 * (1 - k * .6); c.lineCap = "round"; c.shadowColor = "#ffaa22"; c.shadowBlur = 10; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); c.stroke();
    kaelEstrella(c, x + Math.cos(ang) * 16, y + Math.sin(ang) * 16, 10 * (1 - k), a);
  });
}
// Postura de Combate: seis placas doradas vuelan hacia él y cierran el escudo
function kaelEscudo(p) {
  kaelFx(p.cx, p.cy, 30, (c, k, a) => {
    const x = p.cx, y = p.cy, e = Math.min(1, k * 1.8), R = 26 + 40 * (1 - e * e);
    c.shadowColor = "#ffaa22"; c.shadowBlur = 10;
    for (let i = 0; i < 6; i++) {
      const an = i / 6 * 6.283 + (1 - e) * 2, px = x + Math.cos(an) * R, py = y + Math.sin(an) * R * .9;
      c.save(); c.translate(px, py); c.rotate(an + Math.PI / 2); c.globalAlpha = Math.min(1, a * 2.2);
      c.fillStyle = "#ffd080"; c.strokeStyle = "#8a6420"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-9, 4); c.quadraticCurveTo(0, -5, 9, 4); c.lineTo(7, 7); c.quadraticCurveTo(0, 1, -7, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    if (k > .45) { const q = (k - .45) / .55; c.globalAlpha = (1 - q) * .9; c.strokeStyle = "#fff2c0"; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 24 + 14 * q, 0, 6.283); c.stroke(); kaelEstrella(c, x, y - 4, 16 * (1 - q), 1 - q); }
  });
}
// Salto Lanza (aterrizaje): una lanza gigante se clava, el suelo se agrieta en oro y estalla un anillo solar
function kaelAterriza(x, y, R) {
  kaelFx(x, y, 46, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.7), 3), q = Math.min(1, k * 6);
    c.save(); const g = c.createRadialGradient(x, y, 4, x, y, R * e); g.addColorStop(0, "rgba(255,226,150," + (.5 * a).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,170,40,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * e, 0, 6.283); c.fill(); c.restore();
    c.lineCap = "round"; c.lineJoin = "miter"; c.shadowColor = "#ffaa22"; c.shadowBlur = 8;
    for (let i = 0; i < 9; i++) {
      const an = i / 9 * 6.283 + kaelH(i) * .5, L = R * .95 * e * (.6 + .4 * kaelH(i + 5)), pts = [[x, y]];
      for (let j = 1; j <= 3; j++) { const aa = an + (kaelH(i * 3 + j) - .5) * .5; pts.push([x + Math.cos(aa) * L * j / 3, y + Math.sin(aa) * L * j / 3 * .8]); }
      c.globalAlpha = a; c.strokeStyle = "#ffd080"; c.lineWidth = 2.6; c.beginPath(); pts.forEach((t, j) => { if (j) c.lineTo(t[0], t[1]); else c.moveTo(t[0], t[1]); }); c.stroke();
      c.strokeStyle = "#ffffff"; c.lineWidth = .9; c.stroke();
    }
    c.globalAlpha = a * .9; c.strokeStyle = "#ffe9a8"; c.lineWidth = 3 * (1 - k * .6); c.beginPath(); c.ellipse(x, y, R * e, R * e * .8, 0, 0, 6.283); c.stroke();
    const tip = y - (1 - q) * 150;                                   // la lanza gigante cae y se queda clavada
    if (k < .75) { c.globalAlpha = Math.min(1, (1 - k) * 2.2); c.save(); c.translate(x, tip); c.rotate(Math.PI / 2); c.scale(1.9, 1.9); c.strokeStyle = "#8a6420"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-30, 0); c.lineTo(8, 0); c.stroke(); c.fillStyle = "#ffd080"; c.beginPath(); c.moveTo(20, 0); c.quadraticCurveTo(11, -6, 2, 0); c.quadraticCurveTo(11, 6, 20, 0); c.fill(); c.restore(); }
    if (k < .22) { const g2 = c.createLinearGradient(x, y, x, y - 170); g2.addColorStop(0, "rgba(255,244,200," + (.8 * (1 - k / .22)).toFixed(2) + ")"); g2.addColorStop(1, "rgba(255,244,200,0)"); c.globalAlpha = 1; c.fillStyle = g2; c.fillRect(x - 14, y - 170, 28, 170); }
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283, r = R * .75 * e; c.globalAlpha = (1 - k) * .4; c.fillStyle = "#d8c28a"; c.beginPath(); c.arc(x + Math.cos(an) * r, y + Math.sin(an) * r * .8 - k * 8, 6 + 7 * k, 0, 6.283); c.fill(); }
  });
}
// el rival queda inmovilizado: cuatro lanzas doradas clavadas a su alrededor (dura lo que dura la inmovilización)
function kaelClavado(en) {
  kaelFx(en.cx, en.cy, 100, (c, k, a) => {
    const x = en.cx, y = en.cy + 8, ent = Math.min(1, k * 14), sal = Math.min(1, (1 - k) * 12);
    for (let i = 0; i < 4; i++) {
      const an = Math.PI / 4 + i * Math.PI / 2, px = x + Math.cos(an) * 21, py = y + Math.sin(an) * 12 - (1 - ent) * 60;
      c.save(); c.globalAlpha = sal; kaelLanza(c, px, py - 4, -Math.PI / 2 + Math.cos(an) * .35, .9, "#e0442a"); c.restore();
      c.save(); c.globalAlpha = sal * (.35 + .25 * Math.sin(frame * .2 + i)); c.strokeStyle = "#ffd080"; c.lineWidth = 1.4; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); c.restore();
    }
  });
}

registrarPersonaje("kael", {
  nombre:    "Kael",
  categoria: "guerrero",
  alcance:   "medio",
  color:     "#ffd080",
  icono:     "🐧",
  imagen:    "imagenes/kael.png",
  lore:      "(Pendiente) Guerrero de la lanza dorada: golpea rápido, golpea fuerte y se va antes de que el rival responda.",

  stats: { vida: 60, resistencia: 46, ataque: 92, magia: 20 },

  arena: {
    hp: 185, spd: 3.1, hat: "#2a1800", body: "#180e00",
    pills: [{ t: "Guerrero", c: "#cc9900" }, { t: "Lanza y espada", c: "#aa7700" }],
    pasiva: "Lanza y espada: si el rival está lejos lanza su lanza dorada (más lenta pero con más daño); si se le acerca (menos de " + KAEL_ESPADA_R + " px) lo golpea con la espada, mucho más rápido.",

    ataque: { tipo: "rango", alcance: 215, cd: 54, dano: 14, vel: 14, r: 4.5, col: "#ffd080", proy: "lanza", sfx: "spear", alGolpear(pr, en) { kaelImpacto(pr.x, pr.y, pr.vx, pr.vy); } },
    ataqueCerca: KAEL_ESPADA,      // solo informativo para la guarida; el motor lo usa desde ataqueEspecial
    ataqueEspecial(p, e, A) {
      if (dst(p, e) <= KAEL_ESPADA_R) return { ...KAEL_ESPADA, cdAtaque: KAEL_ESPADA.cd };
      return { ...A, cdAtaque: A.cd };
    },

    skills: [
      { e: "🏹", n: "Lanza Rápida", cd: 330, rango: 330, dano: 18, golpes: 1, col: "#ffd080",
        desc: "Lanza una lanza potente y durante 3 s ataca un 40 % más rápido.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🏹 ¡LANZA!", "#ffd080"); sfx("spear");
          kaelEstela(p, a.ang);
          proyectil(p, { ang: a.ang, vel: 15, rango: sk.rango, dano: sk.dano, r: 5, col: "#ffd080", tipo: "lanza", alGolpear(pr, en) { kaelImpacto(pr.x, pr.y, pr.vx, pr.vy); } });
          estado(p, "atk", 1.4, 180); p.atkT = Math.min(p.atkT, 10);
        } },
      { e: "🛡️", n: "Postura de Combate", cd: 480, rango: 0, dano: 0, golpes: 0, col: "#ffcc44",
        desc: "3 s: escudo de 50 y +30 % de velocidad.",
        usar(p, e, sk) { grito(p, "🛡️ POSTURA!", "#ffcc44"); sfx("shield_on"); darEscudo(p, 50, 180, 50); estado(p, "vel", 1.3, 180); kaelEscudo(p); } },
      { e: "💥", n: "Salto Lanza", cd: 1020, rango: 280, dano: 25, golpes: 1, col: "#ff8822",
        desc: "Salta al punto marcado: daño e inmoviliza al rival 1,7 s.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💥 SALTO LANZA!", "#ff8822"); sfx("boom");
          saltar(p, a.tx, a.ty, { frames: 32, altura: 90, alAterrizar(pp) {
            kaelAterriza(pp.cx, pp.cy, 90); for (let i = 0; i < 16; i++) addPt(pp.cx, pp.cy, "#ffd080", (Math.random() - .5) * 7, (Math.random() - .5) * 7, 5, 36);
            if (areaDano(p, pp.cx, pp.cy, 90, sk.dano)) { inmovilizar(enemigoDe(p), 100); kaelClavado(enemigoDe(p)); addFl(enemigoDe(p).cx, enemigoDe(p).cy - 16, "🏹 INMOVILIZADO", "#ffd080"); }
          } });
        } },
    ],

    dibujo: {
      ojo: "#ffd080",
      proy: {
        lanza(c, pr) {                                // lanza dorada con estela de luz, cinta roja y punta de hoja
          const a = Math.atan2(pr.vy, pr.vx), big = pr.r > 4.8, L = big ? 52 : 38;
          const g = c.createLinearGradient(pr.x, pr.y, pr.x - Math.cos(a) * L, pr.y - Math.sin(a) * L); g.addColorStop(0, "rgba(255,226,150,.75)"); g.addColorStop(1, "rgba(255,200,100,0)");
          c.strokeStyle = g; c.lineWidth = pr.r * 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x - Math.cos(a) * L, pr.y - Math.sin(a) * L); c.stroke();
          c.fillStyle = "#fff2c0";
          for (let i = 1; i <= 3; i++) { const h = kaelH(i * 5 + Math.floor(frame / 3)); c.globalAlpha = .7 - i * .17; c.beginPath(); c.arc(pr.x - Math.cos(a) * (10 + i * 9) + (h - .5) * 6, pr.y - Math.sin(a) * (10 + i * 9) + (h - .5) * 6, 1.6, 0, 6.283); c.fill(); }
          c.globalAlpha = 1; kaelLanza(c, pr.x, pr.y, a, big ? 1.1 : .95);
        },
      },
      mundo(c, p) {                                      // Salto Lanza: marca dorada de aterrizaje y estela de luz a lo largo del salto
        const sl = p.salto; if (!sl || p.dead) return; const k = Math.min(1, sl.t / sl.mt), tx = sl.tx + CS / 2, ty = sl.ty + CS / 2;
        c.save(); c.strokeStyle = "rgba(255,208,128," + (.45 + .35 * k).toFixed(2) + ")"; c.lineWidth = 2; c.shadowColor = "#ffaa22"; c.shadowBlur = 10; c.setLineDash([7, 5]); c.lineDashOffset = -frame * 1.2;
        c.beginPath(); c.ellipse(tx, ty, 90 * (.65 + .35 * k), 90 * (.65 + .35 * k) * .8, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
        c.beginPath(); c.moveTo(tx - 10, ty); c.lineTo(tx + 10, ty); c.moveTo(tx, ty - 8); c.lineTo(tx, ty + 8); c.stroke();
        c.shadowBlur = 8;
        for (let i = 1; i <= 8; i++) { const u = Math.max(0, k - i * .04), px = sl.sx + (sl.tx - sl.sx) * u + CS / 2, py = sl.sy + (sl.ty - sl.sy) * u + CS / 2 - Math.sin(u * Math.PI) * sl.h; c.globalAlpha = .5 * (1 - i / 9); c.fillStyle = i % 2 ? "#ffd080" : "#fff2c0"; c.beginPath(); c.arc(px, py, 9 * (1 - i / 10), 0, 6.283); c.fill(); }
        c.restore();
      },
      aura(c, p, x, y, s) {                              // con la velocidad o la cadencia aumentadas deja rayas doradas de movimiento
        if (p.dead || !p.fx || !(p.fx.vel || p.fx.atk)) return;
        const f = p.facing > 0 ? 1 : -1;
        c.save(); c.lineCap = "round"; c.strokeStyle = "#ffd080"; c.shadowColor = "#ffaa22"; c.shadowBlur = 6;
        for (let i = 0; i < 4; i++) { const len = 12 + 10 * kaelH(i + Math.floor(frame / 4) * .5), yy = -10 + i * 7; c.globalAlpha = .55 - i * .07; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-f * 16, yy); c.lineTo(-f * (16 + len), yy); c.stroke(); }
        c.restore();
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 4, 1, x + s / 2, y + s / 2, s / 2); bg.addColorStop(0, "#3a2800"); bg.addColorStop(1, "#180e00");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s / 2, s * .55, 0, 0, 6.283); c.fill();
        c.shadowColor = "#ffd080"; c.shadowBlur = 10; c.strokeStyle = "#ffd08099"; c.lineWidth = 1.8; c.stroke(); c.shadowBlur = 0;
        c.fillStyle = "rgba(200,140,10,.4)"; c.beginPath(); c.ellipse(x + s / 2 - (p.facing > 0 ? 4 : -4), y + s / 2 + 4, s * .3, s * .45, .2 * p.facing, 0, 6.283); c.fill(); // capa
        return true;
      },
      sombrero(c, p, x, y, s) { c.fillStyle = "#ffd080"; for (let i = 0; i < 3; i++) c.fillRect(x + s * .26 + i * (s * .24), y - s * .18, s * .12, s * .14); },
      extra(c, p, x, y, s) { const f = p.facing > 0 ? 1 : -1; c.strokeStyle = "#ffd080"; c.lineWidth = 2.5; c.shadowColor = "#ffaa22"; c.shadowBlur = 6; c.beginPath(); c.moveTo(x + s / 2 + f * s * .4, y + s * .08); c.lineTo(x + s / 2 + f * s * .7, y + s * .9); c.stroke(); c.fillStyle = "#ffee88"; c.beginPath(); c.moveTo(x + s / 2 + f * s * .4, y + s * .02); c.lineTo(x + s / 2 + f * s * .46, y + s * .14); c.lineTo(x + s / 2 + f * s * .34, y + s * .14); c.closePath(); c.fill(); },
    },
  },
});
