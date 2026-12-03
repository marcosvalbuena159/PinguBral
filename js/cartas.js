// ═══════════════════════════════════════════════════════
//  CARTAS — modo estilo Card-Jitsu (2 jugadores en el mismo dispositivo)
//
//  Reglas:
//   1. Se elige un ASPECTO (vida, resistencia, daño de ataque, daño mágico).
//      El jugador que elige se alterna cada ronda.
//   2. Jugador 1 ve su mano y escoge una carta → se tapan.
//   3. Jugador 2 ve su mano y escoge una carta.
//   4. Se revelan: gana la ronda la carta con mayor valor en ese aspecto
//      (valor = stat del personaje × nivel de la carta).
//   5. El ganador suma 1 punto en ESE aspecto. Gana la partida quien
//      llegue primero a 3 puntos acumulados en un mismo aspecto.
// ═══════════════════════════════════════════════════════

const PUNTOS_META = 3;
const TAM_MANO = 5;
let C = null;

// ── Dibujo de una carta ─────────────────────────────────
function htmlCarta(key, nivel, o) {
  o = o || {};
  if (o.dorso) return `<div class="carta dorso"><div class="carta-dorso-in">🐧</div></div>`;
  const d = PERSONAJES[key], cat = CATEGORIAS[d.categoria];
  const filas = Object.entries(ASPECTOS).map(([k, a]) =>
    `<div class="cs-fila${o.aspecto === k ? ' hl' : ''}"><span>${a.icono}</span><b>${valorCarta(key, k, nivel)}</b></div>`).join('');
  return `<div class="carta nv-${nivel >= 9 ? 'alto' : nivel >= 5 ? 'medio' : 'bajo'}${o.sel ? ' sel' : ''}" data-pj="${key}" style="--pj:${d.color}">
    <div class="carta-nivel">Nv ${nivel}</div>
    <div class="carta-arte">${imgOrEmoji(d.imagen, d.icono, 'carta-img', 'carta-emoji')}</div>
    <div class="carta-nombre">${d.nombre}</div>
    <div class="carta-cat" style="color:${cat.color}">${cat.icono} ${cat.nombre}</div>
    <div class="carta-stats">${filas}</div></div>`;
}

// ── Inicio / salida ─────────────────────────────────────
function iniciarCartas(a1, a2) {
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('cartas-wrap').classList.remove('hidden');
  document.getElementById('ct-fin').classList.add('hidden');
  const cero = () => ({ vida: 0, resistencia: 0, ataque: 0, magia: 0 });
  C = { av: [a1, a2], mano: [[], []], pts: [cero(), cero()], ronda: 1, fase: 'aspecto',
        aspecto: null, quien: 0, pick: null, elegida: [null, null], res: null, ganador: null, ptsAspecto: null };
  for (let j = 0; j < 2; j++) for (let i = 0; i < TAM_MANO; i++) C.mano[j].push(robarCarta(j));
  renderCartas();
}
function salirCartas() {
  document.getElementById('cartas-wrap').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  navTo('home');
}
function revanchaCartas() { iniciarCartas(C.av[0], C.av[1]); }
function robarCarta(j) {
  const libres = Object.keys(PERSONAJES).filter(k => !C.mano[j].some(c => c.key === k));
  const pool = libres.length ? libres : Object.keys(PERSONAJES);
  const key = pool[Math.floor(Math.random() * pool.length)];
  return { key, nivel: getNivelCarta(key) };
}

// ── Acciones del jugador ────────────────────────────────
function elegirAspecto(a) {
  if (!C || C.fase !== 'aspecto') return;
  C.aspecto = a; C.quien = 0; C.fase = 'velo'; renderCartas();
}
function mostrarMano() { C.fase = 'turno'; C.pick = null; renderCartas(); }
function seleccionarCarta(i) { if (C.fase !== 'turno') return; C.pick = i; renderCartas(); }
function confirmarCarta() {
  if (C.fase !== 'turno' || C.pick === null) return;
  C.elegida[C.quien] = C.pick; C.pick = null;
  if (C.quien === 0) { C.quien = 1; C.fase = 'velo'; } else resolverRonda();
  renderCartas();
}
function resolverRonda() {
  const v = [0, 1].map(j => { const c = C.mano[j][C.elegida[j]]; return valorCarta(c.key, C.aspecto, c.nivel); });
  C.vals = v;
  C.res = v[0] > v[1] ? 0 : v[1] > v[0] ? 1 : -1;       // -1 = empate (nadie suma)
  if (C.res >= 0) {
    C.pts[C.res][C.aspecto]++;
    if (C.pts[C.res][C.aspecto] >= PUNTOS_META) { C.ganador = C.res; C.ptsAspecto = C.aspecto; }
  }
  C.fase = 'reveal';
}
function siguienteRonda() {
  if (C.ganador !== null) { finCartas(); return; }
  for (let j = 0; j < 2; j++) { C.mano[j].splice(C.elegida[j], 1); C.mano[j].push(robarCarta(j)); }
  C.ronda++; C.fase = 'aspecto'; C.aspecto = null; C.elegida = [null, null]; C.res = null; C.vals = null;
  renderCartas();
}
function finCartas() {
  registrarResultado('cartas', C.ganador === 0);
  const a = ASPECTOS[C.ptsAspecto];
  document.getElementById('ct-fin-titulo').textContent = '🏆 ¡Jugador ' + (C.ganador + 1) + ' gana!';
  document.getElementById('ct-fin-msg').textContent = PUNTOS_META + ' puntos en ' + a.icono + ' ' + a.nombre + ' · ronda ' + C.ronda;
  document.getElementById('ct-fin').classList.remove('hidden');
}

// ── Pintado ─────────────────────────────────────────────
const pips = n => Array.from({ length: PUNTOS_META }, (_, i) => `<i class="pip${i < n ? ' on' : ''}"></i>`).join('');

function renderCartas() {
  if (!C) return;
  document.getElementById('ct-ronda').textContent = 'Ronda ' + C.ronda;
  const a = C.aspecto ? ASPECTOS[C.aspecto] : null;
  document.getElementById('ct-asp').innerHTML = a ? `${a.icono} ${a.nombre}` : 'Sin aspecto';
  [0, 1].forEach(renderLado);
  renderCentro();
}

function renderLado(j) {
  const d = PERSONAJES[C.av[j]];
  const activo = C.fase === 'turno' && C.quien === j;
  const manoHtml = C.mano[j].map((c, i) => activo
    ? `<div class="mano-c" onclick="seleccionarCarta(${i})">${htmlCarta(c.key, c.nivel, { aspecto: C.aspecto, sel: C.pick === i })}</div>`
    : `<div class="mano-c">${htmlCarta(null, 0, { dorso: true })}</div>`).join('');
  document.getElementById('ct-j' + (j + 1)).innerHTML = `
    <div class="ct-av${activo ? ' turno' : ''}" data-pj="${d.key}" style="--pj:${d.color}">
      <div class="ct-av-art">${imgOrEmoji(d.imagen, d.icono, 'ct-av-img', 'ct-av-emoji')}</div>
      <div class="ct-av-txt"><div class="ct-av-j">Jugador ${j + 1}</div><div class="ct-av-pj">${d.nombre}</div></div>
    </div>
    <div class="ct-marcador">${Object.entries(ASPECTOS).map(([k, a]) =>
      `<div class="ct-m-fila${C.aspecto === k ? ' act' : ''}" title="${a.nombre}"><span>${a.icono}</span><div>${pips(C.pts[j][k])}</div></div>`).join('')}</div>
    <div class="ct-mano">${manoHtml}</div>`;
}

function renderCentro() {
  const el = document.getElementById('ct-centro');
  if (C.fase === 'aspecto') {
    const quien = (C.ronda - 1) % 2;
    el.innerHTML = `<div class="ct-msg">Jugador ${quien + 1}, elige el aspecto de la ronda</div>
      <div class="ct-aspectos">${Object.entries(ASPECTOS).map(([k, a]) =>
        `<button class="ct-asp-btn" style="--c:${a.color}" onclick="elegirAspecto('${k}')"><span>${a.icono}</span>${a.nombre}</button>`).join('')}</div>`;
  } else if (C.fase === 'velo') {
    el.innerHTML = `<div class="ct-msg">Turno del Jugador ${C.quien + 1}</div>
      <div class="ct-sub">Que solo mire ${C.quien === 0 ? 'el Jugador 1' : 'el Jugador 2'}. Aspecto: ${ASPECTOS[C.aspecto].icono} ${ASPECTOS[C.aspecto].nombre}</div>
      <button class="btn btn-gold" onclick="mostrarMano()">👁️ Mostrar mis cartas</button>`;
  } else if (C.fase === 'turno') {
    el.innerHTML = `<div class="ct-msg">Jugador ${C.quien + 1}: elige una carta</div>
      <div class="ct-sub">Aspecto: ${ASPECTOS[C.aspecto].icono} ${ASPECTOS[C.aspecto].nombre}</div>
      <button class="btn btn-p" ${C.pick === null ? 'disabled' : ''} onclick="confirmarCarta()">Confirmar ✔</button>`;
  } else if (C.fase === 'reveal') {
    const c = [0, 1].map(j => C.mano[j][C.elegida[j]]);
    const txt = C.res < 0 ? '🤝 Empate: nadie suma punto' : `✅ Punto para el Jugador ${C.res + 1}`;
    el.innerHTML = `<div class="ct-duelo">
        <div class="ct-duelo-c flip${C.res === 0 ? ' gana' : C.res === 1 ? ' pierde' : ''}">${htmlCarta(c[0].key, c[0].nivel, { aspecto: C.aspecto })}<div class="ct-val">${C.vals[0]}</div></div>
        <div class="ct-vs">VS</div>
        <div class="ct-duelo-c flip${C.res === 1 ? ' gana' : C.res === 0 ? ' pierde' : ''}">${htmlCarta(c[1].key, c[1].nivel, { aspecto: C.aspecto })}<div class="ct-val">${C.vals[1]}</div></div>
      </div>
      <div class="ct-msg">${ASPECTOS[C.aspecto].icono} ${ASPECTOS[C.aspecto].nombre} — ${txt}</div>
      <button class="btn btn-gold" onclick="siguienteRonda()">${C.ganador !== null ? 'Ver resultado 🏆' : 'Siguiente ronda ▶'}</button>`;
  }
}

document.addEventListener('keydown', e => {
  const w = document.getElementById('cartas-wrap');
  if (e.key === 'Escape' && w && !w.classList.contains('hidden')) salirCartas();
});
