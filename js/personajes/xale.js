// ═══════════════════════════════════════════════════════
//  XALE · soporte · alcance largo · campos de fuerza        (antes "Campos de Fuerza")
//  css asociado: css/personajes/xale.css
//  Sus escudos ahora son REALES: absorben daño antes de la vida.
// ═══════════════════════════════════════════════════════
// ── visuales: escudos hexagonales, mallas de fuerza, compresión gravitatoria (solo dibujo; sin Math.random ni cambios de juego) ──
const XAL_COL = "#a078ff", XAL_CL = "#c0a0ff", XAL_ROSA = "#dd88ff";
function xalH(n) { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }   // ruido determinista 0..1
function xalFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: XAL_COL, t: "xalFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function xalHex(c, x, y, r, rot) { c.beginPath(); for (let i = 0; i < 6; i++) { const an = rot + i * 1.0472; i ? c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } c.closePath(); }
// malla de celdas hexagonales dentro de un círculo; las celdas centellean con una onda que viaja desde el centro
function xalMalla(c, cx, cy, R, a, col, t, r) {
  r = r || 7; c.save(); c.strokeStyle = col || XAL_CL; c.lineWidth = 1; const n = Math.ceil(R / (r * 1.5)) + 1, dh = r * 1.7320508;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = cx + r * 1.5 * i, y = cy + dh * (j + (i & 1 ? .5 : 0)), d = Math.hypot(x - cx, y - cy); if (d > R - r * .4) continue;
    const sh = .5 + .5 * Math.sin(t - d * .09 + xalH(i * 7 + j * 13) * 6);
    c.globalAlpha = a * (.3 + .7 * sh); xalHex(c, x, y, r * .92, 0); c.stroke();
  }
  c.restore();
}
function xalFlecha(c, x, y, ang, r, a) {   // flecha triangular
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = a; c.fillStyle = XAL_ROSA; c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * .7, r * .7); c.lineTo(-r * .3, 0); c.lineTo(-r * .7, -r * .7); c.closePath(); c.fill(); c.restore();
}
function xalBrillo(c, x, y, r, a, col) {
  c.save(); c.globalAlpha = a; c.fillStyle = col || "#fff"; c.shadowColor = XAL_COL; c.shadowBlur = 8; c.translate(x, y); c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r * .12, -r * .12, r, 0); c.quadraticCurveTo(r * .12, r * .12, 0, r); c.quadraticCurveTo(-r * .12, r * .12, -r, 0); c.quadraticCurveTo(-r * .12, -r * .12, 0, -r); c.fill(); c.restore();
}
function xalImpacto(x, y) {      // golpe de pulso: anillo hexagonal y fragmentos de celdas que saltan
  xalFx(x, y, 13, (c, k, a) => {
    c.save(); c.globalAlpha = a; c.strokeStyle = XAL_CL; c.shadowColor = XAL_COL; c.shadowBlur = 8; c.lineWidth = 2; xalHex(c, x, y, 5 + 16 * k, k * 2); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 5; i++) { const an = i / 5 * 6.283 + .4, r = 6 + 16 * k; c.lineWidth = 1.2; xalHex(c, x + Math.cos(an) * r, y + Math.sin(an) * r, 2.6 * (1 - k * .4), an + k * 4); c.stroke(); }
    xalBrillo(c, x, y, 9 * (1 - k * .5), a, "#fff"); c.restore();
  });
}
function xalLanza(p, ang) {      // Campo Curvo: tres hexágonos se abren en abanico delante de su mano
  const x = p.cx, y = p.cy;
  xalFx(x, y, 14, (c, k, a) => {
    c.save(); c.lineWidth = 1.6; c.strokeStyle = XAL_CL; c.shadowColor = XAL_COL; c.shadowBlur = 8;
    for (let j = 0; j < 3; j++) { const an = ang + (j - 1) * .5, d = 10 + 20 * k; c.globalAlpha = a; xalHex(c, x + Math.cos(an) * d, y + Math.sin(an) * d, 4 + 3 * (1 - k), an + k * 3); c.stroke(); }
    c.globalAlpha = a * .8; c.setLineDash([3, 4]); c.beginPath(); c.arc(x, y, 14 + 10 * k, ang - .9, ang + .9); c.stroke(); c.setLineDash([]);
    c.restore();
  });
}
function xalRegen(p) {      // +20 de escudo: un hexágono se expande y celdas suben
  xalFx(p.cx, p.cy, 22, (c, k, a) => {
    c.save(); c.globalAlpha = a; c.strokeStyle = XAL_CL; c.shadowColor = XAL_COL; c.shadowBlur = 8; c.lineWidth = 2; xalHex(c, p.cx, p.cy, 10 + 18 * k, k * 1.5); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { const an = i / 5 * 6.283, r = 12 + 6 * xalH(i); xalHex(c, p.cx + Math.cos(an) * r, p.cy + Math.sin(an) * r * .8 - 20 * k, 3 * (1 - k * .5), an); c.stroke(); }
    c.restore();
  });
}
// W: zona de aviso — la malla se cierra sobre el punto, flechas apuntan al centro y un núcleo oscuro crece
function xalCompresionDib(c, z) {
  const k = 1 - z.t / z.t0, R = z.r, x = z.x, y = z.y, rr = R * (1 - .45 * k);
  c.save();
  const g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, "rgba(40,10,70," + (.2 + .4 * k).toFixed(2) + ")"); g.addColorStop(1, "rgba(160,120,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill();
  xalMalla(c, x, y, rr, .55 + .4 * k, XAL_CL, frame * .2, 7);
  c.strokeStyle = XAL_ROSA; c.shadowColor = XAL_COL; c.shadowBlur = 10; c.lineWidth = 2.4; c.globalAlpha = .9; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.stroke();
  c.lineWidth = 3.4; c.strokeStyle = "#fff"; for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + frame * .03; c.globalAlpha = .8; c.beginPath(); c.arc(x, y, rr, an, an + .35); c.stroke(); }
  c.shadowBlur = 0; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + frame * .01, d = R * (1.05 - .55 * ((frame * .03 + i / 8) % 1)); xalFlecha(c, x + Math.cos(an) * d, y + Math.sin(an) * d, an + Math.PI, 4.5, .85 * (1 - k * .4)); }
  c.fillStyle = "#1a0830"; c.strokeStyle = XAL_ROSA; c.lineWidth = 1.6; c.globalAlpha = .9; c.beginPath(); c.arc(x, y, 3 + 9 * k, 0, 6.283); c.fill(); c.stroke();
  c.restore();
}
function xalImplosion(x, y, R) {      // la compresión se cierra: anillos que colapsan, destello y fragmentos que salen
  xalFx(x, y, 26, (c, k, a) => {
    c.save();
    if (k < .5) { const u = k / .5; c.lineWidth = 3; c.shadowColor = XAL_COL; c.shadowBlur = 10; for (let j = 0; j < 3; j++) { const rr = R * (1 - u) * (1 - j * .22); if (rr <= 1) continue; c.globalAlpha = .9 - j * .2; c.strokeStyle = j ? XAL_ROSA : "#fff"; c.beginPath(); c.arc(x, y, rr, 0, 6.283); c.stroke(); } c.shadowBlur = 0;
      c.globalAlpha = .7 * u; c.fillStyle = "#1a0830"; c.beginPath(); c.arc(x, y, 4 + 10 * u, 0, 6.283); c.fill(); }
    else { const u = (k - .5) / .5; xalBrillo(c, x, y, 34 * (1 - u * .6), 1 - u, "#fff");
      c.lineWidth = 2; c.strokeStyle = XAL_CL; c.shadowColor = XAL_COL; c.shadowBlur = 8; c.globalAlpha = 1 - u; xalHex(c, x, y, 8 + 40 * u, u * 2); c.stroke(); c.shadowBlur = 0;
      for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + .2, r = 6 + (26 + 20 * xalH(i)) * u; c.lineWidth = 1.4; xalHex(c, x + Math.cos(an) * r, y + Math.sin(an) * r, 3.4 * (1 - u * .5), an + u * 5); c.stroke(); } }
    c.restore();
  });
}
// E: la cúpula se levanta celda a celda desde el centro y una onda de choque repele
function xalCupula(p, R) {
  xalFx(p.cx, p.cy, 44, (c, k, a) => {
    const x = p.cx, y = p.cy, e = 1 - Math.pow(1 - Math.min(1, k * 1.8), 3), e2 = 1 - Math.pow(1 - Math.min(1, k * 1.4), 2);
    c.save();
    const g = c.createRadialGradient(x, y, 2, x, y, R * e); g.addColorStop(0, "rgba(255,255,255," + (.28 * a).toFixed(2) + ")"); g.addColorStop(.8, "rgba(160,120,255," + (.18 * a).toFixed(2) + ")"); g.addColorStop(1, "rgba(160,120,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * e, 0, 6.283); c.fill();
    xalMalla(c, x, y, R * e, a * .95, "#fff", frame * .35, 8);
    c.lineWidth = 3.4 * a + 1; c.strokeStyle = "#fff"; c.shadowColor = XAL_COL; c.shadowBlur = 14; c.globalAlpha = a; c.beginPath(); c.arc(x, y, R * e, 0, 6.283); c.stroke();
    c.lineWidth = 2; c.strokeStyle = XAL_ROSA; c.globalAlpha = a * .8; xalHex(c, x, y, R * 1.25 * e2, k * 2); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + .5, d = R * (.7 + .7 * e2); xalFlecha(c, x + Math.cos(an) * d, y + Math.sin(an) * d, an, 5, a * .8); }
    if (k < .3) xalBrillo(c, x, y, 40 * (1 - k * 3), 1, "#fff");
    c.restore();
  });
}

registrarPersonaje("xale", {
  nombre:    "Xale",
  categoria: "soporte",
  alcance:   "largo",
  color:     "#a078ff",
  icono:     "🐧",
  imagen:    "imagenes/xale.png",
  lore:      "Científico y mago. Protege con tecnología de escudos energéticos mientras castiga a sus enemigos con precisión.",

  stats: { vida: 68, resistencia: 70, ataque: 45, magia: 85 },

  arena: {
    hp: 225, spd: 2.9, hat: "#1e0a4a", body: "#100520",
    pills: [{ t: "Soporte", c: "#9966ff" }, { t: "Escudos", c: "#7a44cc" }, { t: "Largo alcance", c: "#5522aa" }],
    pasiva: "Campo propio: genera 20 de escudo cada 4 s (hasta 60). Su ataque normal es un pulso de energía.",

    ataque: { tipo: "rango", alcance: 290, cd: 40, dano: 8, vel: 12, r: 5, col: "#c0a0ff", proy: "pulso", sfx: "ice", alGolpear(pr, v) { if (v && v.cx !== undefined) xalImpacto(v.cx, v.cy); } },

    iniciar(p) { p.s = { reg: 0 }; },
    tick(p) {
      if (++p.s.reg >= 240) { p.s.reg = 0; if (p.escudo < 60) { darEscudo(p, 20, 0, 60); addFl(p.cx, p.cy - 20, "🔮 +20", "#a078ff"); xalRegen(p); } }
    },
    recurso(p) { return { pct: Math.min(1, p.escudo / 60), txt: "🔮 " + Math.round(p.escudo), col: "#a078ff" }; },

    skills: [
      { e: "🔮", n: "Campo Curvo", cd: 330, rango: 380, dano: 13, golpes: 2, col: "#c0a0ff",
        desc: "Tres proyectiles que salen abiertos y se curvan hacia el rival.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🔮 ¡CAMPO CURVO!", "#c0a0ff"); sfx("ice"); xalLanza(p, a.ang);
          for (let j = 0; j < 3; j++) {
            let h = a.ang + (j - 1) * .5;     // sale abierto y se va curvando hacia el rival
            proyectil(p, { ang: h, vel: 10, rango: sk.rango, dano: sk.dano, r: 6, col: "#c0a0ff", tipo: "pulso",
              alGolpear(pr, v) { if (v && v.cx !== undefined) xalImpacto(v.cx, v.cy); },
              tick(pr) {
                const en = enemigoDe(p), mx = (!en.dead && !hidden(en, p)) ? en.cx : a.tx, my = (!en.dead && !hidden(en, p)) ? en.cy : a.ty;
                if (Math.hypot(mx - pr.x, my - pr.y) > 30) { let dd = Math.atan2(my - pr.y, mx - pr.x) - h; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); h += dd * .09; }
                pr.vx = Math.cos(h) * pr.vel; pr.vy = Math.sin(h) * pr.vel;
              } });
          }
        } },
      { e: "💜", n: "Compresión", cd: 420, rango: 300, dano: 18, golpes: 1, col: "#dd88ff",
        desc: "Marca un punto: tras un instante comprime lo que haya dentro (daño, inmoviliza 1 s y sigue dañando).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💜 COMPRESIÓN!", "#dd88ff"); sfx("pull");
          const tz = telegrafo(a.tx, a.ty, 65, 28, "#dd88ff", () => {
            xalImplosion(a.tx, a.ty, 65); shk(4, 9); sfx("pull");
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, 65, sk.dano)) { inmovilizar(en, 60); dot(en, p, { tag: "compresion", dano: 4, cada: 20, dur: 100, col: "#aa44ff" }); addFl(en.cx, en.cy - 16, "💜 APLASTADO", "#dd88ff"); }
          }, p);
          if (!SIM) tz.dib = xalCompresionDib;
        } },
      { e: "🛡️", n: "Campo Masivo", cd: 960, rango: 95, dano: 18, golpes: 1, col: "#ffffff",
        desc: "Gran escudo de 70 (4 s), cura 45 de vida y repele al rival cercano.",
        usar(p, e, sk) {
          grito(p, "🛡️ CAMPO MASIVO!", "#fff"); sfx("buff"); shk(5, 12);
          darEscudo(p, 70, 240, 130); curar(p, 45);
          xalCupula(p, sk.rango);
          for (let i = 0; i < 20; i++) { const an = i / 20 * 6.283, r = 40 + Math.random() * 40; addPt(p.cx + Math.cos(an) * r, p.cy + Math.sin(an) * r, "#a078ff", Math.cos(an) * 2, Math.sin(an) * 2, 4, 45); }
          const en = enemigoDe(p);
          if (areaDano(p, p.cx, p.cy, sk.rango, sk.dano)) empujar(en, Math.atan2(en.cy - p.cy, en.cx - p.cx), 60, 8);
        } },
    ],

    dibujo: {
      ojo: "#c0a0ff",
      proy: {
        pulso(c, pr) {                                   // orbe con anillo hexagonal que gira y una estela que sigue la curva de su trayectoria
          const h = pr._xh || (pr._xh = []); if (!h.length || h[h.length - 1].f !== frame) { h.push({ x: pr.x, y: pr.y, f: frame }); if (h.length > 10) h.shift(); }
          c.save(); c.lineCap = "round";
          for (let i = 1; i < h.length; i++) { const u = i / h.length; c.globalAlpha = u * .55; c.strokeStyle = "#c0a0ff"; c.lineWidth = (pr.r + 2) * 1.5 * u; c.beginPath(); c.moveTo(h[i - 1].x, h[i - 1].y); c.lineTo(h[i].x, h[i].y); c.stroke(); }
          c.restore();
          const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 3); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#c0a0ff"); g.addColorStop(1, "rgba(160,120,255,0)"); c.fillStyle = g; c.shadowColor = "#a078ff"; c.shadowBlur = 11; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill();
          c.save(); c.shadowBlur = 0; c.strokeStyle = "#fff"; c.globalAlpha = .85; c.lineWidth = 1.2; xalHex(c, pr.x, pr.y, pr.r + 4.5, frame * .15); c.stroke(); c.restore();
        },
      },
      aura(c, p, x, y, s) {                              // burbuja de escudo hexagonal: más visible cuanto más escudo tiene
        if (p.dead) return;
        const sh = p.escudo || 0; if (sh <= 0) return;
        const q = Math.min(1, sh / 60), R = 26 + (sh > 60 ? 4 : 0) + Math.sin(frame * .08) * .8;
        c.save(); const g = c.createRadialGradient(0, 0, R * .5, 0, 0, R); g.addColorStop(0, "rgba(160,120,255,0)"); g.addColorStop(1, "rgba(192,160,255," + (.12 + .22 * q).toFixed(2) + ")"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill();
        c.strokeStyle = XAL_CL; c.shadowColor = XAL_COL; c.shadowBlur = 6; c.globalAlpha = .3 + .35 * q; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.stroke(); c.shadowBlur = 0;
        xalMalla(c, 0, 0, R, .5 * q + .1, XAL_CL, frame * .12, 6);
        c.restore();
      },
      extra(c, p, x, y, s) {                             // una celda hexagonal orbita por cada 20 de escudo; un arco fino marca lo que falta para el siguiente +20
        const sh = p.escudo || 0, n = Math.min(3, Math.ceil(sh / 20)), t = frame * .05;
        c.save();
        if (sh < 60 && p.s && p.s.reg > 0) { c.globalAlpha = .4; c.strokeStyle = XAL_ROSA; c.lineWidth = 1.6; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, 21, -1.5708, -1.5708 + 6.283 * (p.s.reg / 240)); c.stroke(); }
        for (let i = 0; i < n; i++) { const a = t + i * 6.283 / Math.max(3, n), px = Math.cos(a) * 24, py = 2 + Math.sin(a) * 24 * .55; c.globalAlpha = .95; c.fillStyle = "rgba(192,160,255,.75)"; c.strokeStyle = "#fff"; c.lineWidth = 1; c.shadowColor = XAL_COL; c.shadowBlur = 6; xalHex(c, px, py, 3.6, a * 2); c.fill(); c.stroke(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) {                          // halo hexagonal flotando sobre el gorro (más brillante con escudo)
        const t = frame * .05, on = (p.escudo || 0) > 0;
        c.save(); c.shadowColor = XAL_COL; c.shadowBlur = on ? 9 : 4; c.strokeStyle = on ? "#fff" : XAL_CL; c.globalAlpha = on ? .95 : .6; c.lineWidth = 1.4;
        c.translate(0, -24 + Math.sin(t) * 1.2); c.scale(1, .42); xalHex(c, 0, 0, 8, t); c.stroke(); c.scale(1, 1 / .42);
        c.fillStyle = XAL_CL; c.beginPath(); c.moveTo(0, -3.4); c.lineTo(2.4, 0); c.lineTo(0, 3.4); c.lineTo(-2.4, 0); c.closePath(); c.fill();
        c.restore();
      },
    },
  },
});
