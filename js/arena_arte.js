// ═══════════════════════════════════════════════════════
//  ARENA ARTE — todo lo que se VE en la arena (nada de reglas aquí)
//    · pingüino (sprite de 34 unidades que se escala al tamaño CS)
//    · capas fijas del mapa, pintadas una sola vez por partida: suelo, caminos, plaza,
//      obstáculos, bordes (capa "base") y arbustos + luz + viñeta (capa "sup")
//    · torres (bases)
//  Los colores salen de ESCENARIOS (escenarios.js). Usa CW, CH, WALLS, BUSHES, BW, BH y BHP de pvp.js.
// ═══════════════════════════════════════════════════════
const ART_EQUIPO = ['#5ab0ff', '#ff6b5a'];   // azul = jugador 1 · coral = jugador 2

// ───────────────────────────────────────────────────────
//  PINGÜINO — se dibuja en un espacio de 34×34 centrado en (0,0)
//  o = { body, hat, color, ojo, f (±1 hacia donde mira), rec (distancia recorrida), mov (camina), bat (aleteo extra) }
// ───────────────────────────────────────────────────────
function pingPies(c, o) {
  const w = o.mov ? Math.sin(o.rec * .32) : 0;
  c.fillStyle = '#ff9a1f';
  for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 6.6, 16.6 + sx * w * 1.8, 5.4, 2.8, 0, 0, ESC_TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 6.6 - 1, 15.9 + sx * w * 1.8, 2.4, .9, 0, 0, ESC_TAU); c.fill(); }
}
function pingAletas(c, o) {
  const sw = o.mov ? Math.sin(o.rec * .32) * .38 : 0, b = escClaro(o.body || '#080820', .1);
  for (const lado of [-1, 1]) {
    c.save(); c.translate(lado * 14, 0); c.rotate(lado * (.34 + (lado === o.f ? -sw : sw) + (o.bat || 0)));
    c.fillStyle = b; c.beginPath(); c.ellipse(0, 6, 3.9, 9.8, 0, 0, ESC_TAU); c.fill();
    c.strokeStyle = escAlfa(o.color || '#fff', .55); c.lineWidth = 1; c.stroke(); c.restore();
  }
}
function pingCuerpo(c, o) {
  const b = o.body || '#080820';
  const g = c.createRadialGradient(-5, -6, 2, 0, 2, 23);
  g.addColorStop(0, escClaro(b, .42)); g.addColorStop(.5, escClaro(b, .08)); g.addColorStop(1, escOscuro(b, .32));
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 2, 15.5, 18, 0, 0, ESC_TAU); c.fill();
  c.save(); c.shadowColor = o.color || '#fff'; c.shadowBlur = 7; c.strokeStyle = escAlfa(o.color || '#ffffff', .78); c.lineWidth = 1.5; c.stroke(); c.restore();
}
function pingVientre(c, o) {
  const g = c.createRadialGradient(o.f * 1.2, 2, 1, o.f * 1.2, 5, 14); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bcd6ee');
  c.fillStyle = g; c.beginPath(); c.ellipse(o.f * 1.2, 4.6, 9.6, 12.8, 0, 0, ESC_TAU); c.fill();
}
function pingGorro(c, o) {
  const hat = o.hat || '#33445a', b = o.body || '#080820';
  c.fillStyle = hat; c.beginPath(); c.ellipse(0, -12.9, 10.9, 3, 0, 0, ESC_TAU); c.fill();
  const g = c.createLinearGradient(-10, -20, 10, -12); g.addColorStop(0, escClaro(hat, .2)); g.addColorStop(1, b);
  c.fillStyle = g; c.beginPath(); c.moveTo(-10.2, -12.9); c.lineTo(0, -21); c.lineTo(10.2, -12.9); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8.6, -13.6); c.lineTo(-.6, -20); c.stroke();
  c.fillStyle = o.color || '#fff'; c.beginPath(); c.arc(0, -21.2, 1.7, 0, ESC_TAU); c.fill();
}
function pingCara(c, o) {
  const f = o.f, ex = f * 4;
  c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, -7.5, 3.7, 0, ESC_TAU); c.fill();
  c.fillStyle = o.ojo || '#111'; c.beginPath(); c.arc(ex + f * 1.2, -7.4, 2, 0, ESC_TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + f * 1.9, -8.4, .75, 0, ESC_TAU); c.fill();
  c.fillStyle = '#ffa81c'; c.beginPath(); c.moveTo(f * 7, -4.6); c.lineTo(f * 15.2, -2.9); c.lineTo(f * 7, -1.5); c.closePath(); c.fill();
  c.fillStyle = '#ffd05a'; c.beginPath(); c.moveTo(f * 7, -3.4); c.lineTo(f * 14, -2.9); c.lineTo(f * 7, -2.4); c.closePath(); c.fill();
}
// Pingüino completo (menús). s = alto aproximado en px; o.equipo = color del aro en el suelo
function dibujarPinguinoBase(c, cx, cy, s, o) {
  const k = s / 34; c.save(); c.translate(cx, cy); c.scale(k, k);
  if (o.equipo) { c.strokeStyle = escAlfa(o.equipo, .7); c.lineWidth = 2; c.shadowColor = o.equipo; c.shadowBlur = 8; c.beginPath(); c.ellipse(0, 19.5, 18, 6, 0, 0, ESC_TAU); c.stroke(); c.shadowBlur = 0; }
  pingPies(c, o); pingAletas(c, o); pingCuerpo(c, o); pingVientre(c, o); pingGorro(c, o); pingCara(c, o);
  c.restore();
}

// ───────────────────────────────────────────────────────
//  CAPAS FIJAS DEL MAPA
// ───────────────────────────────────────────────────────
function arteBorde(W) { return W.x === 0 || W.y === 0 || W.x === CW - 36 || W.y === CH - 36; }

function arteCapas(esc, k, seed) {
  const rng = escRng(seed || 5);
  const mk = () => { const cv = document.createElement('canvas'); cv.width = Math.round(CW * k); cv.height = Math.round(CH * k); const x = cv.getContext('2d'); x.scale(k, k); return [cv, x]; };
  const [cb, b] = mk(), [cs, s] = mk();
  arteSuelo(b, esc, rng); arteCaminos(b, esc, rng); arteBordeMapa(b, esc, rng, true);
  arteObstaculos(b, esc, rng); arteBordeMapa(b, esc, rng, false); arteArbustosSuelo(b, esc);
  arteArbustos(s, esc, rng); arteLuz(s, esc, rng);
  return { base: cb, sup: cs };
}

// ── Suelo + detalles según el tipo de terreno ──
function arteSuelo(c, esc, rng, W, H, dens) {   // W×H y dens (densidad de detalles) solo cambian en mapas más grandes que la arena
  W = W || CW; H = H || CH; dens = dens || 1; const N = n => Math.round(n * dens);
  const S = esc.suelo, R = (a, b) => a + rng() * (b - a);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, S.a); g.addColorStop(1, S.b); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < N(240); i++) {   // manchas grandes de tono
    c.fillStyle = escAlfa(rng() < .5 ? S.c : S.b, R(.07, .17)); c.beginPath(); c.ellipse(R(0, W), R(0, H), R(28, 100), R(16, 56), R(0, 3), 0, ESC_TAU); c.fill();
  }
  const det = S.det;
  if (det === 'hierba' || det === 'musgo' || det === 'noche') {
    c.lineCap = 'round';
    for (let i = 0; i < N(1500); i++) {   // matas de pasto
      const x = R(30, W - 30), y = R(30, H - 30), h = R(4, 10);
      c.strokeStyle = rng() < .35 ? escAlfa(S.c, .55) : escAlfa(escOscuro(S.b, .3), .5); c.lineWidth = 1.1;
      c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(x + j * 2, y); c.quadraticCurveTo(x + j * 3, y - h * .6, x + j * 4 + (rng() - .5) * 3, y - h); } c.stroke();
    }
    if (det === 'hierba') {
      for (let i = 0; i < N(46); i++) {   // espigas de trigo de la cosecha
        const x = R(50, W - 50), y = R(50, H - 50);
        for (let j = 0; j < 5; j++) {
          const xx = x + j * 3 - 6, h = R(10, 15); c.strokeStyle = '#c9a23c'; c.lineWidth = 1; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx + (rng() - .5) * 3, y - h); c.stroke();
          c.fillStyle = '#efc95a'; c.beginPath(); c.ellipse(xx + (rng() - .5) * 3, y - h - 2, 1.6, 3.2, 0, 0, ESC_TAU); c.fill();
        }
      }
    }
    for (let i = 0; i < N(det === 'musgo' ? 24 : 90); i++) {   // flores
      const x = R(44, W - 44), y = R(44, H - 44), col = S.flores[Math.floor(rng() * S.flores.length)];
      if (det === 'noche') { const gl = c.createRadialGradient(x, y, 0, x, y, 12); gl.addColorStop(0, escAlfa(col, .5)); gl.addColorStop(1, escAlfa(col, 0)); c.fillStyle = gl; c.fillRect(x - 12, y - 12, 24, 24); }
      c.fillStyle = col; for (let p = 0; p < 5; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.257) * 2.1, y + Math.sin(p * 1.257) * 2.1, 1.5, 0, ESC_TAU); c.fill(); }
      c.fillStyle = '#ffeaa0'; c.beginPath(); c.arc(x, y, 1.1, 0, ESC_TAU); c.fill();
    }
    if (det === 'musgo' || det === 'noche') {
      for (let i = 0; i < N(16); i++) {   // hongos
        const x = R(50, W - 50), y = R(50, H - 50), r = R(3, 6), glow = det === 'noche', cap = glow ? S.flores[i % 3] : '#e8434f';
        if (glow) { const gl = c.createRadialGradient(x, y - 2, 0, x, y - 2, r * 4); gl.addColorStop(0, escAlfa(cap, .45)); gl.addColorStop(1, escAlfa(cap, 0)); c.fillStyle = gl; c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); }
        c.fillStyle = '#f4ecd8'; c.fillRect(x - r * .3, y - 1, r * .6, r * .9);
        c.fillStyle = cap; c.beginPath(); c.ellipse(x, y - 2, r, r * .7, 0, Math.PI, 0); c.fill();
        c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - r * .3, y - r * .9, r * .18, 0, ESC_TAU); c.arc(x + r * .35, y - r * .65, r * .15, 0, ESC_TAU); c.fill();
      }
      c.strokeStyle = escAlfa(S.c, .5); c.lineWidth = 1.2;
      for (let i = 0; i < N(18); i++) {   // helechos
        const x = R(60, W - 60), y = R(60, H - 60), a0 = R(0, 6.3);
        for (let j = 0; j < 6; j++) { const a = a0 + j * 1.05; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7 - 3, x + Math.cos(a) * 13, y + Math.sin(a) * 11); c.stroke(); }
      }
    }
  } else if (det === 'nieve') {
    for (let i = 0; i < N(60); i++) { c.fillStyle = 'rgba(150,190,228,.22)'; c.beginPath(); c.ellipse(R(0, W), R(0, H), R(20, 70), R(8, 22), R(-.4, .4), 0, ESC_TAU); c.fill(); }
    for (let i = 0; i < N(40); i++) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(R(0, W), R(0, H), R(18, 60), R(6, 16), R(-.4, .4), 0, ESC_TAU); c.fill(); }
    c.lineWidth = 1; c.strokeStyle = 'rgba(120,170,215,.45)';
    for (let i = 0; i < N(14); i++) { let x = R(40, W - 40), y = R(40, H - 40); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += R(-18, 18); y += R(-14, 14); c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < N(320); i++) { c.fillStyle = 'rgba(255,255,255,' + R(.5, 1).toFixed(2) + ')'; c.fillRect(R(0, W), R(0, H), 1.4, 1.4); }
  } else if (det === 'basalto') {
    for (let i = 0; i < N(380); i++) { const x = R(0, W), y = R(0, H), r = R(2, 7); c.fillStyle = rng() < .5 ? 'rgba(8,4,10,.38)' : 'rgba(110,92,104,.22)'; c.beginPath(); for (let j = 0; j < 6; j++) { const a = j * 1.047 + R(-.3, .3); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .8); } c.closePath(); c.fill(); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < N(12); i++) {   // grietas de lava
      let x = R(30, W - 30), y = R(30, H - 30); const pts = [[x, y]];
      for (let j = 0; j < 8; j++) { x += R(-26, 26); y += R(-22, 22); pts.push([x, y]); }
      for (const [lw, col] of [[7, 'rgba(255,70,10,.13)'], [3, 'rgba(255,120,30,.55)'], [1.1, 'rgba(255,225,130,.8)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
    }
  } else if (det === 'arena') {
    for (let j = 0; j < Math.ceil((H - 30) / 24); j++) {   // ondas de las dunas
      const y0 = 30 + j * 24; c.strokeStyle = j % 2 ? 'rgba(255,244,214,.34)' : 'rgba(150,84,40,.20)'; c.lineWidth = 1.4;
      c.beginPath(); for (let x = 0; x <= W; x += 10) { const y = y0 + Math.sin(x * .011 + j * 1.9) * 6 + Math.sin(x * .031 + j) * 2; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    }
    for (let i = 0; i < N(90); i++) { c.fillStyle = rng() < .5 ? 'rgba(140,90,50,.35)' : 'rgba(255,240,205,.4)'; c.beginPath(); c.ellipse(R(0, W), R(0, H), R(1.4, 3.4), R(1, 2), 0, 0, ESC_TAU); c.fill(); }
    c.lineCap = 'round'; c.strokeStyle = 'rgba(120,130,50,.55)'; c.lineWidth = 1.2;
    for (let i = 0; i < N(22); i++) { const x = R(50, W - 50), y = R(50, H - 50); for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + j * 2.5, y - 5, x + j * 4, y - 8 - Math.abs(j)); c.stroke(); } }
  }
}

// ── Camino de las bases a la plaza central, plaza y plataformas de cada equipo ──
function arteCaminos(c, esc, rng) {
  const cy = CH / 2, P = [[70, cy], [235, cy - 46], [430, cy], [625, cy + 46], [790, cy]];
  const trazo = (lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(P[0][0], P[0][1]); c.quadraticCurveTo(P[1][0], P[1][1], P[2][0], P[2][1]); c.quadraticCurveTo(P[3][0], P[3][1], P[4][0], P[4][1]); c.stroke(); };
  trazo(66, escAlfa(esc.camino, .22)); trazo(50, escAlfa(esc.camino, .30)); trazo(30, escAlfa(escClaro(esc.camino, .18), .20));
  for (let i = 0; i < 90; i++) {   // piedritas en el camino
    const u = rng(), seg = u < .5, t = seg ? u * 2 : (u - .5) * 2, A = seg ? [P[0], P[1], P[2]] : [P[2], P[3], P[4]];
    const x = (1 - t) * (1 - t) * A[0][0] + 2 * (1 - t) * t * A[1][0] + t * t * A[2][0], y = (1 - t) * (1 - t) * A[0][1] + 2 * (1 - t) * t * A[1][1] + t * t * A[2][1] + (rng() - .5) * 46;
    c.fillStyle = escAlfa(esc.roca.a, .4); c.beginPath(); c.ellipse(x, y, 1.5 + rng() * 2, 1 + rng() * 1.4, 0, 0, ESC_TAU); c.fill();
  }
  // plaza central
  const px = CW / 2, py = CH / 2, g = c.createRadialGradient(px, py, 8, px, py, 96);
  g.addColorStop(0, escAlfa(esc.plaza, .62)); g.addColorStop(.7, escAlfa(esc.plaza, .38)); g.addColorStop(1, escAlfa(esc.plaza, 0));
  c.fillStyle = g; c.beginPath(); c.arc(px, py, 96, 0, ESC_TAU); c.fill();
  c.strokeStyle = escAlfa(escClaro(esc.plaza, .35), .45); c.lineWidth = 2; c.beginPath(); c.arc(px, py, 56, 0, ESC_TAU); c.stroke();
  c.lineWidth = 1; c.strokeStyle = escAlfa(escClaro(esc.plaza, .4), .30);
  for (let i = 0; i < 12; i++) { const a = i * ESC_TAU / 12; c.beginPath(); c.moveTo(px + Math.cos(a) * 20, py + Math.sin(a) * 20); c.lineTo(px + Math.cos(a) * 54, py + Math.sin(a) * 54); c.stroke(); }
  for (let i = 0; i < 26; i++) {   // piedras del círculo
    const a = i * ESC_TAU / 26; c.save(); c.translate(px + Math.cos(a) * 78, py + Math.sin(a) * 78); c.rotate(a + 1.5708);
    c.fillStyle = escAlfa(i % 2 ? esc.roca.a : esc.roca.b, .75); c.beginPath(); c.roundRect(-6, -3.5, 12, 7, 2); c.fill(); c.restore();
  }
  if (esc.suelo.det === 'basalto') { c.save(); c.strokeStyle = 'rgba(255,120,40,.4)'; c.lineWidth = 3; c.shadowColor = '#ff7a2a'; c.shadowBlur = 14; c.beginPath(); c.arc(px, py, 66, 0, ESC_TAU); c.stroke(); c.restore(); }
  // plataformas de las bases
  [[1, 70], [2, 790]].forEach(([eq, x]) => {
    const col = ART_EQUIPO[eq - 1], y = CH / 2, gr = c.createRadialGradient(x, y, 6, x, y, 74);
    gr.addColorStop(0, escAlfa(col, .42)); gr.addColorStop(.65, escAlfa(col, .2)); gr.addColorStop(1, escAlfa(col, 0));
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, 74, 0, ESC_TAU); c.fill();
    c.save(); c.strokeStyle = escAlfa(col, .75); c.lineWidth = 2.4; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(x, y, 50, 0, ESC_TAU); c.stroke(); c.restore();
    c.strokeStyle = escAlfa(col, .4); c.lineWidth = 1.4; c.setLineDash([5, 6]); c.beginPath(); c.arc(x, y, 60, 0, ESC_TAU); c.stroke(); c.setLineDash([]);
  });
}

// ── Obstáculos: rocas y bloques (cada escenario tiene su material) ──
function arteObstaculos(c, esc, rng) {
  for (const W of WALLS) {   // sombras
    if (arteBorde(W)) continue;
    c.save(); c.fillStyle = esc.sombra; c.shadowColor = esc.sombra; c.shadowBlur = 8; c.beginPath(); c.roundRect(W.x + 6, W.y + 9, W.w, W.h, 12); c.fill(); c.restore();
  }
  for (const W of WALLS) { if (arteBorde(W)) continue; if (W.t === 'rock') arteRoca(c, W, esc, rng); else arteBloque(c, W, esc, rng); }
}
function arteRoca(c, W, esc, rng) {
  const R = esc.roca, vert = W.h > W.w * 1.25, largo = vert ? W.h : W.w, ancho = vert ? W.w : W.h, n = Math.max(1, Math.round(largo / 52));
  for (let i = 0; i < n; i++) {
    const paso = largo / n, cx = vert ? W.x + W.w / 2 : W.x + (i + .5) * paso, cy = vert ? W.y + (i + .5) * paso : W.y + W.h / 2;
    const rx = vert ? ancho / 2 + 3 : Math.min(paso / 2 + 3, W.w / 2 + 2), ry = vert ? Math.min(paso / 2 + 3, W.h / 2 + 2) : ancho / 2 + 3, pts = [];
    for (let j = 0; j < 10; j++) { const a = j / 10 * ESC_TAU, k = .86 + rng() * .24; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    const g = c.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); g.addColorStop(0, R.luz); g.addColorStop(.35, R.a); g.addColorStop(1, R.b);
    c.fillStyle = g; c.beginPath(); pts.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
    c.strokeStyle = escAlfa(escOscuro(R.b, .5), .65); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = escAlfa(R.luz, .38); c.beginPath(); c.moveTo(pts[7][0], pts[7][1]); c.lineTo(pts[8][0], pts[8][1]); c.lineTo(pts[9][0], pts[9][1]); c.lineTo(pts[0][0], pts[0][1]); c.lineTo(cx, cy - ry * .15); c.closePath(); c.fill();
    c.strokeStyle = escAlfa(escOscuro(R.b, .6), .5); c.lineWidth = 1; c.beginPath(); c.moveTo(cx - rx * .15, cy - ry * .2); c.lineTo(cx + rx * .1, cy + ry * .15); c.lineTo(cx + rx * .35, cy + ry * .5); c.stroke();
    if (R.nieve) { c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(cx - rx * .1, cy - ry * .4, rx * .62, ry * .38, -.12, 0, ESC_TAU); c.fill(); }
    else if (esc.suelo.det === 'musgo') { c.fillStyle = 'rgba(70,160,70,.6)'; c.beginPath(); c.ellipse(cx - rx * .25, cy - ry * .35, rx * .5, ry * .3, -.2, 0, ESC_TAU); c.fill(); }
    else if (esc.suelo.det === 'basalto') { c.save(); c.strokeStyle = 'rgba(255,120,40,.7)'; c.lineWidth = 1.2; c.shadowColor = '#ff7a2a'; c.shadowBlur = 6; c.beginPath(); c.moveTo(cx - rx * .4, cy + ry * .1); c.lineTo(cx - rx * .05, cy - ry * .1); c.lineTo(cx + rx * .3, cy + ry * .25); c.stroke(); c.restore(); }
  }
}
function arteBloque(c, W, esc, rng) {
  const B = esc.bloque, x = W.x, y = W.y, w = W.w, h = W.h;
  const lin = () => { const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, B.luz); g.addColorStop(.3, B.a); g.addColorStop(1, B.b); return g; };
  switch (B.tipo) {
    case 'fardo': {   // fardo de heno atado con cuerdas
      c.fillStyle = lin(); c.beginPath(); c.roundRect(x, y, w, h, 7); c.fill();
      c.save(); c.clip(); c.strokeStyle = escAlfa(B.b, .5); c.lineWidth = 1;
      for (let i = 0; i < w * h / 70; i++) { const px = x + rng() * w, py = y + rng() * h; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 6 + rng() * 8, py + (rng() - .5) * 3); c.stroke(); }
      c.strokeStyle = escAlfa(B.luz, .6); for (let i = 0; i < w * h / 160; i++) { const px = x + rng() * w, py = y + rng() * h; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 5 + rng() * 6, py + (rng() - .5) * 2); c.stroke(); }
      c.restore();
      c.strokeStyle = '#6b4416'; c.lineWidth = 2.4; for (const f of [.3, .7]) { c.beginPath(); c.moveTo(x + w * f, y); c.lineTo(x + w * f, y + h); c.stroke(); }
      c.strokeStyle = escAlfa(B.b, .9); c.lineWidth = 1.5; c.beginPath(); c.roundRect(x, y, w, h, 7); c.stroke(); break;
    }
    case 'tronco': {   // troncos apilados con anillos en las puntas
      const rows = Math.max(2, Math.round(h / 16)), rh = h / rows;
      for (let i = 0; i < rows; i++) {
        const yy = y + i * rh, g = c.createLinearGradient(0, yy, 0, yy + rh); g.addColorStop(0, B.luz); g.addColorStop(.3, B.a); g.addColorStop(1, B.b);
        c.fillStyle = g; c.beginPath(); c.roundRect(x + 4, yy + 1, w - 8, rh - 1, rh / 2); c.fill();
        c.strokeStyle = escAlfa(B.b, .5); c.lineWidth = 1; for (let k = 0; k < 4; k++) { const gy = yy + 3 + k * (rh - 6) / 4; c.beginPath(); c.moveTo(x + 14, gy); c.lineTo(x + w - 14, gy + (rng() - .5) * 2); c.stroke(); }
        for (const ex of [x + 6, x + w - 6]) { c.fillStyle = escClaro(B.a, .35); c.beginPath(); c.ellipse(ex, yy + rh / 2 + .5, rh * .38, rh * .46, 0, 0, ESC_TAU); c.fill(); c.strokeStyle = escAlfa(B.b, .8); c.lineWidth = .8; c.stroke(); c.beginPath(); c.ellipse(ex, yy + rh / 2 + .5, rh * .2, rh * .26, 0, 0, ESC_TAU); c.stroke(); }
      }
      break;
    }
    case 'hielo': {   // bloque de hielo
      c.save(); c.shadowColor = 'rgba(160,230,255,.7)'; c.shadowBlur = 10; c.fillStyle = lin(); c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.roundRect(x + 4, y + 4, w * .42, h * .26, 3); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + w * .15, y + h); c.lineTo(x + w * .45, y + h * .38); c.lineTo(x + w * .62, y + h * .6); c.moveTo(x + w * .45, y + h * .38); c.lineTo(x + w * .82, y + h * .1); c.stroke();
      c.strokeStyle = 'rgba(210,245,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x, y, w, h, 6); c.stroke(); break;
    }
    case 'obsidiana': {   // cristales de obsidiana con vetas de lava
      const n = Math.max(2, Math.round(w / 22));
      for (let i = 0; i < n; i++) {
        const cx = x + (i + .5) * w / n, bw = w / n * .7, top = y + rng() * h * .28, bot = y + h;
        const g = c.createLinearGradient(cx - bw, top, cx + bw, bot); g.addColorStop(0, B.a); g.addColorStop(1, B.b);
        c.fillStyle = g; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx + bw, top + h * .26); c.lineTo(cx + bw * .85, bot); c.lineTo(cx - bw * .85, bot); c.lineTo(cx - bw, top + h * .26); c.closePath(); c.fill();
        c.save(); c.strokeStyle = B.luz; c.lineWidth = 1.2; c.shadowColor = B.luz; c.shadowBlur = 7; c.stroke(); c.restore();
        c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx - bw, top + h * .26); c.lineTo(cx - bw * .25, top + h * .5); c.closePath(); c.fill();
      }
      break;
    }
    case 'arenisca': {   // bloques de piedra arenisca
      c.fillStyle = lin(); c.beginPath(); c.roundRect(x, y, w, h, 4); c.fill();
      c.save(); c.clip(); c.strokeStyle = escAlfa(B.b, .75); c.lineWidth = 1.2; const rh = Math.max(12, h / 3);
      for (let r = 0, yy = y; yy < y + h; r++, yy += rh) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); for (let xx = x + (r % 2 ? 12 : 22); xx < x + w; xx += 24) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + rh); c.stroke(); } }
      c.fillStyle = 'rgba(255,240,210,.22)'; c.fillRect(x, y, w, 4); c.restore();
      c.strokeStyle = escAlfa(B.b, .95); c.lineWidth = 1.6; c.beginPath(); c.roundRect(x, y, w, h, 4); c.stroke(); break;
    }
    case 'cristal': {   // cristales mágicos que brillan
      const gem = (cx, cy, r, hh) => {
        const g = c.createLinearGradient(cx - r, cy - hh, cx + r, cy + hh); g.addColorStop(0, B.luz); g.addColorStop(.4, B.a); g.addColorStop(1, B.b);
        c.save(); c.shadowColor = B.a; c.shadowBlur = 14; c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy - hh); c.lineTo(cx + r, cy - hh * .3); c.lineTo(cx + r * .8, cy + hh); c.lineTo(cx - r * .8, cy + hh); c.lineTo(cx - r, cy - hh * .3); c.closePath(); c.fill(); c.restore();
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(cx, cy - hh); c.lineTo(cx - r, cy - hh * .3); c.lineTo(cx - r * .2, cy + hh * .1); c.closePath(); c.fill();
      };
      if (w > 60) { gem(x + w * .3, y + h * .56, w * .22, h * .42); gem(x + w * .68, y + h * .6, w * .2, h * .36); gem(x + w * .5, y + h * .46, w * .17, h * .46); }
      else { gem(x + w * .5, y + h * .54, w * .3, h * .46); }
      break;
    }
    default: { c.fillStyle = lin(); c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); }
  }
}

// ── Bordes del mapa: copas de árboles o riscos ──
function arteBordeMapa(c, esc, rng, solo_fondo) {
  const B = esc.borde, M = 36;
  if (solo_fondo) {   // primero el fondo oscuro de la franja (así no quedan huecos)
    c.fillStyle = escOscuro(B.cols[0], B.tipo === 'copa' ? .15 : 0);
    c.fillRect(0, 0, CW, M); c.fillRect(0, CH - M, CW, M); c.fillRect(0, 0, M, CH); c.fillRect(CW - M, 0, M, CH);
    return;
  }
  if (B.tipo === 'copa') {
    const arbol = (x, y, r) => {
      c.fillStyle = esc.sombra; c.beginPath(); c.arc(x + 4, y + 6, r, 0, ESC_TAU); c.fill();
      c.fillStyle = B.cols[0]; c.beginPath(); c.arc(x, y, r, 0, ESC_TAU); c.fill();
      c.fillStyle = B.cols[1]; c.beginPath(); c.arc(x - r * .12, y - r * .15, r * .82, 0, ESC_TAU); c.fill();
      c.fillStyle = B.cols[2]; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .5, 0, ESC_TAU); c.fill();
      c.fillStyle = escAlfa(B.luz, .45); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - r * .35 + rng() * r * .5, y - r * .45 + rng() * r * .45, r * .12, 0, ESC_TAU); c.fill(); }
      if (B.nieve) { c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(x - r * .15, y - r * .3, r * .62, r * .38, -.3, 0, ESC_TAU); c.fill(); }
    };
    const filas = [{ d: 11, r: 19, paso: 21 }, { d: 23, r: 15, paso: 26 }];
    for (const f of filas) {
      for (let t = -8; t < CW + 8; t += f.paso) { const r = f.r + rng() * 5, j = (rng() - .5) * 6; arbol(t + j, f.d + (rng() - .5) * 3, r); arbol(t + j, CH - f.d + (rng() - .5) * 3, r); }
      for (let t = 14; t < CH - 14; t += f.paso) { const r = f.r + rng() * 5, j = (rng() - .5) * 6; arbol(f.d + (rng() - .5) * 3, t + j, r); arbol(CW - f.d + (rng() - .5) * 3, t + j, r); }
    }
  } else {   // risco: acantilado irregular con capas
    const lazo = (off, amp) => {
      const pts = [];
      for (let x = M; x <= CW - M; x += 13) pts.push([x, M + off + (rng() - .3) * amp]);
      for (let y = M; y <= CH - M; y += 13) pts.push([CW - M - off - (rng() - .3) * amp, y]);
      for (let x = CW - M; x >= M; x -= 13) pts.push([x, CH - M - off - (rng() - .3) * amp]);
      for (let y = CH - M; y >= M; y -= 13) pts.push([M + off + (rng() - .3) * amp, y]);
      return pts;
    };
    const llenar = (pts, col) => { c.fillStyle = col; c.beginPath(); c.rect(0, 0, CW, CH); c.moveTo(pts[0][0], pts[0][1]); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill('evenodd'); };
    const exterior = lazo(0, 9); llenar(exterior, B.cols[0]);
    llenar(lazo(-7, 7), B.cols[1]); llenar(lazo(-15, 6), B.cols[2]);
    if (B.estratos) { c.strokeStyle = 'rgba(70,24,10,.28)'; c.lineWidth = 1.4; for (let i = 0; i < 6; i++) { const o = 4 + i * 5.5; c.strokeRect(o, o, CW - o * 2, CH - o * 2); } }
    for (let i = 0; i < 70; i++) {   // piedras sueltas
      const side = Math.floor(rng() * 4), t = rng(); let x, y;
      if (side === 0) { x = t * CW; y = 4 + rng() * 26; } else if (side === 1) { x = t * CW; y = CH - 4 - rng() * 26; } else if (side === 2) { x = 4 + rng() * 26; y = t * CH; } else { x = CW - 4 - rng() * 26; y = t * CH; }
      c.fillStyle = escAlfa(B.luz, .26 + rng() * .2); c.beginPath(); c.ellipse(x, y, 2 + rng() * 5, 1.5 + rng() * 3.4, rng() * 3, 0, ESC_TAU); c.fill();
    }
    if (B.rim) { c.save(); c.strokeStyle = B.rim; c.lineWidth = 2; c.shadowColor = B.rim; c.shadowBlur = 12; c.lineJoin = 'round'; c.beginPath(); exterior.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.restore(); }
  }
}
function arteArbustosSuelo(c, esc) {
  for (const b of BUSHES) { c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.roundRect(b.x + 4, b.y + 6, b.w, b.h, 16); c.fill(); }
}

// ── Arbustos: la copa se pinta ENCIMA de los pingüinos (esconde a quien está dentro) ──
function arteArbustos(c, esc, rng) {
  const A = esc.arbusto;
  for (const b of BUSHES) {
    c.fillStyle = A.b; c.beginPath(); c.roundRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12, 10); c.fill();
    const hojas = [];
    for (let x = b.x + 8; x <= b.x + b.w - 8; x += 12) for (let y = b.y + 8; y <= b.y + b.h - 8; y += 12) hojas.push([x + (rng() - .5) * 7, y + (rng() - .5) * 7, 11 + rng() * 5]);
    for (let x = b.x + 10; x <= b.x + b.w - 10; x += 14) { hojas.push([x, b.y + 5 + rng() * 3, 9 + rng() * 3], [x, b.y + b.h - 5 - rng() * 3, 9 + rng() * 3]); }
    for (let y = b.y + 10; y <= b.y + b.h - 10; y += 14) { hojas.push([b.x + 5 + rng() * 3, y, 9 + rng() * 3], [b.x + b.w - 5 - rng() * 3, y, 9 + rng() * 3]); }
    hojas.sort((p, q) => p[1] - q[1]);
    for (const [x, y, r] of hojas) {
      c.fillStyle = A.b; c.beginPath(); c.arc(x + 1, y + 2, r, 0, ESC_TAU); c.fill();
      c.fillStyle = A.a; c.beginPath(); c.arc(x, y, r * .86, 0, ESC_TAU); c.fill();
      c.fillStyle = escAlfa(A.luz, .45); c.beginPath(); c.arc(x - r * .28, y - r * .32, r * .38, 0, ESC_TAU); c.fill();
    }
    if (esc.suelo.flores && esc.suelo.flores.length) for (let i = 0; i < 4; i++) { c.fillStyle = esc.suelo.flores[i % esc.suelo.flores.length]; c.beginPath(); c.arc(b.x + 12 + rng() * (b.w - 24), b.y + 10 + rng() * (b.h - 20), 1.8, 0, ESC_TAU); c.fill(); }
  }
}

// ── Luz del escenario: tinte, rayos y viñeta ──
function arteLuz(c, esc, rng) {
  const L = esc.luz;
  let g;
  if (L.dir === 'der') g = c.createLinearGradient(CW, 0, CW * .25, 0); else if (L.dir === 'izq') g = c.createLinearGradient(0, 0, CW * .75, 0);
  else if (L.dir === 'abajo') g = c.createLinearGradient(0, CH, 0, CH * .25); else g = c.createLinearGradient(0, 0, 0, CH * .75);
  g.addColorStop(0, 'rgba(' + L.col + ',' + L.a + ')'); g.addColorStop(1, 'rgba(' + L.col + ',0)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
  if (L.rayos) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x0 = 120 + i * 150 + rng() * 40, w0 = 26 + rng() * 40, a = .035 + rng() * .035;
      const rg = c.createLinearGradient(x0, 0, x0 - 140, CH); rg.addColorStop(0, 'rgba(' + L.rayos + ',' + a * 1.8 + ')'); rg.addColorStop(1, 'rgba(' + L.rayos + ',0)');
      c.fillStyle = rg; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + w0, 0); c.lineTo(x0 + w0 - 150, CH); c.lineTo(x0 - 150, CH); c.closePath(); c.fill();
    }
    c.restore();
  }
  const v = c.createRadialGradient(CW / 2, CH / 2, CH * .42, CW / 2, CH / 2, CW * .62); v.addColorStop(0, 'rgba(' + L.vig + ',0)'); v.addColorStop(1, 'rgba(' + L.vig + ',.42)');
  c.fillStyle = v; c.fillRect(0, 0, CW, CH);
}

// ───────────────────────────────────────────────────────
//  TORRES (las bases)
// ───────────────────────────────────────────────────────
function arteTorre(c, base, esc, t) {
  const col = ART_EQUIPO[base.owner - 1], x = base.x, y = base.y, cx = x + BW / 2, pct = Math.max(0, base.hp / BHP), dir = base.owner === 1 ? 1 : -1;
  c.save();
  if (base.hp <= 0) {   // ruinas humeantes
    c.fillStyle = esc.sombra; c.beginPath(); c.ellipse(cx + 3, y + BH - 4, BW * .6, 8, 0, 0, ESC_TAU); c.fill();
    const rs = [[-18, 0, 12, 9], [-4, 3, 15, 11], [12, 0, 12, 9], [-10, -6, 9, 7], [6, -5, 9, 8]];
    rs.forEach(([dx, dy, w, h], i) => { c.fillStyle = i % 2 ? esc.torre.b : escOscuro(esc.torre.a, .3); c.beginPath(); c.roundRect(cx + dx - w / 2, y + BH - 16 + dy, w, h, 2); c.fill(); });
    c.fillStyle = col; c.globalAlpha = .75; c.beginPath(); c.moveTo(cx - 3, y + BH - 22); c.lineTo(cx + 12, y + BH - 20); c.lineTo(cx + 4, y + BH - 13); c.closePath(); c.fill(); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const u = ((t * .012 + i * .33) % 1); c.fillStyle = 'rgba(70,70,80,' + (.35 * (1 - u)).toFixed(2) + ')'; c.beginPath(); c.arc(cx - 6 + i * 6 + Math.sin(u * 5 + i) * 4, y + BH - 18 - u * 40, 5 + u * 9, 0, ESC_TAU); c.fill(); }
    c.restore(); return;
  }
  c.fillStyle = esc.sombra; c.beginPath(); c.ellipse(cx + 5, y + BH - 2, BW * .62, 8, 0, 0, ESC_TAU); c.fill();
  if (base.hit > 0) { c.shadowColor = '#fff'; c.shadowBlur = 18; }
  const top = y + 22, bx = x + 3, bw = BW - 6;
  const g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, escClaro(esc.torre.a, .22)); g.addColorStop(.55, esc.torre.a); g.addColorStop(1, esc.torre.b);
  c.fillStyle = g; c.beginPath(); c.roundRect(bx, top, bw, BH - 22, 4); c.fill(); c.shadowBlur = 0;
  c.save(); c.beginPath(); c.roundRect(bx, top, bw, BH - 22, 4); c.clip();
  c.strokeStyle = escAlfa(esc.torre.b, .6); c.lineWidth = 1;
  for (let r = 0; r < 6; r++) { const yy = top + 4 + r * 8; c.beginPath(); c.moveTo(bx, yy); c.lineTo(bx + bw, yy); c.stroke(); for (let k = 0; k < 4; k++) { const xx = bx + (r % 2 ? 5 : 11) + k * 12; c.beginPath(); c.moveTo(xx, yy - 8); c.lineTo(xx, yy); c.stroke(); } }
  if (pct < .66) { c.strokeStyle = 'rgba(20,10,10,.65)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx + 6, top + 4); c.lineTo(bx + 11, top + 14); c.lineTo(bx + 8, top + 22); c.lineTo(bx + 14, top + 30); c.stroke(); }
  if (pct < .4) { c.beginPath(); c.moveTo(bx + bw - 8, top + 10); c.lineTo(bx + bw - 14, top + 20); c.lineTo(bx + bw - 10, top + 28); c.moveTo(bx + 18, top + 22); c.lineTo(bx + 26, top + 26); c.stroke(); }
  c.restore();
  const lum = .55 + .3 * Math.sin(t * .16 + base.owner);   // ventanas encendidas
  c.fillStyle = 'rgba(255,214,110,' + lum.toFixed(2) + ')'; c.fillRect(bx + 6, top + 9, 7, 9); c.fillRect(bx + bw - 13, top + 9, 7, 9);
  c.fillStyle = '#1a1018'; c.beginPath(); c.roundRect(cx - 6, y + BH - 19, 12, 19, [6, 6, 0, 0]); c.fill();
  c.fillStyle = 'rgba(255,196,90,.55)'; c.beginPath(); c.roundRect(cx - 3.5, y + BH - 14, 7, 14, [3.5, 3.5, 0, 0]); c.fill();
  // techo del equipo
  const rg = c.createLinearGradient(x, 0, x + BW, 0); rg.addColorStop(0, escClaro(col, .35)); rg.addColorStop(.5, col); rg.addColorStop(1, escOscuro(col, .38));
  c.fillStyle = rg; c.beginPath(); c.moveTo(x - 5, top + 5); c.lineTo(cx, y - 5); c.lineTo(x + BW + 5, top + 5); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 3, top + 3); c.lineTo(cx - 1, y - 3); c.stroke();
  c.strokeStyle = escOscuro(col, .45); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 5, top + 5); c.lineTo(x + BW + 5, top + 5); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx, top - 6, 3, 0, ESC_TAU); c.fill();   // joya del techo
  // bandera ondeando
  const py = y - 5; c.strokeStyle = '#d8d0c0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx, py); c.lineTo(cx, py - 20); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(cx, py - 20);
  for (let i = 1; i <= 6; i++) c.lineTo(cx + dir * i * 2.4, py - 20 + Math.sin(t * .2 - i * .8) * 1.7);
  for (let i = 6; i >= 1; i--) c.lineTo(cx + dir * i * 2.4, py - 12 + Math.sin(t * .2 - i * .8) * 1.7);
  c.closePath(); c.fill();
  if (pct < .4) {   // humo y fuego cuando está muy dañada
    for (let i = 0; i < 3; i++) { const u = ((t * .015 + i * .33) % 1); c.fillStyle = 'rgba(60,56,64,' + (.4 * (1 - u)).toFixed(2) + ')'; c.beginPath(); c.arc(cx + 4 + Math.sin(u * 6 + i) * 5, top - u * 34, 4 + u * 8, 0, ESC_TAU); c.fill(); }
    if (pct < .25) { const f = 1 + Math.sin(t * .6) * .2; c.fillStyle = 'rgba(255,120,30,.85)'; c.beginPath(); c.ellipse(cx + 8, top + 2, 4 * f, 8 * f, 0, 0, ESC_TAU); c.fill(); c.fillStyle = 'rgba(255,230,120,.9)'; c.beginPath(); c.ellipse(cx + 8, top + 4, 2 * f, 4.5 * f, 0, 0, ESC_TAU); c.fill(); }
  }
  if (base.hit > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(.45, base.hit / 14).toFixed(2) + ')'; c.beginPath(); c.roundRect(bx, top, bw, BH - 22, 4); c.fill(); }
  // barra de vida
  const by = y + BH + 5; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.roundRect(x - 1, by - 1, BW + 2, 8, 4); c.fill();
  const bc = pct > .5 ? col : pct > .25 ? '#ffaa22' : '#ff3333', bg2 = c.createLinearGradient(0, by, 0, by + 6); bg2.addColorStop(0, escClaro(bc, .3)); bg2.addColorStop(1, bc);
  c.fillStyle = bg2; c.beginPath(); c.roundRect(x, by, BW * pct, 6, 3); c.fill();
  c.fillStyle = 'rgba(255,255,255,.9)'; c.font = 'bold 8px Nunito,sans-serif'; c.textAlign = 'center'; c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.6)';
  const txt = Math.ceil(base.hp) + '/' + BHP; c.strokeText(txt, cx, by + 16); c.fillText(txt, cx, by + 16);
  c.restore();
}
