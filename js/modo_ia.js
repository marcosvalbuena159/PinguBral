// ═══════════════════════════════════════════════════════════════════
//  MODO 1 vs IA — "El Hexágono"
//  Mapa 4× más grande (2× de ancho y de alto) con cámara que sigue al jugador.
//
//        C1 ─────────── C2          A, B  = torres principales (esquinas opuestas)
//       ╱  ╲           ╱  ╲         C1-C4 = núcleos 💠 (esquinas)
//     A     ╲   O   ╱     B         O     = torre central (se activa si la partida se alarga)
//       ╲    ╱ ╲    ╱    ╱          Lados del hexágono: caminos de arriba y de abajo
//        C3 ─────────── C4          Diagonales: la "X" que se cruza en la torre central
//
//  · Caminos (lados y X): sin niebla y sin drenaje.
//  · Resto del mapa = JUNGLA: niebla (solo ves a tu alrededor), arbustos y rocas, y te quita vida poco a poco.
//  · Núcleos: quien los controla gana +10 % de daño del ataque normal por cada uno.
//  · Torre central: a los 5:00 se activa; gana quien la destruya primero.
//  · La IA (js/ia_bot.js) maneja al rival. Este archivo no sabe nada de personajes: solo del mapa y las reglas.
// ═══════════════════════════════════════════════════════════════════

const HEX = {
  W: 2752, H: 1664,      // 1,6× más largo y ancho que antes (≈10 veces la arena normal)
  A: [408, 832], B: [2344, 832], O: [1376, 832],
  C1: [864, 328], C2: [1888, 328], C3: [864, 1336], C4: [1888, 1336],
  ANCHO: 72,             // ancho de los caminos (dos pingüinos en fila)
  PLAZA: 110,            // radio de las plazas de las torres principales y de la torre central
  NUCLEO_PLAZA: 96,      // radio de la plataforma de cada núcleo
  MARGEN: 240,           // cuánta jungla hay por fuera de los caminos hasta el borde del mapa
  CELDA: 20,
  JUNGLA_DRENA: .012,    // fracción de la vida máxima que quita la jungla por segundo (nunca mata: deja 1 PV)
  FUENTE_R: 150, FUENTE_CURA: .09,   // junto a tu torre principal te curas un 9 % de vida por segundo
  VISION: 230, VISION_BASE: 270, VISION_NUCLEO: 200,   // radios de visión dentro de la niebla
  NUCLEO_R: 84, NUCLEO_T: 150, NUCLEO_BONO: .10, NUCLEO_XP: 45,
  TORRE_ACT: 18000,      // frames hasta que se activa la torre central (5 minutos)
  TORRE_HP: 1300, TORRE_W: 78, TORRE_H: 92,
  RESP_BASE: 300, RESP_NIVEL: 24,
};
const HEX_SEG = [['A', 'C1'], ['C1', 'C2'], ['C2', 'B'], ['A', 'C3'], ['C3', 'C4'], ['C4', 'B'], ['C1', 'C4'], ['C2', 'C3']];
const HEX_DIF_KEY = 'pb_dif';
let HX = null;   // todo lo del mundo de la partida actual (null fuera del modo IA)

// ───────────────────────────────────────────────────────
//  GEOMETRÍA
// ───────────────────────────────────────────────────────
// Contorno jugable: el hexágono de los caminos desplazado hacia afuera `m` píxeles (ajustado al tamaño del mundo)
function hexPoligono(m) {
  const V = [HEX.A, HEX.C1, HEX.C2, HEX.B, HEX.C4, HEX.C3], O = HEX.O, n = V.length, L = [];
  for (let i = 0; i < n; i++) {
    const a = V[i], b = V[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    let nx = dy / l, ny = -dx / l;
    if (((a[0] + b[0]) / 2 - O[0]) * nx + ((a[1] + b[1]) / 2 - O[1]) * ny < 0) { nx = -nx; ny = -ny; }
    L.push({ px: a[0] + nx * m, py: a[1] + ny * m, dx, dy });
  }
  const P = [];
  for (let i = 0; i < n; i++) {
    const l1 = L[(i + n - 1) % n], l2 = L[i], det = l1.dx * l2.dy - l1.dy * l2.dx;
    const t = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / det;
    P.push([clamp(l1.px + t * l1.dx, 26, HEX.W - 26), clamp(l1.py + t * l1.dy, 26, HEX.H - 26)]);
  }
  return P;
}
// ¿el rectángulo cabe entero dentro del hexágono? (el hexágono es convexo: basta mirar las 4 esquinas)
function hexDentro(x, y, w, h) {
  const P = HX.poly, n = P.length, s = HX.sig;
  for (let k = 0; k < 4; k++) {
    const qx = k & 1 ? x + w : x, qy = k & 2 ? y + h : y;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      if (((b[0] - a[0]) * (qy - a[1]) - (b[1] - a[1]) * (qx - a[0])) * s < 0) return false;
    }
  }
  return true;
}
// Distancia (en px) desde un punto hasta la zona abierta (caminos + plazas). Negativo = está dentro de ella.
function hexLibreDe(x, y) {
  let d = 1e9;
  for (const [a, b] of HEX_SEG) { const A = HEX[a], B = HEX[b]; d = Math.min(d, distSeg(x, y, A[0], A[1], B[0], B[1]) - HEX.ANCHO / 2); }
  for (const q of HX.plazas) d = Math.min(d, Math.hypot(x - q.x, y - q.y) - q.r);
  return d;
}
// Malla de 20 px: ¿es jungla? (dentro del mapa y fuera de caminos y plazas)
function hexMalla() {
  const C = HEX.CELDA, nx = Math.ceil(HEX.W / C), ny = Math.ceil(HEX.H / C), jun = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + .5) * C, y = (j + .5) * C;
    jun[j * nx + i] = (hexDentro(x - 1, y - 1, 2, 2) && hexLibreDe(x, y) > 0) ? 1 : 0;
  }
  HX.mx = nx; HX.my = ny; HX.jun = jun;
}
function hexEsJungla(x, y) {
  const C = HEX.CELDA, i = (x / C) | 0, j = (y / C) | 0;
  return i >= 0 && j >= 0 && i < HX.mx && j < HX.my && HX.jun[j * HX.mx + i] === 1;
}

// ───────────────────────────────────────────────────────
//  JUNGLA: rocas, bloques y arbustos (generados con semilla por escenario, simétricos con giro de 180°)
// ───────────────────────────────────────────────────────
function hexGenerar(idEsc) {
  const rng = escRng(7000 + ESC_ORDEN.indexOf(idEsc) * 131), R = (a, b) => a + rng() * (b - a);
  const W = [], B = [], todos = [];
  const choca = (r, gap) => todos.some(o => { const g = (o.t && r.t) ? gap : Math.min(gap, 6); return r.x < o.x + o.w + g && r.x + r.w + g > o.x && r.y < o.y + o.h + g && r.y + r.h + g > o.y; });   // la separación grande es entre obstáculos que bloquean el paso; los arbustos no estorban
  const pts = r => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h], [r.x + r.w / 2, r.y + r.h / 2], [r.x + r.w / 2, r.y], [r.x + r.w / 2, r.y + r.h], [r.x, r.y + r.h / 2], [r.x + r.w, r.y + r.h / 2]];
  const despejado = (r, hasta) => pts(r).every(([x, y]) => hexLibreDe(x, y) >= hasta);
  const espejo = r => ({ x: HEX.W - r.x - r.w, y: HEX.H - r.y - r.h, w: r.w, h: r.h, t: r.t });
  const poner = (r, lista, gap, hasta) => {
    const m = espejo(r);
    for (const q of [r, m]) { if (!hexDentro(q.x - 40, q.y - 40, q.w + 80, q.h + 80) || !despejado(q, hasta) || choca(q, gap)) return false; }
    if (r.x < m.x + m.w + gap && r.x + r.w + gap > m.x && r.y < m.y + m.h + gap && r.y + r.h + gap > m.y) return false;
    lista.push(r, m); todos.push(r, m); return true;
  };
  // arbustos pegados a los caminos (para emboscadas): solo rozan el borde del camino
  for (let n = 0, t = 0; n < 14 && t < 9000; t++) {
    const [sa, sb] = HEX_SEG[Math.floor(rng() * HEX_SEG.length)], A = HEX[sa], Bq = HEX[sb], u = R(.12, .88), lado = rng() < .5 ? 1 : -1;
    const px = A[0] + (Bq[0] - A[0]) * u, py = A[1] + (Bq[1] - A[1]) * u, l = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
    const nx = -(Bq[1] - A[1]) / l * lado, ny = (Bq[0] - A[0]) / l * lado;
    const off = HEX.ANCHO / 2 + 40 + R(0, 16), w = R(80, 120), h = R(56, 80), cx = px + nx * off, cy = py + ny * off;
    const r = { x: cx - w / 2, y: cy - h / 2, w, h };
    if (hexLibreDe(cx, cy) < 18) continue;
    if (poner(r, B, 8, -999)) n++;
  }
  // arbustos dentro de la jungla
  for (let n = 0, t = 0; n < 16 && t < 9000; t++) {
    const w = R(84, 140), h = R(64, 96);
    if (poner({ x: R(50, HEX.W - 50 - w), y: R(50, HEX.H - 50 - h) , w, h }, B, 8, 10)) n++;
  }
  // rocas y bloques (obstáculos) repartidos por la jungla
  for (let n = 0, t = 0; n < 40 && t < 9000; t++) {
    const roca = rng() < .6, vert = rng() < .5;
    let w, h;
    if (roca) { w = R(64, 124); h = R(34, 54); if (vert) [w, h] = [h, w]; } else { w = h = R(50, 74); }
    if (poner({ x: R(50, HEX.W - 50 - w), y: R(50, HEX.H - 50 - h), w, h, t: roca ? 'rock' : 'ice' }, W, 34, 22)) n++;
  }
  // la torre central ocupa un hueco en el centro (no se puede caminar por encima de su base)
  W.push({ x: HEX.O[0] - 28, y: HEX.O[1] - 16, w: 56, h: 56, t: 'torre', oculto: true });
  HX.walls = W; HX.bushes = B;
}

// Construye el mundo completo de la partida
function hexConstruir(idEsc) {
  const poly = hexPoligono(HEX.MARGEN), O = HEX.O, a = poly[0], b = poly[1];
  const sig = ((b[0] - a[0]) * (O[1] - a[1]) - (b[1] - a[1]) * (O[0] - a[0])) >= 0 ? 1 : -1;
  const plazas = [{ x: HEX.A[0], y: HEX.A[1], r: HEX.PLAZA }, { x: HEX.B[0], y: HEX.B[1], r: HEX.PLAZA }, { x: O[0], y: O[1], r: HEX.PLAZA }];
  const nucleos = ['C1', 'C2', 'C3', 'C4'].map((k, i) => ({ id: i + 1, x: HEX[k][0], y: HEX[k][1], owner: 0, v: 0 }));
  nucleos.forEach(n => plazas.push({ x: n.x, y: n.y, r: HEX.NUCLEO_PLAZA }));
  const torre = { x: O[0] - HEX.TORRE_W / 2, y: O[1] - HEX.TORRE_H / 2, w: HEX.TORRE_W, h: HEX.TORRE_H, hp: HEX.TORRE_HP, max: HEX.TORRE_HP, owner: 0, neutral: true, dormida: true, activa: false, hit: 0 };
  HX = { id: idEsc, poly, sig, plazas, nucleos, torre, walls: [], bushes: [], cam: { x: 0, y: 0 }, anuncio: null, dom: null, mm: null, niebla: null };
  hexMalla();
  hexGenerar(idEsc);
  return HX;
}

// ───────────────────────────────────────────────────────
//  REGLAS DEL MODO
// ───────────────────────────────────────────────────────
function hexSpawn(isP1) { return isP1 ? { x: HEX.A[0] + 74 - CS / 2, y: HEX.A[1] - CS / 2 } : { x: HEX.B[0] - 74 - CS / 2, y: HEX.B[1] - CS / 2 }; }
function hexNucleosDe(eq) { let n = 0; for (const c of HX.nucleos) if (c.owner === eq) n++; return n; }

// Niebla: ¿`t` queda oculto (por la niebla de la jungla) para `v`? La visión del equipo viene del campeón, su torre y sus núcleos.
function hexOculto(t, v) {
  if (!hexEsJungla(t.cx, t.cy)) return false;
  const eq = v.isP1 ? 1 : 2, b = eq === 1 ? base1 : base2;
  if (Math.hypot(t.cx - v.cx, t.cy - v.cy) <= HEX.VISION) return false;
  if (Math.hypot(t.cx - (b.x + BW / 2), t.cy - (b.y + BH / 2)) <= HEX.VISION_BASE) return false;
  for (const n of HX.nucleos) if (n.owner === eq && Math.hypot(t.cx - n.x, t.cy - n.y) <= HEX.VISION_NUCLEO) return false;
  return true;
}

// Jugador "local" (el que mira esta pantalla): P1, salvo en el online como invitado (P2). Todo lo que se DIBUJA (cámara, niebla, minimapa) usa este.
function hexYo() { return (MUNDO && MUNDO.humano2 && typeof NET !== 'undefined' && NET.activo && NET.rol === 'guest') ? p2 : p1; }
function hexRival() { return hexYo() === p1 ? p2 : p1; }

function hexAnuncio(txt, sub, col) { HX.anuncio = { txt, sub, col: col || '#ffd166', t: 230 }; }

function hexActivarTorre() {
  const T = HX.torre; T.activa = true; T.dormida = false;
  hexAnuncio('⚡ ¡LA TORRE CENTRAL SE ACTIVÓ!', 'Destrúyela con el ataque normal: gana quien lo logre primero', '#d9b8ff');
  addFx(T.x + T.w / 2, T.y + T.h / 2, '#d9b8ff', 'shockwave'); shk(7, 20); sfx('wave');
}

function hexCapturado(n, jug, perdido) {
  const col = n.owner ? ART_EQUIPO[n.owner - 1] : '#d8c8ff';
  if (!perdido) { ganarXP(jug, HEX.NUCLEO_XP); addFl(n.x, n.y - 44, '💠 ¡Núcleo capturado!', col); addFx(n.x, n.y, col, 'buff_ring'); sfx('wave'); }
  else addFl(n.x, n.y - 44, '💠 Núcleo neutral', '#d8c8ff');
}

function hexTick() {
  const T = HX.torre;
  if (!T.activa && T.hp > 0 && frame >= HEX.TORRE_ACT) hexActivarTorre();
  if (T.hit > 0) T.hit--;
  if (HX.anuncio && --HX.anuncio.t <= 0) HX.anuncio = null;
  // jungla (quita vida, nunca mata) y fuente de curación junto a la torre principal
  for (const p of [p1, p2]) {
    if (p.dead) { p.enJungla = false; continue; }
    const b = p.isP1 ? base1 : base2;
    p.enJungla = hexEsJungla(p.cx, p.cy);
    if (p.enJungla && p.hp > 1) {
      const d = p.maxHp * HEX.JUNGLA_DRENA / 60; p.hp = Math.max(1, p.hp - d); p._jAcc = (p._jAcc || 0) + d;
      if (frame % 50 === 0 && p._jAcc >= .5 && !hexOculto(p, hexYo())) { addFl(p.cx, p.y - 24, '🍃 -' + Math.round(p._jAcc), '#9be15d'); p._jAcc = 0; }
    }
    if (p.hp < p.maxHp && Math.hypot(p.cx - (b.x + BW / 2), p.cy - (b.y + BH / 2)) <= HEX.FUENTE_R) {
      const c = p.maxHp * HEX.FUENTE_CURA / 60; p.hp = Math.min(p.maxHp, p.hp + c); p._fAcc = (p._fAcc || 0) + c;
      if (frame % 50 === 0 && p._fAcc >= .5 && p === hexYo()) { addFl(p.cx, p.y - 24, '💚 +' + Math.round(p._fAcc), '#7dff9a'); p._fAcc = 0; }
    }
  }
  // núcleos: se capturan quedándote dentro del círculo sin que el rival esté también
  for (const n of HX.nucleos) {
    const e1 = !p1.dead && !p1.liquido && Math.hypot(p1.cx - n.x, p1.cy - n.y) <= HEX.NUCLEO_R;
    const e2 = !p2.dead && !p2.liquido && Math.hypot(p2.cx - n.x, p2.cy - n.y) <= HEX.NUCLEO_R;
    n.disputa = e1 && e2;
    if (e1 !== e2) {
      const eq = e1 ? 1 : 2, jug = e1 ? p1 : p2;
      n.v = clamp(n.v + (eq === 1 ? 1 : -1) / HEX.NUCLEO_T, -1, 1);
      if (n.v >= 1 && n.owner !== 1) { n.owner = 1; hexCapturado(n, jug); }
      else if (n.v <= -1 && n.owner !== 2) { n.owner = 2; hexCapturado(n, jug); }
    } else if (!e1 && n.owner === 0 && n.v !== 0) { n.v = Math.abs(n.v) < .01 ? 0 : n.v * .992; }   // captura a medias: se disipa sola
    if (n.owner === 1 && n.v <= 0) { n.owner = 0; hexCapturado(n, null, true); }
    else if (n.owner === 2 && n.v >= 0) { n.owner = 0; hexCapturado(n, null, true); }
  }
}

// ───────────────────────────────────────────────────────
//  ARTE FIJO (se pinta una sola vez por partida)
// ───────────────────────────────────────────────────────
function hexTrazoPoligono(c, P) { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
function hexLienzo(w, h) { const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h); return [cv, cv.getContext('2d')]; }

// Borra (destination-out) o pinta las zonas abiertas con borde suave: caminos y plazas.
function hexAbierto(c, s) {
  c.save(); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [extra, a] of [[44, .2], [28, .28], [14, .42], [0, 1]]) {
    c.strokeStyle = 'rgba(0,0,0,' + a + ')'; c.fillStyle = 'rgba(0,0,0,' + a + ')'; c.lineWidth = HEX.ANCHO + extra;
    c.beginPath(); for (const [p, q] of HEX_SEG) { c.moveTo(HEX[p][0], HEX[p][1]); c.lineTo(HEX[q][0], HEX[q][1]); } c.stroke();
    for (const z of HX.plazas) { c.beginPath(); c.arc(z.x, z.y, z.r + extra * .45, 0, ESC_TAU); c.fill(); }
  }
  c.restore();
}

function hexArteCaminos(c, E, rng) {
  const trazo = (lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); for (const [p, q] of HEX_SEG) { c.moveTo(HEX[p][0], HEX[p][1]); c.lineTo(HEX[q][0], HEX[q][1]); } c.stroke(); };
  trazo(HEX.ANCHO + 12, escAlfa(escOscuro(E.camino, .35), .30)); trazo(HEX.ANCHO, escAlfa(E.camino, .40)); trazo(HEX.ANCHO * .62, escAlfa(escClaro(E.camino, .18), .26));
  // piedritas, bordillo de piedras y grietas
  for (const [p, q] of HEX_SEG) {
    const A = HEX[p], B = HEX[q], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
    for (let i = 0; i < l / 7; i++) {
      const t = rng() * l, o = (rng() - .5) * HEX.ANCHO * .9;
      c.fillStyle = escAlfa(E.roca.a, .38); c.beginPath(); c.ellipse(A[0] + ux * t + nx * o, A[1] + uy * t + ny * o, 1.5 + rng() * 2.2, 1 + rng() * 1.4, rng() * 3, 0, ESC_TAU); c.fill();
    }
    for (let t = 6; t < l - 6; t += 15 + rng() * 6) for (const sg of [-1, 1]) {
      const o = sg * (HEX.ANCHO / 2 - 3 + (rng() - .5) * 4); c.fillStyle = escAlfa(rng() < .5 ? E.roca.a : E.roca.b, .6);
      c.beginPath(); c.ellipse(A[0] + ux * t + nx * o, A[1] + uy * t + ny * o, 3 + rng() * 3, 2 + rng() * 2, Math.atan2(uy, ux), 0, ESC_TAU); c.fill();
    }
  }
}

function hexArtePlazas(c, E, rng) {
  // torres principales
  [[1, HEX.A], [2, HEX.B]].forEach(([eq, P]) => {
    const col = ART_EQUIPO[eq - 1], g = c.createRadialGradient(P[0], P[1], 8, P[0], P[1], HEX.PLAZA);
    g.addColorStop(0, escAlfa(col, .42)); g.addColorStop(.65, escAlfa(col, .2)); g.addColorStop(1, escAlfa(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(P[0], P[1], HEX.PLAZA, 0, ESC_TAU); c.fill();
    c.save(); c.strokeStyle = escAlfa(col, .75); c.lineWidth = 2.6; c.shadowColor = col; c.shadowBlur = 12; c.beginPath(); c.arc(P[0], P[1], HEX.FUENTE_R * .5, 0, ESC_TAU); c.stroke(); c.restore();
    c.strokeStyle = escAlfa(col, .4); c.lineWidth = 1.6; c.setLineDash([6, 7]); c.beginPath(); c.arc(P[0], P[1], HEX.FUENTE_R, 0, ESC_TAU); c.stroke(); c.setLineDash([]);   // radio de la fuente de curación
  });
  // plaza central (la X se cruza aquí)
  const O = HEX.O, g = c.createRadialGradient(O[0], O[1], 10, O[0], O[1], HEX.PLAZA);
  g.addColorStop(0, escAlfa(E.plaza, .66)); g.addColorStop(.7, escAlfa(E.plaza, .4)); g.addColorStop(1, escAlfa(E.plaza, 0));
  c.fillStyle = g; c.beginPath(); c.arc(O[0], O[1], HEX.PLAZA, 0, ESC_TAU); c.fill();
  c.strokeStyle = escAlfa(escClaro(E.plaza, .35), .5); c.lineWidth = 2; c.beginPath(); c.arc(O[0], O[1], 66, 0, ESC_TAU); c.stroke();
  c.lineWidth = 1; c.strokeStyle = escAlfa(escClaro(E.plaza, .4), .32);
  for (let i = 0; i < 16; i++) { const a = i * ESC_TAU / 16; c.beginPath(); c.moveTo(O[0] + Math.cos(a) * 26, O[1] + Math.sin(a) * 26); c.lineTo(O[0] + Math.cos(a) * 64, O[1] + Math.sin(a) * 64); c.stroke(); }
  for (let i = 0; i < 34; i++) { const a = i * ESC_TAU / 34; c.save(); c.translate(O[0] + Math.cos(a) * 92, O[1] + Math.sin(a) * 92); c.rotate(a + 1.5708); c.fillStyle = escAlfa(i % 2 ? E.roca.a : E.roca.b, .78); c.beginPath(); c.roundRect(-7, -4, 14, 8, 2); c.fill(); c.restore(); }
  // plataformas de los núcleos
  for (const n of HX.nucleos) {
    const R = HEX.NUCLEO_PLAZA, g2 = c.createRadialGradient(n.x, n.y, 6, n.x, n.y, R);
    g2.addColorStop(0, escAlfa(E.plaza, .6)); g2.addColorStop(.75, escAlfa(E.plaza, .32)); g2.addColorStop(1, escAlfa(E.plaza, 0));
    c.fillStyle = g2; c.beginPath(); c.arc(n.x, n.y, R, 0, ESC_TAU); c.fill();
    for (let i = 0; i < 22; i++) { const a = i * ESC_TAU / 22; c.save(); c.translate(n.x + Math.cos(a) * (HEX.NUCLEO_R + 4), n.y + Math.sin(a) * (HEX.NUCLEO_R + 4)); c.rotate(a + 1.5708); c.fillStyle = escAlfa(i % 2 ? E.roca.a : E.roca.b, .8); c.beginPath(); c.roundRect(-6, -3.5, 12, 7, 2); c.fill(); c.restore(); }
    c.strokeStyle = escAlfa(escClaro(E.plaza, .4), .4); c.lineWidth = 1.2; c.beginPath(); c.arc(n.x, n.y, HEX.NUCLEO_R * .62, 0, ESC_TAU); c.stroke();
    for (let i = 0; i < 6; i++) { const a = i * ESC_TAU / 6 + .5; c.beginPath(); c.moveTo(n.x + Math.cos(a) * 20, n.y + Math.sin(a) * 20); c.lineTo(n.x + Math.cos(a) * HEX.NUCLEO_R * .6, n.y + Math.sin(a) * HEX.NUCLEO_R * .6); c.stroke(); }
  }
}

// Tinte de jungla + vegetación suelta (solo en la jungla)
function hexArteJungla(c, E, rng) {
  const [tc, t] = hexLienzo(c.canvas.width, c.canvas.height), k = c.canvas.width / HEX.W;
  t.scale(k, k);
  t.fillStyle = escAlfa(escOscuro(E.suelo.b, .42), .44); hexTrazoPoligono(t, HX.poly); t.fill();
  t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'destination-out'; hexAbierto(t, k);
  c.drawImage(tc, 0, 0, c.canvas.width / k, c.canvas.height / k);
  const A = E.arbusto, C = HEX.CELDA;
  for (let n = 0; n < 6000; n++) {   // matas y hojas por el suelo de la jungla
    const x = rng() * HEX.W, y = rng() * HEX.H; if (!hexEsJungla(x, y)) continue;
    const r = 5 + rng() * 9;
    c.fillStyle = escAlfa(rng() < .5 ? A.b : escOscuro(A.b, .3), .34); c.beginPath(); c.ellipse(x + 1, y + 2, r, r * .7, rng() * 3, 0, ESC_TAU); c.fill();
    c.fillStyle = escAlfa(rng() < .6 ? A.a : A.luz, .30); c.beginPath(); c.ellipse(x, y, r * .8, r * .55, rng() * 3, 0, ESC_TAU); c.fill();
  }
}

function hexArteBorde(c, E, rng) {
  const B = E.borde, P = HX.poly, n = P.length, O = HEX.O;
  if (B.tipo === 'copa') {
    const arbol = (x, y, r) => {
      c.fillStyle = E.sombra; c.beginPath(); c.arc(x + 4, y + 6, r, 0, ESC_TAU); c.fill();
      c.fillStyle = B.cols[0]; c.beginPath(); c.arc(x, y, r, 0, ESC_TAU); c.fill();
      c.fillStyle = B.cols[1]; c.beginPath(); c.arc(x - r * .12, y - r * .15, r * .82, 0, ESC_TAU); c.fill();
      c.fillStyle = B.cols[2]; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .5, 0, ESC_TAU); c.fill();
      c.fillStyle = escAlfa(B.luz, .45); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - r * .35 + rng() * r * .5, y - r * .45 + rng() * r * .45, r * .12, 0, ESC_TAU); c.fill(); }
      if (B.nieve) { c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(x - r * .15, y - r * .3, r * .62, r * .38, -.3, 0, ESC_TAU); c.fill(); }
    };
    for (const f of [{ d: 12, r: 19, paso: 21 }, { d: 26, r: 16, paso: 26 }, { d: 42, r: 15, paso: 30 }]) {
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        let nx = dy / l, ny = -dx / l; if (((a[0] + b[0]) / 2 - O[0]) * nx + ((a[1] + b[1]) / 2 - O[1]) * ny < 0) { nx = -nx; ny = -ny; }
        for (let t = -10; t < l + 10; t += f.paso) { const j = (rng() - .5) * 6, o = f.d + (rng() - .5) * 4; arbol(a[0] + dx / l * (t + j) + nx * o, a[1] + dy / l * (t + j) + ny * o, f.r + rng() * 5); }
      }
    }
  } else {   // risco: acantilado irregular
    const lazo = off => { const pts = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); for (let t = 0; t < l; t += 13) pts.push([a[0] + dx * t / l + (rng() - .5) * 8 - Math.sign(a[0] - O[0]) * off * .0, a[1] + dy * t / l + (rng() - .5) * 8]); } return pts; };
    const pts = lazo(0);
    c.save(); c.lineJoin = 'round';
    c.strokeStyle = B.cols[1]; c.lineWidth = 26; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke();
    c.strokeStyle = B.cols[2]; c.lineWidth = 11; c.stroke();
    if (B.rim) { c.strokeStyle = B.rim; c.lineWidth = 2; c.shadowColor = B.rim; c.shadowBlur = 12; c.stroke(); }
    c.restore();
    for (let i = 0; i < 300; i++) { const p = pts[Math.floor(rng() * pts.length)]; c.fillStyle = escAlfa(B.luz, .26 + rng() * .2); c.beginPath(); c.ellipse(p[0] + (rng() - .5) * 26, p[1] + (rng() - .5) * 26, 2 + rng() * 5, 1.5 + rng() * 3.4, rng() * 3, 0, ESC_TAU); c.fill(); }
  }
}

// Capas del mundo: `base` (suelo, caminos, jungla, bordes, rocas) y `sup` (copas de los arbustos, encima de los pingüinos)
function hexArteCapas(E, k, seed) {
  const rng = escRng(seed), [cb, b] = hexLienzo(HEX.W * k, HEX.H * k), [cs, s] = hexLienzo(HEX.W * k, HEX.H * k);
  b.scale(k, k); s.scale(k, k);
  b.fillStyle = escOscuro(E.borde.cols[0], E.borde.tipo === 'copa' ? .15 : 0); b.fillRect(0, 0, HEX.W, HEX.H);
  b.save(); hexTrazoPoligono(b, HX.poly); b.clip();
  arteSuelo(b, E, rng, HEX.W, HEX.H, 7);
  hexArteCaminos(b, E, rng);
  hexArteJungla(b, E, rng);
  hexArtePlazas(b, E, rng);
  b.restore();
  hexArteBorde(b, E, rng);
  // obstáculos y arbustos
  arteArbustosSuelo(b, E);
  for (const W of WALLS) { if (W.oculto) continue; b.save(); b.fillStyle = E.sombra; b.shadowColor = E.sombra; b.shadowBlur = 8; b.beginPath(); b.roundRect(W.x + 6, W.y + 9, W.w, W.h, 12); b.fill(); b.restore(); }
  for (const W of WALLS) { if (W.oculto) continue; if (W.t === 'rock') arteRoca(b, W, E, rng); else arteBloque(b, W, E, rng); }
  arteArbustos(s, E, rng);
  return { base: cb, sup: cs, k };
}

// Niebla: máscara de la jungla (baja resolución, borde suave) + nubecitas que se mueven
function hexNieblaCrear(E) {
  const m = .5, [mk, c] = hexLienzo(HEX.W * m, HEX.H * m);
  c.scale(m, m); c.fillStyle = 'rgba(' + E.bruma + ',.64)'; hexTrazoPoligono(c, HX.poly); c.fill();
  c.fillStyle = 'rgba(8,14,30,.20)'; c.fill();
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; hexAbierto(c, m);
  const [pf, q] = hexLienzo(256, 256), rng = escRng(99);
  for (let i = 0; i < 12; i++) {
    const x = rng() * 256, y = rng() * 256, r = 40 + rng() * 50;
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const g = q.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }
  }
  const [vw, vc] = hexLienzo(VW * .5, VH * .5);   // la niebla es borrosa: la pintamos a media resolución (mucho más barato)
  return { m, mask: mk, puff: pf, view: vw, vctx: vc };
}

// ───────────────────────────────────────────────────────
//  DIBUJO DINÁMICO
// ───────────────────────────────────────────────────────
function hexDibNucleo(c, n, t) {
  const col = n.owner ? ART_EQUIPO[n.owner - 1] : '#d8c8ff', R = HEX.NUCLEO_R, bob = Math.sin(t * .05 + n.id * 1.7) * 3;
  c.save(); c.translate(n.x, n.y);
  c.globalAlpha = .55; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([9, 9]); c.lineDashOffset = -t * .3; c.beginPath(); c.arc(0, 0, R, 0, ESC_TAU); c.stroke(); c.setLineDash([]);
  if (n.v !== 0) { const cp = ART_EQUIPO[n.v > 0 ? 0 : 1]; c.globalAlpha = .95; c.strokeStyle = cp; c.lineWidth = 5; c.shadowColor = cp; c.shadowBlur = 10; c.beginPath(); c.arc(0, 0, R - 7, -Math.PI / 2, -Math.PI / 2 + ESC_TAU * Math.abs(n.v)); c.stroke(); c.shadowBlur = 0; }
  if (n.disputa) { c.globalAlpha = .6 + .4 * Math.sin(t * .4); c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 5, 0, ESC_TAU); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(2, 14, 20, 7, 0, 0, ESC_TAU); c.fill();   // pedestal
  const E = ESCENARIOS[escArena]; c.fillStyle = E.torre.b; c.beginPath(); c.ellipse(0, 10, 19, 8, 0, 0, ESC_TAU); c.fill(); c.fillStyle = E.torre.a; c.beginPath(); c.ellipse(0, 7, 19, 8, 0, 0, ESC_TAU); c.fill();
  c.translate(0, -8 + bob); c.shadowColor = col; c.shadowBlur = 18 + 6 * Math.sin(t * .08);   // cristal
  const w = 13 * (.85 + .15 * Math.cos(t * .03 + n.id)), g = c.createLinearGradient(0, -26, 0, 22); g.addColorStop(0, escClaro(col, .65)); g.addColorStop(.5, col); g.addColorStop(1, escOscuro(col, .35));
  c.fillStyle = g; c.beginPath(); c.moveTo(0, -26); c.lineTo(w, -2); c.lineTo(0, 22); c.lineTo(-w, -2); c.closePath(); c.fill(); c.shadowBlur = 0;
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, -26); c.lineTo(-w, -2); c.lineTo(-w * .3, -2); c.closePath(); c.fill();
  c.restore();
}

function hexDibTorre(c, T, E, t) {
  const cx = T.x + T.w / 2, cy = T.y + T.h / 2, on = T.activa && T.hp > 0, pct = Math.max(0, T.hp / T.max), col = on ? '#d9b8ff' : '#9a95b8', S = 1.45;
  c.save();
  const piedras = (c2, frente) => {   // losas de piedra flotando alrededor de la torre
    for (let i = 0; i < 5; i++) {
      const a = t * (on ? .03 : .012) + i / 5 * ESC_TAU, z = Math.sin(a); if ((z >= 0) !== frente) continue;
      const x = Math.cos(a) * 44, y = -44 + Math.sin(t * .04 + i * 1.3) * 3 + z * 9;
      c2.save(); c2.translate(x, y); c2.rotate(Math.cos(a) * .35); c2.fillStyle = arteHex(E.torre.a, '#000000', frente ? .05 : .3); c2.beginPath(); c2.roundRect(-4, -6, 8, 12, 2); c2.fill();
      c2.fillStyle = escAlfa(col, (on ? .85 : .35)); c2.fillRect(-1, -3, 2, 6); c2.restore();
    }
  };
  arteTorreCristal(c, {
    cx, gy: cy + 30, s: S, esc: E, col, t, pct: T.hp <= 0 ? 0 : Math.max(.02, pct), en: T.hp <= 0 ? 0 : on ? 1 : .38, fase: 0, hit: T.hit,
    antes(c2, i) {
      if (T.hp <= 0) return;
      const p = .5 + .5 * Math.sin(t * .09);
      c2.strokeStyle = escAlfa(col, on ? .35 + .4 * p : .3); c2.lineWidth = 2.4; c2.shadowColor = col; c2.shadowBlur = on ? 12 : 0;
      if (!on) c2.setLineDash([6, 7]); c2.lineDashOffset = -t * .25; c2.beginPath(); c2.ellipse(0, 4, 50, 15.5, 0, 0, ESC_TAU); c2.stroke(); c2.setLineDash([]); c2.shadowBlur = 0;
      piedras(c2, false);
    },
    despues(c2, i) {
      if (T.hp <= 0) return;
      piedras(c2, true);
      if (on) {   // haz de luz, chispas y ondas
        const gl = c2.createLinearGradient(0, i.cy - 120, 0, i.cy); gl.addColorStop(0, 'rgba(217,184,255,0)'); gl.addColorStop(1, 'rgba(217,184,255,' + (.28 + .2 * i.pul).toFixed(2) + ')');
        c2.fillStyle = gl; c2.fillRect(-7, i.cy - 120, 14, 120);
        for (let k = 0; k < 7; k++) { const a = t * .045 + k * .897, r = 32 + 4 * Math.sin(t * .1 + k); c2.fillStyle = 'rgba(245,228,255,.9)'; c2.beginPath(); c2.arc(Math.cos(a) * r, i.cy + Math.sin(a) * r * .32, 1.7, 0, ESC_TAU); c2.fill(); }
        const u = (t * .012) % 1; c2.strokeStyle = 'rgba(217,184,255,' + (.5 * (1 - u)).toFixed(2) + ')'; c2.lineWidth = 1.6; c2.beginPath(); c2.ellipse(0, i.cy + 4, 14 + u * 40, 5 + u * 13, 0, 0, ESC_TAU); c2.stroke();
      } else {   // escudo latente
        c2.strokeStyle = 'rgba(190,180,230,.26)'; c2.lineWidth = 1.6; c2.setLineDash([5, 6]); c2.lineDashOffset = -t * .2; c2.beginPath(); c2.ellipse(0, -48, 38, 54, 0, 0, ESC_TAU); c2.stroke(); c2.setLineDash([]);
      }
    },
  });
  if (T.hp > 0) {   // barra de vida / cuenta atrás
    const bw = 80, bx = cx - bw / 2, bY = cy + 60;
    c.fillStyle = 'rgba(8,6,20,.74)'; c.beginPath(); c.roundRect(bx - 2, bY - 2, bw + 4, 10, 5); c.fill();
    if (on) { const gb = c.createLinearGradient(0, bY, 0, bY + 6); gb.addColorStop(0, '#e4c8ff'); gb.addColorStop(1, '#b070ff'); c.fillStyle = gb; c.beginPath(); c.roundRect(bx, bY, bw * pct, 6, 3); c.fill(); }
    else { const q = clamp(frame / HEX.TORRE_ACT, 0, 1); c.fillStyle = 'rgba(190,180,230,.7)'; c.beginPath(); c.roundRect(bx, bY, bw * q, 6, 3); c.fill(); }
    c.strokeStyle = 'rgba(217,184,255,.3)'; c.lineWidth = 1; c.beginPath(); c.roundRect(bx - 2, bY - 2, bw + 4, 10, 5); c.stroke();
  }
  c.restore();
}

function hexCamara(dur) {
  const C = HX.cam, yo = hexYo(), tx = clamp(yo.cx - VW / 2, 0, CW - VW), ty = clamp(yo.cy - VH / 2, 0, CH - VH);
  if (dur) { C.x = tx; C.y = ty; return; }
  C.x += (tx - C.x) * .14; C.y += (ty - C.y) * .14;
  C.x = Math.round(C.x * escalaCv) / escalaCv; C.y = Math.round(C.y * escalaCv) / escalaCv;
}

function hexDibNiebla(c, E) {
  const F = HX.niebla, v = F.vctx, sc = F.view.width / VW, m = F.m, C = HX.cam;
  v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.globalAlpha = 1; v.clearRect(0, 0, F.view.width, F.view.height);
  v.setTransform(sc, 0, 0, sc, 0, 0);
  v.drawImage(F.mask, C.x * m, C.y * m, VW * m, VH * m, 0, 0, VW, VH);
  v.globalCompositeOperation = 'source-atop'; v.globalAlpha = .30;
  const ox = (frame * .22) % 256, oy = (frame * .1) % 256;
  for (let x = -ox - C.x % 256 - 256; x < VW; x += 256) for (let y = -oy - C.y % 256 - 256; y < VH; y += 256) v.drawImage(F.puff, x, y);
  v.globalAlpha = 1; v.globalCompositeOperation = 'destination-out';
  const hueco = (x, y, r) => {
    const sx = x - C.x, sy = y - C.y; if (sx < -r || sy < -r || sx > VW + r || sy > VH + r) return;
    const g = v.createRadialGradient(sx, sy, r * .5, sx, sy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    v.fillStyle = g; v.beginPath(); v.arc(sx, sy, r, 0, ESC_TAU); v.fill();
  };
  const yo = hexYo(), eqYo = yo.isP1 ? 1 : 2, bYo = yo.isP1 ? base1 : base2;
  hueco(yo.cx, yo.cy, HEX.VISION); hueco(bYo.x + BW / 2, bYo.y + BH / 2, HEX.VISION_BASE);
  for (const n of HX.nucleos) if (n.owner === eqYo) hueco(n.x, n.y, HEX.VISION_NUCLEO);
  v.globalCompositeOperation = 'source-over'; v.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(F.view, 0, 0, VW, VH);
}

// ¿se ve esa posición del mundo? (para no dibujar textos o efectos del rival dentro de la niebla)
function hexVisiblePos(x, y) { return !hexOculto({ cx: x, cy: y }, hexYo()); }

function dibujarIA() {
  if (!capas) hexPrepararCapas();
  const E = ESCENARIOS[escArena], k = capas.k, C = HX.cam;
  hexCamara();
  ctx.setTransform(escalaCv, 0, 0, escalaCv, 0, 0);
  let sx = 0, sy = 0; if (shake.d > 0) { sx = (Math.random() - .5) * shake.x; sy = (Math.random() - .5) * shake.y; shake.d--; shake.x *= .84; shake.y *= .84; }
  ctx.fillStyle = E.borde.cols[0]; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.translate(-C.x + sx, -C.y + sy);
  const srcX = Math.min(C.x * k, capas.base.width - VW * k), srcY = Math.min(C.y * k, capas.base.height - VH * k);
  ctx.drawImage(capas.base, srcX, srcY, VW * k, VH * k, C.x, C.y, VW, VH);
  for (const n of HX.nucleos) hexDibNucleo(ctx, n, frame);
  hexDibTorre(ctx, HX.torre, E, frame);
  arteTorre(ctx, base1, E, frame); arteTorre(ctx, base2, E, frame);
  drawZonas();
  const yo = hexYo(), verRival = !hidden(hexRival(), yo);
  [p1, p2].forEach(p => { const d = p.def.arena.dibujo; if (d && d.mundo && (p === yo || verRival)) d.mundo(ctx, p); });
  drawPts(); drawFx(); drawProjs(); [p1, p2].forEach(p => { if (p === yo || verRival) drawPenguin(p); });
  ctx.drawImage(capas.sup, srcX, srcY, VW * k, VH * k, C.x, C.y, VW, VH);
  ctx.restore();
  hexDibNiebla(ctx, E);
  // luz del escenario y partículas (en pantalla, no en el mundo)
  const L = E.luz, g = ctx.createRadialGradient(VW / 2, VH / 2, VH * .35, VW / 2, VH / 2, VW * .62);
  g.addColorStop(0, 'rgba(' + L.vig + ',0)'); g.addColorStop(1, 'rgba(' + L.vig + ',.42)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(' + L.col + ',' + (L.a * .35).toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH);
  escPartDibujar(ctx, partAmb, E, VW, VH, frame / 60, 1);
  // textos flotantes (los de la niebla no se ven)
  ctx.save(); ctx.translate(-C.x + sx, -C.y + sy);
  for (const f of floats) { if (!hexVisiblePos(f.x, f.y + 10)) continue; const a = Math.min(1, f.l / 40); ctx.globalAlpha = a; ctx.fillStyle = f.col; ctx.font = 'bold 12px "Fredoka One","Trebuchet MS",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = f.col; ctx.shadowBlur = 5; ctx.fillText(f.txt, f.x, f.y); }
  ctx.restore();
  // aviso de jungla: viñeta verde en los bordes
  if (hexYo().enJungla && !hexYo().dead) {
    const gj = ctx.createRadialGradient(VW / 2, VH / 2, VH * .3, VW / 2, VH / 2, VW * .6); gj.addColorStop(0, 'rgba(60,200,80,0)'); gj.addColorStop(1, 'rgba(60,200,80,' + (.16 + .06 * Math.sin(frame * .12)).toFixed(3) + ')'); ctx.fillStyle = gj; ctx.fillRect(0, 0, VW, VH);
  }
  // letrero de bienvenida / anuncios
  if (frame < 260) hexRotulo(ctx, E.icono + ' El Hexágono · ' + E.nombre, 'Captura núcleos 💠 · La jungla 🍃 quita vida · Torre central a los 5:00', E.col, Math.min(1, (260 - frame) / 60, frame / 25 + .01), 156);
  else if (HX.anuncio) hexRotulo(ctx, HX.anuncio.txt, HX.anuncio.sub, HX.anuncio.col, Math.min(1, HX.anuncio.t / 40), 156);
}
function hexRotulo(c, t1, t2, col, a, y) {
  c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.lineJoin = 'round';
  c.font = '26px "Fredoka One","Trebuchet MS",system-ui,sans-serif'; c.lineWidth = 6; c.strokeStyle = 'rgba(20,6,40,.78)'; c.fillStyle = '#fff'; c.strokeText(t1, VW / 2, y); c.fillText(t1, VW / 2, y);
  c.font = 'bold 12px Nunito,sans-serif'; c.lineWidth = 4; c.fillStyle = col; c.strokeText(t2, VW / 2, y + 20); c.fillText(t2, VW / 2, y + 20); c.restore();
}

function hexPrepararCapas() {
  const E = ESCENARIOS[escArena];
  escalaCv = Math.round(escalaIdeal() * 10) / 10;
  canvas.width = Math.round(VW * escalaCv); canvas.height = Math.round(VH * escalaCv);
  const tope = Math.sqrt(7.5e6 / (HEX.W * HEX.H)), k = (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? Math.min(1, tope) : Math.min(1.5, escalaCv, tope);   // limita la memoria de las capas del mapa
  capas = hexArteCapas(E, k, 21 + ESC_ORDEN.indexOf(escArena) * 17);
  HX.niebla = hexNieblaCrear(E);
  partAmb = escPartCrear(E, VW, VH);
  hexMiniFondo();
}

// ───────────────────────────────────────────────────────
//  MINIMAPA Y ELEMENTOS DE PANTALLA
// ───────────────────────────────────────────────────────
function hexMiniFondo() {
  const M = HX.mm; if (!M || !capas) return;
  M.fondo = hexLienzo(M.cv.width, M.cv.height); const f = M.fondo[1]; f.drawImage(capas.base, 0, 0, M.cv.width, M.cv.height);
  f.fillStyle = 'rgba(8,10,28,.25)'; f.fillRect(0, 0, M.cv.width, M.cv.height);
  M.fondo = M.fondo[0];
}
function hexMini() {
  const M = HX.mm; if (!M || !M.fondo) return;
  const c = M.c, w = M.cv.width, h = M.cv.height, sx = w / HEX.W, sy = h / HEX.H;
  c.clearRect(0, 0, w, h); c.drawImage(M.fondo, 0, 0);
  const rombo = (x, y, r, col) => { c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * .8, y); c.lineTo(x, y + r); c.lineTo(x - r * .8, y); c.closePath(); c.fill(); c.stroke(); };
  for (const n of HX.nucleos) rombo(n.x * sx, n.y * sy, 6, n.owner ? ART_EQUIPO[n.owner - 1] : '#d8c8ff');
  const T = HX.torre; c.fillStyle = T.hp <= 0 ? '#555' : T.activa ? '#e0c0ff' : '#9a95b5'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1; c.beginPath(); c.arc(HEX.O[0] * sx, HEX.O[1] * sy, 5.5, 0, ESC_TAU); c.fill(); c.stroke();
  if (T.activa && T.hp > 0) { c.strokeStyle = 'rgba(224,192,255,' + (.4 + .4 * Math.sin(frame * .15)).toFixed(2) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(HEX.O[0] * sx, HEX.O[1] * sy, 9, 0, ESC_TAU); c.stroke(); }
  for (const b of [base1, base2]) { c.fillStyle = b.hp > 0 ? ART_EQUIPO[b.owner - 1] : '#555'; c.strokeStyle = '#fff'; c.lineWidth = 1; c.fillRect((b.x + BW / 2) * sx - 5, (b.y + BH / 2) * sy - 5, 10, 10); c.strokeRect((b.x + BW / 2) * sx - 5, (b.y + BH / 2) * sy - 5, 10, 10); }
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.strokeRect(HX.cam.x * sx, HX.cam.y * sy, VW * sx, VH * sy);
  const punto = (p, col) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.cx * sx, p.cy * sy, 4.2, 0, ESC_TAU); c.fill(); c.stroke(); };
  // el rival NO se dibuja en el minimapa (si no, los arbustos y la niebla no servirían de nada)
  { const yo = hexYo(); if (!yo.dead) punto(yo, ART_EQUIPO[yo.isP1 ? 0 : 1]); }
}

function hexCrearHUD() {
  const inner = document.getElementById('game-inner'), old = document.getElementById('ia-hud'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'ia-hud';
  d.innerHTML = '<canvas id="ia-mm" width="230" height="139"></canvas><div id="ia-torre" class="ia-pill"></div><div id="ia-nuc" class="ia-pill"></div><div id="ia-jungla" class="ia-aviso">🍃 Jungla: pierdes vida poco a poco</div>';
  inner.appendChild(d);
  // paneles de arriba compactos (solo personaje, nivel y pasiva) y las habilidades pasan a una esquinita de abajo
  const gw = document.getElementById('game-wrap'); if (gw) gw.classList.add('ia-modo');
  const sk = document.getElementById(hexYo() === p1 ? 'h1_sk' : 'h2_sk'); if (sk) { sk.classList.add('ia-skills'); d.appendChild(sk); }
  const cv = document.getElementById('ia-mm');
  HX.mm = { cv, c: cv.getContext('2d'), fondo: null };
  HX.dom = { torre: document.getElementById('ia-torre'), nuc: document.getElementById('ia-nuc'), jungla: document.getElementById('ia-jungla'), sbph: document.getElementById('sbph'), _t: '', _n: '', _j: null };
  const cb = document.getElementById('game-cbar'); if (cb) { HX.cbar = cb.innerHTML; cb.innerHTML = '<div class="ctrl"><strong>Mover</strong><span class="k">W</span><span class="k">A</span><span class="k">S</span><span class="k">D</span> <span class="k">↑</span><span class="k">←</span><span class="k">↓</span><span class="k">→</span></div><div class="ctrl"><strong>Habilidades</strong><span class="k">1</span><span class="k">2</span><span class="k">3</span></div><div class="ctrl"><strong>💠 Núcleos</strong><span class="ctrl-base">Quédate dentro del círculo para capturarlos</span></div><div class="ctrl"><strong>ESC</strong><span class="ctrl-esc">Salir</span></div>'; }
}
function hexHud() {
  const D = HX && HX.dom; if (!D) return;
  const mmss = f => { const s = Math.max(0, Math.ceil(f / 60)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); };
  if (D.sbph) { const t = mmss(frame); if (D.sbph.textContent !== t) D.sbph.textContent = t; }
  const T = HX.torre, tt = T.hp <= 0 ? '🗼 Torre central destruida' : T.activa ? '🗼 ¡ACTIVA! ' + Math.ceil(T.hp) + ' PV' : '🗼 Torre central en ' + mmss(HEX.TORRE_ACT - frame);
  if (D._t !== tt) { D._t = tt; D.torre.textContent = tt; D.torre.classList.toggle('on', T.activa && T.hp > 0); }
  const yoH = hexYo(), n1 = hexNucleosDe(1), n2 = hexNucleosDe(2), nh = '<span class="rm">' + HX.nucleos.map(n => '<i class="o' + n.owner + '"></i>').join('') + '</span> <b style="color:' + ART_EQUIPO[0] + '">' + n1 + '</b> – <b style="color:' + ART_EQUIPO[1] + '">' + n2 + '</b> · +' + Math.round((yoH.isP1 ? n1 : n2) * HEX.NUCLEO_BONO * 100) + '% daño';
  if (D._n !== nh) { D._n = nh; D.nuc.innerHTML = nh; }
  const j = !!(yoH.enJungla && !yoH.dead); if (D._j !== j) { D._j = j; D.jungla.classList.toggle('on', j); }
  if (frame % 5 === 0) hexMini();
}

// ───────────────────────────────────────────────────────
//  ARRANQUE Y SALIDA DEL MODO
// ───────────────────────────────────────────────────────
function iaDificultad() { try { const d = localStorage.getItem(HEX_DIF_KEY); if (IA_DIFS[d]) return d; } catch (e) {} return 'normal'; }
function iaDifFijar(d) { try { localStorage.setItem(HEX_DIF_KEY, d); } catch (e) {} }

// Deja la partida lista (sin tocar la pantalla). La usan startIA() y las simulaciones de prueba.
// opts: { dif1, dif2, ia1 (ambos campeones los maneja la IA: solo pruebas), humano2 (ONLINE: el P2 lo maneja una persona, sin IA) }
function prepararPartidaIA(k1, k2, opts) {
  opts = opts || {};
  keys = {}; particles = []; projs = []; effects = []; floats = []; zonas = []; agenda = []; frame = 0; ultimoResultado = null;
  shake = { x: 0, y: 0, d: 0 }; stats = { p1: { dmg: 0, kills: 0, deaths: 0 }, p2: { dmg: 0, kills: 0, deaths: 0 } };
  _ataque = false; bgT = [];
  escArena = (typeof escForzar === 'string' && ESCENARIOS[escForzar]) ? escForzar : escResolver(escSeleccion());
  CW = HEX.W; CH = HEX.H;
  hexConstruir(escArena);
  WALLS = HX.walls; BUSHES = HX.bushes;
  MUNDO = {
    dentro: hexDentro, oculto: hexOculto, spawn: hexSpawn, ia1: !!opts.ia1, humano2: !!opts.humano2,
    resp: t => HEX.RESP_BASE + HEX.RESP_NIVEL * (t.lvl - 1),
    estructuras: l => { if (HX.torre.activa && HX.torre.hp > 0) l.push(HX.torre); },
    bonoBasico: p => 1 + HEX.NUCLEO_BONO * hexNucleosDe(p.isP1 ? 1 : 2),
    pre: opts.humano2 ? null : () => iaTurno(), tick: hexTick, hud: hexHud,
  };
  p1 = mkP(k1, true); p2 = mkP(k2, false);
  base1 = { x: HEX.A[0] - BW / 2, y: HEX.A[1] - BH / 2, hp: BHP, max: BHP, owner: 1, hit: 0 };
  base2 = { x: HEX.B[0] - BW / 2, y: HEX.B[1] - BH / 2, hp: BHP, max: BHP, owner: 2, hit: 0 };
  capas = null; partAmb = null;
  if (opts.humano2) IA.bots = []; else iaIniciar(opts);   // online: sin bots (ni malla de navegación)
  hexCamara(true);
}

function startIA() {
  if (!p1k) p1k = Object.keys(PERSONAJES)[0]; if (!p2k) p2k = Object.keys(PERSONAJES)[1] || p1k;
  SIM = false;
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('game-wrap').classList.remove('hidden');
  document.getElementById('ro').classList.add('hidden');
  if (!canvas) { canvas = document.getElementById('cv'); ctx = canvas.getContext('2d'); }
  if (animId) cancelAnimationFrame(animId);
  if (MUNDO) salirMundoIA(true);
  prepararPartidaIA(p1k, p2k, { dif2: iaDificultad() });
  buildHUD(); buildTouch(); hexCrearHUD(); updHUD();
  _ult = 0; _acc = 0; running = true; animId = requestAnimationFrame(bucle);
}

// Vuelve a la arena normal (860×520): se llama al salir o al empezar otra partida
function salirMundoIA(mantener) {
  if (typeof svSalir === 'function') svSalir();      // Supervivencia (js/supervivencia.js): quita su HUD y la horda
  const cb = document.getElementById('game-cbar'); if (cb && HX && HX.cbar) cb.innerHTML = HX.cbar;
  const h = document.getElementById('ia-hud'); if (h) h.remove();
  const gw = document.getElementById('game-wrap'); if (gw) gw.classList.remove('ia-modo');
  MUNDO = null; HX = null; CW = VW; CH = VH; capas = null; partAmb = null; WALLS = []; BUSHES = [];
  if (!mantener) { try { aplicarMapa('cosecha'); } catch (e) {} }
}

// ───────────────────────────────────────────────────────
//  SELECCIÓN DE PERSONAJES (solo cambia los textos y muestra la dificultad cuando el modo es 1 vs IA)
// ───────────────────────────────────────────────────────
const IA_DIF_COL = { facil: '#7be07b', normal: '#ffd166', dificil: '#ff6b5a' };
function iaPrepararSeleccion(on) {
  const q = id => document.getElementById(id), box = q('cs-difbox');
  const t2 = q('cs-t2'), l2 = q('cs-l2'), hint = q('cs-hint');
  if (t2) t2.textContent = on ? '🤖 Rival (IA)' : 'Jugador 2';
  if (l2) l2.textContent = on ? '🤖 Rival (IA)' : 'Jugador 2';
  if (hint) hint.textContent = on ? 'Primero elige tu campeón; después el del rival (o déjalo al azar)' : 'PC: clic = P1 · clic derecho = P2';
  if (!box) return;
  box.classList.toggle('hidden', !on);
  if (!on) return;
  const act = iaDificultad();
  box.innerHTML = '<div class="cs-dif-t">🎚️ Dificultad de la IA <small>El mapa es el Hexágono: núcleos 💠, jungla con niebla 🍃 y torre central 🗼</small></div><div class="cs-difs">' +
    IA_ORDEN.map(k => { const D = IA_DIFS[k]; return '<button class="cs-dif' + (k === act ? ' on' : '') + '" data-d="' + k + '" style="--dc:' + IA_DIF_COL[k] + '"><b>' + D.icono + ' ' + D.nombre + '</b><span>' + D.desc + '</span></button>'; }).join('') + '</div>';
  box.querySelectorAll('.cs-dif').forEach(b => b.onclick = () => { iaDifFijar(b.dataset.d); box.querySelectorAll('.cs-dif').forEach(x => x.classList.toggle('on', x === b)); });
}
