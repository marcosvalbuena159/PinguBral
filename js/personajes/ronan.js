// ═══════════════════════════════════════════════════════
//  RONAN · tanque · alcance corto · meteoritos        (antes "Chili")
//  css asociado: css/personajes/ronan.css
// ═══════════════════════════════════════════════════════
const METEORITO_T = 36;   // frames que tarda en caer el meteorito (antes 55): más rápido = más difícil de esquivar
const RON_W_DIST  = 340;  // Salto Meteórico: hasta dónde llega (antes el dash era de 200)
const RON_W_FR    = 30;   // frames que dura el salto
const RON_W_ALT   = 120;  // altura del salto (por encima de los muros)
const RON_W_R     = 72;   // radio del impacto al caer

// ¿Puede aterrizar aquí? (dentro del mapa y fuera de muros/rocas)
function ronAterriza(x, y) { const tx = clamp(x - CS / 2, 40, CW - 40 - CS), ty = clamp(y - CS / 2, 40, CH - 40 - CS); return !hitW(tx, ty, CS, CS); }

// ── Diseño propio: lava, rocas incandescentes y meteoritos (nada de aros genéricos) ──
const RON_LAVA = "#ff7a3c", RON_ASCUA = "#ffd27a", RON_ROCA = "#4a2a1e";
function ronFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: RON_LAVA, t: "ronFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; c.shadowColor = "#ff5a2a"; c.shadowBlur = 8; fn(c, 1 - a, a); c.restore(); } }); }
// = explosion() sin el aro genérico: mismo consumo de aleatorios, así la simulación no cambia
function ronBrasas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
function ronLlama(c, x, y, w, h, ph) {   // lengua de fuego
  c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .9 + Math.sin(ph) * 2, y - h * .5, x + Math.sin(ph * 1.3) * w * .5, y - h); c.quadraticCurveTo(x + w * .9 + Math.sin(ph + 2) * 2, y - h * .5, x + w, y); c.closePath(); c.fill();
}
function ronRoca(c, x, y, r, rot) {      // roca irregular
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + i * 1.0472, rr = r * (.72 + .28 * ((i * 7) % 3) / 2); i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
}
function ronGrietas(c, x, y, R, n, ex, al) {   // grietas de lava que parten de un punto (ex = cuánto se han abierto, 0-1)
  c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < n; i++) { const an = i / n * 6.283 + .3, L = R * (.5 + (i % 3) * .22) * ex;
    for (const pass of [0, 1]) { c.strokeStyle = pass ? "rgba(255,200,90," + al + ")" : "rgba(60,20,4," + (.8 * al) + ")"; c.lineWidth = pass ? 1.5 : 4; c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + Math.cos(an + .1) * L * .4, y + Math.sin(an + .1) * L * .4 * .6); c.lineTo(x + Math.cos(an - .1) * L * .75, y + Math.sin(an - .1) * L * .75 * .6); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L * .6); c.stroke(); } }
}
// Mancha de quemado que se queda un rato
function ronMarca(x, y, R) {
  ronFx(x, y, 90, (c, k, a) => { c.fillStyle = "rgba(30,12,4," + (.4 * Math.min(1, a * 2)) + ")"; c.beginPath(); c.ellipse(x, y, R * .8, R * .45, 0, 0, 6.283); c.fill(); ronGrietas(c, x, y, R, 8, 1, .5 * a * (.7 + .3 * Math.sin(frame * .1))); });
}
// Impacto: bola de fuego con lenguas, rocas que salen volando y marca de quemado (radio real R)
function ronImpacto(x, y, R) {
  ronFx(x, y, 30, (c, k, a) => {
    c.fillStyle = "rgba(255,240,170," + (.6 * Math.max(0, 1 - k * 3)) + ")"; c.beginPath(); c.arc(x, y, R * Math.min(1, k * 4 + .2), 0, 6.283); c.fill();
    for (let i = 0; i < 11; i++) { const an = i / 11 * 6.283, d = R * (.15 + .6 * ((i * 5) % 7) / 7) * Math.min(1, k * 3), h = (24 + (i % 4) * 12) * Math.sin(Math.min(1, k * 1.2) * 3.14) * (1 - k * .3);
      c.fillStyle = (i % 3 === 0 ? "rgba(255,230,120," : i % 2 ? "rgba(255,120,30," : "rgba(255,70,10,") + (.9 * a) + ")"; ronLlama(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .6, 6 + (i % 3) * 2, h, frame * .25 + i); }
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + .5, d = R * (.3 + k * .9), up = Math.sin(Math.min(1, k * 1.2) * 3.14) * (22 + (i % 3) * 10); c.fillStyle = "rgba(" + (i % 2 ? "74,42,30," : "255,140,50,") + Math.min(1, a * 2) + ")"; c.strokeStyle = "rgba(255,200,90," + a + ")"; c.lineWidth = 1; ronRoca(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .6 - up, 3.2 + (i % 3), k * (i % 2 ? 7 : -7)); c.fill(); c.stroke(); }
  });
  ronMarca(x, y, R);
}
// Golpe normal: chispas de roca
function ronGolpe(x, y) {
  ronFx(x, y, 10, (c, k, a) => { c.strokeStyle = "rgba(255,210,122," + a + ")"; c.lineWidth = 2; c.lineCap = "round"; for (let i = 0; i < 6; i++) { const an = i * 1.0472 + .3, r0 = 4 + k * 6, r1 = r0 + 6 + (i % 2) * 5; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    c.fillStyle = "rgba(74,42,30," + a + ")"; ronRoca(c, x + k * 10, y - k * 8 + k * k * 14, 3, k * 5); c.fill(); });
}
// Q: antes del estallido se abren grietas de lava al radio real
function ronCarga(p, R, frames) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: RON_LAVA, t: "ronCarga", l: frames, ml: frames, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy + 12; c.save(); c.globalAlpha = 1; c.shadowColor = "#ff5a2a"; c.shadowBlur = 8;
    c.fillStyle = "rgba(255,90,30," + (.08 + .2 * k) + ")"; c.beginPath(); c.ellipse(x, y, R, R * .6, 0, 0, 6.283); c.fill();
    c.strokeStyle = "rgba(255,170,70,.9)"; c.lineWidth = 2; c.setLineDash([9, 6]); c.lineDashOffset = -frame; c.beginPath(); c.ellipse(x, y, R, R * .6, 0, 0, 6.283); c.stroke(); c.setLineDash([]);
    ronGrietas(c, x, y, R, 9, Math.min(1, k * 1.4), .9);
    c.fillStyle = "rgba(255,210,122," + (.9 * a + .1) + ")"; for (let i = 0; i < 6; i++) { const u = (k * 1.6 + i * .16) % 1, an = i * 1.0472; c.beginPath(); c.arc(x + Math.cos(an) * R * .7 * (1 - u * .3), y + Math.sin(an) * R * .42 - u * 26, 2, 0, 6.283); c.fill(); }
    c.restore();
  } });
}
// W: marcador del punto de aterrizaje (radio real del impacto)
function ronAterrizaje(x, y, R, frames) {
  ronFx(x, y, frames, (c, k, a) => {
    c.fillStyle = "rgba(255,90,30," + (.06 + .22 * k) + ")"; c.beginPath(); c.ellipse(x, y, R, R * .6, 0, 0, 6.283); c.fill();
    c.strokeStyle = "rgba(255,170,70,.9)"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, R, R * .6, 0, 0, 6.283); c.stroke();
    c.strokeStyle = "rgba(255,210,122,.9)"; c.lineWidth = 2.4; for (let i = 0; i < 4; i++) { const an = i * 1.5708 + .785, r0 = R * (.3 + .5 * (1 - k)), r1 = r0 + 10; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .6); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .6); c.stroke(); }
  });
}
// W: despegue (grieta en el suelo y chorro de fuego hacia abajo)
function ronDespegue(p) {
  const x = p.cx, y = p.cy + 14;
  ronFx(x, y, 22, (c, k, a) => { ronGrietas(c, x, y, 40, 6, Math.min(1, k * 3), a);
    for (const o of [-6, 6]) { c.fillStyle = "rgba(255,170,60," + (.9 * a) + ")"; ronLlama(c, x + o, y, 5, 26 * a, frame * .4 + o); c.fillStyle = "rgba(255,240,170," + a + ")"; ronLlama(c, x + o, y, 2.4, 16 * a, frame * .5 + o); } });
}
// E: meteorito que cae en diagonal con cola de fuego hasta el punto marcado
function ronMeteoro(x, y, frames) {
  ronFx(x, y, frames, (c, k, a) => {
    const hx = x + a * 90, hy = y - a * 250; c.fillStyle = "rgba(0,0,0," + (.25 * k) + ")"; c.beginPath(); c.ellipse(x, y, 10 + 40 * k, 5 + 20 * k, 0, 0, 6.283); c.fill();
    const dx = x - hx, dy = y - hy, L = Math.hypot(dx, dy) || 1, ux = 90 / 250, ang = Math.atan2(-250, 90);
    const g = c.createLinearGradient(hx, hy, hx + Math.cos(ang) * 110, hy + Math.sin(ang) * 110); g.addColorStop(0, "rgba(255,200,90,.85)"); g.addColorStop(.5, "rgba(255,90,30,.5)"); g.addColorStop(1, "rgba(255,60,10,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(hx + Math.cos(ang + 1.57) * 15, hy + Math.sin(ang + 1.57) * 15); c.lineTo(hx + Math.cos(ang) * 110, hy + Math.sin(ang) * 110); c.lineTo(hx + Math.cos(ang - 1.57) * 15, hy + Math.sin(ang - 1.57) * 15); c.closePath(); c.fill();
    c.fillStyle = "#4a2a1e"; c.strokeStyle = "#ff9a3c"; c.lineWidth = 2; ronRoca(c, hx, hy, 17, frame * .1); c.fill(); c.stroke(); c.fillStyle = "rgba(255,150,50,.8)"; c.beginPath(); c.arc(hx + 3, hy + 2, 6, 0, 6.283); c.fill();
  });
}
// Marcador del meteorito (radio real): círculo de lava que se llena
function ronTeleDib(c, z) {
  const k = 1 - z.t / (z.t0 || z.t || 1), R = z.r; c.globalAlpha = 1; c.shadowColor = "#ff5a2a"; c.shadowBlur = 8;
  c.fillStyle = "rgba(255,90,30," + (.06 + .22 * k) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,170,70,.9)"; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  ronGrietas(c, z.x, z.y, R, 8, Math.min(1, k * 1.3), .6 + .4 * k);
}
// Cráter que ralentiza: borde de lava y burbujas
function ronCraterDib(c, z) {
  const f = Math.min(1, z.t / 30), R = z.r; c.globalAlpha = f; c.shadowColor = "#ff5a2a"; c.shadowBlur = 8;
  const g = c.createRadialGradient(z.x, z.y, 3, z.x, z.y, R); g.addColorStop(0, "rgba(30,10,2,.55)"); g.addColorStop(.7, "rgba(90,30,8,.4)"); g.addColorStop(1, "rgba(255,90,30,.25)"); c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(255,140,50," + (.7 + .2 * Math.sin(frame * .15)) + ")"; c.lineWidth = 2.4; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  c.shadowBlur = 0; for (let i = 0; i < 5; i++) { const u = (frame * .02 + i * .21) % 1, an = i * 1.9; c.fillStyle = "rgba(255,190,80," + (.8 * (1 - u)) + ")"; c.beginPath(); c.arc(z.x + Math.cos(an) * R * .6, z.y + Math.sin(an) * R * .6 * .6 - u * 14, 1.6 + u * 2, 0, 6.283); c.fill(); }
}

registrarPersonaje("ronan", {
  nombre:    "Ronan",
  categoria: "tanque",
  alcance:   "corto",
  color:     "#e8573a",
  icono:     "🐧",
  imagen:    "imagenes/ronan.png",
  lore:      "Domador de meteoritos. Nació bajo una lluvia de estrellas fugaces en las grietas volcánicas del Sur y desde entonces las rocas del cielo le obedecen.",

  stats: { vida: 88, resistencia: 80, ataque: 66, magia: 58 },

  arena: {
    hp: 265, spd: 2.7, hat: "#4a1608", body: "#240a04",
    pills: [{ t: "Tanque", c: "#cc4422" }, { t: "Meteoritos", c: "#883322" }],
    pasiva: "Impacto meteórico: su ataque normal es cuerpo a cuerpo; cada 3.er golpe a un rival suelta un fragmento que hace +60 % de daño.",

    ataque: {
      tipo: "melee", alcance: 56, cd: 42, dano: 11,
      alGolpear(p, e) {
        p.s.golpes = (p.s.golpes || 0) + 1;
        ronGolpe(e.cx, e.cy);
        if (p.s.golpes % 3 === 0) { dmgP(e, 11 * .6, p); ronBrasas(e.cx, e.cy, "#ff7a3c"); ronImpacto(e.cx, e.cy, 34); addFl(e.cx, e.cy - 16, "☄️ FRAGMENTO", "#ff7a3c"); }
      },
    },

    iniciar(p) { p.s = { golpes: 0, vuelo: 0 }; },
    tick(p) {                                      // estela de fuego mientras salta
      if (p.jumping && p.s.vuelo > 0) { p.s.vuelo--; for (let i = 0; i < 2; i++) addPt(p.cx + (Math.random() - .5) * 14, p.cy + 6 + (Math.random() - .5) * 8, i ? "#ff7a3c" : "#ffd27a", (Math.random() - .5) * 1.5, 1 + Math.random(), 4, 22); }
    },

    skills: [
      { e: "💥", n: "Estallido Meteórico", cd: 300, rango: 105, dano: 30, golpes: 1, col: "#ff7a3c",
        desc: "Estalla como un meteorito a su alrededor: daño y empuje.",
        usar(p, e, sk) {
          grito(p, "💥 ESTALLIDO!", "#ff7a3c"); sfx("fire_exp"); ronCarga(p, sk.rango, 16);
          luego(16, () => {
            ronBrasas(p.cx, p.cy, "#ff7a3c"); ronImpacto(p.cx, p.cy, sk.rango); shk(6, 14);
            if (areaDano(p, p.cx, p.cy, sk.rango, sk.dano)) empujar(enemigoDe(p), Math.atan2(enemigoDe(p).cy - p.cy, enemigoDe(p).cx - p.cx), 70, 8);
          }, p);
        } },
      { e: "☄️", n: "Salto Meteórico", cd: 300, rango: RON_W_DIST, dano: 34, golpes: 1, col: "#ffaa44",
        desc: "Se impulsa como un meteoro HACIA DONDE SE ESTÁ MOVIENDO (340 px, mucho más que un dash) y SALTA muros y rocas. Cae con un impacto: daño, empuja y ralentiza. Si no se mueve, salta hacia el rival.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango), mueve = p._mv != null;
          const ang = mueve ? p._mv : a.ang; let dist = sk.rango;
          if (!mueve) dist = Math.min(dist, Math.max(90, a.d));                       // quieto: salta hacia el rival
          else if (!e.dead && !hidden(e, p) && a.d < dist) {                           // ayuda: si avanza hacia el rival (±35°) y lo tiene más cerca que el salto, cae sobre él
            const da = Math.abs(((ang - a.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da < .6) dist = Math.max(70, a.d);
          }
          let tx = 0, ty = 0, ok = false;
          for (let d = dist; d >= 60; d -= 10) { tx = p.cx + Math.cos(ang) * d; ty = p.cy + Math.sin(ang) * d; if (ronAterriza(tx, ty)) { ok = true; break; } }   // el punto más lejano donde pueda caer
          if (!ok) { grito(p, "¡Sin espacio!", "#999"); return false; }
          grito(p, "☄️ SALTO!", sk.col); sfx("hook"); ronDespegue(p); ronAterrizaje(tx, ty, RON_W_R, RON_W_FR); p.s.vuelo = RON_W_FR + 4;
          saltar(p, tx, ty, { frames: RON_W_FR, altura: RON_W_ALT, alAterrizar(pp) {
            ronBrasas(pp.cx, pp.cy, "#ff7a3c"); ronImpacto(pp.cx, pp.cy, RON_W_R); shk(7, 16);
            if (areaDano(p, pp.cx, pp.cy, RON_W_R, sk.dano)) for (const en of enemigosDe(p)) if (!en.dead && enRadio(en, pp.cx, pp.cy, RON_W_R + 6)) {
              empujar(en, Math.atan2(en.cy - pp.cy, en.cx - pp.cx), 55, 7); estado(en, "slow", .7, 60); addFl(en.cx, en.cy - 16, "☄️ IMPACTO", sk.col);
            }
          } });
        } },
      { e: "🌠", n: "Meteorito", cd: 1200, rango: 380, dano: 34, golpes: 1, col: "#e8573a",
        desc: "Invoca un meteorito que cae rápido: daño e inmoviliza. Deja un cráter que ralentiza.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🌠 METEORITO!", "#e8573a"); sfx("bomb");
          const tz = telegrafo(a.tx, a.ty, 75, METEORITO_T, "#e8573a", null, p); ronMeteoro(a.tx, a.ty, METEORITO_T); if (!SIM) tz.dib = ronTeleDib;
          luego(METEORITO_T, () => {
            ronBrasas(a.tx, a.ty, "#ff7a3c"); ronImpacto(a.tx, a.ty, 75); shk(8, 18); sfx("boom");
            if (areaDano(p, a.tx, a.ty, 75, sk.dano)) { inmovilizar(enemigoDe(p), 90); addFl(a.tx, a.ty - 20, "🌠 INMOVILIZADO", "#ff7a3c"); }
            zona({ x: a.tx, y: a.ty, r: 52, t: 120, cada: 20, col: "#e8573a", dueno: p, dib: SIM ? undefined : ronCraterDib,
              alTick(z) { enZona(p, z.x, z.y, z.r).forEach(en => estado(en, "slow", .6, 30)); } });
          }, p);
        } },
    ],

    dibujo: {
      ojo: "#ff5a2a",
      aura(c, p, x, y, s) {   // brasas que suben; aro de lava cuando el próximo golpe suelta fragmento; llamas al saltar
        const st = p.s || {}; c.save(); c.shadowColor = "#ff5a2a"; c.shadowBlur = 6;
        for (let i = 0; i < 4; i++) { const u = (frame * .012 + i * .25) % 1; c.fillStyle = "rgba(255," + (150 + i * 25) + ",60," + (.7 * (1 - u)) + ")"; c.beginPath(); c.arc(Math.sin(i * 2.3 + u * 4) * 13, 14 - u * 34, 1.8 + (1 - u) * 1.2, 0, 6.283); c.fill(); }
        if ((st.golpes || 0) % 3 === 2) { c.strokeStyle = "rgba(255,140,50," + (.55 + .25 * Math.sin(frame * .25)) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 12, 20, 7, 0, 0, 6.283); c.stroke(); }
        if (p.jumping) { c.fillStyle = "rgba(255,170,60,.85)"; for (let i = -1; i <= 1; i++) ronLlama(c, i * 8, 20, 4, 16 + Math.sin(frame * .5 + i) * 4, frame * .4 + i); }
        c.restore();
      },
      mundo(c, p) {   // estela de cometa a lo largo del arco del salto
        const sl = p.salto; if (!sl) return; const k = Math.min(1, sl.t / sl.mt); c.save(); c.shadowColor = "#ff5a2a"; c.shadowBlur = 10;
        for (let i = 1; i <= 9; i++) { const u = Math.max(0, k - i * .035), px = sl.sx + (sl.tx - sl.sx) * u + CS / 2, py = sl.sy + (sl.ty - sl.sy) * u + CS / 2 - Math.sin(u * Math.PI) * sl.h; c.fillStyle = (i % 2 ? "rgba(255,120,40," : "rgba(255,210,122,") + (.5 * (1 - i / 10)) + ")"; c.beginPath(); c.arc(px, py, 11 * (1 - i / 11), 0, 6.283); c.fill(); }
        c.restore();
      },
      cuerpo(c, p, x, y, s) { // roca volcánica con grietas de lava
        const bg = c.createRadialGradient(x + s / 2 - 3, y + s / 2 - 3, 1, x + s / 2, y + s / 2, s * .58); bg.addColorStop(0, "#4a2a1e"); bg.addColorStop(1, "#1c0b06");
        c.fillStyle = bg; c.beginPath(); c.ellipse(x + s / 2, y + s / 2 + 2, s * .54, s * .57, 0, 0, 6.283); c.fill();
        c.shadowColor = "#ff5a2a"; c.shadowBlur = 10; c.strokeStyle = "#ff7a3c99"; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0;
        c.strokeStyle = "rgba(255,122,60," + (.4 + .35 * Math.sin(frame * .1)) + ")"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + s * .15, y + s * .5); c.lineTo(x + s * .3, y + s * .62); c.moveTo(x + s * .85, y + s * .45); c.lineTo(x + s * .7, y + s * .6); c.stroke(); return true;
      },
    },
  },
});
