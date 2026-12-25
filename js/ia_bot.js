// ═══════════════════════════════════════════════════════════════════
//  IA DEL MODO 1 vs IA
//  El bot juega con las MISMAS reglas que el jugador:
//    · solo ve al rival si el rival está a la vista (la niebla y los arbustos también lo esconden de él),
//    · se mueve con las mismas teclas virtuales (keys.ia2_*), y lanza habilidades con useSkill().
//
//  Cada pocos frames (según la dificultad) "decide" en qué modo está:
//     huir      → vida baja: vuelve a la fuente de su torre (curación)
//     lucha     → el rival está a la vista y cerca: se acerca, se aleja o rodea según su alcance
//     persigue  → lo perdió de vista hace poco: va a donde lo vio por última vez
//     objetivo  → captura núcleos 💠, ataca la torre central cuando se activa o empuja la base enemiga
//  Para caminar usa A* sobre una malla de 20 px (la jungla "cuesta más", así que prefiere los caminos).
//  Si se atasca, se sacude un poco y vuelve a calcular la ruta.
// ═══════════════════════════════════════════════════════════════════

const IA_DIFS = {
  facil: { id: 'facil', nombre: 'Fácil', icono: '🌱', desc: 'Reacciona lento, usa poco las habilidades y no esquiva.',
    decide: 18, pHab: .30, huir: .22, vuelve: .70, esquiva: 0, nucleos: 1, empuje: .45, memoria: 50, agresion: .95, prefTorre: .35, jungla: 3.6 },
  normal: { id: 'normal', nombre: 'Normal', icono: '⚔️', desc: 'Captura núcleos, esquiva a veces y huye a curarse.',
    decide: 10, pHab: .62, huir: .30, vuelve: .80, esquiva: .45, nucleos: 2, empuje: .65, memoria: 120, agresion: 1.15, prefTorre: .75, jungla: 2.8 },
  dificil: { id: 'dificil', nombre: 'Difícil', icono: '🔥', desc: 'Domina el mapa, esquiva, roba núcleos y se cura a tiempo.',
    decide: 5, pHab: .90, huir: .36, vuelve: .88, esquiva: .90, nucleos: 2, empuje: .85, roba: true, memoria: 220, agresion: 1.4, prefTorre: 1, jungla: 2.4 },
};
const IA_ORDEN = ['facil', 'normal', 'dificil'];
const IA = { bots: [] };

// ───────────────────────────────────────────────────────
//  NAVEGACIÓN (A*)
// ───────────────────────────────────────────────────────
const IA_NAV = { C: 20, nx: 0, ny: 0, libre: null, W: null };
function iaNavInit() {
  if (IA_NAV.libre && IA_NAV.W === WALLS) return;
  const C = IA_NAV.C, nx = Math.ceil(CW / C), ny = Math.ceil(CH / C), L = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + .5) * C - CS / 2, y = (j + .5) * C - CS / 2;
    L[j * nx + i] = (x > 42 && x < CW - 42 - CS && y > 42 && y < CH - 42 - CS && !hitW(x - 2, y - 2, CS + 4, CS + 4)) ? 1 : 0;
  }
  Object.assign(IA_NAV, { nx, ny, libre: L, W: WALLS, g: new Float32Array(nx * ny), de: new Int32Array(nx * ny), cerr: new Uint8Array(nx * ny) });
}
function iaCeldaLibre(x, y) { const C = IA_NAV.C, i = (x / C) | 0, j = (y / C) | 0; return i >= 0 && j >= 0 && i < IA_NAV.nx && j < IA_NAV.ny && IA_NAV.libre[j * IA_NAV.nx + i] === 1; }

// Camino de (sx,sy) a (gx,gy): lista de puntos [x,y] (centros de celda) o null si no hay.  cJ = lo que "cuesta" pisar jungla.
function iaRuta(sx, sy, gx, gy, cJ) {
  iaNavInit();
  const N = IA_NAV, C = N.C, nx = N.nx, ny = N.ny, L = N.libre, jun = HX.jun;
  const cerca = (x, y) => {
    const i0 = clamp((x / C) | 0, 0, nx - 1), j0 = clamp((y / C) | 0, 0, ny - 1);
    if (L[j0 * nx + i0]) return j0 * nx + i0;
    for (let r = 1; r <= 8; r++) {
      let best = -1, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= nx || j >= ny || !L[j * nx + i]) continue;
        const dd = di * di + dj * dj; if (dd < bd) { bd = dd; best = j * nx + i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  };
  const s = cerca(sx, sy), g = cerca(gx, gy); if (s < 0 || g < 0) return null;
  const centro = k => [((k % nx) + .5) * C, (Math.floor(k / nx) + .5) * C];
  if (s === g) return [centro(g)];
  const gi = g % nx, gj = (g - gi) / nx, G = N.g, DE = N.de, CE = N.cerr;
  G.fill(1e9); DE.fill(-1); CE.fill(0);
  // montículo binario (con duplicados: se ignoran los ya cerrados)
  const hk = [], hf = [];
  const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [hk[p], hk[i]] = [hk[i], hk[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; } };
  const pop = () => {
    const k = hk[0], lk = hk.pop(), lf = hf.pop();
    if (hk.length) { hk[0] = lk; hf[0] = lf; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < hk.length && hf[a] < hf[m]) m = a; if (b < hk.length && hf[b] < hf[m]) m = b; if (m === i) break; [hk[m], hk[i]] = [hk[i], hk[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } }
    return k;
  };
  const h = (i, j) => { const dx = Math.abs(i - gi), dy = Math.abs(j - gj); return dx + dy - .5858 * Math.min(dx, dy); };
  G[s] = 0; push(s, h(s % nx, Math.floor(s / nx)));
  let hecho = false;
  while (hk.length) {
    const k = pop(); if (CE[k]) continue; CE[k] = 1;
    if (k === g) { hecho = true; break; }
    const i = k % nx, j = (k - i) / nx;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
      const kk = b * nx + a; if (!L[kk] || CE[kk]) continue;
      if (di && dj && (!L[j * nx + a] || !L[b * nx + i])) continue;   // no cortar esquinas
      const ng = G[k] + (di && dj ? 1.4142 : 1) * (jun[kk] ? cJ : 1);
      if (ng < G[kk]) { G[kk] = ng; DE[kk] = k; push(kk, ng + h(a, b)); }
    }
  }
  if (!hecho) return null;
  const out = []; for (let k = g; k !== s && k >= 0; k = DE[k]) out.push(centro(k));
  return out.reverse();
}

// ¿se puede caminar en línea recta? (soloCamino: tampoco pisar jungla)
function iaLinea(x0, y0, x1, y1, soloCamino) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    if (hitW(x - CS / 2, y - CS / 2, CS, CS)) return false;
    if (soloCamino && hexEsJungla(x, y)) return false;
  }
  return true;
}
function iaLibreDir(p, ang, len) { return !hitW(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len, CS, CS) && !hitW(p.x + Math.cos(ang) * len / 2, p.y + Math.sin(ang) * len / 2, CS, CS); }

// Camina hacia (gx,gy) usando la ruta calculada. Deja en b.mv el punto al que apuntan las teclas.
function iaSeguir(b, gx, gy, parar) {
  const me = b.me, dd = Math.hypot(gx - me.cx, gy - me.cy);
  if (dd <= (parar || 10)) { b.mv = null; return; }
  if (dd < 100 && iaLinea(me.cx, me.cy, gx, gy)) { b.mv = [gx, gy]; return; }
  if (!b.path || frame - b.planF > 24 || Math.hypot(gx - b.planG[0], gy - b.planG[1]) > 40) {
    b.path = iaRuta(me.cx, me.cy, gx, gy, b.cJ); b.planF = frame; b.planG = [gx, gy]; b.pi = 0; b.atajoF = -9;
  }
  const P = b.path; if (!P || !P.length) { b.mv = [gx, gy]; return; }
  while (b.pi < P.length - 1 && Math.hypot(P[b.pi][0] - me.cx, P[b.pi][1] - me.cy) < 16) b.pi++;
  if (frame - b.atajoF >= 3 || !b.mv) {   // atajo: el punto más lejano de la ruta que se ve en línea recta
    b.atajoF = frame; let k = b.pi; const enJ = hexEsJungla(me.cx, me.cy);
    for (let q = Math.min(P.length - 1, b.pi + 10); q > b.pi; q--) { if (iaLinea(me.cx, me.cy, P[q][0], P[q][1], !enJ && !hexEsJungla(P[q][0], P[q][1]))) { k = q; break; } }
    b.mv = P[k];
  }
}

// Punto desde donde el ataque normal alcanza una estructura (base o torre central)
function iaPuntoEstr(b, S) {
  if (b.estrK === S && frame - b.estrF < 40) return b.estrP;
  const me = b.me, A = me.A, w = S.w || BW, h = S.h || BH, cx = S.x + w / 2, cy = S.y + h / 2, r = clamp(A.alcance * .5, 24, 70);
  let best = null, bd = 1e9;
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10, c = Math.cos(a), s = Math.sin(a), t = Math.min((w / 2 + r) / (Math.abs(c) || 1e-6), (h / 2 + r) / (Math.abs(s) || 1e-6));
    const x = cx + c * t, y = cy + s * t; if (!iaCeldaLibre(x, y)) continue;
    const d = Math.hypot(x - me.cx, y - me.cy); if (d < bd) { bd = d; best = [x, y]; }
  }
  b.estrK = S; b.estrF = frame; b.estrP = best || [cx, cy]; return b.estrP;
}
function iaIrAEstr(b, S) {
  const me = b.me;
  if (distABase(me, S) <= me.A.alcance * .85) { b.mv = null; return; }
  const P = iaPuntoEstr(b, S); iaSeguir(b, P[0], P[1], 8);
}

// ───────────────────────────────────────────────────────
//  DECISIONES
// ───────────────────────────────────────────────────────
// El bot solo "ve" al rival si cabría en su pantalla (como el jugador): los caminos no tienen niebla, pero no ve todo el mapa
function iaVe(me, foe) { return !foe.dead && !hidden(foe, me) && Math.abs(foe.cx - me.cx) < 480 && Math.abs(foe.cy - me.cy) < 300; }
function iaMiBase(me) { return me.isP1 ? base1 : base2; }
function iaSuBase(me) { return me.isP1 ? base2 : base1; }

function iaObjetivo(b) {
  const me = b.me, foe = b.foe, D = b.dif, eq = me.isP1 ? 1 : 2, T = HX.torre, miB = iaMiBase(me), suB = iaSuBase(me);
  if (T.activa && T.hp > 0) {
    if (T.hp < T.max * .97 || (!foe.dead && Math.hypot(foe.cx - HEX.O[0], foe.cy - HEX.O[1]) < 260)) b.quiereTorre = true;
    return b.quiereTorre ? { t: 'estr', s: T } : { t: 'estr', s: suB };
  }
  // poco antes de que se active la torre central, se coloca junto a la plaza para llegar primero
  if (b.quiereTorre && frame > HEX.TORRE_ACT - 700 && T.hp > 0) return { t: 'punto', x: HEX.O[0] + (me.isP1 ? -86 : 86), y: HEX.O[1] };
  const mx = miB.x + BW / 2, my = miB.y + BH / 2, sx = suB.x + BW / 2, sy = suB.y + BH / 2, dBase = n => Math.hypot(n.x - mx, n.y - my);
  const propios = new Set(HX.nucleos.slice().sort((a, c) => dBase(a) - dBase(c)).slice(0, D.nucleos));
  let best = null, bv = 0;
  for (const n of HX.nucleos) {
    if (n.owner === eq) continue;
    let v;
    if (propios.has(n)) v = n.owner === 0 ? 100 : 125;
    else if (D.roba && foe.dead && foe.rT > 200) v = 105;      // difícil: aprovecha que el rival está muerto para robarle un núcleo
    else continue;
    v -= Math.hypot(n.x - me.cx, n.y - me.cy) * .09 + dBase(n) * .05;
    const prog = eq === 1 ? n.v : -n.v; if (prog > 0) v += prog * 50;
    if (b.obj && b.obj.n === n) v += 25;   // no cambiar de idea a cada rato
    if (v > bv) { bv = v; best = n; }
  }
  // empujar la base enemiga: vale más con núcleos propios, ventaja de nivel y sobre todo si el rival está muerto
  const nProp = HX.nucleos.filter(n => n.owner === eq).length;
  let vBase = 35 + 20 * nProp + 9 * (me.lvl - foe.lvl) - Math.hypot(sx - me.cx, sy - me.cy) * .02 + (D.empuje - .6) * 50;
  if (foe.dead) vBase += 60 + Math.min(60, foe.rT / 5);
  if (b.obj && b.obj.t === 'estr') vBase += 20;
  if (best && bv >= vBase) return { t: 'nucleo', n: best };
  return { t: 'estr', s: suB };
}

function iaDecidir(b) {
  const me = b.me, foe = b.foe, D = b.dif, A = me.A, miB = iaMiBase(me);
  const ve = iaVe(me, foe), d = ve ? dst(me, foe) : 9999;
  if (ve) b.ult = { x: foe.cx, y: foe.cy, f: frame };
  b.ve = ve; b.d = d;
  const hpf = me.hp / me.maxHp;
  if (b.huyendo) { if (hpf >= D.vuelve) b.huyendo = false; }
  else if (hpf < D.huir && !(ve && foe.hp < foe.maxHp * .22 && d < A.alcance * 1.4)) b.huyendo = true;
  const amenaza = !foe.dead && distABase(foe, miB) < A.alcance + 170 && ve;
  if (me.charm) b.modo = 'hechizado';
  else if (b.huyendo) b.modo = 'huir';
  else if (ve && (d < A.alcance * 2.4 * D.agresion + 110 || amenaza)) b.modo = 'lucha';
  else if (b.ult && frame - b.ult.f < D.memoria && !foe.dead && hpf > .55 && Math.hypot(b.ult.x - me.cx, b.ult.y - me.cy) < 380) b.modo = 'persigue';
  else b.modo = 'objetivo';
  if (b.modo === 'objetivo' || !b.obj || frame - b.objF > 240) { b.obj = iaObjetivo(b); b.objF = frame; }
}

// ───────────────────────────────────────────────────────
//  MOVIMIENTO SEGÚN EL MODO
// ───────────────────────────────────────────────────────
function iaLucha(b) {
  const me = b.me, foe = b.foe, A = me.A, d = dst(me, foe), want = A.alcance * .8;
  if (!b.ve) { iaSeguir(b, b.ult ? b.ult.x : foe.cx, b.ult ? b.ult.y : foe.cy, 20); return; }
  const visible = iaLinea(me.cx, me.cy, foe.cx, foe.cy);
  if (A.tipo === 'melee') {
    if (d > A.alcance * .7 || !visible) iaSeguir(b, foe.cx, foe.cy, 6);
    else iaCircular(b, foe, 22);
    return;
  }
  if (d > want || !visible) { iaSeguir(b, foe.cx, foe.cy, 6); return; }
  if (d < want * .55 && me.ck !== 'kiro') { iaRetirada(b, foe); return; }
  iaCircular(b, foe, 40);
}
// Rodea al rival (movimiento lateral) para no quedarse quieto
function iaCircular(b, foe, len) {
  const me = b.me;
  if (--b.sgT <= 0) { b.sg = -b.sg; b.sgT = 40 + Math.floor(Math.random() * 50); }
  const base = Math.atan2(foe.cy - me.cy, foe.cx - me.cx);
  for (const s of [b.sg, -b.sg]) { const a = base + s * Math.PI / 2; if (iaLibreDir(me, a, len)) { b.mv = [me.cx + Math.cos(a) * 60, me.cy + Math.sin(a) * 60]; return; } }
  b.mv = null;
}
// Se aleja del rival eligiendo la mejor de 16 direcciones (le gustan los caminos y su propia torre)
function iaRetirada(b, foe) {
  const me = b.me, mb = iaMiBase(me), mx = mb.x + BW / 2, my = mb.y + BH / 2;
  let best = null, bs = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8; if (!iaLibreDir(me, a, 44)) continue;
    const x = me.cx + Math.cos(a) * 44, y = me.cy + Math.sin(a) * 44;
    let s = Math.hypot(x - foe.cx, y - foe.cy) * 1.5 - Math.hypot(x - mx, y - my) * .25 - (hexEsJungla(x, y) ? 30 : 0);
    if (s > bs) { bs = s; best = a; }
  }
  b.mv = best === null ? null : [me.cx + Math.cos(best) * 60, me.cy + Math.sin(best) * 60];
}

function iaMeta(b) {
  const me = b.me, foe = b.foe;
  switch (b.modo) {
    case 'huir': { const mb = iaMiBase(me), tx = mb.x + BW / 2, ty = mb.y + BH / 2; if (Math.hypot(me.cx - tx, me.cy - ty) < HEX.FUENTE_R * .55) { b.mv = null; break; } iaSeguir(b, tx, ty, HEX.FUENTE_R * .4); break; }
    case 'hechizado': iaIrAEstr(b, iaMiBase(me)); break;
    case 'lucha': iaLucha(b); break;
    case 'persigue': iaSeguir(b, b.ult.x, b.ult.y, 24); break;
    default: {
      const o = b.obj; if (!o) { b.mv = null; break; }
      if (o.t === 'nucleo') iaSeguir(b, o.n.x, o.n.y, 26);
      else if (o.t === 'estr') iaIrAEstr(b, o.s);
      else iaSeguir(b, o.x, o.y, 30);
    }
  }
}

// ───────────────────────────────────────────────────────
//  ESQUIVAR PROYECTILES
// ───────────────────────────────────────────────────────
function iaEsquivar(b) {
  const me = b.me, D = b.dif; if (!D.esquiva || b.esqT > 0 || frame - b.esqF < 40) return;
  for (const pr of projs) {
    if (pr.owner === me || pr.muerto) continue;
    const vv = pr.vx * pr.vx + pr.vy * pr.vy; if (vv < .01) continue;
    const rx = me.cx - pr.x, ry = me.cy - pr.y; if (rx * rx + ry * ry > 260 * 260) continue;
    const t = (rx * pr.vx + ry * pr.vy) / vv; if (t < 2 || t > 24) continue;
    const lx = rx - pr.vx * t, ly = ry - pr.vy * t, lat = Math.hypot(lx, ly); if (lat > 26) continue;
    if (Math.random() > D.esquiva) { b.esqF = frame; return; }
    const sp = Math.hypot(pr.vx, pr.vy), px = -pr.vy / sp, py = pr.vx / sp, sg = (lx * px + ly * py) >= 0 ? 1 : -1;
    for (const s of [sg, -sg]) { const a = Math.atan2(py * s, px * s); if (iaLibreDir(me, a, 36)) { b.esq = [px * s, py * s]; b.esqT = 14; b.esqF = frame; return; } }
    return;
  }
}

// ───────────────────────────────────────────────────────
//  HABILIDADES
// ───────────────────────────────────────────────────────
function iaHabilidades(b) {
  const me = b.me, foe = b.foe, D = b.dif; if (me.dead || frame % 4 !== (b.off & 3) || Math.random() > D.pHab) return;
  const ve = iaVe(me, foe), d = ve ? dst(me, foe) : 9999, hpf = me.hp / me.maxHp, ck = me.ck;
  for (let i = 0; i < 3; i++) {
    const sk = me.skills[i]; if (!sk || me.cd[i] > 0) continue;
    let ok = sk.dano > 0 ? (ve && d <= sk.rango * .92) : (ve && d <= 300);
    if (ck === 'kova' && i === 2) ok = hpf < .4;
    if (ck === 'arlen' && i === 1) ok = projs.some(pr => pr.owner === foe && Math.hypot(pr.x - me.cx, pr.y - me.cy) < 230);
    if (ck === 'elara' && i === 2) ok = ve && d <= 150;
    if (ck === 'aeryn' && i === 2) ok = ve && d <= 200;                                          // Lluvia de Luz: cae sobre ella, útil con el rival cerca (lo ralentiza)
    if (ck === 'kiro' && i === 2) ok = ve && d <= 230;
    if (ck === 'nimaia' && i === 2) ok = ve && d <= 400 && nimEsp(me, foe) >= 3;                    // Desgarre: solo con espinas acumuladas
    if (ck === 'aven' && i === 1) ok = zonas.filter(z => z.cuchilla && z.dueno === me && z.t > 0).length >= 3;
    if (ck === 'thalia' && i === 2) ok = ve && d <= 250 && !foe.charm;
    if (ck === 'leyla') { if (i === 0) ok = ve && d <= sk.rango * .92 && d > 90; if (i === 1) ok = ve && d <= 150; if (i === 2) ok = ve && d <= 240; }
    if (ck === 'adriana') {
      const bal = me.s.modo === 1;
      if (i === 2) ok = bal ? (ve && d < 130) : (ve && d > 230);
      else if (!bal && i === 1) ok = ve && d > 80 && d <= 220;
      else if (bal && i === 1) ok = ve && d <= 150;
    }
    if (ck === 'tilay') {
      if (i === 0) ok = ve && d <= sk.rango * .9;
      if (i === 1) ok = b.huyendo ? (ve && d < 380) : (ve && d > 280 && d < 560 && hpf > .5 && Math.random() < .25);   // escapa… o se lanza encima del rival
      if (i === 2) ok = ve && d <= 380 && !(me.s.esencia > 0);
    }
    if (ck === 'ziven') {
      if (i === 0) ok = ve && d <= sk.rango * .9;
      if (i === 1) { const h = me.s && me.s.hist, m = h && h[0]; ok = !!m && h.length >= 12 && ((hpf < .55 && m.hp > me.hp + 15) || (b.huyendo && Math.hypot(m.x - me.x, m.y - me.y) > 120 && hpf < .75)); }
      if (i === 2) ok = ve && d <= 170;
    }
    if (ck === 'philipe') {
      if (i === 1) ok = projs.some(pr => pr.owner === foe && !pr.muerto && Math.hypot(pr.x - me.cx, pr.y - me.cy) < 190) || (ve && d < 150 && hpf < .6);
      if (i === 2) ok = ve && d <= sk.rango * .85 && !foe.levit;
    }
    if (ck === 'banz') {
      const lejos = ve && d > 150 && d <= sk.rango * .92, res = me.s && me.s.res > 0;
      if (i === 0) ok = lejos;
      if (i === 1) { const zz = zonas.some(z => z.muro && z.dueno === me && z.t > 0); ok = !zz && ((projs.some(pr => pr.owner === foe && !pr.muerto && Math.hypot(pr.x - me.cx, pr.y - me.cy) < 260)) || (ve && d > 90 && d < 300 && hpf < .7)); }
      if (i === 2) ok = !res && ve && d <= 200 && (hpf < .85 || foe.hp > foe.maxHp * .5);
    }
    if (ck === 'gael') {
      const realm = zonas.some(z => z.encierro);
      if (i === 0) ok = ve && d <= 135;                                   // mazazo: lo lanza cuando el rival está cerca
      if (i === 1) ok = projs.some(pr => pr.owner === foe && !pr.muerto && Math.hypot(pr.x - me.cx, pr.y - me.cy) < 170) || (ve && d < 120 && (hpf < .8 || foe.hp > foe.maxHp * .5));
      if (i === 2) ok = !realm && ve && d <= 200 && (hpf < .85 || foe.hp > foe.maxHp * .45);
    }
    if (ck === 'skye') {
      if (i === 0) ok = ve && d <= sk.rango * .9 && d > 80 && !me.ocupado;                    // rayo sostenido: mejor a media/larga distancia (de cerca lo esquivan)
      if (i === 1) ok = ve && ((d < 150 && hpf < .85) || (d < 105));                            // estela: para escapar cuando el rival se pega
      if (i === 2) ok = ve && d <= sk.rango * .85 && d > 140;                                  // aniquilación: a distancia
    }
    if (ck === 'jexar') {
      const ts = zonas.filter(z => z.torreta && z.dueno === me && z.t > 0), muro = zonas.some(z => z.muroJx && z.dueno === me && z.t > 0), pyr = projs.some(pr => pr.owner === foe && !pr.muerto && Math.hypot(pr.x - me.cx, pr.y - me.cy) < 230);
      if (i === 0) ok = ve && d <= 330 && (ts.length < 2 || ts.some(z => z.t < 120));        // torreta: siempre tiene 2 en pie
      if (i === 1) ok = !muro && (pyr || (ve && d > 90 && d < 230 && hpf < .75));            // muro: contra proyectiles o para frenar al rival cuando va perdiendo
      if (i === 2) ok = ve && d <= sk.rango * .92 && (ts.length >= 1 || muro || (me.s && me.s.chatarra >= 3));
    }
    if (ck === 'iskander') {
      const ss = me.s || {}, fren = ss.fren > 0, mk = ss.mk && !ss.mk.en.dead ? ss.mk : null, hat = !!ss.hat;
      if (i === 0) ok = !hat && ve && d <= sk.rango * .95 && d > 60 && !(mk && mk.t > 90);               // marca: de lejos, y no la repite si aún sigue activa
      if (i === 1) ok = !hat && ve && d <= 100 && !fren;                                                    // sombrero: en cuanto el rival se pega
      if (i === 2) ok = !fren && ve && d <= 260 && hpf < .45;                                           // furia: con poca vida (también se enciende sola al caer)
    }
    if (ck === 'heilin') {
      if (i === 0) ok = ve && d > 110 && d <= sk.rango;                                            // parpadeo: para pegarse al rival (y cortarlo por detrás)
      if (i === 1) ok = ve && d > 120 && d <= sk.rango * .9;                                       // arrastre: lo trae a puñetazos
      if (i === 2) ok = ve && d <= sk.rango * .85 && (hpf < .55 || foe.hp > foe.maxHp * .35);      // triple grieta
    }
    if (ck === 'noa') {
      const libre = !(me.s && me.s.fm) || me.s.ft < 60, tira = !!foe.A && foe.A.tipo === 'rango';
      if (i === 0) ok = libre && ve && d <= 260;                                                           // osito: rápido, de cerca o a media distancia
      if (i === 1) ok = libre && ve && tira && d > 150 && d < 420;                                         // mimetismo: contra tiradores, para acercarse sin que la vean
      if (i === 2) ok = libre && ve && (d <= 110 || (hpf < .5 && d <= 200));                               // titán: pegada al rival
    }
    if (ck === 'eiden') {
      const cl = eiClones(me);
      if (i === 0) ok = ve && d <= 380 && cl.length < 2;                                                   // duplicados: si no tiene clones
      if (i === 1) ok = cl.length >= 1 && cl.some(z => Math.hypot(z.x - foe.cx, z.y - foe.cy) < 70);       // detonación: cuando sus clones ya están pegados al rival
      if (i === 2) ok = ve && d <= 360 && cl.length < 3 && (hpf < .8 || foe.hp > foe.maxHp * .4);          // legión
    }
    if (ok) { useSkill(me, i); break; }
  }
}

// ───────────────────────────────────────────────────────
//  TECLAS, ATASCOS Y BUCLE
// ───────────────────────────────────────────────────────
function iaTeclas(b) {
  const me = b.me, K = b.K; let dx = 0, dy = 0;
  if (b.nudgeT > 0) { dx = b.nudge[0]; dy = b.nudge[1]; b.nudgeT--; }
  else if (b.esqT > 0) { dx = b.esq[0] * 50; dy = b.esq[1] * 50; b.esqT--; }
  else if (b.mv) { dx = b.mv[0] - me.cx; dy = b.mv[1] - me.cy; }
  // 8 direcciones; el eje menor también se pulsa si pesa un poco (así se despega de las esquinas de las rocas)
  const a = Math.abs(dx), c = Math.abs(dy), vx = a > 2 && (a >= .4142 * c || (a > 5 && a >= .1 * c)), vy = c > 2 && (c >= .4142 * a || (c > 5 && c >= .1 * a));
  keys[K[0]] = vy && dy < 0; keys[K[1]] = vy && dy > 0; keys[K[2]] = vx && dx < 0; keys[K[3]] = vx && dx > 0;
  b.quiere = !!(keys[K[0]] || keys[K[1]] || keys[K[2]] || keys[K[3]]);
}
// Si quiere moverse pero casi no avanza en 15 frames, se sacude hacia un lado libre y calcula otra ruta
function iaAtasco(b) {
  const me = b.me; if (frame % 15 !== (b.off % 15)) return;
  const q = b.at; b.at = { x: me.cx, y: me.cy, quiere: b.quiere };
  if (q && q.quiere && b.quiere && b.nudgeT <= 0 && me.stun <= 0 && me.rooted <= 0 && !me.imp && me.ocupado <= 0 && !me.jumping && !(me.s && me.s.inmov > 0) && Math.hypot(me.cx - q.x, me.cy - q.y) < 4) {
    const t = b.mv ? Math.atan2(b.mv[1] - me.cy, b.mv[0] - me.cx) : 0; let mejor = null, ms = -9;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4; if (!iaLibreDir(me, a, 26)) continue;
      const s = Math.cos(a - t) + Math.random() * .8; if (s > ms) { ms = s; mejor = a; }
    }
    const a = mejor === null ? Math.random() * Math.PI * 2 : mejor;
    b.nudge = [Math.cos(a) * 50, Math.sin(a) * 50]; b.nudgeT = 12; b.path = null; b.atascos++;
  }
}

function iaCrearBot(me, foe, K, dif) {
  return { me, foe, K, dif: IA_DIFS[dif] || IA_DIFS.normal, off: me.isP1 ? 0 : 3, modo: 'objetivo', obj: null, objF: -999, huyendo: false, ult: null, mv: null,
    path: null, pi: 0, planF: -99, planG: [0, 0], atajoF: -9, sg: Math.random() < .5 ? 1 : -1, sgT: 30, esqT: 0, esqF: -99, esq: [0, 0], nudgeT: 0, nudge: [0, 0],
    at: null, quiere: false, atascos: 0, ve: false, d: 9999, quiereTorre: false, cJ: 2.8, estrK: null, estrF: -99, estrP: null };
}
function iaIniciar(opts) {
  opts = opts || {}; IA.bots = []; IA_NAV.libre = null; iaNavInit();
  const b2 = iaCrearBot(p2, p1, ['ia2_u', 'ia2_d', 'ia2_l', 'ia2_r'], opts.dif2 || 'normal'); IA.bots.push(b2);
  if (opts.ia1) IA.bots.push(iaCrearBot(p1, p2, ['ia1_u', 'ia1_d', 'ia1_l', 'ia1_r'], opts.dif1 || 'normal'));
  for (const b of IA.bots) { b.cJ = b.dif.jungla; b.quiereTorre = Math.random() < b.dif.prefTorre; }
}
function iaPaso(b) {
  const me = b.me, K = b.K;
  if (me.dead) { for (const k of K) keys[k] = false; b.path = null; b.mv = null; b.obj = null; return; }
  if ((frame + b.off) % b.dif.decide === 0 || !b.obj) iaDecidir(b);
  iaEsquivar(b);
  iaMeta(b);
  iaHabilidades(b);
  iaAtasco(b);
  iaTeclas(b);
}
function iaTurno() { for (const b of IA.bots) iaPaso(b); }
