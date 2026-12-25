// ═══════════════════════════════════════════════════════
//  ISKANDER · tanque · alcance medio · el Mago de Feria (el Inmortal)
//  css asociado: css/personajes/iskander.css
//
//  Dicen que murió en la Muralla del Norte… y que la muerte, harta de verlo volver, lo dejó en paz. Ahora recorre las ferias con su
//  sombrero de copa, su varita y su sonrisa: nadie lo ha visto caer del todo. Es el mago de feria que no se acaba el espectáculo.
//
//  Pasiva (ataque normal): "Varita de Feria". Chispas mágicas de alcance medio. Además, si recibe un golpe MORTAL y la Furia Inmortal
//      está lista, no muere: la Furia se activa sola (con la fuerza máxima).
//  Q  Marca del Mago      lanza una carta con la varita. Si acierta: daño leve y el rival queda MARCADO 5 s (recibe +12 % de daño).
//                         Si el marcado se ALEJA o está MUY LEJOS (280 px o más), la varita lanza un hechizo sobre él: mucho daño
//                         (más cuanto más lejos esté). Si no se aleja, la marca se apaga sola.
//  W  Sombrero sin Fondo  si el rival está CERCA, lo guarda en el sombrero 1,8 s (no se le puede atacar y él no puede hacer nada; tú
//                         puedes moverte, lanzar habilidades o pegarle a la base) y luego lo ESCUPE hacia delante con un daño mínimo.
//  E  Furia Inmortal      FRENESÍ: no puede morir mientras dura, recibe menos daño (más cuanta menos vida tenga), va más rápido, no lo
//                         controlan y su varita se vuelve un LÁTIGO de alcance medio que barre de un lado al otro. Cuanto MÁS DAÑO
//                         RECIBE durante el frenesí, MÁS DAÑO hace el látigo. Al terminar queda con un mínimo de vida (12 %).
//
//  Solo el ataque normal (varita o látigo) daña la base. Las habilidades NO.
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const ISK_COL   = "#b86bff";     // violeta mágico
const ISK_ORO   = "#ffd24a";
const ISK_ROJO  = "#ff4f6d";
const ISK_CIAN  = "#6be6ff";
const ISK_OSC   = "#2a1b3d";     // frac
const ISK_CONF  = ["#ff4f6d", "#ffd24a", "#6be6ff", "#b86bff", "#7dff9a"];

const ISK_ATQ_R       = 225;      // alcance de la varita y del látigo
const ISK_CD          = 40;       // varita: 0,67 s entre disparos
const ISK_ATQ_DANO    = 11;

const ISK_Q_RANGO     = 430;
const ISK_Q_DANO      = 12;       // la carta, al acertar
const ISK_Q_T         = 300;      // la marca dura 5 s
const ISK_Q_RED       = 1.12;     // el marcado recibe +12 % de daño
const ISK_Q_LEJOS     = 280;      // desde esta distancia (px) a Iskander, el hechizo se dispara
const ISK_Q_TOPE      = 560;      // a esta distancia el hechizo llega a su daño máximo
const ISK_Q_BOOM      = 60;       // daño del hechizo a 280 px…
const ISK_Q_BOOM_MAX  = 1.5;      // …y ×1,5 a 560 px o más

const ISK_W_R         = 105;      // el rival debe estar a esta distancia (px)
const ISK_W_T         = 108;      // lo guarda 1,8 s
const ISK_W_DANO      = 10;       // daño mínimo al escupirlo
const ISK_W_ESCUPE    = 140;      // lo escupe tantos px hacia delante

const ISK_E_T         = 330;      // frenesí: 5,5 s (+2,5 s más si lo lanza con la vida a cero)
const ISK_E_EXTRA     = 150;
const ISK_E_RED       = 0.72;     // recibe un 28 % menos de daño (hasta un 45 % menos con la vida a cero)
const ISK_E_RED_MAS   = 0.17;
const ISK_E_VEL       = 1.20;     // +20 % de velocidad (+32 % con la vida a cero)
const ISK_E_VEL_MAS   = 0.12;
const ISK_E_PISO      = 0.12;     // al acabar, vida mínima: 12 %
const ISK_LAT_DANO    = 9;        // látigo: daño base por golpe…
const ISK_LAT_CD      = 30;       // …medio segundo entre golpes
const ISK_E_ACUM      = 0.18;     // …+0,12 por cada punto de daño recibido durante el frenesí
const ISK_E_ARCO      = 0.6;      // los demás rivales del arco reciben el 60 % (Supervivencia)

// ── visuales: cartas, confeti, estrellas, sombrero y látigo (solo dibujo: nada de esto decide daño ni tiempos) ──
function iskH(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // ruido determinista 0..1
function iskFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: ISK_COL, t: "iskFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
function iskEstrella(c, x, y, r, rot, col, a) {         // estrella de 5 puntas
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 6; c.beginPath();
  for (let i = 0; i < 10; i++) { const an = -1.5708 + i * .6283, rr = i % 2 ? r * .45 : r; i ? c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : c.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  c.closePath(); c.fill(); c.restore();
}
function iskBrillo(c, x, y, r, a, col) {               // destello de 4 puntas
  c.save(); c.globalAlpha = a; c.fillStyle = col || "#fff"; c.shadowColor = ISK_COL; c.shadowBlur = 8; c.translate(x, y); c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r * .12, -r * .12, r, 0); c.quadraticCurveTo(r * .12, r * .12, 0, r); c.quadraticCurveTo(-r * .12, r * .12, -r, 0); c.quadraticCurveTo(-r * .12, -r * .12, 0, -r); c.fill(); c.restore();
}
function iskConfeti(c, x, y, R, k, a, n, sem) {          // confeti que sale despedido y cae
  const e = 1 - Math.pow(1 - Math.min(1, k * 1.4), 2);
  for (let i = 0; i < n; i++) {
    const an = i / n * 6.283 + iskH(i + sem) * .8, r = R * e * (.45 + .55 * iskH(i + sem + 7)), px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * .8 + k * k * 22;
    c.save(); c.translate(px, py); c.rotate(k * 9 + i); c.globalAlpha = a; c.fillStyle = ISK_CONF[i % 5]; c.fillRect(-2.4, -1.2, 4.8, 2.4); c.restore();
  }
}
function iskCarta(c, x, y, rot, sc, palo, a) {           // carta de baraja con su palo
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = a;
  c.fillStyle = "#fff8ea"; c.strokeStyle = ISK_OSC; c.lineWidth = 1.2; c.beginPath(); c.roundRect(-6, -8.5, 12, 17, 2); c.fill(); c.stroke();
  c.fillStyle = palo === 1 || palo === 2 ? "#e0334f" : ISK_OSC; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 10px sans-serif"; c.fillText(["♠", "♥", "♦", "♣"][palo & 3], 0, 1);
  c.font = "bold 4px sans-serif"; c.fillText("A", -3.6, -6); c.fillText("A", 3.6, 6); c.restore();
}
// lengua de llama con la base en (x,y) y la punta arriba; `ph` la hace ondular
function iskLlama(c, x, y, w, h, ph, col, a) {
  const sw = Math.sin(ph) * w * .5;
  c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y);
  c.quadraticCurveTo(x - w * .9 + sw * .3, y - h * .55, x + sw, y - h); c.quadraticCurveTo(x + w * .9 + sw * .3, y - h * .5, x + w, y); c.closePath(); c.fill();
}
// Q: pase de varita — destellos que dibujan un arco hacia donde sale la carta
function iskVarita(p, ang) {
  iskFx(p.cx, p.cy, 16, (c, k, a) => {
    const x = p.cx, y = p.cy - 2;
    for (let j = 0; j < 9; j++) { const an = ang - 1.0 + (1.0 * Math.min(1, k * 2.2)) - j * .1, r = 20 + 3 * Math.sin(j + k * 8); iskBrillo(c, x + Math.cos(an) * r, y + Math.sin(an) * r, 4.2 * (1 - j / 10), a * (1 - j / 9), j % 2 ? ISK_ORO : "#fff"); }
    iskEstrella(c, x + Math.cos(ang) * 24, y + Math.sin(ang) * 24, 7 * (1 - k * .5), k * 6, ISK_ORO, a);
  });
}
// al marcar: una carta cae sobre el rival y se estampa
function iskMarcaFx(en) {
  iskFx(en.cx, en.cy, 34, (c, k, a) => {
    const x = en.cx, y = en.cy, e = Math.min(1, k / .3), y0 = y - 52 + 28 * e * e, sc = 2.4 - 1.4 * e;
    if (k < .3) iskCarta(c, x, y0, (1 - e) * 1.4, sc, 0, 1);
    else {
      const q = (k - .3) / .7;
      c.save(); c.globalAlpha = a * 1.2; c.strokeStyle = ISK_ORO; c.lineWidth = 2.4; c.shadowColor = ISK_COL; c.shadowBlur = 10; c.beginPath(); c.arc(x, y, 8 + 26 * q, 0, 6.283); c.stroke(); c.restore();
      iskConfeti(c, x, y - 10, 36, q, a, 12, 3); iskCarta(c, x, y - 28 - 4 * q, 0, 1.1 - .2 * q, 0, a * 1.3);
    }
  });
}
// el hechizo lejano: un rayo de tres hilos de colores sale de la varita y estalla en una lluvia de estrellas
function iskHechizo(p, en) {
  const x0 = p.cx, y0 = p.cy - 4, x1 = en.cx, y1 = en.cy;
  iskFx(x0, y0, 26, (c, k, a) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, head = Math.min(1, k / .22);
    c.save(); c.lineCap = "round"; c.shadowBlur = 8;
    [ISK_ROJO, ISK_ORO, ISK_CIAN].forEach((col, j) => {
      c.strokeStyle = col; c.shadowColor = col; c.lineWidth = 3 * (1 - k * .6); c.globalAlpha = Math.min(1, a * 1.6); c.beginPath();
      for (let i = 0; i <= 24; i++) { const u = i / 24 * head, w = Math.sin(u * 26 - k * 24 + j * 2.1) * 9 * (1 - k) * Math.sin(Math.min(1, u * 3) * 1.57); const px = x0 + dx * u + nx * w, py = y0 + dy * u + ny * w; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    });
    c.shadowBlur = 0; c.strokeStyle = "#fff"; c.lineWidth = 2.2 * (1 - k * .5); c.globalAlpha = a; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * head, y0 + dy * head); c.stroke();
    for (let i = 0; i < 6; i++) { const u = ((k * 1.8 + i / 6) % 1) * head; iskEstrella(c, x0 + dx * u, y0 + dy * u, 4.4, k * 10 + i, ISK_CONF[i % 5], a); }
    if (k > .18) { const q = (k - .18) / .82; iskBrillo(c, x1, y1, 30 * (1 - q * .5), a * 1.2, "#fff"); iskConfeti(c, x1, y1, 50, q, a * 1.3, 14, 9);
      c.globalAlpha = a; c.strokeStyle = ISK_ORO; c.lineWidth = 3; c.shadowColor = ISK_COL; c.shadowBlur = 10; c.beginPath(); c.arc(x1, y1, 6 + 40 * q, 0, 6.283); c.stroke(); }
    c.restore();
  });
}
function iskPof(en) {          // la marca se apaga: una nubecita y un "?"
  iskFx(en.cx, en.cy, 22, (c, k, a) => {
    c.save(); c.fillStyle = "#cfc3e0";
    for (let i = 0; i < 5; i++) { const an = i / 5 * 6.283; c.globalAlpha = a * .6; c.beginPath(); c.arc(en.cx + Math.cos(an) * (6 + 10 * k), en.cy - 20 + Math.sin(an) * (4 + 6 * k) - 8 * k, 4 + 3 * k, 0, 6.283); c.fill(); }
    c.globalAlpha = a; c.fillStyle = "#fff"; c.strokeStyle = ISK_OSC; c.lineWidth = 1.2; c.font = "bold 13px Nunito,sans-serif"; c.textAlign = "center"; c.strokeText("?", en.cx, en.cy - 30 - 8 * k); c.fillText("?", en.cx, en.cy - 30 - 8 * k); c.restore();
  });
}
// W: el rival sale en espiral hacia la copa del sombrero
function iskTragar(p, ex, ey) {
  iskFx(ex, ey, 30, (c, k, a) => {
    const tx = p.cx, ty = p.cy - 28, e = k * k * (3 - 2 * k);
    c.save();
    for (let i = 0; i < 14; i++) {
      const u = Math.min(1, e * 1.25 + i * .012 - i / 14 * .25); if (u <= 0) continue;
      const an = i / 14 * 6.283 + u * 9, rr = (1 - u) * (26 + 8 * iskH(i)), px = ex + (tx - ex) * u + Math.cos(an) * rr, py = ey + (ty - ey) * u + Math.sin(an) * rr * .7 - Math.sin(u * 3.14) * 14;
      c.globalAlpha = Math.min(1, (1 - u) * 2.6) * .95; c.fillStyle = i % 3 ? ISK_COL : ISK_ORO; c.shadowColor = ISK_COL; c.shadowBlur = 6; c.beginPath(); c.arc(px, py, 3.2 * (1 - u * .6), 0, 6.283); c.fill();
    }
    c.shadowBlur = 0; c.strokeStyle = ISK_COL; c.lineWidth = 3; c.globalAlpha = a; c.beginPath(); c.ellipse(ex, ey + 8, 34 * (1 - e), 12 * (1 - e), 0, 0, 6.283); c.stroke();
    c.strokeStyle = ISK_ORO; c.lineWidth = 2; c.beginPath(); c.ellipse(tx, ty + 2, 11 + 6 * Math.sin(k * 14), 4, 0, 0, 6.283); c.stroke();
    if (k > .7) iskBrillo(c, tx, ty, 14 * (k - .7) * 3, (1 - k) * 3, "#fff");
    c.restore();
  });
}
// ¡TA-DÁ!: el sombrero se levanta, sale confeti y dos serpentinas apuntan hacia donde sale el rival
function iskTada(p, ang) {
  iskFx(p.cx, p.cy, 34, (c, k, a) => {
    const x = p.cx, y = p.cy - 28;
    iskConfeti(c, x, y, 62, k, a * 1.3, 22, 21);
    c.save(); c.lineCap = "round"; c.lineWidth = 3;
    for (let j = -1; j <= 1; j += 2) { c.strokeStyle = j < 0 ? ISK_ROJO : ISK_CIAN; c.globalAlpha = a * 1.2; c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14 * Math.min(1, k * 2.4), an = ang + j * .45 * (1 - u), r = 8 + 74 * u, px = x + Math.cos(an) * r + Math.sin(u * 14 + j) * 3, py = y + Math.sin(an) * r * .75 + Math.cos(u * 12) * 3 + u * u * 16; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    c.restore();
    iskEstrella(c, x, y - 6 - 18 * k, 12 * (1 - k * .4), k * 4, ISK_ORO, a * 1.3);
  });
}
// E: el frenesí estalla — llamas rojas y doradas, anillo, un restallido de látigo
function iskFrenesiFx(p) {
  iskFx(p.cx, p.cy, 46, (c, k, a) => {
    const x = p.cx, y = p.cy, e = 1 - Math.pow(1 - Math.min(1, k * 1.7), 3);
    c.save(); c.lineWidth = 4 * a + 1; c.strokeStyle = "#fff"; c.shadowColor = ISK_ROJO; c.shadowBlur = 14; c.globalAlpha = a; c.beginPath(); c.ellipse(x, y + 10, 16 + 66 * e, 8 + 33 * e, 0, 0, 6.283); c.stroke();
    c.strokeStyle = ISK_ORO; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x, y + 10, 10 + 44 * e, 5 + 22 * e, 0, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, rr = 18 + 46 * e * (.6 + .4 * iskH(i)); iskLlama(c, x + Math.cos(an) * rr, y + 10 + Math.sin(an) * rr * .5 - 2, 4, 14 + 16 * iskH(i + 4) - 8 * k, k * 12 + i, i % 2 ? ISK_ROJO : ISK_ORO, a * .9); }
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + .2, r0 = 14 + 40 * e, r1 = r0 + 10 + 14 * iskH(i + 2); c.globalAlpha = a; c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    if (k < .35) iskBrillo(c, x, y - 4, 44 * (1 - k * 2.8), 1, "#fff");
    c.restore();
  });
}
function iskFrenesiFin(p) {      // el frenesí se apaga: humo y confeti que cae
  iskFx(p.cx, p.cy, 30, (c, k, a) => {
    c.save(); c.fillStyle = "#cfc3e0";
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283; c.globalAlpha = a * .5; c.beginPath(); c.arc(p.cx + Math.cos(an) * (8 + 18 * k), p.cy + Math.sin(an) * (6 + 12 * k) - 12 * k, 6 + 6 * k, 0, 6.283); c.fill(); }
    iskConfeti(c, p.cx, p.cy - 10, 30, k, a * 1.2, 10, 33); c.restore();
  });
}
// látigo: llega desde un lado, barre en arco hasta el blanco y la punta restalla (el siguiente golpe llega desde el lado contrario)
function iskLatigo(p, ang, lado, dist) {
  iskFx(p.cx, p.cy, 14, (c, k, a) => {
    const sw = Math.min(1, k / .55), span = 1.35, L = clamp(dist || ISK_ATQ_R * .85, 70, ISK_ATQ_R), N = 18, f = p.facing > 0 ? 1 : -1;
    const e = 1 - (1 - sw) * (1 - sw), aMano = ang - lado * span * (1 - e), x0 = p.cx + f * 9, y0 = p.cy - 1, rez = sw < 1 ? 1 : Math.max(0, 1 - (k - .55) * 4);
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    c.globalAlpha = a * .5; c.strokeStyle = ISK_ROJO; c.lineWidth = 7; c.shadowColor = ISK_ORO; c.shadowBlur = 10; c.beginPath(); c.arc(x0, y0, L * .8, ang - lado * span, ang - lado * span * (1 - e), lado < 0); c.stroke();   // el barrido deja un arco de luz
    c.shadowBlur = 0;
    const pts = [[x0, y0]]; let px = x0, py = y0;
    for (let i = 1; i <= N; i++) { const u = i / N, an = aMano - lado * (u * u * .95 + u * .2) * rez, seg = L / N; px += Math.cos(an) * seg; py += Math.sin(an) * seg; pts.push([px, py]); }
    const capas = [["#3a1c14", 6.2, 0], [ISK_ROJO, 4.4, 9], ["#ffe2a0", 1.5, 0]];
    for (const [col, w, sb] of capas) {
      c.strokeStyle = col; c.shadowColor = ISK_ROJO; c.shadowBlur = sb; c.globalAlpha = Math.min(1, a * 1.8);
      for (let i = 1; i <= N; i++) { c.lineWidth = w * (1 - i / N * .62); c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
    }
    const tx = pts[N][0], ty = pts[N][1];
    if (sw >= 1) { const q = (k - .55) / .45; iskBrillo(c, tx, ty, 18 * (1 - q * .5), a * 1.8, "#fff"); c.globalAlpha = a * 1.4; c.strokeStyle = ISK_ORO; c.lineWidth = 2.4; c.beginPath(); c.arc(tx, ty, 4 + 16 * q, 0, 6.283); c.stroke(); }
    c.restore();
  });
}
function iskChispazo(x, y, ang) {   // la chispa de la varita da en el blanco: confeti y estrellitas
  iskFx(x, y, 16, (c, k, a) => {
    iskBrillo(c, x, y, 11 * (1 - k * .5), a, "#fff"); iskConfeti(c, x, y, 26, k, a * 1.3, 8, Math.floor(x));
    for (let i = 0; i < 3; i++) { const an = ang + Math.PI + (i - 1) * .7, r = 6 + 14 * k; iskEstrella(c, x + Math.cos(an) * r, y + Math.sin(an) * r, 3.4, k * 8 + i, ISK_CONF[(i + 1) % 5], a); }
  });
}
function iskDestello(p, ang) {      // al disparar la varita: una estrellita en la punta
  iskFx(p.cx, p.cy, 9, (c, k, a) => { iskBrillo(c, p.cx + Math.cos(ang) * 22, p.cy - 4 + Math.sin(ang) * 20, 9 * (1 - k * .5), a, ISK_ORO); });
}

// ── lógica ──
// la marca: la varita dispara el hechizo si el marcado está lejos
function iskDetona(p, en) {
  const d = dst(p, en), k = clamp((d - ISK_Q_LEJOS) / (ISK_Q_TOPE - ISK_Q_LEJOS), 0, 1), dano = ISK_Q_BOOM * (1 + (ISK_Q_BOOM_MAX - 1) * k);
  grito(p, "✨ ¡HECHIZO!", ISK_ORO); sfx("boom"); shk(3, 7);
  iskHechizo(p, en);
  dmgP(en, dano, p);
}
// soltar al rival del sombrero (con la escupida o sin ella, p. ej. si Iskander muere)
function iskSuelta(p, escupe) {
  const s = p.s, h = s && s.hat; if (!h) return; s.hat = null;
  const en = h.en; en.guardado = false; en.liquido = 0; en.stun = 0;
  if (en.dead) return;
  en.x = p.x; en.y = p.y;
  if (!escupe) return;
  const ang = p.facing > 0 ? 0 : Math.PI;
  grito(p, "🎩 ¡TA-DÁ!", ISK_ORO); sfx("buff"); shk(3, 8); iskTada(p, ang);
  dmgP(en, ISK_W_DANO, p);
  empujar(en, ang, ISK_W_ESCUPE, 14); aturdir(en, 22); estado(en, "slow", .75, 50);
}
function iskFrenesi(p, f, auto) {
  const s = p.s, dur = Math.round(ISK_E_T + ISK_E_EXTRA * f);
  s.fren = s.frenT = dur; s.acum = 0; s.lado = 1;
  estado(p, "vel", ISK_E_VEL + ISK_E_VEL_MAS * f, dur); estado(p, "red", ISK_E_RED - ISK_E_RED_MAS * f, dur);
  p.A = { tipo: "melee", alcance: ISK_ATQ_R, cd: ISK_LAT_CD, dano: ISK_LAT_DANO, sfx: "hit" };
  p.atkT = 0; p.stun = 0; p.rooted = 0; p.levit = null;
  grito(p, auto ? "☥ ¡NO CAERÁ!" : "🔥 ¡FRENESÍ!", ISK_ROJO); sfx("frenzy"); shk(7, 16); iskFrenesiFx(p);
}
function iskTermina(p) {
  const s = p.s; s.fren = 0; p.A = p.def.arena.ataque; p.atkT = Math.max(p.atkT, 12);
  const piso = Math.ceil(p.maxHp * ISK_E_PISO); if (!p.dead && p.hp < piso) p.hp = piso;
  grito(p, "🎩 Se acabó el show", ISK_COL); iskFrenesiFin(p);
}
// el látigo golpea al rival principal (daño según lo recibido) y, en arco, a otros cercanos (Supervivencia)
function iskLatigazo(p, e, d) {
  const s = p.s; if (!s) return;
  const base = ISK_LAT_DANO + s.acum * ISK_E_ACUM, a0 = Math.atan2(e.cy - p.cy, e.cx - p.cx);
  iskLatigo(p, a0, s.lado, Math.hypot(e.cx - p.cx, e.cy - p.cy));
  if (!SIM) for (let i = 0; i < 3; i++) addPt(e.cx, e.cy, i % 2 ? ISK_ROJO : ISK_ORO, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 2.4, 16);
  for (const x of enemigosDe(p)) {
    if (x === e || x.dead || x.guardado) continue;
    const dx = x.cx - p.cx, dy = x.cy - p.cy; if (Math.hypot(dx, dy) > ISK_ATQ_R + CS * .4) continue;
    let da = Math.abs(Math.atan2(dy, dx) - a0); if (da > Math.PI) da = 6.283 - da; if (da > 1.0) continue;
    dmgP(x, base * ISK_E_ARCO, p);
  }
}

registrarPersonaje("iskander", {
  nombre:    "Iskander",
  categoria: "tanque",
  alcance:   "medio",
  color:     ISK_COL,
  icono:     "🎩",
  imagen:    "imagenes/iskander.png",
  lore:      "El Mago de Feria que no se acaba. Dicen que murió en la Muralla del Norte y que la muerte, harta de verlo volver, dejó de insistir. Ahora recorre las ferias con su sombrero de copa y su varita: marca al que huye, guarda al que se acerca demasiado y, cuando todo parece perdido, el espectáculo apenas empieza.",

  stats: { vida: 92, resistencia: 85, ataque: 66, magia: 74 },

  arena: {
    hp: 250, spd: 2.8, hat: ISK_OSC, body: "#3b2a55",
    pills: [{ t: "Tanque", c: "#6a7d9a" }, { t: "Mago de feria", c: "#b86bff" }, { t: "Medio alcance", c: "#6be6ff" }],
    pasiva: "Varita de Feria: chispas mágicas de medio alcance. Si recibe un golpe mortal y la Furia Inmortal está lista, no muere: la Furia se activa sola con la fuerza máxima.",

    ataque: {
      tipo: "rango", alcance: ISK_ATQ_R, cd: ISK_CD, dano: ISK_ATQ_DANO, vel: 12, r: 5, col: ISK_COL, proy: "chispa", sfx: "zap",
      alGolpear(pr, en) { iskChispazo(pr.x, pr.y, Math.atan2(pr.vy, pr.vx)); },
      alDisparar(p, e, pr) { iskDestello(p, pr.ang); },
    },

    iniciar(p) { p.s = { mk: null, hat: null, fren: 0, frenT: 1, acum: 0, lado: 1 }; p.A = p.def.arena.ataque; },
    // Frenesí: el látigo hace más daño cuanto más daño recibió (el daño base y el de la base van aparte, en el ataque normal)
    ataqueEspecial(p, e, A0) {
      const s = p.s; if (!s || !(s.fren > 0)) return null;
      return { tipo: "melee", alcance: ISK_ATQ_R, cd: ISK_LAT_CD, dano: ISK_LAT_DANO + s.acum * ISK_E_ACUM, sfx: "hit", alGolpear: iskLatigazo };
    },
    alAtacar(p, e, A, obj) {            // el látigo también restalla cuando va contra la base
      const s = p.s; if (!s || !(s.fren > 0)) return;
      if (obj === "base") { const b = estructuraCerca(p, ISK_ATQ_R); if (b) { const bx = b.x + (b.w || BW) / 2, by = b.y + (b.h || BH) / 2; iskLatigo(p, Math.atan2(by - p.cy, bx - p.cx), s.lado, Math.hypot(bx - p.cx, by - p.cy)); } }
      s.lado = -s.lado;
    },
    alRecibir(p, src, dmg, o) { const s = p.s; if (s && s.fren > 0 && src) s.acum = Math.min(p.maxHp, s.acum + dmg * mult(p, "red")); },   // no cambia el daño: solo lo anota
    // Nunca muere si la Furia está activa o lista: el golpe mortal enciende el frenesí
    antesDeMorir(p, src) {
      const s = p.s; if (!s) return false;
      if (s.fren > 0) { p.hp = 1; if (frame % 40 === 0) grito(p, "☥ INMORTAL", ISK_ROJO); return true; }
      if (p.cd[2] <= 0) { p.hp = 1; p.cd[2] = p.skills[2].cd; p.invincible = Math.max(p.invincible, 30); iskFrenesi(p, 1, true); return true; }
      return false;
    },
    alMorir(p) { iskSuelta(p, false); if (p.s) { p.s.mk = null; p.s.fren = 0; } p.A = p.def.arena.ataque; },
    tick(p) {
      const s = p.s; if (p.dead || !s) return;
      if (s.hat) {                                                   // el rival sigue dentro del sombrero, pegado a él
        const h = s.hat, en = h.en;
        if (en.dead) { s.hat = null; en.guardado = false; }
        else { en.guardado = true; en.x = p.x; en.y = p.y; en.liquido = Math.max(en.liquido, 3); en.stun = Math.max(en.stun, 3); if (--h.t <= 0) iskSuelta(p, true); }
      }
      const mk = s.mk;
      if (mk) {                                                      // la marca: si el marcado se aleja demasiado, lanza el hechizo
        const en = mk.en;
        if (en.dead || en.guardado) s.mk = null;
        else if (--mk.t <= 0) { if (en.fx.red && en.fx.red.f === ISK_Q_RED) delete en.fx.red; iskPof(en); s.mk = null; }
        else if (dst(p, en) >= ISK_Q_LEJOS && !hidden(en, p)) { s.mk = null; if (en.fx.red && en.fx.red.f === ISK_Q_RED) delete en.fx.red; iskDetona(p, en); }
      }
      if (s.fren > 0) {                                              // frenesí: nada lo controla
        p.stun = 0; p.rooted = 0; p.levit = null; delete p.fx.slow;
        if (--s.fren <= 0) iskTermina(p);
      }
    },
    recurso(p) {
      const s = p.s; if (!s) return null;
      if (s.fren > 0) return { pct: s.fren / s.frenT, txt: "🔥 Frenesí " + (s.fren / 60).toFixed(1) + " s · látigo +" + Math.round(s.acum * ISK_E_ACUM), col: ISK_ROJO };
      if (s.hat) return { pct: s.hat.t / ISK_W_T, txt: "🎩 Guardado " + (s.hat.t / 60).toFixed(1) + " s", col: ISK_ORO };
      if (s.mk && !s.mk.en.dead) return { pct: s.mk.t / ISK_Q_T, txt: "🎯 Marca " + (s.mk.t / 60).toFixed(1) + " s" + (dst(p, s.mk.en) >= ISK_Q_LEJOS * .8 ? " · ¡lejos!" : ""), col: ISK_COL };
      return null;
    },

    skills: [
      { e: "🃏", n: "Marca del Mago", cd: 380, rango: ISK_Q_RANGO, dano: ISK_Q_BOOM, golpes: 1, col: ISK_COL,
        desc: "Lanza una carta con la varita (hasta " + ISK_Q_RANGO + " px). Si acierta: " + ISK_Q_DANO + " de daño y el rival queda MARCADO 5 s (recibe +12 % de daño). Si el marcado se aleja a " + ISK_Q_LEJOS + " px o más de ti, o ya está así de lejos, lanzas un HECHIZO sobre él: " + ISK_Q_BOOM + " de daño (hasta ×1,5 si está a " + ISK_Q_TOPE + " px o más). Si no se aleja, la marca se apaga.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          grito(p, "🃏 ¡MARCA!", sk.col); sfx("zap"); iskVarita(p, a.ang);
          proyectil(p, { ang: a.ang, vel: 17, rango: sk.rango, dano: ISK_Q_DANO, r: 9, col: ISK_COL, tipo: "carta",
            alGolpear(pr, en) {
              p.s.mk = { en, t: ISK_Q_T };
              estado(en, "red", ISK_Q_RED, ISK_Q_T);
              iskMarcaFx(en); grito(en, "🎯 MARCADO", ISK_COL); sfx("hit");
            } });
        } },

      { e: "🎩", n: "Sombrero sin Fondo", cd: 780, rango: ISK_W_R, dano: ISK_W_DANO, golpes: 1, col: ISK_ORO,
        desc: "Si el rival está CERCA (" + ISK_W_R + " px), se lo traga el sombrero 1,8 s: no puede hacer nada ni se le puede atacar, y tú sigues moviéndote, lanzando habilidades o pegándole a la base. Luego lo escupe hacia delante con " + ISK_W_DANO + " de daño y lo deja mareado un momento.",
        usar(p, e, sk) {
          const s = p.s; if (s.hat) return false;
          let t = null, md = 1e9;
          for (const x of enemigosDe(p)) {
            if (x.dead || x.guardado || x.liquido > 0 || hidden(x, p)) continue;
            const d = dst(p, x); if (d <= ISK_W_R + CS * .4 && d < md) { md = d; t = x; }
          }
          if (!t) { grito(p, "¡Muy lejos!", "#999"); return false; }                      // no gasta el enfriamiento
          iskTragar(p, t.cx, t.cy);
          t.imp = null; t.salto = null; t.jumping = false; t.levit = null; t.rooted = 0; t.dodging = false;
          t.guardado = true; t.liquido = 3; t.stun = 3; t.x = p.x; t.y = p.y;
          s.hat = { en: t, t: ISK_W_T };
          if (s.mk && s.mk.en === t) { delete t.fx.red; s.mk = null; }
          grito(p, "🎩 ¡ABRACADABRA!", sk.col); sfx("pull"); shk(3, 8);
        } },

      { e: "🔥", n: "Furia Inmortal", cd: 2100, rango: ISK_ATQ_R, dano: ISK_LAT_DANO, golpes: 1, col: ISK_ROJO, copiable: false,
        desc: "FRENESÍ 5,5 s (hasta 8 s con la vida a cero): no puedes morir, recibes un 28 % menos de daño (hasta 45 %), vas un 20 % más rápido (hasta 32 %), nada te controla y tu varita se vuelve un LÁTIGO de medio alcance que barre de lado a lado. Cuanto MÁS daño recibes durante el frenesí, MÁS daño hace el látigo. Al acabar quedas con el 12 % de vida como mínimo. Si recibes un golpe mortal y está lista, se activa sola.",
        usar(p, e, sk) {
          if (p.s.fren > 0) return false;
          iskFrenesi(p, 1 - clamp(p.hp / p.maxHp, 0, 1), false);
        } },
    ],

    dibujo: {
      ojo: "#ffffff",
      suelo(c, p) {                                   // frenesí: anillo de feria rojo y dorado con estrellas que giran; sombrero ocupado: aro violeta
        if (p.dead || !p.s) return;
        const s = p.s, t = frame;
        if (s.fren > 0) {
          const q = Math.min(1, s.fren / 30);
          c.save(); c.globalAlpha = .75 * q; c.strokeStyle = ISK_ROJO; c.shadowColor = ISK_ROJO; c.shadowBlur = 8; c.lineWidth = 2.4; c.setLineDash([7, 6]); c.lineDashOffset = -t * .8;
          c.beginPath(); c.ellipse(p.cx, p.cy + 10, 30, 14, 0, 0, 6.283); c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
          for (let i = 0; i < 5; i++) { const an = t * .06 + i * 1.2566; iskEstrella(c, p.cx + Math.cos(an) * 30, p.cy + 10 + Math.sin(an) * 14, 3.6, an * 2, i % 2 ? ISK_ORO : "#fff", .9 * q); }
          c.restore();
        } else if (s.hat) {
          c.save(); c.globalAlpha = .5; c.strokeStyle = ISK_COL; c.lineWidth = 2; c.setLineDash([4, 5]); c.lineDashOffset = t * .5; c.beginPath(); c.ellipse(p.cx, p.cy + 10, 26, 12, 0, 0, 6.283); c.stroke(); c.setLineDash([]); c.restore();
        }
      },
      aura(c, p, x, y, s) {                           // frenesí: llamas rojas y doradas; con la Furia lista, unas chispitas rubí
        if (p.dead || !p.s) return;
        const st = p.s, t = frame;
        if (st.fren > 0) {
          const f = clamp(st.acum / (p.maxHp * .6), 0, 1), n = 8 + Math.round(f * 6), cx = x + s / 2, cy = y + s / 2;
          c.save(); c.shadowColor = ISK_ROJO; c.shadowBlur = 8;
          for (let i = 0; i < n; i++) { const an = i / n * 6.283 + .3, fx = cx + Math.cos(an) * s * .5, fy = cy + Math.sin(an) * s * .55 + 3; iskLlama(c, fx, fy, 3 + f * 1.6, 8 + f * 10 + 3 * Math.sin(t * .27 + i * 2), t * .3 + i, i % 2 ? ISK_ROJO : ISK_ORO, .55 + .3 * f); }
          c.restore();
        }
      },
      sombrero(c, p, x, y, s) {                       // sombrero de copa: cinta dorada, carta en la cinta y una gema que se enciende con la Furia lista
        const st = p.s || {}, hold = !!st.hat, lista = p.cd[2] <= 0 && !(st.fren > 0), t = frame;
        c.save();
        if (hold) { c.translate(Math.sin(t * .9) * 1.1, 0); c.scale(1 + .05 * Math.sin(t * .4), 1 + .04 * Math.sin(t * .4)); }
        c.fillStyle = "#1c1030"; c.strokeStyle = ISK_COL; c.lineWidth = 1.1; c.shadowColor = ISK_COL; c.shadowBlur = hold ? 9 : 4;
        c.beginPath(); c.ellipse(0, -10, 12.5, 3.4, 0, 0, 6.283); c.fill(); c.stroke();                 // ala
        c.shadowBlur = 0; c.fillStyle = ISK_OSC; c.beginPath(); c.moveTo(-8, -10); c.lineTo(-7.2, -27); c.lineTo(7.2, -27); c.lineTo(8, -10); c.closePath(); c.fill(); c.stroke();   // copa
        c.fillStyle = hold ? "#0c0618" : "#34224d"; c.beginPath(); c.ellipse(0, -27, 7.2, 2.2, 0, 0, 6.283); c.fill(); c.stroke();      // boca de la copa
        c.fillStyle = ISK_ORO; c.fillRect(-7.9, -16.5, 15.8, 3.6);                                      // cinta
        c.fillStyle = "#fff8ea"; c.strokeStyle = ISK_OSC; c.lineWidth = .8; c.save(); c.translate(4.5, -15); c.rotate(.28); c.beginPath(); c.roundRect(-2.6, -4.6, 5.2, 7.6, 1); c.fill(); c.stroke(); c.fillStyle = "#e0334f"; c.font = "bold 5px sans-serif"; c.textAlign = "center"; c.fillText("♥", 0, .4); c.restore();   // carta
        c.save(); c.shadowColor = lista ? ISK_ROJO : "#000"; c.shadowBlur = lista ? 7 + 3 * Math.sin(t * .2) : 0; c.fillStyle = lista ? ISK_ROJO : "#6d4a55"; c.beginPath(); c.arc(-4.5, -14.7, 1.7, 0, 6.283); c.fill(); c.restore();   // gema
        if (hold) {                                     // dos ojitos asomando por la boca de la copa y una estrellita
          c.fillStyle = "#fff"; c.beginPath(); c.arc(-2.6, -27.4, 2.1, 0, 6.283); c.arc(2.6, -27.4, 2.1, 0, 6.283); c.fill();
          c.fillStyle = "#222"; const lk = Math.sin(t * .13) * .8; c.beginPath(); c.arc(-2.6 + lk, -27.2, 1, 0, 6.283); c.arc(2.6 + lk, -27.2, 1, 0, 6.283); c.fill();
          iskEstrella(c, 0, -33 - 2 * Math.sin(t * .2), 2.6, t * .1, ISK_ORO, .9);
        }
        c.restore();
      },
      extra(c, p, x, y, s) {                          // moño en el cuello y, en la mano, la varita… o el látigo si está en frenesí
        const st = p.s || {}, f = p.facing > 0 ? 1 : -1, t = frame, fren = st.fren > 0;
        c.save();
        c.fillStyle = ISK_ROJO; c.beginPath(); c.moveTo(0, 2.6); c.lineTo(-4.4, -.4); c.lineTo(-4.4, 5.6); c.closePath(); c.moveTo(0, 2.6); c.lineTo(4.4, -.4); c.lineTo(4.4, 5.6); c.closePath(); c.fill();   // moño
        c.fillStyle = ISK_ORO; c.beginPath(); c.arc(0, 2.6, 1.2, 0, 6.283); c.fill();
        c.translate(f * 12, 5);
        if (!fren) {
          const w = Math.sin(t * .1) * .06;
          c.rotate(-.9 * f + w); c.strokeStyle = "#21122f"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -15); c.stroke();
          c.strokeStyle = "#fff"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -15); c.stroke();
          iskEstrella(c, 0, -17, 3.4 + .5 * Math.sin(t * .3), t * .05, ISK_ORO, 1);
        } else {                                      // látigo: mango, rollo colgando y la punta que ondea; brilla más con la furia acumulada
          const fu = clamp(st.acum / (p.maxHp * .6), 0, 1);
          c.strokeStyle = "#3a1c14"; c.lineWidth = 2.6; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 1); c.lineTo(f * 5, -6); c.stroke();
          c.strokeStyle = ISK_ORO; c.lineWidth = 1; c.beginPath(); c.moveTo(f * .6, 0); c.lineTo(f * 1.4, -1.4); c.moveTo(f * 3.4, -3.8); c.lineTo(f * 4.2, -5); c.stroke();
          c.shadowColor = ISK_ROJO; c.shadowBlur = 4 + 8 * fu; c.strokeStyle = ISK_ROJO; c.lineWidth = 1.8;
          c.beginPath(); c.moveTo(f * 5, -6); c.bezierCurveTo(f * 14, -9 + Math.sin(t * .2) * 2, f * 15, 6, f * 8, 9 + Math.sin(t * .17)); c.stroke();
          c.beginPath(); c.moveTo(f * 8, 9); c.quadraticCurveTo(f * 3, 11, f * 4 + Math.sin(t * .3) * 2, 15); c.stroke();
        }
        c.restore();
      },
      mundo(c, p) {                                   // la marca: mira que gira sobre el marcado, hilo hasta Iskander y el círculo de los 280 px
        const s = p.s, mk = s && s.mk; if (!mk || p.dead) return;
        const en = mk.en; if (!en || en.dead || en.guardado) return;
        const d = dst(p, en), lejos = d >= ISK_Q_LEJOS * .8, t = frame * .05, q = clamp(mk.t / ISK_Q_T, 0, 1);
        c.save();
        c.globalAlpha = .2; c.strokeStyle = ISK_COL; c.lineWidth = 1.4; c.setLineDash([4, 8]); c.lineDashOffset = -frame * .3; c.beginPath(); c.arc(p.cx, p.cy, ISK_Q_LEJOS, 0, 6.283); c.stroke(); c.setLineDash([]);
        c.globalAlpha = lejos ? .8 : .35; c.strokeStyle = lejos ? ISK_ROJO : ISK_COL; c.lineWidth = lejos ? 2 : 1.2; c.setLineDash([3, 6]); c.lineDashOffset = -frame * (lejos ? 1.4 : .5); c.beginPath(); c.moveTo(p.cx, p.cy); c.lineTo(en.cx, en.cy); c.stroke(); c.setLineDash([]);
        c.globalAlpha = .95; c.strokeStyle = ISK_COL; c.shadowColor = ISK_COL; c.shadowBlur = 8; c.lineWidth = 2.2; c.beginPath(); c.arc(en.cx, en.cy, 22, -1.5708, -1.5708 + 6.283 * q); c.stroke();
        c.shadowBlur = 0; c.lineWidth = 1.4; c.strokeStyle = ISK_ORO; c.beginPath(); c.arc(en.cx, en.cy, 26, 0, 6.283); c.stroke();
        for (let i = 0; i < 4; i++) { const an = t + i * 1.5708; c.globalAlpha = 1; c.fillStyle = i === 1 || i === 2 ? "#ff6b86" : "#e8def8"; c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(["♠", "♥", "♦", "♣"][i], en.cx + Math.cos(an) * 26, en.cy + Math.sin(an) * 26 * .8); }
        c.globalAlpha = 1; c.strokeStyle = ISK_ORO; c.lineWidth = 1.4; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.beginPath(); c.moveTo(en.cx + dx * 9, en.cy + dy * 9); c.lineTo(en.cx + dx * 15, en.cy + dy * 15); c.stroke(); }
        c.restore();
      },
      proy: {
        chispa(c, pr) {                               // estrella con cola de confeti
          const a = Math.atan2(pr.vy, pr.vx), r = pr.r;
          c.save();
          for (let i = 1; i <= 6; i++) { const h = iskH(i * 7 + Math.floor(frame / 3)); c.globalAlpha = (1 - i / 7) * .85; c.fillStyle = ISK_CONF[(i + Math.floor(frame / 4)) % 5]; c.fillRect(pr.x - Math.cos(a) * i * 4 - 1.4 + Math.sin(a) * (h - .5) * 6, pr.y - Math.sin(a) * i * 4 - 1.4 - Math.cos(a) * (h - .5) * 6, 2.8, 2.8); }
          c.restore();
          iskEstrella(c, pr.x, pr.y, r + 3.4, frame * .22, ISK_COL, 1);
          iskEstrella(c, pr.x, pr.y, r * .9, frame * .22, "#fff", .95);
        },
        carta(c, pr) {                                // carta que gira lanzada, con un rastro de destellos
          const a = Math.atan2(pr.vy, pr.vx), r = pr.r;
          c.save();
          for (let i = 1; i <= 6; i++) { c.globalAlpha = (1 - i / 7) * .6; c.fillStyle = i % 2 ? ISK_ORO : ISK_COL; c.beginPath(); c.arc(pr.x - Math.cos(a) * i * 5 + (iskH(i + Math.floor(frame / 3)) - .5) * 5, pr.y - Math.sin(a) * i * 5 + (iskH(i + 4 + Math.floor(frame / 3)) - .5) * 5, 2.4 * (1 - i / 8), 0, 6.283); c.fill(); }
          c.restore();
          iskCarta(c, pr.x, pr.y, frame * .35, r / 9 * 1.25, 0, 1);
        },
      },
    },
  },
});
