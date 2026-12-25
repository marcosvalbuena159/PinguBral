// ═══════════════════════════════════════════════════════
//  SKYE · maga · alcance largo · "la láser" · VUELA
//  css asociado: css/personajes/skye.css
//
//  VUELA (p.vuela, lo lee el motor): sobrevuela rocas, bloques y demás obstáculos del terreno y no se esconde en los
//      arbustos (siempre se la ve). Los límites del mapa y los muros mágicos (Banz, Jexar…) sí la detienen.
//  Pasiva (ataque normal, 300 px): "Láser Ocular" — un rayo muy rápido de sus ojos. Cada 3.er disparo suelta además
//      DOS rayos más desde sus manos, que se cruzan sobre el objetivo.
//  Q  Rayo Sostenido        canaliza 1,4 s un rayo continuo que sigue al rival, pero gira despacio: de cerca basta con
//                           rodearla para que no la alcance. Queda quieta mientras lo lanza (un aturdimiento lo corta).
//  W  Estela Láser          se lanza en un vuelo corto (hacia atrás si el rival está cerca, o de lado) y deja una cortina
//                           de luz entre el punto de partida y el de llegada: 2,5 s en los que quien la cruce recibe daño y se frena.
//  E  Láser de Aniquilación carga 0,9 s (apunta; los últimos 0,3 s el apuntado se bloquea: ahí se puede esquivar) y dispara
//                           un haz enorme que atraviesa TODO el mapa y quema 0,65 s.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const SK_COL = "#ff4d6d", SK_CL = "#ffb3c1", SK_CY = "#5ff0ff", SK_WHITE = "#fff4f6";

const SK_ALT_BASE   = 11;     // altura de vuelo (solo dibujo)
const SK_TRIPLE     = 3;      // cada cuántos disparos salen los rayos de las manos
const SK_MANOS_DMG  = 5;      // daño de cada rayo de mano
const SK_MANOS_SEP  = 6;      // separación (px) entre los rayos de las manos al llegar al objetivo

const SK_Q_T        = 84;     // duración del Rayo Sostenido (1,4 s)
const SK_Q_AVISO    = 12;     // frames de apuntado sin daño
const SK_Q_GIRO     = .016;   // lo que puede girar el rayo por frame (rad): ≈ 55°/s
const SK_Q_TICK     = 6;      // cada cuántos frames hace daño
const SK_Q_ANCHO    = 16;     // cuánto se tolera de distancia al rayo para recibir daño

const SK_W_DIST     = 165;    // distancia del vuelo
const SK_W_T        = 150;    // duración de la cortina (2,5 s)
const SK_W_ANCHO    = 17;
const SK_W_REHIT    = 36;     // la cortina vuelve a dañar cada 0,6 s
const SK_W_LENTO    = .7;     // y deja al rival al 70 % de velocidad…
const SK_W_LENTO_T  = 50;     // …0,8 s

const SK_E_CARGA    = 54;     // carga (0,9 s)
const SK_E_FIJA     = 18;     // los últimos frames de la carga el apuntado queda bloqueado
const SK_E_FUEGO    = 40;     // dura el haz (0,65 s)
const SK_E_GIRO     = .03;    // giro por frame mientras apunta
const SK_E_TICK     = 4;
const SK_E_ANCHO    = 42;     // grosor del haz

// ── utilidades ──────────────────────────────────────────
function skDifAng(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
// hasta dónde llega un rayo (lo cortan las rocas/bloques y los muros mágicos del rival)
function skLargoRayo(p, ang, max) {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let d = 22; d <= max; d += 8) {
    const x = p.cx + c * d, y = p.cy + s * d;
    if (hitW(x - 2, y - 2, 4, 4)) return Math.max(0, d - 8);
    for (const z of zonas) { const m = z.muro; if (m && z.t > 0 && z.dueno !== p && x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h) return d; }
  }
  return max;
}
// mejor dirección de vuelo: prueba la base y desvíos hasta encontrar un destino libre dentro del mapa
function skMejorDir(p, base, dist) {
  for (const libre of [true, false]) for (const off of [0, .5, -.5, 1, -1, 1.57, -1.57, 2.2, -2.2, 3.14]) {     // primero busca un destino que NO caiga sobre una roca
    const a = base + off, nx = p.x + Math.cos(a) * dist, ny = p.y + Math.sin(a) * dist;
    if (nx > 46 && nx < CW - 46 - CS && ny > 46 && ny < CH - 46 - CS && !bloqueaT(p, nx, ny) && !(libre && hitW(nx, ny, CS, CS))) return a;
  }
  return base + Math.PI;
}
// Puede CRUZAR los obstáculos volando, pero no quedarse parada encima de uno: si se detiene sobre una roca, el viento la saca poco a poco
function skSalirObstaculo(p) {
  if (!hitW(p.x, p.y, CS, CS)) return;
  for (let r = 6; r <= 120; r += 6) for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.283, nx = p.x + Math.cos(a) * r, ny = p.y + Math.sin(a) * r;
    if (nx > 44 && nx < CW - 44 - CS && ny > 44 && ny < CH - 44 - CS && !hitW(nx, ny, CS, CS)) { const d = Math.hypot(nx - p.x, ny - p.y) || 1, st = Math.min(5, d); p.x += (nx - p.x) / d * st; p.y += (ny - p.y) / d * st; return; }
  }
}

// ── dibujo ──────────────────────────────────────────────
// ── visuales: lentes, destellos anamórficos, paquetes de energía, chamuscados (solo dibujo; sin Math.random ni cambios de juego) ──
function skH(n) { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }   // ruido determinista 0..1
function skFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: SK_COL, t: "skFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function skBrillo(c, x, y, r, a, col, fl) {      // destello de lente: estrella de 4 puntas + raya horizontal anamórfica
  c.save(); c.globalAlpha = a; c.shadowColor = col || SK_COL; c.shadowBlur = 10; c.fillStyle = "#fff"; c.translate(x, y); c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r * .1, -r * .1, r, 0); c.quadraticCurveTo(r * .1, r * .1, 0, r); c.quadraticCurveTo(-r * .1, r * .1, -r, 0); c.quadraticCurveTo(-r * .1, -r * .1, 0, -r); c.fill();
  c.shadowBlur = 0; const g = c.createLinearGradient(-r * (fl || 2.6), 0, r * (fl || 2.6), 0); g.addColorStop(0, "rgba(95,240,255,0)"); g.addColorStop(.5, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,77,109,0)");
  c.fillStyle = g; c.fillRect(-r * (fl || 2.6), -r * .07, r * (fl || 2.6) * 2, r * .14); c.restore();
}
function skAnillos(c, x, y, r, a, giro, n) {      // anillos de lente dentados que giran
  c.save(); c.translate(x, y); c.rotate(giro); c.globalAlpha = a; c.strokeStyle = SK_CL; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.stroke();
  c.lineWidth = 2; for (let i = 0; i < (n || 8); i++) { const an = i / (n || 8) * 6.283; c.beginPath(); c.arc(0, 0, r + 3, an, an + .2); c.stroke(); } c.restore();
}
function skDestello(p, ang) {      // la mirada se enciende: dos destellos en los ojos y una raya hacia delante
  const x = p.cx, y = p.cy - vueloAlt(p) - 2, nx = -Math.sin(ang), ny = Math.cos(ang);
  skFx(x, y, 8, (c, k, a) => {
    c.save(); c.lineCap = "round"; c.strokeStyle = "#fff"; c.shadowColor = SK_COL; c.shadowBlur = 8; c.globalAlpha = a; c.lineWidth = 2;
    for (const sd of [-1, 1]) { const ox = x + nx * 3 * sd + Math.cos(ang) * 6, oy = y + ny * 3 * sd + Math.sin(ang) * 6; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(ang) * (8 + 14 * k), oy + Math.sin(ang) * (8 + 14 * k)); c.stroke(); skBrillo(c, ox, oy, 5 * (1 - k * .5), a, SK_COL, 1.8); }
    c.restore();
  });
}
function skCruce(x, y) {      // los rayos de las manos se cruzan sobre el objetivo
  skFx(x, y, 14, (c, k, a) => {
    skBrillo(c, x, y, 16 * (1 - k * .4), a, SK_CY, 3);
    c.save(); c.globalAlpha = a; c.strokeStyle = SK_CY; c.shadowColor = SK_CY; c.shadowBlur = 8; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 4 + 20 * k, 0, 6.283); c.stroke();
    c.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + .5, r0 = 6 + 8 * k; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * (r0 + 9), y + Math.sin(an) * (r0 + 9)); c.stroke(); } c.restore();
  });
}
function skChamusco(x, y, r, vida, a0) {      // marca quemada en el suelo con un punto incandescente que se apaga
  skFx(x, y + 8, vida, (c, k, a) => {
    c.save(); c.globalAlpha = a * (a0 || .4); c.fillStyle = "#2a0a18"; c.beginPath(); c.ellipse(x, y, r, r * .45, 0, 0, 6.283); c.fill();
    const g = c.createRadialGradient(x, y, 0, x, y, r * .8); g.addColorStop(0, "rgba(255,160,120," + (a * .8).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,77,109,0)"); c.fillStyle = g; c.globalAlpha = 1; c.beginPath(); c.ellipse(x, y, r * .8, r * .36, 0, 0, 6.283); c.fill(); c.restore();
  });
}
function skImpacto(x, y, ang) {      // el láser da en el blanco: destello, chispas hacia atrás y mancha chamuscada
  skFx(x, y, 10, (c, k, a) => {
    skBrillo(c, x, y, 11 * (1 - k * .5), a, SK_COL, 2.4);
    c.save(); c.lineCap = "round"; c.strokeStyle = SK_CL; c.shadowColor = SK_COL; c.shadowBlur = 6; c.globalAlpha = a; c.lineWidth = 1.8;
    for (let i = 0; i < 5; i++) { const an = ang + Math.PI + (i - 2) * .55, r0 = 4 + 10 * k; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * (r0 + 6), y + Math.sin(an) * (r0 + 6)); c.stroke(); } c.restore();
  });
  skChamusco(x, y, 8, 36, .3);
}
function skFantasma(x, y) {      // estela de luz al volar con la Estela Láser
  skFx(x, y, 12, (c, k, a) => {
    c.save(); c.globalAlpha = a * .6; const g = c.createRadialGradient(x, y, 0, x, y, 20); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(.4, "rgba(95,240,255,.6)"); g.addColorStop(1, "rgba(255,77,109,0)");
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 20 * (1 - k * .4), 14 * (1 - k * .4), 0, 0, 6.283); c.fill(); c.restore();
  });
}
function skPortal(x, y) {      // los extremos de la cortina nacen/mueren con un destello y un anillo
  skFx(x, y, 22, (c, k, a) => {
    skBrillo(c, x, y, 20 * (1 - k * .5), a, SK_CY, 3.2); skAnillos(c, x, y, 6 + 24 * k, a * .9, k * 4, 6);
    c.save(); c.globalAlpha = a; c.strokeStyle = SK_CY; c.shadowColor = SK_CY; c.shadowBlur = 8; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + .3 + k, r0 = 8 + 20 * k; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * (r0 + 8), y + Math.sin(an) * (r0 + 8)); c.stroke(); } c.restore();
  });
}
function skDisparo(x, y, ang) {      // boca del Láser de Aniquilación: estallido de lente, anillos y rayos
  skFx(x, y, 28, (c, k, a) => {
    const e = 1 - Math.pow(1 - k, 2); skBrillo(c, x + Math.cos(ang) * 12, y + Math.sin(ang) * 12, 46 * (1 - k * .4), a, SK_COL, 3);
    c.save(); c.globalAlpha = a; c.strokeStyle = SK_CL; c.shadowColor = SK_COL; c.shadowBlur = 12; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.arc(x, y, 8 + 70 * e, 0, 6.283); c.stroke();
    c.lineWidth = 2; c.strokeStyle = SK_CY; c.beginPath(); c.arc(x, y, 6 + 44 * e, 0, 6.283); c.stroke();
    c.strokeStyle = "#fff"; c.lineCap = "round"; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + .2, r0 = 14 + 40 * e, r1 = r0 + 12 + 14 * skH(i); c.globalAlpha = a * .9; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    c.restore();
  });
}
function skCargaRayo(c, x, y, ang, u) {      // lentes que se alinean y se cierran delante de sus manos mientras apunta (Q y E)
  for (let i = 0; i < 3; i++) { const d = 12 + i * 9, r = (6 + 12 * (1 - u * .4)) * (1 - i * .2); skAnillos(c, x + Math.cos(ang) * d, y + Math.sin(ang) * d, r, .5 + .3 * u, frame * (.08 + i * .03) * (i % 2 ? -1 : 1), 6); }
}
// puntos de luz que recorren el haz hacia fuera
function skPaquetes(c, x1, y1, x2, y2, n, vel, r, col) {
  const dx = x2 - x1, dy = y2 - y1; c.save(); c.fillStyle = col || "#fff"; c.shadowColor = SK_COL; c.shadowBlur = 8;
  for (let i = 0; i < n; i++) { const u = ((frame * vel + i / n) % 1); c.globalAlpha = .9 * (1 - u * .6); c.beginPath(); c.arc(x1 + dx * u, y1 + dy * u, r * (1 - u * .3), 0, 6.283); c.fill(); } c.restore();
}

function skCuerpoRayo(c, x1, y1, x2, y2, w, col, flick) {
  c.lineCap = "round";
  c.shadowColor = col; c.shadowBlur = 16;
  c.strokeStyle = col; c.globalAlpha *= .45; c.lineWidth = w * 1.9 + flick; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.globalAlpha /= .45; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.shadowBlur = 0; c.strokeStyle = SK_WHITE; c.lineWidth = Math.max(1.5, w * .42); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function skChispa(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "#fff"); g.addColorStop(.35, col); g.addColorStop(1, "rgba(255,77,109,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
}
// Q: rayo sostenido
function skDibHaz(c, z) {
  const p = z.dueno, el = z.t0 - z.t, aviso = el < SK_Q_AVISO, fade = Math.min(1, z.t / 6), oy = z.y - vueloAlt(p) + 2;
  const ex = z.x + Math.cos(z.ang) * z.largo, ey = oy + Math.sin(z.ang) * z.largo, fl = Math.sin(frame * 1.7) * 1.4;
  c.save(); c.globalAlpha = fade;
  if (aviso) {                                                         // línea de apuntado
    c.globalAlpha = fade * (.3 + .4 * (el / SK_Q_AVISO)); c.strokeStyle = SK_COL; c.lineWidth = 1.4; c.setLineDash([6, 6]); c.lineDashOffset = -frame;
    c.beginPath(); c.moveTo(z.x, oy); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
  } else {
    skCuerpoRayo(c, z.x, oy, ex, ey, 5 + (z.golpe > 0 ? 2 : 0), SK_COL, fl);
    skChispa(c, ex, ey, 9 + fl + (z.golpe > 0 ? 6 : 0), SK_COL);
    // ondas de calor a los lados del haz, paquetes de luz que lo recorren y llamarada en la punta
    const dx = ex - z.x, dy = ey - oy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.save(); c.strokeStyle = SK_CL; c.lineWidth = 1; c.globalAlpha = fade * .5;
    for (let sd = -1; sd <= 1; sd += 2) { c.beginPath(); for (let i = 0; i <= 18; i++) { const u = i / 18, w = (7 + Math.sin(u * 14 - frame * .4) * 2.2) * sd; const px = z.x + dx * u + nx * w, py = oy + dy * u + ny * w; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    c.restore();
    skPaquetes(c, z.x, oy, ex, ey, Math.max(2, Math.round(L / 40)), .045, 2.2, "#fff");
    c.save(); c.globalAlpha = fade; c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.lineCap = "round"; c.shadowColor = SK_COL; c.shadowBlur = 6;
    for (let i = 0; i < 7; i++) { const an = z.ang + Math.PI + (skH(i + Math.floor(frame / 3)) - .5) * 2.4, r0 = 5, r1 = 8 + 12 * skH(i + 9 + Math.floor(frame / 3)); c.beginPath(); c.moveTo(ex + Math.cos(an) * r0, ey + Math.sin(an) * r0); c.lineTo(ex + Math.cos(an) * r1, ey + Math.sin(an) * r1); c.stroke(); }
    c.restore();
    const gs = c.createRadialGradient(ex, ey + 6, 0, ex, ey + 6, 22); gs.addColorStop(0, "rgba(255,150,130," + (.5 * fade).toFixed(2) + ")"); gs.addColorStop(1, "rgba(255,77,109,0)"); c.fillStyle = gs; c.beginPath(); c.ellipse(ex, ey + 6, 22, 10, 0, 0, 6.283); c.fill();   // el suelo se pone al rojo donde pega
  }
  skCargaRayo(c, z.x, oy, z.ang, aviso ? el / SK_Q_AVISO : 1);
  skChispa(c, z.x + Math.cos(z.ang) * 10, oy + Math.sin(z.ang) * 10, aviso ? 6 + el * .4 : 9, SK_COL);   // foco en sus manos
  skBrillo(c, z.x + Math.cos(z.ang) * 10, oy + Math.sin(z.ang) * 10, aviso ? 4 + el * .3 : 8 + fl, fade, SK_COL, 2);
  c.restore();
}
// W: cortina de luz entre el punto de partida y el de llegada
function skDibEstela(c, z) {
  const L = z.linea, k = Math.min(1, z.t / 22, (z.t0 - z.t) / 5), a = k * (.6 + .25 * Math.sin(frame * .4)) + (z.flash > 0 ? .25 : 0);
  c.save(); c.globalAlpha = Math.min(1, a); c.lineCap = "round"; c.shadowColor = SK_COL; c.shadowBlur = 14;
  c.strokeStyle = SK_COL; c.lineWidth = 6 + (z.flash > 0 ? 3 : 0); c.beginPath(); c.moveTo(L.x1, L.y1); c.lineTo(L.x2, L.y2); c.stroke();
  c.shadowBlur = 0; c.strokeStyle = SK_WHITE; c.lineWidth = 2; c.beginPath(); c.moveTo(L.x1, L.y1); c.lineTo(L.x2, L.y2); c.stroke();
  for (const [px, py] of [[L.x1, L.y1], [L.x2, L.y2]]) {              // emisores en los extremos
    c.save(); c.translate(px, py); c.rotate(frame * .06); c.fillStyle = "#2a0a18"; c.strokeStyle = SK_CL; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(0, -7); c.lineTo(6, 0); c.lineTo(0, 7); c.lineTo(-6, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = SK_COL; c.beginPath(); c.arc(0, 0, 2.4, 0, 6.283); c.fill();
    c.strokeStyle = SK_CY; c.lineWidth = 1; c.globalAlpha = .8; c.beginPath(); c.moveTo(0, -11); c.lineTo(9, 0); c.lineTo(0, 11); c.lineTo(-9, 0); c.closePath(); c.stroke(); c.restore();      // prisma que refracta
  }
  { const dxl = L.x2 - L.x1, dyl = L.y2 - L.y1, LL = Math.hypot(dxl, dyl) || 1, m = Math.floor(LL / 11);   // cortina de aurora: hebras verticales que ondulan y un velo suave
    c.shadowBlur = 0; c.globalAlpha = Math.min(1, a) * .16; c.strokeStyle = SK_CY; c.lineWidth = 26; c.beginPath(); c.moveTo(L.x1, L.y1); c.lineTo(L.x2, L.y2); c.stroke();
    c.lineWidth = 2; c.lineCap = "butt";
    for (let i = 0; i <= m; i++) { const u = i / m, hx = L.x1 + dxl * u, hy = L.y1 + dyl * u, hh = 10 + 14 * (.5 + .5 * Math.sin(frame * .13 + i * 1.7)) * (.6 + .4 * skH(i));
      const gg = c.createLinearGradient(hx, hy, hx, hy - hh); gg.addColorStop(0, "rgba(255,255,255,.85)"); gg.addColorStop(.4, i % 2 ? "rgba(95,240,255,.6)" : "rgba(255,77,109,.6)"); gg.addColorStop(1, "rgba(255,77,109,0)");
      c.globalAlpha = Math.min(1, a); c.strokeStyle = gg; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.sin(frame * .1 + i) * 2, hy - hh); c.stroke(); } }
  const n = Math.hypot(L.x2 - L.x1, L.y2 - L.y1) / 22;                 // chispitas que recorren la cortina
  for (let i = 0; i < n; i++) { const u = ((frame * .03 + i / n) % 1); c.fillStyle = SK_WHITE; c.globalAlpha = Math.min(1, a) * .8; c.beginPath(); c.arc(L.x1 + (L.x2 - L.x1) * u, L.y1 + (L.y2 - L.y1) * u + Math.sin(frame * .3 + i) * 2, 1.6, 0, 6.283); c.fill(); }
  c.restore();
}
// E: carga + haz de aniquilación
function skDibGrande(c, z) {
  const p = z.dueno, el = z.t0 - z.t, oy = z.y - vueloAlt(p) + 2, largo = z.largo, ex = z.x + Math.cos(z.ang) * largo, ey = oy + Math.sin(z.ang) * largo;
  c.save();
  if (el < SK_E_CARGA) {
    const u = el / SK_E_CARGA, fija = el >= SK_E_CARGA - SK_E_FIJA;
    c.globalAlpha = .25 + .5 * u; c.strokeStyle = SK_COL; c.lineWidth = fija ? 3 : 1.4; if (!fija) { c.setLineDash([8, 7]); c.lineDashOffset = -frame * 1.5; }
    c.shadowColor = SK_COL; c.shadowBlur = fija ? 12 : 0; c.beginPath(); c.moveTo(z.x, oy); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
    if (fija) {                                                          // anchura del haz que viene (aviso para esquivar)
      c.globalAlpha = .12 + .1 * Math.sin(frame * .6); c.strokeStyle = SK_COL; c.lineWidth = SK_E_ANCHO; c.beginPath(); c.moveTo(z.x, oy); c.lineTo(ex, ey); c.stroke();
    }
    c.globalAlpha = 1;
    const fx = z.x + Math.cos(z.ang) * 14, fy = oy + Math.sin(z.ang) * 14;   // esfera de energía que se carga delante de ella
    skChispa(c, fx, fy, 8 + 20 * u, SK_COL);
    skCargaRayo(c, z.x, oy, z.ang, u); skAnillos(c, fx, fy, 14 + 18 * (1 - u), .6 + .3 * u, -frame * .1, 10); skBrillo(c, fx, fy, 6 + 14 * u, .9, SK_COL, 2.4);
    if (fija) {                                                          // chevrones de aviso que corren por el borde del haz
      const L2 = Math.hypot(ex - z.x, ey - oy) || 1, ux = (ex - z.x) / L2, uy = (ey - oy) / L2, nx2 = -uy, ny2 = ux;
      c.save(); c.strokeStyle = SK_CL; c.lineWidth = 2; c.globalAlpha = .6 + .3 * Math.sin(frame * .6);
      for (let sd = -1; sd <= 1; sd += 2) { c.beginPath(); c.moveTo(z.x + nx2 * sd * SK_E_ANCHO / 2, oy + ny2 * sd * SK_E_ANCHO / 2); c.lineTo(ex + nx2 * sd * SK_E_ANCHO / 2, ey + ny2 * sd * SK_E_ANCHO / 2); c.stroke(); }
      for (let i = 0; i < 9; i++) { const d = ((frame * 5 + i * 70) % 560), cx2 = z.x + ux * d, cy2 = oy + uy * d; c.beginPath(); c.moveTo(cx2 - ux * 6 + nx2 * 9, cy2 - uy * 6 + ny2 * 9); c.lineTo(cx2 + ux * 4, cy2 + uy * 4); c.lineTo(cx2 - ux * 6 - nx2 * 9, cy2 - uy * 6 - ny2 * 9); c.stroke(); }
      c.restore();
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + frame * .12, r = 40 * (1 - ((frame * .03 + i / 6) % 1)); c.fillStyle = SK_CL; c.globalAlpha = .8; c.beginPath(); c.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, 1.8, 0, 6.283); c.fill(); }
  } else {
    const f = (el - SK_E_CARGA) / SK_E_FUEGO, grosor = SK_E_ANCHO * (f < .12 ? f / .12 : (1 - (f - .12) / .88 * .45)), fl = Math.sin(frame * 1.4) * 2.5;
    c.globalAlpha = Math.min(1, z.t / 8);
    skCuerpoRayo(c, z.x, oy, ex, ey, grosor * .55 + fl, SK_COL, fl * 2);
    { const dx = ex - z.x, dy = ey - oy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, gw = grosor * .5;      // plasma: bordes que serpentean, anillos de choque que avanzan y paquetes de luz
      c.save(); c.lineCap = "round"; c.shadowColor = SK_CY; c.shadowBlur = 8; c.strokeStyle = SK_CY; c.lineWidth = 2; c.globalAlpha *= .8;
      for (let sd = -1; sd <= 1; sd += 2) { c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, w = (gw + Math.sin(u * 40 - frame * .9) * 3.2) * sd; const px = z.x + dx * u + nx * w, py = oy + dy * u + ny * w; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
      c.shadowBlur = 0; c.strokeStyle = "#fff"; c.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) { const d = ((frame * 12 + i * L / 8) % L), cx2 = z.x + dx / L * d, cy2 = oy + dy / L * d; c.globalAlpha *= .9; c.beginPath(); c.moveTo(cx2 + nx * gw * .9, cy2 + ny * gw * .9); c.quadraticCurveTo(cx2 + dx / L * 9, cy2 + dy / L * 9, cx2 - nx * gw * .9, cy2 - ny * gw * .9); c.stroke(); c.globalAlpha /= .9; }
      c.restore(); }
    skChispa(c, z.x + Math.cos(z.ang) * 12, oy + Math.sin(z.ang) * 12, 24 + fl, SK_COL);
    skBrillo(c, z.x + Math.cos(z.ang) * 14, oy + Math.sin(z.ang) * 14, 30 + fl * 2, Math.min(1, z.t / 8), SK_COL, 3);
    if (largo < z.maxLargo - 2) { skChispa(c, ex, ey, 16, SK_COL); skBrillo(c, ex, ey, 18, .9, SK_COL, 2.4); }
  }
  c.restore();
}

registrarPersonaje("skye", {
  nombre:    "Skye",
  categoria: "mago",
  alcance:   "largo",
  color:     SK_COL,
  icono:     "🐧",
  imagen:    "imagenes/skye.png",
  lore:      "La de la mirada más brillante de la colonia. Aprendió a concentrar la luz del sol polar en sus ojos y en sus aletas hasta poder despegar del hielo. Vuela por encima de las rocas, pero con esas alas de luz no hay arbusto donde esconderse: lo que mira, se quema.",

  stats: { vida: 58, resistencia: 36, ataque: 74, magia: 94 },

  arena: {
    hp: 235, spd: 3.4, hat: "#3a0a1c", body: "#1c0610",
    pills: [{ t: "Maga", c: "#c0aaff" }, { t: "Voladora", c: "#5ff0ff" }, { t: "Láser", c: "#ff4d6d" }],
    pasiva: "Vuela: sobrevuela rocas y bloques, pero no puede esconderse en los arbustos. Láser Ocular: su ataque normal es un rayo muy rápido; cada " + SK_TRIPLE + ".º disparo suelta además dos rayos desde las manos, que se cruzan sobre el objetivo (también dañan la base).",

    ataque: {
      tipo: "rango", alcance: 300, cd: 34, dano: 9, vel: 19, r: 3.5, col: SK_COL, proy: "laser", sfx: "zap",
      alGolpear(pr, v) { if (v && v.cx !== undefined) skImpacto(v.cx, v.cy, Math.atan2(pr.vy, pr.vx)); },
      alDisparar(p, e, pr) {                                   // cada 3.er disparo: dos rayos más, de las manos
        skDestello(p, pr.ang);
        if (++p.s.n % SK_TRIPLE !== 0) return;
        // los rayos salen de las dos aletas (separados) y CONVERGEN sobre el punto al que apunta el ojo (rival o base), separados unos píxeles entre sí
        const haciaE = !e.dead && Math.abs(skDifAng(pr.ang, Math.atan2(e.cy - p.cy, e.cx - p.cx))) < .08;
        const dd = haciaE ? dst(p, e) : Math.max(60, distABase(p, baseEnemiga(p)) + 24), ux = Math.cos(pr.ang), uy = Math.sin(pr.ang);
        for (const lado of [-1, 1]) {
          const nx = -uy * lado, ny = ux * lado, sx = p.cx + nx * 9, sy = p.cy + ny * 9;
          const a = Math.atan2(p.cy + uy * dd + ny * SK_MANOS_SEP - sy, p.cx + ux * dd + nx * SK_MANOS_SEP - sx);
          proyectil(p, { x: sx, y: sy, ang: a, vel: 19, rango: pr.rango, dano: SK_MANOS_DMG, r: 3, col: SK_CL, tipo: "laser" }, true);   // true = cuenta como ataque normal (también daña la base)
        }
        p.s.manos = 10; skCruce(p.cx + ux * dd, p.cy + uy * dd);
      },
    },

    iniciar(p) { p.vuela = true; p.vuelaAlt = SK_ALT_BASE; p.s = { n: 0, carga: 0, manos: 0 }; },
    tick(p) {
      const s = p.s; if (s.manos > 0) s.manos--;
      if (!p.dead && !p.jumping && !p.imp && frame - (p._fm || -99) > 18) skSalirObstaculo(p);   // no se queda parada sobre una roca
      p.vuelaAlt += ((SK_ALT_BASE + s.carga * 12) - p.vuelaAlt) * .15;          // se eleva mientras carga el láser
      if (!SIM && frame - (p._fm || -99) < 4 && Math.random() < .35) addPt(p.cx - p.facing * 8, p.cy + 4, SK_CY, 0, 0, 1.8, 14);
    },
    alMorir(p) { p.s.carga = 0; },
    recurso(p) {
      const s = p.s;
      if (s.carga > 0) return { pct: s.carga, txt: "💥 Cargando", col: SK_COL };
      const k = s.n % SK_TRIPLE;
      return { pct: k / SK_TRIPLE, txt: "⚡ " + (k === SK_TRIPLE - 1 ? "Ráfaga lista" : k + "/" + SK_TRIPLE), col: SK_COL };
    },

    skills: [
      { e: "🔴", n: "Rayo Sostenido", cd: 480, rango: 330, dano: 3.4, golpes: 12, col: SK_COL,
        desc: "Canaliza 1,4 s un rayo continuo que sigue al rival, pero gira despacio: de cerca basta con rodearla para librarse. Queda quieta mientras lo lanza (un aturdimiento lo corta). Las rocas lo detienen.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🔴 RAYO!", SK_COL); sfx("zap");
          p.ocupado = SK_Q_T;
          zona({ x: p.cx, y: p.cy, r: sk.rango, t: SK_Q_T, cada: 1, dueno: p, ang: a.ang, largo: sk.rango, dib: skDibHaz,
            alTick(z) {
              const en = enemigoDe(p), el = z.t0 - z.t;
              if (p.dead || p.stun > 0 || p.encanto) { z.t = 0; return; }               // la interrumpen
              z.x = p.cx; z.y = p.cy;
              if (!en.dead && !hidden(en, p)) z.ang += clamp(skDifAng(z.ang, Math.atan2(en.cy - p.cy, en.cx - p.cx)), -SK_Q_GIRO, SK_Q_GIRO);
              p.facing = Math.cos(z.ang) >= 0 ? 1 : -1;
              z.largo = skLargoRayo(p, z.ang, sk.rango);
              if (z.golpe > 0) z.golpe--;
              if (el >= SK_Q_AVISO && el % SK_Q_TICK === 0) for (const t of enemigosDe(p)) if (!t.dead && distSeg(t.cx, t.cy, p.cx, p.cy, p.cx + Math.cos(z.ang) * z.largo, p.cy + Math.sin(z.ang) * z.largo) < SK_Q_ANCHO) {
                if (dmgP(t, sk.dano, p, { dot: true }) > 0) { z.golpe = 4; addPt(t.cx, t.cy, SK_CL, (Math.random() - .5) * 3, (Math.random() - .5) * 3, 2, 14); }
              }
              if (el === SK_Q_AVISO) sfx("thunder");
            },
            alFin(z) { p.ocupado = 0; } });
        } },

      { e: "✨", n: "Estela Láser", cd: 540, rango: SK_W_DIST, dano: 10, golpes: 1, col: SK_CY,
        desc: "Se lanza en un vuelo corto (hacia atrás si el rival está cerca, o de lado) y deja entre el punto de partida y el de llegada una cortina de luz de 2,5 s: quien la cruce recibe daño y se frena.",
        usar(p, e, sk) {
          const a = apuntar(p, e, 300);
          const base = !a.ve ? (p.facing > 0 ? Math.PI : 0) : (a.d < 190 ? a.ang + Math.PI : a.ang + (Math.random() < .5 ? 1.5708 : -1.5708));
          const ang = skMejorDir(p, base, SK_W_DIST), sx = p.cx, sy = p.cy;
          grito(p, "✨ ESTELA!", SK_CY); sfx("dodge"); shk(2, 5); skPortal(sx, sy);
          dash(p, { ang, dist: SK_W_DIST, frames: 12,
            alFrame(pp) { addPt(pp.cx, pp.cy, SK_COL, 0, 0, 2.6, 18); skFantasma(pp.cx, pp.cy - vueloAlt(pp)); },
            alFin(pp) {
              const ex = pp.cx, ey = pp.cy; if (Math.hypot(ex - sx, ey - sy) < 36) return;       // se quedó casi sin moverse: sin cortina
              sfx("zap"); skPortal(ex, ey);
              zona({ x: (sx + ex) / 2, y: (sy + ey) / 2, r: Math.hypot(ex - sx, ey - sy) / 2, t: SK_W_T, cada: 1, dueno: p, linea: { x1: sx, y1: sy, x2: ex, y2: ey }, dib: skDibEstela, cdh: 0,
                alTick(z) {
                  if (z.flash > 0) z.flash--; if (z.cdh > 0) { z.cdh--; return; }
                  for (const en of enemigosDe(p)) if (!en.dead && distSeg(en.cx, en.cy, sx, sy, ex, ey) < SK_W_ANCHO && dmgP(en, sk.dano, p) > 0) {
                    z.cdh = SK_W_REHIT; z.flash = 8; estado(en, "slow", SK_W_LENTO, SK_W_LENTO_T); addFl(en.cx, en.cy - 18, "✨ QUEMADO", SK_CL);
                  }
                } });
            } });
        } },

      { e: "💥", n: "Láser de Aniquilación", cd: 1560, rango: 560, dano: 7, golpes: 10, col: SK_COL,
        desc: "Carga 0,9 s (va apuntando al rival; los últimos 0,3 s el apuntado queda bloqueado: ahí se puede esquivar) y dispara un haz enorme que atraviesa TODO el mapa y quema 0,65 s. Queda quieta mientras carga y dispara.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          if (!a.ve) { grito(p, "¡Sin objetivo!", "#999"); return false; }                // no gasta el enfriamiento
          const T = SK_E_CARGA + SK_E_FUEGO; p.ocupado = T; p.s.carga = .01;
          grito(p, "💥 ANIQUILACIÓN!", SK_COL); sfx("thunder"); shk(3, 10);
          zona({ x: p.cx, y: p.cy, r: sk.rango, t: T, cada: 1, dueno: p, ang: a.ang, largo: sk.rango, maxLargo: sk.rango, dib: skDibGrande,
            alTick(z) {
              const en = enemigoDe(p), el = z.t0 - z.t;
              if (p.dead || p.stun > 0 || p.encanto) { z.t = 0; return; }
              z.x = p.cx; z.y = p.cy;
              if (el < SK_E_CARGA - SK_E_FIJA && !en.dead && !hidden(en, p)) z.ang += clamp(skDifAng(z.ang, Math.atan2(en.cy - p.cy, en.cx - p.cx)), -SK_E_GIRO, SK_E_GIRO);
              p.facing = Math.cos(z.ang) >= 0 ? 1 : -1;
              p.s.carga = el < SK_E_CARGA ? el / SK_E_CARGA : Math.max(.01, 1 - (el - SK_E_CARGA) / SK_E_FUEGO);
              if (el === SK_E_CARGA) { sfx("boom"); shk(10, 26); skDisparo(p.cx, p.cy - vueloAlt(p), z.ang); }
              if (el >= SK_E_CARGA && (el - SK_E_CARGA) % SK_E_TICK === 0) for (const t of enemigosDe(p)) if (!t.dead &&
                  distSeg(t.cx, t.cy, p.cx, p.cy, p.cx + Math.cos(z.ang) * z.largo, p.cy + Math.sin(z.ang) * z.largo) < SK_E_ANCHO / 2 + CS * .35) {
                if (dmgP(t, sk.dano, p, { dot: true }) > 0) for (let i = 0; i < 2; i++) addPt(t.cx, t.cy, i ? SK_WHITE : SK_COL, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3, 18);
              }
            },
            alFin(z) { p.s.carga = 0; p.ocupado = 0; } });
        } },
    ],

    dibujo: {
      ojo: "#ff8aa0",
      proy: {
        laser(c, pr) {                                   // rayo corto y brillante, con núcleo blanco, halo y punta de lente
          const x0 = pr.x - pr.vx * 2.1, y0 = pr.y - pr.vy * 2.1, x1 = pr.x - pr.vx * 4.6, y1 = pr.y - pr.vy * 4.6;
          const g = c.createLinearGradient(pr.x, pr.y, x1, y1); g.addColorStop(0, "rgba(255,77,109,.5)"); g.addColorStop(1, "rgba(255,77,109,0)");
          c.lineCap = "round"; c.strokeStyle = g; c.lineWidth = pr.r * 3.4; c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(x1, y1); c.stroke();
          c.shadowColor = pr.col; c.shadowBlur = 10;
          c.strokeStyle = pr.col; c.lineWidth = pr.r * 1.7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(pr.x, pr.y); c.stroke();
          c.shadowBlur = 0; c.strokeStyle = SK_WHITE; c.lineWidth = pr.r * .6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(pr.x, pr.y); c.stroke();
          c.fillStyle = "#fff"; c.beginPath(); c.arc(pr.x, pr.y, pr.r * .9, 0, 6.283); c.fill();
        },
      },
      suelo(c, p) {                                      // mientras canaliza un láser, un sigilo de lentes gira en el suelo bajo ella
        if (p.dead || !(p.ocupado > 0)) return;
        const t = frame * .05, car = Math.max(.35, p.s.carga || .5), yy = p.cy + CS * .62;
        c.save(); c.globalAlpha = .5 * Math.min(1, p.ocupado / 8); c.strokeStyle = SK_COL; c.shadowColor = SK_COL; c.shadowBlur = 8; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(p.cx, yy, CS * .85, CS * .3, 0, 0, 6.283); c.stroke();
        c.strokeStyle = SK_CY; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const an = t * 2 + i * 1.571; c.beginPath(); c.ellipse(p.cx, yy, CS * (.55 + .25 * car), CS * (.2 + .08 * car), 0, an, an + .7); c.stroke(); }
        c.restore();
      },
      aura(c, p, x, y, s) {                              // alas de luz (detrás del cuerpo): membrana, tres varillas brillantes y puntas que centellean; se abren al cargar
        if (p.dead) return;
        const t = frame, fl = Math.sin(t * .22 + (p.isP1 ? 0 : 1.7)) * .13, car = p.s.carga || 0;
        c.save(); c.shadowColor = SK_CY; c.shadowBlur = 8 + 12 * car;
        for (const sd of [-1, 1]) {
          c.save(); c.scale(sd * (1 + .22 * car), 1);
          c.fillStyle = "rgba(95,240,255," + (.2 + .18 * car).toFixed(2) + ")"; c.strokeStyle = "rgba(95,240,255," + (.75 + .2 * car).toFixed(2) + ")"; c.lineWidth = 1.1;
          c.beginPath(); c.moveTo(8, -1); c.lineTo(22, -12 + fl * 22); c.lineTo(28, -2 + fl * 12); c.lineTo(20, 3); c.lineTo(25, 11); c.lineTo(9, 7); c.closePath(); c.fill(); c.stroke();
          c.globalAlpha = .6; c.beginPath(); c.moveTo(10, 0); c.lineTo(24, -4 + fl * 14); c.moveTo(10, 3); c.lineTo(23, 8); c.stroke();
          c.globalAlpha = .8; c.strokeStyle = "#fff"; c.lineWidth = .8; c.beginPath(); c.moveTo(9, 0); c.lineTo(22, -12 + fl * 22); c.moveTo(9, 2); c.lineTo(28, -2 + fl * 12); c.moveTo(9, 5); c.lineTo(25, 11); c.stroke();
          c.shadowBlur = 0; for (const [tx, ty, ph] of [[22, -12 + fl * 22, 0], [28, -2 + fl * 12, 2], [25, 11, 4]]) { c.globalAlpha = .45 + .45 * Math.sin(t * .2 + ph + sd); c.fillStyle = "#fff"; c.beginPath(); c.arc(tx, ty, 1.5, 0, 6.283); c.fill(); }
          c.restore();
        }
        c.restore();
      },
      sombrero(c, p, x, y, s) {                          // visera con antena y luces: una línea de escáner la recorre y la antena late
        const sc = ((frame * .025) % 1), car = p.s.carga || 0;
        c.save(); c.fillStyle = "#2a0a18"; c.strokeStyle = SK_CL; c.lineWidth = 1; c.shadowColor = SK_COL; c.shadowBlur = 6 + 8 * car;
        c.beginPath(); c.moveTo(-9, -9); c.lineTo(-6, -16); c.lineTo(6, -16); c.lineTo(9, -9); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = SK_COL; c.fillRect(-4.5, -13.5, 3, 2.2); c.fillRect(1.5, -13.5, 3, 2.2);
        c.shadowBlur = 0; c.fillStyle = "#fff"; c.globalAlpha = .75 * (1 - Math.abs(sc - .5) * 1.4); c.fillRect(-7 + sc * 14, -15, 1.2, 5);
        c.globalAlpha = 1; c.strokeStyle = SK_CL; c.beginPath(); c.moveTo(7, -15); c.lineTo(10, -21); c.stroke();
        c.shadowColor = SK_COL; c.shadowBlur = 6; c.fillStyle = SK_COL; c.beginPath(); c.arc(10, -21, 1.8 + .5 * Math.sin(frame * .2), 0, 6.283); c.fill();
        c.globalAlpha = .5 + .4 * Math.sin(frame * .2); c.strokeStyle = SK_CL; c.lineWidth = .8; c.beginPath(); c.arc(10, -21, 3.6 + 2 * ((frame * .03) % 1), 0, 6.283); c.stroke();
        c.restore();
      },
      extra(c, p, x, y, s) {                             // emisores en las aletas (se encienden al disparar) y esfera de carga con anillos
        const on = (p.s.manos || 0) > 0 || p.ocupado > 0, f = p.facing > 0 ? 1 : -1;
        c.save();
        for (const sd of [-1, 1]) {
          const px = sd * 14, py = 5; c.fillStyle = "#2a0a18"; c.strokeStyle = SK_CL; c.lineWidth = 1; c.beginPath(); c.arc(px, py, 3.2, 0, 6.283); c.fill(); c.stroke();
          c.fillStyle = on ? SK_WHITE : SK_COL; c.shadowColor = SK_COL; c.shadowBlur = on ? 10 : 3; c.beginPath(); c.arc(px, py, on ? 2.2 : 1.3, 0, 6.283); c.fill(); c.shadowBlur = 0;
          if (on) { c.strokeStyle = SK_CY; c.globalAlpha = .7; c.lineWidth = 1; c.beginPath(); c.arc(px, py, 4.6 + ((frame * .12) % 1) * 3, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
        }
        if (p.s.carga > 0) { const q = 5 + 8 * Math.min(1, p.s.carga); skChispa(c, f * 14, -2, q, SK_COL); skAnillos(c, f * 14, -2, q * .9 + 3, .7, frame * .15, 6); }
        c.restore();
      },
    },
  },
});
