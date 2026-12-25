// ═══════════════════════════════════════════════════════
//  KOVA · "la curandera" · soporte · alcance medio · luz y vida
//  css asociado: css/personajes/kova.css
//
//  Pasiva (ataque normal): orbes de luz. Cada 5 golpes que aciertan, Kova se cura.
//  Q  Drenaje Vital  → robo de vida (daña y se cura con parte del daño)
//  W  Velo de Luz    → se vuelve INVISIBLE un rato (+velocidad, y la luz la va curando) y sus próximos 5 ataques normales pegan más fuerte.
//                       El rival la ve si se acerca a menos de 56 px o si ataca / lanza una habilidad (entonces se delata 0,6 s).
//  E  Renacer        → le devuelve el 85 % de la vida máxima a ella o a un aliado (KOVA_RENACER)
//
//  Nota sobre "aliado": hoy el modo es 1 vs 1, así que el único aliado es ella misma.
//  Cuando exista 2 vs 2 solo hay que añadir al compañero en la lista `aliados` de Renacer.
// ═══════════════════════════════════════════════════════
const KOVA_CURA_PASIVA = 14;   // vida que recupera cada 5 golpes
const KOVA_ROBO = 0.7;         // fracción del daño de Drenaje Vital que se convierte en vida
const KOVA_INVIS_T = 240;      // frames invisible (4 s)
const KOVA_INVIS_VEL = 1.25;   // +25 % de velocidad mientras es invisible
const KOVA_INVIS_CURA = 3;     // la luz la cura 3 de vida cada 12 frames (15 por segundo) mientras es invisible
const KOVA_POT = 5;            // ataques normales potenciados por Velo de Luz
const KOVA_POT_BONO = 1.6;     // el ataque potenciado hace ×1,6 de daño
const KOVA_RENACER = 0.85;     // fracción de la vida máxima que devuelve Renacer (antes 100 %)

// ── visuales: luz curativa, cruces que suben, velo de aurora, lotos y hebras de vida (solo dibujo: sin Math.random ni cambios de juego) ──
function kovH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function kovFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#c8f06a", t: "kovFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function kovCruz(c, x, y, r, col, a) {   // cruz de curandera
  c.save(); c.globalAlpha = a; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 6;
  c.fillRect(x - r * .3, y - r, r * .6, r * 2); c.fillRect(x - r, y - r * .3, r * 2, r * .6); c.restore();
}
function kovHoja(c, x, y, r, rot, col, a) {   // hojita / pétalo de luz
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .8, -r * .1, 0, r); c.quadraticCurveTo(-r * .8, -r * .1, 0, -r); c.fill(); c.restore();
}
// curación: cruces de luz que suben y un anillo en el suelo
function kovCuracion(p) {
  kovFx(p.cx, p.cy, 38, (c, k, a) => {
    const x = p.cx, y = p.cy;
    c.globalAlpha = a * .7; c.strokeStyle = "#c8f06a"; c.lineWidth = 2; c.shadowColor = "#c8f06a"; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y + 10, 10 + 22 * Math.min(1, k * 1.8), (10 + 22 * Math.min(1, k * 1.8)) * .5, 0, 0, 6.283); c.stroke();
    for (let i = 0; i < 6; i++) { const u = Math.min(1, k * 1.1 + i * .02); kovCruz(c, x + (i - 2.5) * 8 + Math.sin(k * 6 + i) * 2, y + 6 - u * 38 - (i % 2) * 9, 3.2 + (i % 2), i % 2 ? "#ffffff" : "#c8f06a", Math.max(0, 1 - u) * 1.2 * Math.min(1, a * 2)); }
  });
}
// hilos de vida: motas que viajan en arco desde (x1,y1) hasta un pingüino
function kovHilos(x1, y1, p, col, n) {
  kovFx(x1, y1, 34, (c, k, a) => {
    c.shadowColor = col; c.shadowBlur = 8; c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const u = Math.max(0, Math.min(1, k * 1.5 - i / n * .5)); if (u <= 0 || u >= 1) continue;
      const tx = p.cx, ty = p.cy, bend = Math.sin(u * Math.PI) * (14 + i * 3) * (i % 2 ? 1 : -1);
      c.globalAlpha = Math.min(1, (1 - u) * 2.4); c.beginPath(); c.arc(x1 + (tx - x1) * u, y1 + (ty - y1) * u + bend, 2.8 - u, 0, 6.283); c.fill();
      const u2 = Math.max(0, u - .09); c.globalAlpha *= .4; c.beginPath(); c.arc(x1 + (tx - x1) * u2, y1 + (ty - y1) * u2 + Math.sin(u2 * Math.PI) * (14 + i * 3) * (i % 2 ? 1 : -1), 1.7, 0, 6.283); c.fill();
    }
  });
}
// Velo de Luz: cortinas de aurora doradas suben alrededor de ella mientras se vuelve invisible
function kovVelo(p) {
  kovFx(p.cx, p.cy, 46, (c, k, a) => {
    const x = p.cx, y = p.cy, f = Math.min(1, k * 5, a * 2.2);
    for (let i = 0; i < 6; i++) {
      const bx = x + (i - 2.5) * 7, h = 52 * Math.min(1, k * 2 + .15), g = c.createLinearGradient(0, y + 16, 0, y + 16 - h);
      g.addColorStop(0, "rgba(255,230,120," + (.55 * f).toFixed(2) + ")"); g.addColorStop(.6, "rgba(200,240,106," + (.3 * f).toFixed(2) + ")"); g.addColorStop(1, "rgba(200,240,106,0)");
      c.fillStyle = g; c.beginPath(); c.moveTo(bx - 4, y + 16);
      for (let j = 0; j <= 8; j++) { const u = j / 8; c.lineTo(bx - 4 + Math.sin(frame * .12 + i + u * 4) * 4 * u, y + 16 - u * h); }
      for (let j = 8; j >= 0; j--) { const u = j / 8; c.lineTo(bx + 4 + Math.sin(frame * .12 + i + u * 4) * 4 * u, y + 16 - u * h); }
      c.closePath(); c.fill();
    }
    c.shadowColor = "#fff2a0"; c.shadowBlur = 6; c.fillStyle = "#fffbe0";
    for (let i = 0; i < 12; i++) { const u = (k * 1.4 + i * .083) % 1; c.globalAlpha = (1 - u) * f; c.beginPath(); c.arc(x + Math.cos(i * 2.4) * (10 + 16 * kovH(i)), y + 14 - u * 50, 1.8, 0, 6.283); c.fill(); }
  });
}
// aviso de Renacer: un loto dorado que se va abriendo en el suelo
function kovLotoDib(c, z) {
  const k = 1 - z.t / z.t0, R = z.r, x = z.x, y = z.y;
  c.save(); const g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, "rgba(255,240,170," + (.35 + .3 * k).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,233,160,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill();
  c.shadowColor = "#ffe9a0"; c.shadowBlur = 10;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) {
    const an = i / 8 * 6.283 + j * .39 + frame * .01, L = R * (.45 + .55 * k) * (j ? .7 : 1);
    c.save(); c.translate(x, y); c.rotate(an); c.globalAlpha = (j ? .55 : .8); c.fillStyle = j ? "#fff6c8" : "#ffe9a0"; c.strokeStyle = "#fffbe8"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .45, -L * .28, L, 0); c.quadraticCurveTo(L * .45, L * .28, 0, 0); c.fill(); c.stroke(); c.restore();
  }
  c.globalAlpha = .8; c.strokeStyle = "#fffbe8"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.stroke(); c.restore();
}
// Renacer: pilar de luz, lotos que se abren, corazones y cruces que suben
function kovRenace(x, y) {
  kovFx(x, y, 60, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.7), 3), g = c.createLinearGradient(0, y, 0, y - 150);
    g.addColorStop(0, "rgba(255,246,200," + (.85 * a).toFixed(2) + ")"); g.addColorStop(.6, "rgba(255,233,160," + (.35 * a).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,233,160,0)");
    c.fillStyle = g; const w = 22 * (1 - k * .5); c.beginPath(); c.moveTo(x - w, y + 8); c.lineTo(x - w * .6, y - 150); c.lineTo(x + w * .6, y - 150); c.lineTo(x + w, y + 8); c.closePath(); c.fill();
    c.shadowColor = "#ffe9a0"; c.shadowBlur = 10;
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + k * 1.5, L = 14 + 52 * e; c.save(); c.translate(x, y + 8); c.scale(1, .55); c.rotate(an); c.globalAlpha = a * .85; c.fillStyle = i % 2 ? "#fff6c8" : "#ffe9a0"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .45, -L * .2, L, 0); c.quadraticCurveTo(L * .45, L * .2, 0, 0); c.fill(); c.restore(); }
    c.globalAlpha = a * .9; c.strokeStyle = "#ffffff"; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y - 40 - 10 * k, 12 + 8 * k, 3.4, 0, 0, 6.283); c.stroke();
    for (let i = 0; i < 9; i++) { const u = (k * 1.2 + i * .11) % 1, px = x + Math.cos(i * 2.1) * (12 + 30 * kovH(i + 2)) * (1 - u * .3), py = y + 4 - u * 90; if (i % 3 === 0) { c.globalAlpha = (1 - u) * a * 1.5; c.fillStyle = "#ff8aa8"; c.beginPath(); c.moveTo(px, py + 2.6); c.bezierCurveTo(px - 4.8, py - 1, px - 2.6, py - 4.6, px, py - 1.8); c.bezierCurveTo(px + 2.6, py - 4.6, px + 4.8, py - 1, px, py + 2.6); c.fill(); } else kovCruz(c, px, py, 3, i % 2 ? "#ffffff" : "#c8f06a", (1 - u) * a * 1.6); }
  });
}

registrarPersonaje("kova", {
  nombre:    "Kova",
  categoria: "soporte",
  alcance:   "medio",
  color:     "#c8f06a",
  icono:     "🐧",
  imagen:    "imagenes/kova.png",
  lore:      "La curandera de la colonia. Dicen que ningún pingüino ha caído mientras ella seguía en pie, y que su luz repara hasta lo que ya parecía perdido.",

  stats: { vida: 78, resistencia: 58, ataque: 34, magia: 82 },

  arena: {
    hp: 210, spd: 3.0, hat: "#2e4a0a", body: "#14240a",
    pills: [{ t: "Soporte", c: "#88bb33" }, { t: "Curandera", c: "#669922" }, { t: "A distancia", c: "#557722" }],
    pasiva: "Toque sanador: su ataque normal es un orbe de luz y cada 5 golpes que aciertan se cura " + KOVA_CURA_PASIVA + " de vida.",

    ataque: {
      tipo: "rango", alcance: 240, cd: 40, dano: 8, vel: 12, r: 4.5, col: "#d8f58a", proy: "orbe", sfx: "water_ray",
      alDisparar(p, e, pr) {
        if (p.s.pot > 0) {                                   // ataque potenciado por Velo de Luz
          p.s.pot--; pr.dano = Math.round(pr.dano * KOVA_POT_BONO); pr.r += 2; pr.col = "#ffe066"; pr.tipo = "orbeOro";
        }
        pr.alFin = (q, motivo) => {                          // cuenta los golpes que aciertan (al rival o a la base)
          if (motivo !== "golpe" && motivo !== "base") return;
          if (++p.s.golpes >= 5) {
            p.s.golpes = 0;
            if (!p.dead) { curar(p, KOVA_CURA_PASIVA); kovCuracion(p); sfx("buff"); }
          }
        };
      },
    },

    iniciar(p) { p.s = { golpes: 0, pot: 0, potT: 0 }; },
    tick(p) {
      if (p.s.pot > 0 && --p.s.potT <= 0) p.s.pot = 0;
      if (p.invis > 0 && !p.dead && frame % 12 === 0 && p.hp < p.maxHp) {              // la luz del velo la va curando
        p.hp = Math.min(p.maxHp, p.hp + KOVA_INVIS_CURA); if (frame % 36 === 0) addPt(p.cx, p.cy - 6, "#c8f06a", 0, -1.3, 3, 24);
      }
    },
    recurso(p) { return { pct: p.s.golpes / 5, txt: "💚 " + p.s.golpes + "/5" + (p.invis > 0 ? "   🌫️ " + (p.invis / 60).toFixed(1) + " s" : "") + (p.s.pot > 0 ? "   ✨ x" + p.s.pot : ""), col: "#c8f06a" }; },

    skills: [
      { e: "🩸", n: "Drenaje Vital", cd: 420, rango: 360, dano: 22, golpes: 1, col: "#ff7a9a",
        desc: "Orbe que daña al rival y le roba vida: Kova recupera el 70 % del daño que hace.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🩸 DRENAJE!", "#ff7a9a"); sfx("pull");
          proyectil(p, { ang: a.ang, vel: 11, rango: sk.rango, dano: sk.dano, r: 6, col: "#ff7a9a", tipo: "drenaje",
            alGolpear(pr, en, d) {
              const c = curar(p, Math.round(d * KOVA_ROBO));
              for (let i = 0; i < 9; i++) addPt(en.cx, en.cy, "#ff7a9a", (p.cx - en.cx) / 14, (p.cy - en.cy) / 14, 3, 20);   // la vida "viaja" hacia ella
              kovHilos(en.cx, en.cy, p, "#ff7a9a", 7); if (c > 0) kovCuracion(p);
            } });
        } },
      { e: "🌫️", n: "Velo de Luz", cd: 540, rango: 0, dano: 0, golpes: 0, col: "#ffe066",
        desc: "Se vuelve INVISIBLE 4 s: el rival no la ve ni puede apuntarle, salvo si se acerca a menos de 56 px. Además va un 25 % más rápida y la luz la cura 15 de vida por segundo. Atacar o lanzar una habilidad la delata un instante (0,6 s). Sus próximos 5 ataques normales hacen ×1,6 de daño (dura hasta 8 s).",
        usar(p, e, sk) {
          grito(p, "🌫️ VELO!", "#ffe066"); sfx("bush");
          p.invis = KOVA_INVIS_T; p.revela = 0; estado(p, "vel", KOVA_INVIS_VEL, KOVA_INVIS_T);
          p.s.pot = KOVA_POT; p.s.potT = 480;
          kovVelo(p);
          for (let i = 0; i < 14; i++) addPt(p.cx, p.cy, i % 2 ? "#ffe066" : "#ffffff", (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 28);
        } },
      { e: "💖", n: "Renacer", cd: 4500, rango: 0, dano: 0, golpes: 0, col: "#ffe9a0",
        desc: "Tras un instante de concentración (0,6 s, queda quieta) devuelve el 85 % de la vida máxima a Kova o a un aliado y limpia ralentizaciones y daño por tiempo.",
        usar(p, e, sk) {
          const aliados = [p];     // 1 vs 1: el único aliado es ella. Con 2 vs 2 se añade aquí al compañero.
          const obj = aliados.reduce((m, a) => (a.hp / a.maxHp < m.hp / m.maxHp ? a : m));
          if (obj.dead || obj.hp >= obj.maxHp * .97) { grito(p, "Vida llena", "#999"); return false; }   // no gasta el enfriamiento
          grito(p, "💖 RENACER...", "#ffe9a0"); sfx("buff"); inmovilizar(p, 36);
          const tz = telegrafo(obj.cx, obj.cy, 46, 36, "#ffe9a0", () => {
            if (p.dead || obj.dead) return;
            curar(obj, Math.round(obj.maxHp * KOVA_RENACER)); obj.dots = []; delete obj.fx.slow; delete obj.fx.atk;
            kovRenace(obj.cx, obj.cy); sfx("respawn"); shk(4, 10);
            for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283; addPt(obj.cx + Math.cos(an) * 30, obj.cy + Math.sin(an) * 30, "#ffe9a0", -Math.cos(an) * 1.6, -Math.sin(an) * 1.6 - .5, 4, 40); }
            addFl(obj.cx, obj.cy - 28, "💖 RENACER " + Math.round(KOVA_RENACER * 100) + " %", "#ffe9a0");
          }, p);
          if (!SIM) tz.dib = kovLotoDib;
        } },
    ],

    dibujo: {
      ojo: "#8acc33",
      proy: {
        orbe(c, pr) {                         // orbe de luz con pétalos que giran y destellos en la estela
          const a = Math.atan2(pr.vy, pr.vx);
          for (let i = 1; i <= 3; i++) { c.globalAlpha = .3 - i * .07; c.fillStyle = "#d8f58a"; c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 5, pr.y - Math.sin(a) * i * 5, pr.r * (1 - i * .17), 0, 6.283); c.fill(); }
          c.globalAlpha = 1; const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 4); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#d8f58a"); g.addColorStop(1, "rgba(200,240,106,0)"); c.fillStyle = g; c.shadowColor = "#c8f06a"; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill(); c.shadowBlur = 0;
          for (let i = 0; i < 3; i++) { const an = frame * .2 + i * 2.094; kovHoja(c, pr.x + Math.cos(an) * (pr.r + 5), pr.y + Math.sin(an) * (pr.r + 5), 3, an, "#b6e84a", .9); }
        },
        orbeOro(c, pr) {                      // orbe potenciado: sol pequeño con rayos que giran
          const a = Math.atan2(pr.vy, pr.vx);
          for (let i = 1; i <= 4; i++) { c.globalAlpha = .34 - i * .07; c.fillStyle = "#ffe066"; c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 5, pr.y - Math.sin(a) * i * 5, (pr.r + 2) * (1 - i * .15), 0, 6.283); c.fill(); }
          c.globalAlpha = 1; c.save(); c.translate(pr.x, pr.y); c.rotate(frame * .1); c.strokeStyle = "#ffd84a"; c.lineWidth = 1.8; c.lineCap = "round"; c.shadowColor = "#ffcc33"; c.shadowBlur = 8;
          for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; c.beginPath(); c.moveTo(Math.cos(an) * (pr.r + 3), Math.sin(an) * (pr.r + 3)); c.lineTo(Math.cos(an) * (pr.r + 8 + (i % 2) * 3), Math.sin(an) * (pr.r + 8 + (i % 2) * 3)); c.stroke(); } c.restore();
          const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 5); g.addColorStop(0, "#fff"); g.addColorStop(.45, "#ffe066"); g.addColorStop(1, "rgba(255,200,60,0)"); c.fillStyle = g; c.shadowColor = "#ffcc33"; c.shadowBlur = 16; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 4, 0, 6.283); c.fill();
        },
        drenaje(c, pr) {                      // orbe rosa que late, con dos hebras de vida enroscadas
          const a = Math.atan2(pr.vy, pr.vx), ex = Math.cos(a), ey = Math.sin(a), nx = -ey, ny = ex, beat = 1 + .18 * Math.sin(frame * .5);
          c.lineCap = "round";
          for (let j = 0; j < 2; j++) { c.strokeStyle = j ? "rgba(255,170,190,.7)" : "rgba(255,90,130,.75)"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, off = Math.sin(u * 9 - frame * .35 + j * 3.14) * 4 * (1 - u * .6), x = pr.x - ex * u * 30 + nx * off, y = pr.y - ey * u * 30 + ny * off; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
          const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, (pr.r + 3) * beat); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#ff7a9a"); g.addColorStop(1, "rgba(255,90,130,0)"); c.fillStyle = g; c.shadowColor = "#ff5a82"; c.shadowBlur = 12; c.beginPath(); c.arc(pr.x, pr.y, (pr.r + 3) * beat, 0, 6.283); c.fill();
        },
      },
      aura(c, p, x, y, s) {   // halo dorado mientras tiene ataques potenciados; destellos mientras es invisible
        if (p.invis > 0) { c.save(); c.globalAlpha = .55; c.strokeStyle = "rgba(255,240,170,.5)"; c.lineWidth = 1.4; c.setLineDash([3, 5]); c.lineDashOffset = -frame * .4; c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2 + 6, 0, 6.283); c.stroke(); c.restore(); }
        if (p.s.pot > 0) { c.strokeStyle = "rgba(255,224,102,.85)"; c.lineWidth = 2.5; c.shadowColor = "#ffe066"; c.shadowBlur = 14; c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2 + 10 + Math.sin(frame * .25) * 2, 0, 6.283); c.stroke(); c.shadowBlur = 0; }
      },
      extra(c, p, x, y, s) {   // cruz de curandera en el pecho (late con la luz)
        const cx = x + s / 2, cy = y + s / 2 + 5; c.fillStyle = "#8acc33"; c.shadowColor = "#c8f06a"; c.shadowBlur = 4 + 3 * Math.sin(frame * .1);
        c.fillRect(cx - 1.5, cy - 5, 3, 10); c.fillRect(cx - 5, cy - 1.5, 10, 3); c.shadowBlur = 0;
      },
    },
  },
});
