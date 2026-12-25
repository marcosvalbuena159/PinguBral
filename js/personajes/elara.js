// ═══════════════════════════════════════════════════════
//  ELARA · soporte · alcance largo · hielo        (antes "Polar", tanque)
//  Todo lo de Elara para AMBOS modos en este archivo.
//  css asociado: css/personajes/elara.css
//
//  Pasiva (ataque normal): lanza BOLAS DE NIEVE que ralentizan. Cada 4 ataques se cubre con un ESCUDO DE HIELO.
//  Q  Gran Bola de Nieve → bola enorme: daña mucho y ralentiza
//  W  Ola Glaciar   → tres olas que atraviesan al rival
//  E  Forma de Hielo → se vuelve hielo: no se mueve, recibe menos daño y se va curando; la escarcha a su
//                      alrededor ralentiza al rival y le hace daño si está cerca
//
//  Cómo leer una habilidad:
//    cd     enfriamiento en frames (60 = 1 s)
//    rango  distancia máxima en píxeles (el mapa mide 860 de ancho)
//    dano   daño de UN golpe · golpes = cuántos se espera que acierten (solo para balanceTabla)
//    usar() lo que hace; devolver false = no se pudo lanzar y no gasta enfriamiento
//  (La definitiva vive entera en una zona(): así Leyla puede copiarla.)
// ═══════════════════════════════════════════════════════
const ELARA_ESCUDO_GOLPES = 4;    // golpes para cargar el escudo de hielo
const ELARA_ESCUDO = 20;          // vida del escudo
const ELARA_ESCUDO_T = 180;       // dura 3 s
const ELARA_HIELO_T = 270;        // Forma de Hielo: 4,5 s
const ELARA_HIELO_R = 110;        // radio de la escarcha (px)
const ELARA_HIELO_CADA = 30;      // un pulso cada 0,5 s
const ELARA_HIELO_CURA = 4;       // vida que recupera en cada pulso
const ELARA_HIELO_REDUCE = 0.8;   // en forma de hielo recibe ×0,7 de daño (−20 %)

// ── Diseño propio: copos, esquirlas de cristal y pinchos de hielo ──
function elaCopo(c, x, y, r, rot) {   // copo de nieve de seis brazos con ramitas
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + i * 1.0472, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(x, y); c.lineTo(x + ca * r, y + sa * r); const bx = x + ca * r * .6, by = y + sa * r * .6;
    for (const sg of [-1, 1]) { const b = a + sg * .8; c.moveTo(bx, by); c.lineTo(bx + Math.cos(b) * r * .32, by + Math.sin(b) * r * .32); } } c.stroke();
}
function elaEsquirla(c, x, y, L, w, ang) {   // esquirla de hielo (rombo alargado)
  c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(L, 0); c.lineTo(0, -w); c.lineTo(-L * .45, 0); c.lineTo(0, w); c.closePath(); c.fill(); c.restore();
}
function elaFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#bfe9ff", t: "elaFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; c.shadowColor = "#8dd4ff"; c.shadowBlur = 8; fn(c, 1 - a, a); c.restore(); } }); }
// Escudo de hielo: seis cristales que se forman alrededor y un copo que gira encima
function elaCristales(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#bfe9ff", t: "elaCristales", l: 26, ml: 26, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#8dd4ff"; c.shadowBlur = 8;
    for (let i = 0; i < 6; i++) { const ph = Math.max(0, Math.min(1, k * 2.6 - i * .15)), an = i * 1.0472 + k * 1.5, d = 26 - ph * 4; c.fillStyle = "rgba(" + (i % 2 ? "223,244,255," : "141,212,255,") + (.85 * a + .1) + ")"; elaEsquirla(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .95, 9 * ph, 3.2 * ph, an); }
    c.strokeStyle = "rgba(255,255,255," + (.9 * a) + ")"; c.lineWidth = 1.5; elaCopo(c, x, y - 30 - k * 6, 7, k * 3);
    c.restore();
  } });
}
// Estallido de nieve: bocanadas, esquirlas y un copo
function elaNieve(x, y, R, frames) {
  elaFx(x, y, frames, (c, k, a) => {
    for (let i = 0; i < 8; i++) { const an = i * .785 + .3, d = R * (.2 + k * .8), r = 3 + k * 7 + (i % 3); c.fillStyle = "rgba(235,248,255," + (.55 * a) + ")"; c.beginPath(); c.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * .8, r, 0, 6.283); c.fill(); }
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .6, d = R * (.35 + k * .9); c.fillStyle = "rgba(190,233,255," + a + ")"; elaEsquirla(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .8, 6 * (1 - k * .5), 2, an); }
    c.strokeStyle = "rgba(255,255,255," + a + ")"; c.lineWidth = 1.6; elaCopo(c, x, y - k * 12, 9 * (1 - k * .3), k * 2);
  });
}
// Pinchos de hielo que brotan del suelo en un círculo (radio real de la escarcha)
function elaPinchos(p, R, frames) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#bfe9ff", t: "elaPinchos", l: frames, ml: frames, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#8dd4ff"; c.shadowBlur = 8;
    for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, ph = Math.max(0, Math.min(1, k * 3.2 - (i % 4) * .12)), L = (14 + (i % 3) * 8) * ph, bx = x + Math.cos(an) * R * ph, by = y + Math.sin(an) * R * ph * .9;
      c.fillStyle = "rgba(" + (i % 2 ? "223,244,255," : "141,212,255,") + (.9 * Math.min(1, a * 3)) + ")"; c.beginPath(); c.moveTo(bx - 4, by); c.lineTo(bx, by - L); c.lineTo(bx + 4, by); c.closePath(); c.fill(); }
    c.restore();
  } });
}
// Se rompe el hielo: esquirlas que salen disparadas hasta el borde de la escarcha
function elaRompe(p, R) {
  if (SIM) return; const x0 = p.cx, y0 = p.cy;
  elaFx(x0, y0, 30, (c, k, a) => {
    c.fillStyle = "rgba(255,255,255," + (.5 * Math.max(0, 1 - k * 4)) + ")"; c.beginPath(); c.arc(x0, y0, 30, 0, 6.283); c.fill();
    for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283 + .2, d = 12 + (R - 12) * Math.sqrt(k) * (.6 + (i % 3) * .2); c.fillStyle = "rgba(" + (i % 2 ? "223,244,255," : "141,212,255,") + a + ")"; elaEsquirla(c, x0 + Math.cos(an) * d, y0 + Math.sin(an) * d * .9 - Math.sin(k * 3.14) * 8, 8 + (i % 3) * 3, 2.6, an + k * 4); }
  });
}

registrarPersonaje("elara", {
  nombre:    "Elara",
  categoria: "soporte",          // mago | soporte | tanque | guerrero
  alcance:   "largo",            // corto | medio | largo
  color:     "#5ab0ff",
  icono:     "🐧",
  imagen:    "imagenes/elara.png",   // si no existe, se usa el emoji
  lore:      "Nacida en las profundidades del Ártico, Elara fue la primera en despertar los poderes del hielo. Su armadura de escarcha ha resistido mil batallas.",

  // ── MODO CARTAS + GUARIDA: estadísticas base (nivel 1) ──
  stats: { vida: 76, resistencia: 84, ataque: 48, magia: 66 },

  // ── MODO ARENA ──
  arena: {
    hp: 248, spd: 2.5, hat: "#1a3a70", body: "#0a1a40",
    pills: [{ t: "Soporte", c: "#3a6fcc" }, { t: "Hielo", c: "#334466" }, { t: "Largo alcance", c: "#2a5a99" }],
    pasiva: "Bolas de nieve: su ataque normal lanza una bola de nieve (largo alcance) que ralentiza un 18 % al rival. Cada " + ELARA_ESCUDO_GOLPES + " ataques se cubre con un escudo de hielo de " + ELARA_ESCUDO + " de vida (3 s).",

    // ATAQUE NORMAL = la pasiva. Es lo único que daña la base.
    ataque: {
      tipo: "rango", alcance: 290, cd: 40, dano: 9, vel: 12, r: 4.5, col: "#ffffff", proy: "bolita", sfx: "ice",
      alGolpear(p, e) { estado(e, "slow", .82, 60); for (let i = 0; i < 4; i++) addPt(e.cx, e.cy, "#dff4ff", (Math.random() - .5) * 3, (Math.random() - .5) * 3, 2, 14); },
    },

    iniciar(p) { p.s = { golpes: 0, hielo: 0 }; },
    // Pasiva: cada 3 golpes, escudo de hielo (gancho del motor, tras cada ataque normal)
    alAtacar(p) {
      if (p.s.hielo > 0) return;
      if (++p.s.golpes >= ELARA_ESCUDO_GOLPES) {
        p.s.golpes = 0; darEscudo(p, ELARA_ESCUDO, ELARA_ESCUDO_T, ELARA_ESCUDO * 2);
        grito(p, "🧊 ESCUDO DE HIELO", "#bfe9ff"); elaCristales(p); sfx("shield_on");
      }
    },
    // En forma de hielo recibe menos daño (gancho del motor, antes de recibir un golpe)
    alRecibir(p, src, dmg) { return p.s.hielo > 0 ? Math.round(dmg * ELARA_HIELO_REDUCE) : dmg; },
    recurso(p) {
      const h = p.s.hielo > 0;
      return { pct: h ? p.s.hielo / ELARA_HIELO_T : p.s.golpes / ELARA_ESCUDO_GOLPES, txt: h ? "🧊 Hielo " + (p.s.hielo / 60).toFixed(1) + "s" : "🛡️ " + p.s.golpes + "/" + ELARA_ESCUDO_GOLPES, col: "#8dd4ff" };
    },

    skills: [
      { e: "⛄", n: "Gran Bola de Nieve", cd: 270, rango: 320, dano: 24, golpes: 1, col: "#8dd4ff",
        desc: "Lanza una bola de nieve enorme que daña mucho y ralentiza un 35 %.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); sfx("ice");
          proyectil(p, { ang: a.ang, vel: 11, rango: sk.rango, dano: sk.dano, r: 10, col: "#8dd4ff", tipo: "nieve",
            alGolpear(pr, en) { estado(en, "slow", .65, 90); addFl(en.cx, en.cy - 14, "❄️ LENTO", "#8dd4ff"); elaNieve(en.cx, en.cy, 38, 24); } });
        } },
      { e: "🌊", n: "Ola Glaciar", cd: 480, rango: 300, dano: 8, golpes: 3, col: "#3a90ff",
        desc: "Tres olas seguidas que atraviesan al rival y lo ralentizan.",
        usar(p, e, sk) {
          grito(p, "🌊 OLA!", "#5ab0ff"); sfx("wave");
          for (let i = 0; i < 3; i++) luego(i * 12, () => {
            const a = apuntar(p, e, sk.rango);
            proyectil(p, { ang: a.ang, vel: 9, rango: sk.rango, dano: sk.dano, r: 15, col: "#3a90ff", tipo: "ola", atraviesa: true,
              alGolpear(pr, en) { estado(en, "slow", .6, 60); elaNieve(en.cx, en.cy, 22, 14); } });
          }, p);
        } },
      { e: "🧊", n: "Forma de Hielo", cd: 2100, rango: 0, dano: 4, golpes: 9, col: "#bfe9ff",
        desc: "Se vuelve de hielo durante 4,5 s: no puede moverse, recibe un 20 % menos de daño y se cura " + ELARA_HIELO_CURA + " cada 0,5 s. La escarcha a su alrededor (110 px) ralentiza un 40 % al rival y le hace daño si está cerca.",
        usar(p, e, sk) {
          grito(p, "🧊 FORMA DE HIELO!", "#bfe9ff"); sfx("freeze"); shk(4, 10);
          p.s.hielo = ELARA_HIELO_T; inmovilizar(p, ELARA_HIELO_T);
          elaPinchos(p, ELARA_HIELO_R, 34);
          // Toda la lógica vive en esta zona (no en tick), así otro personaje puede copiar la habilidad (Leyla).
          zona({ x: p.cx, y: p.cy, r: ELARA_HIELO_R, t: ELARA_HIELO_T, cada: ELARA_HIELO_CADA, dueno: p, sigue: true,
            alTick(z) {
              if (p.dead) return;
              p.s.hielo = z.t;
              curar(p, ELARA_HIELO_CURA);
              const ens = enZona(p, z.x, z.y, z.r);
              if (ens.length) { areaDano(p, z.x, z.y, z.r, sk.dano); ens.forEach(en => { estado(en, "slow", .6, 50); addPt(en.cx, en.cy, "#dff4ff", 0, -1, 2, 16); }); }
            },
            alFin(z) {
              p.s.hielo = 0;
              if (!p.dead) { elaRompe(p, ELARA_HIELO_R); sfx("ice"); }
            },
            dib(c, z) {   // suelo escarchado con pinchos de hielo en el borde
              const k = Math.min(1, (z.t0 - z.t) / 18), r = z.r * k;
              const g = c.createRadialGradient(z.x, z.y, r * .15, z.x, z.y, r);
              g.addColorStop(0, "rgba(200,240,255,.26)"); g.addColorStop(.75, "rgba(150,215,255,.16)"); g.addColorStop(1, "rgba(255,255,255,.36)");
              c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, r, 0, 6.283); c.fill();
              c.strokeStyle = "rgba(225,247,255,.8)"; c.lineWidth = 2; c.shadowColor = "#bfe9ff"; c.shadowBlur = 10; c.stroke();
              c.fillStyle = "rgba(225,247,255,.85)";
              for (let i = 0; i < 14; i++) {
                const an = i / 14 * 6.283 + frame * .004, px = z.x + Math.cos(an) * r, py = z.y + Math.sin(an) * r, L = (8 + (i % 3) * 4) * k;
                c.beginPath(); c.moveTo(px + Math.cos(an + 1.57) * 4, py + Math.sin(an + 1.57) * 4); c.lineTo(px + Math.cos(an) * L, py + Math.sin(an) * L); c.lineTo(px + Math.cos(an - 1.57) * 4, py + Math.sin(an - 1.57) * 4); c.closePath(); c.fill();
              }
              c.shadowBlur = 0; c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1;
              for (let i = 0; i < 6; i++) { const an = i * 1.0472 + frame * .01; c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.x + Math.cos(an) * r * .8, z.y + Math.sin(an) * r * .8); c.stroke(); }
            } });
        } },
    ],

    dibujo: {
      ojo: "#2a6fd0",
      proy: {
        nieve(c, pr) {   // bola enorme que rueda: estela de nieve, grumos y copos
          const a = Math.atan2(pr.vy, pr.vx); c.fillStyle = "rgba(223,244,255,.45)"; for (let i = 1; i <= 5; i++) { c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 6, pr.y - Math.sin(a) * i * 6 + Math.sin(frame * .4 + i) * 2, pr.r * (1 - i * .15), 0, 6.283); c.fill(); }
          c.fillStyle = "#fff"; c.shadowColor = "#8dd4ff"; c.shadowBlur = 12; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); c.shadowBlur = 0;
          c.strokeStyle = "rgba(141,212,255,.75)"; c.lineWidth = 1.4; const rot = frame * .15; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(pr.x, pr.y, pr.r * (.35 + i * .2), rot + i * 2, rot + i * 2 + 1.6); c.stroke(); }
          c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1.1; elaCopo(c, pr.x + Math.cos(frame * .1) * (pr.r + 7), pr.y + Math.sin(frame * .1) * (pr.r + 7), 3.4, frame * .08);
        },
        bolita(c, pr) {   // bola de nieve del ataque normal, con una estela de copos
          const a = Math.atan2(pr.vy, pr.vx); c.fillStyle = "rgba(223,244,255,.5)";
          for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 5, pr.y - Math.sin(a) * i * 5, pr.r * (1 - i * .2), 0, 6.283); c.fill(); }
          c.fillStyle = "#fff"; c.shadowColor = "#8dd4ff"; c.shadowBlur = 8; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); c.shadowBlur = 0;
          c.fillStyle = "rgba(141,212,255,.8)"; c.beginPath(); c.arc(pr.x + 1.2, pr.y + 1.2, pr.r * .4, 0, 6.283); c.fill();
        },
        ola(c, pr) {   // cresta de ola helada con dientes de hielo y espuma de nieve
          c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.shadowColor = "#5ab0ff"; c.shadowBlur = 8;
          c.strokeStyle = "#3a90ff"; c.lineWidth = 4.5; c.beginPath(); c.arc(-6, 0, 15, -1.1, 1.1); c.stroke(); c.strokeStyle = "rgba(223,244,255,.85)"; c.lineWidth = 1.6; c.beginPath(); c.arc(-6, 0, 12.5, -1, 1); c.stroke();
          c.fillStyle = "#dff4ff"; for (let j = -3; j <= 3; j++) { const t = j * .3, bx = -6 + Math.cos(t) * 16, by = Math.sin(t) * 16, L = 6 + (3 - Math.abs(j)) * 1.6 + Math.sin(frame * .3 + j) * 1.2; c.beginPath(); c.moveTo(bx - Math.sin(t) * 2.2, by + Math.cos(t) * 2.2); c.lineTo(bx + Math.cos(t) * L, by + Math.sin(t) * L); c.lineTo(bx + Math.sin(t) * 2.2, by - Math.cos(t) * 2.2); c.closePath(); c.fill(); }
          c.shadowBlur = 0; c.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-14 - i * 6, Math.sin(frame * .3 + i * 2) * 6, 2.4 - i * .4, 0, 6.283); c.fill(); }
        },
      },
      aura(c, p, x, y, s) {   // copos de nieve que flotan despacio a su alrededor
        c.save(); c.strokeStyle = "#e8f6ff"; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const u = (frame * .006 + i / 3) % 1; c.globalAlpha = Math.sin(u * 3.14) * .75; elaCopo(c, Math.sin(i * 2.3 + u * 5) * 21, -21 + u * 44, 2.6, u * 5 + i); } c.restore();
      },
      extra(c, p, x, y, s) {   // forma de hielo: el pingüino queda dentro de un bloque de hielo
        if (!(p.s.hielo > 0)) return;
        const cx = x + s / 2, cy = y + s / 2, w = s * .62, h = s * .72;
        c.fillStyle = "rgba(190,235,255,.42)"; c.strokeStyle = "rgba(235,250,255,.9)"; c.lineWidth = 2; c.shadowColor = "#bfe9ff"; c.shadowBlur = 12;
        c.beginPath(); c.moveTo(cx, cy - h); c.lineTo(cx + w, cy - h * .45); c.lineTo(cx + w * .85, cy + h * .7); c.lineTo(cx, cy + h * .9); c.lineTo(cx - w * .85, cy + h * .7); c.lineTo(cx - w, cy - h * .45); c.closePath(); c.fill(); c.stroke();
        c.shadowBlur = 0; c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - w * .5, cy - h * .55); c.lineTo(cx - w * .15, cy + h * .2); c.moveTo(cx + w * .4, cy - h * .3); c.lineTo(cx + w * .2, cy + h * .45); c.stroke();
      },
      cuerpo(c, p, x, y, s) { // armadura de escarcha
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 3, 1, x + s / 2, y + s / 2, s * .58); bg.addColorStop(0, "#27508f"); bg.addColorStop(1, "#0a1a40");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .54, s * .57, 0, 0, 6.283); c.fill();
        c.shadowColor = "#5ab0ff"; c.shadowBlur = 11; c.strokeStyle = "#8dd4ffaa"; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0; return true;
      },
    },
  },
});
