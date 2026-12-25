// ═══════════════════════════════════════════════════════
//  PHILIPE · mago · alcance largo · el telequinético
//  css asociado: css/personajes/philipe.css
//
//  Pasiva (ataque normal, piedras lanzadas con la mente, 300 px): "Mente sobre Materia"
//      cada 4.º ataque contra el rival lanza una ROCA grande: el doble de daño y lo empuja un poco.
//  Q  Lluvia de Piedras   levanta tres piedras y las lanza en abanico hacia el rival.
//  W  Levitar             flota 1,5 s: los proyectiles lo atraviesan, +35 % de velocidad y su siguiente ataque es una roca.
//  E  Colapso Telequinético  marca una zona; un instante después LEVANTA a TODOS los rivales que estén dentro, los deja
//                         inmovilizados en el aire ~1,1 s y los ESTRELLA contra el suelo: mucho daño y los ralentiza un poco.
//                         Mientras están en el aire Philipe les sigue pegando sin que puedan hacer nada.
//
//  Números a tocar: las constantes de aquí abajo.
// ═══════════════════════════════════════════════════════
const PHI_ROCA_CADA   = 4;      // cada cuántos ataques sale la roca
const PHI_ROCA_DMG    = 2;      // la roca hace ×2
const PHI_ROCA_EMPUJE = 46;     // px que empuja al rival
const PHI_Q_ANGULO    = 0.13;   // apertura del abanico (radianes)
const PHI_W_T         = 90;     // duración de Levitar (1,5 s)
const PHI_W_VEL       = 1.35;   // +35 % de velocidad
const PHI_E_R         = 105;    // radio de la zona del Colapso
const PHI_E_AVISO     = 30;     // frames de aviso antes de levantar (0,5 s)
const PHI_E_AIRE      = 66;     // frames que queda levantado e inmóvil (1,1 s)
const PHI_E_SLOW      = 0.7;    // después del golpe va al 70 % de velocidad…
const PHI_E_SLOW_T    = 120;    // …durante 2 s

const PHI_ROSA = "#ff62b4", PHI_ROSA_CL = "#ffb0e0", PHI_MORADO = "#7a2a9a";

// ── visuales: telequinesis (hilos de fuerza, dedos invisibles, runas, cráteres). Solo dibujo: sin cambios de juego ──
function phiH(n) { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }   // ruido determinista 0..1
function phiFx(x, y, frames, fn) { if (SIM || effects.length > 160) return; effects.push({ x, y, col: PHI_ROSA, t: "phiFx", l: frames, ml: frames, dib(c, ef, a) { c.save(); c.globalAlpha = 1; fn(c, 1 - a, a); c.restore(); } }); }
// copia exacta de las partículas (y el temblor) de explosion() sin el estallido genérico: mismas llamadas a Math.random que el original
function phiChispas(x, y, col) { for (let i = 0; i < 10; i++) addPt(x, y, col, (Math.random() - .5) * 6, (Math.random() - .5) * 6, 4, 28); shk(4, 8); }
function phiBrillo(c, x, y, r, a, col) {      // estrella de cuatro puntas
  c.save(); c.globalAlpha = a; c.fillStyle = col; c.shadowColor = PHI_ROSA; c.shadowBlur = 8; c.translate(x, y); c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r * .14, -r * .14, r, 0); c.quadraticCurveTo(r * .14, r * .14, 0, r); c.quadraticCurveTo(-r * .14, r * .14, -r, 0); c.quadraticCurveTo(-r * .14, -r * .14, 0, -r); c.fill(); c.restore();
}
function phiOndula(c, x, y, r, rx, ry, fase, amp) {   // círculo "distorsionado" por la mente: el radio ondula
  c.beginPath();
  for (let i = 0; i <= 40; i++) { const an = i / 40 * 6.283, rr = r + Math.sin(an * 6 + fase) * amp; const px = x + Math.cos(an) * rr * rx, py = y + Math.sin(an) * rr * ry; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.closePath();
}
function phiOjo(c, x, y, r, a, giro) {      // ojo de la mente: almendra con iris y pupila
  c.save(); c.translate(x, y); c.globalAlpha = a; c.lineWidth = 1.6; c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 8;
  c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * .85, r, 0); c.quadraticCurveTo(0, r * .85, -r, 0); c.closePath(); c.stroke();
  c.fillStyle = "rgba(255,98,180,.55)"; c.beginPath(); c.arc(Math.cos(giro) * r * .12, Math.sin(giro) * r * .06, r * .34, 0, 6.283); c.fill();
  c.fillStyle = "#2a0d3a"; c.beginPath(); c.arc(Math.cos(giro) * r * .12, Math.sin(giro) * r * .06, r * .15, 0, 6.283); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(-r * .1, -r * .08, r * .06, 0, 6.283); c.fill(); c.restore();
}
// hilo de fuerza: curva que serpentea entre dos puntos con un destello que viaja por ella
function phiHilo(c, x1, y1, x2, y2, a, fase, ancho) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  c.save(); c.globalAlpha = a; c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 8; c.lineWidth = ancho || 1.6; c.lineCap = "round"; c.beginPath();
  for (let i = 0; i <= 14; i++) { const u = i / 14, w = Math.sin(u * 9 + fase) * 4 * Math.sin(u * 3.14); const px = x1 + dx * u + nx * w, py = y1 + dy * u + ny * w; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.stroke(); const u = (fase * .18) % 1; phiBrillo(c, x1 + dx * u, y1 + dy * u, 3.2, a, "#fff"); c.restore();
}
function phiTrozo(c, x, y, r, rot, a, col) {   // esquirla de roca con borde rosa
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = col || "#a99bb8"; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = .9;
  c.beginPath(); c.moveTo(r, 0); c.lineTo(r * .2, r * .9); c.lineTo(-r, r * .3); c.lineTo(-r * .5, -r * .8); c.closePath(); c.fill(); c.stroke(); c.restore();
}
// Q: las tres piedras se alzan, se ven las líneas del abanico y se concentra energía en la mano
function phiAlza(p, ang, rango) {
  const x = p.cx, y = p.cy;
  phiFx(x, y, 22, (c, k, a) => {
    c.save(); c.globalAlpha = a * .6; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.4; c.setLineDash([5, 6]); c.lineDashOffset = -k * 40;
    for (let i = -1; i <= 1; i++) { const an = ang + i * PHI_Q_ANGULO, L = Math.min(rango, 150) * Math.min(1, k * 3); c.beginPath(); c.moveTo(x + Math.cos(an) * 16, y + Math.sin(an) * 16); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }
    c.setLineDash([]); c.restore();
    c.globalAlpha = a * .8; c.strokeStyle = PHI_ROSA; c.lineWidth = 2; c.shadowColor = PHI_ROSA; c.shadowBlur = 8; phiOndula(c, x, y + 12, 8 + 26 * k, 1, .4, k * 12, 1.6); c.stroke(); c.shadowBlur = 0;
    for (let i = -1; i <= 1; i++) {
      const px = x + Math.cos(ang + 1.57) * i * 15, py = y + Math.sin(ang + 1.57) * i * 15 + 14 - 26 * Math.min(1, k * 2.2) - Math.sin(k * 6 + i) * 1.5;
      if (k < .62) phiPiedra(c, px, py, 4.2, k * 6 + i, PHI_ROSA);
    }
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + k * 3, r = 34 * (1 - k); phiBrillo(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .7, 2.4 * (1 - k * .5), a, "#ffd8f0"); }
  });
}
function phiLanza(x, y, ang) {   // la piedra sale despedida: rayas hacia atrás y un destello
  phiFx(x, y, 9, (c, k, a) => {
    c.save(); c.lineCap = "round"; c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 6;
    for (let i = -1; i <= 1; i++) { const an = ang + Math.PI + i * .35, r0 = 6 + 8 * k, r1 = r0 + 12 * (1 - k); c.globalAlpha = a; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * (r0 + r1), y + Math.sin(an) * (r0 + r1)); c.stroke(); }
    phiBrillo(c, x + Math.cos(ang) * 8, y + Math.sin(ang) * 8, 9 * (1 - k * .6), a, "#fff"); c.restore();
  });
}
// W: espirales de energía suben desde el suelo y varias piedrecitas se despegan con él
function phiLevita(p) {
  const x = p.cx, y = p.cy;
  phiFx(x, y, 40, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 2);
    c.save(); c.lineCap = "round"; c.shadowColor = PHI_ROSA; c.shadowBlur = 8;
    for (let j = 0; j < 3; j++) {
      c.strokeStyle = j % 2 ? PHI_ROSA : PHI_ROSA_CL; c.lineWidth = 2.2; c.globalAlpha = a * .9; c.beginPath();
      for (let i = 0; i <= 22; i++) { const u = i / 22, an = u * 7 + j * 2.094 + k * 6, rr = 20 * (1 - u * .5) * (.5 + .5 * e), px = x + Math.cos(an) * rr, py = y + 14 - u * 46 * e + Math.sin(an) * rr * .35; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    }
    c.shadowBlur = 0;
    c.globalAlpha = a; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 2; phiOndula(c, x, y + 14, 10 + 30 * e, 1, .38, k * 10, 1.4); c.stroke();
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .4, r = 14 + 12 * phiH(i), h = 4 + (22 + 18 * phiH(i + 9)) * e; phiTrozo(c, x + Math.cos(an) * r, y + 14 + Math.sin(an) * r * .35 - h, 2.4 + phiH(i + 3) * 1.8, an + k * 5, a * (1 - k * .4)); }
    if (k < .3) phiBrillo(c, x, y + 8, 22 * (1 - k * 3), 1, "#fff");
    c.restore();
  });
}
// E: aviso — sigilo telequinético en el suelo: ojo de la mente, runas que giran y piedras que empiezan a despegar
function phiSigiloDib(c, z) {
  const k = 1 - z.t / z.t0, R = z.r, x = z.x, y = z.y, t = frame * .04;
  c.save();
  const g = c.createRadialGradient(x, y, 4, x, y, R); g.addColorStop(0, "rgba(255,98,180," + (.22 + .22 * k).toFixed(2) + ")"); g.addColorStop(1, "rgba(122,42,154,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill();
  c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 10; c.lineWidth = 2.2; c.globalAlpha = .9; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.stroke();
  c.lineWidth = 1.4; c.globalAlpha = .7; c.setLineDash([8, 6]); c.lineDashOffset = -frame * .5; c.beginPath(); c.arc(x, y, R * .72, 0, 6.283); c.stroke(); c.setLineDash([]);
  c.shadowBlur = 0; c.lineWidth = 2; c.globalAlpha = .8;
  for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283 + t, r0 = R - (i % 3 ? 4 : 9); c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); c.stroke(); }
  for (let i = 0; i < 6; i++) { const an = -t * 1.3 + i * 1.047, r = R * .5; c.save(); c.translate(x + Math.cos(an) * r, y + Math.sin(an) * r); c.rotate(an + 1.57); c.globalAlpha = .75; c.beginPath(); c.moveTo(-6, 4); c.lineTo(0, -5); c.lineTo(6, 4); c.stroke(); c.restore(); }   // chevrones que apuntan hacia fuera: "todo sube"
  phiOjo(c, x, y, R * .34, .55 + .4 * k, t * 3);
  for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + phiH(i) * .6, r = R * (.25 + .7 * phiH(i + 4)), h = k * k * (8 + 20 * phiH(i + 8)); phiTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .86 - h, 2.6 + phiH(i) * 1.8, an + t * 4, .4 + .55 * k); }
  c.restore();
}
function phiPulso(x, y, R) {   // el campo se cierra: ondas distorsionadas y piedras que salen despedidas hacia arriba
  phiFx(x, y, 30, (c, k, a) => {
    c.save(); c.lineWidth = 3; c.shadowColor = PHI_ROSA; c.shadowBlur = 12;
    for (let j = 0; j < 3; j++) { const kk = Math.max(0, k * 1.3 - j * .16); if (kk <= 0 || kk >= 1) continue; c.globalAlpha = (1 - kk) * .9; c.strokeStyle = j ? PHI_ROSA : "#fff"; phiOndula(c, x, y, R * kk, 1, .86, kk * 14 + j, 3.2); c.stroke(); }
    c.shadowBlur = 0; c.globalAlpha = a * .35; c.fillStyle = PHI_ROSA; c.beginPath(); c.ellipse(x, y, R * .9, R * .78, 0, 0, 6.283); c.fill();
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + .3, r = R * (.2 + .7 * phiH(i)); phiTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .86 - k * (20 + 30 * phiH(i + 6)), 3 + phiH(i + 2) * 2, an + k * 5, a); }
    if (k < .25) phiBrillo(c, x, y, R * .5 * (1 - k * 4), 1, "#fff");
    c.restore();
  });
}
// ¡al suelo!: la víctima se estampa: cráter con grietas, líneas de caída, escombros y polvo
function phiAplasta(x, y) {
  phiFx(x, y + 8, 44, (c, k, a) => {
    const e = 1 - Math.pow(1 - Math.min(1, k * 2.4), 3);
    c.save();
    if (k < .22) { c.globalAlpha = (1 - k / .22) * .85; c.strokeStyle = "#fff"; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 7, y - 70); c.lineTo(x + i * 7, y - 6 - k * 40); c.stroke(); } }
    c.globalAlpha = a * .5; c.fillStyle = "#2a0d3a"; c.beginPath(); c.ellipse(x, y + 2, 34 * e, 13 * e, 0, 0, 6.283); c.fill();
    c.lineCap = "round"; c.lineJoin = "miter";
    for (let i = 0; i < 9; i++) {
      const an = i / 9 * 6.283 + phiH(i) * .5, L = (24 + 32 * phiH(i + 5)) * e, aa = an + (phiH(i + 11) - .5) * .5, mx = x + Math.cos(an) * L * .55, my = y + 2 + Math.sin(an) * L * .55 * .5;
      c.globalAlpha = a; c.strokeStyle = PHI_ROSA; c.shadowColor = PHI_ROSA; c.shadowBlur = 6; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(mx, my); c.lineTo(x + Math.cos(aa) * L, y + 2 + Math.sin(aa) * L * .5); c.stroke();
      c.shadowBlur = 0; c.strokeStyle = "#2a0d3a"; c.lineWidth = 1.2; c.stroke();
    }
    c.globalAlpha = a * .9; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 3 * (1 - k * .6) + 1; c.shadowColor = PHI_ROSA; c.shadowBlur = 10; c.beginPath(); c.ellipse(x, y + 2, 62 * e, 24 * e, 0, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283, r = 40 * e; c.globalAlpha = (1 - k) * .4; c.fillStyle = "#d8cfe0"; c.beginPath(); c.arc(x + Math.cos(an) * r, y + 2 + Math.sin(an) * r * .4 - k * 8, 5 + 6 * k, 0, 6.283); c.fill(); }
    for (let i = 0; i < 8; i++) { const an = -3.14 + i / 7 * 3.14, vx = Math.cos(an) * (16 + 16 * phiH(i)), up = 30 + 30 * phiH(i + 3); phiTrozo(c, x + vx * e, y - Math.sin(k * 3.14) * up + 20 * k * k, 2.8 + phiH(i + 1) * 2.2, an + k * 8, a); }
    c.restore();
  });
}
function phiImpacto(x, y, ang) {   // golpe normal: destello y esquirlas de roca que rebotan
  phiFx(x, y, 12, (c, k, a) => {
    phiBrillo(c, x, y, 11 * (1 - k * .5), a, "#fff");
    for (let i = 0; i < 4; i++) { const an = ang + Math.PI + (i - 1.5) * .8, r = 4 + 14 * k; phiTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r + 6 * k * k, 2, an + k * 7, a); }
  });
}
function phiRoca(x, y, ang) {      // la ROCA grande revienta: estrella, ondas y abanico de fragmentos
  phiFx(x, y, 26, (c, k, a) => {
    phiBrillo(c, x, y, 24 * (1 - k * .5), a, "#fff");
    c.save(); c.globalAlpha = a; c.lineWidth = 3; c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 10; phiOndula(c, x, y, 6 + 34 * k, 1, 1, k * 12, 2.2); c.stroke(); c.restore();
    for (let i = 0; i < 9; i++) { const an = ang + (i - 4) * .38, r = 8 + (24 + 20 * phiH(i)) * (1 - Math.pow(1 - k, 2)); phiTrozo(c, x + Math.cos(an) * r, y + Math.sin(an) * r + 12 * k * k, 3 + phiH(i + 2) * 2.4, an + k * 8, a); }
  });
}

// ── dibujos auxiliares ──
function phiPiedra(c, x, y, R, rot, col) {       // piedra facetada con brillo rosa
  c.save(); c.translate(x, y); c.rotate(rot);
  c.shadowColor = PHI_ROSA; c.shadowBlur = 9;
  const g = c.createLinearGradient(-R, -R, R, R); g.addColorStop(0, "#c9bfd4"); g.addColorStop(1, "#6a5a7a");
  c.fillStyle = g; c.beginPath();
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = R * (.78 + ((i * 53) % 5) * .06); i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.ellipse(-R * .25, -R * .3, R * .28, R * .14, -.5, 0, 6.283); c.fill();
  c.restore();
}
function phiDibLevantar(c, z, vs) {              // campo rosa alrededor de cada rival levantado, con piedras que giran
  for (const v of vs) if (v && !v.dead && v.levit) phiDibUno(c, z, v);
}
function phiDibUno(c, z, v) {
  const el = z.t0 - z.t, k = Math.min(1, el / 8, z.t / 10), t = frame * .09, h = levAlt(v), cy = v.cy - h * .4, ap = Math.min(1, el / z.t0);
  c.save(); c.globalAlpha = .85 * k;
  c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 12; c.lineWidth = 2;
  for (let i = 0; i < 2; i++) { c.globalAlpha = (.7 - i * .3) * k; c.beginPath(); c.ellipse(v.cx, cy, 26 + i * 9 + Math.sin(t * 2 + i) * 2, 11 + i * 4, 0, 0, 6.283); c.stroke(); }
  c.shadowBlur = 0; c.globalAlpha = k;
  for (let i = 0; i < 5; i++) { const a = t * (i % 2 ? 1 : -1) + i * 1.257, rr = 30 + (i % 3) * 5; phiPiedra(c, v.cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .45, 3.4 + (i % 2), a * 2, PHI_ROSA); }
  c.globalAlpha = .28 * k; c.fillStyle = "#220a1e"; c.beginPath(); c.ellipse(v.cx, v.cy + 12, 15 - h * .18, 6 - h * .07, 0, 0, 6.283); c.fill();   // su sombra se queda en el suelo
  // líneas de fuerza: del suelo hasta él
  c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.4; c.shadowColor = PHI_ROSA; c.shadowBlur = 6;
  for (let i = -2; i <= 2; i++) { const u = ((frame * .03 + i * .21) % 1 + 1) % 1; c.globalAlpha = k * (1 - u) * .8; c.beginPath(); c.moveTo(v.cx + i * 6, v.cy + 12 - u * (h + 10)); c.lineTo(v.cx + i * 6, v.cy + 12 - u * (h + 10) - 7); c.stroke(); }
  // cuatro "dedos" invisibles que se cierran alrededor de él a medida que se acerca el golpe
  c.shadowBlur = 8; c.lineWidth = 2.6; c.lineCap = "round";
  for (let i = 0; i < 4; i++) { const an = i * 1.571 + .78 + Math.sin(t) * .05, rr = 40 - 18 * ap * ap; c.globalAlpha = k * (.35 + .5 * ap); c.beginPath(); c.arc(v.cx, cy, rr, an - .42, an + .42); c.stroke(); }
  c.shadowBlur = 0;
  // hilo de la mente desde quien lo levanta
  if (z.dueno && !z.dueno.dead) phiHilo(c, z.dueno.cx, z.dueno.cy - 6, v.cx, cy, .55 * k, frame * .22, 1.4);
  c.restore();
}

registrarPersonaje("philipe", {
  nombre:    "Philipe",
  categoria: "mago",
  alcance:   "largo",
  color:     PHI_ROSA,
  icono:     "🧠",
  imagen:    "imagenes/philipe.png",
  lore:      "Pasó años en una cueva helada moviendo piedras solo con la mente. Cuando perdió la paciencia aprendió que también se puede mover al que estorba.",

  stats: { vida: 52, resistencia: 38, ataque: 66, magia: 96 },

  arena: {
    hp: 205, spd: 3.1, hat: "#5a1d78", body: "#2a0d3a",
    pills: [{ t: "Mago", c: "#aa44cc" }, { t: "Telequinesis", c: "#ff62b4" }, { t: "Largo alcance", c: "#8a3a9a" }],
    pasiva: "Mente sobre Materia: sus ataques son piedras lanzadas con la mente. Cada 4.º ataque lanza una ROCA: el doble de daño y empuja al rival.",

    ataque: {
      tipo: "rango", alcance: 300, cd: 38, dano: 10, vel: 12, r: 5, col: PHI_ROSA_CL, proy: "piedra", sfx: "wave",
      alGolpear(pr, v) { phiImpacto(v.cx, v.cy, Math.atan2(pr.vy, pr.vx)); },
    },

    iniciar(p) { p.s = { n: 0, flota: 0 }; },
    tick(p) {
      const s = p.s; if (s.flota > 0) s.flota--;
      if (s.flota > 0 && !SIM && frame % 4 === 0) addPt(p.cx + (Math.random() - .5) * 16, p.cy + 14, PHI_ROSA, 0, .5, 2.4, 18);
    },
    recurso(p) { return { pct: p.s.n / PHI_ROCA_CADA, txt: "🪨 " + p.s.n + "/" + PHI_ROCA_CADA, col: PHI_ROSA }; },

    // cada 4.º ataque contra el rival sale la roca (el motor llama a esto en cada golpe normal al rival)
    ataqueEspecial(p, e, A) {
      if (++p.s.n < PHI_ROCA_CADA) return A;
      p.s.n = 0;
      return { ...A, dano: A.dano * PHI_ROCA_DMG, r: 9, vel: 10, proy: "roca", col: PHI_ROSA,
        alGolpear(pr, v) {
          if (v.dead) return;
          empujar(v, Math.atan2(pr.vy, pr.vx), PHI_ROCA_EMPUJE, 6);
          addFl(v.cx, v.cy - 18, "🪨 ROCA", PHI_ROSA); phiChispas(v.cx, v.cy, PHI_ROSA); phiRoca(v.cx, v.cy, Math.atan2(pr.vy, pr.vx));
        } };
    },

    skills: [
      { e: "🪨", n: "Lluvia de Piedras", cd: 330, rango: 360, dano: 11, golpes: 3, col: PHI_ROSA,
        desc: "Levanta tres piedras y las lanza en abanico hacia el rival.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🪨 PIEDRAS!", sk.col); sfx("wave"); phiAlza(p, a.ang, sk.rango);
          for (let i = -1; i <= 1; i++) luego((i + 1) * 4, () => {
            if (p.dead) return;
            const b = apuntar(p, enemigoDe(p), sk.rango);
            proyectil(p, { ang: b.ang + i * PHI_Q_ANGULO, vel: 13, rango: sk.rango, dano: sk.dano, r: 7, col: sk.col, tipo: "piedra" }); phiLanza(p.cx, p.cy, b.ang + i * PHI_Q_ANGULO);
          }, p);
        } },

      { e: "🌀", n: "Levitar", cd: 420, rango: 0, dano: 0, golpes: 0, col: PHI_ROSA_CL,
        desc: "Flota 1,5 s: los proyectiles lo atraviesan y corre +35 % más rápido. Su siguiente ataque normal será una ROCA.",
        usar(p, e, sk) {
          grito(p, "🌀 LEVITAR!", sk.col); sfx("buff");
          p.esqProy = PHI_W_T; p.s.flota = PHI_W_T; p.s.n = PHI_ROCA_CADA - 1;
          estado(p, "vel", PHI_W_VEL, PHI_W_T);
          phiLevita(p);
          for (let i = 0; i < 10; i++) addPt(p.cx, p.cy + 8, PHI_ROSA, (Math.random() - .5) * 3, -Math.random() * 2.5, 3, 24);
        } },

      { e: "🧠", n: "Colapso Telequinético", cd: 1500, rango: 380, dano: 50, golpes: 1, col: "#ff3fa4",
        desc: "Marca una zona: al instante LEVANTA a TODOS los rivales que estén dentro, los deja inmovilizados en el aire 1,1 s y los estrella contra el suelo: mucho daño y los ralentiza 2 s. Mientras están en el aire, Philipe les sigue pegando.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango); grito(p, "🧠 COLAPSO!", sk.col); sfx("freeze"); shk(3, 8);
          const tz = telegrafo(a.tx, a.ty, PHI_E_R, PHI_E_AVISO, sk.col, () => {
            if (p.dead) return;
            phiPulso(a.tx, a.ty, PHI_E_R);
            const alzados = [];                                              // TODOS los rivales que sigan dentro de la zona
            for (const v of enemigosDe(p)) {
              if (v.dead || !enRadio(v, a.tx, a.ty, PHI_E_R)) continue;     // el que salió de la zona a tiempo se libra
              levantar(v, PHI_E_AIRE);
              if (!v.levit) { addFl(v.cx, v.cy - 18, "🛡️ RESISTE", "#cccccc"); continue; }   // inmune a controles (p. ej. forma líquida)
              addFl(v.cx, v.cy - 20, "🧠 LEVANTADO", sk.col); alzados.push(v);
            }
            if (!alzados.length) return;
            sfx("pull");
            zona({ x: a.tx, y: a.ty, r: 50, t: PHI_E_AIRE, cada: 0, dueno: p, dib: (c, z) => phiDibLevantar(c, z, alzados) });
            luego(PHI_E_AIRE, () => {                                       // ¡al suelo!
              let golpe = false;
              for (const w of alzados) {
                if (w.dead) continue; golpe = true;
                dmgP(w, sk.dano, p);
                estado(w, "slow", PHI_E_SLOW, PHI_E_SLOW_T);
                phiAplasta(w.cx, w.cy);
                addFl(w.cx, w.cy - 22, "💥 ¡AL SUELO!", "#fff");
                for (let i = 0; i < 16; i++) addPt(w.cx, w.cy + 8, i % 2 ? "#c9bfd4" : PHI_ROSA, (Math.random() - .5) * 7, -Math.random() * 3.5, 4, 30);
              }
              if (golpe) { sfx("quake"); shk(10, 20); }
            }, p);
          }, p);
          if (!SIM) tz.dib = phiSigiloDib;
        } },
    ],

    dibujo: {
      ojo: "#ffd0f0",
      proy: {
        piedra(c, pr) {                              // cometa rosa: estela de fuerza y dos motas que giran alrededor
          const sp = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / sp, uy = pr.vy / sp, L = 30;
          const g = c.createLinearGradient(pr.x, pr.y, pr.x - ux * L, pr.y - uy * L); g.addColorStop(0, "rgba(255,150,210,.75)"); g.addColorStop(1, "rgba(255,98,180,0)");
          c.save(); c.strokeStyle = g; c.lineWidth = pr.r * 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x - ux * L, pr.y - uy * L); c.stroke();
          for (let i = 0; i < 2; i++) { const an = frame * .32 + i * 3.14; c.fillStyle = "#ffd8f0"; c.globalAlpha = .85; c.beginPath(); c.arc(pr.x + Math.cos(an) * (pr.r + 4), pr.y + Math.sin(an) * (pr.r + 4), 1.5, 0, 6.283); c.fill(); }
          c.restore();
          phiPiedra(c, pr.x, pr.y, pr.r + 1.5, frame * .25 + pr.x * .05, PHI_ROSA);
        },
        roca(c, pr) {                                // la ROCA: aura psíquica, estela doble y tres fragmentos en órbita
          const sp = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / sp, uy = pr.vy / sp, L = 46;
          c.save();
          const g = c.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r + 14); g.addColorStop(0, "rgba(255,150,210,.5)"); g.addColorStop(1, "rgba(255,98,180,0)"); c.fillStyle = g; c.beginPath(); c.arc(pr.x, pr.y, pr.r + 14, 0, 6.283); c.fill();
          for (let j = -1; j <= 1; j += 2) { const nx = -uy * j * 4, ny = ux * j * 4, gg = c.createLinearGradient(pr.x, pr.y, pr.x - ux * L, pr.y - uy * L); gg.addColorStop(0, "rgba(255,176,224,.8)"); gg.addColorStop(1, "rgba(255,98,180,0)"); c.strokeStyle = gg; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(pr.x + nx, pr.y + ny); c.lineTo(pr.x + nx - ux * L, pr.y + ny - uy * L); c.stroke(); }
          for (let i = 0; i < 3; i++) { const an = frame * .22 + i * 2.094; phiPiedra(c, pr.x + Math.cos(an) * (pr.r + 8), pr.y + Math.sin(an) * (pr.r + 8), 2.6, an * 2, PHI_ROSA); }
          c.restore();
          phiPiedra(c, pr.x, pr.y, pr.r + 3, frame * .18, PHI_ROSA);
          if (!SIM && frame % 2 === 0) addPt(pr.x, pr.y, PHI_ROSA, Math.cos(frame * 1.7 + pr.x) * .7, Math.sin(frame * 2.3 + pr.y) * .7, 2.4, 16);
        },
      },
      suelo(c, p) {                                  // al levitar su sombra queda en el suelo, con un aro de runas girando
        if (!(p.s.flota > 0)) return;
        const q = Math.min(1, p.s.flota / 12), t = frame * .1, yy = p.cy + CS * .62;
        c.save(); c.globalAlpha = .35 * q; c.fillStyle = "#220a1e"; c.beginPath(); c.ellipse(p.cx, yy, CS * .5, CS * .17, 0, 0, 6.283); c.fill();
        c.globalAlpha = .55 * q; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.4; c.beginPath(); c.ellipse(p.cx, yy, CS * (.6 + Math.sin(t) * .06), CS * .21, 0, 0, 6.283); c.stroke();
        c.lineWidth = 2; c.globalAlpha = .7 * q; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 - t * .6; c.beginPath(); c.moveTo(p.cx + Math.cos(an) * CS * .72, yy + Math.sin(an) * CS * .25); c.lineTo(p.cx + Math.cos(an) * CS * .8, yy + Math.sin(an) * CS * .28); c.stroke(); }
        c.restore();
      },
      aura(c, p, x, y, s) {                          // al levitar: dos aros inclinados y chispas que suben
        if (!(p.s.flota > 0)) return;
        const q = Math.min(1, p.s.flota / 14), t = frame * .12;
        c.save(); c.globalAlpha = .6 * q; c.strokeStyle = PHI_ROSA_CL; c.shadowColor = PHI_ROSA; c.shadowBlur = 12; c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, 22 + Math.sin(frame * .2) * 1.5, 0, 6.283); c.stroke();
        c.lineWidth = 1.4; c.globalAlpha = .45 * q; for (let j = 0; j < 2; j++) { c.beginPath(); c.ellipse(0, 0, 26, 9, t * (j ? 1 : -1) * .4 + j * 1.2, 0, 6.283); c.stroke(); }
        c.shadowBlur = 0; c.fillStyle = "#ffd8f0";
        for (let i = 0; i < 5; i++) { const u = ((frame * .025 + i * .2) % 1); c.globalAlpha = (1 - u) * .8 * q; c.beginPath(); c.arc(Math.sin(i * 2.4 + u * 4) * 13, 16 - u * 34, 1.6, 0, 6.283); c.fill(); }
        c.restore();
      },
      sombrero(c, p, x, y, s) {                      // cristal flotante sobre el gorro (el "tercer ojo"): brilla y emite rayos cuando está cargado
        const t = frame * .08, h = -24 + Math.sin(t) * 1.6, carga = p.s.n >= PHI_ROCA_CADA - 1 || p.s.flota > 0;
        c.save();
        if (carga) {
          c.globalAlpha = .4 + .2 * Math.sin(frame * .25); c.fillStyle = PHI_ROSA; c.shadowColor = PHI_ROSA; c.shadowBlur = 12; c.beginPath(); c.arc(0, h, 7, 0, 6.283); c.fill(); c.shadowBlur = 0;
          c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const an = frame * .03 + i * 1.047; c.globalAlpha = .6; c.beginPath(); c.moveTo(Math.cos(an) * 8, h + Math.sin(an) * 8); c.lineTo(Math.cos(an) * 13, h + Math.sin(an) * 13); c.stroke(); }
          c.globalAlpha = 1;
        }
        c.shadowColor = PHI_ROSA; c.shadowBlur = 8; c.fillStyle = PHI_ROSA_CL;
        c.beginPath(); c.moveTo(0, h - 5); c.lineTo(3.4, h); c.lineTo(0, h + 5); c.lineTo(-3.4, h); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.moveTo(0, h - 5); c.lineTo(1.4, h); c.lineTo(0, h + 1.5); c.lineTo(-1.2, h); c.closePath(); c.fill(); c.restore();
      },
      extra(c, p, x, y, s) {                         // piedras que orbitan: una por cada ataque cargado; la última (la roca lista) brilla
        const n = p.s.n, t = frame * .06, lista = n >= PHI_ROCA_CADA - 1;
        if (n > 0) { c.save(); c.globalAlpha = .22; c.strokeStyle = PHI_ROSA_CL; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.ellipse(0, 2, 23, 23 * .55, 0, 0, 6.283); c.stroke(); c.setLineDash([]); c.restore(); }
        for (let i = 0; i < n; i++) {
          const a = t + i * (6.283 / Math.max(3, n)), rr = 23, px = Math.cos(a) * rr, py = 2 + Math.sin(a) * rr * .55;
          if (lista) { c.save(); const g = c.createRadialGradient(px, py, 1, px, py, 9); g.addColorStop(0, "rgba(255,150,210," + (.55 + .25 * Math.sin(frame * .3 + i)).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,98,180,0)"); c.fillStyle = g; c.beginPath(); c.arc(px, py, 9, 0, 6.283); c.fill(); c.restore(); }
          phiPiedra(c, px, py, lista ? 4.6 : 3.2, a * 2, PHI_ROSA);
        }
      },
    },
  },
});
