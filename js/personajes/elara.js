// ═══════════════════════════════════════════════════════
//  ELARA · soporte · alcance corto · hielo        (antes "Polar", tanque)
//  Todo lo de Elara para AMBOS modos en este archivo.
//  css asociado: css/personajes/elara.css
//
//  Pasiva (ataque normal): golpe gélido que ralentiza. Cada 4 golpes se cubre con un ESCUDO DE HIELO.
//  Q  Bola de Nieve → daña y ralentiza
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

registrarPersonaje("elara", {
  nombre:    "Elara",
  categoria: "soporte",          // mago | soporte | tanque | guerrero
  alcance:   "corto",            // corto | medio | largo
  color:     "#5ab0ff",
  icono:     "🐧",
  imagen:    "imagenes/elara.png",   // si no existe, se usa el emoji
  lore:      "Nacida en las profundidades del Ártico, Elara fue la primera en despertar los poderes del hielo. Su armadura de escarcha ha resistido mil batallas.",

  // ── MODO CARTAS + GUARIDA: estadísticas base (nivel 1) ──
  stats: { vida: 76, resistencia: 84, ataque: 48, magia: 66 },

  // ── MODO ARENA ──
  arena: {
    hp: 255, spd: 2.5, hat: "#1a3a70", body: "#0a1a40",
    pills: [{ t: "Soporte", c: "#3a6fcc" }, { t: "Hielo", c: "#334466" }],
    pasiva: "Golpe gélido: su ataque normal (cuerpo a cuerpo) ralentiza un 18 % al rival. Cada " + ELARA_ESCUDO_GOLPES + " golpes se cubre con un escudo de hielo de " + ELARA_ESCUDO + " de vida (3 s).",

    // ATAQUE NORMAL = la pasiva. Es lo único que daña la base.
    ataque: {
      tipo: "melee", alcance: 54, cd: 38, dano: 10,
      alGolpear(p, e) { estado(e, "slow", .82, 60); addPt(e.cx, e.cy, "#8dd4ff", 0, -1, 2, 16); },
    },

    iniciar(p) { p.s = { golpes: 0, hielo: 0 }; },
    // Pasiva: cada 3 golpes, escudo de hielo (gancho del motor, tras cada ataque normal)
    alAtacar(p) {
      if (p.s.hielo > 0) return;
      if (++p.s.golpes >= ELARA_ESCUDO_GOLPES) {
        p.s.golpes = 0; darEscudo(p, ELARA_ESCUDO, ELARA_ESCUDO_T, ELARA_ESCUDO * 2);
        grito(p, "🧊 ESCUDO DE HIELO", "#bfe9ff"); anillo(p.cx, p.cy, 30, "#bfe9ff", 16); sfx("shield_on");
      }
    },
    // En forma de hielo recibe menos daño (gancho del motor, antes de recibir un golpe)
    alRecibir(p, src, dmg) { return p.s.hielo > 0 ? Math.round(dmg * ELARA_HIELO_REDUCE) : dmg; },
    recurso(p) {
      const h = p.s.hielo > 0;
      return { pct: h ? p.s.hielo / ELARA_HIELO_T : p.s.golpes / ELARA_ESCUDO_GOLPES, txt: h ? "🧊 Hielo " + (p.s.hielo / 60).toFixed(1) + "s" : "🛡️ " + p.s.golpes + "/" + ELARA_ESCUDO_GOLPES, col: "#8dd4ff" };
    },

    skills: [
      { e: "❄️", n: "Bola de Nieve", cd: 270, rango: 320, dano: 24, golpes: 1, col: "#8dd4ff",
        desc: "Lanza una bola de nieve que daña y ralentiza un 35 %.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); sfx("ice");
          proyectil(p, { ang: a.ang, vel: 11, rango: sk.rango, dano: sk.dano, r: 7, col: "#8dd4ff", tipo: "nieve",
            alGolpear(pr, en) { estado(en, "slow", .65, 90); addFl(en.cx, en.cy - 14, "❄️ LENTO", "#8dd4ff"); } });
        } },
      { e: "🌊", n: "Ola Glaciar", cd: 480, rango: 300, dano: 8, golpes: 3, col: "#3a90ff",
        desc: "Tres olas seguidas que atraviesan al rival y lo ralentizan.",
        usar(p, e, sk) {
          grito(p, "🌊 OLA!", "#5ab0ff"); sfx("wave");
          for (let i = 0; i < 3; i++) luego(i * 12, () => {
            const a = apuntar(p, e, sk.rango);
            proyectil(p, { ang: a.ang, vel: 9, rango: sk.rango, dano: sk.dano, r: 15, col: "#3a90ff", tipo: "ola", atraviesa: true,
              alGolpear(pr, en) { estado(en, "slow", .6, 60); } });
          }, p);
        } },
      { e: "🧊", n: "Forma de Hielo", cd: 2100, rango: 0, dano: 4, golpes: 9, col: "#bfe9ff",
        desc: "Se vuelve de hielo durante 4,5 s: no puede moverse, recibe un 20 % menos de daño y se cura " + ELARA_HIELO_CURA + " cada 0,5 s. La escarcha a su alrededor (110 px) ralentiza un 40 % al rival y le hace daño si está cerca.",
        usar(p, e, sk) {
          grito(p, "🧊 FORMA DE HIELO!", "#bfe9ff"); sfx("freeze"); shk(4, 10);
          p.s.hielo = ELARA_HIELO_T; inmovilizar(p, ELARA_HIELO_T);
          addFx(p.cx, p.cy, "#bfe9ff", "shockwave");
          // Toda la lógica vive en esta zona (no en tick), así otro personaje puede copiar la habilidad (Leyla).
          zona({ x: p.cx, y: p.cy, r: ELARA_HIELO_R, t: ELARA_HIELO_T, cada: ELARA_HIELO_CADA, dueno: p, sigue: true,
            alTick(z) {
              if (p.dead) return;
              p.s.hielo = z.t;
              curar(p, ELARA_HIELO_CURA);
              const en = enemigoDe(p);
              if (enRadio(en, z.x, z.y, z.r)) { areaDano(p, z.x, z.y, z.r, sk.dano); estado(en, "slow", .6, 50); addPt(en.cx, en.cy, "#dff4ff", 0, -1, 2, 16); }
            },
            alFin(z) {
              p.s.hielo = 0;
              if (!p.dead) { addFx(p.cx, p.cy, "#dff4ff", "boom"); anillo(p.cx, p.cy, ELARA_HIELO_R, "#dff4ff", 14); sfx("ice"); }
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
        nieve(c, pr) { c.fillStyle = "#fff"; c.shadowColor = "#8dd4ff"; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, 6.283); c.fill(); },
        ola(c, pr) { c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx)); c.strokeStyle = "#3a90ff"; c.lineWidth = 4; c.shadowColor = "#5ab0ff"; c.shadowBlur = 8; c.beginPath(); c.arc(-6, 0, 15, -1.1, 1.1); c.stroke(); },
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
