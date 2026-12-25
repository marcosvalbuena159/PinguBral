// ═══════════════════════════════════════════════════════
//  ZIVEN · soporte · alcance largo · el controlador del tiempo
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
  // reflejos de burbuja, ondas que avanzan muy despacio y motas de arena en cámara lenta
  c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, R * .9, 3.5, 4.3); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.arc(z.x, z.y, R * .9, 0.5, .8); c.stroke();
  c.lineWidth = 1.2; for (let j = 0; j < 2; j++) { const q = ((t * .004 + j * .5) % 1); c.strokeStyle = "rgba(150,240,255," + (.3 * (1 - q)).toFixed(2) + ")"; c.beginPath(); c.arc(z.x, z.y, R * (.15 + .8 * q), 0, 6.283); c.stroke(); }
  c.strokeStyle = "rgba(255,211,107,.6)"; c.lineWidth = 1.4; for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283 - t * .004; c.beginPath(); c.moveTo(z.x + Math.cos(an) * R * .95, z.y + Math.sin(an) * R * .95); c.lineTo(z.x + Math.cos(an) * R, z.y + Math.sin(an) * R); c.stroke(); }
  c.fillStyle = "rgba(255,226,140,.85)"; for (let i = 0; i < 10; i++) { const an = zivH(i) * 6.283 + t * .003 * (i % 2 ? 1 : -1), r = R * (.25 + .6 * zivH(i + 5)), yy = z.y + Math.sin(an) * r + Math.sin(t * .02 + i) * 3, xx = z.x + Math.cos(an) * r; c.beginPath(); c.arc(xx, yy, 1.5, 0, 6.283); c.fill(); c.globalAlpha *= .35; c.fillRect(xx - .6, yy + 2, 1.2, 5); c.globalAlpha /= .35; }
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
  // el tiempo "agrietado": hebras radiales finas, destellos suspendidos, banda brillante en el borde y una insignia de pausa arriba
  c.strokeStyle = "rgba(255,244,205,.45)"; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283 + zivH(i) * .2, r0 = R * (.55 + .2 * zivH(i + 2)), mx = z.x + Math.cos(an) * (r0 + R * .12), my = z.y + Math.sin(an) * (r0 + R * .12) + (zivH(i + 9) - .5) * 6; c.beginPath(); c.moveTo(z.x + Math.cos(an) * r0, z.y + Math.sin(an) * r0); c.lineTo(mx, my); c.lineTo(z.x + Math.cos(an) * R * .95, z.y + Math.sin(an) * R * .95); c.stroke(); }
  for (let i = 0; i < 6; i++) { const an = i * 1.05 + 1.3, r = R * (.35 + .5 * zivH(i + 12)); zivBrillo(c, z.x + Math.cos(an) * r, z.y + Math.sin(an) * r * .9, 2.5 + 2.5 * (.5 + .5 * Math.sin(t * .07 + i * 1.9)), .6 * fin, "#fff"); }
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 5; c.beginPath(); c.arc(z.x, z.y, R - 3, 0, 6.283); c.stroke();
  c.fillStyle = "#fff6d6"; c.strokeStyle = ZIV_ORO; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y - R, 10, 0, 6.283); c.fill(); c.stroke(); c.fillStyle = "#8a5a00"; c.fillRect(z.x - 4, z.y - R - 4.5, 3, 9); c.fillRect(z.x + 1, z.y - R - 4.5, 3, 9);
}
// ── visuales extra: arena que cae, relojes, ecos del pasado (solo dibujo; sin Math.random ni cambios de juego) ──
function zivH(n) { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }   // ruido determinista 0..1
function zivFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: ZIV_CIAN, t: "zivFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function zivBrillo(c, x, y, r, a, col) {
  c.save(); c.globalAlpha = a; c.fillStyle = col || "#fff"; c.shadowColor = ZIV_ORO; c.shadowBlur = 8; c.translate(x, y); c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r * .12, -r * .12, r, 0); c.quadraticCurveTo(r * .12, r * .12, 0, r); c.quadraticCurveTo(-r * .12, r * .12, -r, 0); c.quadraticCurveTo(-r * .12, -r * .12, 0, -r); c.fill(); c.restore();
}
function zivArenaMini(c, x, y, w, h, rot) {      // reloj de arena diminuto
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(-w, -h); c.lineTo(w, -h); c.lineTo(.5, 0); c.lineTo(w, h); c.lineTo(-w, h); c.lineTo(-.5, 0); c.closePath(); c.fill(); c.restore();
}
function zivChevron(c, x, y, ang, r) { c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(-r * .6, -r); c.lineTo(r * .6, 0); c.lineTo(-r * .6, r); c.stroke(); c.restore(); }
// golpe que acierta: tres motas de arena/engranes viajan del rival a Ziven (los segundos robados)
function zivRobo(en, p) {
  if (!en || en.cx === undefined || !p) return;
  const x0 = en.cx, y0 = en.cy;
  zivFx(x0, y0, 20, (c, k, a) => {
    const x1 = p.cx, y1 = p.cy;
    for (let i = 0; i < 3; i++) { const u = Math.max(0, Math.min(1, k * 1.4 - i * .12)), e = u * u * (3 - 2 * u), px = x0 + (x1 - x0) * e + Math.sin(u * 6 + i * 2) * 6 * (1 - u), py = y0 + (y1 - y0) * e - Math.sin(u * 3.14) * 12; if (u <= 0 || u >= 1) continue;
      c.globalAlpha = .9; c.fillStyle = i % 2 ? ZIV_CIAN : ZIV_ORO; c.shadowColor = ZIV_ORO; c.shadowBlur = 6; zivArenaMini(c, px, py, 2.4, 3.2, u * 8 + i); }
  });
}
// cuarto golpe: un reloj dorado se cierra sobre el rival con la manecilla girando hacia atrás y arena cayendo
function zivLento(en) {
  const x = en.cx, y = en.cy;
  zivFx(x, y, 28, (c, k, a) => {
    c.save(); c.globalAlpha = a; c.strokeStyle = ZIV_ORO; c.fillStyle = ZIV_ORO; c.shadowColor = ZIV_ORO; c.shadowBlur = 8; c.lineWidth = 2;
    const R = 30 - 12 * Math.min(1, k * 2); c.beginPath(); c.arc(x, y, R, 0, 6.283); c.stroke();
    c.lineWidth = 1.4; zivReloj(c, x, y, R, -k * 30, 1); c.shadowBlur = 0;
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .4, r = 8 + 20 * zivH(i), yy = y + Math.sin(an) * r * .6 - 10 + k * 34 * (.5 + zivH(i + 3)); c.globalAlpha = a * .9; c.beginPath(); c.arc(x + Math.cos(an) * r, yy, 1.5, 0, 6.283); c.fill(); }
    c.restore();
  });
}
function zivNace(x, y, R) {      // nace la burbuja: onda que se frena y gotas de tiempo que se estiran
  zivFx(x, y, 34, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
    c.save(); c.lineWidth = 3; c.strokeStyle = "#cffaff"; c.shadowColor = ZIV_CIAN; c.shadowBlur = 12; c.globalAlpha = a; c.beginPath(); c.arc(x, y, R * e, 0, 6.283); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = ZIV_ORO; c.globalAlpha = a * .8; c.beginPath(); c.arc(x, y, R * e * .72, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 1.4; c.strokeStyle = ZIV_CIAN; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + k, r0 = R * e * .9, r1 = R * e; c.globalAlpha = a * .7; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    if (k < .35) zivBrillo(c, x, y, 26 * (1 - k * 2.5), 1, "#fff"); c.restore();
  });
}
function zivPara(p) {      // Detener el Tiempo: destello blanco, esfera de reloj que se imprime en el suelo y onda dorada
  const x = p.cx, y = p.cy;
  zivFx(x, y, 44, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.8), 3), R = ZIVEN_E_R * e;
    c.save(); c.globalAlpha = a * .5; const g = c.createRadialGradient(x, y, 4, x, y, R); g.addColorStop(0, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,211,107,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill();
    c.globalAlpha = a; c.lineWidth = 4 * a + 1; c.strokeStyle = "#fff"; c.shadowColor = ZIV_ORO; c.shadowBlur = 14; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.stroke();
    c.lineWidth = 2; c.strokeStyle = ZIV_ORO; c.shadowBlur = 0; c.globalAlpha = a * .9; zivReloj(c, x, y, R * .95, k * 24, 1);
    if (k < .3) zivBrillo(c, x, y, 70 * (1 - k * 3), 1, "#fff"); c.restore();
  });
}
function zivReanuda(x, y, R) {      // el tiempo vuelve a correr: las manecillas giran a toda velocidad y una onda cobra el golpe
  zivFx(x, y, 30, (c, k, a) => {
    const e = 1 - Math.pow(1 - k, 2);
    c.save(); c.lineWidth = 5 * a + 1; c.strokeStyle = "#fff"; c.shadowColor = ZIV_ORO; c.shadowBlur = 14; c.globalAlpha = a; c.beginPath(); c.arc(x, y, R * (.5 + .5 * e), 0, 6.283); c.stroke();
    c.lineWidth = 2.4; c.strokeStyle = ZIV_ORO; c.beginPath(); c.arc(x, y, R * e * .8, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 2; c.globalAlpha = a * .85; zivReloj(c, x, y, R * .5, k * 160, 1);
    for (let i = 0; i < 14; i++) { const an = i / 14 * 6.283, r0 = R * .5 * e, r1 = r0 + 14 + 12 * zivH(i); c.globalAlpha = a * .8; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    zivBrillo(c, x, y, 40 * (1 - k), a, "#fff"); c.restore();
  });
}
// los enemigos dentro del tiempo detenido llevan un reloj quieto bajo los pies
function zivCongelados(c, p) {
  if (p.dead) return;
  const z = zonas.find(q => q.dib === zivDibParada && q.dueno === p && q.t > 0); if (!z) return;
  for (const v of enemigosDe(p)) {
    if (v.dead || Math.hypot(v.cx - z.x, v.cy - z.y) > z.r || hidden(v, p)) continue;
    c.save(); c.translate(v.cx, v.cy + 12); c.scale(1, .38); c.globalAlpha = .75; c.strokeStyle = "#ffe9a0"; c.fillStyle = "rgba(255,233,160,.18)"; c.shadowColor = ZIV_ORO; c.shadowBlur = 8; c.lineWidth = 2.4;
    c.beginPath(); c.arc(0, 0, 25, 0, 6.283); c.fill(); c.stroke(); c.shadowBlur = 0; c.lineWidth = 2; zivReloj(c, 0, 0, 24, 0, 0); c.restore();
    c.save(); for (let i = 0; i < 3; i++) zivBrillo(c, v.cx + Math.cos(i * 2.1 + 1) * 17, v.cy - 8 + Math.sin(i * 2.1 + 1) * 14, 2.6 + (frame * .05 + i) % 1.4, .7, "#fff"); c.restore();
  }
}
// rebobinar: la línea de tiempo se reproduce al revés: fantasmas de su recorrido, chevrones ◀◀ y un reloj gigante girando hacia atrás
function zivFxRebobinar(ox, oy, nx, ny) {
  if (SIM) return;
  effects.push({ x: ox, y: oy, col: ZIV_CIAN, t: "rebobinar", l: 36, ml: 36, dib: (c, ef, a) => {
    const u = 1 - a, dx = nx - ox, dy = ny - oy, L = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
    c.globalAlpha = .6 * a; c.strokeStyle = ZIV_CIAN; c.shadowColor = ZIV_CIAN; c.shadowBlur = 12; c.lineWidth = 2; c.setLineDash([5, 6]); c.lineDashOffset = -frame * 2;
    c.beginPath(); c.moveTo(ox, oy); c.lineTo(nx, ny); c.stroke(); c.setLineDash([]);
    c.lineWidth = 2.4; c.globalAlpha = .85 * a; c.beginPath(); c.arc(ox, oy, 14 + u * 26, 0, 6.283); c.stroke();
    c.beginPath(); c.arc(nx, ny, 40 - u * 28, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = "rgba(47,213,255,.35)"; c.beginPath(); c.arc(ox, oy, 15 * a, 0, 6.283); c.fill();
    for (let i = 0; i <= 5; i++) {   // fantasmas: una ola de reproducción corre del punto actual al pasado
      const f = i / 5, wv = Math.max(0, 1 - Math.abs(u * 1.5 - f) * 3.2), gx = ox + dx * f, gy = oy + dy * f; if (wv <= 0) continue;
      c.globalAlpha = wv * .5; c.fillStyle = i % 2 ? ZIV_CIAN : "#bff6ff"; c.beginPath(); c.ellipse(gx, gy, CS * .38, CS * .5, 0, 0, 6.283); c.fill();
      c.globalAlpha = wv * .6; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(gx + 2, gy - 2, CS * .17, CS * .24, 0, 0, 6.283); c.fill();
    }
    c.strokeStyle = ZIV_ORO; c.lineWidth = 2.4; c.shadowColor = ZIV_ORO; c.shadowBlur = 6;
    for (let i = 0; i < 4; i++) { const f = (u * 1.2 + i / 4) % 1; c.globalAlpha = a * Math.sin(f * 3.14); zivChevron(c, ox + dx * f, oy + dy * f, ang, 7); zivChevron(c, ox + dx * f - Math.cos(ang) * 8, oy + dy * f - Math.sin(ang) * 8, ang, 7); }
    c.shadowBlur = 0; c.globalAlpha = a; c.lineWidth = 1.6; zivReloj(c, nx, ny, 12 + u * 18, -u * 40, 1);
    c.fillStyle = ZIV_ORO; for (let i = 0; i < 8; i++) { const an = i * .78, r = 10 + 14 * zivH(i); c.globalAlpha = a * .9; c.beginPath(); c.arc(nx + Math.cos(an) * r, ny + 10 - u * (20 + 20 * zivH(i + 4)) + Math.sin(an) * 4, 1.6, 0, 6.283); c.fill(); }
    if (u < .25) zivBrillo(c, nx, ny, 30 * (1 - u * 4), 1, "#fff");
  } });
  const n = 9;
  for (let i = 0; i <= n; i++) addPt(ox + (nx - ox) * i / n, oy + (ny - oy) * i / n, i % 2 ? ZIV_CIAN : ZIV_ORO, 0, 0, 2.6, 26);
}

registrarPersonaje("ziven", {
  nombre:    "Ziven",
  categoria: "soporte",
  alcance:   "largo",
  color:     ZIV_CIAN,
  icono:     "⏳",
  imagen:    "imagenes/ziven.png",
  lore:      "Relojero de los glaciares. Dobla los segundos a su favor: los frena, los repite y, cuando hace falta, los detiene del todo.",

  stats: { vida: 66, resistencia: 60, ataque: 42, magia: 90 },

  arena: {
    hp: 235, spd: 3.0, hat: "#0c2a58", body: "#061630",
    pills: [{ t: "Soporte", c: "#2fd5ff" }, { t: "Tiempo", c: "#ffd36b" }, { t: "Largo alcance", c: "#5a8cff" }],
    pasiva: "Segundos Robados: cada golpe acertado recarga todas sus habilidades 0,3 s más rápido; el 4.º golpe ralentiza al rival.",

    ataque: { tipo: "rango", alcance: 290, cd: 36, dano: 10, vel: 12, r: 5, col: "#8cecff", proy: "arena", sfx: "ice",
      alGolpear(pr, en, d) {
        const p = pr.owner; if (!p || !p.s || p.dead) return;
        for (let i = 0; i < 3; i++) if (p.cd[i] > 0) p.cd[i] = Math.max(0, p.cd[i] - ZIVEN_ROBO); zivRobo(en, p);
        p.s.zg = (p.s.zg || 0) + 1;
        if (p.s.zg >= ZIVEN_SLOW_CADA) {
          p.s.zg = 0; estado(en, "slow", ZIVEN_SLOW_F, ZIVEN_SLOW_T);
          addFl(en.cx, en.cy - 18, "⏳ LENTO", ZIV_ORO); zivLento(en);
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
          zivNace(a.tx, a.ty, ZIVEN_Q_R);
          const z0 = zona({ x: a.tx, y: a.ty, r: ZIVEN_Q_R, t: ZIVEN_Q_T, cada: 4, dueno: p, nace: frame, dib: zivDibBurbuja,
            alTick(z) {
              enZona(p, z.x, z.y, z.r).forEach(v => estado(v, "slow", ZIVEN_Q_SLOW, 10));
              if (enRadio(p, z.x, z.y, z.r)) { estado(p, "vel", ZIVEN_Q_VEL, 10); estado(p, "atk", ZIVEN_Q_ATK, 10); }
              for (const pr of projs) if (pr.owner && pr.owner !== p && !pr.muerto && Math.hypot(pr.x - z.x, pr.y - z.y) < z.r + pr.r) { pr.lento = 8; pr.lentoF = ZIVEN_Q_SLOW; }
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
          zivPara(p);
          estado(p, "vel", ZIVEN_E_VEL, ZIVEN_E_T + 40); estado(p, "atk", ZIVEN_E_ATK, ZIVEN_E_T + 40); estado(p, "dmg", ZIVEN_E_DMG, ZIVEN_E_T + 40);
          const z0 = zona({ x: p.cx, y: p.cy, r: ZIVEN_E_R, t: ZIVEN_E_T, cada: 4, dueno: p, sigue: true, nace: frame, dib: zivDibParada,
            alTick(z) {
              enZona(p, z.x, z.y, z.r).forEach(v => { if (!(v.stun > 0)) addFl(v.cx, v.cy - 20, "⏹️ CONGELADO", "#ffe9a0"); aturdir(v, 8); });
              for (const pr of projs) if (pr.owner && pr.owner !== p && !pr.muerto && Math.hypot(pr.x - z.x, pr.y - z.y) < z.r + pr.r) pr.congelado = 8;
            },
            alFin(z) {
              if (p.dead) return;
              zivReanuda(z.x, z.y, z.r); sfx("boom");
              if (areaDano(p, z.x, z.y, z.r, sk.dano)) { shk(4, 8); addFl(enemigoDe(p).cx, enemigoDe(p).cy - 20, "⏩ ¡REANUDA!", "#fff"); }
            } });
          z0.alTick(z0);   // surte efecto desde el primer frame
        } },
    ],

    dibujo: {
      ojo: "#8cecff",
      // el eco: dónde estaría si rebobinara (solo se ve si el rebobinado está listo y él no está oculto en un arbusto)
      mundo(c, p) {
        zivCongelados(c, p);
        if (p.dead || !p.s || !p.s.hist || p.s.hist.length < 6 || p.cd[1] > 0) return;
        if (hidden(p, enemigoDe(p))) return;
        const m = p.s.hist[0]; if (Math.hypot(m.x - p.x, m.y - p.y) < 36) return;
        const x = m.x + CS / 2, y = m.y + CS / 2, t = frame, bx = p.cx, by = p.cy;
        c.save();
        const dx = x - bx, dy = y - by, L = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);      // hilo tenue hacia el eco con chevrones que apuntan a él
        c.globalAlpha = .2; c.strokeStyle = ZIV_CIAN; c.lineWidth = 1.2; c.setLineDash([2, 6]); c.beginPath(); c.moveTo(bx, by); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
        c.strokeStyle = ZIV_ORO; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const f = ((t * .012 + i / 3) % 1); c.globalAlpha = .45 * Math.sin(f * 3.14); zivChevron(c, bx + dx * f, by + dy * f, ang, 4.5); }
        c.globalAlpha = .32 + Math.sin(t * .1) * .08;                                                  // silueta del eco: cuerpo y cabeza, con franjas de interferencia
        c.fillStyle = ZIV_CIAN; c.shadowColor = ZIV_CIAN; c.shadowBlur = 8; c.beginPath(); c.ellipse(x, y, CS * .42, CS * .5, 0, 0, 6.283); c.fill(); c.shadowBlur = 0;
        c.globalAlpha = .4; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x + 2, y - 1, CS * .18, CS * .25, 0, 0, 6.283); c.fill();
        c.globalAlpha = .22; c.fillStyle = "#06306a"; for (let i = 0; i < 5; i++) { const yy = y - CS * .5 + ((i * 7 + t * .35) % (CS)); c.fillRect(x - CS * .45, yy, CS * .9, 1.4); }
        c.globalAlpha = .32 + Math.sin(t * .1) * .08;
        c.strokeStyle = "#fff"; c.lineWidth = 1.2; c.setLineDash([3, 4]); c.lineDashOffset = -t * .3; c.beginPath(); c.arc(x, y, CS * .62, 0, 6.283); c.stroke(); c.setLineDash([]);
        c.strokeStyle = ZIV_ORO; zivReloj(c, x, y - CS * .78, 7, -t * .08, 1);                         // un reloj sobre el eco gira hacia atrás
        c.fillStyle = ZIV_ORO; for (let i = 0; i < 4; i++) { const f = ((t * .012 + i * .25) % 1); c.globalAlpha = .6 * (1 - f); c.beginPath(); c.arc(x + Math.sin(i * 2.7) * 9, y + CS * .45 - f * 26, 1.3, 0, 6.283); c.fill(); }   // arena que sube
        c.restore();
      },
      aura(c, p, x, y, s) {                                // tiempo acelerado: aro de marcas de reloj que gira muy rápido y arcos de desenfoque
        if (p.dead || !p.fx || !(p.fx.vel || p.fx.atk)) return;
        const t = frame * .14;
        c.save(); c.strokeStyle = ZIV_ORO; c.shadowColor = ZIV_ORO; c.shadowBlur = 6; c.lineWidth = 1.6; c.globalAlpha = .6;
        for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + t; c.beginPath(); c.moveTo(Math.cos(an) * 22, Math.sin(an) * 22); c.lineTo(Math.cos(an) * (i % 3 ? 25 : 28), Math.sin(an) * (i % 3 ? 25 : 28)); c.stroke(); }
        c.strokeStyle = ZIV_CIAN; c.globalAlpha = .45; c.lineWidth = 2; for (let j = 0; j < 3; j++) { const an = -t * 1.4 + j * 2.094; c.beginPath(); c.arc(0, 0, 20, an, an + .9); c.stroke(); }
        c.restore();
      },
      suelo(c, p) {                                        // tiempo acelerado: un reloj girando a toda velocidad bajo sus pies
        if (p.dead || !p.fx || !(p.fx.vel || p.fx.atk)) return;
        c.save(); c.translate(p.cx, p.cy + CS * .62); c.scale(1, .36); c.globalAlpha = .45; c.strokeStyle = ZIV_ORO; c.shadowColor = ZIV_ORO; c.shadowBlur = 6; c.lineWidth = 2.4;
        c.beginPath(); c.arc(0, 0, CS * .8, 0, 6.283); c.stroke(); c.shadowBlur = 0; c.lineWidth = 2; zivReloj(c, 0, 0, CS * .78, frame * .5, 1); c.restore();
      },
      sombrero(c, p, x, y, s) {       // reloj de arena sobre el gorro: la arena cae de verdad y brilla cuando el próximo golpe ralentiza
        const cx = x + s / 2, cy = y - s * .1, w = 4.4, h = 5.6, k = Math.min(1, ((p.s && p.s.zg) || 0) / ZIVEN_SLOW_CADA), lista = k >= .75;
        c.save(); if (lista) { c.shadowColor = ZIV_ORO; c.shadowBlur = 6 + 4 * Math.sin(frame * .25); }
        c.fillStyle = "rgba(255,255,255,.85)"; c.strokeStyle = ZIV_ORO; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(cx - w, cy - h); c.lineTo(cx + w, cy - h); c.lineTo(cx + .8, cy); c.lineTo(cx + w, cy + h); c.lineTo(cx - w, cy + h); c.lineTo(cx - .8, cy); c.closePath(); c.fill(); c.stroke();
        c.shadowBlur = 0; c.fillStyle = ZIV_ORO;
        if (k < 1) { const ys = cy - h + (h - 1) * k, wy = w - (w - .8) * ((ys - (cy - h)) / h); c.beginPath(); c.moveTo(cx - wy + .9, ys); c.lineTo(cx + wy - .9, ys); c.lineTo(cx + .8, cy); c.lineTo(cx - .8, cy); c.closePath(); c.fill(); }   // arena que queda arriba
        c.beginPath(); c.moveTo(cx - w + 1.4, cy + h - .8); c.lineTo(cx + w - 1.4, cy + h - .8); c.lineTo(cx, cy + h - 1 - 4 * k); c.closePath(); c.fill();
        if (k < 1) { c.strokeStyle = ZIV_ORO; c.lineWidth = .9; c.setLineDash([1, 1.6]); c.lineDashOffset = -frame * .3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy + h - 1 - 4 * k); c.stroke(); c.setLineDash([]); }                           // hilo de arena
        c.restore();
      },
      extra(c, p, x, y, s) {          // relojito en el pecho; si hay tiempo detenido cerca, sus manecillas se quedan quietas
        const cx = x + s / 2, cy = y + s * .68, parado = zonas.some(z => z.dib === zivDibParada);
        c.fillStyle = "#fff6d6"; c.strokeStyle = ZIV_ORO; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, 4.6, 0, 6.283); c.fill(); c.stroke();
        c.strokeStyle = "#5a3a00"; c.lineWidth = 1; zivReloj(c, cx, cy, 3.6, parado ? 0 : frame * .12, 1);
      },
      proy: {
        arena(c, pr) {                                   // orbe con un reloj de arena girando dentro y una estela de granos que caen
          const sp = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / sp, uy = pr.vy / sp;
          c.save(); c.fillStyle = ZIV_ORO;
          for (let i = 1; i <= 7; i++) { const w = Math.sin(frame * .4 + i * 1.3) * 1.6; c.globalAlpha = (1 - i / 8) * .85; c.beginPath(); c.arc(pr.x - ux * i * 2.6 - uy * w, pr.y - uy * i * 2.6 + ux * w + i * .5, 1.7 * (1 - i / 10), 0, 6.283); c.fill(); }
          c.restore();
          const g = c.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r + 3); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#8cecff"); g.addColorStop(1, "rgba(47,213,255,0)");
          c.fillStyle = g; c.shadowColor = ZIV_CIAN; c.shadowBlur = 10; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 3, 0, 6.283); c.fill(); c.shadowBlur = 0;
          c.fillStyle = "#b8741a"; zivArenaMini(c, pr.x, pr.y, 2.2, 3, frame * .12 + pr.x * .02);
          if (pr.congelado > 0) { c.strokeStyle = "rgba(255,226,140,.9)"; c.lineWidth = 1.4; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 6, 0, 6.283); c.stroke(); c.lineWidth = 1; zivReloj(c, pr.x, pr.y, pr.r + 6, 0, 0); }
        },
      },
    },
  },
});
