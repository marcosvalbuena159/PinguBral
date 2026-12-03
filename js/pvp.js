// ═══════════════════════════════════════════════════════
//  PVP — ARENA 1 vs 1 (motor de la partida)
//
//  QUÉ HAY AQUÍ
//    Las reglas generales: movimiento, daño, ataque normal, proyectiles,
//    niveles, mapa, HUD y controles. NADA de un personaje en concreto.
//  QUÉ NO HAY AQUÍ
//    Todo lo de cada personaje (stats, ataque normal, 3 habilidades y su
//    dibujo) vive en js/personajes/<nombre>.js. Para crear uno nuevo copia
//    js/personajes/_plantilla.js.
//
//  REGLAS DEL JUEGO (se aplican aquí, en un solo lugar)
//    1. Solo el ATAQUE NORMAL (la pasiva) daña la base. Las habilidades NO.
//    2. Toda habilidad tiene un RANGO máximo en píxeles. Si el rival está más
//       lejos, la habilidad sale hasta su rango y se queda corta.
//    3. Los personajes suben del nivel 1 al 10 durante la partida (XP).
//    4. El balance (números globales) está en BALANCE; el de cada habilidad,
//       en el archivo del personaje (dano, cd, rango).
// ═══════════════════════════════════════════════════════

// ── 1. BALANCE GLOBAL (las "perillas") ──────────────────
const BALANCE = {
  baseMultAtaque: 2.0,   // el ataque normal hace ×2 de daño a la base
  nivelMax: 10,
  hpPorNivel: 0.08,      // +8 % de vida por nivel
  danoPorNivel: 0.06,    // +6 % de daño (ataque y habilidades) por nivel
  xp: { dano: 0.22, kill: 80, base: 0.08, porSegundo: 2 },   // de dónde sale la experiencia
  xpNecesaria: n => 70 + 32 * n,                 // XP para pasar del nivel n al n+1
  rangoDef: { corto: 240, medio: 340, largo: 460 },   // si una habilidad no declara rango
};

// ── 2. ESTADO DE LA PARTIDA ─────────────────────────────
let CW = 860, CH = 520;                          // tamaño del MUNDO (en el modo 1 vs IA es 2× de ancho y de alto = 4× el área)
const CS = 30, VW = 860, VH = 520;               // tamaño del pingüino · lo que se ve en pantalla (el lienzo)
const BHP = 1400, BW = 52, BH = 64, RESP = 300;  // base y respawn (frames)
let canvas, ctx, running = false, animId = null, SIM = false, frame = 0;
let keys = {}, p1, p2, base1, base2, p1k = null, p2k = null;
let particles = [], projs = [], effects = [], floats = [], zonas = [], agenda = [];
let shake = { x: 0, y: 0, d: 0 }, bgT = [];
let stats = { p1: { dmg: 0, kills: 0, deaths: 0 }, p2: { dmg: 0, kills: 0, deaths: 0 } };
let ultimoResultado = null;
let MUNDO = null;   // modo 1 vs IA: reglas y mapa propios (js/modo_ia.js). Null = arena normal 1 vs 1.

function addDmg(o, d) { if (o === p1) stats.p1.dmg += d; else stats.p2.dmg += d; }
function addKill(k) {
  if (k === p1) { stats.p1.kills++; stats.p2.deaths++; } else { stats.p2.kills++; stats.p1.deaths++; }
}

// ── 3. MAPA ─────────────────────────────────────────────
const TILE=20;
let BUSHES = [];   // los pone aplicarMapa() según el escenario (ver ESC_MAPAS en escenarios.js)
function inBush(p){for(const b of BUSHES){if(p.cx>b.x+8&&p.cx<b.x+b.w-8&&p.cy>b.y+8&&p.cy<b.y+b.h-8)return b;}return null;}
function hidden(p,enemy){if(MUNDO&&MUNDO.oculto&&MUNDO.oculto(p,enemy))return true;const pb=inBush(p);if(!pb)return false;const eb=inBush(enemy);return!eb||pb!==eb;}
let WALLS = [];
// Arma las paredes y arbustos del escenario: el borde + las piezas de un lado reflejadas (giro 180°) + las del centro
function construirMapa(id) {
  const m = ESCENARIOS[id].mapa, W = [{ x: 0, y: 0, w: CW, h: 36 }, { x: 0, y: CH - 36, w: CW, h: 36 }, { x: 0, y: 0, w: 36, h: CH }, { x: CW - 36, y: 0, w: 36, h: CH }], B = [];
  for (const [x, y, w, h, t] of m.muros) { W.push({ x, y, w, h, t }); W.push({ x: CW - x - w, y: CH - y - h, w, h, t }); }
  for (const [x, y, w, h, t] of m.centro || []) W.push({ x, y, w, h, t });
  for (const [x, y, w, h] of m.arbustos) { B.push({ x, y, w, h }); B.push({ x: CW - x - w, y: CH - y - h, w, h }); }
  for (const [x, y, w, h] of m.arbustosCentro || []) B.push({ x, y, w, h });
  return { W, B };
}
function aplicarMapa(id) { const m = construirMapa(id); WALLS = m.W; BUSHES = m.B; }
aplicarMapa('cosecha');
function hitW(x,y,w,h){if(MUNDO&&!MUNDO.dentro(x,y,w,h))return true;for(const W of WALLS){if(x<W.x+W.w&&x+w>W.x&&y<W.y+W.h&&y+h>W.y)return true;}return false;}
function initBases() {
  base1 = { x: 44, y: CH / 2 - BH / 2, hp: BHP, max: BHP, owner: 1, hit: 0 };
  base2 = { x: CW - 44 - BW, y: CH / 2 - BH / 2, hp: BHP, max: BHP, owner: 2, hit: 0 };
}

// ── 4. SONIDO Y EFECTOS VISUALES ────────────────────────
let _ac=null;
function sfx(t){if(SIM)return;try{if(!_ac)_ac=new(window.AudioContext||window.webkitAudioContext)();const a=_ac,o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);const T=a.currentTime;const C={ice:[600,300,.08,'square',.06],wave:[200,400,.2,'sawtooth',.07],bomb:[300,80,.3,'triangle',.13],boom:[120,40,.5,'sawtooth',.16],hook:[500,800,.15,'square',.11],recall:[600,200,.3,'sawtooth',.12],zap:[900,400,.12,'square',.09],thunder:[150,50,.5,'sawtooth',.16],hit:[200,100,.08,'sine',.06],base_hit:[160,80,.15,'square',.16],respawn:[300,700,.3,'sine',.09],base_die:[70,25,.9,'sawtooth',.25],bush:[400,600,.1,'sine',.04],fire_exp:[350,120,.25,'sawtooth',.13],water_ray:[700,500,.08,'sine',.07],freeze:[800,200,.35,'square',.11],quake:[80,40,.4,'sawtooth',.18],buff:[500,900,.2,'sine',.1],pull:[400,200,.2,'sawtooth',.12],jump_land:[100,50,.35,'sawtooth',.22],dodge:[700,17800,.1,'sine',.08],dash_hit:[400,150,.15,'square',.13],frenzy:[600,800,.05,'square',.1],spear:[800,400,.07,'sawtooth',.07],shield_on:[400,700,.1,'sine',.08]};const c=C[t]||C.hit;o.type=c[3];o.frequency.setValueAtTime(c[0],T);o.frequency.exponentialRampToValueAtTime(c[1],T+c[2]);g.gain.setValueAtTime(c[4],T);g.gain.exponentialRampToValueAtTime(.001,T+c[2]+.04);o.start(T);o.stop(T+c[2]+.08);}catch(e){}}
function addPt(x, y, col, vx, vy, r, l) { if (SIM) return; particles.push({ x, y, vx: (vx || 0) + (Math.random() - .5) * 3, vy: (vy || 0) + (Math.random() - .5) * 3, col, l: l || 36, ml: l || 36, r: r || 2.5 + Math.random() * 3 }); }
function addFx(x, y, col, t) { if (SIM) return; effects.push({ x, y, col, t: t || 'ring', l: 32, ml: 32 }); }
function addFl(x, y, txt, col) { if (SIM) return; floats.push({ x, y: y - 10, txt, col, l: 68, vy: -1.3 }); }
function shk(m, d) { if (SIM) return; shake.x = m; shake.y = m; shake.d = d; }

// ── 5. UTILIDADES PARA PERSONAJES ───────────────────────
// Ejecuta código de un personaje sin que un error suyo pare toda la partida (se avisa en la consola).
function seguro(fn) { try { return fn(); } catch (err) { seguro.n = (seguro.n || 0) + 1; if (seguro.n <= 5) console.error('[PenguBrawl] error en el código de un personaje:', err); } }
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function dst(a, b) { return Math.hypot(a.cx - b.cx, a.cy - b.cy); }
function enemigoDe(p) { return p === p1 ? p2 : p1; }
function baseEnemiga(p) { return p === p1 ? base2 : base1; }
// ── Alianza forzada (Thalia): el rival "controlado" (p.charm = {por, t}) pasa a ser ALIADO de quien lo controla.
//    · ninguno de los dos puede dañar al otro ni sus proyectiles se tocan;
//    · el controlado no puede dañar la base de Thalia: su ataque normal apunta a SU PROPIA base;
//    · mientras dura, quien lo controla es inmune a los controles (aturdir, inmovilizar, empujar, ralentizar) del aliado.
function aliados(a, b) { return !!(a && b && a !== b && ((a.charm && a.charm.por === b) || (b.charm && b.charm.por === a))); }
function propiaBase(p) { return p === p1 ? base1 : base2; }
function baseObjetivo(p) { return p.charm ? propiaBase(p) : baseEnemiga(p); }
function protegida(e) { if (e && e.liquido > 0) return true; if (e !== p1 && e !== p2) return false; const r = enemigoDe(e); return !!(r && r.charm && r.charm.por === e); }
function distABase(p, b) { return Math.hypot(p.cx - clamp(p.cx, b.x, b.x + (b.w || BW)), p.cy - clamp(p.cy, b.y, b.y + (b.h || BH))); }
// Estructuras que el ATAQUE NORMAL de `p` puede golpear: su base enemiga (o la propia si está controlado) y, en el modo IA, la torre central cuando está activa.
function estructurasDe(p) { if (p.charm) return [propiaBase(p)]; const l = [baseEnemiga(p)]; if (MUNDO && MUNDO.estructuras) MUNDO.estructuras(l); return l; }
function estructuraCerca(p, alcance) { let m = null, md = 1e9; for (const t of estructurasDe(p)) { if (t.hp <= 0) continue; const d = distABase(p, t); if (d <= alcance && d < md) { md = d; m = t; } } return m; }
function estructuraEnPunto(p, x, y, r) { for (const t of estructurasDe(p)) if (t.hp > 0 && x >= t.x - r && x <= t.x + (t.w || BW) + r && y >= t.y - r && y <= t.y + (t.h || BH) + r) return t; return null; }
function enRadio(e, x, y, r) { return !e.dead && Math.hypot(e.cx - x, e.cy - y) <= r + CS * .4; }

// Punto al que apunta una habilidad. SIEMPRE limitado a `rango` píxeles de quien la lanza:
//   → si el rival está más lejos, el punto queda en el borde del rango.
//   → si el rival está muerto u oculto en un arbusto, apunta hacia donde mira el personaje.
function apuntar(p, e, rango) {
  const ve = !e.dead && !hidden(e, p);
  const tx = ve ? e.cx : p.cx + p.facing * rango, ty = ve ? e.cy : p.cy;
  const dx = tx - p.cx, dy = ty - p.cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, rango / d);
  return { tx: p.cx + dx * k, ty: p.cy + dy * k, ux: dx / d, uy: dy / d, ang: Math.atan2(dy, dx), d, ve, enRango: ve && d <= rango };
}

// Programar algo para dentro de N frames (60 = 1 s). Se cancela solo si acaba la partida.
// Si pasas `dueno` y esa persona muere, no se ejecuta.
function luego(frames, fn, dueno) { agenda.push({ t: Math.max(1, Math.round(frames)), fn, dueno }); }
function tickAgenda() {
  const vencidas = [];
  for (const a of agenda) { a.t--; if (a.t <= 0) vencidas.push(a); }
  if (!vencidas.length) return;
  agenda = agenda.filter(a => a.t > 0);
  for (const a of vencidas) { if (a.dueno && a.dueno.dead) continue; try { a.fn(); } catch (e) { console.error(e); } }
}

// ── 6. ESTADOS (lentitud, buffs, raíz, aturdimiento, escudo, DoT) ──
// tipo: 'slow' (factor<1 = más lento) · 'vel' (velocidad) · 'atk' (vel. de ataque) · 'dmg' (daño) · 'red' (daño recibido; 0.6 = recibe 40 % menos)
function estado(e, tipo, factor, frames) {
  if (!e || e.dead || (tipo === 'slow' && protegida(e))) return;
  const c = e.fx[tipo];
  const mejor = !c || ((tipo === 'slow' || tipo === 'red') ? factor < c.f : factor > c.f);
  e.fx[tipo] = { f: mejor ? factor : c.f, t: Math.max(frames, c ? c.t : 0) };
}
const mult = (p, tipo) => (p.fx[tipo] ? p.fx[tipo].f : 1);
function inmovilizar(e, frames) { if (e && !e.dead && !protegida(e)) e.rooted = Math.max(e.rooted, frames); }
function aturdir(e, frames) { if (e && !e.dead && !protegida(e)) e.stun = Math.max(e.stun, frames); }
// Levanta al personaje por los aires: queda aturdido y se dibuja flotando y girando
function levantar(e, frames) { if (!e || e.dead || protegida(e)) return; aturdir(e, frames); e.levit = { t: frames, t0: frames }; }
function levAlt(p) { const l = p.levit; if (!l) return 0; const el = l.t0 - l.t, a = Math.min(1, el / 9, l.t / 9); return 24 * a * (1 + Math.sin(el * .25) * .08); }
function darEscudo(p, cant, frames, max) {
  const k = (p.rol && p.rol.escudo) || 1; cant *= k; if (max) max *= k;      // rol Soporte: escudos más fuertes
  p.escudo = Math.min(max || 9999, p.escudo + cant);
  if (frames) p.escudoT = Math.max(p.escudoT, frames);
}
function curar(p, n) {
  if (p.dead) return 0;
  n *= (p.rol && p.rol.cura) || 1;                         // rol Soporte: cura más
  const c = Math.min(p.maxHp - p.hp, n); if (c <= 0) return 0;
  p.hp += c; addFl(p.cx, p.cy - 14, '+' + Math.round(c) + ' ❤️', '#66dd44'); return c;
}
// Daño por tiempo: {tag, dano (por tick), cada (frames), dur (frames), col}
// Mismo tag de la misma fuente = se refresca la duración, NO se acumula.
function dot(e, src, o) {
  if (!e || e.dead) return;
  const d = e.dots.find(x => x.tag === o.tag && x.src === src);
  if (d) { d.t = Math.max(d.t, o.dur); return; }
  e.dots.push({ tag: o.tag || 'dot', src, dano: o.dano, cada: o.cada || 20, t: o.dur, col: o.col || '#ff8844' });
}

// ── 7. DAÑO ─────────────────────────────────────────────
// Devuelve el daño aplicado (0 si el objetivo era inmune). Aplica nivel y buffs de quien ataca.
let _basico = 0;   // > 0 mientras se resuelve un golpe del ATAQUE NORMAL: ese daño no recibe el bono de habilidad del rol
function enBasico(fn) { _basico++; try { return fn(); } finally { _basico--; } }
function dmgP(target, dmg, src, o) {
  o = o || {};
  if (!target || target.dead || target.dodging || target.invincible > 0 || target.liquido > 0 || dmg <= 0) return 0;
  if (aliados(target, src)) return 0;                                                            // aliados forzados: no se dañan
  if (target.inmuneA && src === target.inmuneA) { if (!o.dot && frame % 30 === 0) addFl(target.cx, target.cy - 6, '🧷 INMUNE', '#cccccc'); return 0; }   // inmune a ESE rival (no a otros)
  const ar = target.def && target.def.arena;
  if (ar && ar.alRecibir && src && !o.dot) { const r = seguro(() => ar.alRecibir(target, src, dmg, o)); if (typeof r === 'number') dmg = r; if (dmg <= 0) return 0; }   // p. ej. un bloqueo
  const kRol = (_basico > 0 ? 1 : (src && src.rol && src.rol.hab) || 1) * ((target.rol && target.rol.resist) || 1);   // rol: daño de habilidad del atacante · resistencia del que recibe
  const total = Math.max(1, Math.round(dmg * ((src && src.dmgMult) || 1) * (src ? mult(src, 'dmg') : 1) * mult(target, 'red') * kRol));
  let d = total;
  if (target.escudo > 0) {
    const abs = Math.min(target.escudo, d);
    target.escudo -= abs; d -= abs;
    if (target.escudo <= 0) { target.escudo = 0; target.escudoT = 0; }
    if (!o.dot) addFl(target.cx, target.cy, '🛡️ -' + abs, '#88ffff');
  }
  if (d > 0) {
    target.hp = Math.max(0, target.hp - d);
    addFl(target.cx, target.cy, '-' + d, o.dot ? '#ff9955' : (target.isP1 ? '#ff6666' : '#ffaa44'));
    if (!o.dot) { for (let i = 0; i < 5; i++) addPt(target.cx, target.cy, target.color); addFx(target.cx, target.cy, target.color); shk(d > 35 ? 4 : 2, d > 35 ? 10 : 5); }
  }
  if (src) { addDmg(src, total); ganarXP(src, total * BALANCE.xp.dano); }
  if (target.hp <= 0 && !target.dead) matar(target, src);
  return total;
}
function matar(t, src) {
  const ar0 = t.def.arena;   // gancho opcional antesDeMorir(p, src): si devuelve true, el personaje NO muere (ahora ningún personaje lo usa; Tilay lo usaba para revivir)
  if (!t.dead && ar0.antesDeMorir && seguro(() => ar0.antesDeMorir(t, src)) === true) return;
  t.dead = true; t.rT = (MUNDO && MUNDO.resp) ? MUNDO.resp(t) : RESP; t.hp = 0; t.dots = []; t.imp = null; t.salto = null; t.jumping = false;
  t.fx = {}; t.rooted = 0; t.stun = 0; t.levit = null; t.escudo = 0; t.escudoT = 0; t.mojado = 0; t.dodging = false;
  t.esqProy = 0; t.inmuneA = null; t.ocupado = 0; t.charm = null; t.liquido = 0; t.escala = 1;
  { const o = enemigoDe(t); if (o && o.charm && o.charm.por === t) o.charm = null; }          // si muere quien controla, el aliado vuelve a ser rival
  addFl(t.cx, t.cy, '💀 KO!', t.color); shk(7, 18);
  if (src) { addKill(src); ganarXP(src, BALANCE.xp.kill); }
  if (t.def.arena.alMorir) seguro(() => t.def.arena.alMorir(t));
}

// Daño a la base. SOLO lo usa el ataque normal (el motor activa _ataque).
// Si una habilidad lo llama, no hace nada (regla 1).
let _ataque = false;
// Único camino permitido hacia dmgB (activa la bandera y la apaga siempre, aunque falle algo)
function golpeBase(base, dano, src) { _ataque = true; try { return dmgB(base, dano, src); } finally { _ataque = false; } }
function dmgB(base, dmg, src) {
  if (!_ataque) { if (!dmgB.avisado) { console.warn('[PenguBrawl] Las habilidades no dañan la base: solo el ataque normal.'); dmgB.avisado = true; } return 0; }
  if (base.hp <= 0 || base.dormida) return 0;
  const d = Math.round(dmg * (src.dmgMult || 1) * mult(src, 'dmg') * BALANCE.baseMultAtaque);
  base.hp = Math.max(0, base.hp - d); base.hit = 9;
  if (base.neutral || (base.owner === 1) !== (src === p1)) { ganarXP(src, d * BALANCE.xp.base); addDmg(src, d); }   // dañar la base propia (aliado controlado) no da XP
  const col = base.neutral ? '#d9b8ff' : base.owner === 1 ? '#5ab0ff' : '#ff6b5a', bw = base.w || BW, bh = base.h || BH;
  addFl(base.x + bw / 2, base.y - 8, (base.neutral ? '🗼 -' : '🏠 -') + d, base.neutral ? '#e0c8ff' : base.owner === 1 ? '#ff6666' : '#ff8844');
  for (let i = 0; i < 4; i++) addPt(base.x + bw / 2, base.y + bh / 2, col, 0, 0, 3, 22);
  sfx('base_hit'); shk(3, 6);
  if (base.hp <= 0) {
    sfx('base_die'); shk(11, 26);
    for (let i = 0; i < 24; i++) addPt(base.x + bw / 2, base.y + bh / 2, col, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 5, 55);
    luego(20, () => finPartida(base.neutral ? src : (base.owner === 1 ? p2 : p1), base.neutral ? 'centro' : 'base'));
  }
  return d;
}

// Daño de área instantáneo contra el rival (las habilidades lo usan en vez de dmgB)
function areaDano(src, x, y, radio, dano, o) {
  const e = enemigoDe(src);
  if (!enRadio(e, x, y, radio)) return 0;
  return dmgP(e, dano, src, o);
}
// Texto flotante sobre el personaje, anillo de área y zona de aviso (se ve el círculo y luego explota)
function grito(p, txt, col) { addFl(p.cx, p.cy - 26, txt, col || p.color); }
function anillo(x, y, r, col, frames) { if (SIM) return; effects.push({ x, y, col, t: 'aro', r, l: frames || 18, ml: frames || 18 }); }
function telegrafo(x, y, r, frames, col, alFin, dueno) {
  return zona({ x, y, r, t: frames, cada: 0, col, tele: true, dueno, alFin });
}
// Algo que cae del cielo hasta (x,y) en `frames` (solo visual; el daño lo pones tú con luego())
function caida(x, y, col, frames, r) {
  if (SIM) return;
  effects.push({ x, y, col, t: 'caida', l: frames, ml: frames, r: r || 8, dib: (c, ef, a) => {
    c.globalAlpha = .35; c.fillStyle = ef.col; c.beginPath(); c.ellipse(ef.x, ef.y, ef.r * (1 - a) + 2, (ef.r * (1 - a) + 2) * .5, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = .95; c.shadowColor = ef.col; c.shadowBlur = 12; c.beginPath(); c.arc(ef.x, ef.y - a * 150, ef.r, 0, Math.PI * 2); c.fill();
  } });
}
// distancia de un punto a un segmento (para rayos y cadenas)
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
function explosion(x, y, col, radio) {
  addFx(x, y, col, 'boom');
  for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28);
  shk(4, 8);
}

// ── 8. NIVELES (1 → 10) ─────────────────────────────────
function ganarXP(p, n) {
  if (!p || p.dead && n < 1 || p.lvl >= BALANCE.nivelMax) return;
  p.xp += n;
  while (p.lvl < BALANCE.nivelMax && p.xp >= BALANCE.xpNecesaria(p.lvl)) { p.xp -= BALANCE.xpNecesaria(p.lvl); subirNivel(p); }
  if (p.lvl >= BALANCE.nivelMax) p.xp = 0;
}
function subirNivel(p) {
  p.lvl++;
  const frac = p.maxHp ? p.hp / p.maxHp : 1;
  p.maxHp = Math.round(p.baseHp * (1 + BALANCE.hpPorNivel * (p.lvl - 1)));
  if (!p.dead) p.hp = Math.min(p.maxHp, Math.round(p.maxHp * frac) + Math.round(p.baseHp * BALANCE.hpPorNivel));
  p.dmgMult = 1 + BALANCE.danoPorNivel * (p.lvl - 1);
  addFl(p.cx, p.cy - 14, '⬆ NIVEL ' + p.lvl, '#ffd060'); addFx(p.cx, p.cy, '#ffd060', 'buff_ring'); sfx('buff');
}

// ── 9. PROYECTILES ──────────────────────────────────────
// Opciones: ang, vel, rango, dano, r, col, tipo (para dibujar), atraviesa, rebotes,
//   alGolpear(pr,rival,dano) · alFin(pr,motivo) [motivo: 'rango'|'muro'|'golpe'|'base'] ·
//   alRebotar(pr) · tick(pr) (para curvas) · dib(ctx,pr) (dibujo propio)
// Un proyectil NUNCA daña la base, salvo los del ataque normal (el motor los marca).
function proyectil(p, o, _esAtaque) {
  const pr = Object.assign({ x: p.cx, y: p.cy, ang: 0, vel: 10, rango: 300, dano: 10, r: 5, col: p.color, tipo: 'bola', dist: 0, rebotes: 0, atraviesa: false, owner: p }, o);
  if (pr.vx === undefined) { pr.vx = Math.cos(pr.ang) * pr.vel; pr.vy = Math.sin(pr.ang) * pr.vel; }
  pr.base = !!_esAtaque;
  if (pr.atraviesa) pr.golpeados = new Set();
  projs.push(pr); return pr;
}
function finProy(pr, motivo) {
  if (pr.muerto) return; pr.muerto = true;
  const i = projs.indexOf(pr); if (i >= 0) projs.splice(i, 1);
  if (pr.alFin) seguro(() => pr.alFin(pr, motivo));
}
function tickProys() {
  for (let i = projs.length - 1; i >= 0; i--) {
    const pr = projs[i]; if (!pr || projs[i] !== pr) continue;
    const en = enemigoDe(pr.owner), alia = aliados(pr.owner, en);
    // pr.congelado = frames quieto en el aire (Ziven detiene el tiempo) · pr.lento = frames a velocidad pr.lentoF (<1)
    if (pr.congelado > 0) { pr.congelado--; if (!SIM && Math.random() < .08) addPt(pr.x, pr.y, '#ffe9a0', 0, 0, 1.6, 18); continue; }
    if (pr.tick) seguro(() => pr.tick(pr));
    if (pr.muerto) continue;
    const kv = pr.lento > 0 ? (pr.lento--, pr.lentoF || .5) : 1;
    const sp = Math.hypot(pr.vx, pr.vy) * kv, r2 = pr.r * 2;
    const nx = pr.x + pr.vx * kv, ny = pr.y + pr.vy * kv;
    if (!pr.vuela && hitW(nx - pr.r, ny - pr.r, r2, r2)) {      // pr.vuela: pasa por encima de los muros (p. ej. cuchillas que regresan)
      if (pr.rebotes > 0) {
        const hx = hitW(nx - pr.r, pr.y - pr.r, r2, r2), hy = hitW(pr.x - pr.r, ny - pr.r, r2, r2);
        if (hx || !hy) pr.vx = -pr.vx;
        if (hy || !hx) pr.vy = -pr.vy;
        pr.rebotes--; pr.dist += sp; pr.rebotado = true; addFx(pr.x, pr.y, pr.col);
        if (pr.alRebotar) seguro(() => pr.alRebotar(pr));
        if (pr.dist >= pr.rango) finProy(pr, 'rango');
        continue;
      }
      for (let j = 0; j < 3; j++) addPt(pr.x, pr.y, pr.col);
      finProy(pr, 'muro'); continue;
    }
    pr.x = nx; pr.y = ny; pr.dist += sp;
    if (pr.dist >= pr.rango) { finProy(pr, 'rango'); continue; }
    const choca = !en.dead && !alia && !en.dodging && !(en.liquido > 0) && !(pr.golpeados && pr.golpeados.has(en)) && Math.hypot(pr.x - en.cx, pr.y - en.cy) < CS * .5 + pr.r * .8 + 1;
    if (choca && en.esqProy > 0) {                       // el rival esquiva proyectiles: lo atraviesan sin dañar
      if (!pr.esq) { pr.esq = true; addFl(en.cx, en.cy - 18, '〰️ ESQUIVA', '#ffb0e0'); }
    } else if (choca) {
      const d = pr.base ? enBasico(() => dmgP(en, pr.dano, pr.owner)) : dmgP(en, pr.dano, pr.owner);
      addFx(pr.x, pr.y, pr.col);
      if (d > 0 && pr.alGolpear) seguro(() => pr.base ? enBasico(() => pr.alGolpear(pr, en, d)) : pr.alGolpear(pr, en, d));
      if (pr.atraviesa) pr.golpeados.add(en); else { finProy(pr, 'golpe'); continue; }
    } else if (pr.base && (pr._est = estructuraEnPunto(pr.owner, pr.x, pr.y, pr.r))) {
      golpeBase(pr._est, pr.dano, pr.owner);
      addFx(pr.x, pr.y, pr.col); finProy(pr, 'base'); continue;
    }
    if (Math.random() < .28) addPt(pr.x, pr.y, pr.col, 0, 0, 2, 14);
  }
}

// ── 10. ZONAS (áreas que duran un tiempo) ───────────────
// {x,y,r,t,cada,alTick(z),alFin(z),dib(ctx,z),dueno,sigue}
function zona(o) {
  const z = Object.assign({ x: 0, y: 0, r: 80, t: 60, cada: 20 }, o); z.t0 = z.t; zonas.push(z); return z;
}
function tickZonas() {
  for (let i = zonas.length - 1; i >= 0; i--) {
    const z = zonas[i];
    if (z.sigue && z.dueno) { z.x = z.dueno.cx; z.y = z.dueno.cy; }
    z.t--;
    const el = z.t0 - z.t;
    if (z.alTick && z.cada > 0 && el > 0 && el % z.cada === 0) seguro(() => z.alTick(z));
    if (z.t <= 0 || (z.dueno && z.dueno.dead)) { zonas.splice(i, 1); if (z.alFin) seguro(() => z.alFin(z)); }
  }
}

// ── 11. MOVIMIENTO FORZADO (dash, empujes, saltos) ──────
// Mueve respetando muros. Devuelve false si chocó.
function mover(ent, dx, dy) {
  let ok = true;
  const nx = ent.x + dx; if (!hitW(nx, ent.y, CS, CS) && nx > 40 && nx < CW - 40 - CS) ent.x = nx; else if (dx) ok = false;
  const ny = ent.y + dy; if (!hitW(ent.x, ny, CS, CS) && ny > 40 && ny < CH - 40 - CS) ent.y = ny; else if (dy) ok = false;
  return ok;
}
// dash: {ang, dist, frames, alFrame(p,choco), alFin(p,choco)} · mientras dura, no se controla
function dash(p, o) {
  const v = o.dist / o.frames;
  p.imp = { vx: Math.cos(o.ang) * v, vy: Math.sin(o.ang) * v, t: o.frames, alFrame: o.alFrame, alFin: o.alFin };
}
function empujar(e, ang, dist, frames, alFin) { if (e && !e.dead && !e.jumping && !protegida(e)) dash(e, { ang, dist, frames, alFin }); }
function tickImpulso(p) {
  const m = p.imp; if (!m || p.dead) return;
  const choco = !mover(p, m.vx, m.vy);
  m.t--;
  if (m.alFrame) seguro(() => m.alFrame(p, choco));
  if (p.imp !== m) return;                       // lo canceló alFrame
  if (m.t <= 0 || choco) { p.imp = null; if (m.alFin) seguro(() => m.alFin(p, choco)); }
}
// saltar: {frames, altura, alAterrizar(p)}
function saltar(p, tx, ty, o) {
  p.salto = { sx: p.x, sy: p.y, tx: clamp(tx - CS / 2, 40, CW - 40 - CS), ty: clamp(ty - CS / 2, 40, CH - 40 - CS), t: 0, mt: o.frames || 34, h: o.altura || 90, fn: o.alAterrizar, alt: 0 };
  p.jumping = true; p.imp = null;
}
function tickSalto(p) {
  const s = p.salto; if (!s) return;
  s.t++; const k = Math.min(1, s.t / s.mt);
  p.x = s.sx + (s.tx - s.sx) * k; p.y = s.sy + (s.ty - s.sy) * k; s.alt = Math.sin(k * Math.PI) * s.h;
  if (s.t >= s.mt) {
    p.jumping = false; p.salto = null;
    for (let i = 0; i < 12 && hitW(p.x, p.y, CS, CS); i++) { p.x += (s.sx - p.x) * .12; p.y += (s.sy - p.y) * .12; }
    if (hitW(p.x, p.y, CS, CS)) { p.x = s.sx; p.y = s.sy; }   // aterrizó dentro de un muro: vuelve al punto de salida
    sfx('jump_land'); shk(7, 18);
    if (s.fn) seguro(() => s.fn(p));
  }
}

// ── 12. JUGADORES ───────────────────────────────────────
function spawnDe(isP1) { if (MUNDO && MUNDO.spawn) return MUNDO.spawn(isP1); return { x: isP1 ? 115 : CW - 115 - CS, y: CH / 2 - CS / 2 }; }
function mkP(ck, isP1) {
  const def = PERSONAJES[ck], a = def.arena, rol = ROLES[def.categoria] || {}, hp0 = Math.round(a.hp * (rol.vida || 1));
  const p = {
    ck, def, rol, A: a.ataque, skills: a.skills, name: def.nombre, icon: def.icono, color: def.color, hat: a.hat, body: a.body,
    x: spawnDe(isP1).x, y: spawnDe(isP1).y, facing: isP1 ? 1 : -1, isP1,
    hp: hp0, maxHp: hp0, baseHp: hp0, spd: a.spd, lvl: 1, xp: 0, dmgMult: 1,
    cd: [0, 0, 0], atkT: 0, fx: {}, rooted: 0, stun: 0, dots: [], escudo: 0, escudoT: 0, mojado: 0,
    dodging: false, dodgeT: 0, jumping: false, imp: null, salto: null, invincible: 0,
    esqProy: 0, inmuneA: null, ocupado: 0, liquido: 0, escala: 1,
    dead: false, rT: 0, inBushLast: false, s: {},
    get cx() { return this.x + CS / 2; }, get cy() { return this.y + CS / 2; },
  };
  if (a.iniciar) a.iniciar(p, false);
  return p;
}
function respawnP(p) {
  p.dead = false; p.hp = p.maxHp; { const sp = spawnDe(p.isP1); p.x = sp.x; p.y = sp.y; }
  p.invincible = 90; p.fx = {}; p.dots = []; p.rooted = 0; p.stun = 0; p.levit = null; p.escudo = 0; p.escudoT = 0; p.mojado = 0;
  p.dodging = false; p.imp = null; p.salto = null; p.jumping = false; p.atkT = 0;
  p.esqProy = 0; p.inmuneA = null; p.ocupado = 0; p.liquido = 0; p.escala = 1;
  if (p.def.arena.iniciar) p.def.arena.iniciar(p, true);
  addFl(p.cx, p.cy, '✨ RESPAWN!', p.color); sfx('respawn');
  for (let i = 0; i < 11; i++) addPt(p.cx, p.cy, p.color, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 4, 44);
}

// ── 13. HABILIDADES ─────────────────────────────────────
// Cada habilidad (en el archivo del personaje) trae usar(p, rival, sk). El motor se encarga
// del enfriamiento: si usar() devuelve false significa "no se pudo lanzar" y NO gasta enfriamiento.
function useSkill(p, slot) {
  if (p.dead || p.jumping || p.stun > 0 || p.imp || p.ocupado > 0 || p.liquido > 0) return;   // en forma líquida (Tilay) no se lanzan habilidades
  const sk = p.skills[slot]; if (!sk || p.cd[slot] > 0) return;
  const r = seguro(() => sk.usar(p, enemigoDe(p), sk));
  if (r === false) return;                       // false = no se pudo lanzar: no gasta enfriamiento
  p.cd[slot] = typeof r === 'number' ? r : sk.cd;   // un número = enfriamiento propio (lo usa Leyla al copiar)
}

// ── 14. ATAQUE NORMAL (la pasiva) ───────────────────────
// Automático: ataca al rival si está en alcance y lo ve; si no, a la base si está en alcance.
// ES LO ÚNICO QUE DAÑA LA BASE.
function ataqueNormal(p, e) {
  const A0 = p.A; if (!A0 || p.dead || p.jumping || p.stun > 0 || p.imp || p.ocupado > 0 || p.liquido > 0) return;
  if (p.atkT > 0) { p.atkT -= mult(p, 'atk'); return; }
  const ar = p.def.arena, b = estructuraCerca(p, A0.alcance), bn = (MUNDO && MUNDO.bonoBasico) ? MUNDO.bonoBasico(p) : 1;   // bn: bono de daño del ataque normal (núcleos del modo IA)
  let obj = null;
  if (!e.dead && !aliados(p, e) && !hidden(e, p) && dst(p, e) <= A0.alcance + CS * .5) obj = 'jugador';
  else if (b) obj = 'base';
  if (!obj) return;
  // gancho opcional: el personaje puede cambiar CÓMO golpea este ataque (Leyla copia el del rival)
  const A = (obj === 'jugador' && ar.ataqueEspecial && seguro(() => ar.ataqueEspecial(p, e, A0))) || A0;
  p.atkT = A0.cd;
  const tx = obj === 'jugador' ? e.cx : b.x + (b.w || BW) / 2, ty = obj === 'jugador' ? e.cy : b.y + (b.h || BH) / 2;
  const ang = Math.atan2(ty - p.cy, tx - p.cx);
  if (A.tipo === 'melee') {
    if (obj === 'jugador') {
      const d = enBasico(() => dmgP(e, A.dano * bn, p));
      if (d > 0 && A.alGolpear) seguro(() => enBasico(() => A.alGolpear(p, e, d)));
    } else golpeBase(b, A.dano * bn, p);
    effects.push({ x: p.cx + Math.cos(ang) * 22, y: p.cy + Math.sin(ang) * 22, col: p.color, t: 'tajo', ang, l: 9, ml: 9 });
    sfx('hit');
  } else {
    const pr = proyectil(p, { ang, vel: A.vel || 12, rango: A.alcance + 60, dano: A.dano * bn, r: A.r || 4, col: A.col || p.color, tipo: A.proy || 'bola', alGolpear: A.alGolpear }, true);
    if (A.alDisparar) seguro(() => A.alDisparar(p, e, pr));
    sfx(A.sfx || 'zap');
  }
  if (ar.alAtacar) seguro(() => ar.alAtacar(p, e, A, obj));   // gancho opcional: se ejecuta tras cada ataque normal
}

// ── 15. ACTUALIZACIÓN (60 veces por segundo, siempre) ───
function moveP(p, up, dn, lt, rt) {
  if (p.dead || p.jumping || p.imp || p.stun > 0 || p.rooted > 0 || p.ocupado > 0) return;
  const sp = p.spd * mult(p, 'vel') * mult(p, 'slow');
  let dx = 0, dy = 0;
  if (keys[up]) dy -= sp; if (keys[dn]) dy += sp;
  if (keys[lt]) { dx -= sp; p.facing = -1; } if (keys[rt]) { dx += sp; p.facing = 1; }
  if (dx && dy) { dx *= .707; dy *= .707; }
  const ox = p.x, oy = p.y;
  mover(p, dx, dy);
  if (p.x !== ox || p.y !== oy) p._fm = frame;
  p.recorrido = (p.recorrido || 0) + Math.hypot(p.x - ox, p.y - oy);
  const nowIn = !!inBush(p); if (nowIn && !p.inBushLast) sfx('bush'); p.inBushLast = nowIn;
}
function tickEstados(p) {
  for (let i = 0; i < 3; i++) if (p.cd[i] > 0) p.cd[i]--;
  if (p.dead) return;
  for (const k in p.fx) if (--p.fx[k].t <= 0) delete p.fx[k];
  if (p.rooted > 0) p.rooted--;
  if (p.stun > 0) p.stun--;
  if (p.levit && (--p.levit.t <= 0 || p.stun <= 0)) p.levit = null;
  if (p.charm && --p.charm.t <= 0) { addFl(p.cx, p.cy - 18, '💔 LIBRE', '#ff9be8'); p.charm = null; }
  if (p.mojado > 0) p.mojado--;
  if (p.invincible > 0) p.invincible--;
  if (p.esqProy > 0) p.esqProy--;
  if (p.ocupado > 0) p.ocupado--;
  if (p.liquido > 0) p.liquido--;
  if (p.escudoT > 0 && --p.escudoT === 0) p.escudo = 0;
  if (p.dodgeT > 0 && --p.dodgeT === 0) p.dodging = false;
  for (let i = 0; i < p.dots.length; i++) {
    const d = p.dots[i]; d.t--;
    if (d.t % d.cada === 0) { dmgP(p, d.dano, d.src, { dot: true }); if (p.dead) return; addPt(p.cx, p.cy, d.col, 0, -1, 2, 14); }
    if (d.t <= 0) { p.dots.splice(i, 1); i--; }
  }
}
function actualizar() {
  if (!running) return;
  frame++;
  tickAgenda();
  [p1, p2].forEach(p => { if (p.dead) { p.rT--; if (p.rT <= 0) respawnP(p); } });
  [p1, p2].forEach(tickEstados);
  [p1, p2].forEach(p => { tickImpulso(p); tickSalto(p); });
  if (MUNDO) seguro(() => MUNDO.pre());      // modo IA: la IA decide y mueve a su campeón (y a los dos en las simulaciones)
  moveP(p1, ...((MUNDO && MUNDO.ia1) ? ['ia1_u', 'ia1_d', 'ia1_l', 'ia1_r'] : ['w', 's', 'a', 'd']));
  moveP(p2, ...(MUNDO ? ['ia2_u', 'ia2_d', 'ia2_l', 'ia2_r'] : ['arrowup', 'arrowdown', 'arrowleft', 'arrowright']));
  if (!p1.dead && !p2.dead && !p1.jumping && !p2.jumping) {
    p1.facing = Math.sign(p2.cx - p1.cx) || p1.facing; p2.facing = Math.sign(p1.cx - p2.cx) || p2.facing;
  }
  // habilidades (teclas)
  (MUNDO ? [[p1, ['1', '2', '3']]] : [[p1, ['1', '2', '3']], [p2, ['i', 'o', 'p']]]).forEach(([p, ts]) => ts.forEach((k, i) => {
    if (!keys[k]) return;
    if (!p.dead) useSkill(p, i);
    keys[k] = false;                               // una tecla pulsada con el personaje muerto no se guarda para el respawn
  }));
  // ataque normal + comportamiento propio de cada personaje
  [[p1, p2], [p2, p1]].forEach(([p, e]) => {
    if (p.dead) return;
    ataqueNormal(p, e);
    if (p.def.arena.tick) seguro(() => p.def.arena.tick(p, e));
    ganarXP(p, BALANCE.xp.porSegundo / 60);
  });
  tickProys(); tickZonas();
  for (let i = particles.length - 1; i >= 0; i--) { const q = particles[i]; q.x += q.vx; q.y += q.vy; q.vy += .07; if (--q.l <= 0) particles.splice(i, 1); }
  for (let i = effects.length - 1; i >= 0; i--) if (--effects[i].l <= 0) effects.splice(i, 1);
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].y += floats[i].vy; if (--floats[i].l <= 0) floats.splice(i, 1); }
  if (base1.hit > 0) base1.hit--; if (base2.hit > 0) base2.hit--;
  if (MUNDO) seguro(() => MUNDO.tick());   // modo IA: jungla, núcleos, torre central, fuente de curación
}

// ═══════════════════════════════════════════════════════
//  DIBUJO (solo pinta: nunca cambia el estado de la partida)
//  Cada personaje puede aportar su propio dibujo en arena.dibujo:
//    suelo(ctx,p)  aura(ctx,p)  cuerpo(ctx,p,x,y,s)→true  sombrero(ctx,p,x,y,s)
//    extra(ctx,p,x,y,s)  proy:{tipo:(ctx,pr)=>…}  fx:{tipo:(ctx,ef,a)=>…}
// ═══════════════════════════════════════════════════════
// ── Arte del mapa: las capas fijas se pintan una sola vez por partida (arena_arte.js + escenarios.js) ──
let escArena = 'cosecha', capas = null, escalaCv = 1, partAmb = null, _rzT = null;
function initBg() { bgT = []; escArena = (typeof escForzar === 'string' && ESCENARIOS[escForzar]) ? escForzar : escResolver(escSeleccion()); aplicarMapa(escArena); capas = null; partAmb = null; }
function escalaIdeal() {   // píxeles reales por unidad de mapa (pantallas retina y canvas escalado por CSS)
  const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  return clamp((r.width || VW) * dpr / VW, 1, 2);
}
function prepararCapas() {
  const E = ESCENARIOS[escArena];
  escalaCv = Math.round(escalaIdeal() * 10) / 10;
  canvas.width = Math.round(CW * escalaCv); canvas.height = Math.round(CH * escalaCv);
  capas = arteCapas(E, escalaCv, 5 + ESC_ORDEN.indexOf(escArena) * 13);
  partAmb = escPartCrear(E, CW, CH);
}
window.addEventListener('resize', () => { clearTimeout(_rzT); _rzT = setTimeout(() => { capas = null; }, 200); });

function drawPts() { for (const p of particles) { const a = p.l / p.ml; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.shadowColor = p.col; ctx.shadowBlur = 4; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(.1, p.r * a), 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }

function drawFx() {
  for (const ef of effects) {
    const a = ef.l / ef.ml; ctx.save(); ctx.globalAlpha = a * .66;
    const prop = ef.dueno ? ef.dueno.def.arena.dibujo : null;
    if (ef.dib) ef.dib(ctx, ef, a);
    else if (ef.t === 'lightning') { ctx.strokeStyle = ef.col; ctx.lineWidth = 2 + a * 2.5; ctx.shadowColor = ef.col; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(ef.x, ef.y - 16); ctx.lineTo(ef.x + 5, ef.y); ctx.lineTo(ef.x - 4, ef.y + 5); ctx.lineTo(ef.x, ef.y + 16); ctx.stroke(); }
    else if (ef.t === 'boom' || ef.t === 'shockwave') { ctx.strokeStyle = ef.col; ctx.lineWidth = ef.t === 'shockwave' ? 4 : 3; ctx.shadowColor = ef.col; ctx.shadowBlur = 13; ctx.beginPath(); ctx.arc(ef.x, ef.y, (1 - a) * (ef.t === 'shockwave' ? 110 : 44), 0, Math.PI * 2); ctx.stroke(); if (ef.t === 'shockwave') { ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ef.x, ef.y, (1 - a) * 70, 0, Math.PI * 2); ctx.stroke(); } }
    else if (ef.t === 'explosion') { ctx.strokeStyle = '#ff8844'; ctx.lineWidth = 4; ctx.shadowColor = '#ff6622'; ctx.shadowBlur = 17; ctx.beginPath(); ctx.arc(ef.x, ef.y, (1 - a) * 88, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#ffcc44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ef.x, ef.y, (1 - a) * 52, 0, Math.PI * 2); ctx.stroke(); }
    else if (ef.t === 'quake') { ctx.strokeStyle = ef.col; ctx.lineWidth = 3; ctx.shadowColor = ef.col; ctx.shadowBlur = 8; ctx.beginPath(); ctx.ellipse(ef.x, ef.y, (1 - a) * ((ef.r || 40) + 20), 7, 0, 0, Math.PI * 2); ctx.stroke(); }
    else if (ef.t === 'buff_ring') { ctx.strokeStyle = ef.col; ctx.lineWidth = 3; ctx.shadowColor = ef.col; ctx.shadowBlur = 15; ctx.beginPath(); ctx.arc(ef.x, ef.y, (1 - a) * 60, 0, Math.PI * 2); ctx.stroke(); }
    else if (ef.t === 'aro') { ctx.globalAlpha = a * .8; ctx.strokeStyle = ef.col; ctx.lineWidth = 2.5; ctx.shadowColor = ef.col; ctx.shadowBlur = 10; ctx.fillStyle = ef.col + '22'; ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    else if (ef.t === 'tajo') { ctx.globalAlpha = a; ctx.strokeStyle = ef.col; ctx.lineWidth = 3; ctx.shadowColor = ef.col; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(ef.x - Math.cos(ef.ang) * 10, ef.y - Math.sin(ef.ang) * 10, 15, ef.ang - 1, ef.ang + 1); ctx.stroke(); }
    else if (prop && prop.fx && prop.fx[ef.t]) prop.fx[ef.t](ctx, ef, a);
    else { ctx.strokeStyle = ef.col; ctx.lineWidth = 2.5; ctx.shadowColor = ef.col; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(ef.x, ef.y, (1 - a) * 32, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
}
function drawFloats() { for (const f of floats) { const a = Math.min(1, f.l / 40); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = f.col; ctx.font = 'bold 12px "Fredoka One","Trebuchet MS",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = f.col; ctx.shadowBlur = 5; ctx.fillText(f.txt, f.x, f.y); ctx.restore(); } }

// Zonas: círculo genérico (o el dibujo propio z.dib)
function drawZonas() {
  for (const z of zonas) {
    ctx.save();
    if (z.dib) z.dib(ctx, z);
    else if (z.col) {
      const k = z.tele ? 1 - z.t / z.t0 : 1;
      ctx.globalAlpha = .55; ctx.strokeStyle = z.col; ctx.lineWidth = 2; ctx.shadowColor = z.col; ctx.shadowBlur = 8;
      ctx.fillStyle = z.col + (z.tele ? '18' : '20'); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (z.tele) { ctx.fillStyle = z.col + '44'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
}

function drawProjs() {
  for (const pr of projs) {
    ctx.save();
    const prop = pr.owner.def.arena.dibujo, f = pr.dib || (prop && prop.proy && prop.proy[pr.tipo]);
    if (f) f(ctx, pr);
    else { ctx.fillStyle = pr.col; ctx.shadowColor = pr.col; ctx.shadowBlur = 9; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

function drawPenguin(p) {
  const s = CS, k = CS / 34, cx = p.x + s / 2, cy = p.y + s / 2, prop = p.def.arena.dibujo || {}, E = ESCENARIOS[escArena];
  const eq = ART_EQUIPO[p.isP1 ? 0 : 1];
  if (p.dead) {
    const secs = Math.ceil(p.rT / 60); ctx.save();
    ctx.globalAlpha = .5; ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(cx, cy, s / 2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = eq; ctx.lineWidth = 2; ctx.globalAlpha = .8; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 4, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = .96; ctx.fillStyle = '#fff'; ctx.font = 'bold 14px "Fredoka One","Trebuchet MS",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(secs, cx, cy - 3);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px Nunito,sans-serif'; ctx.fillText('RESPAWN', cx, cy + 9); ctx.restore(); return;
  }
  const lev = levAlt(p), alt = (p.salto ? p.salto.alt : 0) + lev, t = frame, x = p.x, y = p.y, esc = p.escala || 1, crece = (esc - 1) * s * .5;   // esc: tamaño (Tilay crece con su Q)
  ctx.save();
  // sombra y aro del equipo en el suelo (no suben cuando salta)
  ctx.fillStyle = E.sombra; ctx.beginPath(); ctx.ellipse(cx + 2, cy + s * .5 + crece, s * .46 * esc * (1 - alt / 300), s * .16 * esc, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = eq + 'aa'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.ellipse(cx, cy + s * .48 + crece, s * .56 * esc * (1 - alt / 400), s * .2 * esc, 0, 0, Math.PI * 2); ctx.stroke();
  if (prop.suelo) prop.suelo(ctx, p);
  ctx.translate(0, -alt);
  // estados (mismo código de siempre, en coordenadas del mundo)
  if (p.fx.slow) { ctx.strokeStyle = 'rgba(100,200,255,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 9, 0, Math.PI * 2); ctx.stroke(); }
  if (p.fx.vel) { ctx.strokeStyle = 'rgba(120,255,220,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 8 + Math.sin(t * .3) * 2, 0, Math.PI * 2); ctx.stroke(); }
  if (p.fx.dmg || p.fx.atk) { ctx.strokeStyle = 'rgba(255,190,50,.6)'; ctx.lineWidth = 2.5; ctx.shadowColor = '#ffcc44'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 6 + Math.sin(t * .25) * 2, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0; }
  if (p.dodging) { ctx.strokeStyle = '#44ffcc'; ctx.lineWidth = 2.5; ctx.shadowColor = '#44ffcc'; ctx.shadowBlur = 18; ctx.globalAlpha = .7 + Math.sin(t * .4) * .3; ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 8, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
  if (p.rooted > 0) { ctx.strokeStyle = '#ffff44'; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const ang = (i / 4) * Math.PI * 2, r = s / 2 + 5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r); ctx.lineTo(cx + Math.cos(ang) * (r + 8), cy + Math.sin(ang) * (r + 8)); ctx.stroke(); } }
  if (p.stun > 0) { ctx.fillStyle = '#ffe844'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = t * .15 + i * 2.1; ctx.fillText('★', cx + Math.cos(a) * 14, y - 6 + Math.sin(a) * 4); } }
  if (p.charm) {                                          // aliado forzado (Thalia): aro rosa y corazones
    const q = Math.min(1, p.charm.t / 30); ctx.save(); ctx.globalAlpha = .3 + .5 * q; ctx.strokeStyle = '#ff9be8'; ctx.lineWidth = 2; ctx.shadowColor = '#ff6bd6'; ctx.shadowBlur = 12;
    ctx.setLineDash([5, 4]); ctx.lineDashOffset = -t * .6; ctx.beginPath(); ctx.ellipse(cx, cy + 3, s * .64, s * .7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff9be8';
    for (let i = 0; i < 3; i++) { const a = t * .09 + i * 2.1; ctx.fillText('♥', cx + Math.cos(a) * 17, y - 9 - alt + Math.sin(a) * 5); }
    ctx.restore();
  }
  if (p.mojado > 0) { ctx.fillStyle = 'rgba(80,170,255,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, s * .55, s * .6, 0, 0, Math.PI * 2); ctx.fill(); }
  if (p.invincible > 0 && Math.floor(p.invincible / 3) % 2 === 0) ctx.globalAlpha = .3;
  // sprite: se dibuja en un espacio de 34×34 y se escala a CS (los ganchos de cada personaje usan ese espacio)
  const o = { body: p.body, hat: p.hat, color: p.color, ojo: prop.ojo, f: p.facing > 0 ? 1 : -1, rec: p.recorrido || 0, mov: frame - (p._fm || -99) < 5 };
  ctx.save(); ctx.translate(cx, cy + crece); if (lev) ctx.rotate(Math.sin(t * .35) * .32 * Math.min(1, lev / 12)); ctx.scale(k * esc, k * esc);
  const X = -17, Y = -17, S = 34;
  if (prop.forma && prop.forma(ctx, p, X, Y, S)) { /* el personaje dibuja todo su cuerpo (p. ej. Tilay en forma líquida) */ }
  else {
    if (prop.aura) prop.aura(ctx, p, X, Y, S);
    pingPies(ctx, o);
    const hechoPorPJ = prop.cuerpo && (pingAletas(ctx, o), prop.cuerpo(ctx, p, X, Y, S));
    if (!hechoPorPJ) { pingAletas(ctx, o); pingCuerpo(ctx, o); }
    pingVientre(ctx, o); pingGorro(ctx, o);
    if (prop.sombrero) prop.sombrero(ctx, p, X, Y, S);
    pingCara(ctx, o);
    if (prop.extra) prop.extra(ctx, p, X, Y, S);
  }
  ctx.restore();
  if (p.escudo > 0) { const q = Math.min(1, p.escudo / 60); ctx.globalAlpha = .55 + .4 * q; ctx.strokeStyle = '#88ffff'; ctx.lineWidth = 1.5 + 1.5 * q; ctx.shadowColor = '#88ffff'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 6, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0; }
  ctx.restore();
  // barra de vida, escudo y nivel sobre la cabeza
  ctx.save(); const bw = 36, bx = cx - bw / 2, by = y - 15 - alt - crece, pc = Math.max(0, p.hp / p.maxHp);
  ctx.fillStyle = 'rgba(8,6,20,.7)'; ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 8, 4); ctx.fill();
  const hc = pc > .5 ? '#6be04a' : pc > .25 ? '#ffb02e' : '#ff4a4a', hg = ctx.createLinearGradient(0, by, 0, by + 5); hg.addColorStop(0, escClaro(hc, .35)); hg.addColorStop(1, hc);
  ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(0, bw * pc), 5, 2.5); ctx.fill();
  if (p.escudo > 0) { ctx.fillStyle = 'rgba(150,255,255,.95)'; ctx.beginPath(); ctx.roundRect(bx, by - 3.5, bw * Math.min(1, p.escudo / p.maxHp), 2, 1); ctx.fill(); }
  ctx.fillStyle = '#1c1236'; ctx.strokeStyle = '#ffd060'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(bx - 7, by + 2.5, 6.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd060'; ctx.font = 'bold 8px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.lvl, bx - 7, by + 3);
  ctx.restore();
}

function dibujar() {
  if (!capas) prepararCapas();
  const E = ESCENARIOS[escArena];
  ctx.setTransform(escalaCv, 0, 0, escalaCv, 0, 0);
  let sx = 0, sy = 0; if (shake.d > 0) { sx = (Math.random() - .5) * shake.x; sy = (Math.random() - .5) * shake.y; shake.d--; shake.x *= .84; shake.y *= .84; }
  ctx.fillStyle = E.borde.cols[0]; ctx.fillRect(0, 0, CW, CH);
  ctx.save(); ctx.translate(sx, sy);
  ctx.drawImage(capas.base, 0, 0, CW, CH);
  arteTorre(ctx, base1, E, frame); arteTorre(ctx, base2, E, frame); drawZonas();
  const prop = p => p.def.arena.dibujo;
  [p1, p2].forEach(p => { const d = prop(p); if (d && d.mundo) d.mundo(ctx, p); });
  drawPts(); drawFx(); drawProjs(); drawPenguin(p1); drawPenguin(p2);
  escPartDibujar(ctx, partAmb, E, CW, CH, frame / 60, 1);
  ctx.drawImage(capas.sup, 0, 0, CW, CH);
  drawFloats();
  if (frame < 190) {   // nombre del escenario al empezar
    const a = Math.min(1, (190 - frame) / 60, frame / 25 + .01); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.font = '30px "Fredoka One","Trebuchet MS",system-ui,sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,6,40,.75)'; ctx.fillStyle = '#fff';
    ctx.strokeText(E.icono + ' ' + E.nombre, CW / 2, 118); ctx.fillText(E.icono + ' ' + E.nombre, CW / 2, 118);
    ctx.font = 'bold 12px Nunito,sans-serif'; ctx.lineWidth = 4; ctx.fillStyle = E.col; const sub = (E.sub + ' · ' + E.mapa.nombre).toUpperCase(); ctx.strokeText(sub, CW / 2, 138); ctx.fillText(sub, CW / 2, 138); ctx.restore();
  }
  ctx.restore();
}

// ═══════════════════════════════════════════════════════
//  MARCADOR Y HUD
// ═══════════════════════════════════════════════════════
function updStats() {
  const h = id => document.getElementById(id); if (!h('sb1d')) return;
  h('sb1d').textContent = stats.p1.dmg; h('sb2d').textContent = stats.p2.dmg;
  h('sb1k').textContent = stats.p1.kills + '/' + stats.p1.deaths; h('sb2k').textContent = stats.p2.kills + '/' + stats.p2.deaths;
  if (p1 && p2) { h('sb1n').textContent = p1.name; h('sb2n').textContent = p2.name; h('sb1n').style.color = p1.color; h('sb2n').style.color = p2.color; }
  const min = Math.min(base1 ? base1.hp / BHP : 1, base2 ? base2.hp / BHP : 1); h('sbph').textContent = min > 0.6 ? '🧊' : min > 0.3 ? '⚔️' : '💀';
}
function buildHUD() { bHUDP(p1, 'h1', false); bHUDP(p2, 'h2', true); }
function bHUDP(p, id, isR) {
  const el = document.getElementById(id), a = p.def.arena, kk = p.isP1 ? ['1', '2', '3'] : ['i', 'o', 'p'], bCol = p.isP1 ? '#5ab0ff' : '#ff6b5a';
  const rec = a.recurso ? a.recurso(p) : null;
  el.innerHTML = `<div class="pn">${isR ? '' : `${p.icon} `}${p.name}${isR ? ` ${p.icon}` : ''}</div><div class="lvl-row"><span class="lvl-b" id="${id}_lvl">Nv 1</span><div class="xpb"><div class="xpf" id="${id}_xp"></div></div></div><div class="ps" title="${(a.pasiva || '').replace(/"/g, '&quot;')}">✨ ${(a.pasiva || 'Pasiva').split(':')[0].slice(0, 26)}</div><div class="hb"><div class="hf" id="${id}_hp" style="width:100%;background:linear-gradient(90deg,${p.color}88,${p.color})"></div></div><div class="bb"><div class="bf" id="${id}_bhp" style="width:100%;background:linear-gradient(90deg,${bCol}55,${bCol}cc)"></div></div><div class="rl2" id="${id}_blbl" style="color:${bCol}aa">🏠 Base: ${BHP}/${BHP}</div>${rec ? `<div class="rb2" style="border-color:${rec.col}44"><div class="rf2" id="${id}_res" style="width:0%;background:${rec.col}"></div></div><div class="rl2" id="${id}_rlbl"></div>` : ''}<div class="skr" id="${id}_sk"></div><div class="bi" id="${id}_bush">🌿 Oculto</div>`;
  const sr = document.getElementById(`${id}_sk`);
  p.skills.forEach((sk, i) => { const d = document.createElement('div'); d.className = 'sk'; d.id = `${id}_sk${i}`; d.dataset.sk = sk.n; d.style.background = sk.col + '22'; d.style.borderColor = sk.col + '66'; d.innerHTML = `<span style="font-size:11px">${sk.e}</span><span class="skk">${(kk[i] || '').toUpperCase()}</span>`; sr.appendChild(d); });
}
function marcarCd(el, frames) {
  if (!el) return;
  if (frames > 0) { el.classList.add('cd'); let ct = el.querySelector('.skcd'); if (!ct) { ct = document.createElement('span'); ct.className = 'skcd'; el.appendChild(ct); } const t = Math.ceil(frames / 60); if (ct.textContent !== String(t)) ct.textContent = t; }
  else { el.classList.remove('cd'); const ct = el.querySelector('.skcd'); if (ct) ct.remove(); }
}
function updHUD() {
  if (!p1 || !p2 || !base1 || !base2) return; const h = id => document.getElementById(id); if (!h('h1_hp')) return;
  [[p1, 'h1', 1], [p2, 'h2', 2]].forEach(([p, hid, n]) => {
    const l = h(hid + '_lvl'), x = h(hid + '_xp'), max = p.lvl >= BALANCE.nivelMax;
    if (l) l.textContent = 'Nv ' + p.lvl + (max ? ' MAX' : '');
    if (x) x.style.width = (max ? 100 : p.xp / BALANCE.xpNecesaria(p.lvl) * 100) + '%';
    h(hid + '_hp').style.width = (p.hp / p.maxHp * 100) + '%';
    const b = n === 1 ? base1 : base2;
    h(hid + '_bhp').style.width = (b.hp / BHP * 100) + '%'; h(hid + '_blbl').textContent = '🏠 Base: ' + Math.ceil(b.hp) + '/' + BHP;
    const bu = h(hid + '_bush'); if (bu) bu.style.display = inBush(p) ? 'block' : 'none';
    const rec = p.def.arena.recurso ? p.def.arena.recurso(p) : null;
    if (rec) { const e = h(hid + '_res'), lb = h(hid + '_rlbl'); if (e) e.style.width = (rec.pct * 100) + '%'; if (lb) lb.textContent = rec.txt; }
    p.skills.forEach((sk, i) => {
      const el = h(`${hid}_sk${i}`), tb = h(`ts${n}_${i}`);
      if (el && el.dataset.sk !== sk.n) {                     // la habilidad cambió (p. ej. Adriana cambia de arma)
        el.dataset.sk = sk.n; el.style.background = sk.col + '22'; el.style.borderColor = sk.col + '66'; if (el.firstElementChild) el.firstElementChild.textContent = sk.e;
        if (tb) { tb.dataset.sk = sk.n; tb.style.borderColor = sk.col; if (tb.firstChild && tb.firstChild.nodeType === 3) tb.firstChild.nodeValue = sk.e; }
      }
      marcarCd(el, p.cd[i]); marcarCd(tb, p.cd[i]);
    });
  });
  updStats();
  if (MUNDO && MUNDO.hud) MUNDO.hud();
}

// ═══════════════════════════════════════════════════════
//  BUCLE: la lógica corre SIEMPRE a 60 pasos por segundo (da igual el
//  celular o el monitor); el dibujo va a la velocidad de la pantalla.
// ═══════════════════════════════════════════════════════
let _ult = 0, _acc = 0;
const PASO = 1000 / 60;
function bucle(t) {
  if (!running) return;
  animId = requestAnimationFrame(bucle);
  if (!_ult) _ult = t;
  _acc += Math.min(100, t - _ult); _ult = t;
  let n = 0;
  while (_acc >= PASO && n < 5) { actualizar(); _acc -= PASO; n++; }
  if (n >= 5) _acc = 0;
  if (n > 0) updHUD();
  if (MUNDO) dibujarIA(); else dibujar();
}

// ═══════════════════════════════════════════════════════
//  FIN DE PARTIDA
// ═══════════════════════════════════════════════════════
function finPartida(winner, motivo) {
  if (!running) return; running = false;
  ultimoResultado = { ganador: winner === p1 ? 1 : 2, frame, nombre: winner.name, motivo: motivo || 'base' };
  if (SIM) return;
  document.getElementById('ro').classList.remove('hidden');
  document.getElementById('rt').textContent = motivo === 'centro' ? '🗼 ' + winner.name + ' destruyó la torre central!' : '🏠 ' + winner.name + ' destruyó la base!';
  document.getElementById('rs').textContent = MUNDO ? (winner === p1 ? '¡Ganaste contra la IA!' : 'La IA (' + winner.name + ') te ganó. ¡Revancha!') : '¡Victoria de ' + winner.name + '!'; document.getElementById('rb').style.borderColor = winner.color + '66';
  const loser = winner === p1 ? p2 : p1, sw = stats[winner === p1 ? 'p1' : 'p2'], sl = stats[loser === p1 ? 'p1' : 'p2'];
  document.getElementById('fstats').innerHTML = `<tr><th></th><th>Personaje</th><th>💀 K</th><th>☠️ M</th><th>⚔️ Daño</th></tr><tr><td>🏆</td><td class="pnc" style="color:${winner.color}">${winner.icon} ${winner.name} (Nv ${winner.lvl})</td><td style="color:#66ff88;font-weight:700">${sw.kills}</td><td>${sw.deaths}</td><td style="color:#ffcc44;font-weight:700">${sw.dmg}</td></tr><tr><td>💀</td><td class="pnc" style="color:${loser.color}">${loser.icon} ${loser.name} (Nv ${loser.lvl})</td><td style="color:#66ff88;font-weight:700">${sl.kills}</td><td>${sl.deaths}</td><td style="color:#ffcc44;font-weight:700">${sl.dmg}</td></tr>`;
  if (typeof registrarResultado === 'function') registrarResultado(MUNDO ? 'ia' : 'pvp', winner === p1);
}

// ═══════════════════════════════════════════════════════
//  INICIO / SALIDA
// ═══════════════════════════════════════════════════════
// Deja todo listo (sin tocar la pantalla). Lo usa startGame() y también las simulaciones de balance.
function prepararPartida(k1, k2) {
  keys = {}; particles = []; projs = []; effects = []; floats = []; zonas = []; agenda = []; frame = 0; ultimoResultado = null;
  shake = { x: 0, y: 0, d: 0 }; stats = { p1: { dmg: 0, kills: 0, deaths: 0 }, p2: { dmg: 0, kills: 0, deaths: 0 } };
  _ataque = false;
  p1 = mkP(k1, true); p2 = mkP(k2, false);
  initBases(); initBg();
}
function startGame() {
  if (modoSel === 'ia' && typeof startIA === 'function') return startIA();
  if (MUNDO && typeof salirMundoIA === 'function') salirMundoIA();
  if (!p1k) p1k = Object.keys(PERSONAJES)[0]; if (!p2k) p2k = Object.keys(PERSONAJES)[1] || p1k;
  SIM = false;
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('game-wrap').classList.remove('hidden');
  document.getElementById('ro').classList.add('hidden');
  if (!canvas) { canvas = document.getElementById('cv'); ctx = canvas.getContext('2d'); }
  if (animId) cancelAnimationFrame(animId);
  prepararPartida(p1k, p2k);
  buildHUD(); buildTouch(); updHUD();
  _ult = 0; _acc = 0; running = true; animId = requestAnimationFrame(bucle);
}
function limpiarPartida() { if (MUNDO && typeof salirMundoIA === 'function') salirMundoIA(); running = false; if (animId) cancelAnimationFrame(animId); keys = {}; agenda = []; zonas = []; projs = []; }
function salirDePartida() { limpiarPartida(); document.getElementById('game-wrap').classList.add('hidden'); document.getElementById('ro').classList.add('hidden'); document.getElementById('dashboard').classList.remove('hidden'); }
function exitGame() { salirDePartida(); navTo('home'); }
function goCharSel() { const m = modoSel; salirDePartida(); abrirSeleccion(m); }

let modoSel='pvp',selTarget=1,selCat='todos';
function abrirSeleccion(modo){modoSel=modo;navTo('charsel');}
function buildCharSel(){
  p1k=null;p2k=null;selTarget=1;
  document.getElementById('charsel-titulo').textContent=modoSel==='cartas'?'🃏 Elige tu personaje (Cartas)':modoSel==='ia'?'🤖 Elige tu campeón (1 vs IA)':'⚔️ Selección de Personajes';
  if(typeof iaPrepararSeleccion==='function')iaPrepararSeleccion(modoSel==='ia');
  document.getElementById('p1s').textContent='—';document.getElementById('p2s').textContent=modoSel==='ia'?'🎲 Al azar':'—';
  document.getElementById('fight-btn').disabled=true;
  document.getElementById('fight-btn').textContent=modoSel==='cartas'?'¡Jugar cartas! 🃏':modoSel==='ia'?'¡Al hexágono! 🤖':'¡Pelear! 🥊';
  const tabs=document.getElementById('cs-cats');
  tabs.innerHTML=['todos',...Object.keys(CATEGORIAS)].map(c=>`<button class="cs-cat${c===selCat?' active':''}" style="--cc:${c==='todos'?'#ffd166':CATEGORIAS[c].color}" onclick="selCat='${c}';buildCharSel()">${c==='todos'?'Todos':CATEGORIAS[c].icono+' '+CATEGORIAS[c].nombre}</button>`).join('');
  setSelTarget(1);
  const grid=document.getElementById('cg');grid.innerHTML='';
  Object.values(PERSONAJES).filter(d=>selCat==='todos'||d.categoria===selCat).forEach(d=>{
    const cat=CATEGORIAS[d.categoria];
    const card=document.createElement('div');card.className='cc2';card.dataset.key=d.key;card.dataset.pj=d.key;card.style.setProperty('--pj',d.color);card.style.setProperty('--cc',cat.color);
    card.innerHTML=`<div class="cc2-art">${imgOrEmoji(d.imagen,d.icono,'cc2-img','cc2-emoji')}</div>
      <div class="cn2" style="color:${d.color}">${d.nombre}</div>
      <div class="ccls2" style="color:${cat.color}">${cat.nombre} · ${d.alcance}</div>`;
    card.addEventListener('click',()=>elegirPJ(d.key,selTarget));
    card.addEventListener('contextmenu',e=>{e.preventDefault();elegirPJ(d.key,2);});
    grid.appendChild(card);
  });
  marcarSeleccion();
}
function setSelTarget(n){
  selTarget=n;
  document.querySelectorAll('.cs-tgt').forEach(b=>b.classList.toggle('active',+b.dataset.t===n));
}
function elegirPJ(key,jug){
  if(jug===1)p1k=key;else p2k=key;
  const d=PERSONAJES[key];
  const el=document.getElementById(jug===1?'p1s':'p2s');el.textContent=d.nombre;el.style.color=d.color;
  setSelTarget(jug===1?2:1);marcarSeleccion();
  document.getElementById('fight-btn').disabled=!(p1k&&(p2k||modoSel==='ia'));
}
function marcarSeleccion(){
  document.querySelectorAll('.cc2').forEach(c=>{
    c.classList.toggle('sp1',c.dataset.key===p1k);c.classList.toggle('sp2',c.dataset.key===p2k);
    c.querySelectorAll('.badge2').forEach(b=>b.remove());
    if(c.dataset.key===p1k){const b=document.createElement('div');b.className='badge2';b.style.background='#60aaff';b.textContent='P1';c.appendChild(b);}
    if(c.dataset.key===p2k){const b=document.createElement('div');b.className='badge2';b.style.background='#ff8060';b.textContent='P2';c.appendChild(b);}
  });
}
function confirmarSeleccion(){
  if(modoSel==='ia'&&p1k&&!p2k){const ks=Object.keys(PERSONAJES);p2k=ks[Math.floor(Math.random()*ks.length)];}
  if(!(p1k&&p2k))return;
  if(modoSel==='cartas')iniciarCartas(p1k,p2k);else startGame();
}


// ═══════════════════════════════════════════════════════
//  CONTROLES TÁCTILES (celular)
// ═══════════════════════════════════════════════════════
function crearJoystick(host,t){ // t = [arriba, abajo, izquierda, derecha]
  const base=document.createElement('div');base.className='joy';
  const knob=document.createElement('div');knob.className='joy-k';base.appendChild(knob);host.appendChild(base);
  let id=null;
  const soltar=()=>{id=null;knob.style.transform='translate(-50%,-50%)';t.forEach(k=>keys[k]=false);};
  const mover=e=>{
    const r=base.getBoundingClientRect(),R=r.width/2;
    let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    const d=Math.hypot(dx,dy);if(d>R){dx*=R/d;dy*=R/d;}
    knob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
    const u=R*.3;keys[t[0]]=dy<-u;keys[t[1]]=dy>u;keys[t[2]]=dx<-u;keys[t[3]]=dx>u;
  };
  base.addEventListener('pointerdown',e=>{id=e.pointerId;base.setPointerCapture(id);mover(e);e.preventDefault();});
  base.addEventListener('pointermove',e=>{if(e.pointerId===id)mover(e);});
  ['pointerup','pointercancel'].forEach(ev=>base.addEventListener(ev,soltar));
}
function buildTouch() {
  const ui = document.getElementById('touch-ui'); if (!ui) return;
  ui.innerHTML = '';
  const lado = (cls, jug, n, mov, teclas) => {
    const s = document.createElement('div'); s.className = 'touch-side ' + cls;
    const sk = document.createElement('div'); sk.className = 'touch-skills';
    jug.skills.forEach((k, i) => {
      const b = document.createElement('button'); b.className = 'touch-sk'; b.id = `ts${n}_${i}`; b.dataset.sk = k.n; b.style.borderColor = k.col; b.innerHTML = k.e;
      b.addEventListener('pointerdown', e => { keys[teclas[i]] = true; e.preventDefault(); });
      sk.appendChild(b);
    });
    crearJoystick(s, mov); s.appendChild(sk); ui.appendChild(s);
  };
  lado('l', p1, 1, ['w', 's', 'a', 'd'], ['1', '2', '3']);
  if (!MUNDO) lado('r', p2, 2, ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'], ['i', 'o', 'p']);
}

// ── TECLADO ──────────────────────────────────────────────
const _FLECHA = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' };
document.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true; if (MUNDO && _FLECHA[e.key.toLowerCase()]) keys[_FLECHA[e.key.toLowerCase()]] = true;
  if (running && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === 'Escape' && running) exitGame();
});
document.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (MUNDO && _FLECHA[e.key.toLowerCase()]) keys[_FLECHA[e.key.toLowerCase()]] = false; });

// ═══════════════════════════════════════════════════════
//  HERRAMIENTAS DE BALANCE (para ti, desde la consola del navegador)
//    balanceTabla()          → tabla con el daño por segundo de cada personaje
//    balanceTabla('kael')    → solo ese personaje
// ═══════════════════════════════════════════════════════
function balanceTabla(solo) {
  const filas = [];
  Object.keys(PERSONAJES).filter(k => !solo || k === solo).forEach(k => {
    const a = PERSONAJES[k].arena, A = a.ataque, dpsAt = A.dano / (A.cd / 60);
    const rol = ROLES[PERSONAJES[k].categoria] || {}, kh = rol.hab || 1;
    const fila = { personaje: PERSONAJES[k].nombre, cat: PERSONAJES[k].categoria, alcance: alcanceReal(PERSONAJES[k]), vida: Math.round(a.hp * (rol.vida || 1)), resist: rol.resist ? Math.round((1 - rol.resist) * 100) + '%' : '-', vel: a.spd, 'atq dps': +dpsAt.toFixed(1), 'atq→base dps': +(dpsAt * BALANCE.baseMultAtaque).toFixed(1), 'seg p/ romper base': +(BHP / (dpsAt * BALANCE.baseMultAtaque)).toFixed(0) };
    let sk = 0; a.skills.forEach((s, i) => { const d = s.dano * kh * (s.golpes || 1) / (s.cd / 60); sk += d; fila['H' + (i + 1)] = `${s.dano}×${s.golpes || 1} /${(s.cd / 60).toFixed(1)}s r${s.rango}`; });
    fila['habs dps'] = +sk.toFixed(1); fila['TOTAL dps'] = +(sk + dpsAt).toFixed(1);
    filas.push(fila);
  });
  if (typeof console.table === 'function') console.table(filas);
  return filas;
}
