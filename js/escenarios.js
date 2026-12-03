// ═══════════════════════════════════════════════════════
//  ESCENARIOS — los fondos que trae el juego
//  El jugador NO sube imágenes: elige entre estos escenarios.
//  Se usan en: login, menú principal, modo cartas y la arena.
//
//  Para agregar un escenario nuevo: copia uno de ESCENARIOS, cambia los colores y
//  agrega su id a ESC_ORDEN. Todo (menú, arena, miniaturas, partículas) sale de estos datos.
//
//  Este archivo: datos + selección + panorama del menú + partículas ambientales.
//  La arena (suelo, obstáculos, bases, pingüino) se dibuja en arena_arte.js
// ═══════════════════════════════════════════════════════
const ESC_KEY = 'pb_escenario';   // mapa/escenario de la PARTIDA (se elige al escoger personajes)
const FONDO_KEY = 'pb_fondo';     // fondo de los MENÚS (se elige en la Guarida → Fondos)
const ESC_ORDEN = ['cosecha', 'bosque', 'artico', 'volcan', 'desierto', 'noche'];

const ESCENARIOS = {
  // ── 🌅 Campo de la Cosecha: un claro de pasto al amanecer, como "el amanecer en la cosecha" ──
  cosecha: {
    nombre: 'Campo de la Cosecha', sub: 'Amanecer', icono: '🌅', col: '#ff9a5c',
    cielo: [[0, '#241848'], [.34, '#7b3a80'], [.6, '#ff7a6b'], [.82, '#ffb866'], [1, '#ffe7ae']],
    astro: { tipo: 'sol', x: .52, y: .56, r: .075, col: '#fff3cf', glow: '255,190,100' },
    estrellas: .3, nubes: '255,176,150', bruma: '255,200,150',
    montes: ['#7a3f78', '#5d3070', '#40255a'], arboleda: '#2c3f2a', horizonte: .6,
    suelo: { a: '#7f9a41', b: '#5f7d33', c: '#9db44f', det: 'hierba', flores: ['#ffd166', '#ff8fa3', '#ffffff', '#ffb35c'] },
    camino: '#c9a15e', plaza: '#d2aa66',
    borde: { tipo: 'copa', cols: ['#244b1e', '#35672a', '#49823a'], luz: '#a6d65e' },
    roca: { a: '#a39d8c', b: '#625d4e', luz: '#d8d2bc' },
    bloque: { tipo: 'fardo', a: '#e3b24d', b: '#a9751f', luz: '#ffe6a0' },
    arbusto: { a: '#448f33', b: '#2b6123', luz: '#b6e466' },
    torre: { a: '#cdb998', b: '#8f7a5f' },
    luz: { col: '255,168,92', a: .30, vig: '38,12,58', dir: 'der', rayos: '255,214,150' },
    part: { tipo: 'polen', n: 42, col: '255,236,170' },
    sombra: 'rgba(48,20,56,.30)',
  },
  // ── 🌲 Bosque Esmeralda: musgo, helechos, hongos y rayos de luz entre los árboles ──
  bosque: {
    nombre: 'Bosque Esmeralda', sub: 'Mediodía', icono: '🌲', col: '#4cd37a',
    cielo: [[0, '#0e3a3a'], [.4, '#2c7a62'], [.7, '#7fcf8e'], [1, '#e3f5b4']],
    astro: { tipo: 'sol', x: .7, y: .38, r: .06, col: '#fdffd8', glow: '220,255,160' },
    estrellas: 0, nubes: '210,255,220', bruma: '190,240,190',
    montes: ['#3c8a6a', '#2a6c55', '#1c4f40'], arboleda: '#12452e', horizonte: .6,
    suelo: { a: '#2f7a42', b: '#235e34', c: '#4a9a50', det: 'musgo', flores: ['#ff5a6e', '#ffffff', '#ffd45a'] },
    camino: '#7a6a3e', plaza: '#8a7a4a',
    borde: { tipo: 'copa', cols: ['#0f3a24', '#16502f', '#1f6b3c'], luz: '#6fdc7a' },
    roca: { a: '#7a9486', b: '#43584d', luz: '#b8d4c4' },
    bloque: { tipo: 'tronco', a: '#9a6532', b: '#5f3a18', luz: '#d9a05c' },
    arbusto: { a: '#2e9a48', b: '#1b6a30', luz: '#a4f070' },
    torre: { a: '#a8b0a0', b: '#68715f' },
    luz: { col: '150,255,150', a: .16, vig: '2,28,18', dir: 'arriba', rayos: '230,255,170' },
    part: { tipo: 'luciernaga', n: 30, col: '220,255,120' },
    sombra: 'rgba(4,30,20,.34)',
  },
  // ── ❄️ Tundra Ártica: nieve, hielo y aurora ──
  artico: {
    nombre: 'Tundra Ártica', sub: 'Aurora polar', icono: '❄️', col: '#6fd0ff',
    cielo: [[0, '#07143a'], [.38, '#1a4c86'], [.7, '#62b6e6'], [1, '#d6f2ff']],
    astro: { tipo: 'sol', x: .24, y: .5, r: .05, col: '#ffffff', glow: '190,235,255' },
    estrellas: .5, nubes: '230,246,255', bruma: '220,244,255', aurora: true,
    montes: ['#a9cfee', '#7fb0d8', '#5a8ab8'], arboleda: '#1d4a58', horizonte: .6,
    suelo: { a: '#eaf5fc', b: '#c8e0f0', c: '#ffffff', det: 'nieve', flores: [] },
    camino: '#b9d6ea', plaza: '#cfe6f4',
    borde: { tipo: 'copa', cols: ['#1c5560', '#2a7478', '#3a9494'], luz: '#ffffff', nieve: true },
    roca: { a: '#7d8fa6', b: '#475669', luz: '#e8f4ff', nieve: true },
    bloque: { tipo: 'hielo', a: '#9fe0ff', b: '#4a9ad6', luz: '#ffffff' },
    arbusto: { a: '#5aa8a2', b: '#357a78', luz: '#e4fbff' },
    torre: { a: '#d6e8f6', b: '#8aa6bf' },
    luz: { col: '120,200,255', a: .16, vig: '8,30,70', dir: 'arriba', rayos: '200,240,255' },
    part: { tipo: 'nieve', n: 70, col: '255,255,255' },
    sombra: 'rgba(30,70,130,.28)',
  },
  // ── 🌋 Cráter Volcánico: basalto, grietas de lava y brasas ──
  volcan: {
    nombre: 'Cráter Volcánico', sub: 'Lava', icono: '🌋', col: '#ff6a2c',
    cielo: [[0, '#14040a'], [.4, '#5a1012'], [.72, '#c2410c'], [1, '#ffa23c']],
    astro: { tipo: 'sol', x: .5, y: .6, r: .1, col: '#ffe0a0', glow: '255,120,40' },
    estrellas: .1, nubes: '90,30,30', bruma: '255,120,50',
    montes: ['#5a1c1a', '#3a1214', '#240a0e'], arboleda: null, horizonte: .6, humo: true,
    suelo: { a: '#2f282e', b: '#1f1a20', c: '#463c44', det: 'basalto', flores: [] },
    camino: '#16121a', plaza: '#241d26',
    borde: { tipo: 'risco', cols: ['#150f14', '#241a20', '#37292f'], luz: '#3a2a30', rim: '#ff7a2a' },
    roca: { a: '#5a4c55', b: '#2c2329', luz: '#8e7c88' },
    bloque: { tipo: 'obsidiana', a: '#3b2a5a', b: '#150d26', luz: '#ff7a2a' },
    arbusto: { a: '#6a2a1a', b: '#401410', luz: '#ff9a3a' },
    torre: { a: '#6e5a62', b: '#3a2c34' },
    luz: { col: '255,110,40', a: .26, vig: '20,2,4', dir: 'abajo', rayos: null },
    part: { tipo: 'brasa', n: 46, col: '255,150,60' },
    sombra: 'rgba(0,0,0,.42)',
  },
  // ── 🏜️ Desierto del Ocaso: dunas, arenisca y cactus ──
  desierto: {
    nombre: 'Desierto del Ocaso', sub: 'Atardecer', icono: '🏜️', col: '#ffb05a',
    cielo: [[0, '#32144e'], [.36, '#b04a7c'], [.66, '#ff8a5c'], [1, '#ffd88a']],
    astro: { tipo: 'sol', x: .3, y: .56, r: .085, col: '#fff0c0', glow: '255,160,90' },
    estrellas: .2, nubes: '255,170,150', bruma: '255,190,130',
    montes: ['#c0627a', '#a04a68', '#7c3a58'], arboleda: null, horizonte: .6, cactus: true,
    suelo: { a: '#e3bb74', b: '#cc9b55', c: '#f2d28e', det: 'arena', flores: [] },
    camino: '#bf8a48', plaza: '#d8a85e',
    borde: { tipo: 'risco', cols: ['#9a4e30', '#b8663c', '#d88a52'], luz: '#f0b078', rim: null, estratos: true },
    roca: { a: '#b8683c', b: '#7a3e22', luz: '#e8a070' },
    bloque: { tipo: 'arenisca', a: '#e0a060', b: '#a86a34', luz: '#f8d09a' },
    arbusto: { a: '#8c9a3e', b: '#5a6a28', luz: '#d0dc7a' },
    torre: { a: '#ecc896', b: '#b08455' },
    luz: { col: '255,150,80', a: .26, vig: '60,16,40', dir: 'izq', rayos: '255,200,140' },
    part: { tipo: 'polvo', n: 34, col: '255,224,170' },
    sombra: 'rgba(90,30,40,.32)',
  },
  // ── 🌙 Noche Mística: pradera bajo la luna con flores y hongos que brillan ──
  noche: {
    nombre: 'Noche Mística', sub: 'Luz de luna', icono: '🌙', col: '#a98cff',
    cielo: [[0, '#04051a'], [.4, '#141a52'], [.75, '#2f3f98'], [1, '#6a7ce0']],
    astro: { tipo: 'luna', x: .72, y: .3, r: .07, col: '#f4f7ff', glow: '150,170,255' },
    estrellas: 1, nubes: '120,130,220', bruma: '120,140,230',
    montes: ['#34428f', '#262f74', '#1a2058'], arboleda: '#0b1a3c', horizonte: .6,
    suelo: { a: '#24506a', b: '#1a3c54', c: '#357a8a', det: 'noche', flores: ['#5cf0d8', '#ff7ad8', '#b49cff', '#ffffff'] },
    camino: '#3a5f86', plaza: '#41699a',
    borde: { tipo: 'copa', cols: ['#0a1c3a', '#122c52', '#1c4070'], luz: '#58b0e8' },
    roca: { a: '#546a98', b: '#2c3a62', luz: '#a8bcf0' },
    bloque: { tipo: 'cristal', a: '#a98cff', b: '#5a3cc8', luz: '#e6dcff' },
    arbusto: { a: '#1f7a78', b: '#124c52', luz: '#5cf0d0' },
    torre: { a: '#9aa8d6', b: '#5a6698' },
    luz: { col: '110,130,255', a: .22, vig: '2,4,28', dir: 'arriba', rayos: '170,190,255' },
    part: { tipo: 'luciernaga', n: 34, col: '110,255,230' },
    sombra: 'rgba(2,6,40,.38)',
  },
};

// ═══════════════════════════════════════════════════════
//  MAPAS — cada escenario tiene su propia estructura (rocas, bloques y arbustos), como en Brawl Stars
//  · muros / arbustos: se escriben SOLO para un lado y el juego los refleja (giro de 180°) para que ambos
//    jugadores tengan exactamente lo mismo.  [x, y, ancho, alto, tipo]  tipo: 'rock' (roca) | 'ice' (bloque)
//  · centro / arbustosCentro: piezas en el medio que NO se reflejan.
//  · Deja libre la zona de las bases (x < 130 y x > 730) y deja pasillos de al menos 50 px.
// ═══════════════════════════════════════════════════════
const ESC_MAPAS = {
  cosecha: { nombre: 'Claro Abierto', desc: 'Dos muros de roca en el centro y arbustos en los flancos.',
    muros: [[340, 200, 180, 32, 'rock'], [110, 120, 75, 75, 'ice'], [165, 340, 58, 52, 'rock'], [310, 100, 48, 48, 'ice']],
    arbustos: [[192, 198, 88, 72], [376, 118, 80, 68], [228, 372, 80, 64]] },
  bosque: { nombre: 'Laberinto del Bosque', desc: 'Troncos, rocas con musgo y muchos arbustos para emboscar.',
    muros: [[230, 100, 34, 110, 'rock'], [330, 60, 100, 34, 'ice'], [330, 226, 64, 58, 'rock'], [175, 300, 90, 34, 'ice']],
    arbustos: [[150, 118, 72, 70], [300, 300, 130, 74], [290, 150, 64, 64], [560, 60, 100, 64]] },
  artico: { nombre: 'Lago Helado', desc: 'Casi todo abierto: bloques de hielo en diagonal y un bloque en el centro.',
    muros: [[260, 100, 56, 56, 'ice'], [330, 160, 48, 48, 'ice'], [150, 330, 100, 26, 'rock']],
    arbustos: [[120, 90, 76, 60], [520, 80, 90, 60]],
    centro: [[402, 232, 56, 56, 'ice']] },
  volcan: { nombre: 'Fortaleza de Obsidiana', desc: 'Un anillo de roca en el centro con 4 entradas y un arbusto escondido dentro.',
    muros: [[330, 188, 70, 26, 'rock'], [330, 214, 26, 20, 'rock'], [460, 188, 70, 26, 'rock'], [504, 214, 26, 20, 'rock'], [190, 100, 64, 64, 'ice'], [200, 386, 56, 56, 'ice']],
    arbustos: [[262, 46, 90, 50], [580, 170, 66, 50]],
    arbustosCentro: [[400, 244, 60, 32]] },
  desierto: { nombre: 'Cañón de las Dunas', desc: 'Muros de arenisca que forman pasillos en zigzag.',
    muros: [[220, 110, 150, 28, 'rock'], [150, 320, 28, 100, 'rock'], [330, 210, 56, 56, 'ice'], [470, 110, 60, 60, 'ice']],
    arbustos: [[220, 400, 90, 56], [560, 200, 80, 70]] },
  noche: { nombre: 'Claro Encantado', desc: 'Cristales en rombo alrededor del centro y arbustos grandes en las esquinas.',
    muros: [[390, 140, 60, 60, 'ice'], [270, 215, 56, 56, 'ice'], [170, 100, 50, 50, 'rock'], [540, 120, 50, 50, 'rock']],
    arbustos: [[50, 50, 110, 80], [300, 60, 120, 70], [140, 330, 100, 70]] },
};
ESC_ORDEN.forEach(id => { ESCENARIOS[id].mapa = ESC_MAPAS[id]; });

// ── Selección guardada ('aleatorio' o el id de un escenario) ──
function escSeleccion() {
  try { const s = localStorage.getItem(ESC_KEY); if (s === 'aleatorio' || ESCENARIOS[s]) return s; } catch (e) {}
  return 'cosecha';
}
// Fondo de los menús (login, menú, cartas): 'aleatorio' o el id de un escenario. Por defecto, el que ya usaba el jugador.
function fondoSeleccion() {
  try { const s = localStorage.getItem(FONDO_KEY); if (s === 'aleatorio' || ESCENARIOS[s]) return s; } catch (e) {}
  return escSeleccion();
}
let _escVista = null;   // el escenario que se muestra de fondo en los menús (si la selección es "aleatorio" es uno al azar)
function escVista() {
  if (!_escVista || !ESCENARIOS[_escVista]) _escVista = escResolver(fondoSeleccion());
  return _escVista;
}
function escResolver(sel) {
  if (ESCENARIOS[sel]) return sel;
  return ESC_ORDEN[Math.floor(Math.random() * ESC_ORDEN.length)];
}
// Mapa de la partida
function escFijar(id) {
  if (id !== 'aleatorio' && !ESCENARIOS[id]) id = 'cosecha';
  try { localStorage.setItem(ESC_KEY, id); } catch (e) {}
  escActualizarSelectores();
  const e = ESCENARIOS[id];
  if (typeof showToast === 'function') showToast(id === 'aleatorio' ? '🎲 Mapa al azar en cada partida' : '🗺️ ' + e.mapa.nombre + ' · ' + e.nombre, e && e.col);
}
// Fondo del menú
function fondoFijar(id) {
  if (id !== 'aleatorio' && !ESCENARIOS[id]) id = 'cosecha';
  try { localStorage.setItem(FONDO_KEY, id); } catch (e) {}
  _escVista = escResolver(id);
  escActualizarSelectores();
  escAplicarTema(_escVista);
  _panos.forEach(P => P.fijar(_escVista));
  const e = ESCENARIOS[_escVista];
  if (typeof showToast === 'function') showToast(id === 'aleatorio' ? '🎲 Fondo de menú al azar' : e.icono + ' Fondo: ' + e.nombre, e.col);
}
// Colores del escenario como variables CSS (para tintar paneles)
function escAplicarTema(id) {
  const e = ESCENARIOS[id], r = document.documentElement.style;
  r.setProperty('--esc', e.col); r.setProperty('--esc-a', e.cielo[1][1]); r.setProperty('--esc-b', e.cielo[2][1]); r.setProperty('--esc-c', e.cielo[0][1]);
}

// ── Utilidades de color y azar ──
function escRng(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function escRGB(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function escMezcla(a, b, t) { const A = escRGB(a), B = escRGB(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
const escClaro = (h, t) => escMezcla(h, '#ffffff', t);
const escOscuro = (h, t) => escMezcla(h, '#000000', t);
function escAlfa(h, a) { const c = escRGB(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
const ESC_TAU = Math.PI * 2;

// ── Partículas ambientales (polen, luciérnagas, nieve, brasas, polvo) ──
function escPartCrear(esc, w, h, n) {
  const a = [], N = n || esc.part.n;
  for (let i = 0; i < N; i++) a.push({ x: Math.random() * w, y: Math.random() * h, ph: Math.random() * ESC_TAU, v: .4 + Math.random() * .9, r: .9 + Math.random() * 1.8 });
  return a;
}
// c = contexto · arr = partículas · t = segundos · sp = velocidad (1 = 60 fps, 2 = 30 fps)
function escPartDibujar(c, arr, esc, w, h, t, sp) {
  const T = esc.part, col = T.col; sp = sp || 1;
  c.save();
  for (const p of arr) {
    let a = .5, r = p.r;
    switch (T.tipo) {
      case 'polen':
        p.x += (.22 * p.v + Math.sin(t * .8 + p.ph) * .18) * sp; p.y += (-.1 * p.v + Math.cos(t * .6 + p.ph) * .14) * sp;
        a = .3 + .3 * Math.sin(t * 1.4 + p.ph); break;
      case 'luciernaga':
        p.x += Math.sin(t * .5 + p.ph) * .35 * sp; p.y += Math.cos(t * .43 + p.ph) * .3 * sp;
        a = Math.pow(Math.max(0, Math.sin(t * 1.7 + p.ph)), 2); r = 1.6; break;
      case 'nieve':
        p.y += (.45 + p.v * .7) * sp; p.x += (Math.sin(t * .9 + p.ph) * .35 + .25) * sp; a = .55 + .35 * Math.sin(p.ph); break;
      case 'brasa':
        p.y -= (.35 + p.v * .6) * sp; p.x += Math.sin(t * 2 + p.ph) * .3 * sp; a = Math.max(0, Math.min(1, p.y / h * 1.6)) * (.55 + .4 * Math.sin(t * 6 + p.ph)); r = p.r * .9; break;
      case 'polvo':
        p.x += (1.2 + p.v * 1.2) * sp; p.y += Math.sin(t + p.ph) * .12 * sp; a = .22; break;
    }
    if (p.x > w + 6) p.x = -6; else if (p.x < -6) p.x = w + 6;
    if (p.y > h + 6) p.y = -6; else if (p.y < -6) p.y = h + 6;
    if (a <= .02) continue;
    c.fillStyle = 'rgba(' + col + ',' + (a * .22).toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, r * 3.2, 0, ESC_TAU); c.fill();   // resplandor
    c.fillStyle = 'rgba(' + col + ',' + Math.min(1, a).toFixed(3) + ')';
    if (T.tipo === 'polvo') { c.fillRect(p.x, p.y, 6, 1.2); } else { c.beginPath(); c.arc(p.x, p.y, r, 0, ESC_TAU); c.fill(); }
  }
  c.restore();
}

// ═══════════════════════════════════════════════════════
//  PANORAMA (fondo animado de login, menú y cartas)
//  Capas: cielo · astro · aurora · nubes · tierra (montañas + campo) · partículas · duelistas
// ═══════════════════════════════════════════════════════
function escMontana(c, w, h, yBase, amp, col, rng, freq) {
  const f1 = rng() * 6.28, f2 = rng() * 6.28, f3 = rng() * 6.28;
  c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w + 5; x += 5) {
    const u = x / w * freq;
    c.lineTo(x, yBase - amp * (.5 + .5 * Math.sin(u * 2 + f1)) * (.55 + .45 * Math.sin(u * 5.3 + f2)) - amp * .16 * Math.sin(u * 11 + f3));
  }
  c.lineTo(w, h); c.closePath(); c.fill();
}
function escDibCielo(c, w, h, esc, seed) {
  const rng = escRng(seed || 11), hz = h * esc.horizonte;
  const g = c.createLinearGradient(0, 0, 0, hz); esc.cielo.forEach(s => g.addColorStop(s[0], s[1]));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (esc.estrellas) {
    const n = Math.round(esc.estrellas * w * hz / 5200);
    for (let i = 0; i < n; i++) {
      const y = rng() * hz * .8, a = (1 - y / hz) * (.35 + rng() * .65) * Math.min(1, esc.estrellas + .2);
      c.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; const r = rng() < .12 ? 1.6 : .9; c.fillRect(rng() * w, y, r, r);
    }
  }
}
function escDibAstro(c, w, h, esc, t) {
  const A = esc.astro, x = w * A.x, y = h * A.y, r = Math.max(10, h * A.r), pulso = 1 + Math.sin(t * .9) * .04;
  const g = c.createRadialGradient(x, y, r * .4, x, y, r * (A.tipo === 'luna' ? 5 : 6.5) * pulso);
  g.addColorStop(0, 'rgba(' + A.glow + ',.62)'); g.addColorStop(.35, 'rgba(' + A.glow + ',.22)'); g.addColorStop(1, 'rgba(' + A.glow + ',0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = A.col; c.beginPath(); c.arc(x, y, r, 0, ESC_TAU); c.fill();
  if (A.tipo === 'luna') { c.fillStyle = 'rgba(150,165,210,.35)'; for (const [dx, dy, rr] of [[-.3, -.2, .22], [.25, .15, .3], [-.1, .4, .14]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, rr * r, 0, ESC_TAU); c.fill(); } }
}
function escDibAurora(c, w, h, esc, t) {
  c.save(); c.globalCompositeOperation = 'lighter';
  const hz = h * esc.horizonte;
  for (let j = 0; j < 3; j++) {
    const g = c.createLinearGradient(0, hz * .1, 0, hz * .75);
    g.addColorStop(0, 'rgba(60,255,170,0)'); g.addColorStop(.45, j === 1 ? 'rgba(170,110,255,.30)' : 'rgba(70,255,180,.30)'); g.addColorStop(1, 'rgba(60,255,170,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, hz * .8);
    for (let x = 0; x <= w; x += 14) c.lineTo(x, hz * (.3 + j * .08) + Math.sin(x * .006 + t * .35 + j * 1.7) * hz * .1 + Math.sin(x * .017 - t * .5 + j) * hz * .03);
    c.lineTo(w, hz * .85); for (let x = w; x >= 0; x -= 14) c.lineTo(x, hz * (.55 + j * .08) + Math.sin(x * .005 + t * .3 + j) * hz * .06);
    c.closePath(); c.fill();
  }
  c.restore();
}
function escDibNubes(c, w, h, esc, t) {
  const hz = h * esc.horizonte; c.save();
  for (let i = 0; i < 6; i++) {
    const sp = 5 + i * 2.2, x = ((i * w / 6 * 1.15 + t * sp) % (w + 320)) - 160, y = hz * (.16 + (i % 3) * .17) + Math.sin(i * 3.1) * 8, s = (70 + (i % 3) * 36) * (h / 700 + .4);
    c.fillStyle = 'rgba(' + esc.nubes + ',' + (.1 + (i % 2) * .06) + ')';
    for (const [dx, dy, k] of [[0, 0, 1], [.55, .1, .75], [-.55, .12, .7], [.15, -.22, .62], [-.2, .14, .8]]) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s * .5, s * .46 * k, s * .22 * k, 0, 0, ESC_TAU); c.fill(); }
  }
  c.restore();
}
function escDibTierra(c, w, h, esc, seed) {
  const rng = escRng((seed || 11) + 5), hz = h * esc.horizonte, S = esc.suelo;
  // montañas lejanas → cercanas
  esc.montes.forEach((col, i) => {
    const base = hz - h * .012 * (esc.montes.length - 1 - i), amp = h * (.2 - i * .045);
    escMontana(c, w, h, base, amp, col, rng, 2 + i * .8);
    const bg = c.createLinearGradient(0, base - amp, 0, base); bg.addColorStop(0, 'rgba(' + esc.bruma + ',0)'); bg.addColorStop(1, 'rgba(' + esc.bruma + ',' + (.2 - i * .04) + ')');
    c.fillStyle = bg; c.fillRect(0, base - amp, w, amp + 2);
  });
  if (esc.humo) {   // columnas de humo del volcán
    for (let i = 0; i < 3; i++) { const x = w * (.18 + i * .31 + rng() * .06), g = c.createLinearGradient(0, hz * .35, 0, hz); g.addColorStop(0, 'rgba(40,16,20,0)'); g.addColorStop(1, 'rgba(60,24,24,.55)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, hz * .7, w * .05, hz * .34, 0, 0, ESC_TAU); c.fill(); }
  }
  if (esc.cactus) for (let i = 0; i < 9; i++) escCactus(c, rng() * w, hz + 4 + rng() * 6, (.7 + rng() * .8) * h / 600, '#6a3a4a');
  if (esc.arboleda) {   // línea de árboles al horizonte
    for (let row = 0; row < 2; row++) for (let x = -10; x < w + 10; x += 9 + row * 3) {
      const r = 9 + rng() * 11 - row * 2; c.fillStyle = row ? escOscuro(esc.arboleda, .35) : esc.arboleda;
      c.beginPath(); c.ellipse(x + rng() * 6, hz + 3 - row * 5, r * .8, r, 0, 0, ESC_TAU); c.fill();
    }
  }
  // campo
  const gg = c.createLinearGradient(0, hz, 0, h);
  gg.addColorStop(0, escClaro(S.a, .28)); gg.addColorStop(.3, S.a); gg.addColorStop(1, escOscuro(S.b, .38));
  c.fillStyle = gg; c.fillRect(0, hz, w, h - hz);
  const hg = c.createLinearGradient(0, hz - 2, 0, hz + h * .12); hg.addColorStop(0, 'rgba(' + esc.bruma + ',.45)'); hg.addColorStop(1, 'rgba(' + esc.bruma + ',0)');
  c.fillStyle = hg; c.fillRect(0, hz - 2, w, h * .12 + 2);
  // manchas de color con perspectiva
  for (let i = 0; i < 90; i++) {
    const u = Math.pow(rng(), 1.5), y = hz + u * (h - hz), sc = .25 + u * 1.2;
    c.fillStyle = escAlfa(rng() < .5 ? S.c : S.b, .1 + rng() * .1); c.beginPath(); c.ellipse(rng() * w, y, (30 + rng() * 90) * sc, (5 + rng() * 14) * sc, 0, 0, ESC_TAU); c.fill();
  }
  if (S.det === 'basalto') {   // grietas de lava
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let x = rng() * w, y = hz + rng() * (h - hz) * .8; const pts = [[x, y]];
      for (let k = 0; k < 9; k++) { x += (rng() - .45) * 60; y += 8 + rng() * 22; pts.push([x, y]); }
      for (const [lw, col] of [[7, 'rgba(255,70,10,.18)'], [3, 'rgba(255,130,30,.75)'], [1.2, 'rgba(255,230,140,.95)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
    }
  }
  if (S.det === 'arena') {   // dunas
    for (let j = 0; j < 7; j++) {
      const y0 = hz + (h - hz) * (.08 + j * .13); c.strokeStyle = j % 2 ? 'rgba(255,240,200,.28)' : 'rgba(150,80,40,.20)'; c.lineWidth = 2 + j * .6;
      c.beginPath(); for (let x = 0; x <= w; x += 12) { const y = y0 + Math.sin(x * .006 + j * 1.7) * (8 + j * 3); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    }
  }
  // primer plano: pasto / montículos de nieve / rocas
  const N = Math.round(w / 5);
  for (let i = 0; i < N; i++) {
    const u = Math.pow(rng(), .7), y = hz + 6 + u * (h - hz - 6), sc = .3 + u * 1.5, x = rng() * w;
    if (S.det === 'nieve') { c.fillStyle = rng() < .5 ? 'rgba(255,255,255,.55)' : 'rgba(150,190,225,.28)'; c.beginPath(); c.ellipse(x, y, (14 + rng() * 26) * sc, (3 + rng() * 5) * sc, 0, 0, ESC_TAU); c.fill(); }
    else if (S.det === 'basalto') { c.fillStyle = rng() < .5 ? 'rgba(10,6,12,.5)' : 'rgba(86,70,80,.4)'; c.beginPath(); c.moveTo(x - 9 * sc, y); c.lineTo(x - 3 * sc, y - (6 + rng() * 14) * sc); c.lineTo(x + 8 * sc, y); c.fill(); }
    else if (S.det === 'arena') { c.fillStyle = 'rgba(255,230,180,.22)'; c.beginPath(); c.ellipse(x, y, (10 + rng() * 22) * sc, 2 * sc, 0, 0, ESC_TAU); c.fill(); }
    else {
      const hh = (6 + rng() * 14) * sc, lean = (rng() - .5) * 10 * sc;
      c.strokeStyle = rng() < .3 ? escClaro(S.c, .15) : escOscuro(S.b, .15 + rng() * .35); c.lineWidth = Math.max(1, sc * 1.3); c.beginPath();
      for (let k = -1; k <= 1; k++) { c.moveTo(x + k * 2.4 * sc, y); c.quadraticCurveTo(x + k * 3 * sc + lean * .4, y - hh * .6, x + k * 4.5 * sc + lean, y - hh); } c.stroke();
      if (S.flores && S.flores.length && rng() < .05) { c.fillStyle = S.flores[Math.floor(rng() * S.flores.length)]; c.beginPath(); c.arc(x, y - hh, 1.6 * sc + .6, 0, ESC_TAU); c.fill(); }
    }
  }
  // viñeta suave en los bordes inferiores
  const vg = c.createLinearGradient(0, h * .8, 0, h); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(' + esc.luz.vig + ',.45)'); c.fillStyle = vg; c.fillRect(0, h * .8, w, h * .2);
}
function escCactus(c, x, y, k, col) {
  c.fillStyle = col; const w = 7 * k, h = 34 * k;
  c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, w / 2); c.fill();
  c.beginPath(); c.roundRect(x - w * 2.1, y - h * .62, w * .9, h * .4, w / 2); c.fill(); c.fillRect(x - w * 2.1, y - h * .3, w * 1.8, w * .8);
  c.beginPath(); c.roundRect(x + w * 1.2, y - h * .78, w * .9, h * .42, w / 2); c.fill(); c.fillRect(x + w * .2, y - h * .42, w * 1.8, w * .8);
}

// Miniatura estática de un escenario (para los selectores)
function escMiniatura(canvas, id) {
  const e = ESCENARIOS[id]; if (!e) return;
  const w = canvas.width, h = canvas.height, c = canvas.getContext('2d');
  escDibCielo(c, w, h, e, 3); escDibAstro(c, w, h, e, 0); escDibTierra(c, w, h, e, 3);
  const g = c.createLinearGradient(0, h * .55, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}

// ── Controlador de un panorama animado ──
const _panos = [];
function crearPanorama(canvas, opts) {
  opts = opts || {};
  const P = {
    canvas, esc: ESCENARIOS[escVista()], w: 0, h: 0, dpr: 1, cielo: null, tierra: null, part: null,
    fijar(id) { P.esc = ESCENARIOS[id] || ESCENARIOS.cosecha; P.w = 0; },   // fuerza repintar las capas
    medir() {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      if (w === P.w && h === P.h && P.cielo) return true;
      P.w = w; P.h = h; P.dpr = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const mk = fn => { const k = document.createElement('canvas'); k.width = canvas.width; k.height = canvas.height; const c = k.getContext('2d'); c.scale(dpr, dpr); fn(c); return k; };
      P.cielo = mk(c => escDibCielo(c, w, h, P.esc, 11));
      P.tierra = mk(c => escDibTierra(c, w, h, P.esc, 11));
      P.part = escPartCrear(P.esc, w, h, Math.round(P.esc.part.n * Math.min(1.6, w / 900 + .4)));
      return true;
    },
    dibujar(t) {
      if (!P.medir()) return;
      const c = canvas.getContext('2d'), w = P.w, h = P.h, e = P.esc;
      c.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
      c.drawImage(P.cielo, 0, 0, w, h);
      escDibAstro(c, w, h, e, t);
      if (e.aurora) escDibAurora(c, w, h, e, t);
      escDibNubes(c, w, h, e, t);
      c.drawImage(P.tierra, 0, 0, w, h);
      escPartDibujar(c, P.part, e, w, h, t, 2);
    },
  };
  _panos.push(P);
  return P;
}
let _escUlt = 0;
function escBucle(ts) {
  requestAnimationFrame(escBucle);
  if (ts - _escUlt < 32) return; _escUlt = ts;
  if (document.hidden || (typeof running !== 'undefined' && running)) return;
  for (const P of _panos) if (P.canvas.getClientRects().length) P.dibujar(ts / 1000);
}

// ── Selector de escenario (miniaturas) ──
// <div data-esc-selector="mapa"> elige el mapa de la partida · <div data-esc-selector="fondo"> elige el fondo de los menús
function escConstruirSelector(host, opts) {
  opts = opts || {}; host.innerHTML = '';
  const kind = host.dataset.escSelector === 'fondo' ? 'fondo' : 'mapa', grande = !!opts.grande || host.hasAttribute('data-grande');
  host.classList.add('esc-sel'); host.classList.toggle('esc-grande', grande);
  const mk = (id, titulo, sub) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'esc-chip'; b.dataset.esc = id; b.dataset.kind = kind;
    const E = ESCENARIOS[id];
    b.title = titulo + (sub ? ' · ' + sub : '') + (kind === 'mapa' && E && E.mapa ? ' — Mapa: ' + E.mapa.nombre : '');
    if (id === 'aleatorio') b.innerHTML = '<span class="esc-azar">🎲</span><span class="esc-n">Al azar</span>';
    else {
      const cv = document.createElement('canvas'); cv.width = grande ? 240 : 132; cv.height = grande ? 140 : 78; b.appendChild(cv); escMiniatura(cv, id);
      const n = document.createElement('span'); n.className = 'esc-n';
      n.innerHTML = '<i>' + E.icono + '</i> ' + (kind === 'mapa' ? E.mapa.nombre : E.nombre) + (grande ? '<small>' + E.sub + '</small>' : '');
      b.appendChild(n);
    }
    b.onclick = () => kind === 'fondo' ? fondoFijar(id) : escFijar(id); host.appendChild(b);
  };
  ESC_ORDEN.forEach(id => mk(id, ESCENARIOS[id].nombre, ESCENARIOS[id].sub));
  mk('aleatorio', 'Al azar', '');
  escActualizarSelectores();
}
function escActualizarSelectores() {
  const m = escSeleccion(), f = fondoSeleccion();
  document.querySelectorAll('.esc-chip').forEach(b => b.classList.toggle('active', b.dataset.esc === (b.dataset.kind === 'fondo' ? f : m)));
  const txt = (sel, mapa) => { if (sel === 'aleatorio') return '🎲 Al azar'; const e = ESCENARIOS[sel]; return mapa ? '🗺️ ' + e.mapa.nombre + ' · ' + e.nombre : e.icono + ' ' + e.nombre + ' · ' + e.sub; };
  document.querySelectorAll('.esc-actual').forEach(el => { el.textContent = txt(m, true); });
  document.querySelectorAll('.fondo-actual').forEach(el => { el.textContent = txt(f, false); });
}
function escIniciar() {
  escAplicarTema(escVista());
  [['login-canvas', 'login'], ['reg-canvas', 'reg'], ['home-canvas', 'home'], ['cartas-canvas', 'cartas']].forEach(([id, k]) => {
    const cv = document.getElementById(id); if (cv) crearPanorama(cv);
  });
  document.querySelectorAll('[data-esc-selector]').forEach(h => escConstruirSelector(h));
  requestAnimationFrame(escBucle);
}
window.addEventListener('load', escIniciar);
