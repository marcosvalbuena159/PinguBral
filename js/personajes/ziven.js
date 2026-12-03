// ═══════════════════════════════════════════════════════
//  ZIVEN · soporte · alcance medio · el controlador del tiempo
//  css asociado: css/personajes/ziven.css
//
//  Pasiva (ataque normal, pulso a distancia) "Segundos Robados":
//      cada golpe que acierta al rival le roba segundos: TODAS sus habilidades se recargan un poco más rápido.
//      Cada 4.º golpe además ralentiza al rival un instante.
//  Q  Burbuja Temporal    zona donde el tiempo va lento: el rival y sus proyectiles van más despacio
//                         y Ziven, dentro, va más rápido y ataca más rápido.
//  W  Rebobinar           vuelve al sitio donde estaba hace 2 s y recupera parte de la vida que tenía entonces.
//                         Mientras está listo se ve su "eco" en el punto al que volvería.
//  E  Detener el Tiempo   a su alrededor el tiempo se para ~1,7 s: el rival que esté dentro queda congelado,
//                         sus proyectiles se quedan quietos en el aire y Ziven se acelera.
//                         Al reanudarse, el tiempo "cobra" un golpe a quien siga dentro.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const ZIVEN_ROBO       = 18;    // frames que quita a cada enfriamiento por golpe acertado (0,3 s)
const ZIVEN_SLOW_CADA  = 4;     // cada cuántos golpes ralentiza
const ZIVEN_SLOW_F     = 0.6;   // el rival va al 60 % de velocidad…
const ZIVEN_SLOW_T     = 60;    // …durante 1 s
const ZIVEN_Q_R        = 100;   // radio de la burbuja
const ZIVEN_Q_T        = 240;   // dura 4 s
const ZIVEN_Q_SLOW     = 0.5;   // rival (y sus proyectiles) al 50 % dentro de la burbuja
const ZIVEN_Q_VEL      = 1.22;  // Ziven dentro: +22 % de velocidad
const ZIVEN_Q_ATK      = 1.3;   // Ziven dentro: +30 % de velocidad de ataque
const ZIVEN_W_MUESTRA  = 6;     // cada cuántos frames guarda su posición
const ZIVEN_W_N        = 20;    // cuántas muestras guarda (20 × 6 = 2 s atrás)
const ZIVEN_W_CURA_MAX = 0.2;   // máximo de vida máxima que recupera al rebobinar
const ZIVEN_W_CURA_MIN = 0.05;  // y como mínimo
const ZIVEN_E_R        = 185;   // radio del tiempo detenido
const ZIVEN_E_T        = 100;   // dura ~1,7 s
const ZIVEN_E_VEL      = 1.35;  // Ziven: +35 % de velocidad
const ZIVEN_E_ATK      = 1.5;   // Ziven: +50 % de velocidad de ataque
const ZIVEN_E_DMG      = 1.2;   // Ziven: +20 % de daño

const ZIV_ORO = "#ffd36b", ZIV_CIAN = "#2fd5ff";

// ── dibujos auxiliares ──
function zivReloj(c, x, y, R, t, rot) {       // esfera de reloj: marcas de hora + dos manecillas
  c.lineCap = "round";
  c.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283 - 1.5708, r1 = R * (i % 3 ? .9 : .8);
    c.beginPath(); c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke();
  }
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t * rot - 1.5708) * R * .78, y + Math.sin(t * rot - 1.5708) * R * .78); c.stroke();
  c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t * rot / 12 - 1.5708) * R * .5, y + Math.sin(t * rot / 12 - 1.5708) * R * .5); c.stroke();
}
function zivDibBurbuja(c, z) {
  const u = Math.min(1, (frame - z.nace) / 12 + .1), R = z.r * u, fin = Math.min(1, z.t / 30), t = frame;
  c.globalAlpha = .9 * fin;
  const g = c.createRadialGradient(z.x, z.y, R * .1, z.x, z.y, R);
  g.addColorStop(0, "rgba(47,213,255,.04)"); g.addColorStop(.7, "rgba(47,213,255,.13)"); g.addColorStop(1, "rgba(150,240,255,.34)");
  c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(190,250,255,.85)"; c.lineWidth = 2; c.shadowColor = ZIV_CIAN; c.shadowBlur = 10;
  c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke(); c.shadowBlur = 0;
  c.strokeStyle = "rgba(255,211,107,.55)"; c.setLineDash([6, 8]); c.lineDashOffset = t * .4; c.lineWidth = 1.4;
  c.beginPath(); c.arc(z.x, z.y, R * .74, 0, 6.283); c.stroke(); c.setLineDash([]);
  c.strokeStyle = "rgba(255,230,160,.5)"; zivReloj(c, z.x, z.y, R * .3, -t * .01, 1);   // el reloj gira hacia atrás despacio
}
function zivDibParada(c, z) {
  const u = Math.min(1, (frame - z.nace) / 10 + .15), R = z.r * u, fin = Math.min(1, z.t / 20), t = frame;
  c.globalAlpha = .95 * fin;
  const g = c.createRadialGradient(z.x, z.y, R * .15, z.x, z.y, R);
  g.addColorStop(0, "rgba(255,240,190,.05)"); g.addColorStop(.75, "rgba(255,211,107,.12)"); g.addColorStop(1, "rgba(255,230,150,.36)");
  c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,226,140,.95)"; c.lineWidth = 2.6; c.shadowColor = ZIV_ORO; c.shadowBlur = 14;
  c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke(); c.shadowBlur = 0;
  c.strokeStyle = "rgba(255,240,200,.8)";
  zivReloj(c, z.x, z.y, R * .96, 0, 0);                                                   // las manecillas se quedan quietas
  // motas de arena suspendidas en el aire
  c.fillStyle = "rgba(255,236,170,.8)";
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + z.x, r = R * (.25 + ((i * 37) % 60) / 100), y = z.y + Math.sin(a) * r + Math.sin(t * .03 + i) * 2; c.beginPath(); c.arc(z.x + Math.cos(a) * r, y, 1.5, 0, 6.283); c.fill(); }
}
function zivFxRebobinar(ox, oy, nx, ny) {
  if (SIM) return;
  effects.push({ x: ox, y: oy, col: ZIV_CIAN, t: "rebobinar", l: 30, ml: 30, dib: (c, ef, a) => {
    const u = 1 - a;
    c.globalAlpha = .85 * a; c.strokeStyle = ZIV_CIAN; c.shadowColor = ZIV_CIAN; c.shadowBlur = 12; c.lineWidth = 2.4; c.setLineDash([5, 6]);
    c.beginPath(); c.moveTo(ox, oy); c.lineTo(nx, ny); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(ox, oy, 14 + u * 26, 0, 6.283); c.stroke();
    c.beginPath(); c.arc(nx, ny, 40 - u * 28, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = "rgba(47,213,255,.35)"; c.beginPath(); c.arc(ox, oy, 15 * a, 0, 6.283); c.fill();
    c.strokeStyle = ZIV_ORO; c.lineWidth = 1.6; zivReloj(c, nx, ny, 12 + u * 14, -u * 18, 1);
  } });
  const n = 9;
  for (let i = 0; i <= n; i++) addPt(ox + (nx - ox) * i / n, oy + (ny - oy) * i / n, i % 2 ? ZIV_CIAN : ZIV_ORO, 0, 0, 2.6, 26);
}

registrarPersonaje("ziven", {
  nombre:    "Ziven",
  categoria: "soporte",
  alcance:   "medio",
  color:     ZIV_CIAN,
  icono:     "⏳",
  imagen:    "imagenes/ziven.png",
  lore:      "Relojero de los glaciares. Dobla los segundos a su favor: los frena, los repite y, cuando hace falta, los detiene del todo.",

  stats: { vida: 66, resistencia: 60, ataque: 42, magia: 90 },

  arena: {
    hp: 235, spd: 3.0, hat: "#0c2a58", body: "#061630",
    pills: [{ t: "Soporte", c: "#2fd5ff" }, { t: "Tiempo", c: "#ffd36b" }, { t: "Control", c: "#5a8cff" }],
    pasiva: "Segundos Robados: cada golpe acertado recarga todas sus habilidades 0,3 s más rápido; el 4.º golpe ralentiza al rival.",

    ataque: { tipo: "rango", alcance: 200, cd: 36, dano: 9, vel: 11, r: 5, col: "#8cecff", proy: "arena", sfx: "ice",
      alGolpear(pr, en, d) {
        const p = pr.owner; if (!p || !p.s || p.dead) return;
        for (let i = 0; i < 3; i++) if (p.cd[i] > 0) p.cd[i] = Math.max(0, p.cd[i] - ZIVEN_ROBO);
        p.s.zg = (p.s.zg || 0) + 1;
        if (p.s.zg >= ZIVEN_SLOW_CADA) {
          p.s.zg = 0; estado(en, "slow", ZIVEN_SLOW_F, ZIVEN_SLOW_T);
          addFl(en.cx, en.cy - 18, "⏳ LENTO", ZIV_ORO); anillo(en.cx, en.cy, 22, ZIV_ORO, 14);
        }
      } },

    iniciar(p) { p.s = { hist: [], n: 0, zg: 0 }; },
    tick(p) {
      const s = p.s; if (!s || !s.hist) return;
      if (!p.jumping && ++s.n % ZIVEN_W_MUESTRA === 0) { s.hist.push({ x: p.x, y: p.y, hp: p.hp }); if (s.hist.length > ZIVEN_W_N) s.hist.shift(); }
    },
    recurso(p) { const g = (p.s && p.s.zg) || 0; return { pct: g / ZIVEN_SLOW_CADA, txt: "⏳ " + g + "/" + ZIVEN_SLOW_CADA, col: ZIV_ORO }; },

    skills: [
      { e: "🫧", n: "Burbuja Temporal", cd: 540, rango: 320, dano: 0, golpes: 0, col: ZIV_CIAN,
        desc: "Una burbuja donde el tiempo va lento durante 4 s: el rival y sus proyectiles al 50 %; Ziven dentro, +22 % de velocidad y +30 % de ataque.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🫧 ¡BURBUJA!", ZIV_CIAN); sfx("pull");
          addFx(a.tx, a.ty, ZIV_CIAN, "buff_ring");
          const z0 = zona({ x: a.tx, y: a.ty, r: ZIVEN_Q_R, t: ZIVEN_Q_T, cada: 4, dueno: p, nace: frame, dib: zivDibBurbuja,
            alTick(z) {
              const v = enemigoDe(p);
              if (enRadio(v, z.x, z.y, z.r)) estado(v, "slow", ZIVEN_Q_SLOW, 10);
              if (enRadio(p, z.x, z.y, z.r)) { estado(p, "vel", ZIVEN_Q_VEL, 10); estado(p, "atk", ZIVEN_Q_ATK, 10); }
              for (const pr of projs) if (pr.owner === v && !pr.muerto && Math.hypot(pr.x - z.x, pr.y - z.y) < z.r + pr.r) { pr.lento = 8; pr.lentoF = ZIVEN_Q_SLOW; }
            } });
          z0.alTick(z0);   // surte efecto desde el primer frame
        } },

      { e: "⏪", n: "Rebobinar", cd: 540, rango: 0, dano: 0, golpes: 0, col: ZIV_ORO,
        desc: "Vuelve al punto donde estaba hace 2 s y recupera parte de la vida que tenía entonces. Quita lentitud e inmovilización. Su eco marca a dónde volvería.",
        usar(p, e, sk) {
          const h = p.s && p.s.hist; if (!h || h.length < 6) return false;
          const m = h[0], d = Math.hypot(m.x - p.x, m.y - p.y), falta = m.hp - p.hp;
          if (d < 30 && falta < 8) return false;                      // no hay nada que rebobinar
          const ox = p.cx, oy = p.cy;
          p.x = m.x; p.y = m.y; p.imp = null; p.rooted = 0; delete p.fx.slow;
          const cura = clamp(falta, p.maxHp * ZIVEN_W_CURA_MIN, p.maxHp * ZIVEN_W_CURA_MAX);
          curar(p, cura);
          p.s.hist = [{ x: p.x, y: p.y, hp: p.hp }];                  // empieza una línea de tiempo nueva
          grito(p, "⏪ ¡REBOBINAR!", ZIV_ORO); sfx("recall"); shk(3, 7);
          zivFxRebobinar(ox, oy, p.cx, p.cy);
        } },

      { e: "⏹️", n: "Detener el Tiempo", cd: 1500, rango: 0, dano: 14, golpes: 1, col: "#ffe9a0",
        desc: "Durante 1,7 s el tiempo se para a su alrededor: el rival queda congelado, sus proyectiles se quedan quietos y Ziven se acelera. Al reanudarse, golpea a quien siga dentro.",
        usar(p, e, sk) {
          grito(p, "⏹️ ¡TIEMPO DETENIDO!", "#ffe9a0"); sfx("freeze"); shk(5, 12);
          addFx(p.cx, p.cy, ZIV_ORO, "buff_ring"); addFx(p.cx, p.cy, "#ffffff", "boom");
          estado(p, "vel", ZIVEN_E_VEL, ZIVEN_E_T + 40); estado(p, "atk", ZIVEN_E_ATK, ZIVEN_E_T + 40); estado(p, "dmg", ZIVEN_E_DMG, ZIVEN_E_T + 40);
          const z0 = zona({ x: p.cx, y: p.cy, r: ZIVEN_E_R, t: ZIVEN_E_T, cada: 4, dueno: p, sigue: true, nace: frame, dib: zivDibParada,
            alTick(z) {
              const v = enemigoDe(p);
              if (enRadio(v, z.x, z.y, z.r)) { if (!(v.stun > 0)) addFl(v.cx, v.cy - 20, "⏹️ CONGELADO", "#ffe9a0"); aturdir(v, 8); }
              for (const pr of projs) if (pr.owner === v && !pr.muerto && Math.hypot(pr.x - z.x, pr.y - z.y) < z.r + pr.r) pr.congelado = 8;
            },
            alFin(z) {
              if (p.dead) return;
              anillo(z.x, z.y, z.r, ZIV_ORO, 16); sfx("boom");
              if (areaDano(p, z.x, z.y, z.r, sk.dano)) { shk(4, 8); addFl(enemigoDe(p).cx, enemigoDe(p).cy - 20, "⏩ ¡REANUDA!", "#fff"); }
            } });
          z0.alTick(z0);   // surte efecto desde el primer frame
        } },
    ],

    dibujo: {
      ojo: "#8cecff",
      // el eco: dónde estaría si rebobinara (solo se ve si el rebobinado está listo y él no está oculto en un arbusto)
      mundo(c, p) {
        if (p.dead || !p.s || !p.s.hist || p.s.hist.length < 6 || p.cd[1] > 0) return;
        if (hidden(p, enemigoDe(p))) return;
        const m = p.s.hist[0]; if (Math.hypot(m.x - p.x, m.y - p.y) < 36) return;
        const x = m.x + CS / 2, y = m.y + CS / 2, t = frame;
        c.save(); c.globalAlpha = .32 + Math.sin(t * .1) * .08;
        c.fillStyle = ZIV_CIAN; c.shadowColor = ZIV_CIAN; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y, CS * .42, CS * .5, 0, 0, 6.283); c.fill(); c.shadowBlur = 0;
        c.strokeStyle = "#fff"; c.lineWidth = 1.2; c.setLineDash([3, 4]); c.lineDashOffset = -t * .3; c.beginPath(); c.arc(x, y, CS * .62, 0, 6.283); c.stroke(); c.setLineDash([]);
        c.strokeStyle = ZIV_ORO; zivReloj(c, x, y, 7, -t * .08, 1);
        c.restore();
      },
      sombrero(c, p, x, y, s) {       // reloj de arena sobre el gorro
        const cx = x + s / 2, cy = y - s * .1, w = 4.4, h = 5.6;
        c.fillStyle = "rgba(255,255,255,.85)"; c.strokeStyle = ZIV_ORO; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(cx - w, cy - h); c.lineTo(cx + w, cy - h); c.lineTo(cx + .8, cy); c.lineTo(cx + w, cy + h); c.lineTo(cx - w, cy + h); c.lineTo(cx - .8, cy); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = ZIV_ORO; const k = ((p.s && p.s.zg) || 0) / ZIVEN_SLOW_CADA;
        c.beginPath(); c.moveTo(cx - w + 1.4, cy + h - .8); c.lineTo(cx + w - 1.4, cy + h - .8); c.lineTo(cx, cy + h - 1 - 4 * k); c.closePath(); c.fill();
      },
      extra(c, p, x, y, s) {          // relojito en el pecho; si hay tiempo detenido cerca, sus manecillas se quedan quietas
        const cx = x + s / 2, cy = y + s * .68, parado = zonas.some(z => z.dib === zivDibParada);
        c.fillStyle = "#fff6d6"; c.strokeStyle = ZIV_ORO; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, 4.6, 0, 6.283); c.fill(); c.stroke();
        c.strokeStyle = "#5a3a00"; c.lineWidth = 1; zivReloj(c, cx, cy, 3.6, parado ? 0 : frame * .12, 1);
      },
      proy: {
        arena(c, pr) {
          const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 3); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#8cecff"); g.addColorStop(1, "rgba(47,213,255,0)");
          c.fillStyle = g; c.shadowColor = ZIV_CIAN; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill(); c.shadowBlur = 0;
          if (pr.congelado > 0) { c.strokeStyle = "rgba(255,226,140,.9)"; c.lineWidth = 1.4; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 6, 0, 6.283); c.stroke(); }
        },
      },
    },
  },
});
