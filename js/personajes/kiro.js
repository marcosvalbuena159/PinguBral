// ═══════════════════════════════════════════════════════
//  KIRO · tanque · alcance corto · controlador del viento
//  css asociado: css/personajes/kiro.css
//
//  Q  Tornado      lanza un tornado: daña y LEVANTA al rival un instante (aturdido por los aires).
//                  Desde el nivel 5 lanza DOS tornados seguidos (el 2.º sale ya apuntado de nuevo).
//  W  Corriente    rival LEJOS → lo ATRAE hacia él · rival CERCA → lo ALEJA y le hace daño
//                  (si lo estrella contra un muro, +daño).
//  E  Huracán      se convierte en huracán unos segundos: MUCHO daño en área, recibe menos daño,
//                  va más rápido y va ACERCANDO al rival poco a poco.
//  Pasiva (ataque normal): ráfagas de corto alcance; cada acierto le da un poco de velocidad (Brisa).
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const KIRO_LVL_DOBLE   = 5;     // desde este nivel el Tornado sale doble
const KIRO_LEVITAR     = 42;    // frames que el rival queda en el aire (60 = 1 s)
const KIRO_BRISA       = 0.06;  // +6 % de velocidad por acierto…
const KIRO_BRISA_MAX   = 4;     // …hasta 4 aciertos seguidos (+24 %)
const KIRO_CERCA       = 150;   // por debajo de esta distancia la Corriente EMPUJA; por encima ATRAE
const KIRO_HUR_T       = 300;   // duración del Huracán (5 s)
const KIRO_HUR_R       = 92;    // radio del Huracán
const KIRO_HUR_VEL     = 1.35;  // velocidad extra mientras es huracán
const KIRO_HUR_RED     = 0.6;   // recibe 40 % menos de daño mientras es huracán
const KIRO_HUR_ATRAE   = 235;   // a qué distancia empieza a arrastrar al rival
const KIRO_HUR_FUERZA  = 1.05;  // px por frame con los que lo arrastra (el rival, caminando, avanza ~3)

// ── visuales: rayas de viento curvas, remolinos, nieve y escombros arrastrados (solo dibujo: sin Math.random ni cambios de juego) ──
function kiroH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function kiroFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#5fe0cc", t: "kiroFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// copia exacta de las partículas (y el temblor) de explosion() sin el estallido genérico: mismas llamadas a Math.random que el original
function kiroChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// raya de viento curva que se desvanece hacia la cola; la cabeza (x2,y2) termina en un pequeño rizo
function kiroHebra(c, x1, y1, x2, y2, curv, w, a) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, "rgba(232,255,251,0)"); g.addColorStop(1, "rgba(232,255,251," + Math.max(0, a).toFixed(2) + ")");
  c.strokeStyle = g; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2 + nx * curv, (y1 + y2) / 2 + ny * curv, x2, y2); c.stroke();
  c.strokeStyle = "rgba(232,255,251," + Math.max(0, a * .9).toFixed(2) + ")"; c.lineWidth = w * .8; const r = 2.6 + w * .6, a0 = Math.atan2(-ny, -nx); c.beginPath(); c.arc(x2 + nx * r, y2 + ny * r, r, a0, a0 + 4.2); c.stroke();
}
function kiroCristal(c, x, y, r, rot, a) {   // copo / esquirla de hielo
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = "#f2fffd"; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .55, 0); c.lineTo(0, r); c.lineTo(-r * .55, 0); c.closePath(); c.fill(); c.restore();
}
// Corriente: una ráfaga ancha de rayas de viento. `cono` > 0 se abre hacia delante (empujón); < 0 se cierra (arrastre)
function kiroRafaga(x, y, ang, dist, cono) {
  kiroFx(x, y, 24, (c, k, a) => {
    c.shadowColor = "#6fd6ff"; c.shadowBlur = 8; const ex = Math.cos(ang), ey = Math.sin(ang), nx = -ey, ny = ex;
    for (let i = 0; i < 7; i++) {
      const u = Math.min(1, Math.max(0, k * 1.5 - i * .035)), h = dist * (1 - Math.pow(1 - u, 2)), t = Math.max(0, h - 56 - (i % 3) * 10), lat = (i - 3) * 9;
      const lh = lat * (1 + cono * (h / dist)), lt = lat * (1 + cono * (t / dist));
      kiroHebra(c, x + ex * t + nx * lt, y + ey * t + ny * lt, x + ex * h + nx * lh, y + ey * h + ny * lh, 6 * (i % 2 ? 1 : -1), 2.4 - Math.abs(i - 3) * .25, a * .95);
    }
  });
}
// Tornado (lanzar): espiral de viento que sale de Kiro hacia donde apunta
function kiroRemolino(x, y, ang) {
  kiroFx(x, y, 22, (c, k, a) => {
    c.shadowColor = "#8ff0e0"; c.shadowBlur = 8; c.lineCap = "round";
    for (let j = 0; j < 3; j++) { const r = 10 + 26 * Math.min(1, k * 1.5), a0 = k * 7 + j * 2.094; c.globalAlpha = a * .9; c.strokeStyle = j % 2 ? "#e8fffb" : "#8ff0e0"; c.lineWidth = 2.6; c.beginPath(); c.arc(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8, r, a0, a0 + 1.6); c.stroke(); }
  });
}
// el rival levantado: hélice de viento que sube a su alrededor mientras flota
function kiroLevanta(v) {
  kiroFx(v.cx, v.cy, KIRO_LEVITAR + 10, (c, k, a) => {
    const f = Math.min(1, k * 8, a * 6); c.lineCap = "round"; c.shadowColor = "#8ff0e0"; c.shadowBlur = 8;
    for (let j = 0; j < 2; j++) {
      c.globalAlpha = .85 * f; c.strokeStyle = j ? "#e8fffb" : "#8ff0e0"; c.lineWidth = 2.2; c.beginPath();
      for (let i = 0; i <= 14; i++) { const u = i / 14, y = v.cy + 18 - u * 52, x = v.cx + Math.sin(frame * .3 + j * 3.14 + u * 7) * (8 + u * 10); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 6; i++) { const u = (frame * .018 + i / 6) % 1; kiroCristal(c, v.cx + Math.sin(frame * .25 + i * 2) * (10 + u * 8), v.cy + 16 - u * 46, 2.6, frame * .2 + i, f * (1 - u)); }
  });
}
function kiroPuff(x, y, vx, vy) {   // la ráfaga se deshace en tres hebras de viento
  const ang = Math.atan2(vy, vx);
  kiroFx(x, y, 14, (c, k, a) => {
    c.shadowColor = "#c9fff4"; c.shadowBlur = 6;
    for (let i = -1; i <= 1; i++) { const an = ang + Math.PI + i * .75, r = 4 + 12 * Math.min(1, k * 1.8); kiroHebra(c, x + Math.cos(an) * 2, y + Math.sin(an) * 2, x + Math.cos(an) * r, y + Math.sin(an) * r, i * 3, 1.8, a); }
  });
}
function kiroGolpeMuro(x, y) {   // contra el muro: se rompe en nieve
  kiroFx(x, y, 22, (c, k, a) => {
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + kiroH(i) * .5, r = 6 + 28 * (1 - Math.pow(1 - k, 2)) * (.6 + .4 * kiroH(i + 4)); kiroCristal(c, x + Math.cos(an) * r, y + Math.sin(an) * r + k * 8, 3.2 - k, an + k * 5, a); }
    c.globalAlpha = a * .8; c.strokeStyle = "#e8fffb"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6 + 26 * k, 0, 6.283); c.stroke();
  });
}
function kiroOnda(p) {   // Huracán (lanzar): espirales de viento se abren desde Kiro hasta el radio del huracán
  kiroFx(p.cx, p.cy, 26, (c, k, a) => {
    c.lineCap = "round"; c.shadowColor = "#4fe0d0"; c.shadowBlur = 10;
    for (let j = 0; j < 4; j++) { const r = KIRO_HUR_R * (.2 + .8 * Math.min(1, k * 1.5)) * (.7 + j * .1), a0 = k * 9 + j * 1.571; c.globalAlpha = a * .9; c.strokeStyle = j % 2 ? "#e8fffb" : "#4fe0d0"; c.lineWidth = 3; c.beginPath(); c.arc(p.cx, p.cy, r, a0, a0 + 1.9); c.stroke(); }
  });
}
function kiroCorte(rv) {   // cada pasada del huracán: un tajo de viento sobre el rival
  const x = rv.cx, y = rv.cy;
  kiroFx(x, y, 12, (c, k, a) => {
    c.shadowColor = "#4fe0d0"; c.shadowBlur = 8; c.lineCap = "round"; c.globalAlpha = a; c.strokeStyle = "#e8fffb"; c.lineWidth = 3 * (1 - k * .6);
    const a0 = k * 5; c.beginPath(); c.arc(x, y, 14, a0, a0 + 2.4); c.stroke(); c.strokeStyle = "#4fe0d0"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 20, a0 + 2.6, a0 + 4.6); c.stroke();
  });
}

registrarPersonaje("kiro", {
  nombre:    "Kiro",
  categoria: "tanque",
  alcance:   "medio",
  color:     "#5fe0cc",
  icono:     "🐧",
  imagen:    "imagenes/kiro.png",
  lore:      "Nació en el ojo de una tormenta polar y el viento nunca lo soltó. Dobla las corrientes con las aletas: empuja, arrastra, levanta… y cuando se enfurece, él mismo es la tormenta.",

  stats: { vida: 90, resistencia: 78, ataque: 58, magia: 74 },

  arena: {
    hp: 226, spd: 2.7, hat: "#0e4a52", body: "#06262c",
    pills: [{ t: "Tanque", c: "#2a9a96" }, { t: "Viento", c: "#5fe0cc" }],
    pasiva: "Brisa: sus ráfagas son de corto alcance; cada acierto le da +6 % de velocidad (hasta 4 veces seguidas).",

    ataque: {
      tipo: "rango", alcance: 150, cd: 38, dano: 9, vel: 11, r: 5, col: "#c9fff4", proy: "rafaga", sfx: "wave",
      alGolpear(a, e) {                      // a = proyectil (o Kiro si fuese cuerpo a cuerpo)
        if (a && a.vx !== undefined) kiroPuff(a.x, a.y, a.vx, a.vy);
        const p = a.owner || a; if (!p || !p.s) return;
        const s = p.s;
        s.brisa = (frame - (s.brisaF || -999) > 190) ? 1 : Math.min(KIRO_BRISA_MAX, (s.brisa || 0) + 1);
        s.brisaF = frame;
        estado(p, "vel", 1 + KIRO_BRISA * s.brisa, 200);
      },
    },

    iniciar(p) { p.s = { brisa: 0, brisaF: -999 }; },
    recurso(p) {
      const n = (frame - p.s.brisaF <= 190) ? p.s.brisa : 0;
      return { pct: n / KIRO_BRISA_MAX, txt: "🍃 Brisa " + n + "/" + KIRO_BRISA_MAX + (p.fx.red ? "   🌪️ HURACÁN" : ""), col: "#5fe0cc" };
    },

    skills: [
      { e: "🌪️", n: "Tornado", cd: 420, rango: 340, dano: 16, golpes: 1, col: "#8ff0e0",
        desc: "Lanza un tornado: daña y levanta al rival por los aires (queda aturdido un instante). Desde el nivel 5 lanza DOS tornados seguidos.",
        usar(p, e, sk) {
          const doble = p.lvl >= KIRO_LVL_DOBLE;
          const lanzar = () => {
            const rv = enemigoDe(p), a = apuntar(p, rv, sk.rango);
            sfx("wave"); kiroRemolino(p.cx, p.cy, a.ang);
            proyectil(p, { ang: a.ang, vel: 7.5, rango: sk.rango, dano: sk.dano, r: 13, col: sk.col, tipo: "tornado",
              alGolpear(pr, v) {
                if (v.dead) return;                                                    // el golpe lo mató: nada que levantar
                if (v.levit) { v.stun += 18; v.levit.t += 18; v.levit.t0 += 18; }       // 2.º tornado: alarga el vuelo
                else levantar(v, KIRO_LEVITAR);
                addFl(v.cx, v.cy - 20, "🌪️ LEVANTADO", sk.col); kiroChispas(v.cx, v.cy, sk.col); kiroLevanta(v); shk(4, 8);
                for (let i = 0; i < 8; i++) addPt(v.cx, v.cy, "#d8fff8", (Math.random() - .5) * 3, -1.5 - Math.random() * 2, 3, 34);
              } });
          };
          grito(p, doble ? "🌪️🌪️ TORNADOS!" : "🌪️ TORNADO!", sk.col);
          lanzar();
          if (doble) luego(16, lanzar, p);
        } },

      { e: "💨", n: "Corriente", cd: 660, rango: 330, dano: 14, golpes: 1, col: "#6fd6ff",
        desc: "Si el rival está lejos, lo ATRAE hacia ti. Si está cerca, lo ALEJA de un empujón y le hace daño (más si lo estrella contra un muro).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          if (!a.enRango) return false;                            // sin rival a la vista: no gasta el enfriamiento
          const cerca = a.d <= KIRO_CERCA;
          sfx("pull");
          if (cerca) {
            grito(p, "💨 EMPUJÓN!", sk.col); kiroRafaga(p.cx, p.cy, a.ang, KIRO_CERCA + 60, .6);
            dmgP(e, sk.dano, p);
            empujar(e, a.ang, 150, 9, (v, choco) => { if (choco) { dmgP(v, 9, p); addFl(v.cx, v.cy - 18, "💥 CONTRA EL MURO", sk.col); kiroChispas(v.cx, v.cy, sk.col); kiroGolpeMuro(v.cx, v.cy); } });
          } else {
            grito(p, "🌀 ATRAER!", sk.col); kiroRafaga(e.cx, e.cy, a.ang + Math.PI, a.d, -.5);
            dmgP(e, Math.round(sk.dano * .6), p);
            empujar(e, a.ang + Math.PI, Math.max(30, a.d - 52), 10, v => { estado(v, "slow", .75, 50); });
          }
          for (let i = 0; i < 14; i++) {                           // estela de viento entre los dos
            const t = Math.random(), x = p.cx + (e.cx - p.cx) * t, y = p.cy + (e.cy - p.cy) * t, s = cerca ? 1 : -1;
            addPt(x, y, "#e8fffb", Math.cos(a.ang) * 3.5 * s, Math.sin(a.ang) * 3.5 * s, 2.4, 22);
          }
        } },

      { e: "🌀", n: "Huracán", cd: 1500, rango: 0, dano: 6, golpes: 20, col: "#4fe0d0",
        desc: "Se vuelve huracán 5 s: hace MUCHO daño a su alrededor, recibe 40 % menos de daño, corre más y arrastra al rival hacia su centro poco a poco.",
        usar(p, e, sk) {
          grito(p, "🌀 HURACÁN!", sk.col); sfx("quake"); shk(5, 14); kiroOnda(p);
          estado(p, "vel", KIRO_HUR_VEL, KIRO_HUR_T); estado(p, "red", KIRO_HUR_RED, KIRO_HUR_T);
          zona({ x: p.cx, y: p.cy, r: KIRO_HUR_R, t: KIRO_HUR_T, cada: 1, col: sk.col, dueno: p, sigue: true,
            alTick(z) {
              z.n = (z.n || 0) + 1;
              for (const rv of enemigosDe(p)) {
                if (rv.dead) continue;
                const d = Math.hypot(rv.cx - z.x, rv.cy - z.y);
                if (d < KIRO_HUR_ATRAE && d > 24 && !rv.jumping && !rv.imp) {        // los va acercando poco a poco
                  const k = KIRO_HUR_FUERZA / d; mover(rv, (z.x - rv.cx) * k, (z.y - rv.cy) * k);
                }
                if (z.n % 15 === 0 && enRadio(rv, z.x, z.y, z.r)) {
                  if (dmgP(rv, sk.dano, p)) { kiroCorte(rv); for (let i = 0; i < 3; i++) addPt(rv.cx, rv.cy, "#d8fff8", (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.5, 20); }
                }
              }
              if (z.n % 6 === 0) addPt(z.x + (Math.random() - .5) * z.r * 1.4, z.y + (Math.random() - .5) * z.r * 1.4, "#d8fff8", Math.cos(z.n) * 2, Math.sin(z.n) * 2, 2, 24);
            },
            dib(c, z) {                                                              // el huracán se ve girando alrededor de Kiro
              const t = frame * .16, k = Math.min(1, (z.t0 - z.t) / 14, z.t / 18);
              c.globalAlpha = .22 * k; c.fillStyle = z.col; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 6.283); c.fill();
              c.lineCap = "round"; c.shadowColor = z.col; c.shadowBlur = 10;
              for (let i = 0; i < 9; i++) {
                const rr = z.r * (.25 + i / 11), a0 = t * (1.5 - i * .08) + i * 1.9;
                c.globalAlpha = (.75 - i * .05) * k; c.strokeStyle = i % 2 ? "#e8fffb" : z.col; c.lineWidth = 3.2 - i * .18;
                c.beginPath(); c.arc(z.x, z.y, rr, a0, a0 + 1.7); c.stroke();
              }
              c.globalAlpha = .5 * k; c.strokeStyle = z.col; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 6.283); c.stroke();
              c.shadowBlur = 0;
              for (let i = 0; i < 16; i++) {                                       // nieve y esquirlas arrastradas por el viento
                const rf = .25 + .75 * ((i * .37) % 1), an = t * (1.5 - rf * .9) + i * 2.4;
                kiroCristal(c, z.x + Math.cos(an) * z.r * rf, z.y + Math.sin(an) * z.r * rf * .92, 2 + (i % 3) * .8, an * 2, .85 * k);
              }
              c.globalAlpha = .55 * k; c.strokeStyle = "#e8fffb"; c.lineWidth = 1.6;
              for (let i = 0; i < 6; i++) { const an = -t * .9 + i * 1.047; c.beginPath(); c.arc(z.x, z.y, z.r + 6, an, an + .35); c.stroke(); }          // rayas que escapan por el borde
              c.globalAlpha = .4 * k; c.setLineDash([3, 5]); c.beginPath(); c.arc(z.x, z.y, 9, 0, 6.283); c.stroke(); c.setLineDash([]);         // el ojo del huracán
            } });
        } },
    ],

    dibujo: {
      ojo: "#7fffee",
      proy: {
        rafaga(c, pr) {                       // ráfaga: dos hebras de viento curvas con rizo y copos de nieve
          const a = Math.atan2(pr.vy, pr.vx), ex = Math.cos(a), ey = Math.sin(a);
          c.shadowColor = pr.col; c.shadowBlur = 8;
          kiroHebra(c, pr.x - ex * 18 - ey * 4, pr.y - ey * 18 + ex * 4, pr.x + ex * 8 - ey * 4, pr.y + ey * 8 + ex * 4, 5, 2.4, .95);
          kiroHebra(c, pr.x - ex * 15 + ey * 4, pr.y - ey * 15 - ex * 4, pr.x + ex * 9 + ey * 4, pr.y + ey * 9 - ex * 4, -5, 2.2, .9);
          c.shadowBlur = 0;
          for (let i = 1; i <= 3; i++) kiroCristal(c, pr.x - ex * (14 + i * 8) + (kiroH(i + Math.floor(frame / 3)) - .5) * 8, pr.y - ey * (14 + i * 8) + (kiroH(i * 3 + Math.floor(frame / 3)) - .5) * 8, 2.2, frame * .3 + i, .8 - i * .2);
        },
        tornado(c, pr) {                      // embudo giratorio con escombros, nieve y polvo en el suelo
          const t = frame * .35, R = pr.r, a = Math.atan2(pr.vy, pr.vx);
          for (let i = 1; i <= 3; i++) { c.fillStyle = "rgba(200,240,235," + (.16 - i * .04) + ")"; c.beginPath(); c.ellipse(pr.x - Math.cos(a) * i * 9, pr.y + R * .9, R * (1.1 - i * .15), R * .3, 0, 0, 6.283); c.fill(); }
          c.fillStyle = "rgba(20,60,64,.28)"; c.beginPath(); c.ellipse(pr.x, pr.y + R * .9, R * .9, R * .32, 0, 0, 6.283); c.fill();
          c.shadowColor = pr.col; c.shadowBlur = 12; c.lineCap = "round";
          for (let i = 0; i < 7; i++) {
            const f = i / 6, y = pr.y + R * .8 - f * R * 2.2, w = R * (.3 + f * .95), off = Math.sin(t + i * 1.3) * R * .22;
            c.strokeStyle = i % 2 ? "#e8fffb" : pr.col; c.globalAlpha = .95 - f * .25; c.lineWidth = 2.6;
            c.beginPath(); c.ellipse(pr.x + off, y, w, w * .3, 0, Math.PI * .1, Math.PI * .95); c.stroke();
          }
          c.shadowBlur = 0;
          for (let i = 0; i < 6; i++) { const f = (i / 6 + frame * .012) % 1, an = t * 1.6 + i * 1.05, w = R * (.5 + f * 1.1); kiroCristal(c, pr.x + Math.cos(an) * w, pr.y + R * .7 - f * R * 2.3 + Math.sin(an) * w * .3, 2.2 + (i % 2), an * 2, .9); }
        },
      },
      aura(c, p, x, y, s) {                   // brisa: hilos de viento mientras acumula velocidad
        const n = (frame - p.s.brisaF <= 190) ? p.s.brisa : 0; if (!n || p.fx.red) return;
        c.save(); c.strokeStyle = "rgba(210,255,248," + (.25 + n * .1) + ")"; c.lineWidth = 1.4; c.lineCap = "round";
        for (let i = 0; i < n; i++) { const a = frame * .12 + i * 1.6; c.beginPath(); c.arc(0, 0, 21 + i * 1.5, a, a + 1.1); c.stroke(); }
        c.restore();
      },
      extra(c, p, x, y, s) {                  // bufanda que ondea con el viento; en huracán, bandas de viento cruzando al pingüino
        const f = p.facing > 0 ? 1 : -1, v = 1 + Math.min(2, Math.hypot(p.vx || 0, p.vy || 0) * .3);
        c.save(); c.lineCap = "round"; c.strokeStyle = "#5fe0cc"; c.lineWidth = 3; c.shadowColor = "#5fe0cc"; c.shadowBlur = 5;
        c.beginPath(); c.moveTo(-f * 5, 3); c.quadraticCurveTo(-f * 12, 1 + Math.sin(frame * .22) * 2 * v, -f * (19 + 3 * v), 4 + Math.sin(frame * .22 + 1) * 3 * v); c.stroke();
        c.strokeStyle = "#c9fff4"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-f * 5, 5); c.quadraticCurveTo(-f * 11, 6 + Math.sin(frame * .25 + 2) * 2 * v, -f * (16 + 3 * v), 9 + Math.sin(frame * .25 + 3) * 2.5 * v); c.stroke(); c.restore();
        if (!p.fx.red) return;
        c.save(); c.lineCap = "round"; c.shadowColor = "#4fe0d0"; c.shadowBlur = 8;
        for (let i = 0; i < 5; i++) {
          const f = i / 4, a = frame * .3 + i * 1.4, w = 8 + f * 12;
          c.strokeStyle = i % 2 ? "rgba(232,255,251,.9)" : "rgba(79,224,208,.9)"; c.lineWidth = 2.2;
          c.beginPath(); c.ellipse(Math.sin(a) * 2, y + 6 + f * 22, w, w * .3, 0, Math.PI * .05, Math.PI * .95); c.stroke();
        }
        c.restore();
      },
    },
  },
});
