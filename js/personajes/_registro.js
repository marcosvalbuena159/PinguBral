// ═══════════════════════════════════════════════════════
//  REGISTRO DE PERSONAJES
//  Se carga ANTES que los archivos de cada personaje.
//  Cada personaje se declara una sola vez con registrarPersonaje()
//  y de ahí lo leen la guarida, la arena (pvp) y las cartas.
// ═══════════════════════════════════════════════════════

const PERSONAJES = {};   // clave → definición completa
const CHARS      = {};   // vista que usa el motor de la arena (se llena sola)

// Las 4 categorías (7 personajes por categoría = 28)
const CATEGORIAS = {
  mago:    { nombre:'Mago',    color:'#c0aaff', icono:'🔮' },
  soporte: { nombre:'Soporte', color:'#66dd44', icono:'💚' },
  tanque:  { nombre:'Tanque',  color:'#5ab0ff', icono:'🛡️' },
  guerrero:{ nombre:'Guerrero', color:'#ff6b5a', icono:'⚔️' },
};

// ROLES: lo que cada categoría aporta en la ARENA (el motor lo aplica solo; para cambiar un rol toca solo esta tabla)
//   vida    multiplica la vida base                         resist  multiplica el daño que recibe (0.88 = recibe 12 % menos)
//   hab     multiplica el daño de las HABILIDADES (no el del ataque normal, ni el de la base)
//   cura    multiplica lo que se cura con curar()           escudo  multiplica los escudos de darEscudo()
const ROLES = {
  tanque:   { vida: 1.10, resist: 0.94, txt: '+10 % de vida · recibe 6 % menos de daño' },
  mago:     { hab: 1.10,                txt: '+10 % de daño de habilidades' },
  guerrero: { hab: 1.20,                txt: '+20 % de daño de habilidades' },
  soporte:  { cura: 1.35, escudo: 1.35, txt: '+35 % de curación y de escudos' },
};

// ALCANCE del ataque normal → corto (cuerpo a cuerpo) · medio (a distancia, hasta 279 px) · largo (280 px o más)
// Meta del plantel de 28:  9 de alcance largo · 9 corto · 10 medio
const ALCANCE_META = { corto: 9, medio: 10, largo: 9 };
const ALCANCE_LARGO_DESDE = 280;
function alcanceReal(def) {
  const A = def && def.arena && def.arena.ataque; if (!A) return null;
  return A.tipo === 'melee' ? 'corto' : (A.alcance >= ALCANCE_LARGO_DESDE ? 'largo' : 'medio');
}
// En la consola:  repartoAlcance()  → cuántos hay de cada alcance y cuántos faltan para la meta
function repartoAlcance() {
  const n = { corto: 0, medio: 0, largo: 0 }, quienes = { corto: [], medio: [], largo: [] };
  Object.keys(PERSONAJES).forEach(k => { const r = alcanceReal(PERSONAJES[k]); if (r) { n[r]++; quienes[r].push(k); } });
  const falta = {}; Object.keys(ALCANCE_META).forEach(r => falta[r] = ALCANCE_META[r] - n[r]);
  const total = Object.keys(PERSONAJES).length;
  console.log('Alcance (' + total + ' de 28):  corto ' + n.corto + '/' + ALCANCE_META.corto + ' · medio ' + n.medio + '/' + ALCANCE_META.medio + ' · largo ' + n.largo + '/' + ALCANCE_META.largo + '  → faltan', falta);
  return { n, falta, quienes };
}

// Los 4 aspectos del modo cartas
const ASPECTOS = {
  vida:        { nombre:'Vida',         icono:'❤️', color:'#66dd44' },
  resistencia: { nombre:'Resistencia',  icono:'🛡️', color:'#5ab0ff' },
  ataque:      { nombre:'Daño de ataque', icono:'⚔️', color:'#ff6b5a' },
  magia:       { nombre:'Daño mágico',  icono:'✨', color:'#c0aaff' },
};

const NIVEL_CARTA_MAX = 10;
const BONO_NIVEL_CARTA = 0.10;   // +10% por nivel sobre el valor base (nivel 10 = ×1.9)

// valor de un aspecto para una carta de cierto nivel
function valorCarta(key, aspecto, nivel) {
  const d = PERSONAJES[key];
  if (!d) return 0;
  return Math.round(d.stats[aspecto] * (1 + BONO_NIVEL_CARTA * ((nivel || 1) - 1)));
}

// Avisa en la consola si a un personaje le falta algo que la arena necesita
function validarPersonaje(key, def) {
  const m = [], a = def.arena || {}, A = a.ataque;
  if (!def.stats) m.push('falta stats (vida/resistencia/ataque/magia)');
  if (!(a.hp > 0) || !(a.spd > 0)) m.push('arena.hp y arena.spd deben ser números');
  if (!A || !['melee', 'rango'].includes(A.tipo) || !(A.alcance > 0) || !(A.cd > 0) || !(A.dano > 0)) m.push('arena.ataque necesita tipo (melee|rango), alcance, cd y dano');
  const revisar = (lista, nombre) => {
    if (!Array.isArray(lista) || lista.length !== 3) { m.push(nombre + ' debe tener exactamente 3 habilidades'); return; }
    lista.forEach((s, i) => {
      if (typeof s.usar !== 'function') m.push(nombre + ' ' + (i + 1) + ': falta usar()');
      if (!(s.cd > 0)) m.push(nombre + ' ' + (i + 1) + ': falta cd');
      if (typeof s.rango !== 'number') m.push(nombre + ' ' + (i + 1) + ': falta rango (px; 0 si es sobre sí mismo)');
      if (typeof s.dano !== 'number') m.push(nombre + ' ' + (i + 1) + ': falta dano (0 si no hace daño)');
    });
  };
  revisar(a.skills, 'arena.skills');
  if (a.skillsAlt) { revisar(a.skillsAlt, 'arena.skillsAlt'); if (!a.ataqueAlt) m.push('arena.skillsAlt necesita arena.ataqueAlt'); }
  const ar = alcanceReal(def); if (ar && def.alcance !== ar) m.push('alcance "' + def.alcance + '" no coincide con su ataque normal (' + (A.tipo === 'melee' ? 'cuerpo a cuerpo' : A.alcance + ' px') + ' = "' + ar + '")');
  if (m.length) console.warn('[PenguBrawl] ' + key + ': ' + m.join(' · '));
}

function registrarPersonaje(key, def) {
  const cat = CATEGORIAS[def.categoria];
  if (!cat) console.warn('Categoría inválida en', key, def.categoria);
  validarPersonaje(key, def);
  PERSONAJES[key] = { key, ...def };

  const a = def.arena || {};
  CHARS[key] = {
    name: def.nombre, icon: def.icono, color: def.color,
    cls: (cat ? cat.nombre : '?') + ' · Rango ' + def.alcance,
    hat: a.hat, body: a.body, hp: Math.round(a.hp * ((ROLES[def.categoria] || {}).vida || 1)), spd: a.spd,
    pills: a.pills || [], skills: a.skills || [], passive: a.pasiva || '',
    p1k: ['1', '2', '3'], p2k: ['i', 'o', 'p'],
  };
}
