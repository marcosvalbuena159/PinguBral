// ═══════════════════════════════════════════════════════
//  ADRIANA · "la valquiria" · guerrera · alcance corto/largo según el arma
//  css asociado: css/personajes/adriana.css
//
//  Sus guantes son de tecnología: se transforman en ESPADA, mini ESCUDO y BALLESTA.
//
//  Pasiva (ataque normal): cada 4 golpes su mini escudo queda cargado y evita el siguiente golpe que reciba.
//
//  ARMA 1 · ESPADA (cuerpo a cuerpo)                 ARMA 2 · BALLESTA (a distancia)
//   Q  Triple Tajo  → 3 golpes súper rápidos, +daño     Q  Disparo Repulsor → empuja al rival
//   W  Embestida    → dash; el próximo golpe             W  Salto Atrás      → salta hacia atrás y dispara
//                     lo inmoviliza un instante                                un disparo más fuerte
//   E  Modo Ballesta → cambia de arma (carga rápido)     E  Modo Espada      → cambia de arma (carga rápido)
//
//  CÓMO FUNCIONA EL CAMBIO: el motor lee p.skills y p.A, así que al cambiar de arma se intercambian esos dos
//  campos. Cada arma guarda sus propios enfriamientos (p.cd es el del arma activa, p.s.cdOtro el de la otra
//  y se descuenta en tick). La definitiva (E) es la misma en las dos armas, por eso su enfriamiento se comparte.
// ═══════════════════════════════════════════════════════
const ADRI_ESCUDO_GOLPES = 4;    // golpes necesarios para cargar el escudo
const ADRI_BLOQUEO_MIN = 5;      // el escudo ignora los golpes de menos de este daño (así no se gasta en un cosquilleo)
const ADRI_INMOV = 30;           // frames que inmoviliza el golpe de la Embestida (0,5 s)
const ADRI_CAMBIO_CD = 420;      // enfriamiento del cambio de arma (7 s: "carga rápido")

// ── Diseño propio: hologramas hexagonales, alas de luz y tajos de energía ──
const ADRI_CY = "#9fe8ff", ADRI_OR = "#ffd36b";
function adriHex(c, x, y, r, rot) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = (rot || 0) + i * 1.0472; i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
function adriFx(p, frames, col, fn) { if (SIM) return; effects.push({ x: p.cx, y: p.cy, col, t: "adriFx", l: frames, ml: frames, dib(c, ef, a) { if (p.dead) return; c.save(); c.globalAlpha = 1; c.shadowColor = col; c.shadowBlur = 8; fn(c, 1 - a, a, p.cx, p.cy); c.restore(); } }); }
// Panel holográfico: celdas hexagonales que se arman alrededor (escudo cargado)
function adriHolo(p) {
  adriFx(p, 24, ADRI_CY, (c, k, a, x, y) => {
    for (let i = 0; i < 6; i++) { const an = i * 1.0472 + k * 1.2, ph = Math.max(0, Math.min(1, k * 3 - i * .25)), d = 20 + k * 7;
      c.fillStyle = "rgba(159,232,255," + (.3 * a * ph) + ")"; c.strokeStyle = "rgba(230,250,255," + (.95 * a) + ")"; c.lineWidth = 1.6; adriHex(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .95, 2 + 7 * ph, .52); c.fill(); c.stroke(); }
    c.strokeStyle = "rgba(159,232,255," + (.7 * a) + ")"; c.lineWidth = 2; adriHex(c, x, y, 26 + k * 6, k * 1.2); c.stroke();
  });
}
// El escudo se rompe en esquirlas hexagonales
function adriRotura(p) {
  adriFx(p, 26, ADRI_CY, (c, k, a, x, y) => {
    c.fillStyle = "rgba(255,255,255," + (.55 * Math.max(0, 1 - k * 4)) + ")"; adriHex(c, x, y, 30, .5); c.fill();
    for (let i = 0; i < 8; i++) { const an = i * .785 + .3, d = 10 + k * (34 + (i % 3) * 9);
      c.save(); c.translate(x + Math.cos(an) * d, y + Math.sin(an) * d); c.rotate(k * (i % 2 ? 5 : -5)); c.fillStyle = "rgba(159,232,255," + (.5 * a) + ")"; c.strokeStyle = "rgba(255,255,255," + (.9 * a) + ")"; c.lineWidth = 1.4; adriHex(c, 0, 0, 5.5 * (1 - k * .4), 0); c.fill(); c.stroke(); c.restore(); }
  });
}
// Alas de luz de valquiria al cambiar de arma
function adriAlas(p, col) {
  adriFx(p, 30, col, (c, k, a, x, y) => {
    const ext = Math.min(1, k * 3.4);
    for (const side of [-1, 1]) for (let j = 0; j < 5; j++) {
      const a0 = side > 0 ? -.35 - j * .3 : Math.PI + .35 + j * .3, L = (14 + j * 5) * ext, bx = x + side * 8, by = y - 2, dx = Math.cos(a0), dy = Math.sin(a0), nx = -dy, ny = dx, w = 3.4;
      c.fillStyle = j % 2 ? "rgba(255,244,207," + (.8 * a) + ")" : col; c.globalAlpha = Math.min(1, a * 1.4); c.beginPath(); c.moveTo(bx, by);
      c.quadraticCurveTo(bx + dx * L * .5 + nx * w, by + dy * L * .5 + ny * w, bx + dx * L, by + dy * L); c.quadraticCurveTo(bx + dx * L * .5 - nx * w, by + dy * L * .5 - ny * w, bx, by); c.fill();
    }
    c.globalAlpha = 1; c.strokeStyle = "rgba(255,255,255," + (.8 * a) + ")"; c.lineWidth = 1.6; adriHex(c, x, y, 22 + k * 14, -k * 2); c.stroke();
  });
}
// Tajo de energía: media luna con borde dorado y chispas
function adriTajo(x, y, an, col) {
  if (SIM) return;
  effects.push({ x, y, col, t: "adriTajo", l: 9, ml: 9, dib(c, ef, a) {
    const k = 1 - a, R = 27, s0 = -1.05 + k * .45, s1 = s0 + 1.6 * Math.min(1, k * 3 + .3);
    c.save(); c.translate(x, y); c.rotate(an); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = col; c.shadowBlur = 10;
    c.fillStyle = "rgba(255,248,225," + (.88 * a) + ")"; c.beginPath(); c.arc(-6, 0, R, s0, s1); c.arc(-2, 0, R - 8 * a, s1, s0, true); c.closePath(); c.fill();
    c.strokeStyle = "rgba(255,211,107," + a + ")"; c.lineWidth = 2.2; c.beginPath(); c.arc(-6, 0, R + 1, s0, s1); c.stroke();
    c.strokeStyle = "rgba(159,232,255," + (.9 * a) + ")"; c.lineWidth = 1.2; c.beginPath(); c.arc(-6, 0, R - 9, s0 + .1, s1 - .1); c.stroke();
    for (let i = 0; i < 3; i++) { const aa = s1 - .15 - i * .22, r0 = R + 2, r1 = R + 8 + k * 10; c.beginPath(); c.moveTo(-6 + Math.cos(aa) * r0, Math.sin(aa) * r0); c.lineTo(-6 + Math.cos(aa) * r1, Math.sin(aa) * r1); c.stroke(); }
    c.restore();
  } });
}
// Estela de ecos y líneas de velocidad (embestida)
function adriEco(p, frames) {
  if (SIM) return; const hist = [];
  effects.push({ x: p.cx, y: p.cy, col: ADRI_CY, t: "adriEco", l: frames, ml: frames, dib(c, ef, a) {
    hist.push({ x: p.cx, y: p.cy }); if (hist.length > 7) hist.shift(); c.save(); c.globalAlpha = 1; c.shadowColor = ADRI_CY; c.shadowBlur = 8;
    for (let i = 0; i < hist.length; i++) { const h = hist[i], f = (i + 1) / hist.length; c.fillStyle = "rgba(159,232,255," + (.3 * f * Math.min(1, a * 2)) + ")"; c.beginPath(); c.ellipse(h.x, h.y + 2, 11 * f + 3, 13 * f + 3, 0, 0, 6.283); c.fill(); }
    const l0 = hist[hist.length - 1], f0 = hist[0], dx = l0.x - f0.x, dy = l0.y - f0.y, L = Math.hypot(dx, dy);
    if (L > 4) { const ux = dx / L, uy = dy / L; c.strokeStyle = "rgba(230,250,255," + (.75 * a) + ")"; c.lineWidth = 1.6; c.lineCap = "round"; for (let j = -1; j <= 1; j++) { const ox = -uy * j * 9, oy = ux * j * 9; c.beginPath(); c.moveTo(l0.x + ox - ux * 6, l0.y + oy - uy * 6); c.lineTo(f0.x + ox, f0.y + oy); c.stroke(); } }
    c.restore();
  } });
}
// Grilletes de energía que giran alrededor del inmovilizado
function adriGrillete(v, frames) {
  if (SIM) return;
  effects.push({ x: v.cx, y: v.cy, col: ADRI_OR, t: "adriGrillete", l: frames, ml: frames, dib(c, ef, a) {
    if (v.dead) return; const x = v.cx, y = v.cy, al = Math.min(1, a * 4); c.save(); c.globalAlpha = 1; c.shadowColor = ADRI_OR; c.shadowBlur = 6; c.lineWidth = 2;
    for (let i = 0; i < 8; i++) { const an = i * .785 + frame * .06, lx = x + Math.cos(an) * 18, ly = y + 2 + Math.sin(an) * 16; c.save(); c.translate(lx, ly); c.rotate(an + 1.57); c.strokeStyle = (i % 2 ? "rgba(255,211,107," : "rgba(159,232,255,") + al + ")"; c.beginPath(); c.ellipse(0, 0, 3.4, i % 2 ? 2.2 : 4.2, 0, 0, 6.283); c.stroke(); c.restore(); }
    c.fillStyle = "rgba(255,211,107," + al + ")"; adriHex(c, x, y - 28, 5.5, 0); c.fill(); c.fillStyle = "#3a2c05"; c.beginPath(); c.arc(x, y - 28, 1.8, 0, 6.283); c.fill();
    c.restore();
  } });
}
// Onda de empuje del Repulsor: chevrones que salen en la dirección del golpe
function adriRepulsion(x, y, ang) {
  if (SIM) return;
  effects.push({ x, y, col: ADRI_CY, t: "adriRepulsion", l: 18, ml: 18, dib(c, ef, a) {
    const k = 1 - a; c.save(); c.globalAlpha = 1; c.lineCap = "round"; c.shadowColor = ADRI_CY; c.shadowBlur = 8;
    for (let j = 0; j < 3; j++) { const d = 6 + k * 34 + j * 9, al = a * (1 - j * .22); c.strokeStyle = "rgba(" + (j ? "159,232,255," : "255,255,255,") + al + ")"; c.lineWidth = 3 - j * .7; c.beginPath(); c.arc(x + Math.cos(ang) * (d - 12), y + Math.sin(ang) * (d - 12), 13 + j * 3, ang - .95, ang + .95); c.stroke(); }
    c.fillStyle = "rgba(255,255,255," + (.7 * Math.max(0, 1 - k * 3)) + ")"; adriHex(c, x, y, 14, .5); c.fill();
    c.restore();
  } });
}
// Propulsores de los guantes en el Salto Atrás (los chorros apuntan hacia el rival) y fogonazo del disparo
function adriPropulsor(p, ang) {
  adriFx(p, 20, ADRI_OR, (c, k, a, x, y) => {
    const back = ang + Math.PI;
    for (const o of [-6, 6]) { const bx = x + Math.cos(ang + 1.57) * o, by = y + 10 + Math.sin(ang + 1.57) * o * .4, L = 24 * a;
      const g = c.createLinearGradient(bx, by, bx + Math.cos(back) * L, by + Math.sin(back) * L); g.addColorStop(0, "rgba(255,244,207," + a + ")"); g.addColorStop(.5, "rgba(255,211,107," + (.7 * a) + ")"); g.addColorStop(1, "rgba(159,232,255,0)");
      c.fillStyle = g; c.beginPath(); c.moveTo(bx + Math.cos(back + 1.57) * 4, by + Math.sin(back + 1.57) * 4); c.lineTo(bx + Math.cos(back) * L, by + Math.sin(back) * L); c.lineTo(bx + Math.cos(back - 1.57) * 4, by + Math.sin(back - 1.57) * 4); c.closePath(); c.fill(); }
  });
}
function adriFogonazo(p, ang) {
  adriFx(p, 10, ADRI_OR, (c, k, a, x, y) => {
    const gx = x + Math.cos(ang) * 22, gy = y + Math.sin(ang) * 22; c.strokeStyle = "rgba(255,244,207," + a + ")"; c.lineWidth = 2; c.lineCap = "round";
    for (let i = 0; i < 6; i++) { const an = ang + (i - 2.5) * .42, r0 = 3, r1 = 8 + 12 * (i % 2 ? .6 : 1) * (1 - a * .4); c.beginPath(); c.moveTo(gx + Math.cos(an) * r0, gy + Math.sin(an) * r0); c.lineTo(gx + Math.cos(an) * r1, gy + Math.sin(an) * r1); c.stroke(); }
    c.fillStyle = "rgba(255,255,255," + a + ")"; c.beginPath(); c.arc(gx, gy, 3.2 * a + 1, 0, 6.283); c.fill();
  });
}

// Cuenta un golpe para el escudo (se llama con cada ataque normal y con cada tajo de la espada)
function adriCargar(p) {
  if (p.s.escudoListo || p.dead) return;
  if (++p.s.golpes >= ADRI_ESCUDO_GOLPES) {
    p.s.golpes = 0; p.s.escudoListo = true;
    grito(p, "🛡️ ESCUDO LISTO", "#9fe8ff"); adriHolo(p); sfx("shield_on");
  }
}

// Cambia de arma intercambiando habilidades, ataque normal y enfriamientos
function adriCambiar(p, sk) {
  const a = p.def.arena, haciaBallesta = p.s.modo === 0;
  const activo = p.cd; p.cd = p.s.cdOtro; p.s.cdOtro = activo;
  p.s.modo = haciaBallesta ? 1 : 0;
  p.skills = haciaBallesta ? a.skillsAlt : a.skills;
  p.A = haciaBallesta ? a.ataqueAlt : a.ataque;
  p.cd[2] = sk.cd; p.s.cdOtro[2] = sk.cd;       // la definitiva es una sola: se carga igual en las dos armas
  p.atkT = Math.max(p.atkT, 14);
  estado(p, "vel", 1.3, 60);                     // un impulso corto para acercarse (espada) o alejarse (ballesta)
  const col = haciaBallesta ? "#9fe8ff" : "#ffd36b";
  grito(p, haciaBallesta ? "🏹 BALLESTA!" : "⚔️ ESPADA!", col); sfx("buff");
  adriAlas(p, col);
  for (let i = 0; i < 12; i++) addPt(p.cx, p.cy, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 3, 24);
}

registrarPersonaje("adriana", {
  nombre:    "Adriana",
  categoria: "guerrero",
  alcance:   "corto",
  color:     "#e6c35c",
  icono:     "🐧",
  imagen:    "imagenes/adriana.png",
  lore:      "La valquiria. Sus guantes de tecnología se vuelven espada, escudo o ballesta según lo que pida la batalla. Aguanta de frente, y cuando el enemigo se aleja, ella se adapta.",

  stats: { vida: 72, resistencia: 66, ataque: 82, magia: 30 },

  arena: {
    hp: 240, spd: 2.85, hat: "#7a6420", body: "#241d08",
    pills: [{ t: "Guerrero", c: "#c9a43a" }, { t: "Valquiria", c: "#a8892c" }, { t: "Espada / Ballesta", c: "#8c7324" }],
    pasiva: "Mini escudo: cada 4 golpes (ataques normales o tajos) su escudo se carga y evita por completo el siguiente golpe que reciba (golpes de " + ADRI_BLOQUEO_MIN + " de daño o más).",
    nombreModos: ["Espada", "Ballesta"],

    // ARMA 1: espada (cuerpo a cuerpo). Su golpe normal puede inmovilizar si viene de la Embestida.
    ataque: {
      tipo: "melee", alcance: 58, cd: 37, dano: 11,
      alGolpear(p, e) {
        if (p.s.inmov > 0) {   // Embestida: el próximo golpe inmoviliza muy poco
          p.s.inmov = 0; inmovilizar(e, ADRI_INMOV); addFl(e.cx, e.cy - 16, "⛓️ ¡INMOVIL!", "#ffd36b"); adriGrillete(e, ADRI_INMOV); sfx("dash_hit");
        }
      },
    },
    // ARMA 2: ballesta (a distancia)
    ataqueAlt: { tipo: "rango", alcance: 300, cd: 54, dano: 12, vel: 16, r: 4, col: "#9fe8ff", proy: "virote", sfx: "spear" },

    iniciar(p) {
      // Al revivir vuelve a la espada. Se conservan los enfriamientos de cada arma.
      const prev = p.s || {};
      let cdEspada = p.cd, cdBallesta = [0, 0, 0];
      if (prev.cdOtro) {
        const muerta = prev.muerte ? Math.max(0, frame - prev.muerte) : 0;          // el arma guardada no se recarga mientras está muerta: se descuenta ahora
        const guardada = prev.cdOtro.map(v => Math.max(0, v - muerta));
        if (prev.modo === 1) { cdEspada = guardada; cdBallesta = p.cd; } else cdBallesta = guardada;
      }
      cdEspada[2] = cdBallesta[2] = Math.max(cdEspada[2], cdBallesta[2]);          // la definitiva es una sola
      const a = p.def.arena;
      p.cd = cdEspada; p.skills = a.skills; p.A = a.ataque;
      p.s = { modo: 0, golpes: 0, escudoListo: false, inmov: 0, cdOtro: cdBallesta, muerte: 0 };
    },
    alMorir(p) { p.s.muerte = frame; },
    tick(p) {
      const o = p.s.cdOtro; if (o) { for (let i = 0; i < 2; i++) if (o[i] > 0) o[i]--; o[2] = p.cd[2]; }   // el arma guardada también se recarga; la definitiva se comparte
      if (p.s.inmov > 0) p.s.inmov--;
    },
    // Gancho del motor: cuenta cada ataque normal para cargar el escudo
    alAtacar(p) { adriCargar(p); },
    // Gancho del motor: si el escudo está cargado, evita el golpe (devuelve 0 = sin daño)
    alRecibir(p, src, dmg) {
      if (!p.s.escudoListo || dmg < ADRI_BLOQUEO_MIN) return dmg;
      p.s.escudoListo = false; p.s.golpes = 0;
      addFl(p.cx, p.cy - 14, "🛡️ ¡BLOQUEO!", "#9fe8ff"); adriRotura(p); sfx("shield_on"); shk(3, 6);
      for (let i = 0; i < 8; i++) addPt(p.cx, p.cy, "#9fe8ff", (Math.random() - .5) * 6, (Math.random() - .5) * 6, 3, 18);
      return 0;
    },
    recurso(p) {
      const pcs = p.s.escudoListo ? 1 : p.s.golpes / ADRI_ESCUDO_GOLPES;
      return { pct: pcs, txt: (p.s.modo === 0 ? "⚔️ " : "🏹 ") + (p.s.escudoListo ? "🛡️ LISTO" : "🛡️ " + p.s.golpes + "/" + ADRI_ESCUDO_GOLPES), col: p.s.escudoListo ? "#9fe8ff" : "#e6c35c" };
    },

    // ── ARMA 1: ESPADA ──
    skills: [
      { e: "⚔️", n: "Triple Tajo", cd: 330, rango: 100, dano: 15, golpes: 3, col: "#ffd36b",
        desc: "Tres tajos súper rápidos con más daño que su golpe normal (se lanza hacia el rival si está a menos de 100 px).",
        usar(p, e, sk) {
          if (e.dead || hidden(e, p) || dst(p, e) > sk.rango + CS * .5) { grito(p, "¡Lejos!", "#999"); return false; }   // no gasta el enfriamiento
          grito(p, "⚔️ TRIPLE TAJO!", "#ffd36b"); sfx("dash_hit");
          const d = dst(p, e), ang0 = Math.atan2(e.cy - p.cy, e.cx - p.cx);
          if (d > 62) dash(p, { ang: ang0, dist: d - 52, frames: 4 });   // se pega al rival
          p.ocupado = 22; p.atkT = Math.max(p.atkT, 30);
          for (let i = 0; i < 3; i++) luego(5 + i * 6, () => {
            if (e.dead || hidden(e, p) || dst(p, e) > sk.rango + CS) return;     // el rival escapó: el tajo no llega
            const an = Math.atan2(e.cy - p.cy, e.cx - p.cx);
            dmgP(e, sk.dano, p); sfx("hit"); adriCargar(p);
            adriTajo(p.cx + Math.cos(an) * 24, p.cy + Math.sin(an) * 24, an + (i - 1) * .55, "#ffd36b");
          }, p);
        } },
      { e: "💨", n: "Embestida", cd: 300, rango: 220, dano: 0, golpes: 0, col: "#9fe8ff",
        desc: "Dash hacia el rival (hasta 220 px). Su próximo golpe lo deja inmóvil medio segundo.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💨 EMBESTIDA!", "#9fe8ff"); sfx("dodge"); adriEco(p, 20);
          const dist = a.ve ? clamp(a.d - 44, 30, sk.rango) : sk.rango * .6;
          dash(p, { ang: a.ang, dist, frames: 8, alFrame(pp) {
            addPt(pp.cx, pp.cy, "#9fe8ff", 0, 0, 3, 14);
            if (a.ve && !e.dead && dst(pp, e) < CS + 4) pp.imp = null;     // se detiene al tocarlo
          } });
          p.s.inmov = 240; p.atkT = Math.min(p.atkT, 4);
        } },
      { e: "🏹", n: "Modo Ballesta", cd: ADRI_CAMBIO_CD, rango: 0, dano: 0, golpes: 0, col: "#9fe8ff", copiable: false,
        desc: "Definitiva: los guantes se transforman en ballesta (ataque a distancia) y recibe un impulso de velocidad. Carga rápido (7 s).",
        usar(p, e, sk) { adriCambiar(p, sk); } },
    ],

    // ── ARMA 2: BALLESTA ──
    skillsAlt: [
      { e: "💥", n: "Disparo Repulsor", cd: 300, rango: 340, dano: 14, golpes: 1, col: "#9fe8ff",
        desc: "Un virote cargado que empuja al rival 130 px hacia atrás.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "💥 REPULSOR!", "#9fe8ff"); sfx("hook");
          proyectil(p, { ang: a.ang, vel: 16, rango: sk.rango, dano: sk.dano, r: 6, col: "#9fe8ff", tipo: "repulsor",
            alGolpear(pr, en) {
              empujar(en, Math.atan2(en.cy - p.cy, en.cx - p.cx), 130, 10);
              addFl(en.cx, en.cy - 16, "💥 ¡EMPUJÓN!", "#9fe8ff"); sfx("pull"); adriCargar(p); adriRepulsion(en.cx, en.cy, Math.atan2(en.cy - p.cy, en.cx - p.cx));
            } });
        } },
      { e: "🦘", n: "Salto Atrás", cd: 420, rango: 360, dano: 28, golpes: 1, col: "#ffd36b",
        desc: "Salta hacia atrás (150 px) y en el aire dispara un virote más fuerte (hasta 360 px).",
        usar(p, e, sk) {
          const ve = !e.dead && !hidden(e, p);
          const ang = ve ? Math.atan2(p.cy - e.cy, p.cx - e.cx) : (p.facing > 0 ? Math.PI : 0);   // en dirección contraria al rival
          grito(p, "🦘 SALTO!", "#ffd36b"); sfx("dodge");
          saltar(p, p.cx + Math.cos(ang) * 150, p.cy + Math.sin(ang) * 150, { frames: 26, altura: 56 }); adriPropulsor(p, ang);
          luego(13, () => {
            const en = enemigoDe(p), a = apuntar(p, en, sk.rango);
            sfx("zap"); adriCargar(p); adriFogonazo(p, a.ang);
            proyectil(p, { ang: a.ang, vel: 18, rango: sk.rango, dano: sk.dano, r: 7, col: "#ffd36b", tipo: "virote2" });
          }, p);
        } },
      { e: "⚔️", n: "Modo Espada", cd: ADRI_CAMBIO_CD, rango: 0, dano: 0, golpes: 0, col: "#ffd36b", copiable: false,
        desc: "Definitiva: los guantes vuelven a ser espada (cuerpo a cuerpo) y recibe un impulso de velocidad. Carga rápido (7 s).",
        usar(p, e, sk) { adriCambiar(p, sk); } },
    ],

    dibujo: {
      ojo: "#9fe8ff",
      proy: {
        virote(c, pr) {   // virote de ballesta
          const a = Math.atan2(pr.vy, pr.vx); c.save(); c.translate(pr.x, pr.y); c.rotate(a);
          c.strokeStyle = "#cfeeff"; c.lineWidth = 2.5; c.lineCap = "round"; c.shadowColor = "#9fe8ff"; c.shadowBlur = 8;
          c.beginPath(); c.moveTo(-9, 0); c.lineTo(8, 0); c.stroke();
          c.fillStyle = "#9fe8ff"; c.beginPath(); c.moveTo(11, 0); c.lineTo(5, -3.5); c.lineTo(5, 3.5); c.closePath(); c.fill();
          c.strokeStyle = "#7ad0ee"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-12, -3); c.moveTo(-9, 0); c.lineTo(-12, 3); c.stroke(); c.restore();
        },
        repulsor(c, pr) {   // virote cargado con ondas de empuje
          const a = Math.atan2(pr.vy, pr.vx); c.save(); c.translate(pr.x, pr.y); c.rotate(a);
          c.strokeStyle = "rgba(159,232,255,.7)"; c.lineWidth = 2; c.shadowColor = "#9fe8ff"; c.shadowBlur = 12;
          for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-4 - k * 7, 0, 5 + k * 2.5, -1.1, 1.1); c.stroke(); }
          c.fillStyle = "#ffffff"; c.beginPath(); c.arc(2, 0, pr.r - 1, 0, 6.283); c.fill();
          c.fillStyle = "#9fe8ff"; c.beginPath(); c.moveTo(13, 0); c.lineTo(6, -4.5); c.lineTo(6, 4.5); c.closePath(); c.fill(); c.restore();
        },
        virote2(c, pr) {   // virote dorado más grande y con estela
          const a = Math.atan2(pr.vy, pr.vx); c.save(); c.translate(pr.x, pr.y); c.rotate(a);
          const g = c.createLinearGradient(-26, 0, 0, 0); g.addColorStop(0, "rgba(255,211,107,0)"); g.addColorStop(1, "rgba(255,211,107,.6)");
          c.fillStyle = g; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-2, -4); c.lineTo(-2, 4); c.closePath(); c.fill();
          c.strokeStyle = "#fff4cf"; c.lineWidth = 3.2; c.lineCap = "round"; c.shadowColor = "#ffd36b"; c.shadowBlur = 14;
          c.beginPath(); c.moveTo(-10, 0); c.lineTo(9, 0); c.stroke();
          c.fillStyle = "#ffd36b"; c.beginPath(); c.moveTo(15, 0); c.lineTo(7, -5); c.lineTo(7, 5); c.closePath(); c.fill(); c.restore();
        },
      },
      aura(c, p, x, y, s) {   // escudo cargado: hexágono brillante
        if (!p.s.escudoListo) return;
        const cx = x + s / 2, cy = y + s / 2, r = s / 2 + 9 + Math.sin(frame * .25) * 1.5;
        c.strokeStyle = "rgba(159,232,255,.9)"; c.lineWidth = 2.5; c.shadowColor = "#9fe8ff"; c.shadowBlur = 14; c.fillStyle = "rgba(159,232,255,.10)";
        c.beginPath(); for (let i = 0; i < 6; i++) { const an = frame * .02 + i * 1.0472; c.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke(); c.shadowBlur = 0;
        c.fillStyle = "rgba(230,250,255,.9)"; for (let i = 0; i < 6; i++) { const an = frame * .02 + i * 1.0472; adriHex(c, cx + Math.cos(an) * r, cy + Math.sin(an) * r, 2.4 + Math.sin(frame * .2 + i) * .6, an); c.fill(); }
      },
      extra(c, p, x, y, s) {   // guantes tecnológicos + arma en mano + mini escudo
        const f = p.facing > 0 ? 1 : -1, cx = x + s / 2, cy = y + s * .56, bal = p.s.modo === 1;
        // mini escudo en el brazo de atrás
        const sx = cx - f * s * .5, sy = cy;
        c.fillStyle = p.s.escudoListo ? "#bff3ff" : "#c9a43a"; c.shadowColor = p.s.escudoListo ? "#9fe8ff" : "#e6c35c"; c.shadowBlur = p.s.escudoListo ? 10 : 3;
        c.beginPath(); c.moveTo(sx, sy - 7); c.lineTo(sx + 5, sy - 4); c.lineTo(sx + 4, sy + 4); c.lineTo(sx, sy + 8); c.lineTo(sx - 4, sy + 4); c.lineTo(sx - 5, sy - 4); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(sx, sy, 1.8, 0, 6.283); c.fill();
        // guante brillante + arma
        const gx = cx + f * s * .52, gy = cy + Math.sin(frame * .12) * 1.2;
        c.shadowColor = "#9fe8ff"; c.shadowBlur = 8; c.fillStyle = "#7fe0ff"; c.beginPath(); c.arc(gx, gy, 4.5, 0, 6.283); c.fill();
        if (!bal) {   // espada de energía
          c.strokeStyle = "#e9fbff"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + f * 15, gy - 12); c.stroke();
          c.strokeStyle = "#9fe8ff"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + f * 15, gy - 12); c.stroke();
          c.strokeStyle = "#ffd36b"; c.lineWidth = 2; c.beginPath(); c.moveTo(gx + f * 2 - 3, gy - 1); c.lineTo(gx + f * 2 + 3, gy - 5); c.stroke();
        } else {      // ballesta
          c.strokeStyle = "#cfeeff"; c.lineWidth = 2.5; c.lineCap = "round"; c.beginPath(); c.moveTo(gx, gy + 1); c.lineTo(gx + f * 14, gy + 1); c.stroke();
          c.strokeStyle = "#9fe8ff"; c.lineWidth = 2; c.beginPath(); c.moveTo(gx + f * 5, gy - 8); c.quadraticCurveTo(gx + f * 9, gy + 1, gx + f * 5, gy + 10); c.stroke();
          c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(gx + f * 5, gy - 8); c.lineTo(gx + f * 3, gy + 1); c.lineTo(gx + f * 5, gy + 10); c.stroke();
        }
        c.shadowBlur = 0;
      },
    },
  },
});
