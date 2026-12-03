// ═══════════════════════════════════════════════════════
//  PLANTILLA PARA UN PERSONAJE NUEVO
//
//  PASOS
//   1. Copia este archivo como js/personajes/<clave>.js  (ej. "mara.js")
//      y css/personajes/<clave>.css (copia el de otro personaje y cambia el color).
//   2. Cambia "plantilla" por tu clave y rellena los datos.
//   3. En index.html agrega los dos archivos (el css y el js, junto a los demás).
//   4. Agrega la clave a js/personajes/_lista.json (solo es un índice para ti).
//   5. Pon la imagen en imagenes/<clave>.png (si no existe se usa el emoji).
//   6. Abre el juego y en la consola escribe  balanceTabla('<clave>')  para ver sus números.
//
//  ESTE ARCHIVO NO SE CARGA en el juego (no está en index.html). Es solo la guía.
//
//  REGLAS DE LA ARENA (ya las aplica el motor, no tienes que programarlas)
//   · El ATAQUE NORMAL es lo único que daña la base. Las habilidades NO la dañan.
//   · Toda habilidad tiene un `rango` en píxeles. Si el rival está más lejos, la
//     habilidad sale hasta su rango y se queda corta (apuntar() ya lo hace).
//   · Del nivel 1 al 10 el personaje gana +8 % de vida y +6 % de daño por nivel.
//   · Referencia de balance (mapa 860×520): cada personaje hace ≈ 13-17 de daño por
//     segundo con el ataque normal y ≈ 7-14 por segundo con habilidades. Si te pasas,
//     balanceTabla() te lo muestra de inmediato.
//
//   · ROLES por categoría (tabla ROLES en _registro.js, el motor los aplica solo):
//        tanque   +10 % de vida y recibe 6 % menos de daño    mago     +10 % de daño de habilidades
//        guerrero +20 % de daño de habilidades                  soporte  +35 % de curación (curar) y de escudos (darEscudo)
//     El ataque normal NO recibe el bono de daño de habilidad. No lo calcules tú: pon en `dano` el número base.
//   · ALCANCE (meta del plantel de 28: 9 largo · 9 corto · 10 medio). Se decide por el ataque normal:
//        corto = cuerpo a cuerpo · medio = a distancia, menos de 280 px · largo = 280 px o más.
//     La etiqueta `alcance` debe coincidir (si no, la consola avisa). En la consola: repartoAlcance() dice cuántos faltan de cada uno.
//
//  FUNCIONES QUE PUEDES USAR DENTRO DE usar(p, e, sk)   (p = quien lanza, e = rival)
//    apuntar(p, e, rango)        → {tx,ty,ang,d,enRango}: punto de impacto ya limitado al rango
//    proyectil(p, {ang,vel,rango,dano,r,col,tipo,atraviesa,rebotes,alGolpear,alFin,tick})
//    areaDano(p, x, y, radio, dano)   daño instantáneo en un círculo (devuelve 0 si no acertó)
//    zona({x,y,r,t,cada,alTick,alFin,dueno,sigue})   área que dura `t` frames (60 = 1 s)
//    telegrafo(x, y, r, frames, col, alFin, p)        círculo de aviso y luego se ejecuta alFin
//    dash(p, {ang,dist,frames,alFrame,alFin})   ·   saltar(p, x, y, {frames,altura,alAterrizar})
//    empujar(e, ang, dist, frames)   ·   inmovilizar(e, frames)   ·   aturdir(e, frames)
//    estado(x, 'slow'|'vel'|'atk'|'dmg', factor, frames)   lento / rápido / más ataque / más daño
//    darEscudo(p, cantidad, frames, max)   ·   curar(p, n)   ·   dot(e, p, {tag,dano,cada,dur,col})
//    luego(frames, fn, p)        ejecuta fn dentro de N frames (NO uses setTimeout/setInterval)
//    grito(p, "texto", "#color")  ·  addFx / addPt / addFl / shk / sfx   (efectos y sonido)
//    enemigoDe(p) · dst(a,b) · enRadio(e,x,y,r) · hidden(e,p)
//  Si usar() devuelve false, la habilidad NO se gasta (útil si no hay objetivo válido).
//
//  CAMPOS DEL PERSONAJE QUE EL MOTOR YA ENTIENDE (se ponen sobre p y el motor los cuenta solo)
//    p.esqProy = frames   los proyectiles enemigos lo atraviesan sin dañarlo (áreas y golpes cuerpo a cuerpo sí)
//    p.inmuneA = rival    no recibe NINGÚN daño de ese rival (sí de otros). Quítalo con p.inmuneA = null
//    p.ocupado = frames   no puede moverse, lanzar habilidades ni atacar (úsalo para canalizar/pegarse)
//    p.dodging / p.dodgeT inmune a todo mientras dure (ver Nilo)
//
//  GANCHOS OPCIONALES DE arena
//    iniciar(p, esRespawn)   prepara p.s (tu estado propio) al empezar y al revivir
//    tick(p, e)              se ejecuta cada frame (60/s) mientras vive
//    recurso(p)              devuelve {pct, txt, col} → barrita extra en el HUD
//    alMorir(p)              limpieza al morir
//    ataqueEspecial(p, e, A) se llama en cada golpe normal al rival; devuelve el perfil de ataque a usar
//                            (devuelve A para el normal). Así Leyla copia el ataque del rival cada 3 golpes
//    alAtacar(p, e, A, obj)  se llama DESPUÉS de cada ataque normal (obj = 'jugador' | 'base'): contadores, buffs…
//    alRecibir(p, src, dano, o)  se llama ANTES de recibir un golpe (no los DoT). Devuelve el daño que pasa:
//                            0 = lo bloquea (escudo de Adriana), un número menor = lo reduce
//    dibujo: { ojo, suelo, aura, cuerpo, sombrero, extra, mundo, proy:{tipo:fn}, fx:{tipo:fn} }
//
//  OTRAS COSAS QUE ENTIENDE EL MOTOR
//    · usar() puede devolver un NÚMERO: es el enfriamiento propio de esa vez (Leyla copiando una definitiva).
//    · Dos juegos de habilidades (como Adriana con espada/ballesta): pon arena.skills + arena.skillsAlt
//      + arena.ataqueAlt + arena.nombreModos:["Espada","Ballesta"]. Cambiarlos en la partida es cosa tuya:
//      intercambia p.skills, p.A y p.cd (ver adriana.js). El HUD y los botones táctiles se actualizan solos.
//    · skill.copiable:false → Leyla no puede copiar esa habilidad con su definitiva.
//      Para que una definitiva SE pueda copiar debe ser autosuficiente: sin depender de tick() ni de p.skills;
//      usa closures, zona() o luego() (ver arlen.js).
//    · El motor protege la partida: si un gancho tuyo lanza un error se avisa en la consola y el juego sigue.
// ═══════════════════════════════════════════════════════
registrarPersonaje("plantilla", {
  nombre:    "Plantilla",
  categoria: "mago",                       // mago | soporte | tanque | guerrero
  alcance:   "medio",                      // corto | medio | largo  (solo informativo)
  color:     "#88ccff",                    // color principal (arena, guarida, cartas)
  icono:     "🐧",
  imagen:    "imagenes/plantilla.png",
  lore:      "Escribe aquí su historia.",

  // Modo CARTAS: estadísticas de 0 a 100
  stats: { vida: 60, resistencia: 50, ataque: 60, magia: 70 },

  // Modo ARENA
  arena: {
    hp: 220, spd: 3.0, hat: "#103050", body: "#081828",
    pills: [{ t: "Mago", c: "#4488cc" }],
    pasiva: "Ataque normal: dispara una bola de energía.",

    // Pasiva = ataque normal. tipo "melee" (cuerpo a cuerpo) o "rango" (dispara).
    // cd en frames (36 = 0,6 s). Daño por segundo = dano / (cd / 60).
    ataque: { tipo: "rango", alcance: 220, cd: 38, dano: 9, vel: 12, r: 4, col: "#88ccff", proy: "bola", sfx: "ice" },

    // Exactamente 3 habilidades. cd en frames (300 = 5 s). rango en px (0 si es sobre sí mismo).
    // dano = daño por golpe (para balanceTabla); golpes = cuántos golpes hace en total.
    skills: [
      { e: "❄️", n: "Disparo", cd: 270, rango: 320, dano: 22, golpes: 1, col: "#88ccff",
        desc: "Dispara una bola de energía hasta 320 px.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          proyectil(p, { ang: a.ang, vel: 12, rango: sk.rango, dano: sk.dano, r: 6, col: sk.col, tipo: "bola" });
        } },
      { e: "🛡️", n: "Barrera", cd: 480, rango: 0, dano: 0, golpes: 0, col: "#aaddff",
        desc: "Un escudo de 50 durante 3 s.",
        usar(p, e, sk) { darEscudo(p, 50, 180, 50); grito(p, "🛡️ BARRERA!", sk.col); } },
      { e: "💥", n: "Explosión", cd: 1000, rango: 280, dano: 34, golpes: 1, col: "#ffffff",
        desc: "Marca un punto: tras un instante explota y daña a quien esté dentro.",
        usar(p, e, sk) {
          const a = apuntar(p, e, sk.rango);
          telegrafo(a.tx, a.ty, 70, 24, sk.col, () => { explosion(a.tx, a.ty, sk.col, 70); areaDano(p, a.tx, a.ty, 70, sk.dano); }, p);
        } },
    ],

    // Dibujo propio (todo opcional). Si no pones nada, se usa el pingüino normal con tu color.
    dibujo: {
      ojo: "#88ccff",
    },
  },
});
