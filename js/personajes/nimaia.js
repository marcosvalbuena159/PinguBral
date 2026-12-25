// ═══════════════════════════════════════════════════════
//  NIMAIA · mago · alcance medio · tierra y naturaleza        (antes "Naturaleza")
//  css asociado: css/personajes/nimaia.css
//  Ya NO controla el aire: solo tierra y naturaleza.
//
//  Q  Enredadera       inmoviliza al rival 2 s y lo envenena.
//  W  Bosque Espinoso  3,5 s de raíces a su alrededor: ralentizan, dañan un poco, la curan y CLAVAN espinas: una más cada
//                      0,33 s (hasta 10) en cada enemigo dentro. Las espinas se quedan 9 s.
//  E  Desgarre         ARRANCA las espinas de los enemigos marcados (a menos de 440 px): cuantas más espinas acumuladas,
//                      más daño (base + daño por espina). Sin espinas no se puede usar.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const NIM_ESP_MAX  = 10;    // espinas máximas acumuladas en un enemigo
const NIM_ESP_T    = 540;   // cuánto duran desde la última que se clava (9 s)
const NIM_W_T      = 210;   // Bosque Espinoso: 3,5 s
const NIM_W_CADA   = 20;    // una espina por enemigo cada 20 frames
const NIM_W_DANO   = 7;     // daño por pulso
const NIM_W_SLOW   = 0.6;   // ralentiza al 60 %
const NIM_W_CURA   = 4;     // cura por pulso
const NIM_E_BASE   = 26;    // Desgarre: daño base…
const NIM_E_POR    = 16;    // …más esto por cada espina arrancada
const NIM_VERDE = "#66dd44", NIM_SANGRE = "#d6ff3a";

// Espinas clavadas: p.s.esp = [{ en, n, hasta }]  (hasta = frame en que caducan). Se crea sola, así que también sirve si Leyla copia las habilidades.
function nimLista(p) {
  const l = p.s.esp || (p.s.esp = []);
  if (l.some(r => r.en.dead || frame >= r.hasta)) p.s.esp = l.filter(r => !r.en.dead && frame < r.hasta);
  return p.s.esp;
}
// espinas acumuladas de Nimaia (p) en un enemigo
function nimEsp(p, en) { const r = nimLista(p).find(x => x.en === en); return r ? r.n : 0; }
function nimClavar(p, en, n) {
  const l = nimLista(p); let r = l.find(x => x.en === en); if (!r) { r = { en, n: 0, hasta: 0 }; l.push(r); }
  r.n = Math.min(NIM_ESP_MAX, r.n + n); r.hasta = frame + NIM_ESP_T;
}
// Dibujo de las espinas clavadas en cada enemigo marcado (n puntas alrededor + número)
function nimDibEspinas(c, p) {
  if (!p.s || !p.s.esp) return;
  for (const r of p.s.esp) {
    const en = r.en; if (en.dead || frame >= r.hasta || !(r.n > 0)) continue;
    const t = frame * .03, k = Math.min(1, (r.hasta - frame) / 40);
    c.save(); c.globalAlpha = k;
    for (let i = 0; i < r.n; i++) {
      const a = i / NIM_ESP_MAX * 6.283 + t, rr = 20 + (i % 2) * 3, x = en.cx + Math.cos(a) * rr, y = en.cy + 4 + Math.sin(a) * rr * .55 - 6;
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = r.n >= 7 ? NIM_SANGRE : "#88dd44"; c.shadowColor = NIM_VERDE; c.shadowBlur = 6;
      c.beginPath(); c.moveTo(7, 0); c.lineTo(-3, 2.6); c.lineTo(-3, -2.6); c.closePath(); c.fill(); c.restore();
    }
    c.shadowBlur = 0; c.font = "bold 11px system-ui,sans-serif"; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "rgba(0,0,0,.65)"; c.fillStyle = r.n >= 7 ? NIM_SANGRE : "#bfff7a";
    c.strokeText("🌵" + r.n, en.cx, en.cy - 28); c.fillText("🌵" + r.n, en.cx, en.cy - 28);
    c.restore();
  }
}

// ── Animaciones propias: lianas, raíces, zarzas y zarpazos de espinas (nada de anillos genéricos) ──
const NIM_TIERRA = "#8a6020";
function nimHoja(c, x, y, ang, L, col) { c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .5, -L * .5, L, 0); c.quadraticCurveTo(L * .5, L * .5, 0, 0); c.fill(); c.restore(); }
// Q: una liana viva que sale de Nimaia y se estira hasta la punta, con hojas y un brote enroscado
function nimLiana(c, pr) {
  const o = pr.owner, x0 = o.cx, y0 = o.cy, dx = pr.x - x0, dy = pr.y - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(5, Math.round(L / 14)), ang = Math.atan2(dy, dx), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(i * .95 - frame * .45) * 6 * Math.min(1, t * 5); pts.push([x0 + dx * t + nx * w, y0 + dy * t + ny * w]); }
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  for (const [col, lw] of [["#1d5a10", 4.6], ["#5fcf30", 2]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }
  for (let i = 2; i < n; i += 2) { const q = pts[i], sg = (i / 2) % 2 ? 1 : -1; nimHoja(c, q[0], q[1], ang + sg * 1.05, 8 + (i % 4), i % 4 ? "#4fbf2a" : "#7ae04a"); }
  const q = pts[n]; c.strokeStyle = "#a8ff6a"; c.lineWidth = 2.4; c.shadowColor = "#66dd44"; c.shadowBlur = 8;       // brote enroscado en la punta
  c.beginPath(); for (let t = 0; t <= 9; t++) { const a = ang + t * .75, r = 1 + t * .8; c.lineTo(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r); } c.stroke();
  c.restore();
}
// Q (al acertar): raíces que brotan de la tierra y se enroscan al rival mientras está inmovilizado
function nimRaicesDib(c, z) {
  const el = z.t0 - z.t, k = Math.min(1, el / 14), fade = Math.min(1, z.t / 22); if (fade <= 0) return;
  c.save(); c.globalAlpha = fade; c.lineCap = "round";
  c.fillStyle = "rgba(90,60,20,.38)"; c.beginPath(); c.ellipse(z.x, z.y + 13, 27 * k, 11 * k, 0, 0, 6.283); c.fill();
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + .4, bx = z.x + Math.cos(a) * 23, by = z.y + 13 + Math.sin(a) * 9, h = (26 + (i % 3) * 8) * k, sw = Math.sin(frame * .13 + i * 2) * 1.6;
    const ex = z.x + Math.cos(a + 2.5) * 9, ey = z.y + 10 - h;
    for (const [col, lw] of [["#4a3010", 4.4], ["#5fcf30", 2]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx + Math.cos(a + 1.6) * 12, by - h * .35, z.x + Math.cos(a + 2.2) * 14 + sw, z.y + 12 - h * .75, ex, ey); c.stroke(); }
    if (k > .7) nimHoja(c, ex, ey, a + 2.5 + Math.PI * .5, 7, "#7ae04a");
  }
  c.restore();
}
function nimRaices(p, en, frames) {
  if (SIM) return;
  zona({ x: en.cx, y: en.cy, r: 0, t: frames, cada: 1, dueno: p, dib: nimRaicesDib, alTick(z) { if (en.dead) z.t = 0; z.x = en.cx; z.y = en.cy; } });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; addPt(en.cx + Math.cos(a) * 16, en.cy + 12, i % 2 ? NIM_TIERRA : "#66dd44", Math.cos(a) * 1.6, -1.6 - (i % 3) * .5, 3, 24); }
}
// W: un anillo de zarzas que brotan del suelo y se estiran con cada pulso
function nimBosqueDib(c, z) {
  const el = z.t0 - z.t, k = Math.min(1, el / 16), fade = Math.min(1, z.t / 24), R = z.r; if (fade <= 0) return;
  const pul = frame - (z.pulso == null ? -99 : z.pulso), pk = pul >= 0 && pul < 12 ? 1 - pul / 12 : 0;
  c.save(); c.globalAlpha = fade;
  const g = c.createRadialGradient(z.x, z.y, R * .1, z.x, z.y, R * k); g.addColorStop(0, "rgba(70,150,35,.14)"); g.addColorStop(1, "rgba(35,95,18,.42)");
  c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, R * k, 0, 6.283); c.fill();
  c.lineCap = "round"; c.strokeStyle = "rgba(60,40,15,.55)"; c.lineWidth = 2.2;                    // raíces del suelo hacia el centro
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .5; c.beginPath(); c.moveTo(z.x + Math.cos(a) * R * .9 * k, z.y + Math.sin(a) * R * .9 * k); c.quadraticCurveTo(z.x + Math.cos(a + .6) * R * .5, z.y + Math.sin(a + .6) * R * .5, z.x + Math.cos(a + 1.1) * R * .18, z.y + Math.sin(a + 1.1) * R * .18); c.stroke(); }
  const n = 13;
  for (let i = 0; i < n; i++) {                                                               // zarzas: matas de espinas en el borde
    const a = i / n * 6.283 + .2, bx = z.x + Math.cos(a) * R * .9 * k, by = z.y + Math.sin(a) * R * .9 * k, sw = Math.sin(frame * .07 + i * 1.7) * .12, L = (26 + (i % 3) * 6 + pk * 12) * k;
    c.fillStyle = "#1f5a10"; c.beginPath(); c.arc(bx, by, 6.5 * k, 0, 6.283); c.fill();
    for (let j = -2; j <= 2; j++) {
      const aa = a + sw + j * .38, l = L * (j ? (Math.abs(j) > 1 ? .55 : .75) : 1), px = -Math.sin(aa) * 3.4, py = Math.cos(aa) * 3.4;
      c.fillStyle = j ? "#2f7a18" : (pk > 0 ? "#d6ff3a" : "#7ae04a"); c.beginPath(); c.moveTo(bx + px, by + py); c.lineTo(bx + Math.cos(aa) * l, by + Math.sin(aa) * l); c.lineTo(bx - px, by - py); c.closePath(); c.fill();
    }
  }
  if (pk > 0) { c.strokeStyle = "rgba(214,255,58," + (pk * .7) + ")"; c.lineWidth = 2.5; c.beginPath(); c.arc(z.x, z.y, R * (1 - pk * .35) * k, 0, 6.283); c.stroke(); }
  c.restore();
}
// E: látigo de espinas hasta el rival + tres zarpazos + espinas que salen disparadas (más largas cuanto más espinas arranca)
function nimDesgarreFx(p, en, n) {
  if (SIM) return;
  const x0 = p.cx, y0 = p.cy, ex = en.cx, ey = en.cy, L = Math.hypot(ex - x0, ey - y0) || 1, ang = Math.atan2(ey - y0, ex - x0), nx = -Math.sin(ang), ny = Math.cos(ang);
  effects.push({ x: ex, y: ey, col: NIM_SANGRE, t: "desgarre", l: 28, ml: 28, dib(c, ef, a) {
    const k = 1 - a; c.save(); c.lineCap = "round"; c.globalAlpha = Math.min(1, a * 2.2);
    if (k < .55) {                                                                           // látigo de espinas que se estira
      const kk = Math.min(1, k / .3), m = Math.max(4, Math.round(L / 16) * kk | 0); c.strokeStyle = "#2f7a18"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x0, y0);
      for (let i = 1; i <= m; i++) { const t = i / Math.max(1, Math.round(L / 16)), w = Math.sin(i * 1.3 + k * 9) * 5; c.lineTo(x0 + (ex - x0) * Math.min(1, t * kk) + nx * w, y0 + (ey - y0) * Math.min(1, t * kk) + ny * w); } c.stroke();
    }
    for (let i = 0; i < 3; i++) {                                                            // zarpazos
      const t = Math.max(0, Math.min(1, (k - .22 - i * .07) / .22)); if (t <= 0) continue; const o = (i - 1) * 11;
      c.strokeStyle = i === 1 ? "#ffffff" : NIM_SANGRE; c.lineWidth = 3.2 - Math.abs(i - 1) * .7; c.shadowColor = NIM_SANGRE; c.shadowBlur = 10;
      c.beginPath(); c.moveTo(ex - 18 + o, ey - 24); c.lineTo(ex - 18 + o + 36 * t, ey - 24 + 48 * t); c.stroke();
    }
    c.shadowBlur = 0; const e2 = 1 - Math.pow(1 - Math.min(1, k * 1.4), 3), m2 = 6 + n * 2, len = (12 + n * 3.2) * e2;
    for (let i = 0; i < m2; i++) {                                                           // espinas arrancadas, hacia fuera
      const aa = i / m2 * 6.283 + (i % 2) * .15, r0 = 10 + e2 * 8, px = -Math.sin(aa) * 2, py = Math.cos(aa) * 2;
      c.fillStyle = i % 2 ? NIM_SANGRE : "#88dd44"; c.beginPath(); c.moveTo(ex + Math.cos(aa) * r0 + px, ey + Math.sin(aa) * r0 + py); c.lineTo(ex + Math.cos(aa) * (r0 + len), ey + Math.sin(aa) * (r0 + len)); c.lineTo(ex + Math.cos(aa) * r0 - px, ey + Math.sin(aa) * r0 - py); c.closePath(); c.fill();
    }
    c.restore();
  } });
}

registrarPersonaje("nimaia", {
  nombre:    "Nimaia",
  categoria: "mago",
  alcance:   "medio",
  color:     "#66dd44",
  icono:     "🐧",
  imagen:    "imagenes/nimaia.png",
  lore:      "Guardiana del último bosque verde del Ártico. Su magia es anterior incluso a los pingüinos: la tierra se mueve y las raíces despiertan cuando ella lo pide.",

  stats: { vida: 66, resistencia: 60, ataque: 55, magia: 88 },

  arena: {
    hp: 201, spd: 3, hat: "#1a3a0a", body: "#0a1e04",
    pills: [{ t: "Mago", c: "#338822" }, { t: "Tierra", c: "#8a6020" }, { t: "Naturaleza", c: "#44aa22" }],
    pasiva: "Espinas venenosas: su ataque normal lanza una espina que envenena (daño por tiempo, no se acumula). Las espinas clavadas por su Bosque se acumulan y las arranca con el Desgarre.",

    ataque: {
      tipo: "rango", alcance: 210, cd: 36, dano: 8, vel: 12, r: 4, col: "#88dd44", proy: "espina", sfx: "pull",
      alDisparar(p, e, pr) { pr.alGolpear = (pp, en) => dot(en, p, { tag: "veneno", dano: 2, cada: 20, dur: 100, col: "#66dd44" }); },
    },

    iniciar(p) { p.s = { esp: [] }; },
    alMorir(p) { p.s.esp = []; },
    recurso(p) {                                   // espinas clavadas (la mayor pila)
      const l = nimLista(p); if (!l.length) return null;
      const m = Math.max(...l.map(r => r.n)); return { pct: m / NIM_ESP_MAX, txt: "🌵 espinas " + m + "/" + NIM_ESP_MAX + (l.length > 1 ? " · " + l.length + " enemigos" : ""), col: NIM_SANGRE };
    },

    skills: [
      { e: "🌿", n: "Enredadera", cd: 420, rango: 380, dano: 16, golpes: 1, col: "#44cc22",
        desc: "Una enredadera que inmoviliza al rival 2 s y lo envenena.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌿 ENREDADERA!", "#44cc22"); sfx("pull");
          proyectil(p, { ang: a.ang, vel: 10, rango: sk.rango, dano: sk.dano, r: 8, col: "#44cc22", tipo: "vid",
            alGolpear(pr, en) { inmovilizar(en, 120); dot(en, p, { tag: "veneno", dano: 2, cada: 20, dur: 100, col: "#66dd44" }); addFl(en.cx, en.cy - 16, "🌿 ATRAPADO", "#44cc22"); nimRaices(p, en, 120); } });
          for (let i = 0; i < 6; i++) addPt(p.cx, p.cy, i % 2 ? "#7ae04a" : "#3f9a1f", Math.cos(a.ang + (i - 2.5) * .35) * 2.4, Math.sin(a.ang + (i - 2.5) * .35) * 2.4, 3, 20);
        } },
      { e: "🌳", n: "Bosque Espinoso", cd: 640, rango: 115, dano: NIM_W_DANO, golpes: 10, col: "#88ff44",
        desc: "3,5 s: raíces y espinas alrededor de ella; ralentizan, dañan un poco, la curan y CLAVAN una espina más cada 0,33 s (hasta 10) en cada enemigo dentro. Las espinas duran 9 s: arráncalas con el Desgarre.",
        usar(p, e, sk) {
          grito(p, "🌳 BOSQUE!", "#88ff44"); sfx("buff"); shk(3, 8);
          for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; addPt(p.cx + Math.cos(a) * sk.rango * .8, p.cy + Math.sin(a) * sk.rango * .8, i % 2 ? NIM_TIERRA : "#66dd44", Math.cos(a) * 1.2, Math.sin(a) * 1.2 - 1, 3.2, 26); }
          zona({ x: p.cx, y: p.cy, r: sk.rango, t: NIM_W_T, cada: NIM_W_CADA, sigue: true, dueno: p, dib: nimBosqueDib,
            alTick(z) {
              z.pulso = frame;
              enZona(p, z.x, z.y, z.r).forEach(en => {
                dmgP(en, sk.dano, p, { dot: true }); estado(en, "slow", NIM_W_SLOW, 30); nimClavar(p, en, 1);
                addPt(en.cx, en.cy, "#bfff7a", (Math.random() - .5) * 2, -1 - Math.random() * 1.5, 2.6, 16);
              });
              curar(p, NIM_W_CURA); addPt(z.x + (Math.random() - .5) * z.r * 1.6, z.y + (Math.random() - .5) * z.r * 1.6, NIM_VERDE, 0, -1, 3, 18);
            } });
        } },

      { e: "🌵", n: "Desgarre", cd: 900, rango: 440, dano: NIM_E_BASE, golpes: 1, col: NIM_SANGRE,
        desc: "ARRANCA las espinas clavadas en los enemigos a menos de 440 px: " + NIM_E_BASE + " de daño más " + NIM_E_POR + " por cada espina acumulada (hasta 10). Sin espinas no se puede usar.",
        usar(p, e, sk) {
          const lista = nimLista(p).filter(r => r.n > 0 && dst(p, r.en) <= sk.rango && !hidden(r.en, p));
          if (!lista.length) { grito(p, "Sin espinas", "#999"); return false; }             // no gasta el enfriamiento
          grito(p, "🌵 DESGARRE!", sk.col); sfx("boom"); shk(6, 14);
          for (const r of lista) {
            const en = r.en, n = r.n; r.n = 0; r.hasta = 0;
            const d = dmgP(en, sk.dano + NIM_E_POR * n, p);
            nimDesgarreFx(p, en, n);
            addFl(en.cx, en.cy - 22, "🌵 ×" + n + " DESGARRE", sk.col);
            for (let i = 0; i < 6 + n * 2; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 4; addPt(en.cx, en.cy, i % 2 ? NIM_SANGRE : "#88dd44", Math.cos(a) * v, Math.sin(a) * v, 3.2, 26); }
          }
        } },
    ],

    dibujo: {
      ojo: "#88ff44",
      mundo(c, p) { nimDibEspinas(c, p); },
      proy: {
        espina(c, pr) {                                           // espina curva con una gota de veneno detrás
          const a = Math.atan2(pr.vy, pr.vx); c.shadowColor = "#66dd44"; c.shadowBlur = 8;
          for (let i = 1; i <= 3; i++) { c.fillStyle = "rgba(160,255,90," + (.5 - i * .13) + ")"; c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 5, pr.y - Math.sin(a) * i * 5, 2.6 - i * .5, 0, 6.283); c.fill(); }
          c.translate(pr.x, pr.y); c.rotate(a); c.fillStyle = "#88dd44"; c.beginPath(); c.moveTo(10, 0); c.quadraticCurveTo(0, -4.5, -6, -2); c.lineTo(-6, 2); c.quadraticCurveTo(0, 4.5, 10, 0); c.fill();
          c.fillStyle = "#d6ff3a"; c.beginPath(); c.arc(-3, 0, 1.6, 0, 6.283); c.fill();
        },
        vid(c, pr) { nimLiana(c, pr); },
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 4, 1, x + s / 2, y + s / 2, s * .52); bg.addColorStop(0, "#0e2808"); bg.addColorStop(1, "#0a1e04");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .48, s * .56, 0, 0, 6.283); c.fill();
        c.shadowColor = "#66dd44"; c.shadowBlur = 10; c.strokeStyle = "#66dd4488"; c.lineWidth = 1.6; c.stroke(); c.shadowBlur = 0;
        c.fillStyle = "rgba(80,200,40,.3)"; c.beginPath(); c.ellipse(x + s * .18, y + s * .28, 5, 9, .4, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(x + s * .82, y + s * .28, 5, 9, -.4, 0, 6.283); c.fill(); return true;
      },
    },
  },
});
