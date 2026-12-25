// ═══════════════════════════════════════════════════════
//  GAEL · tanque · alcance corto · el rey sombrío
//  css asociado: css/personajes/gael.css
//
//  Pasiva (ataque normal): "Maza de Hierro Negro" cuerpo a cuerpo. Además tiene un AURA SOMBRÍA: el rival que
//      está a menos de 90 px recibe 2 de daño cada 0,5 s (no se puede esquivar: solo alejarse).
//  Q  Mazazo Debilitador   golpe en zona frente a él (se ve un instante antes): daña, empuja un poco y DEBILITA al
//                          rival (hace un 25 % menos de daño durante 4 s).
//  W  Espinas de Hierro    3 s: recibe un 15 % menos de daño y DEVUELVE el 45 % del daño que recibe a quien lo golpea.
//  E  Círculo de Realidad  (basada en el duelo de Mordekaiser) lo encierra con el rival, a los dos, en un círculo
//                          durante 5 s SELLADO: nadie puede salir y nadie puede entrar (ni andando, ni con dash o
//                          teletransporte: si algo los cruza, los devuelve). Dentro, Gael hace +30 % de daño, y el rival va
//                          un 35 % más lento y hace un 25 % menos de daño. Si muere cualquiera de los dos, se acaba.
//                          En SUPERVIVENCIA queda encerrado con él todo el que esté dentro del círculo al lanzarlo; los de
//                          fuera no pueden pasar y los que no estaban dentro son expulsados. Acaba si no queda nadie dentro.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const GAEL_AURA_R    = 90;     // radio del aura sombría
const GAEL_AURA_DMG  = 2;      // daño del aura
const GAEL_AURA_CADA = 30;     // cada cuántos frames

const GAEL_Q_ADELANTE = 70;    // a qué distancia delante de él cae el mazazo
const GAEL_Q_R        = 62;    // radio del mazazo
const GAEL_Q_AVISO    = 22;    // frames de aviso
const GAEL_Q_DEBIL    = 0.75;  // el rival hace ×0,75 de daño…
const GAEL_Q_DEBIL_T  = 240;   // …durante 4 s
const GAEL_Q_EMPUJE   = 42;

const GAEL_W_T        = 180;   // espinas: 3 s
const GAEL_W_RED      = 0.85;  // recibe ×0,85 de daño
const GAEL_W_REFLEJO  = 0.45;  // devuelve el 45 % del daño que recibe

const GAEL_E_RANGO    = 260;   // el rival debe estar a menos de esto
const GAEL_E_R        = 170;   // radio del círculo
const GAEL_E_T        = 300;   // 5 s
const GAEL_E_DANO     = 1.3;   // Gael hace ×1,3 de daño dentro
const GAEL_E_LENTO    = 0.65;  // el rival va al 65 % de velocidad…
const GAEL_E_DEBIL    = 0.75;  // …y hace ×0,75 de daño

const GAEL_COL = "#8c9bb5", GAEL_RUNA = "#e0d4ff", GAEL_SOMBRA = "#2b1d52";

// El círculo de realidad: suelo oscuro con runas girando y niebla en el borde
function gaelDibRealidad(c, z) {
  const el = z.t0 - z.t, k = Math.min(1, el / 16, z.t / 20), r = z.r * (.35 + .65 * k), t = frame;
  c.save(); c.globalAlpha = k;
  const g = c.createRadialGradient(z.x, z.y, r * .1, z.x, z.y, r);
  g.addColorStop(0, "rgba(40,24,86,.12)"); g.addColorStop(.7, "rgba(34,20,74,.38)"); g.addColorStop(1, "rgba(14,8,34,.7)");
  c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, r, 0, 6.283); c.fill();
  c.shadowColor = GAEL_RUNA; c.shadowBlur = 14; c.strokeStyle = "rgba(224,212,255,.85)"; c.lineWidth = 2.5; c.beginPath(); c.arc(z.x, z.y, r, 0, 6.283); c.stroke(); c.shadowBlur = 0;
  c.strokeStyle = "rgba(160,130,255,.55)"; c.lineWidth = 1.5; c.setLineDash([8, 7]); c.lineDashOffset = -t * .5; c.beginPath(); c.arc(z.x, z.y, r - 9, 0, 6.283); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < 12; i++) {                                              // runas girando en el borde
    const a = i / 12 * 6.283 + t * .008, px = z.x + Math.cos(a) * (r - 20), py = z.y + Math.sin(a) * (r - 20), q = .5 + .5 * Math.sin(t * .08 + i);
    c.save(); c.translate(px, py); c.rotate(a + 1.5708); c.fillStyle = "rgba(224,212,255," + (.35 + .5 * q).toFixed(2) + ")";
    c.fillRect(-1.5, -6, 3, 12); c.fillRect(-5, -1.5, 10, 3); c.restore();
  }
  for (let i = 0; i < 9; i++) {                                               // niebla que se arrastra por el suelo
    const a = i / 9 * 6.283 - t * .006, rr = r * (.55 + .35 * Math.sin(t * .02 + i * 2)), px = z.x + Math.cos(a) * rr, py = z.y + Math.sin(a) * rr;
    const mg = c.createRadialGradient(px, py, 1, px, py, 26); mg.addColorStop(0, "rgba(120,90,200,.22)"); mg.addColorStop(1, "rgba(120,90,200,0)"); c.fillStyle = mg; c.fillRect(px - 26, py - 26, 52, 52);
  }
  c.restore();
}

// ── Diseño propio: hierro negro, grietas de sombra y barrotes de oscuridad ──
function gaelFx(x, y, frames, fn) { if (SIM) return; effects.push({ x, y, col: "#b9a6ff", t: "gaelFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; c.shadowColor = "#8a6aff"; c.shadowBlur = 8; fn(c, 1 - a, a); c.restore(); } }); }
function gaelAstilla(c, x, y, r, rot) { c.beginPath(); c.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r); c.lineTo(x + Math.cos(rot + 2.4) * r * .6, y + Math.sin(rot + 2.4) * r * .6); c.lineTo(x + Math.cos(rot - 2.4) * r * .5, y + Math.sin(rot - 2.4) * r * .5); c.closePath(); c.fill(); }
// Mazazo: cráter de sombra con grietas violetas y esquirlas de hierro al radio real
function gaelMazazo(x, y, R) {
  gaelFx(x, y, 28, (c, k, a) => {
    c.fillStyle = "rgba(20,10,40," + (.45 * a) + ")"; c.beginPath(); c.ellipse(x, y, R * .85, R * .5, 0, 0, 6.283); c.fill();
    c.lineCap = "round"; for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + .3, L = R * (.5 + (i % 3) * .25) * Math.min(1, k * 4);
      for (const pass of [0, 1]) { c.strokeStyle = pass ? "rgba(185,166,255," + a + ")" : "rgba(10,4,24," + (.8 * a) + ")"; c.lineWidth = pass ? 1.5 : 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an + .1) * L * .45, y + Math.sin(an + .1) * L * .45 * .6); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L * .6); c.stroke(); } }
    c.fillStyle = "rgba(205,214,234," + a + ")"; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + .7, d = R * (.2 + .9 * Math.sqrt(k)), up = Math.sin(Math.min(1, k * 1.3) * 3.14) * (14 + (i % 3) * 8); gaelAstilla(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .6 - up, 4.4, an + k * 5); }
    c.strokeStyle = "rgba(138,106,255," + (.7 * a) + ")"; c.lineWidth = 4 * a + 1; c.beginPath(); c.ellipse(x, y, R * (.2 + k * .85), R * (.2 + k * .85) * .55, 0, 0, 6.283); c.stroke();
  });
}
// Marcador del mazazo: runa de mazo al radio real
function gaelMarcaDib(c, z) {
  const k = 1 - z.t / (z.t0 || z.t || 1), R = z.r; c.globalAlpha = 1; c.shadowColor = "#8a6aff"; c.shadowBlur = 8;
  c.fillStyle = "rgba(43,29,82," + (.2 + .3 * k) + ")"; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.fill();
  c.strokeStyle = "rgba(224,212,255,.85)"; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y, R, 0, 6.283); c.stroke();
  c.strokeStyle = "rgba(185,166,255," + (.5 + .4 * k) + ")"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(z.x - R * .6, z.y); c.lineTo(z.x + R * .6, z.y); c.moveTo(z.x, z.y - R * .6); c.lineTo(z.x, z.y + R * .6); c.stroke();
  c.fillStyle = "rgba(224,212,255," + (.4 + .5 * k) + ")"; gaelAstilla(c, z.x, z.y - R * (.9 - .5 * k), 8, -1.57); gaelAstilla(c, z.x, z.y + R * (.9 - .5 * k), 8, 1.57);
}
// Espinas de Hierro: pinchos y cadenas que brotan alrededor
function gaelEspinas(p) {
  if (SIM) return;
  effects.push({ x: p.cx, y: p.cy, col: "#e0d4ff", t: "gaelEspinas", l: 26, ml: 26, dib(c, ef, a) {
    if (p.dead) return; const k = 1 - a, x = p.cx, y = p.cy; c.save(); c.globalAlpha = 1; c.shadowColor = "#e0d4ff"; c.shadowBlur = 8;
    for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283, ph = Math.max(0, Math.min(1, k * 3 - (i % 3) * .12)), r0 = 14, L = (10 + (i % 2) * 7) * ph; c.fillStyle = "rgba(" + (i % 2 ? "201,211,230," : "107,118,148,") + (a * .9 + .1) + ")"; c.beginPath(); c.moveTo(x + Math.cos(an - .14) * r0, y + Math.sin(an - .14) * r0); c.lineTo(x + Math.cos(an) * (r0 + L + 6 * k), y + Math.sin(an) * (r0 + L + 6 * k)); c.lineTo(x + Math.cos(an + .14) * r0, y + Math.sin(an + .14) * r0); c.closePath(); c.fill(); }
    c.strokeStyle = "rgba(205,214,234," + (.8 * a) + ")"; c.lineWidth = 2; for (let i = 0; i < 10; i++) { const an = i * .6283 + k * 2; c.beginPath(); c.ellipse(x + Math.cos(an) * 24, y + Math.sin(an) * 22, 3.2, 1.8, an + 1.57, 0, 6.283); c.stroke(); }
    c.restore();
  } });
}
// Se cierra el Círculo de Realidad: barrotes de oscuridad que suben por el borde (radio real)
function gaelCierre(cx, cy, R) {
  gaelFx(cx, cy, 40, (c, k, a) => {
    const alt = 46 * Math.min(1, k * 3); c.fillStyle = "rgba(255,255,255," + (.18 * Math.max(0, 1 - k * 4)) + ")"; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.fill();
    for (let i = 0; i < 36; i++) { const an = i / 36 * 6.283, px = cx + Math.cos(an) * R, py = cy + Math.sin(an) * R, h = alt * (.75 + .25 * Math.sin(i * 3.3 + frame * .2)); c.strokeStyle = "rgba(" + (i % 3 ? "20,10,44," : "138,106,255,") + (.85 * Math.min(1, a * 2)) + ")"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(i + frame * .1) * 2, py - h); c.stroke(); }
  });
}
// Se rompe el Círculo: esquirlas oscuras que salen disparadas del borde
function gaelRotura(cx, cy, R) {
  gaelFx(cx, cy, 30, (c, k, a) => { for (let i = 0; i < 28; i++) { const an = i / 28 * 6.283, d = R * (.95 + .35 * Math.sqrt(k)), px = cx + Math.cos(an) * d, py = cy + Math.sin(an) * d; c.fillStyle = (i % 2 ? "rgba(224,212,255," : "rgba(43,29,82,") + a + ")"; gaelAstilla(c, px, py - k * 18 * (1 + i % 3 * .4), 5 + i % 3, an + k * 6); } });
}
// Golpe de maza: destello oscuro con chispas de hierro
function gaelGolpe(e) {
  gaelFx(e.cx, e.cy, 11, (c, k, a) => { c.fillStyle = "rgba(138,106,255," + (.8 * a) + ")"; c.beginPath(); for (let i = 0; i < 14; i++) { const an = i * .4488 + .3, r = (i % 2 ? 5 : 16) * (.6 + k); i ? c.lineTo(e.cx + Math.cos(an) * r, e.cy + Math.sin(an) * r) : c.moveTo(e.cx + Math.cos(an) * r, e.cy + Math.sin(an) * r); } c.closePath(); c.fill();
    c.strokeStyle = "rgba(205,214,234," + a + ")"; c.lineWidth = 1.6; c.lineCap = "round"; for (let i = 0; i < 5; i++) { const an = i * 1.2566 + .5, r0 = 8 + k * 6, r1 = r0 + 7 + k * 8; c.beginPath(); c.moveTo(e.cx + Math.cos(an) * r0, e.cy + Math.sin(an) * r0); c.lineTo(e.cx + Math.cos(an) * r1, e.cy + Math.sin(an) * r1); c.stroke(); } });
}

registrarPersonaje("gael", {
  nombre:    "Gael",
  categoria: "tanque",
  alcance:   "corto",
  color:     GAEL_COL,
  icono:     "👑",
  imagen:    "imagenes/gael.png",
  lore:      "Rey de una colonia que el hielo negro se tragó. Su maza está forjada con la tormenta del abismo, y quien lo desafía acaba arrastrado a su reino: un círculo de realidad del que nadie sale sin pagar.",

  stats: { vida: 90, resistencia: 86, ataque: 62, magia: 40 },

  arena: {
    hp: 250, spd: 2.6, hat: "#232a3a", body: "#10141f",
    pills: [{ t: "Tanque", c: "#6677aa" }, { t: "Aura sombría", c: "#554488" }, { t: "Cuerpo a cuerpo", c: "#445577" }],
    pasiva: "Maza de Hierro Negro: ataque cuerpo a cuerpo. Su AURA SOMBRÍA daña " + GAEL_AURA_DMG + " cada 0,5 s al rival que esté a menos de " + GAEL_AURA_R + " px.",

    ataque: { tipo: "melee", alcance: 56, cd: 44, dano: 11, alGolpear(p, e) { gaelGolpe(e); } },

    iniciar(p) { p.s = { aura: 0, esp: 0, realm: 0 }; },
    tick(p) {
      const s = p.s; if (s.esp > 0) s.esp--;
      if (p.dead) return;
      if (--s.aura <= 0) {                                    // aura sombría
        s.aura = GAEL_AURA_CADA;
        for (const e of enemigosDe(p)) if (!e.dead && !aliados(p, e) && dst(p, e) <= GAEL_AURA_R) { dmgP(e, GAEL_AURA_DMG, p, { dot: true }); addPt(e.cx, e.cy, "#6a4fd0", 0, -1, 2, 16); }
      }
    },
    alMorir(p) { p.s.esp = 0; p.s.realm = 0; },
    // Espinas de Hierro: devuelve parte del daño directo que recibe (los daños por tiempo no se devuelven)
    alRecibir(p, src, dmg, o) {
      if (!(p.s.esp > 0) || !src || src === p || src.dead || (o && o.reflejo)) return dmg;
      const r = Math.round(dmg * GAEL_W_REFLEJO);
      if (r > 0) { dmgP(src, r, p, { dot: true, reflejo: true }); addPt(src.cx, src.cy, "#e0d4ff", 0, -1, 2, 12); }
      return dmg;
    },
    recurso(p) {
      const s = p.s;
      if (s.realm > 0) return { pct: s.realm / GAEL_E_T, txt: "👑 Realidad " + (s.realm / 60).toFixed(1) + " s", col: GAEL_RUNA };
      if (s.esp > 0) return { pct: s.esp / GAEL_W_T, txt: "⛓️ Espinas " + (s.esp / 60).toFixed(1) + " s", col: GAEL_COL };
      return null;
    },

    skills: [
      { e: "🔨", n: "Mazazo Debilitador", cd: 420, rango: 100, dano: 27, golpes: 1, col: "#b9a6ff",
        desc: "Golpe de maza en zona justo delante de él (se ve un instante antes): daña, empuja un poco y DEBILITA al rival: hace un 25 % menos de daño durante 4 s.",
        usar(p, e, sk) {
          const a = apuntar(p, e, GAEL_Q_ADELANTE); grito(p, "🔨 MAZAZO!", sk.col); sfx("hit");
          const tz = telegrafo(a.tx, a.ty, GAEL_Q_R, GAEL_Q_AVISO, sk.col, () => {
            shk(4, 10); gaelMazazo(a.tx, a.ty, GAEL_Q_R); sfx("boom");
            for (let i = 0; i < 10; i++) addPt(a.tx, a.ty, i % 2 ? "#e0d4ff" : "#6a4fd0", (Math.random() - .5) * 6, (Math.random() - .5) * 6, 3.5, 26);
            const en = enemigoDe(p);
            if (areaDano(p, a.tx, a.ty, GAEL_Q_R, sk.dano)) {
              estado(en, "deb", GAEL_Q_DEBIL, GAEL_Q_DEBIL_T); addFl(en.cx, en.cy - 18, "💀 DEBILITADO", sk.col);
              empujar(en, Math.atan2(en.cy - p.cy, en.cx - p.cx), GAEL_Q_EMPUJE, 8);
            }
          }, p);
          if (!SIM) tz.dib = gaelMarcaDib;
        } },

      { e: "⛓️", n: "Espinas de Hierro", cd: 720, rango: 0, dano: 0, golpes: 0, col: GAEL_COL,
        desc: "3 s: recibe un 15 % menos de daño y DEVUELVE el 45 % del daño directo que recibe a quien lo golpea.",
        usar(p, e, sk) {
          grito(p, "⛓️ ESPINAS!", "#e0d4ff"); sfx("shield_on"); shk(2, 6);
          p.s.esp = GAEL_W_T; estado(p, "red", GAEL_W_RED, GAEL_W_T);
          gaelEspinas(p);
          for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; addPt(p.cx + Math.cos(an) * 18, p.cy + Math.sin(an) * 18, "#e0d4ff", Math.cos(an) * 2.2, Math.sin(an) * 2.2, 3, 22); }
        } },

      { e: "👑", n: "Círculo de Realidad", cd: 1620, rango: GAEL_E_RANGO, dano: 0, golpes: 0, col: GAEL_RUNA,
        desc: "Lo encierra con el rival (a menos de " + GAEL_E_RANGO + " px) en un círculo sellado de 5 s: nadie puede salir y nadie puede entrar (en Supervivencia quedan encerrados con él todos los que estén dentro). Dentro, Gael hace un 30 % más de daño y el rival va un 35 % más lento y hace un 25 % menos de daño. Si muere cualquiera de los dos, se acaba.",
        usar(p, e, sk) {
          if (e.dead || hidden(e, p) || dst(p, e) > sk.rango) { grito(p, "¡Lejos!", "#999"); return false; }   // no gasta el enfriamiento
          if (zonas.some(z => z.encierro)) return false;
          const R = GAEL_E_R, mx = (p.cx + e.cx) / 2, my = (p.cy + e.cy) / 2;
          let cx = clamp(mx, R + 44, CW - R - 44), cy = clamp(my, R + 44, CH - R - 44);          // que el círculo quepa en el mapa…
          for (let k = 0; k < 12 && (Math.hypot(p.cx - cx, p.cy - cy) > R - 22 || Math.hypot(e.cx - cx, e.cy - cy) > R - 22); k++) { cx += (mx - cx) * .4; cy += (my - cy) * .4; }   // …sin dejar a ninguno de los dos fuera
          grito(p, "👑 CÍRCULO DE REALIDAD!", sk.col); sfx("boom"); shk(7, 18);
          gaelCierre(cx, cy, R);
          p.s.realm = GAEL_E_T;
          const presos = [p, e];                                         // Gael, su rival y (en Supervivencia) todo el que esté dentro del círculo
          for (const x of enemigosDe(p)) if (x !== e && !x.dead && Math.hypot(x.cx - cx, x.cy - cy) <= R - 10) presos.push(x);
          zona({ x: cx, y: cy, r: R, t: GAEL_E_T, cada: 1, dueno: p, encierro: { r: R }, presos, dib: gaelDibRealidad,
            alTick(z) {
              const rivales = z.presos.filter(q => q !== p && !q.dead);
              if (p.dead || !rivales.length) { z.t = Math.min(z.t, 1); return; }   // se acaba si muere Gael o ya no queda nadie con él
              p.s.realm = z.t;
              if (MUNDO && MUNDO.sv) for (const o of HORDA) {            // SELLADO: los que no estaban dentro no pueden estar dentro (los expulsa del círculo)
                if (o.dead || z.presos.includes(o)) continue;
                const d = Math.hypot(o.cx - z.x, o.cy - z.y), lim = R + 8; if (d >= lim) continue;
                const u = d > .5 ? [(o.cx - z.x) / d, (o.cy - z.y) / d] : [1, 0], st = Math.min(14, lim - d);
                if (!hitW(o.x + u[0] * st, o.y + u[1] * st, CS, CS)) { o.x += u[0] * st; o.y += u[1] * st; }
                else if (!hitW(o.x + u[0] * st, o.y, CS, CS)) o.x += u[0] * st;
                else if (!hitW(o.x, o.y + u[1] * st, CS, CS)) o.y += u[1] * st;
              }
              for (const q of [p, ...rivales]) {                         // si algo los saca del círculo (teletransportes, empujes), vuelven a entrar
                const d = Math.hypot(q.cx - z.x, q.cy - z.y), lim = R - 16;
                if (d > lim) {
                  const f = (d - lim) / d, dx = (q.cx - z.x) * f, dy = (q.cy - z.y) * f;
                  if (!hitW(q.x - dx, q.y - dy, CS, CS)) { q.x -= dx; q.y -= dy; }               // los vuelve a meter (si no hay un muro en medio)
                  else if (!hitW(q.x - dx, q.y, CS, CS)) q.x -= dx;
                  else if (!hitW(q.x, q.y - dy, CS, CS)) q.y -= dy;
                }
              }
              estado(p, "dmg", GAEL_E_DANO, 6); for (const q of rivales) { estado(q, "slow", GAEL_E_LENTO, 6); estado(q, "deb", GAEL_E_DEBIL, 6); }
              if (z.t % 24 === 0) { const an = Math.random() * 6.283; addPt(z.x + Math.cos(an) * (R - 6), z.y + Math.sin(an) * (R - 6), "#e0d4ff", -Math.cos(an) * 1.2, -Math.sin(an) * 1.2, 2.4, 30); }
            },
            alFin(z) { p.s.realm = 0; if (!p.dead) { gaelRotura(z.x, z.y, R); sfx("respawn"); } } });
        } },
    ],

    dibujo: {
      ojo: "#d6c8ff",
      suelo(c, p) {                                   // aura sombría (apenas se nota; se enciende cuando hay rival dentro)
        if (p.dead) return;
        const dentro = enemigosDe(p).some(e => !e.dead && dst(p, e) <= GAEL_AURA_R), t = frame;
        const g = c.createRadialGradient(p.cx, p.cy, 10, p.cx, p.cy, GAEL_AURA_R);
        g.addColorStop(0, "rgba(70,48,140,0)"); g.addColorStop(.8, "rgba(70,48,140," + (dentro ? .2 : .1) + ")"); g.addColorStop(1, "rgba(120,90,220," + (dentro ? .4 : .2) + ")");
        c.fillStyle = g; c.beginPath(); c.arc(p.cx, p.cy, GAEL_AURA_R, 0, 6.283); c.fill();
        c.strokeStyle = "rgba(190,170,255," + (dentro ? .55 : .25) + ")"; c.lineWidth = 1.3; c.setLineDash([5, 8]); c.lineDashOffset = -t * .35; c.beginPath(); c.arc(p.cx, p.cy, GAEL_AURA_R - 1, 0, 6.283); c.stroke(); c.setLineDash([]);
      },
      aura(c, p, x, y, s) {                           // espinas: pinchos de hierro alrededor
        if (!(p.s.esp > 0)) return;
        const cx = x + s / 2, cy = y + s / 2, q = Math.min(1, p.s.esp / 20, (GAEL_W_T - p.s.esp) / 10 + .2);
        c.save(); c.globalAlpha = q; c.fillStyle = "#c9d3e6"; c.strokeStyle = "#e0d4ff"; c.lineWidth = 1; c.shadowColor = "#e0d4ff"; c.shadowBlur = 8;
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + frame * .01, r0 = s / 2 + 3, r1 = s / 2 + 11 + (i % 2) * 3; c.beginPath(); c.moveTo(cx + Math.cos(a - .12) * r0, cy + Math.sin(a - .12) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a + .12) * r0, cy + Math.sin(a + .12) * r0); c.closePath(); c.fill(); c.stroke(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) {                       // corona de hierro
        c.save(); c.fillStyle = "#5a6784"; c.strokeStyle = "#cdd6ea"; c.lineWidth = 1; c.shadowColor = "#b9a6ff"; c.shadowBlur = 5;
        c.beginPath(); c.moveTo(-8, -9); c.lineTo(-8, -15); c.lineTo(-4, -11); c.lineTo(0, -17); c.lineTo(4, -11); c.lineTo(8, -15); c.lineTo(8, -9); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#b9a6ff"; c.beginPath(); c.arc(0, -11, 1.6, 0, 6.283); c.fill(); c.restore();
      },
      extra(c, p, x, y, s) {                          // maza de hierro negro a un costado
        const f = p.facing > 0 ? 1 : -1, golpe = p.atkT > 28 ? (p.atkT - 28) / 16 : 0;   // se levanta justo tras golpear
        c.save(); c.translate(f * 15, 6); c.rotate(f * (-.5 - golpe * .9));
        c.strokeStyle = "#3c4258"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -14); c.stroke();
        c.fillStyle = "#6b7694"; c.shadowColor = "#b9a6ff"; c.shadowBlur = 6; c.beginPath(); c.arc(0, -16, 5.5, 0, 6.283); c.fill();
        c.fillStyle = "#cdd6ea"; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.beginPath(); c.moveTo(Math.cos(a - .3) * 5, -16 + Math.sin(a - .3) * 5); c.lineTo(Math.cos(a) * 9, -16 + Math.sin(a) * 9); c.lineTo(Math.cos(a + .3) * 5, -16 + Math.sin(a + .3) * 5); c.fill(); }
        c.restore();
      },
    },
  },
});
