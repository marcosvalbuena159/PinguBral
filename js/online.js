// ═══════════════════════════════════════════════════════
//  ONLINE 1 vs 1 — sin servidor propio
//
//  Cómo funciona (resumen):
//   1) Conexión: WebRTC punto a punto (RTCDataChannel). Como no hay servidor, el
//      "saludo" se hace a mano: el anfitrión crea un CÓDIGO, se lo manda al rival
//      (WhatsApp, Discord…), el rival responde con otro código y listo.
//   2) Partida: LOCKSTEP determinista. Los dos celulares/PC corren EXACTAMENTE la
//      misma simulación (actualizar() de pvp.js) con la misma semilla; por internet
//      solo viajan las teclas de cada jugador (7 bits por paso). El anfitrión es P1
//      y el invitado es P2.
//   3) Seguridad: cada medio segundo se compara un "hash" del estado (posiciones,
//      vida, enfriamientos, semilla…). Si no coincide se avisa (desincronización).
//
//  Para que funcione NO se puede usar Math.random() fuera de la semilla durante un
//  paso de la simulación (aquí se cambia por un generador con semilla) ni nada que
//  dependa del reloj o del dibujo dentro de la lógica.
// ═══════════════════════════════════════════════════════

const NET = {
  rol: null,                 // 'host' | 'guest'
  pc: null, dc: null,
  abierto: false,            // canal de datos abierto
  activo: false,             // hay una partida online corriendo
  nombreRival: '', miPick: null, pickRival: null, listoYo: false, listoRival: false,
  rtt: 0, D: 4,              // ping (ms) y retraso de entrada (en pasos de 1/60 s)
  mid: 0, f: 0,              // número de partida y paso actual
  loc: {}, rem: {}, hl: {}, hr: {},
  rs: 0, sk: {}, desync: 0, tStall: 0, fin: false, ui: 'inicio', gen: 0,
};
const NET_VER = '2';   // 2 = el online se juega en el mapa grande (El Hexágono)

// ── Utilidades ──────────────────────────────────────────
const netEl = id => document.getElementById(id);
function netMsg(txt, col) { const e = netEl('net-msg'); if (e) { e.textContent = txt || ''; e.style.color = col || ''; } }
// Huella de las estadísticas de TODOS los personajes: si los dos no tienen el mismo balance, la simulación se desincroniza
function netVersion() {
  let h = 2166136261 >>> 0; const mix = s => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; };
  mix(NET_VER);
  Object.keys(PERSONAJES).sort().forEach(k => {
    const d = PERSONAJES[k], a = d.arena, A = a.ataque || {};
    mix(k + d.categoria + d.alcance + a.hp + ':' + a.spd + ':' + A.dano + ':' + A.cd + ':' + A.alcance + ':' + (a.skills || []).map(s => [s.cd, s.dano, s.rango, s.golpes].join(',')).join(';'));
  });
  mix(JSON.stringify(BALANCE.xp || {})); mix(String(BHP));
  return h.toString(36);
}
function netRand() {   // mulberry32 (semilla compartida)
  NET.rs = (NET.rs + 0x6D2B79F5) >>> 0; let t = NET.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function netConRng(fn) { const r = Math.random; Math.random = netRand; try { return fn(); } finally { Math.random = r; } }

// ── Códigos de sala (la descripción de la conexión, comprimida y en texto) ──
async function netCodificar(desc) {
  const bytes = new TextEncoder().encode(JSON.stringify({ t: desc.type, s: desc.sdp }));
  let out = bytes, pref = 'PB0';
  if (typeof CompressionStream === 'function') {
    try { out = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); pref = 'PB1'; } catch (e) { out = bytes; pref = 'PB0'; }
  }
  let bin = ''; out.forEach(b => { bin += String.fromCharCode(b); });
  return pref + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function netDecodificar(code) {
  code = String(code || '').replace(/\s+/g, '');
  const pref = code.slice(0, 3); if (pref !== 'PB0' && pref !== 'PB1') throw new Error('Ese código no es de Heroxames.');
  let b64 = code.slice(3).replace(/-/g, '+').replace(/_/g, '/'); while (b64.length % 4) b64 += '=';
  let bytes; try { bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); } catch (e) { throw new Error('El código está incompleto o dañado. Cópialo de nuevo completo.'); }
  let txt;
  if (pref === 'PB1') {
    if (typeof DecompressionStream !== 'function') throw new Error('Tu navegador es muy viejo para leer este código.');
    try { txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } catch (e) { throw new Error('El código está incompleto o dañado. Cópialo de nuevo completo.'); }
  } else txt = new TextDecoder().decode(bytes);
  let o; try { o = JSON.parse(txt); } catch (e) { throw new Error('El código está dañado.'); }
  if (!o || !o.s || !o.t) throw new Error('El código está dañado.');
  return { type: o.t, sdp: o.s };
}
function netEsperarICE(pc, ms) {
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    let to = 0;
    const fin = () => { pc.removeEventListener('icegatheringstatechange', ch); clearTimeout(to); res(); };
    const ch = () => { if (pc.iceGatheringState === 'complete') fin(); };
    pc.addEventListener('icegatheringstatechange', ch); to = setTimeout(fin, ms);
  });
}
function netCopiar(id) {
  const t = netEl(id); if (!t || !t.value) return;
  const ok = () => showToast('📋 Código copiado', '#66ff88');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok, () => { t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} });
  else { t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} }
}

// ── Pantalla de la sala (lobby) ─────────────────────────
function netMostrarSala() { if (!NET.abierto) netCerrar(false); netUI(NET.abierto ? 'conectado' : 'inicio'); }
function netUI(est) {
  NET.ui = est;
  [['net-inicio', 'inicio'], ['net-host', 'host'], ['net-guest', 'guest'], ['net-ok', 'conectado']].forEach(([id, e]) => { const el = netEl(id); if (el) el.classList.toggle('hidden', e !== est); });
  netMsg('');
}
function netNuevoPC() {
  netCerrar(false);
  const gen = ++NET.gen;
  const pc = new RTCPeerConnection({ iceServers: typeof window.PB_ICE !== 'undefined' ? window.PB_ICE : [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] });
  NET.pc = pc;
  pc.onconnectionstatechange = () => {
    if (gen !== NET.gen) return;
    const s = pc.connectionState;
    if (s === 'failed') netPerdida('No se pudo conectar (¿red o firewall?). Prueba de nuevo.');
    else if (s === 'closed') netPerdida('Se cerró la conexión.');
  };
  return pc;
}
function netPrepararCanal(dc) {
  NET.dc = dc; const gen = NET.gen;
  let abierto = false;
  const abrir = () => {   // el invitado recibe el canal YA abierto (no siempre llega el evento 'open'), por eso se llama también directamente
    if (gen !== NET.gen || abierto) return; abierto = true;
    NET.abierto = true;
    netEnviar({ t: 'hola', n: currentUser || 'Pingüino', v: netVersion() });
    clearInterval(NET.pingT); NET.pingT = setInterval(() => netEnviar({ t: 'p', c: performance.now() }), 1000);
  };
  dc.onopen = abrir; if (dc.readyState === 'open') abrir();
  dc.onclose = () => { if (gen === NET.gen) netPerdida('Tu rival se desconectó.'); };
  dc.onmessage = netRecibir;
}
// Anfitrión: crea la oferta
async function netCrearSala() {
  if (typeof RTCPeerConnection !== 'function') return showToast('Tu navegador no permite el modo online', '#ff8080');
  NET.rol = 'host'; netUI('host');
  netEl('net-code-o').value = ''; netEl('net-code-r').value = ''; netMsg('⏳ Creando tu sala…');
  try {
    const pc = netNuevoPC(); netPrepararCanal(pc.createDataChannel('pb', { ordered: true }));
    await pc.setLocalDescription(await pc.createOffer());
    await netEsperarICE(pc, 4000);
    netEl('net-code-o').value = await netCodificar(pc.localDescription);
    netMsg('Listo. Envía el código a tu rival y espera su respuesta.', '#66ff88');
  } catch (e) { netMsg('No se pudo crear la sala: ' + (e && e.message || e), '#ff8080'); }
}
async function netHostConectar() {
  const v = netEl('net-code-r').value; if (!v.trim()) return netMsg('Pega primero el código de respuesta de tu rival.', '#ffcc66');
  try {
    const d = await netDecodificar(v); if (d.type !== 'answer') throw new Error('Ese es un código de sala, no una respuesta. Pega el que te mandó tu rival de vuelta.');
    await NET.pc.setRemoteDescription(d); netMsg('🔌 Conectando…');
  } catch (e) { netMsg(e.message || String(e), '#ff8080'); }
}
// Invitado: recibe la oferta y crea la respuesta
function netUnirseUI() { NET.rol = 'guest'; netUI('guest'); netEl('net-code-in').value = ''; netEl('net-code-a').value = ''; netEl('net-resp').classList.add('hidden'); }
async function netGuestResponder() {
  const v = netEl('net-code-in').value; if (!v.trim()) return netMsg('Pega primero el código que te mandó el anfitrión.', '#ffcc66');
  if (typeof RTCPeerConnection !== 'function') return netMsg('Tu navegador no permite el modo online.', '#ff8080');
  try {
    const d = await netDecodificar(v); if (d.type !== 'offer') throw new Error('Ese código no es de una sala. Pega el que te envió el anfitrión.');
    netMsg('⏳ Preparando tu respuesta…');
    const pc = netNuevoPC(); const gen = NET.gen;
    pc.ondatachannel = e => { if (gen === NET.gen) netPrepararCanal(e.channel); };
    await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer());
    await netEsperarICE(pc, 4000);
    netEl('net-code-a').value = await netCodificar(pc.localDescription); netEl('net-resp').classList.remove('hidden');
    netMsg('Listo. Copia tu código y envíaselo al anfitrión; en cuanto lo pegue, se conecta solo.', '#66ff88');
  } catch (e) { netMsg(e.message || String(e), '#ff8080'); }
}
function netCancelar() { netCerrar(true); navTo('modesel'); }

// ── Mensajes ────────────────────────────────────────────
function netEnviar(o) { const d = NET.dc; if (d && d.readyState === 'open') { try { d.send(JSON.stringify(o)); } catch (e) {} } }
function netRecibir(ev) {
  let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
  switch (m.t) {
    case 'hola':
      if (m.v !== netVersion()) { netEnviar({ t: 'bye' }); netCerrar(false); netUI('inicio'); netMsg('⚠️ Tu rival tiene una versión distinta del juego (personajes o balance diferentes). Los dos necesitan la MISMA versión.', '#ff8080'); showToast('Versiones distintas del juego', '#ff8080'); return; }
      NET.nombreRival = String(m.n || 'Rival').slice(0, 16);
      if (!NET.conectadoUI) { NET.conectadoUI = true; netAlConectar(); }
      break;
    case 'p': netEnviar({ t: 'q', c: m.c }); break;
    case 'q': { const r = performance.now() - m.c; NET.rtt = NET.rtt ? NET.rtt * .7 + r * .3 : r; netPing(); break; }
    case 'listo': NET.listoRival = true; NET.pickRival = PERSONAJES[m.k] ? m.k : null; netRefrescarSel(); netRevisarInicio(); break;
    case 'nolisto': NET.listoRival = false; NET.pickRival = null; netRefrescarSel(); break;
    case 'inicio': if (NET.rol === 'guest' && PERSONAJES[m.k1] && PERSONAJES[m.k2]) netIniciar(m); break;
    case 'i': if (NET.activo && m.m === NET.mid && m.f >= NET.f) NET.rem[m.f] = m.b; break;
    case 'h': if (NET.activo && m.m === NET.mid) { NET.hr[m.f] = m.v; netComparar(m.f); } break;
    case 'bye': netPerdida('Tu rival salió de la partida.'); break;
  }
}
function netPing() { const e = netEl('net-ping'); if (e) e.textContent = '📶 ' + Math.round(NET.rtt) + ' ms'; const o = netEl('net-ping-lobby'); if (o) o.textContent = '📶 ' + Math.round(NET.rtt) + ' ms'; }

// ── Después de conectar: elegir personaje ───────────────
function netAlConectar() {
  netUI('conectado');
  const n = netEl('net-rival-nombre'); if (n) n.textContent = NET.nombreRival;
  showToast('✅ Conectado con ' + NET.nombreRival, '#66ff88');
  NET.listoYo = false; NET.listoRival = false; NET.miPick = null; NET.pickRival = null;
  modoSel = 'online'; navTo('charsel');
}
// Lo llama buildCharSel (pantalla de selección de personaje)
function netPrepararSeleccion(on) {
  const pg = netEl('page-charsel'); if (!pg) return;
  pg.classList.toggle('net', !!on); pg.classList.toggle('net-guest', !!on && NET.rol === 'guest');
  const t2 = netEl('cs-t2'), hint = netEl('cs-hint'), l2 = netEl('cs-l2'), box = netEl('net-sel-estado');
  if (t2) t2.style.display = on ? 'none' : '';
  if (!on) { if (box) box.classList.add('hidden'); return; }
  if (l2) l2.textContent = 'Rival';
  if (hint) hint.textContent = 'Elige tu personaje y pulsa «¡Listo!». Cuando los dos estén listos empieza el duelo.';
  if (box) box.classList.remove('hidden');
  netRefrescarSel();
}
function netRefrescarSel() {
  const box = netEl('net-sel-estado'); if (!box) return;
  const rv = NET.listoRival ? '✅ listo' : '⏳ eligiendo…';
  box.innerHTML = `<span>🌐 Rival: <b>${NET.nombreRival || '—'}</b> · ${rv}</span><span id="net-ping-lobby">📶 ${Math.round(NET.rtt)} ms</span>` + (NET.rol === 'guest' ? '<span>🎨 El escenario lo elige el anfitrión</span>' : '') + '<span>🗺️ Mapa grande: El Hexágono</span>';
  const p2 = netEl('p2s'); if (p2 && modoSel === 'online') { p2.textContent = NET.listoRival ? '✅ Listo' : '⏳ Eligiendo…'; p2.style.color = ''; }
  const b = netEl('fight-btn'); if (b && modoSel === 'online') { b.textContent = NET.listoYo ? '⏳ Esperando al rival…' : '¡Listo! ✅'; b.disabled = !p1k || NET.listoYo; }
}
function netListo() {   // el botón de la selección de personaje
  if (!NET.abierto || !p1k) return;
  NET.miPick = p1k; NET.listoYo = true; netEnviar({ t: 'listo', k: p1k }); netRefrescarSel(); netRevisarInicio();
}
function netNoListo() { if (NET.listoYo) { NET.listoYo = false; netEnviar({ t: 'nolisto' }); } netRefrescarSel(); }
function netRevancha() {
  if (!NET.abierto) return;
  NET.listoYo = true; NET.miPick = NET.miPick || p1k; netEnviar({ t: 'listo', k: NET.miPick });
  const b = netEl('net-rev-btn'); if (b) { b.textContent = '⏳ Esperando al rival…'; b.disabled = true; }
  netRevisarInicio();
}
function netCambiarPJ() {
  limpiarPartida(); NET.activo = false;
  netEl('game-wrap').classList.add('hidden'); netEl('ro').classList.add('hidden'); netEl('dashboard').classList.remove('hidden');
  netNoListo(); NET.miPick = null; abrirSeleccion('online');
}
// El anfitrión decide cuándo empieza: los dos listos
function netRevisarInicio() {
  if (NET.rol !== 'host' || running || !NET.abierto || !NET.listoYo || !NET.listoRival || !NET.miPick || !NET.pickRival) return;
  const D = clamp(Math.ceil((NET.rtt / 2) / (1000 / 60)) + 2, 3, 12);
  const cfg = { t: 'inicio', seed: (Math.random() * 4294967296) >>> 0, k1: NET.miPick, k2: NET.pickRival, esc: escResolver(escSeleccion()), D, m: NET.mid + 1 };
  netEnviar(cfg); netIniciar(cfg);
}

// ── La partida ──────────────────────────────────────────
function netIniciar(cfg) {
  NET.activo = true; NET.listoYo = false; NET.listoRival = false;
  NET.mid = cfg.m; NET.D = cfg.D; NET.f = 0; NET.loc = {}; NET.rem = {}; NET.hl = {}; NET.hr = {}; NET.rs = cfg.seed >>> 0; NET.desync = 0; NET.tStall = 0; NET.fin = false; NET.sk = {};
  for (let i = 0; i < NET.D; i++) { NET.loc[i] = 0; NET.rem[i] = 0; }
  if (MUNDO && typeof salirMundoIA === 'function') salirMundoIA(true);
  SIM = false; window.escForzar = cfg.esc;
  netEl('dashboard').classList.add('hidden');
  const gw = netEl('game-wrap'); gw.classList.remove('hidden'); gw.classList.add('net'); netEl('ro').classList.add('hidden');
  const av = netEl('net-aviso'); if (av) av.classList.add('hidden');
  const rb = netEl('net-rev-btn'); if (rb) { rb.textContent = 'Revancha 🔄'; rb.disabled = false; }
  if (!canvas) { canvas = netEl('cv'); ctx = canvas.getContext('2d'); }
  if (animId) cancelAnimationFrame(animId);
  netConRng(() => prepararPartidaIA(cfg.k1, cfg.k2, { humano2: true }));   // el online usa el mapa grande (el Hexágono), sin IA: P1 = anfitrión, P2 = invitado
  window.escForzar = undefined;
  buildHUD(); buildTouch(); hexCrearHUD(); updHUD(); netPing();
  _ult = 0; _acc = 0; running = true; animId = requestAnimationFrame(bucleOnline);
}
function netLeerInput() {   // las teclas de ESTE jugador (siempre W A S D / flechas + 1 2 3), sea P1 o P2
  const k = keys; let b = 0;
  if (k.w || k.arrowup) b |= 1; if (k.s || k.arrowdown) b |= 2; if (k.a || k.arrowleft) b |= 4; if (k.d || k.arrowright) b |= 8;
  [['1', 'i'], ['2', 'o'], ['3', 'p']].forEach(([t, alt], i) => { if (k[t] || k[alt]) { b |= 16 << i; k[t] = false; k[alt] = false; } });
  return b;
}
function netAplicar(b1, b2) {   // convierte los bits de cada jugador en las "teclas" que espera actualizar()
  const s = NET.sk;
  s.w = !!(b1 & 1); s.s = !!(b1 & 2); s.a = !!(b1 & 4); s.d = !!(b1 & 8); s['1'] = !!(b1 & 16); s['2'] = !!(b1 & 32); s['3'] = !!(b1 & 64);
  s.arrowup = !!(b2 & 1); s.arrowdown = !!(b2 & 2); s.arrowleft = !!(b2 & 4); s.arrowright = !!(b2 & 8); s.i = !!(b2 & 16); s.o = !!(b2 & 32); s.p = !!(b2 & 64);
}
function netPaso() {
  const f = NET.f;
  if (NET.loc[f] === undefined || NET.rem[f] === undefined) return false;   // falta la entrada del rival: se espera
  const b = netLeerInput(); NET.loc[f + NET.D] = b; netEnviar({ t: 'i', m: NET.mid, f: f + NET.D, b });
  const host = NET.rol === 'host', bl = NET.loc[f], br = NET.rem[f];
  netAplicar(host ? bl : br, host ? br : bl); delete NET.loc[f]; delete NET.rem[f];
  const real = keys, rnd = Math.random; keys = NET.sk; Math.random = netRand;
  try { if (NET.hook && NET.hook[f]) NET.hook[f](); actualizar(); } finally { keys = real; Math.random = rnd; }
  NET.f = f + 1;
  if (NET.f % 30 === 0) netHash();
  return true;
}
function bucleOnline(t) {
  if (!running) return;
  animId = requestAnimationFrame(bucleOnline);
  if (!_ult) _ult = t;
  _acc = Math.min(_acc + Math.min(100, t - _ult), PASO * 6); _ult = t;
  let n = 0;
  while (_acc >= PASO && n < 5 && running) { if (!netPaso()) break; _acc -= PASO; n++; }
  if (n > 0) { updHUD(); NET.tStall = 0; }
  else if (_acc >= PASO) { if (!NET.tStall) NET.tStall = t; netStall(t - NET.tStall); }
  if (n > 0) netStall(0);
  if (MUNDO) dibujarIA(); else dibujar();
}
function netStall(ms) {
  const av = netEl('net-aviso'); if (!av || NET.desync) return;
  if (ms < 800) { av.classList.add('hidden'); return; }
  av.classList.remove('hidden');
  av.innerHTML = ms < 12000 ? '<div class="na-t">⏳ Esperando a tu rival…</div><div class="na-s">Conexión lenta o su pantalla está en pausa</div>'
    : '<div class="na-t">📡 Sin respuesta del rival</div><div class="na-s">Puede haberse caído la conexión.</div><button class="btn btn-s btn-sm" onclick="exitGame()">Salir</button>';
}

// ── Vigilancia de la sincronía ──────────────────────────
function netHash() {
  let h = 2166136261 >>> 0; const mix = v => { h = Math.imul(h ^ (Math.round(v * 64) | 0), 16777619) >>> 0; };
  [p1, p2].forEach(p => { mix(p.x); mix(p.y); mix(p.hp); mix(p.maxHp); mix(p.lvl); mix(p.xp); mix(p.escudo); p.cd.forEach(mix); mix(p.dead ? 1 : 0); });
  if (typeof HX !== 'undefined' && HX) { HX.nucleos.forEach(n => { mix(n.owner); mix(n.v * 1000); }); mix(HX.torre.hp); mix(HX.torre.activa ? 1 : 0); mix(frame); }
  mix(base1.hp); mix(base2.hp); mix(projs.length); mix(zonas.length); mix(agenda.length); mix(NET.rs);
  const f = NET.f; NET.hl[f] = h; netEnviar({ t: 'h', m: NET.mid, f, v: h }); netComparar(f);
}
function netComparar(f) {
  if (NET.hl[f] === undefined || NET.hr[f] === undefined) return;
  NET.cmp = (NET.cmp || 0) + 1;
  if (NET.hl[f] !== NET.hr[f]) netDesync(f);
  delete NET.hl[f]; delete NET.hr[f];
}
function netDesync(f) {
  NET.desync++; if (NET.desync > 1) return;
  console.error('[Heroxames online] desincronizado en el paso', f);
  running = false; if (animId) cancelAnimationFrame(animId);
  const av = netEl('net-aviso'); if (!av) return;
  av.classList.remove('hidden');
  av.innerHTML = '<div class="na-t">⚠️ Las partidas se desincronizaron</div><div class="na-s">Suele pasar si los dos usan navegadores muy distintos. Prueba con Chrome/Edge en ambos.</div><button class="btn btn-s btn-sm" onclick="exitGame()">Salir</button>';
}

// ── Fin, salida, desconexión ────────────────────────────
function netFin() { NET.fin = true; }   // la llama finPartida (los dos llegan al mismo paso)
function netPerdida(txt) {
  const eraActivo = NET.activo && running;
  if (NET.pingT) { clearInterval(NET.pingT); NET.pingT = 0; }
  NET.abierto = false; NET.conectadoUI = false;
  if (eraActivo) {
    running = false; if (animId) cancelAnimationFrame(animId);
    const av = netEl('net-aviso'); if (av) { av.classList.remove('hidden'); av.innerHTML = `<div class="na-t">🔌 ${txt}</div><button class="btn btn-s btn-sm" onclick="exitGame()">Salir</button>`; }
  } else if (NET.activo) {   // estaba en la pantalla de resultados
    const rs = netEl('rs'); if (rs) rs.textContent = '🔌 ' + txt; const b = netEl('net-rev-btn'); if (b) b.disabled = true;
  } else if (NET.ui !== 'inicio' || modoSel === 'online') {
    showToast('🔌 ' + txt, '#ff9a8a');
    if (!netEl('page-charsel').classList.contains('hidden') || !netEl('page-online').classList.contains('hidden')) { netCerrar(false); navTo('modesel'); }
  }
}
function netCerrar(avisar) {
  if (avisar && NET.dc && NET.dc.readyState === 'open') netEnviar({ t: 'bye' });
  NET.gen++;
  if (NET.pingT) { clearInterval(NET.pingT); NET.pingT = 0; }
  try { if (NET.dc) { NET.dc.onclose = null; NET.dc.close(); } } catch (e) {}
  try { if (NET.pc) { NET.pc.onconnectionstatechange = null; NET.pc.close(); } } catch (e) {}
  NET.dc = null; NET.pc = null; NET.abierto = false; NET.conectadoUI = false; NET.activo = false;
  NET.listoYo = false; NET.listoRival = false; NET.miPick = null; NET.pickRival = null; NET.nombreRival = ''; NET.rtt = 0;
  const gw = netEl('game-wrap'); if (gw) gw.classList.remove('net');
  const pg = netEl('page-charsel'); if (pg) pg.classList.remove('net', 'net-guest');
}
