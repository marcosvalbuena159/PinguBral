// ═══════════════════════════════════════════════════════
//  NILO · guerrero · alcance medio · velocidad        (antes "Velocista")
//  css asociado: css/personajes/nilo.css
//  Recurso: inercia (0-16). Crece al correr y se suma al daño del Dash.
// ═══════════════════════════════════════════════════════
const NILO_INERCIA_MAX = 16;

// ── visuales: estelas de neón, ecos de velocidad y tajos relámpago (solo dibujo: sin Math.random ni cambios de juego) ──
function niloH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function niloFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: "#44ffcc", t: "niloFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// copia exacta de las partículas (y el temblor) de explosion() sin el estallido genérico: mismas llamadas a Math.random que el original
function niloChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
// raya de velocidad: se apaga hacia la cola, borde de neón y núcleo blanco
function niloRaya(c, x1, y1, x2, y2, w, a) {
  const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, "rgba(68,255,204,0)"); g.addColorStop(.7, "rgba(68,255,204," + (.8 * a).toFixed(2) + ")"); g.addColorStop(1, "rgba(235,255,250," + a.toFixed(2) + ")");
  c.strokeStyle = g; c.lineWidth = w; c.lineCap = "round"; c.shadowColor = "#44ffcc"; c.shadowBlur = 8; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
// eco de velocidad: la silueta se queda atrás desdibujada en cian
function niloEco(pp) {
  const x = pp.cx, y = pp.cy, f = pp.facing > 0 ? 1 : -1;
  niloFx(x, y, 15, (c, k, a) => {
    c.globalAlpha = a * .5; const g = c.createLinearGradient(x - f * 26, y, x + f * 8, y); g.addColorStop(0, "rgba(68,255,204,0)"); g.addColorStop(1, "rgba(68,255,204,.8)");
    c.fillStyle = g; c.beginPath(); c.moveTo(x - f * 26, y); c.lineTo(x, y - 14); c.lineTo(x, y + 16); c.closePath(); c.fill();
    c.globalAlpha = a * .75; c.strokeStyle = "#aaffee"; c.lineWidth = 1.5; c.shadowColor = "#44ffcc"; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y + 2, 12 * (1 - k * .25), 15, 0, 0, 6.283); c.stroke();
  });
}
// tajo relámpago: dos rayas finas que se cruzan sobre el rival
function niloTajo(x, y, ang) {
  niloFx(x, y, 11, (c, k, a) => {
    const L = 28 * Math.min(1, k * 3.2);
    for (const d of [1.0, -1.0]) { const a0 = ang + d, ex = Math.cos(a0), ey = Math.sin(a0); niloRaya(c, x - ex * L, y - ey * L, x + ex * L, y + ey * L, 2.6 * (1 - k * .6), a); }
    c.fillStyle = "#eafff9"; c.shadowBlur = 0; for (let i = 0; i < 4; i++) { const an = ang + i * 1.571 + .4, r = 6 + 16 * k; c.globalAlpha = a; c.beginPath(); c.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, 1.6 * (1 - k), 0, 6.283); c.fill(); }
  });
}
// impacto del Dash: onda de choque hacia delante, rayos en abanico y destello
function niloImpacto(x, y, ang) {
  niloFx(x, y, 20, (c, k, a) => {
    if (k < .25) { c.globalAlpha = (1 - k / .25) * .8; c.fillStyle = "#eafff9"; c.beginPath(); c.arc(x, y, 8 + 18 * k * 4, 0, 6.283); c.fill(); }
    for (let i = 0; i < 9; i++) { const an = ang + (i - 4) * .34, r1 = 10 + 38 * Math.min(1, k * 1.6) * (.6 + .4 * niloH(i + x * .1)), r0 = Math.max(4, r1 - 16); niloRaya(c, x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an) * r1, y + Math.sin(an) * r1, 2.2, a); }
    c.globalAlpha = a * .8; c.strokeStyle = "#44ffcc"; c.lineWidth = 2.4; c.shadowColor = "#44ffcc"; c.shadowBlur = 8; c.beginPath(); c.arc(x, y, 6 + 32 * k, ang - 1.2, ang + 1.2); c.stroke();
  });
}
// arranque del Dash: cono de rayas hacia atrás
function niloArranque(p, ang) {
  const x = p.cx, y = p.cy;
  niloFx(x, y, 14, (c, k, a) => {
    for (let i = 0; i < 7; i++) { const an = ang + Math.PI + (i - 3) * .17, r1 = 14 + 46 * Math.min(1, k * 2.2) * (.6 + .4 * niloH(i + 2)); niloRaya(c, x + Math.cos(an) * 8, y + Math.sin(an) * 8, x + Math.cos(an) * r1, y + Math.sin(an) * r1, 2.4 - Math.abs(i - 3) * .3, a); }
  });
}
// Esquiva: las rayas se cierran sobre él
function niloEsquiva(p) {
  niloFx(p.cx, p.cy, 22, (c, k, a) => {
    const x = p.cx, y = p.cy;
    for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + k * 2, r1 = 46 - 36 * Math.min(1, k * 1.5), r0 = r1 + 16; niloRaya(c, x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an) * r1, y + Math.sin(an) * r1, 2, a); }
    c.globalAlpha = a * .8; c.strokeStyle = "#aaffee"; c.lineWidth = 2; c.shadowColor = "#44ffcc"; c.shadowBlur = 8; c.beginPath(); c.arc(x, y, 12 + 18 * k, 0, 6.283); c.stroke();
  });
}
// Furia Veloz (inicio): nova de rayas radiales con arcos eléctricos
function niloNova(p) {
  niloFx(p.cx, p.cy, 30, (c, k, a) => {
    const x = p.cx, y = p.cy, e = 1 - Math.pow(1 - Math.min(1, k * 1.7), 3);
    if (k < .3) { const g = c.createRadialGradient(x, y, 2, x, y, 40 + 40 * k); g.addColorStop(0, "rgba(235,255,250," + (.9 * (1 - k / .3)).toFixed(2) + ")"); g.addColorStop(1, "rgba(68,255,204,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, 40 + 40 * k, 0, 6.283); c.fill(); }
    for (let i = 0; i < 18; i++) { const an = i / 18 * 6.283 + niloH(i) * .2, r1 = 90 * e * (.6 + .4 * niloH(i + 3)), r0 = Math.max(8, r1 - 30); niloRaya(c, x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an) * r1, y + Math.sin(an) * r1, 2.6, a); }
    c.globalAlpha = a * .85; c.strokeStyle = "#44ffcc"; c.lineWidth = 3; c.shadowColor = "#44ffcc"; c.shadowBlur = 10; c.beginPath(); c.arc(x, y, 90 * e, 0, 6.283); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = "#eafff9"; c.shadowBlur = 0;
    for (let j = 0; j < 3; j++) { const a0 = j * 2.094 + k * 3; c.beginPath(); for (let i = 0; i <= 8; i++) { const an = a0 + i * .1, r = 52 * e + (niloH(i + j * 9 + Math.floor(k * 12)) - .5) * 10; if (i) c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); else c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } c.stroke(); }
  });
}
// embestida de la Furia: un rayo en zigzag entre su posición y el rival
function niloRayo(x1, y1, x2, y2) {
  niloFx((x1 + x2) / 2, (y1 + y2) / 2, 10, (c, k, a) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(3, Math.round(L / 12));
    c.lineJoin = "miter"; c.lineCap = "round"; c.shadowColor = "#44ffcc"; c.shadowBlur = 10;
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? "#ffffff" : "#44ffcc"; c.lineWidth = pass ? 1.2 : 3.4; c.globalAlpha = a; c.beginPath();
      for (let i = 0; i <= n; i++) { const u = i / n, o = i === 0 || i === n ? 0 : (niloH(x1 + y2 + i * 1.7) - .5) * 12; const px = x1 + dx * u + nx * o, py = y1 + dy * u + ny * o; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
      c.stroke();
    }
  });
}

registrarPersonaje("nilo", {
  nombre:    "Nilo",
  categoria: "guerrero",
  alcance:   "corto",
  color:     "#44ffcc",
  icono:     "🐧",
  imagen:    "imagenes/nilo.png",
  lore:      "Modificado genéticamente en una instalación secreta. Su velocidad supera a cualquier ser vivo conocido en el planeta.",

  stats: { vida: 57, resistencia: 38, ataque: 80, magia: 45 },

  arena: {
    hp: 210, spd: 3.9, hat: "#003322", body: "#001a12",
    pills: [{ t: "Veloz++", c: "#00aa77" }, { t: "Evasión", c: "#008855" }],
    pasiva: "Inercia: es el más veloz y deja un rastro. Mientras corre acumula inercia (hasta +16) que se suma al daño de su Dash. Su ataque normal es una daga muy rápida.",

    ataque: { tipo: "melee", alcance: 46, cd: 24, dano: 6, alGolpear(p, e) { niloTajo(e.cx, e.cy, Math.atan2(e.cy - p.cy, e.cx - p.cx)); } },

    iniciar(p) { p.s = { inercia: 0, rec: p.recorrido || 0 }; },
    tick(p) {
      const d = (p.recorrido || 0) - p.s.rec; p.s.rec = p.recorrido || 0;
      p.s.inercia = Math.min(NILO_INERCIA_MAX, p.s.inercia + d * .027);
      if (d > 0.5 && Math.random() < .4) addPt(p.cx + (Math.random() - .5) * 20, p.cy + (Math.random() - .5) * 10, "#44ffcc", 0, 0, 2, 12);
    },
    recurso(p) { return { pct: p.s.inercia / NILO_INERCIA_MAX, txt: "💨 +" + Math.floor(p.s.inercia), col: "#44ffcc" }; },

    skills: [
      { e: "🌀", n: "Esquiva", cd: 600, rango: 0, dano: 0, golpes: 0, col: "#44ffcc",
        desc: "1,3 s en los que no recibe ningún daño.",
        usar(p, e, sk) {
          grito(p, "🌀 ESQUIVA!", "#44ffcc"); sfx("dodge"); p.dodging = true; p.dodgeT = 80; estado(p, "vel", 1.2, 80);
          niloEsquiva(p); for (let i = 0; i < 8; i++) addPt(p.cx, p.cy, "#44ffcc", (Math.random() - .5) * 6, (Math.random() - .5) * 6, 3, 22);
        } },
      { e: "💨", n: "Dash", cd: 300, rango: 240, dano: 18, golpes: 1, col: "#22ddaa",
        desc: "Se lanza contra el rival (máx. 240 px): daño + inercia y lo empuja. Si lo estrella contra un muro, lo inmoviliza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango), bonus = Math.floor(p.s.inercia);
          grito(p, bonus > 0 ? "💨 DASH +" + bonus + "!" : "💫 DASH!", "#44ffcc"); sfx("dash_hit"); p.s.inercia = 0; niloArranque(p, a.ang);
          let golpeo = false;
          dash(p, { ang: a.ang, dist: Math.max(70, Math.min(sk.rango, a.d)), frames: 14,
            alFrame(pp) {
              addPt(pp.cx, pp.cy, "#44ffcc", 0, 0, 3, 14); niloEco(pp);
              if (!golpeo && !e.dead && dst(pp, e) < 44) {
                golpeo = true; dmgP(e, sk.dano + bonus, pp); niloImpacto(e.cx, e.cy, a.ang); pp.imp = null;
                empujar(e, a.ang, 90, 8, (en, choco) => { if (choco) { inmovilizar(en, 90); dmgP(en, 8, p); addFl(en.cx, en.cy - 16, "💥 MURO!", "#44ffcc"); shk(5, 12); sfx("boom"); } });
              }
            } });
        } },
      { e: "⚡", n: "Furia Veloz", cd: 1020, rango: 160, dano: 12, golpes: 5, col: "#aaffee",
        desc: "Explosión a su alrededor y 5 embestidas seguidas contra el rival si está a menos de 160 px.",
        usar(p, e, sk) {
          grito(p, "⚡ FURIA VELOZ!", "#aaffee"); sfx("frenzy"); shk(5, 12); niloChispas(p.cx, p.cy, "#44ffcc"); niloNova(p);
          areaDano(p, p.cx, p.cy, 90, 16);
          for (let i = 1; i <= 5; i++) luego(i * 16, () => {
            const en = enemigoDe(p); if (en.dead || p.dead || dst(p, en) > sk.rango) return;
            const ang = Math.atan2(en.cy - p.cy, en.cx - p.cx);
            const ox = p.cx, oy = p.cy;
            if (dst(p, en) > 50) dash(p, { ang, dist: Math.min(70, dst(p, en) - 40), frames: 5 });
            addPt(p.cx, p.cy, "#44ffcc", 0, 0, 4, 20); niloEco(p); niloRayo(ox, oy, en.cx, en.cy);
            luego(5, () => { if (!p.dead && !en.dead && dst(p, en) < 62) { dmgP(en, sk.dano, p); niloTajo(en.cx, en.cy, ang); sfx("frenzy"); } }, p);
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#44ffcc",
      aura(c, p, x, y, s) {                              // medidor de inercia en neón, rayas de velocidad y, al esquivar, dos siluetas fantasma
        if (p.dead) return;
        const f = p.facing > 0 ? 1 : -1, n = p.s ? p.s.inercia : 0, k = Math.min(1, n / NILO_INERCIA_MAX), cx = x + s / 2, cy = y + s / 2;
        c.save();
        if (n > 1) {
          c.strokeStyle = "rgba(68,255,204,.6)"; c.lineWidth = 2; c.shadowColor = "#44ffcc"; c.shadowBlur = 8; c.beginPath(); c.arc(cx, cy, s / 2 + 6, -1.5708, -1.5708 + 6.283 * k); c.stroke();
          const cnt = 2 + Math.round(k * 4);
          for (let i = 0; i < cnt; i++) { const yy = cy - 10 + i * (20 / Math.max(1, cnt - 1)), len = 8 + 22 * k + niloH(i + Math.floor(frame / 3)) * 7; niloRaya(c, cx - f * (s * .5 + len), yy, cx - f * (s * .5 - 2), yy, 1.8, .35 + .4 * k); }
        }
        if (p.dodging) for (const sg of [-1, 1]) { const o = sg * (9 + 5 * Math.sin(frame * .5)); c.globalAlpha = .32; c.strokeStyle = "#aaffee"; c.fillStyle = "rgba(68,255,204,.3)"; c.lineWidth = 1.4; c.shadowBlur = 6; c.beginPath(); c.ellipse(cx + o, cy + 2, s * .42, s * .55, 0, 0, 6.283); c.fill(); c.stroke(); }
        c.restore();
      },
      extra(c, p, x, y, s) {                             // daga de neón
        const f = p.facing > 0 ? 1 : -1, sw = p.atkT > 14 ? (p.atkT - 14) / 10 : 0, cx = x + s / 2 + f * s * .56, cy = y + s * .55;
        c.save(); c.translate(cx, cy); c.rotate(f * (-.9 + sw * 1.4)); c.shadowColor = "#44ffcc"; c.shadowBlur = 6;
        c.strokeStyle = "#0a2820"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, 0); c.stroke();
        c.fillStyle = "#aaffee"; c.beginPath(); c.moveTo(0, -11); c.lineTo(2, 0); c.lineTo(-2, 0); c.closePath(); c.fill();
        const gl = (frame % 90) / 90; if (gl < .2) { c.fillStyle = "#fff"; c.globalAlpha = Math.sin(gl / .2 * 3.14); c.beginPath(); c.arc(0, -9 + gl * 30, 1.6, 0, 6.283); c.fill(); }
        c.restore();
      },
      cuerpo(c, p, x, y, s) {
        const bg = c.createRadialGradient(x + s / 2 - 2, y + s / 2 - 4, 1, x + s / 2, y + s / 2, s * .48); bg.addColorStop(0, "#0a2820"); bg.addColorStop(1, "#001a12");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .42, s * .55, 0, 0, 6.283); c.fill();
        c.shadowColor = "#44ffcc"; c.shadowBlur = 10; c.strokeStyle = "#44ffcc88"; c.lineWidth = 1.5; c.stroke(); c.shadowBlur = 0;
        if (p.dodging || p.imp) { c.strokeStyle = "rgba(68,255,204,.2)"; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 5 - i * 7, y + s * .2 + i * 9); c.lineTo(x - 5 - i * 7 - 18, y + s * .2 + i * 9); c.stroke(); } }
        return true;
      },
    },
  },
});
