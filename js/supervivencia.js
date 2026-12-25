// ═══════════════════════════════════════════════════════════════════
//  MODO SUPERVIVENCIA — "La Horda Negra"
//
//  Tú (p1) estás solo en un mapa libre lleno de obstáculos. Desde fuera de la pantalla aparecen pingüinos NEGROS que van a por ti.
//  Con el paso del tiempo todo se vuelve más peligroso: salen más y más rápido, más fuertes, llegan tipos nuevos y,
//  cada minuto, una oleada; a los 4:00 aparece el Rey Negro (y luego cada 3:00). No hay final: gana quien aguanta más.
//
//  CÓMO ENCAJA CON EL MOTOR (pvp.js)
//    · MUNDO = { sv: true, … } activa este modo. En ese caso pvp.js llama a actualizarSV() y dibujarSV() (más abajo).
//    · Los pingüinos negros son "personajes" completos (tienen vida, estados, ataque normal…), así que TODAS las
//      habilidades de los personajes funcionan contra ellos: enemigoDe(p) devuelve el más cercano y areaDano(),
//      los proyectiles y los efectos golpean a toda la horda (ver pvp.js: enemigosDe, enZona, areaDano, _extender).
//    · Este archivo no sabe nada de cada personaje: solo del mapa, la horda y el director de dificultad.
//
//  PARA AJUSTAR EL MODO toca las tablas de abajo: SV (mapa y ritmo), SV_TIPOS (los enemigos) y svDirector() (cuánto aparece).
// ═══════════════════════════════════════════════════════════════════

const SV = {
  W: 1760, H: 1100,          // tamaño del mapa (la pantalla ve 860×520: cámara que te sigue)
  CELDA: 20,                 // malla del mapa de rutas
  OLEADA_CADA: 3600,         // frames entre oleadas (60 fps → 1 minuto)
  PELIGRO_CADA: 1800,        // el "nivel de peligro" sube cada 30 s
  JEFE_PRIMERO: 14400,       // el Rey Negro llega a los 4:00…
  JEFE_CADA: 10800,          // …y vuelve cada 3:00
  REGEN: .02, REGEN_ESPERA: 150,   // fuera de combate (nadie a menos de 230 px durante 2,5 s) te recuperas un 2 % de la vida máxima por segundo
  PESCADO_CURA: .16,         // un pescado cura el 16 % de tu vida máxima
  PESCADO_T: 900,            // y dura 15 s en el suelo
  POZAS: 7,                  // pozas de pesca repartidas por el mapa: cada una saca un pescado cada cierto tiempo…
  POZA_ESPERA: 1500,         // …25 s después de que te lo comas (la 1.ª vez salen entre los 5 y los 15 s)
  POZA_CURA: .08,            // y un pescado de poza cura POCO: el 8 % de tu vida máxima (el que sueltan los enemigos cura el 16 %)
  CAP_BASE: 4, CAP_MIN: 4.4, // máximo de enemigos vivos = CAP_BASE + CAP_MIN·minutos (+ algo más con el tiempo)
  RITMO_BASE: .26, RITMO_MIN: .3,   // enemigos que aparecen por segundo = RITMO_BASE + RITMO_MIN·minutos
};

// Los enemigos. `desde` = frame en que empiezan a salir · `peso` = qué tan seguido salen (+ `pesoMin` por cada minuto).
//   hp / spd / A (su ataque normal: tipo, alcance, cd, dano) son los de tiempo 0; el director los sube con el tiempo.
//   dist = a qué distancia se queda del jugador (solo los de rango) · pesc = probabilidad de soltar un pescado que cura
const SV_TIPOS = {
  negro:     { n: 'Pingüino Negro', hp: 48,  spd: 2.0, esc: 1,    xp: 12, desde: 0,     peso: 10, pesoMin: 0,   pesc: .06,
               A: { tipo: 'melee', alcance: 18, cd: 60, dano: 5 }, hat: '#241a38', body: '#0b0b14', ojo: '#ff3b3b', col: '#9b2bd6' },
  sombra:    { n: 'Sombra',         hp: 34,  spd: 3.15, esc: .88, xp: 9,  desde: 2400,  peso: 3,  pesoMin: .9,  pesc: .05,
               A: { tipo: 'melee', alcance: 18, cd: 40, dano: 4 }, hat: '#14122a', body: '#06060c', ojo: '#ff7a3b', col: '#4f6bff', aviso: '🌑 ¡Llegan las Sombras! Son muy rápidas' },
  acechador: { n: 'Acechador',      hp: 46,  spd: 1.8, esc: 1,    xp: 15, desde: 5400,  peso: 2,  pesoMin: .9,  pesc: .1,  dist: 200,
               A: { tipo: 'rango', alcance: 270, cd: 100, dano: 5, vel: 7.2, r: 4.2, col: '#d36bff', proy: 'oscuro' }, hat: '#2a1148', body: '#0d0814', ojo: '#e06bff', col: '#c04bff', aviso: '🏹 ¡Acechadores! Disparan desde lejos' },
  bruto:     { n: 'Bruto',          hp: 320, spd: 1.45, esc: 1.5, xp: 40, desde: 8100,  peso: .8, pesoMin: .5,  pesc: .5,
               A: { tipo: 'melee', alcance: 26, cd: 88, dano: 22 }, hat: '#3a1424', body: '#10080c', ojo: '#ff2a2a', col: '#ff3b5c', aviso: '🪨 ¡Brutos! Lentos, duros y pegan fuerte' },
  bomba:     { n: 'Kamikaze',       hp: 30,  spd: 3.0, esc: .95,  xp: 10, desde: 10800, peso: 1.4, pesoMin: .6, pesc: 0,
               A: { tipo: 'melee', alcance: 16, cd: 999, dano: 24 }, hat: '#5a1a10', body: '#140806', ojo: '#ffd23b', col: '#ff7a2a', aviso: '💣 ¡Kamikazes! Corre cuando se enciendan' },
  jefe:      { n: 'Rey Negro',      hp: 1700, spd: 1.9, esc: 1.95, xp: 300, desde: 1e9, peso: 0, pesoMin: 0,   pesc: 0,
               A: { tipo: 'melee', alcance: 34, cd: 66, dano: 27 }, hat: '#4a1560', body: '#07040c', ojo: '#ff2a2a', col: '#ff2fd0', aviso: '👑 ¡EL REY NEGRO!' },
};
const SV_DEF = { key: 'negro', nombre: 'Pingüino Negro', categoria: 'guerrero', arena: { dibujo: {} } };
// habilidades de relleno (Leyla/Thalia miran las del rival): no se pueden copiar y no hacen nada
const SV_SKILLS = [0, 1, 2].map(() => ({ e: '🖤', n: 'Garra', cd: 600, rango: 0, dano: 0, golpes: 0, col: '#9b2bd6', copiable: false, usar() { return false; } }));

let SVX = null;   // todo lo de la partida actual (null fuera de Supervivencia)

// ───────────────────────────────────────────────────────
//  MAPA: obstáculos y rutas
// ───────────────────────────────────────────────────────
function svDentro(x, y, w, h) { return x >= 36 && y >= 36 && x + w <= CW - 36 && y + h <= CH - 36; }
function svSpawn(isP1) { return isP1 ? { x: SV.W / 2 - CS / 2, y: SV.H / 2 - CS / 2 } : { x: -500, y: -500 }; }

// Rocas, bloques y arbustos repartidos con semilla (siempre queda espacio de sobra para pasar)
function svGenerar(idEsc, semilla) {
  const rng = escRng(9100 + ESC_ORDEN.indexOf(idEsc) * 97 + (semilla | 0)), R = (a, b) => a + rng() * (b - a);
  const W = [{ x: 0, y: 0, w: SV.W, h: 36 }, { x: 0, y: SV.H - 36, w: SV.W, h: 36 }, { x: 0, y: 0, w: 36, h: SV.H }, { x: SV.W - 36, y: 0, w: 36, h: SV.H }], B = [], todos = [];
  const cx = SV.W / 2, cy = SV.H / 2;
  const choca = (r, gap) => todos.some(o => { const g = (o.t && r.t) ? gap : Math.min(gap, 6); return r.x < o.x + o.w + g && r.x + r.w + g > o.x && r.y < o.y + o.h + g && r.y + r.h + g > o.y; });
  const lejosDelInicio = r => Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy) > 190 + Math.max(r.w, r.h) / 2;
  const poner = (r, lista, gap) => {
    if (r.x < 70 || r.y < 70 || r.x + r.w > SV.W - 70 || r.y + r.h > SV.H - 70 || !lejosDelInicio(r) || choca(r, gap)) return false;
    lista.push(r); todos.push(r); return true;
  };
  for (let n = 0, t = 0; n < 38 && t < 9000; t++) {                       // rocas (alargadas) y bloques
    const roca = rng() < .62, vert = rng() < .5; let w, h;
    if (roca) { w = R(64, 124); h = R(34, 54); if (vert) [w, h] = [h, w]; } else { w = h = R(50, 74); }
    if (poner({ x: R(70, SV.W - 70 - w), y: R(70, SV.H - 70 - h), w, h, t: roca ? 'rock' : 'ice' }, W, 62)) n++;
  }
  for (let n = 0, t = 0; n < 12 && t < 6000; t++) {                       // arbustos (solo de adorno en este modo)
    const w = R(84, 140), h = R(64, 96);
    if (poner({ x: R(70, SV.W - 70 - w), y: R(70, SV.H - 70 - h), w, h }, B, 10)) n++;
  }
  const P = [];                                                           // pozas de pesca: charcos por donde se camina, lejos de rocas y arbustos y entre sí
  for (let t = 0; P.length < SV.POZAS && t < 5000; t++) {
    const x = R(120, SV.W - 120), y = R(120, SV.H - 120), r = { x: x - 34, y: y - 26, w: 68, h: 52 };
    if (Math.hypot(x - cx, y - cy) < 200 || choca(r, 40) || P.some(q => Math.hypot(q.x - x, q.y - y) < 330)) continue;
    P.push({ x, y });
  }
  return { walls: W, bushes: B, pozas: P };
}

// Mapa de rutas (malla de 20 px): celdas por donde NO cabe un pingüino, y distancia de cada celda hasta el jugador
function svFlujoIniciar() {
  const nx = Math.ceil(CW / SV.CELDA), ny = Math.ceil(CH / SV.CELDA), G = { nx, ny, bloq: new Uint8Array(nx * ny), dist: new Int16Array(nx * ny), cola: new Int32Array(nx * ny) };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) G.bloq[j * nx + i] = hitW(i * SV.CELDA + SV.CELDA / 2 - 15, j * SV.CELDA + SV.CELDA / 2 - 15, 30, 30) ? 1 : 0;
  SVX.g = G;
}
const SV_VEC8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
function svFlujo() {
  const G = SVX.g, nx = G.nx, ny = G.ny, dist = G.dist, cola = G.cola;
  dist.fill(-1);
  const ci = clamp(Math.floor(p1.cx / SV.CELDA), 0, nx - 1), cj = clamp(Math.floor(p1.cy / SV.CELDA), 0, ny - 1);
  let h = 0, t = 0; cola[t++] = cj * nx + ci; dist[cj * nx + ci] = 0;
  while (h < t) {
    const c = cola[h++], i = c % nx, j = (c / nx) | 0, d = dist[c] + 1;
    for (let k = 0; k < 8; k++) {
      const v = SV_VEC8[k], ni = i + v[0], nj = j + v[1]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
      const n = nj * nx + ni; if (dist[n] !== -1 || G.bloq[n]) continue;
      if (v[0] && v[1] && (G.bloq[j * nx + ni] || G.bloq[nj * nx + i])) continue;       // no cortar esquinas
      dist[n] = d; cola[t++] = n;
    }
  }
  G.ult = frame;
}
// Hacia dónde ir desde donde está `m` para llegar al jugador rodeando los obstáculos (vector unitario, o null)
function svFlujoDir(m) {
  const G = SVX.g, nx = G.nx, ny = G.ny, i = clamp(Math.floor(m.cx / SV.CELDA), 0, nx - 1), j = clamp(Math.floor(m.cy / SV.CELDA), 0, ny - 1), d0 = G.dist[j * nx + i];
  let bd = d0 >= 0 ? d0 : 1e9, bi = -1, bj = -1;
  for (let k = 0; k < 8; k++) {
    const v = SV_VEC8[k], ni = i + v[0], nj = j + v[1]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
    const dn = G.dist[nj * nx + ni]; if (dn < 0 || dn >= bd) continue;
    if (v[0] && v[1] && (G.bloq[j * nx + ni] || G.bloq[nj * nx + i])) continue;
    bd = dn; bi = ni; bj = nj;
  }
  if (bi < 0) return null;
  const dx = bi * SV.CELDA + SV.CELDA / 2 - m.cx, dy = bj * SV.CELDA + SV.CELDA / 2 - m.cy, l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}
// ¿hay línea recta libre hasta el jugador? (se recalcula cada 8 fotogramas)
function svLinea(m) {
  if (m._los === undefined || (frame + m.id) % 8 === 0) {
    const dx = p1.cx - m.cx, dy = p1.cy - m.cy, d = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(d / 14)); let ok = true;
    for (let q = 1; q < n && ok; q++) if (hitW(m.cx + dx * q / n - 14, m.cy + dy * q / n - 14, 28, 28)) ok = false;
    m._los = ok;
  }
  return m._los;
}

// ───────────────────────────────────────────────────────
//  LA HORDA
// ───────────────────────────────────────────────────────
// Cuánto más fuertes son con el tiempo
function svEscala() {
  const min = frame / 3600;
  return { min, hp: 1 + .12 * min + .004 * min * min, dmg: 1 + .07 * min, spd: Math.min(1.28, 1 + .02 * min) };
}
function svPeligro() { return 1 + Math.floor(frame / SV.PELIGRO_CADA); }
function svVivos() { let n = 0; for (const h of HORDA) if (!h.dead) n++; return n; }

// El más cercano a `p` (a ti, tu rival; para ellos, tú). Es lo que devuelve enemigoDe() en este modo.
function svObjetivo(p) {
  if (p !== p1) return (p.horda && p.charm) ? svRivalAliado(p) : p1;
  if (_foco && _foco.f === frame && _foco.src === p1 && !_foco.e.dead) return _foco.e;
  if (p1._edF === frame && p1._ed && !p1._ed.dead) return p1._ed;
  let m = null, md = 1e12;
  for (let i = 0; i < HORDA.length; i++) {
    const h = HORDA[i]; if (h.dead || h.guardado || aliados(p1, h)) continue;
    const d = (h.cx - p1.cx) * (h.cx - p1.cx) + (h.cy - p1.cy) * (h.cy - p1.cy); if (d < md) { md = d; m = h; }
  }
  p1._edF = frame; p1._ed = m || p2; return p1._ed;
}

// Aliado controlado (Thalia): el pingüino negro hostil más cercano (a menos de 420 px). Si no hay ninguno, devuelve a p1 (es su dueña: no la ataca).
function svRivalAliado(m) {
  if (m._edF === frame && m._ed && !m._ed.dead && !m._ed.charm) return m._ed;
  let t = null, md = 420 * 420;
  for (let i = 0; i < HORDA.length; i++) {
    const h = HORDA[i]; if (h === m || h.dead || h.charm || h.nace > 0) continue;
    const d = (h.cx - m.cx) * (h.cx - m.cx) + (h.cy - m.cy) * (h.cy - m.cy); if (d < md) { md = d; t = h; }
  }
  m._edF = frame; m._ed = t || p1; return m._ed;
}

function svMk(tipo, x, y, o) {
  o = o || {};
  const T = SV_TIPOS[tipo], K = svEscala(), hp = Math.round(T.hp * K.hp * (o.hpK || 1));
  return {
    ck: 'negro', def: SV_DEF, rol: {}, A: Object.assign({}, T.A), skills: SV_SKILLS, name: T.n, icon: '🖤', color: T.col, hat: T.hat, body: T.body,
    x, y, facing: 1, isP1: false, horda: true, tipo, id: (SVX.nid = (SVX.nid || 0) + 1),
    hp, maxHp: hp, baseHp: hp, spd: T.spd * K.spd, lvl: 99, xp: 0, dmgMult: K.dmg * (o.dmgK || 1),
    cd: [0, 0, 0], atkT: 25 + Math.floor(Math.random() * 30), fx: {}, rooted: 0, stun: 0, dots: [], escudo: 0, escudoT: 0, mojado: 0,
    dodging: false, dodgeT: 0, jumping: false, imp: null, salto: null, invincible: 24,
    esqProy: 0, inmuneA: null, ocupado: 0, liquido: 0, escala: T.esc || 1,
    dead: false, rT: 0, inBushLast: false, s: {}, xpDa: T.xp, nace: 24, _hp0: hp, flash: 0,
    get cx() { return this.x + CS / 2; }, get cy() { return this.y + CS / 2; },
  };
}
function svNace(tipo, x, y, o) {
  const m = svMk(tipo, x, y, o); HORDA.push(m); p1._edF = -1;
  for (let i = 0; i < 7; i++) addPt(m.cx, m.cy, i % 2 ? '#2a1a44' : T_COL(tipo), (Math.random() - .5) * 3, -Math.random() * 2.4, 3, 24);
  return m;
}
function T_COL(tipo) { return SV_TIPOS[tipo].col; }

// Un punto libre fuera de pantalla, a dMin–dMax píxeles del jugador
function svPuntoNace(dMin, dMax, ang0, ancho) {
  for (let i = 0; i < 28; i++) {
    const a = ang0 === undefined ? Math.random() * Math.PI * 2 : ang0 + (Math.random() - .5) * ancho, d = dMin + Math.random() * (dMax - dMin);
    const x = p1.cx + Math.cos(a) * d - CS / 2, y = p1.cy + Math.sin(a) * d - CS / 2;
    if (x < 64 || y < 64 || x > CW - 64 - CS || y > CH - 64 - CS || hitW(x, y, CS, CS)) continue;
    return { x, y };
  }
  for (let i = 0; i < 80; i++) {
    const x = rnd(64, CW - 64 - CS), y = rnd(64, CH - 64 - CS);
    if (!hitW(x, y, CS, CS) && Math.hypot(x + CS / 2 - p1.cx, y + CS / 2 - p1.cy) > 400) return { x, y };
  }
  return null;
}
// Qué tipo sale ahora (según el tiempo y su peso)
function svElegirTipo() {
  const min = frame / 3600; let tot = 0; const ws = [];
  for (const k in SV_TIPOS) { const T = SV_TIPOS[k]; const w = (frame >= T.desde && T.peso > 0) ? T.peso + T.pesoMin * min : 0; ws.push([k, w]); tot += w; }
  let r = Math.random() * tot;
  for (const [k, w] of ws) { r -= w; if (r <= 0 && w > 0) return k; }
  return 'negro';
}

function svAnuncio(txt, sub, col) { if (SVX) SVX.anuncio = { txt, sub, col: col || '#ffd166', t: 240 }; }

// El director: cuántos salen, cuándo y de qué tipo
function svDirector() {
  const S = SVX, min = frame / 3600;
  if (S.finT) return;
  const cap = Math.min(90, Math.round(SV.CAP_BASE + SV.CAP_MIN * min + .15 * min * min));
  S.acum += (SV.RITMO_BASE + SV.RITMO_MIN * min) / 60;
  if (frame > 0 && frame % SV.OLEADA_CADA === 0) svOleada(Math.floor(frame / SV.OLEADA_CADA));
  if (frame >= SV.JEFE_PRIMERO && (frame - SV.JEFE_PRIMERO) % SV.JEFE_CADA === 0) svJefe(Math.floor((frame - SV.JEFE_PRIMERO) / SV.JEFE_CADA));
  while (S.acum >= 1) {
    S.acum -= 1;
    if (svVivos() >= cap) { S.acum = Math.min(S.acum, 1); break; }
    const pt = svPuntoNace(450, 680); if (pt) svNace(svElegirTipo(), pt.x, pt.y);
  }
}
function svOleada(n) {
  const cant = Math.min(36, 5 + 3 * n), ang = Math.random() * Math.PI * 2;
  svAnuncio('🌊 ¡OLEADA ' + n + '!', cant + ' pingüinos negros vienen juntos', '#ff9a4c');
  for (let i = 0; i < cant; i++) { const pt = svPuntoNace(460, 640, ang, 1.5); if (pt) svNace(svElegirTipo(), pt.x, pt.y); }
  shk(5, 14); sfx('wave');
}
function svJefe(k) {
  const pt = svPuntoNace(480, 640); if (!pt) return;
  const hpK = 1 + .7 * k;
  const m = svNace('jefe', pt.x, pt.y, { hpK, dmgK: 1 + .2 * k });
  m.nace = 50; m.invincible = 50; m.cdEsp = 240; m.cdInv = 420; m.cdEmb = 300; m.jefeN = k + 1;
  svAnuncio('👑 ¡EL REY NEGRO!', 'Aguanta sus embestidas y no te quedes quieto', '#ff2fd0');
  shk(8, 22); sfx('boom');
}

// ── Comportamiento de cada pingüino negro ──
const SV_REVELA_ATAQUE = 170;   // un invisible que ataca solo es notado por los enemigos a menos de esta distancia
function svIA(m) {
  if (m.hp < m._hp0) m.flash = 6; m._hp0 = m.hp; if (m.flash > 0) m.flash--;
  if (m.dead || p1.dead) return;
  if (m.nace > 0) { m.nace--; return; }
  if (m.charm) { svIAAliado(m, SV_TIPOS[m.tipo]); return; }          // controlado por Thalia: pelea de su lado
  const T = SV_TIPOS[m.tipo], dx0 = p1.cx - m.cx, dy0 = p1.cy - m.cy, d = Math.hypot(dx0, dy0) || 1;
  // Si p1 es INVISIBLE (Kova) o va camuflado (Noa), no lo ven: dejan de perseguirlo y deambulan (a menos de INVIS_REVELA px sí lo notan)
  if ((p1.invis > 0 || p1.camu > 0) && d >= INVIS_REVELA && (!(p1.revela > 0) || d > SV_REVELA_ATAQUE)) {   // (si acaba de atacar, solo la notan los que están cerca)
    if (m.dead || m.jumping || m.imp || m.stun > 0 || m.rooted > 0 || m.ocupado > 0 || m.liquido > 0 || m.encanto) return;
    const a = ((m.id || 0) * 2.399 + Math.floor(frame / 150) * 1.7) % 6.283, sp = m.spd * .3 * mult(m, 'slow'), ox0 = m.x, oy0 = m.y;
    if (m.tipo !== 'jefe') { mover(m, Math.cos(a) * sp, Math.sin(a) * sp); if (m.x !== ox0 || m.y !== oy0) m._fm = frame; }
    m.facing = Math.cos(a) >= 0 ? 1 : -1; return;
  }
  // kamikaze: se enciende al acercarse y explota
  if (m.tipo === 'bomba') {
    if (m.fuse > 0) { if (--m.fuse === 0) { svExplota(m); return; } }
    else if (d < 50 && !(m.stun > 0)) { m.fuse = 34; m.ocupado = Math.max(m.ocupado, 34); addFl(m.cx, m.cy - 20, '💣 ¡¡TIC TIC!!', '#ffd23b'); sfx('frenzy'); }
  }
  if (m.tipo === 'jefe') svJefeIA(m, d);
  if (m.dead || m.jumping || m.imp || m.stun > 0 || m.rooted > 0 || m.ocupado > 0 || m.liquido > 0) return;
  if (m.encanto) {                                                     // encantado (Banz): camina despacio hacia quien lo encanta
    const q = m.encanto.por, ex = q.cx - m.cx, ey = q.cy - m.cy, ed = Math.hypot(ex, ey) || 1;
    if (ed > CS * 1.1) { const sp = m.spd * ENCANTO_VEL * mult(m, 'slow'); mover(m, ex / ed * sp, ey / ed * sp); m._fm = frame; }
    m.facing = ex >= 0 ? 1 : -1; return;
  }
  m.facing = dx0 >= 0 ? 1 : -1;
  const hacia = () => (d < 80 || svLinea(m)) ? [dx0 / d, dy0 / d] : (svFlujoDir(m) || [dx0 / d, dy0 / d]);
  let ux = 0, uy = 0, k = 1;
  if (T.dist) {                                                   // a distancia: mantiene su distancia y se mueve de lado
    if (d > T.dist + 30) [ux, uy] = hacia();
    else if (d < T.dist - 60) { ux = -dx0 / d; uy = -dy0 / d; }
    else { if (!m.lado || frame % 110 === 0) m.lado = Math.random() < .5 ? 1 : -1; ux = -dy0 / d * m.lado; uy = dx0 / d * m.lado; k = .5; }
  } else {
    if (d <= m.A.alcance + CS * .5 - 4) return;                        // ya está encima: ataca
    [ux, uy] = hacia();
  }
  // separación: no se amontonan en el mismo punto
  let sx = 0, sy = 0;
  for (let i = 0; i < HORDA.length; i++) {
    const o = HORDA[i]; if (o === m || o.dead) continue;
    const ox = m.cx - o.cx, oy = m.cy - o.cy; if (Math.abs(ox) > 26 || Math.abs(oy) > 26) continue;
    const od = Math.hypot(ox, oy) || .01; if (od < 26) { sx += ox / od * (26 - od) / 26; sy += oy / od * (26 - od) / 26; }
  }
  ux += sx * 1.1; uy += sy * 1.1;
  // atasco: si no avanza, prueba de lado un momento
  if (m._nud > 0) { m._nud--; ux = m._nx; uy = m._ny; }
  const ul = Math.hypot(ux, uy) || 1, sp = m.spd * k * mult(m, 'vel') * mult(m, 'slow'), ox0 = m.x, oy0 = m.y;
  mover(m, ux / ul * sp, uy / ul * sp);
  if (m.x !== ox0 || m.y !== oy0) m._fm = frame;
  if (frame % 20 === (m.id % 20)) {
    if (m._px !== undefined && Math.hypot(m.x - m._px, m.y - m._py) < sp * 6 && d > 70 && !T.dist) { const a = Math.random() * 6.283; m._nud = 18; m._nx = Math.cos(a); m._ny = Math.sin(a); }
    m._px = m.x; m._py = m.y;
  }
  m.recorrido = (m.recorrido || 0) + Math.hypot(m.x - ox0, m.y - oy0);
}

// Aliado forzado (Thalia): ataca a los demás pingüinos negros (los hostiles más cercanos); si no hay ninguno cerca, te sigue sin atacarte.
function svIAAliado(m, T) {
  const t = svObjetivo(m), hostil = t !== p1, dx0 = t.cx - m.cx, dy0 = t.cy - m.cy, d = Math.hypot(dx0, dy0) || 1;
  if (m.tipo === 'bomba') {                                            // el kamikaze aliado explota sobre los hostiles
    if (m.fuse > 0) { if (--m.fuse === 0) { svExplota(m); return; } }
    else if (hostil && d < 50 && !(m.stun > 0)) { m.fuse = 34; m.ocupado = Math.max(m.ocupado, 34); addFl(m.cx, m.cy - 20, '💣 ¡¡TIC TIC!!', '#ffd23b'); sfx('frenzy'); }
  }
  if (m.dead || m.jumping || m.imp || m.stun > 0 || m.rooted > 0 || m.ocupado > 0 || m.liquido > 0 || m.encanto) return;
  m.facing = dx0 >= 0 ? 1 : -1;
  let ux = 0, uy = 0;
  if (!hostil) { if (d < 90) return; if (d < 80 || svLinea(m)) { ux = dx0 / d; uy = dy0 / d; } else { const f = svFlujoDir(m); ux = f ? f[0] : dx0 / d; uy = f ? f[1] : dy0 / d; } }
  else if (T.dist) { if (d <= m.A.alcance * .8) return; ux = dx0 / d; uy = dy0 / d; }            // a distancia: se acerca hasta tener tiro
  else { if (d <= m.A.alcance + CS * .5 - 4) return; ux = dx0 / d; uy = dy0 / d; }               // cuerpo a cuerpo: se pega y golpea
  let sx = 0, sy = 0;                                                  // separación: no se amontonan
  for (let i = 0; i < HORDA.length; i++) {
    const o = HORDA[i]; if (o === m || o.dead) continue;
    const ox = m.cx - o.cx, oy = m.cy - o.cy; if (Math.abs(ox) > 26 || Math.abs(oy) > 26) continue;
    const od = Math.hypot(ox, oy) || .01; if (od < 26) { sx += ox / od * (26 - od) / 26; sy += oy / od * (26 - od) / 26; }
  }
  ux += sx * 1.1; uy += sy * 1.1;
  const ul = Math.hypot(ux, uy) || 1, sp = m.spd * 1.15 * mult(m, 'vel') * mult(m, 'slow'), ox0 = m.x, oy0 = m.y;   // un poco más rápidos: vienen a ayudar
  mover(m, ux / ul * sp, uy / ul * sp);
  if (m.x !== ox0 || m.y !== oy0) m._fm = frame;
  m.recorrido = (m.recorrido || 0) + Math.hypot(m.x - ox0, m.y - oy0);
}

function svExplota(m) {
  explosion(m.cx, m.cy, '#ff7a2a'); anillo(m.cx, m.cy, 74, '#ff7a2a', 16); shk(4, 9); sfx('bomb');
  for (let i = 0; i < 12; i++) addPt(m.cx, m.cy, i % 2 ? '#ffd23b' : '#ff5a1a', (Math.random() - .5) * 7, (Math.random() - .5) * 7, 3.6, 28);
  areaDano(m, m.cx, m.cy, 74, m.A.dano);
  m.dead = true; m.hp = 0;
}

// El Rey Negro: embiste, pisa con aviso en el suelo y llama refuerzos
function svJefeIA(m, d) {
  if (m.ocupado > 0 || m.stun > 0 || m.imp) return;
  if (m.cdEsp > 0) m.cdEsp--; if (m.cdInv > 0) m.cdInv--; if (m.cdEmb > 0) m.cdEmb--;
  if (m.cdEsp <= 0 && d < 150) {                                       // pisotón
    m.cdEsp = 300; m.ocupado = 44; const x = m.cx, y = m.cy, K = 1 + (m.jefeN || 1) * .08;
    addFl(m.cx, m.cy - 30, '💥 ¡PISOTÓN!', '#ff2fd0');
    telegrafo(x, y, 118, 44, '#ff2fd0', () => { if (m.dead) return; addFx(x, y, '#ff2fd0', 'shockwave'); shk(7, 16); sfx('quake'); areaDano(m, x, y, 118, m.A.dano * 1.5 * K); }, m);
  } else if (m.cdEmb <= 0 && d > 210 && d < 520 && svLinea(m)) {       // embestida
    m.cdEmb = 420; m.ocupado = 26; const a = Math.atan2(p1.cy - m.cy, p1.cx - m.cx);
    addFl(m.cx, m.cy - 30, '⚡ ¡EMBESTIDA!', '#ff2fd0'); sfx('dash_hit');
    luego(26, () => { if (m.dead) return; dash(m, { ang: a, dist: Math.min(360, d + 60), frames: 24, alFrame(e) { if (!e._tocado && Math.hypot(p1.cx - e.cx, p1.cy - e.cy) < 34) { e._tocado = true; dmgP(p1, e.A.dano * 1.2, e); empujar(p1, a, 70, 8); } }, alFin(e) { e._tocado = false; } }); }, m);
  } else if (m.cdInv <= 0 && SVX && svVivos() < 70) {                  // refuerzos
    m.cdInv = 720; m.ocupado = 30; addFl(m.cx, m.cy - 30, '🖤 ¡A MÍ!', '#ff2fd0'); sfx('buff');
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + Math.random(), x = clamp(m.x + Math.cos(a) * 50, 60, CW - 90), y = clamp(m.y + Math.sin(a) * 50, 60, CH - 90); if (!hitW(x, y, CS, CS)) svNace(i % 2 ? 'sombra' : 'negro', x, y); }
  }
}

// Al caer un pingüino negro (gancho de matar() en pvp.js)
function svMatoA(t, src) {
  if (!SVX || !t.horda) return;
  p1._edF = -1;
  for (let i = 0; i < 9; i++) addPt(t.cx, t.cy, i % 2 ? '#2a1a44' : t.color, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 3.2, 26);
  if (src !== p1) return;
  const T = SV_TIPOS[t.tipo];
  if (t.tipo === 'jefe') {
    SVX.jefes++; svAnuncio('👑 ¡Derrotaste al Rey Negro!', 'Suelta pescados para curarte', '#ffd166');
    for (let i = 0; i < 4; i++) svPescado(t.cx + (Math.random() - .5) * 70, t.cy + (Math.random() - .5) * 70);
  } else if (Math.random() < T.pesc) svPescado(t.cx, t.cy);
}
function svPescado(x, y) { SVX.drops.push({ x, y, t: SV.PESCADO_T }); }

// ───────────────────────────────────────────────────────
//  BUCLE DE LA PARTIDA (lo llama pvp.js → actualizar())
// ───────────────────────────────────────────────────────
function actualizarSV() {
  frame++; _prop = null; p1._edF = -1;
  tickAgenda();
  tickEstados(p1); for (let i = 0; i < HORDA.length; i++) tickEstados(HORDA[i]);
  tickImpulso(p1); tickSalto(p1); for (let i = 0; i < HORDA.length; i++) { tickImpulso(HORDA[i]); tickSalto(HORDA[i]); }
  moveP(p1, 'w', 's', 'a', 'd');
  let e = enemigoDe(p1);
  if (!p1.dead && !e.dead && !p1.jumping) p1.facing = Math.sign(e.cx - p1.cx) || p1.facing;
  ['1', '2', '3'].forEach((k, i) => { if (!keys[k]) return; if (!p1.dead) useSkill(p1, i); keys[k] = false; });
  e = enemigoDe(p1);
  if (!p1.dead) {
    ataqueNormal(p1, e);
    if (p1.def.arena.tick) seguro(() => p1.def.arena.tick(p1, e));
    ganarXP(p1, BALANCE.xp.porSegundo / 60);
  }
  svTurno();
  tickProys(); tickZonas();
  for (let i = particles.length - 1; i >= 0; i--) { const q = particles[i]; q.x += q.vx; q.y += q.vy; q.vy += .07; if (--q.l <= 0) particles.splice(i, 1); }
  for (let i = effects.length - 1; i >= 0; i--) if (--effects[i].l <= 0) effects.splice(i, 1);
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].y += floats[i].vy; if (--floats[i].l <= 0) floats.splice(i, 1); }
  svTick();
}

// Director + movimiento + ataques de la horda
function svTurno() {
  const S = SVX;
  if (HORDA.some(h => h.dead)) HORDA = HORDA.filter(h => !h.dead);
  svDirector();
  if (!p1.dead && (S.g.ult === undefined || frame - S.g.ult >= 8)) svFlujo();
  for (let i = 0; i < HORDA.length; i++) {
    const m = HORDA[i]; if (m.dead) continue;
    svIA(m);
    if (!m.dead && !p1.dead && !(m.nace > 0)) ataqueNormal(m, m.charm ? svObjetivo(m) : p1);   // un aliado controlado (Thalia) golpea a los hostiles
  }
}

// Reloj, peligro, anuncios de tipos nuevos, pescados y fin de la partida
function svTick() {
  const S = SVX;
  if (S.anuncio && --S.anuncio.t <= 0) S.anuncio = null;
  const pel = svPeligro();
  if (pel !== S.peligro) { S.peligro = pel; S.pulso = 90; if (!S.anuncio) svAnuncio('☠️ Peligro ' + pel, 'Los pingüinos negros son más fuertes', svPeligroCol(pel)); }
  if (S.pulso > 0) S.pulso--;
  for (const k in SV_TIPOS) { const T = SV_TIPOS[k]; if (T.aviso && T.desde < 1e8 && frame === T.desde) svAnuncio(T.aviso, 'Cada minuto llega una oleada', '#ffd166'); }
  for (let i = S.drops.length - 1; i >= 0; i--) {
    const d = S.drops[i]; d.t--;
    const dx = p1.cx - d.x, dy = p1.cy - d.y, dd = Math.hypot(dx, dy) || 1;
    if (!p1.dead && p1.hp < p1.maxHp) {
      if (dd < 100) { d.x += dx / dd * 3.4; d.y += dy / dd * 3.4; }
      if (dd < 24) { curar(p1, p1.maxHp * SV.PESCADO_CURA); addFx(p1.cx, p1.cy, '#7dff9a', 'buff_ring'); sfx('buff'); S.drops.splice(i, 1); continue; }
    }
    if (d.t <= 0) S.drops.splice(i, 1);
  }
  for (const z of S.pozas) {                                           // pozas de pesca: sale un pescado y lo coges caminando sobre el agua
    if (!z.listo) {
      if (--z.t <= 0) { z.listo = true; for (let i = 0; i < 7; i++) addPt(z.x, z.y, i % 2 ? '#dff6ff' : '#7fd0ff', (Math.random() - .5) * 3, -Math.random() * 3 - 1, 2.4, 22); }
    } else if (!p1.dead && p1.hp < p1.maxHp && Math.abs(p1.cx - z.x) < 34 && Math.abs(p1.cy - z.y) < 26 && Math.hypot((p1.cx - z.x) / 34, (p1.cy - z.y) / 26) < 1) {
      curar(p1, p1.maxHp * SV.POZA_CURA); z.listo = false; z.t = SV.POZA_ESPERA;
      addFx(p1.cx, p1.cy, '#7dff9a', 'buff_ring'); sfx('buff'); for (let i = 0; i < 8; i++) addPt(z.x, z.y, i % 2 ? '#dff6ff' : '#7fd0ff', (Math.random() - .5) * 4, -Math.random() * 3 - 1, 2.6, 24);
    }
  }
  if (!p1.dead) {                                                      // recuperación fuera de combate (premia correr y reagruparse)
    let cerca = false; for (let i = 0; i < HORDA.length; i++) { const h = HORDA[i]; if (!h.dead && Math.abs(h.cx - p1.cx) < 230 && Math.abs(h.cy - p1.cy) < 230 && dst(h, p1) < 230) { cerca = true; break; } }
    p1._calma = cerca ? 0 : (p1._calma || 0) + 1;
    if (p1._calma > SV.REGEN_ESPERA && p1.hp < p1.maxHp) p1.hp = Math.min(p1.maxHp, p1.hp + p1.maxHp * SV.REGEN / 60);
  }
  if (p1.dead && !S.finT) { S.finT = 80; }
  if (S.finT && --S.finT <= 0) svFin();
}
function svPeligroCol(n) { return n >= 15 ? '#d36bff' : n >= 10 ? '#ff4a4a' : n >= 7 ? '#ff9a4c' : n >= 4 ? '#ffd166' : '#7be07b'; }

// ───────────────────────────────────────────────────────
//  FIN DE LA PARTIDA
// ───────────────────────────────────────────────────────
function svMMSS(f) { const s = Math.max(0, Math.floor(f / 60)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
function svFin() {
  if (!running) return; running = false;
  const seg = Math.floor(frame / 60), bajas = stats.p1.kills;
  ultimoResultado = { modo: 'sup', seg, bajas, nivel: p1.lvl, jefes: SVX ? SVX.jefes : 0, dano: stats.p1.dmg, peligro: svPeligro() };
  if (SIM) return;
  let rec = null; try { if (typeof registrarSupervivencia === 'function') rec = registrarSupervivencia(seg, bajas, p1.ck); } catch (e) {}
  const q = id => document.getElementById(id);
  q('ro').classList.remove('hidden');
  q('rt').textContent = '💀 Resististe ' + svMMSS(frame);
  q('rs').textContent = rec && rec.nuevo ? '🏆 ¡NUEVO RÉCORD! (el anterior: ' + svMMSS((rec.prev || 0) * 60) + ')' : rec && rec.prev ? 'Tu récord: ' + svMMSS(rec.prev * 60) + ' · ¡a por más!' : 'Cada intento te acerca. ¡Otra vez!';
  q('rb').style.borderColor = (p1.color || '#fff') + '66';
  const fila = (ic, t, v, col) => '<tr><td>' + ic + '</td><td class="pnc">' + t + '</td><td style="color:' + (col || '#ffcc44') + ';font-weight:700;text-align:right">' + v + '</td></tr>';
  q('fstats').innerHTML = '<tr><th></th><th>' + p1.icon + ' ' + p1.name + '</th><th></th></tr>' +
    fila('⏱️', 'Tiempo sobrevivido', svMMSS(frame)) + fila('💀', 'Pingüinos negros derrotados', bajas, '#66ff88') + fila('⬆️', 'Nivel alcanzado', p1.lvl + (p1.lvl >= BALANCE.nivelMax ? ' (MAX)' : '')) +
    fila('⚔️', 'Daño total', stats.p1.dmg) + fila('👑', 'Reyes Negros derrotados', ultimoResultado.jefes, '#ff9be8') + fila('☠️', 'Peligro máximo', svPeligro(), svPeligroCol(svPeligro()));
}

// ───────────────────────────────────────────────────────
//  ARRANQUE Y SALIDA
// ───────────────────────────────────────────────────────
// Deja la partida lista (sin tocar la pantalla). La usan startSV() y las simulaciones de prueba. opts: { semilla }
function prepararSV(ck, opts) {
  opts = opts || {};
  keys = {}; particles = []; projs = []; effects = []; floats = []; zonas = []; agenda = []; frame = 0; ultimoResultado = null;
  shake = { x: 0, y: 0, d: 0 }; stats = { p1: { dmg: 0, kills: 0, deaths: 0 }, p2: { dmg: 0, kills: 0, deaths: 0 } };
  _ataque = false; bgT = []; _foco = null; _prop = null; HORDA = [];
  escArena = (typeof escForzar === 'string' && ESCENARIOS[escForzar]) ? escForzar : escResolver(escSeleccion());
  CW = SV.W; CH = SV.H;
  const G = svGenerar(escArena, opts.semilla);
  SVX = { id: escArena, walls: G.walls, bushes: G.bushes, cam: { x: 0, y: 0 }, drops: [], pozas: G.pozas.map(q => ({ x: q.x, y: q.y, listo: false, t: 300 + Math.floor(Math.random() * 600) })), anuncio: null, acum: 1.2, peligro: 1, pulso: 0, jefes: 0, finT: 0, nid: 0, g: null, mm: null, dom: null };
  WALLS = G.walls; BUSHES = G.bushes;
  MUNDO = { sv: true, dentro: svDentro, sinArbustos: true, spawn: svSpawn, resp: () => 1e9, matoA: svMatoA };
  p1 = mkP(ck, true);
  p2 = mkP(ck, false); p2.dead = true; p2.hp = 0; p2.x = -500; p2.y = -500;          // "el rival" no existe: así ningún personaje se rompe si pregunta por p2
  base1 = { x: -999, y: -999, w: BW, h: BH, hp: 0, max: 1, owner: 1, hit: 0 };           // sin bases en este modo (hp 0 = inertes)
  base2 = { x: -999, y: -999, w: BW, h: BH, hp: 0, max: 1, owner: 2, hit: 0 };
  capas = null; partAmb = null;
  svFlujoIniciar(); svFlujo();
  svCamara(true);
}

function startSV() {
  if (!p1k) p1k = Object.keys(PERSONAJES)[0];
  SIM = false;
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('game-wrap').classList.remove('hidden');
  document.getElementById('ro').classList.add('hidden');
  if (!canvas) { canvas = document.getElementById('cv'); ctx = canvas.getContext('2d'); }
  if (animId) cancelAnimationFrame(animId);
  if (MUNDO) salirMundoIA(true);
  prepararSV(p1k);
  bHUDP(p1, 'h1', false); const h2 = document.getElementById('h2'); if (h2) h2.innerHTML = '';
  buildTouch(); svCrearHUD(); updHUD();
  svAnuncio('🧟 Supervivencia', 'Aguanta: cada minuto es más peligroso · 🐟 pescados y pozas curan', '#ffd166'); SVX.anuncio.t = 280;
  _ult = 0; _acc = 0; running = true; animId = requestAnimationFrame(bucle);
}

// Quita todo lo de este modo (lo llama salirMundoIA() de modo_ia.js al salir o al empezar otra partida)
function svSalir() {
  if (!SVX) { HORDA = []; return; }
  const cb = document.getElementById('game-cbar'); if (cb && SVX.cbar != null) cb.innerHTML = SVX.cbar;
  const sb = document.getElementById('statsbar'); if (sb && SVX.statsHTML != null) sb.innerHTML = SVX.statsHTML;
  const gw = document.getElementById('game-wrap'); if (gw) gw.classList.remove('sv-modo');
  HORDA = []; _foco = null; _prop = null; SVX = null;
}

// ───────────────────────────────────────────────────────
//  SELECCIÓN DE PERSONAJE (textos propios del modo)
// ───────────────────────────────────────────────────────
function svPrepararSeleccion(on) {
  const q = id => document.getElementById(id), t2 = q('cs-t2'), l2 = q('cs-l2'), hint = q('cs-hint'), box = q('cs-difbox');
  if (t2) t2.style.display = on ? 'none' : '';
  if (!on) return;
  if (l2) l2.textContent = 'Enemigos';
  if (hint) hint.textContent = 'Elige a tu superviviente: tendrás que aguantar solo contra la horda';
  if (!box) return;
  let rec = ''; try { const u = (typeof getCurrUser === 'function') ? getCurrUser() : null; if (u && u.svMejor) rec = ' · 🏆 Tu récord: <b>' + svMMSS(u.svMejor * 60) + '</b> (' + (u.svMejorBajas || 0) + ' bajas)'; } catch (e) {}
  box.classList.remove('hidden');
  box.innerHTML = '<div class="cs-dif-t">🧟 La Horda Negra <small>Mapa libre con obstáculos · pingüinos negros sin parar · cada minuto una oleada · Rey Negro a los 4:00 · pozas de pesca para curarte' + rec + '</small></div>';
}

// ───────────────────────────────────────────────────────
//  HUD: marcador, minimapa y jefe
// ───────────────────────────────────────────────────────
function svCrearHUD() {
  const inner = document.getElementById('game-inner'), old = document.getElementById('ia-hud'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'ia-hud';
  d.innerHTML = '<canvas id="ia-mm" width="230" height="144"></canvas><div id="sv-pel" class="ia-pill"></div><div id="sv-boss" class="sv-boss"><div class="sv-boss-n">👑 Rey Negro</div><div class="sv-boss-b"><div class="sv-boss-f"></div></div></div>';
  inner.appendChild(d);
  const gw = document.getElementById('game-wrap'); if (gw) { gw.classList.add('ia-modo'); gw.classList.add('sv-modo'); }
  const sk = document.getElementById('h1_sk'); if (sk) { sk.classList.add('ia-skills'); d.appendChild(sk); }
  const cv = document.getElementById('ia-mm');
  SVX.mm = { cv, c: cv.getContext('2d'), fondo: null };
  SVX.dom = { pel: document.getElementById('sv-pel'), boss: document.getElementById('sv-boss'), bossF: d.querySelector('.sv-boss-f'), bossN: d.querySelector('.sv-boss-n'), _p: '', _b: null };
  const cb = document.getElementById('game-cbar'); if (cb) { SVX.cbar = cb.innerHTML; cb.innerHTML = '<div class="ctrl"><strong>Mover</strong><span class="k">W</span><span class="k">A</span><span class="k">S</span><span class="k">D</span> <span class="k">↑</span><span class="k">←</span><span class="k">↓</span><span class="k">→</span></div><div class="ctrl"><strong>Habilidades</strong><span class="k">1</span><span class="k">2</span><span class="k">3</span></div><div class="ctrl"><strong>🐟 Pescados</strong><span class="ctrl-base">Los sueltan al caer y salen en las pozas: te curan</span></div><div class="ctrl"><strong>ESC</strong><span class="ctrl-esc">Salir</span></div>'; }
  const sb = document.getElementById('statsbar');
  if (sb) {
    SVX.statsHTML = sb.innerHTML;
    sb.innerHTML = '<div class="statbox"><div class="sname" id="sb1n">P1</div><div class="sval" id="sb1d">0</div><div class="ssub">daño</div></div>' +
      '<div class="statbox"><div class="sval" id="sb1k">0</div><div class="ssub">bajas</div></div>' +
      '<div class="statbox statfase"><div class="sname">TIEMPO</div><div class="sval" id="sbph">0:00</div></div>' +
      '<div class="statbox"><div class="sval" id="sb2k">0</div><div class="ssub">enemigos</div></div>' +
      '<div class="statbox"><div class="sname" id="sb2n">PELIGRO</div><div class="sval" id="sb2d">1</div><div class="ssub"></div></div>';
    const n1 = document.getElementById('sb1n'); if (n1) { n1.textContent = p1.name; n1.style.color = p1.color; }
  }
}

function svMiniFondo() {
  const M = SVX.mm; if (!M || !capas) return;
  const [cv, c] = hexLienzo(M.cv.width, M.cv.height); c.drawImage(capas.base, 0, 0, M.cv.width, M.cv.height);
  c.fillStyle = 'rgba(8,10,28,.3)'; c.fillRect(0, 0, M.cv.width, M.cv.height); M.fondo = cv;
}
function svMini() {
  const M = SVX.mm; if (!M || !M.fondo) return;
  const c = M.c, w = M.cv.width, h = M.cv.height, sx = w / CW, sy = h / CH;
  c.clearRect(0, 0, w, h); c.drawImage(M.fondo, 0, 0);
  for (const z of SVX.pozas) { c.fillStyle = z.listo ? '#7fd0ff' : 'rgba(127,208,255,.35)'; c.strokeStyle = z.listo ? '#fff' : 'rgba(255,255,255,.3)'; c.lineWidth = 1; c.beginPath(); c.ellipse(z.x * sx, z.y * sy, 3.6, 2.6, 0, 0, ESC_TAU); c.fill(); c.stroke(); }
  for (const d of SVX.drops) { c.fillStyle = '#7dff9a'; c.fillRect(d.x * sx - 2, d.y * sy - 2, 4, 4); }
  for (const m of HORDA) {
    if (m.dead) continue;
    if (m.tipo === 'jefe') { c.fillStyle = '#ff2fd0'; c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.arc(m.cx * sx, m.cy * sy, 5.2, 0, ESC_TAU); c.fill(); c.stroke(); }
    else { c.fillStyle = m.tipo === 'bomba' ? '#ffb02e' : '#ff5a6a'; c.fillRect(m.cx * sx - 1.4, m.cy * sy - 1.4, 2.8, 2.8); }
  }
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.strokeRect(SVX.cam.x * sx, SVX.cam.y * sy, VW * sx, VH * sy);
  if (!p1.dead) { c.fillStyle = ART_EQUIPO[0]; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(p1.cx * sx, p1.cy * sy, 4.2, 0, ESC_TAU); c.fill(); c.stroke(); }
}

// Se llama desde updHUD() de pvp.js
function svHud() {
  const S = SVX; if (!S || !p1) return; const h = id => document.getElementById(id); if (!h('h1_hp')) return;
  const p = p1, max = p.lvl >= BALANCE.nivelMax, set = (id, v) => { const el = h(id); if (el && el.textContent !== String(v)) el.textContent = v; };
  const l = h('h1_lvl'), x = h('h1_xp');
  if (l) l.textContent = 'Nv ' + p.lvl + (max ? ' MAX' : '');
  if (x) x.style.width = (max ? 100 : p.xp / BALANCE.xpNecesaria(p.lvl) * 100) + '%';
  h('h1_hp').style.width = (p.hp / p.maxHp * 100) + '%';
  const rec = p.def.arena.recurso ? p.def.arena.recurso(p) : null;
  if (rec) { const e = h('h1_res'), lb = h('h1_rlbl'); if (e) e.style.width = (rec.pct * 100) + '%'; if (lb) lb.textContent = rec.txt; }
  p.skills.forEach((sk, i) => {
    const el = h('h1_sk' + i), tb = h('ts1_' + i);
    if (el && el.dataset.sk !== sk.n) {
      el.dataset.sk = sk.n; el.style.background = sk.col + '22'; el.style.borderColor = sk.col + '66'; if (el.firstElementChild) el.firstElementChild.textContent = sk.e;
      if (tb) { tb.dataset.sk = sk.n; tb.style.borderColor = sk.col; if (tb.firstChild && tb.firstChild.nodeType === 3) tb.firstChild.nodeValue = sk.e; }
    }
    marcarCd(el, p.cd[i]); marcarCd(tb, p.cd[i]);
  });
  set('sb1d', stats.p1.dmg); set('sb1k', stats.p1.kills); set('sbph', svMMSS(frame)); set('sb2k', svVivos()); set('sb2d', S.peligro);
  const sd = h('sb2d'); if (sd) sd.style.color = svPeligroCol(S.peligro);
  const D = S.dom; if (!D) return;
  // jefe
  const jf = HORDA.find(m => m.tipo === 'jefe' && !m.dead);
  if (D._b !== !!jf) { D._b = !!jf; D.boss.classList.toggle('on', !!jf); }
  if (jf) { D.bossF.style.width = (Math.max(0, jf.hp) / jf.maxHp * 100) + '%'; const nn = '👑 Rey Negro' + (jf.jefeN > 1 ? ' ' + jf.jefeN + '.º' : ''); if (D.bossN.textContent !== nn) D.bossN.textContent = nn; }
  const pt = frame < 3600 ? '🌊 Oleada en ' + svMMSS(3600 - frame % 3600) : '🌊 Próxima oleada en ' + svMMSS(SV.OLEADA_CADA - frame % SV.OLEADA_CADA);
  if (D._p !== pt) { D._p = pt; D.pel.textContent = pt; }
  if (frame % 5 === 0) svMini();
}

// ───────────────────────────────────────────────────────
//  DIBUJO
// ───────────────────────────────────────────────────────
function svCamara(dur) {
  const C = SVX.cam, tx = clamp(p1.cx - VW / 2, 0, CW - VW), ty = clamp(p1.cy - VH / 2, 0, CH - VH);
  if (dur) { C.x = tx; C.y = ty; return; }
  C.x += (tx - C.x) * .14; C.y += (ty - C.y) * .14;
  C.x = Math.round(C.x * escalaCv) / escalaCv; C.y = Math.round(C.y * escalaCv) / escalaCv;
}

function svArtePlaza(c, E, rng) {
  const px = CW / 2, py = CH / 2, g = c.createRadialGradient(px, py, 8, px, py, 120);
  g.addColorStop(0, escAlfa(E.plaza, .62)); g.addColorStop(.7, escAlfa(E.plaza, .38)); g.addColorStop(1, escAlfa(E.plaza, 0));
  c.fillStyle = g; c.beginPath(); c.arc(px, py, 120, 0, ESC_TAU); c.fill();
  c.strokeStyle = escAlfa(escClaro(E.plaza, .35), .45); c.lineWidth = 2; c.beginPath(); c.arc(px, py, 70, 0, ESC_TAU); c.stroke();
  c.lineWidth = 1; c.strokeStyle = escAlfa(escClaro(E.plaza, .4), .3);
  for (let i = 0; i < 14; i++) { const a = i * ESC_TAU / 14; c.beginPath(); c.moveTo(px + Math.cos(a) * 22, py + Math.sin(a) * 22); c.lineTo(px + Math.cos(a) * 68, py + Math.sin(a) * 68); c.stroke(); }
  for (let i = 0; i < 30; i++) { const a = i * ESC_TAU / 30; c.save(); c.translate(px + Math.cos(a) * 96, py + Math.sin(a) * 96); c.rotate(a + 1.5708); c.fillStyle = escAlfa(i % 2 ? E.roca.a : E.roca.b, .75); c.beginPath(); c.roundRect(-6, -3.5, 12, 7, 2); c.fill(); c.restore(); }
}
function svArteCapas(E, k, seed) {
  const rng = escRng(seed), mk = () => { const cv = document.createElement('canvas'); cv.width = Math.round(CW * k); cv.height = Math.round(CH * k); const x = cv.getContext('2d'); x.scale(k, k); return [cv, x]; };
  const [cb, b] = mk(), [cs, s] = mk();
  arteSuelo(b, E, rng, CW, CH, CW * CH / (860 * 520)); svArtePlaza(b, E, rng);
  arteBordeMapa(b, E, rng, true); arteObstaculos(b, E, rng); arteBordeMapa(b, E, rng, false); arteArbustosSuelo(b, E);
  arteArbustos(s, E, rng);
  return { base: cb, sup: cs, k };
}
function svPrepararCapas() {
  const E = ESCENARIOS[escArena];
  escalaCv = Math.round(escalaIdeal() * 10) / 10;
  canvas.width = Math.round(VW * escalaCv); canvas.height = Math.round(VH * escalaCv);
  const tope = Math.sqrt(7.5e6 / (CW * CH)), k = (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? Math.min(1, tope) : Math.min(1.5, escalaCv, tope);
  capas = svArteCapas(E, k, 31 + ESC_ORDEN.indexOf(escArena) * 11);
  partAmb = escPartCrear(E, VW, VH);
  svMiniFondo();
}

// Un pingüino negro
function svDibujarNegro(c, m, E) {
  if (m.guardado) return;   // guardado en el sombrero de Iskander
  const C = SVX.cam, s = CS, cx = m.cx, cy = m.cy;
  if (cx < C.x - 70 || cx > C.x + VW + 70 || cy < C.y - 90 || cy > C.y + VH + 70) return;
  const T = SV_TIPOS[m.tipo], esc = m.escala || 1, lev = levAlt(m), t = frame, k = CS / 34;
  const nace = m.nace > 0 ? 1 - m.nace / 24 : 1, k2 = k * esc * (.55 + .45 * nace);
  c.save();
  c.fillStyle = E.sombra; c.beginPath(); c.ellipse(cx + 2, cy + s * .5 * esc, s * .46 * esc, s * .16 * esc, 0, 0, ESC_TAU); c.fill();
  if (m.charm) { const q = Math.min(1, m.charm.t / 30); c.strokeStyle = 'rgba(255,155,232,' + ((.45 + .25 * Math.sin(t * .15)) * q).toFixed(2) + ')'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(cx, cy + s * .48 * esc, s * .62 * esc, s * .22 * esc, 0, 0, ESC_TAU); c.stroke(); }
  if (m.tipo === 'jefe') { c.strokeStyle = 'rgba(255,47,208,' + (.35 + .2 * Math.sin(t * .1)).toFixed(2) + ')'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(cx, cy + s * .48 * esc, s * .7 * esc, s * .24 * esc, 0, 0, ESC_TAU); c.stroke(); }
  c.translate(0, -lev);
  c.globalAlpha = nace;
  if (m.fx.slow) { c.strokeStyle = 'rgba(100,200,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, s / 2 * esc + 8, 0, ESC_TAU); c.stroke(); }
  if (m.rooted > 0) { c.strokeStyle = '#ffff44'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const a = i / 4 * ESC_TAU, r = s / 2 * esc + 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.lineTo(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7)); c.stroke(); } }
  if (m.stun > 0) { c.fillStyle = '#ffe844'; c.font = '11px sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = t * .15 + i * 2.1; c.fillText('★', cx + Math.cos(a) * 13, m.y - 6 * esc + Math.sin(a) * 4); } }
  if (m.charm) { c.fillStyle = '#ff9be8'; c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText('♥', cx, m.y - 8 * esc); }
  if (m.encanto) { c.fillStyle = '#bff4ff'; c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText('♪', cx + Math.cos(t * .1) * 14, m.y - 6 * esc); }
  // un destello de luz si va a explotar
  if (m.fuse > 0) { const q = Math.floor(m.fuse / 4) % 2; c.fillStyle = q ? 'rgba(255,210,60,.55)' : 'rgba(255,60,30,.55)'; c.beginPath(); c.arc(cx, cy, s * .62 * esc + (34 - m.fuse) * .5, 0, ESC_TAU); c.fill(); }
  if (m.invincible > 0 && m.nace <= 0 && Math.floor(m.invincible / 3) % 2 === 0) c.globalAlpha = .4;
  const o = { body: T.body, hat: T.hat, color: T.col, ojo: T.ojo, f: m.facing > 0 ? 1 : -1, rec: m.recorrido || 0, mov: frame - (m._fm || -99) < 5 };
  c.save(); c.translate(cx, cy + (esc - 1) * s * .5); c.scale(k2, k2);
  pingPies(c, o); pingAletas(c, o); pingCuerpo(c, o);
  const g = c.createRadialGradient(o.f * 1.2, 2, 1, o.f * 1.2, 5, 14); g.addColorStop(0, '#46465e'); g.addColorStop(1, '#171722');   // vientre oscuro
  c.fillStyle = g; c.beginPath(); c.ellipse(o.f * 1.2, 4.6, 9.6, 12.8, 0, 0, ESC_TAU); c.fill();
  if (m.tipo === 'bomba') {                                                        // dinamita en la cabeza
    c.fillStyle = '#c2332a'; c.fillRect(-4, -26, 8, 13); c.fillStyle = '#7a1c16'; c.fillRect(-4, -26, 2, 13); c.strokeStyle = '#ffd23b'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(3, -31, 6, -29); c.stroke();
    c.fillStyle = (frame % 6 < 3) ? '#ffe066' : '#ff6a2a'; c.beginPath(); c.arc(6, -29, 2.2, 0, ESC_TAU); c.fill();
  } else if (m.tipo === 'jefe') {                                                  // corona
    c.fillStyle = '#ffd23b'; c.strokeStyle = '#7a5a00'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, -13); c.lineTo(-10, -25); c.lineTo(-4.5, -19); c.lineTo(0, -27); c.lineTo(4.5, -19); c.lineTo(10, -25); c.lineTo(9, -13); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ff2fd0'; c.beginPath(); c.arc(0, -17, 1.8, 0, ESC_TAU); c.fill();
  } else if (m.tipo === 'bruto') {                                                 // casco con cuernos
    c.fillStyle = '#4a3a3a'; c.strokeStyle = '#1a1010'; c.lineWidth = 1; c.beginPath(); c.arc(0, -11, 10, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d8d0c0'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 8, -16); c.lineTo(sg * 15, -24); c.lineTo(sg * 11, -12); c.closePath(); c.fill(); }
  } else if (m.tipo === 'acechador') {                                             // capucha
    c.fillStyle = '#2a1148'; c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-12, -24, 0, -23); c.quadraticCurveTo(12, -24, 11, -4); c.quadraticCurveTo(0, -12, -11, -4); c.fill();
  } else if (m.tipo === 'sombra') {                                                // bufanda azul
    c.fillStyle = '#4f6bff'; c.beginPath(); c.roundRect(-9, -3.4, 18, 4.2, 2); c.fill(); c.fillRect(o.f * -9 - 2, -3, 4, 9);
    pingGorro(c, o);
  } else pingGorro(c, o);
  pingCara(c, o);
  if (m.flash > 0) { c.globalAlpha = .45 * (m.flash / 6); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 2, 15.5, 18, 0, 0, ESC_TAU); c.fill(); }
  c.restore();
  if (m.escudo > 0) { c.globalAlpha = .6; c.strokeStyle = '#88ffff'; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, s / 2 * esc + 5, 0, ESC_TAU); c.stroke(); }
  // barra de vida (solo si está herido; la del jefe va arriba)
  c.globalAlpha = 1;
  if (m.hp < m.maxHp && m.tipo !== 'jefe') {
    const bw = 26 * Math.max(1, esc * .8), bx = cx - bw / 2, by = m.y - 9 * esc - (esc - 1) * s * .45, pc = Math.max(0, m.hp / m.maxHp);
    c.fillStyle = 'rgba(8,6,20,.7)'; c.beginPath(); c.roundRect(bx - 1, by - 1, bw + 2, 5, 2.5); c.fill();
    c.fillStyle = pc > .5 ? '#c04bff' : pc > .25 ? '#ff7a2e' : '#ff3b3b'; c.beginPath(); c.roundRect(bx, by, Math.max(0, bw * pc), 3, 1.5); c.fill();
  }
  c.restore();
}

function svDibujarPozas(c) {
  const C = SVX.cam, E = ESCENARIOS[escArena], frio = escArena === 'artico' || escArena === 'lago';
  for (let i = 0; i < SVX.pozas.length; i++) {
    const z = SVX.pozas[i];
    if (z.x < C.x - 50 || z.x > C.x + VW + 50 || z.y < C.y - 60 || z.y > C.y + VH + 50) continue;
    c.save(); c.translate(z.x, z.y);
    const g = c.createRadialGradient(-6, -5, 3, 0, 0, 34); g.addColorStop(0, frio ? '#b8ecff' : '#8fdcff'); g.addColorStop(1, frio ? '#3b86b8' : '#2a78bd');
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(1, 4, 35, 24, 0, 0, ESC_TAU); c.fill();             // orilla
    c.fillStyle = frio ? '#dff4ff' : '#8a7a5a'; c.beginPath(); c.ellipse(0, 0, 33, 22.5, 0, 0, ESC_TAU); c.fill();
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 29, 19, 0, 0, ESC_TAU); c.fill();
    const k = ((frame * .018) + i * .37) % 1; c.strokeStyle = 'rgba(255,255,255,' + (.5 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(0, 0, 6 + 21 * k, 4 + 13 * k, 0, 0, ESC_TAU); c.stroke();                         // ondas
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-10, -6, 7, 2.6, -.35, 0, ESC_TAU); c.fill();   // brillo
    if (z.listo) {                                                                                             // pescado saltando
      const sal = Math.abs(Math.sin(frame * .07 + i * 1.7)), y = -sal * 15 - 4;
      c.shadowColor = '#7dff9a'; c.shadowBlur = 12; c.font = '17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.translate(0, y); c.rotate(Math.sin(frame * .07 + i * 1.7) * .5); c.fillText('🐟', 0, 0); c.restore(); c.shadowBlur = 0;
    } else {                                                                                                   // recargando: arco que se llena
      c.strokeStyle = 'rgba(223,246,255,.75)'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, -1, 6, -Math.PI / 2, -Math.PI / 2 + ESC_TAU * (1 - Math.max(0, z.t) / SV.POZA_ESPERA)); c.stroke();
    }
    c.restore();
  }
}

function svDibujarPescados(c) {
  const C = SVX.cam;
  for (const d of SVX.drops) {
    if (d.x < C.x - 30 || d.x > C.x + VW + 30 || d.y < C.y - 30 || d.y > C.y + VH + 30) continue;
    if (d.t < 180 && Math.floor(d.t / 8) % 2) continue;
    const bob = Math.sin(frame * .12 + d.x) * 2;
    c.save(); c.translate(d.x, d.y + bob); c.shadowColor = '#7dff9a'; c.shadowBlur = 12;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 9 - bob, 8, 3, 0, 0, ESC_TAU); c.fill();
    c.shadowBlur = 12; c.font = '17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🐟', 0, 0); c.restore();
  }
}

function dibujarSV() {
  if (!capas) svPrepararCapas();
  const E = ESCENARIOS[escArena], k = capas.k, C = SVX.cam;
  svCamara();
  ctx.setTransform(escalaCv, 0, 0, escalaCv, 0, 0);
  let sx = 0, sy = 0; if (shake.d > 0) { sx = (Math.random() - .5) * shake.x; sy = (Math.random() - .5) * shake.y; shake.d--; shake.x *= .84; shake.y *= .84; }
  ctx.fillStyle = E.borde.cols[0]; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.translate(-C.x + sx, -C.y + sy);
  const srcX = Math.min(C.x * k, capas.base.width - VW * k), srcY = Math.min(C.y * k, capas.base.height - VH * k);
  ctx.drawImage(capas.base, srcX, srcY, VW * k, VH * k, C.x, C.y, VW, VH);
  svDibujarPozas(ctx); svDibujarPescados(ctx);
  drawZonas();
  { const d = p1.def.arena.dibujo; if (d && d.mundo) d.mundo(ctx, p1); }
  drawPts(); drawFx(); drawProjs();
  const vis = HORDA.filter(m => !m.dead).sort((a, b) => a.y - b.y);
  for (const m of vis) svDibujarNegro(ctx, m, E);
  if (!p1.vuela) drawPenguin(p1);
  ctx.drawImage(capas.sup, srcX, srcY, VW * k, VH * k, C.x, C.y, VW, VH);
  if (p1.vuela) drawPenguin(p1);
  ctx.restore();
  // luz del escenario, oscuridad que crece con el peligro y partículas (en pantalla)
  const L = E.luz, g = ctx.createRadialGradient(VW / 2, VH / 2, VH * .35, VW / 2, VH / 2, VW * .62);
  g.addColorStop(0, 'rgba(' + L.vig + ',0)'); g.addColorStop(1, 'rgba(' + L.vig + ',.42)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(' + L.col + ',' + (L.a * .35).toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH);
  const osc = Math.min(.3, (SVX.peligro - 1) * .022);
  if (osc > 0) { ctx.fillStyle = 'rgba(30,6,50,' + osc.toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH); }
  escPartDibujar(ctx, partAmb, E, VW, VH, frame / 60, 1);
  ctx.save(); ctx.translate(-C.x + sx, -C.y + sy);
  for (const f of floats) { if (f.x < C.x - 40 || f.x > C.x + VW + 40 || f.y < C.y - 40 || f.y > C.y + VH + 40) continue; const a = Math.min(1, f.l / 40); ctx.globalAlpha = a; ctx.fillStyle = f.col; ctx.font = 'bold 12px "Fredoka One","Trebuchet MS",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = f.col; ctx.shadowBlur = 5; ctx.fillText(f.txt, f.x, f.y); }
  ctx.restore();
  // poca vida: borde rojo que late
  if (!p1.dead && p1.hp / p1.maxHp < .3) {
    const gr = ctx.createRadialGradient(VW / 2, VH / 2, VH * .32, VW / 2, VH / 2, VW * .6); gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(1, 'rgba(255,40,40,' + (.2 + .12 * Math.sin(frame * .2)).toFixed(3) + ')'); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
  }
  if (SVX.anuncio) hexRotulo(ctx, SVX.anuncio.txt, SVX.anuncio.sub, SVX.anuncio.col, Math.min(1, SVX.anuncio.t / 40, (280 - SVX.anuncio.t) / 20 + .01), 156);
}
