// ═══════════════════════════════════════════════════════
//  MAIN — entrada al juego, menú principal y selección de modo
//  (la arena está en pvp.js, las cartas en cartas.js,
//   la colección en guarida.js)
//  Datos guardados en localStorage (sin Vercel ni Supabase por ahora).
// ═══════════════════════════════════════════════════════

// ── Almacenamiento local ────────────────────────────────
const DB_KEY = 'pb_db_v3';
function dbLoad() { try { return JSON.parse(localStorage.getItem(DB_KEY) || '{}'); } catch (e) { return {}; } }
function dbSave(db) { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {} }

let currentUser = null;
function defaultUser() {
  return { pass: '', created: Date.now(), wins: 0, losses: 0, cartasWins: 0, cartasLosses: 0, nivelesCartas: {} };
}
function getCurrUser() { return currentUser ? (dbLoad()[currentUser] || null) : null; }
function saveCurrUser(data) { if (!currentUser) return; const db = dbLoad(); db[currentUser] = data; dbSave(db); }

// Resultado de una partida ('pvp' | 'cartas' | 'ia')
function registrarResultado(modo, gano) {
  const u = getCurrUser(); if (!u) return;
  const k = modo === 'cartas' ? 'cartas' : modo === 'ia' ? 'ia' : modo === 'online' ? 'online' : '';
  const w = k ? k + 'Wins' : 'wins', l = k ? k + 'Losses' : 'losses';
  u[w] = (u[w] || 0) + (gano ? 1 : 0);
  u[l] = (u[l] || 0) + (gano ? 0 : 1);
  saveCurrUser(u);
}

// Resultado de una partida de Supervivencia: guarda el mejor tiempo. Devuelve { nuevo, prev } (prev = el récord anterior en segundos)
function registrarSupervivencia(seg, bajas, ck) {
  const u = getCurrUser(); if (!u) return null;
  const prev = u.svMejor || 0, nuevo = seg > prev;
  u.svPartidas = (u.svPartidas || 0) + 1; u.svBajas = (u.svBajas || 0) + bajas;
  if (nuevo) { u.svMejor = seg; u.svMejorBajas = bajas; u.svMejorPJ = ck; }
  saveCurrUser(u);
  return { nuevo, prev };
}

// Nivel de cada carta (1-10) — se usa en la guarida y en el modo cartas
function getNivelCarta(key) {
  const u = getCurrUser();
  return Math.min(NIVEL_CARTA_MAX, Math.max(1, (u && u.nivelesCartas && u.nivelesCartas[key]) || 1));
}
function setNivelCarta(key, n) {
  const u = getCurrUser(); if (!u) return;
  u.nivelesCartas = u.nivelesCartas || {};
  u.nivelesCartas[key] = Math.min(NIVEL_CARTA_MAX, Math.max(1, n));
  saveCurrUser(u);
}

// ── Utilidades compartidas ──────────────────────────────
function showToast(msg, col) {
  col = col || '#7ab8ff';
  let t = document.getElementById('pb-toast');
  if (!t) { t = document.createElement('div'); t.id = 'pb-toast'; document.body.appendChild(t); }
  t.textContent = msg; t.style.borderColor = col + '66'; t.style.color = col; t.style.opacity = '1';
  clearTimeout(t._to); t._to = setTimeout(() => { t.style.opacity = '0'; }, 2200);
}

// Imagen del personaje con respaldo en emoji si el archivo no existe
function imgOrEmoji(image, icon, imgCls, emojiCls) {
  imgCls = imgCls || 'char-compact-img'; emojiCls = emojiCls || 'char-compact-emoji';
  if (image) {
    return `<img src="${image}" class="${imgCls}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.removeProperty('display')">` +
           `<div class="${emojiCls}" style="display:none">${icon}</div>`;
  }
  return `<div class="${emojiCls}">${icon}</div>`;
}

// ── Entrada al juego ────────────────────────────────────
function doLogin() {
  const u = document.getElementById('li-u').value.trim(), p = document.getElementById('li-p').value;
  const err = document.getElementById('li-err');
  if (!u) { err.textContent = 'Ingresa tu usuario.'; return; }
  if (!p) { err.textContent = 'Ingresa la contraseña.'; return; }
  const db = dbLoad();
  if (!db[u]) { err.textContent = 'Usuario no encontrado.'; return; }
  if (db[u].pass !== p) { err.textContent = 'Contraseña incorrecta.'; return; }
  currentUser = u; err.textContent = ''; enterDash(u);
}
function doGuest() {
  const ns = ['IceBrawler', 'ArcticPengu', 'FrostyKing', 'SnowMaster', 'PolarHero'];
  currentUser = ns[Math.floor(Math.random() * ns.length)] + Math.floor(Math.random() * 999);
  const db = dbLoad(); db[currentUser] = defaultUser(); dbSave(db);
  enterDash(currentUser);
}
function showReg() { document.getElementById('login').classList.add('hidden'); document.getElementById('register').classList.remove('hidden'); }
function doReg() {
  const u = document.getElementById('ru').value.trim(), p = document.getElementById('rp').value, p2 = document.getElementById('rp2').value;
  const err = document.getElementById('reg-err');
  if (u.length < 3) { err.textContent = 'Usuario muy corto.'; return; }
  if (p.length < 4) { err.textContent = 'Contraseña muy corta.'; return; }
  if (p !== p2) { err.textContent = 'Las contraseñas no coinciden.'; return; }
  const db = dbLoad(); if (db[u]) { err.textContent = 'Usuario ya existe.'; return; }
  const nu = defaultUser(); nu.pass = p; db[u] = nu; dbSave(db);
  err.style.color = '#66ff88'; err.textContent = '¡Cuenta creada!';
  currentUser = u; setTimeout(() => enterDash(u), 600);
}
function showLogin() {
  currentUser = null;
  document.getElementById('login').classList.remove('hidden'); document.getElementById('register').classList.add('hidden');
  document.getElementById('dashboard').classList.add('hidden'); document.getElementById('game-wrap').classList.add('hidden');
  const cw = document.getElementById('cartas-wrap'); if (cw) cw.classList.add('hidden');
}
function enterDash(name) {
  document.getElementById('login').classList.add('hidden'); document.getElementById('register').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('tb-pname').textContent = name;
  document.getElementById('home-count').textContent = Object.keys(PERSONAJES).length;
  navTo('home');
}

// ── Navegación entre pantallas ──────────────────────────
const PAGES = ['home', 'modesel', 'guarida', 'charsel', 'online'];
function navTo(page) {
  PAGES.forEach(p => { const el = document.getElementById('page-' + p); if (el) el.classList.toggle('hidden', p !== page); });
  // 'charsel' pertenece al flujo de Jugar
  const activo = (page === 'charsel' || page === 'online') ? 'modesel' : page;
  document.querySelectorAll('.snav').forEach(n => n.classList.toggle('active', n.dataset.page === activo));
  if (page === 'modesel') buildHexModes('offline');
  else if (page === 'guarida') buildGuarida('chars');
  else if (page === 'charsel') { buildCharSel(true); if (typeof escActualizarSelectores === 'function') escActualizarSelectores(); }
  else if (page === 'online') { if (typeof netMostrarSala === 'function') netMostrarSala(); }
  else if (page === 'home') actualizarTarjetaHome();
}

// ── Tarjeta del jugador en el menú principal ──
function actualizarTarjetaHome() {
  const u = getCurrUser(); if (!u) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('hc-name', currentUser); set('hc-w', u.wins || 0); set('hc-l', u.losses || 0); set('hc-c', u.cartasWins || 0);
}

// ── Selección de modo ───────────────────────────────────
const MODES = {
  offline: [
    { icon: '⚔️', name: 'Arena 1 vs 1', desc: 'Duelo local\nDestruye la base', col: '#ff8a4c', action: () => abrirSeleccion('pvp') },
    { icon: '🃏', name: 'Cartas',       desc: 'Duelo estilo\nCard-Jitsu',      col: '#b58cff', action: () => abrirSeleccion('cartas') },
    { icon: '🤖', name: '1 vs IA',      desc: 'Mapa hexágono\ncontra un bot',  col: '#3ddbd0', action: () => abrirSeleccion('ia') },
    { icon: '🧟', name: 'Supervivencia', desc: 'Pingüinos negros\nsin parar',  col: '#ffd166', action: () => abrirSeleccion('sup') },
  ],
  online: [
    { icon: '⚔️', name: '1 vs 1',  desc: 'Mapa grande\npor internet', col: '#ff8a4c', action: () => { modoSel = 'online'; navTo('online'); } },
    { icon: '🃏', name: 'Cartas',  desc: 'Cartas\nonline',         col: '#b58cff', locked: true },
    { icon: '👥', name: '2 vs 2',  desc: 'Equipo de 2\nonline',    col: '#3ddbd0', locked: true },
    { icon: '🛡️', name: '4 vs 4',  desc: 'Equipo de 4\nonline',    col: '#5ab0ff', locked: true },
  ],
};
let currentModeTab = 'offline';
function setModeTab(tab) {
  currentModeTab = tab;
  ['offline', 'online'].forEach(t => { const el = document.getElementById('mt-' + t); if (el) el.classList.toggle('active', t === tab); });
  buildHexModes(tab);
}
function buildHexModes(tab) {
  currentModeTab = tab || currentModeTab;
  const wrap = document.getElementById('hex-modes'); if (!wrap) return; wrap.innerHTML = '';
  const HW = 160, HH = 180;
  MODES[currentModeTab].forEach(m => {
    const col = m.col, card = document.createElement('div');
    card.className = 'hex-card' + (m.locked ? ' locked' : '');
    card.style.cssText = `width:${HW}px;height:${HH}px;`;
    const pts = `${HW / 2},4 ${HW - 5},${HH * .26} ${HW - 5},${HH * .74} ${HW / 2},${HH - 4} 5,${HH * .74} 5,${HH * .26}`;
    const id2 = 'hg' + Math.random().toString(36).slice(2);
    card.style.setProperty('--hc', col);
    card.innerHTML = `<svg width="${HW}" height="${HH}" style="display:block;overflow:visible"><defs><linearGradient id="${id2}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${col}" stop-opacity="${m.locked ? .14 : .42}"/><stop offset="55%" stop-color="${col}" stop-opacity="${m.locked ? .06 : .16}"/><stop offset="100%" stop-color="#150a2c" stop-opacity=".85"/></linearGradient></defs><polygon class="hc-glow" points="${pts}" fill="none" stroke="${col}" stroke-width="6" stroke-opacity="${m.locked ? 0 : .22}"/><polygon points="${pts}" fill="url(#${id2})" stroke="${col}" stroke-width="${m.locked ? '1.2' : '2.4'}" stroke-opacity="${m.locked ? .35 : .95}"/><polygon points="${pts}" fill="none" stroke="#fff" stroke-width="1" stroke-opacity="${m.locked ? 0 : .22}" transform="translate(${HW * .04} ${HH * .03}) scale(.92)"/></svg><div class="hc-inner"><div class="hci-icon">${m.icon}</div><div class="hci-name" style="color:${col}">${m.name}</div><div class="hci-desc">${m.desc.replace('\n', '<br>')}</div></div>`;
    if (!m.locked && m.action) { card.onclick = m.action; card.style.cursor = 'pointer'; }
    wrap.appendChild(card);
  });
}

// ── Eventos globales ────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') { const li = document.getElementById('login'); if (li && !li.classList.contains('hidden')) doLogin(); }
});
document.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('load', () => showLogin());
