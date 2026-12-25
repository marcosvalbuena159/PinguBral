// ═══════════════════════════════════════════════════════
//  BANZ · soporte · alcance largo · el sonórico
//  css asociado: css/personajes/banz.css
//
//  Pasiva (ataque normal, 290 px): "Sondas Sonoras"
//      de sus manos salen sondas de sonido (una mano y luego la otra). Cada 3.er ataque es un GRITO desde la boca:
//      onda más grande que empuja un poco al rival y le da un escudo a Banz.
//  Q  Canto Hechizante     (encantador) onda de sonido que ENCANTA: el rival queda aturdido (no ataca ni usa habilidades)
//                          y camina muy despacio hacia Banz. Cuanto más lejos acierta, más dura el encanto.
//  W  Muro Sonoro          levanta a distancia media una barrera de sonido (≈ 5 s): el rival no puede cruzarla
//                          y sus proyectiles se detienen. Cada proyectil que absorbe le da escudo a Banz.
//  E  Caja de Resonancia   (única: ninguna otra habilidad guarda daño) 3,3 s en los que absorbe el 55 % del daño que
//                          recibe y lo ALMACENA. Al terminar lo libera como onda expansiva: daña y empuja al rival
//                          (más daño cuanto más guardó) y Banz recibe un escudo proporcional y se cura.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const BZ_GRITO_CADA   = 3;      // cada cuántos ataques sale el grito
const BZ_GRITO_DMG    = 1.6;    // el grito hace ×1,6
const BZ_GRITO_ESC    = 10;     // escudo que gana Banz si el grito acierta
const BZ_GRITO_EMPUJE = 34;     // px que empuja al rival

const BZ_Q_T_MIN      = 48;     // encanto a quemarropa (0,8 s)…
const BZ_Q_T_MAX      = 108;    // …y a máxima distancia (1,8 s)

const BZ_W_T          = 300;    // duración del muro (5 s)
const BZ_W_LARGO      = 150;    // largo del muro
const BZ_W_GROSOR     = 18;
const BZ_W_ESC        = 18;     // escudo al levantarlo
const BZ_W_ESC_PROY   = 4;      // escudo por cada proyectil rival que absorbe
const BZ_W_ESC_MAX    = 36;     // tope del escudo que da el muro

const BZ_E_T          = 200;    // tiempo que acumula (3,3 s)
const BZ_E_ABS        = 0.55;   // porcentaje del daño que absorbe y guarda
const BZ_E_MAX        = 140;    // tope de daño almacenado
const BZ_E_R          = 190;    // radio de la onda expansiva
const BZ_E_DANO       = 24;     // daño base de la onda…
const BZ_E_DANO_K     = 0.8;    // …más este porcentaje de lo almacenado
const BZ_E_ESC        = 18;     // escudo base de Banz…
const BZ_E_ESC_K      = 0.7;    // …más este porcentaje de lo almacenado
const BZ_E_CURA       = 12;     // vida que recupera
const BZ_E_SLOW       = 0.8;    // mientras acumula va al 80 % de velocidad
const BZ_E_EMPUJE     = 110;    // px que empuja al rival

const BZ_COL = "#2fd8ff", BZ_CL = "#d4f6ff", BZ_VIO = "#8f7bff";

// ── dibujos auxiliares ──
// frentes de onda: arcos paralelos que se quedan atrás del punto (x,y) y se van apagando
function bzOndas(c, x, y, ang, r, n, a0, grosor, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    c.globalAlpha = a0 * (1 - i / (n + .6)); c.lineWidth = grosor * (1 - i * .1);
    c.beginPath(); c.arc(-i * r * .75 - r * .6, 0, r, -.8, .8); c.stroke();
  }
  c.restore();
}
function bzOnda(c, x, y, r) {                    // onda expansiva (efecto de pantalla)
  if (SIM) return;
  effects.push({ x, y, col: BZ_COL, t: "bz", l: 30, ml: 30, dib(c2, ef, a) {
    const u = 1 - a;
    c2.globalAlpha = a * .9; c2.strokeStyle = BZ_CL; c2.shadowColor = BZ_COL; c2.shadowBlur = 16; c2.lineWidth = 2 + 6 * a;
    c2.beginPath(); c2.arc(ef.x, ef.y, r * (.15 + .85 * Math.sqrt(u)), 0, 6.283); c2.stroke();
    c2.globalAlpha = a * .6; c2.strokeStyle = BZ_COL; c2.lineWidth = 2 + 3 * a;
    c2.beginPath(); c2.arc(ef.x, ef.y, r * (.1 + .8 * u * u), 0, 6.283); c2.stroke();
    c2.globalAlpha = a * .18; c2.fillStyle = BZ_COL; c2.beginPath(); c2.arc(ef.x, ef.y, r * (.15 + .85 * Math.sqrt(u)), 0, 6.283); c2.fill();
  } });
}
// Ecualizador radial: barras de sonido que salen (dir 1) o se cierran hacia el centro (dir -1)
function bzBarras(x, y, R, frames, dir) {
  if (SIM) return;
  effects.push({ x, y, col: BZ_COL, t: "bzBarras", l: frames, ml: frames, dib(c, ef, a) {
    const k = 1 - a, N = 26; c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = BZ_COL; c.shadowBlur = 8;
    for (let i = 0; i < N; i++) { const an = i / N * 6.283, L = 5 + 14 * Math.abs(Math.sin(i * 1.7 + k * 9)) * (R > 60 ? 1.4 : 1), r0 = (dir > 0 ? .15 + .85 * Math.sqrt(k) : 1 - .8 * Math.sqrt(k)) * R;
      c.strokeStyle = (i % 3 === 0 ? "rgba(143,123,255," : i % 2 ? "rgba(47,216,255," : "rgba(212,246,255,") + (.9 * a) + ")"; c.lineWidth = R > 60 ? 4 : 3; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * (r0 + L), y + Math.sin(an) * (r0 + L)); c.stroke(); }
    c.restore();
  } });
}
// Notas musicales que giran sobre el encantado
function bzHechizo(v, frames) {
  if (SIM) return;
  effects.push({ x: v.cx, y: v.cy, col: BZ_VIO, t: "bzHechizo", l: frames, ml: frames, dib(c, ef, a) {
    if (v.dead) return; const al = Math.min(1, a * 4), x = v.cx, y = v.cy - 22; c.save(); c.globalAlpha = al; c.shadowColor = BZ_VIO; c.shadowBlur = 8; c.textAlign = "center"; c.textBaseline = "middle";
    c.strokeStyle = "rgba(143,123,255,.7)"; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, an = frame * .15 + u * 8; i ? c.lineTo(x + Math.cos(an) * u * 16, y + 10 + Math.sin(an) * u * 4 - u * 4) : c.moveTo(x, y + 10); } c.stroke();
    for (let i = 0; i < 4; i++) { const an = frame * .1 + i * 1.571; c.fillStyle = i % 2 ? "#d4f6ff" : "#c9bfff"; c.font = "bold " + (13 + (i % 2) * 3) + "px sans-serif"; c.fillText(i % 2 ? "♫" : "♪", x + Math.cos(an) * 17, y + Math.sin(an) * 6 - 2); }
    c.restore();
  } });
}

// Muro Sonoro: ecualizador de barras que vibran, con ondas a los lados
function bzDibMuro(c, z) {
  const m = z.muro, vert = m.h > m.w, t = frame * .22, el = z.t0 - z.t, k = Math.min(1, el / 8, z.t / 24), fl = z.flash > 0 ? z.flash / 8 : 0;
  const cx = m.x + m.w / 2, cy = m.y + m.h / 2, N = 11, L = vert ? m.h : m.w, G = vert ? m.w : m.h;
  c.save(); c.globalAlpha = k; c.translate(cx, cy); if (vert) c.rotate(1.5708);   // dibujamos siempre horizontal y rotamos
  const g = c.createLinearGradient(0, -G, 0, G); g.addColorStop(0, "rgba(47,216,255,0)"); g.addColorStop(.5, "rgba(47,216,255," + (.22 + .25 * fl) + ")"); g.addColorStop(1, "rgba(47,216,255,0)");
  c.fillStyle = g; c.fillRect(-L / 2 - 6, -G * 1.4, L + 12, G * 2.8);
  c.shadowColor = BZ_COL; c.shadowBlur = 10 + 10 * fl; c.lineCap = "round";
  for (let i = 0; i < N; i++) {
    const x = -L / 2 + (i + .5) * L / N, h = G * (.35 + .65 * Math.abs(Math.sin(t + i * .9 + Math.sin(t * .5 + i)))) * (1 + fl * .3);
    c.strokeStyle = i % 3 === 0 ? BZ_VIO : i % 2 ? BZ_COL : BZ_CL; c.lineWidth = L / N - 3;
    c.beginPath(); c.moveTo(x, -h * .7 - 2); c.lineTo(x, h * .7 + 2); c.stroke();
  }
  c.shadowBlur = 0;
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {                          // ondas que salen hacia los dos lados
    const u = ((frame * .018 + j / 3) % 1);
    c.globalAlpha = k * (1 - u) * .6; c.strokeStyle = BZ_CL; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-L * .42, s * (G * .7 + u * 24)); c.quadraticCurveTo(0, s * (G * .7 + u * 24 + 6), L * .42, s * (G * .7 + u * 24)); c.stroke();
  }
  c.globalAlpha = k; c.fillStyle = "#0a3a4a"; c.strokeStyle = BZ_CL; c.lineWidth = 1.5;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * (L / 2 + 3), 0, 6.5, 0, 6.283); c.fill(); c.stroke(); c.fillStyle = BZ_COL; c.beginPath(); c.arc(s * (L / 2 + 3), 0, 2.6 + fl * 1.5, 0, 6.283); c.fill(); c.fillStyle = "#0a3a4a"; }   // altavoces en los extremos
  c.restore();
}

// Caja de Resonancia: onda expansiva
function bzLiberar(p) {
  const s = p.s, a = s.alm;
  s.alm = 0; s.res = 0;
  sfx("boom"); shk(9, 18); bzOnda(p.cx, p.cy, BZ_E_R); bzOnda(p.cx, p.cy, BZ_E_R * .65); bzBarras(p.cx, p.cy, BZ_E_R * .8, 34, 1);
  for (let i = 0; i < 18; i++) { const an = i / 18 * 6.283; addPt(p.cx, p.cy, i % 2 ? BZ_COL : BZ_CL, Math.cos(an) * 5, Math.sin(an) * 5, 3.4, 26); }
  for (const e of enZona(p, p.cx, p.cy, BZ_E_R)) {
    const d = dmgP(e, BZ_E_DANO + a * BZ_E_DANO_K, p);
    if (d > 0) { empujar(e, Math.atan2(e.cy - p.cy, e.cx - p.cx), BZ_E_EMPUJE, 12); estado(e, "slow", .7, 90); addFl(e.cx, e.cy - 20, "🔊 " + d, BZ_COL); }
  }
  darEscudo(p, BZ_E_ESC + a * BZ_E_ESC_K, 240, 170);
  curar(p, BZ_E_CURA);
  grito(p, "💥 ¡ESTRUENDO!", BZ_COL);
}

registrarPersonaje("banz", {
  nombre:    "Banz",
  categoria: "soporte",
  alcance:   "largo",
  color:     BZ_COL,
  icono:     "🔊",
  imagen:    "imagenes/banz.png",
  lore:      "Nació cantando tan fuerte que las focas del vecindario se mudaron. Ahora sus manos y su boca lanzan sondas de sonido: hechiza con su canto, levanta muros de música y guarda los golpes para devolverlos en un solo estruendo.",

  stats: { vida: 62, resistencia: 50, ataque: 58, magia: 88 },

  arena: {
    hp: 215, spd: 3.0, hat: "#0a4a5e", body: "#052431",
    pills: [{ t: "Soporte", c: "#1aa8cc" }, { t: "Sonido", c: "#2fd8ff" }, { t: "Largo alcance", c: "#2a7a90" }],
    pasiva: "Sondas Sonoras: sus ataques son ondas de sonido que salen de sus manos. Cada 3.er ataque es un GRITO desde la boca: onda grande que empuja al rival y le da un escudo.",

    ataque: {
      tipo: "rango", alcance: 290, cd: 42, dano: 8, vel: 12, r: 5, col: BZ_COL, proy: "sonda", sfx: "wave",
      alDisparar(p, e, pr) {                       // una mano y luego la otra: la sonda sale un poco al costado
        const s = p.s; s.lado = -s.lado; s.mano = 10;
        if (pr.tipo === "grito") return;
        pr.x += -Math.sin(pr.ang) * s.lado * 7; pr.y += Math.cos(pr.ang) * s.lado * 7;
      },
    },

    iniciar(p) { p.s = { n: 0, lado: 1, boca: 0, mano: 0, res: 0, alm: 0, flash: 0 }; },
    tick(p) {
      const s = p.s;
      if (s.boca > 0) s.boca--; if (s.mano > 0) s.mano--; if (s.flash > 0) s.flash--;
      if (s.res > 0) {
        if (!SIM && frame % 5 === 0) { const an = Math.random() * 6.283, r = 54; addPt(p.cx + Math.cos(an) * r, p.cy + Math.sin(an) * r, BZ_COL, -Math.cos(an) * 2.2, -Math.sin(an) * 2.2, 2.2, 22); }
        if (--s.res <= 0) bzLiberar(p);
      }
    },
    alMorir(p) { p.s.res = 0; p.s.alm = 0; },
    // mientras acumula, guarda parte del daño que recibe (el motor llama a esto antes de aplicar el daño)
    alRecibir(p, src, dmg) {
      const s = p.s; if (!(s.res > 0)) return dmg;
      const ab = dmg * BZ_E_ABS; s.alm = Math.min(BZ_E_MAX, s.alm + ab); s.flash = 8;
      bzBarras(p.cx, p.cy, 40, 14, -1); addFl(p.cx, p.cy - 16, "🔊 +" + Math.round(ab), BZ_CL);
      return dmg - ab;
    },
    recurso(p) {
      const s = p.s;
      if (s.res > 0) return { pct: s.alm / BZ_E_MAX, txt: "🔊 Guardado " + Math.round(s.alm), col: BZ_VIO };
      return { pct: s.n / BZ_GRITO_CADA, txt: "🎙️ " + s.n + "/" + BZ_GRITO_CADA, col: BZ_COL };
    },

    // cada 3.er ataque contra el rival sale el grito desde la boca
    ataqueEspecial(p, e, A) {
      if (++p.s.n < BZ_GRITO_CADA) return A;
      p.s.n = 0; p.s.boca = 14;
      return { ...A, dano: A.dano * BZ_GRITO_DMG, r: 9, vel: 10, proy: "grito", col: BZ_CL, sfx: "boom",
        alGolpear(pr, v) {
          if (v.dead) return;
          empujar(v, Math.atan2(pr.vy, pr.vx), BZ_GRITO_EMPUJE, 6);
          darEscudo(p, BZ_GRITO_ESC, 180, 60);
          addFl(v.cx, v.cy - 18, "🎙️ GRITO", BZ_COL); bzBarras(v.cx, v.cy, 44, 16, 1);
        } };
    },

    skills: [
      { e: "🎶", n: "Canto Hechizante", cd: 480, rango: 420, dano: 10, golpes: 1, col: BZ_VIO,
        desc: "Onda de sonido que ENCANTA al rival: queda aturdido (no ataca ni lanza habilidades) y camina muy despacio hacia Banz. Cuanto más lejos acierta, más dura el encanto (de 0,8 s a 1,8 s).",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango), x0 = p.cx, y0 = p.cy;
          grito(p, "🎶 CANTO!", sk.col); sfx("freeze"); shk(2, 6); p.s.boca = 18;
          proyectil(p, { ang: a.ang, vel: 15, rango: sk.rango, dano: sk.dano, r: 9, col: sk.col, tipo: "chillido",
            alGolpear(pr, v) {
              if (v.dead) return;
              const k = clamp(Math.hypot(pr.x - x0, pr.y - y0) / sk.rango, 0, 1), f = Math.round(BZ_Q_T_MIN + (BZ_Q_T_MAX - BZ_Q_T_MIN) * k);
              v.encanto = { por: p, t: f };
              addFl(v.cx, v.cy - 22, "🎶 ENCANTADO " + (f / 60).toFixed(1) + " s", sk.col);
              bzBarras(v.cx, v.cy, 36, 18, -1); bzHechizo(v, f);
            } });
        } },

      { e: "🎼", n: "Muro Sonoro", cd: 660, rango: 230, dano: 0, golpes: 0, col: BZ_COL,
        desc: "Levanta a distancia media una barrera de sonido (5 s): el rival no puede cruzarla y sus proyectiles se detienen. Cada proyectil que absorbe le da escudo a Banz.",
        usar(p, e, sk) {
          const ve = !e.dead && !hidden(e, p), ang = ve ? Math.atan2(e.cy - p.cy, e.cx - p.cx) : (p.facing > 0 ? 0 : Math.PI);
          const d = ve ? Math.hypot(e.cx - p.cx, e.cy - p.cy) : sk.rango, dist = clamp(d * .6, 60, sk.rango);
          const cx = p.cx + Math.cos(ang) * dist, cy = p.cy + Math.sin(ang) * dist, vert = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang));
          const w = vert ? BZ_W_GROSOR : BZ_W_LARGO, h = vert ? BZ_W_LARGO : BZ_W_GROSOR;
          grito(p, "🎼 MURO SONORO!", sk.col); sfx("shield_on"); shk(2, 6); p.s.boca = 16;
          darEscudo(p, BZ_W_ESC, 180, BZ_W_ESC_MAX);
          bzOnda(cx, cy, 46);
          zona({ x: cx, y: cy, r: BZ_W_LARGO / 2, t: BZ_W_T, cada: 1, dueno: p, muro: { x: cx - w / 2, y: cy - h / 2, w, h }, dib: bzDibMuro,
            alTick(z) { if (z.flash > 0) z.flash--; },
            alAbsorber(z, pr) {
              z.flash = 8; sfx("hit");
              darEscudo(p, BZ_W_ESC_PROY, 180, BZ_W_ESC_MAX);
              addFl(pr.x, pr.y - 10, "🛡️ +" + Math.round(BZ_W_ESC_PROY * ((p.rol && p.rol.escudo) || 1)), BZ_CL);
              for (let i = 0; i < 4; i++) addPt(pr.x, pr.y, BZ_COL, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.4, 18);
            },
            alFin(z) { if (!p.dead) bzOnda(z.muro.x + z.muro.w / 2, z.muro.y + z.muro.h / 2, 40); } });
        } },

      { e: "🔊", n: "Caja de Resonancia", cd: 1500, rango: 0, dano: 0, golpes: 0, col: BZ_VIO,
        desc: "3,3 s en los que absorbe el 55 % del daño que recibe y lo ALMACENA (va un poco más lento). Al terminar lo libera como onda expansiva: daña y empuja al rival (más cuanto más guardó) y Banz recibe un escudo proporcional y se cura.",
        usar(p, e, sk) {
          if (p.s.res > 0) return;
          grito(p, "🔊 RESONANCIA!", sk.col); sfx("buff"); shk(3, 8);
          p.s.res = BZ_E_T; p.s.alm = 0; p.s.boca = 24;
          estado(p, "slow", BZ_E_SLOW, BZ_E_T);
          bzBarras(p.cx, p.cy, 70, 28, -1); bzOnda(p.cx, p.cy, 60);
        } },
    ],

    dibujo: {
      ojo: "#aef2ff",
      proy: {
        sonda(c, pr) {
          const a = Math.atan2(pr.vy, pr.vx);
          c.save(); c.shadowColor = BZ_COL; c.shadowBlur = 9; bzOndas(c, pr.x, pr.y, a, 7, 3, .95, 2.4, BZ_COL);
          c.fillStyle = BZ_CL; c.beginPath(); c.arc(pr.x + Math.cos(a) * 2, pr.y + Math.sin(a) * 2, 2.2, 0, 6.283); c.fill(); c.restore();
        },
        grito(c, pr) {
          const a = Math.atan2(pr.vy, pr.vx);
          c.save(); c.shadowColor = BZ_COL; c.shadowBlur = 16; bzOndas(c, pr.x, pr.y, a, 13, 4, 1, 3.6, BZ_CL);
          bzOndas(c, pr.x, pr.y, a, 9, 3, .6, 2, BZ_COL);
          c.fillStyle = "#fff"; c.beginPath(); c.arc(pr.x + Math.cos(a) * 3, pr.y + Math.sin(a) * 3, 3, 0, 6.283); c.fill(); c.restore();
          if (!SIM && Math.random() < .5) addPt(pr.x, pr.y, BZ_COL, (Math.random() - .5) * 1.6, (Math.random() - .5) * 1.6, 2.6, 16);
        },
        chillido(c, pr) {
          const a = Math.atan2(pr.vy, pr.vx);
          c.save(); c.shadowColor = BZ_VIO; c.shadowBlur = 16; bzOndas(c, pr.x, pr.y, a, 10, 5, 1, 3, BZ_VIO);
          bzOndas(c, pr.x + Math.cos(a) * 3, pr.y + Math.sin(a) * 3, a, 6, 3, .9, 2, "#fff");
          c.restore();
        },
      },
      suelo(c, p) {                                  // alcance de la onda expansiva mientras acumula
        const s = p.s; if (!(s.res > 0)) return;
        const q = Math.min(1, s.res / 14, (BZ_E_T - s.res) / 10), f = s.alm / BZ_E_MAX;
        c.save(); c.globalAlpha = (.25 + .35 * f) * q; c.strokeStyle = BZ_VIO; c.lineWidth = 2; c.setLineDash([7, 7]); c.lineDashOffset = -frame * .5;
        c.beginPath(); c.arc(p.cx, p.cy, BZ_E_R, 0, 6.283); c.stroke(); c.setLineDash([]);
        c.globalAlpha = (.08 + .12 * f) * q; c.fillStyle = BZ_VIO; c.fill(); c.restore();
      },
      aura(c, p, x, y, s) {                          // anillos que se cierran hacia él mientras absorbe el sonido
        const st = p.s; if (!(st.res > 0)) return;
        const f = st.alm / BZ_E_MAX, fl = st.flash > 0 ? st.flash / 8 : 0, cx = x + s / 2, cy = y + s / 2;
        c.save();
        for (let i = 0; i < 3; i++) { const u = ((frame * .03 + i / 3) % 1); c.globalAlpha = (1 - u) * .8; c.strokeStyle = i % 2 ? BZ_COL : BZ_CL; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, 34 - u * 22, 0, 6.283); c.stroke(); }
        c.globalAlpha = .85; c.strokeStyle = fl > 0 ? "#fff" : BZ_VIO; c.shadowColor = BZ_VIO; c.shadowBlur = 10 + 12 * f; c.lineWidth = 2 + 4 * f + 2 * fl;
        c.beginPath(); c.arc(cx, cy, s / 2 + 5, -1.5708, -1.5708 + 6.283 * (st.res / BZ_E_T)); c.stroke();   // tiempo que le queda
        c.restore();
      },
      sombrero(c, p, x, y, s) {                      // audífonos
        c.save(); c.strokeStyle = "#1b6f86"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.arc(0, -4, 12.5, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
        c.fillStyle = BZ_COL; c.shadowColor = BZ_COL; c.shadowBlur = 6;
        for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(sd * 12.2 - 2.6, -7.5, 5.2, 8, 2); c.fill(); }
        c.restore();
      },
      extra(c, p, x, y, s) {                         // emisores en las manos y ondas desde la boca
        const f = p.facing > 0 ? 1 : -1, st = p.s, t = frame * .2;
        c.save();
        for (const sd of [-1, 1]) {
          const hx = sd * 14.5, hy = 5, act = st.mano > 0 && sd === st.lado * -1 ? st.mano / 10 : 0;
          c.fillStyle = BZ_CL; c.shadowColor = BZ_COL; c.shadowBlur = 5 + 8 * act; c.beginPath(); c.arc(hx, hy, 1.9 + act * 1.4 + Math.sin(t + sd) * .25, 0, 6.283); c.fill();
          c.shadowBlur = 0; c.strokeStyle = BZ_COL; c.lineWidth = 1; c.globalAlpha = .3 + .5 * act; c.beginPath(); c.arc(hx + sd * 3, hy, 4, sd > 0 ? -1 : Math.PI - 1, sd > 0 ? 1 : Math.PI + 1); c.stroke(); c.globalAlpha = 1;
        }
        if (st.boca > 0) {
          const q = st.boca / 18, a0 = f > 0 ? -.65 : Math.PI - .65; c.strokeStyle = BZ_CL; c.lineCap = "round";
          for (let i = 0; i < 3; i++) { c.globalAlpha = q * (1 - i * .25); c.lineWidth = 1.8 - i * .3; c.beginPath(); c.arc(f * 3, 1.5, 7 + i * 4.5, a0, a0 + 1.3); c.stroke(); }
        }
        c.restore();
      },
    },
  },
});
