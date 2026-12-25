// ═══════════════════════════════════════════════════════
//  GUARIDA POLAR — colección
//  Pestañas: Personajes · Cartas
//  Los datos salen de js/personajes/*.js (PERSONAJES)
// ═══════════════════════════════════════════════════════

let gTab = 'chars', gBusca = '', gCat = 'todos';

function setGTab(el, tab) { gBusca = ''; gCat = 'todos'; buildGuarida(tab); }

function buildGuarida(tab) {
  gTab = tab || gTab;
  document.querySelectorAll('.gtab').forEach(t => t.classList.toggle('active', t.dataset.tab === gTab));
  const inner = document.getElementById('guarida-inner'); if (!inner) return;
  inner.innerHTML = '';
  if (gTab === 'fondos') { buildFondos(inner); return; }
  const lista = Object.values(PERSONAJES);
  const esCartas = gTab === 'cartas';
  const bar = document.createElement('div'); bar.className = 'collection-bar';
  bar.innerHTML = `
    <div class="collection-counts"><span class="cc-num">${lista.length}</span><span class="cc-sep">/</span><span class="cc-total">28</span>
      <span class="cc-label">${esCartas ? 'Cartas' : 'Personajes'}</span></div>
    <div class="filter-row">
      <div class="wr-search-box"><span class="wr-search-icon">🔍</span>
        <input class="wr-search-input" placeholder="Buscar..." value="${gBusca}" oninput="gBusca=this.value.toLowerCase();renderGuarida()"></div>
      <div class="wr-filter-btns">
        ${['todos', ...Object.keys(CATEGORIAS)].map(c => `<button class="wr-filt-btn${c === gCat ? ' active' : ''}" style="--cc:${c === 'todos' ? '#ffd166' : CATEGORIAS[c].color}" onclick="gCat='${c}';buildGuarida()">${c === 'todos' ? 'Todos' : CATEGORIAS[c].icono + ' ' + CATEGORIAS[c].nombre}</button>`).join('')}
      </div>
    </div>`;
  inner.appendChild(bar);
  const grid = document.createElement('div'); grid.className = esCartas ? 'g-card-grid cartas-grid' : 'g-card-grid'; grid.id = 'g-grid';
  inner.appendChild(grid);
  renderGuarida();
}

// Pestaña "Fondos": el jugador elige el fondo de los menús entre los escenarios del juego
function buildFondos(inner) {
  inner.innerHTML = `
    <div class="fondos-box">
      <div class="fondos-t">🎨 Fondo del menú <span class="fondo-actual"></span></div>
      <div class="fondos-sub">Elige el paisaje que se ve detrás del ingreso, el menú principal y las cartas. Los colores de toda la interfaz se adaptan a él.
        El mapa de cada partida se elige aparte, al escoger personajes.</div>
      <div data-esc-selector="fondo" data-grande></div>
    </div>`;
  inner.querySelectorAll('[data-esc-selector]').forEach(h => escConstruirSelector(h));
}

function renderGuarida() {
  const grid = document.getElementById('g-grid'); if (!grid) return; grid.innerHTML = '';
  const lista = Object.values(PERSONAJES).filter(d =>
    (gCat === 'todos' || d.categoria === gCat) && (!gBusca || d.nombre.toLowerCase().includes(gBusca)));
  if (!lista.length) { grid.innerHTML = '<div class="g-no-results">Sin resultados 🐧</div>'; return; }
  lista.forEach(d => {
    if (gTab === 'cartas') {
      const w = document.createElement('div'); w.className = 'carta-hold';
      w.innerHTML = htmlCarta(d.key, getNivelCarta(d.key), {});
      w.onclick = () => abrirModalCarta(d.key);
      grid.appendChild(w);
    } else {
      const cat = CATEGORIAS[d.categoria];
      const card = document.createElement('div'); card.className = 'g-card owned'; card.dataset.pj = d.key;
      card.onclick = () => abrirModalPJ(d.key);
      card.innerHTML = `
        <div class="g-card-portrait" style="--col:${d.color}">
          ${imgOrEmoji(d.imagen, d.icono)}
          <div class="g-role-tag" style="color:${cat.color};background:${cat.color}1a;border-color:${cat.color}35">${cat.nombre}</div>
        </div>
        <div class="g-card-foot"><div class="g-name" style="color:${d.color}">${d.nombre}</div>
          <div class="g-sub">Rango ${d.alcance}</div></div>`;
      grid.appendChild(card);
    }
  });
}

// ── Modal de personaje ──────────────────────────────────
function abrirModalPJ(key) {
  const d = PERSONAJES[key]; if (!d) return;
  const cat = CATEGORIAS[d.categoria], rol = ROLES[d.categoria] || {}, kh = rol.hab || 1;   // kh: el daño de habilidad del rol (mago/guerrero)
  const filaSk = (s, i) => `
    <div class="wr-skill">
      <div class="wr-skill-icon" style="background:${s.col}18;border-color:${s.col}45">${s.e}</div>
      <div class="wr-skill-body">
        <div class="wr-skill-name">${s.n} <span class="wr-skill-tipo" style="color:${s.col}">Habilidad ${i + 1}</span></div>
        <div class="wr-skill-desc">${s.desc ? s.desc + ' · ' : ''}Enfriamiento ${(s.cd / 60).toFixed(1)} s · ${s.rango ? 'Rango ' + s.rango + ' px' : 'Sobre sí mismo'}${s.dano ? ' · Daño ' + Math.round(s.dano * kh) + (s.golpes > 1 ? ' ×' + s.golpes : '') : ''}</div>
      </div></div>`;
  const modos = d.arena.nombreModos || ['Modo 1', 'Modo 2'];
  let sk = (d.arena.skills || []).map(filaSk).join('');
  if (d.arena.skillsAlt) sk = `<div class="wr-col-title" style="margin-top:2px">${modos[0]}</div>` + sk + `<div class="wr-col-title" style="margin-top:10px">${modos[1]}</div>` + d.arena.skillsAlt.map(filaSk).join('');
  const pasiva = `
    <div class="wr-skill">
      <div class="wr-skill-icon" style="background:#66dd4418;border-color:#66dd4445">🗡️</div>
      <div class="wr-skill-body">
        <div class="wr-skill-name">Ataque normal${d.arena.ataqueCerca ? " de lejos" : ""} <span class="wr-skill-tipo" style="color:#66dd44">Pasiva</span></div>
        <div class="wr-skill-desc">${d.arena.pasiva || 'Por definir'}${d.arena.ataque ? ' · ' + (d.arena.ataque.tipo === 'melee' ? 'Cuerpo a cuerpo' : 'A distancia') + ' · Alcance ' + d.arena.ataque.alcance + ' px · Daño ' + d.arena.ataque.dano + ' · ' + (60 / d.arena.ataque.cd).toFixed(1) + ' golpes/s' : ''}</div>
      </div></div>`;
  const AA = d.arena.ataqueAlt;
  const pasivaAlt = AA ? `
    <div class="wr-skill">
      <div class="wr-skill-icon" style="background:#66dd4418;border-color:#66dd4445">🗡️</div>
      <div class="wr-skill-body">
        <div class="wr-skill-name">Ataque normal (${modos[1]}) <span class="wr-skill-tipo" style="color:#66dd44">Pasiva</span></div>
        <div class="wr-skill-desc">${AA.tipo === 'melee' ? 'Cuerpo a cuerpo' : 'A distancia'} · Alcance ${AA.alcance} px · Daño ${AA.dano} · ${(60 / AA.cd).toFixed(1)} golpes/s</div>
      </div></div>` : '';
  const AC = d.arena.ataqueCerca;      // p. ej. Kael: pega con la espada si el rival está cerca
  const pasivaCerca = AC ? `
    <div class="wr-skill">
      <div class="wr-skill-icon" style="background:#66dd4418;border-color:#66dd4445">⚔️</div>
      <div class="wr-skill-body">
        <div class="wr-skill-name">Ataque normal de cerca <span class="wr-skill-tipo" style="color:#66dd44">Pasiva</span></div>
        <div class="wr-skill-desc">${AC.tipo === 'melee' ? 'Cuerpo a cuerpo' : 'A distancia'} · Alcance ${AC.alcance} px · Daño ${AC.dano} · ${(60 / AC.cd).toFixed(1)} golpes/s</div>
      </div></div>` : '';
  const ov = mkOv();
  ov.innerHTML = `<div class="wr-modal-box" style="--col:${d.color}">
    <button class="wr-modal-close" onclick="this.closest('.wr-modal-overlay').remove()">✕</button>
    <div class="wr-modal-splash" style="background:linear-gradient(150deg,${d.color}22,${d.color}06 55%,transparent)">
      <div class="wr-modal-portrait">${imgOrEmoji(d.imagen, d.icono, 'wr-portrait-img', 'wr-portrait-emoji')}</div>
      <div class="wr-modal-info">
        <div class="wr-role-badge" style="color:${cat.color}">${cat.icono} ${cat.nombre} · Rango ${d.alcance}</div>
        <div class="wr-char-name" style="color:${d.color}">${d.nombre}</div>
        <div class="wr-lore">${d.lore}</div>
        <div class="wr-lore" style="margin-top:6px;color:${cat.color}">${cat.icono} Rol ${cat.nombre}: ${rol.txt || ''}${d.arena.hp ? ' · Vida ' + Math.round(d.arena.hp * (rol.vida || 1)) : ''}</div>
      </div>
    </div>
    <div class="wr-modal-body">
      <div class="wr-col"><div class="wr-col-title">Aspectos (nivel 1)</div>
        ${Object.entries(ASPECTOS).map(([k, a]) => `
          <div class="wr-stat"><div class="wr-stat-hdr"><span class="wr-stat-lbl">${a.icono} ${a.nombre}</span>
            <span class="wr-stat-val" style="color:${a.color}">${d.stats[k]}</span></div>
            <div class="wr-stat-bar"><div style="width:${Math.min(100, d.stats[k])}%;height:100%;border-radius:2px;background:${a.color}"></div></div></div>`).join('')}
      </div>
      <div class="wr-col"><div class="wr-col-title">Habilidades</div>${sk}${pasiva}${pasivaCerca}${pasivaAlt}</div>
    </div></div>`;
  showOv(ov);
}

// ── Modal de carta ──────────────────────────────────────
function abrirModalCarta(key) {
  const d = PERSONAJES[key]; if (!d) return;
  const ov = mkOv();
  function pintar() {
    const nv = getNivelCarta(key);
    ov.innerHTML = `<div class="wr-modal-box carta-modal" style="--col:${d.color}">
      <button class="wr-modal-close" onclick="this.closest('.wr-modal-overlay').remove()">✕</button>
      <div class="carta-modal-body">
        <div class="carta-modal-big">${htmlCarta(key, nv, {})}</div>
        <div class="carta-modal-info">
          <div class="wr-char-name" style="color:${d.color}">${d.nombre}</div>
          <div class="wr-role-badge" style="color:${CATEGORIAS[d.categoria].color}">Nivel ${nv} / ${NIVEL_CARTA_MAX}</div>
          <table class="niveles-tbl">
            <tr><th>Nv</th>${Object.values(ASPECTOS).map(a => `<th>${a.icono}</th>`).join('')}</tr>
            ${Array.from({ length: NIVEL_CARTA_MAX }, (_, i) => i + 1).map(n => `
              <tr class="${n === nv ? 'act' : ''}"><td>${n}</td>${Object.keys(ASPECTOS).map(a => `<td>${valorCarta(key, a, n)}</td>`).join('')}</tr>`).join('')}
          </table>
          <div class="carta-modal-btns">
            <button class="btn btn-s btn-sm" id="cm-down" ${nv <= 1 ? 'disabled' : ''}>− Nivel</button>
            <button class="btn btn-p btn-sm" id="cm-up" ${nv >= NIVEL_CARTA_MAX ? 'disabled' : ''}>+ Nivel</button>
          </div>
          <div class="wr-skill-desc">Botones de prueba: aún no hay forma de ganar niveles de carta.</div>
        </div>
      </div></div>`;
    ov.querySelector('#cm-up').onclick = () => { setNivelCarta(key, nv + 1); pintar(); renderGuarida(); };
    ov.querySelector('#cm-down').onclick = () => { setNivelCarta(key, nv - 1); pintar(); renderGuarida(); };
  }
  pintar(); showOv(ov);
}

// ── Overlay ─────────────────────────────────────────────
function mkOv() {
  const ov = document.createElement('div'); ov.className = 'wr-modal-overlay';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  return ov;
}
function showOv(ov) { document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('visible')); }
