// The meditation timer of /es/temporizador-de-meditacion/. A bell at the start, an optional interval bell
// and two strikes at the end, as in the app. The bells are synthesised (sonido.js) and scheduled on the
// audio clock, so they keep time even if the page's timers slow down; the clock on screen is read from
// performance.now(). The screen stays on where the browser offers Wake Lock. Nothing is stored or sent.
(function () {
  var raiz = document.getElementById('temporizador');
  if (!raiz) return;
  function q(c) { return raiz.querySelector(c); }
  var ajustes = raiz.querySelectorAll('fieldset'), tiempo = q('.tempo__tiempo'), sub = q('.tempo__sub'),
      arco = q('.tempo__arco'), voz = q('.tempo__voz'), btn = q('.tempo__empezar'), parar = q('.tempo__parar'),
      probar = q('.tempo__probar'), nota = q('.tempo__pantalla');
  var LARGO = 2 * Math.PI * 45;  // the ring's length (r = 45 in a 100 × 100 viewBox)
  var total = 0, hecho = 0, desde = 0, corriendo = false, empezado = false, avisadas = 0, reloj = null, nodos = [], bloqueo = null;

  function elegido(nombre) { return +raiz.querySelector('input[name="' + nombre + '"]:checked').value; }
  function mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function minutos(n) { return n === 1 ? '1 minuto' : n + ' minutos'; }
  // «5 minutos» on a whole minute, «1:30» otherwise.
  function resta(s) { s = Math.round(s); return s % 60 ? mmss(s) : minutos(s / 60); }
  // The interval bells, in seconds from the start: every n minutes, or once halfway (-1).
  function intermedias() {
    var cada = elegido('intervalo'), out = [];
    if (cada === -1) out.push(total / 2);
    else if (cada > 0) for (var t = cada * 60; t < total - 1; t += cada * 60) out.push(t);
    return out;
  }
  function transcurrido() { return corriendo ? hecho + (performance.now() - desde) / 1000 : hecho; }

  function pinta() {
    var e = transcurrido(), quedan = total - e;
    tiempo.textContent = mmss(quedan);
    arco.style.strokeDashoffset = (LARGO * Math.min(1, e / total)).toFixed(1);
    var prox = intermedias().filter(function (t) { return t > e; })[0];
    if (corriendo) sub.textContent = prox ? 'Campana en ' + mmss(prox - e) : 'Hasta el final';
    // Tell a screen reader at each interval bell, without reading the clock every second.
    var pasadas = intermedias().filter(function (t) { return t <= e; }).length;
    if (pasadas > avisadas) { avisadas = pasadas; voz.textContent = 'Campana. Quedan ' + resta(quedan) + '.'; }
    if (quedan <= 0) fin();
  }

  // Bells from the current point on, on the audio clock.
  function programa() {
    ZSonido.cancela(nodos);
    if (!ZSonido.abre()) return;
    var e = transcurrido(), ya = ZSonido.ahora();
    intermedias().forEach(function (t) { if (t > e) ZSonido.campana(ya + t - e, nodos); });
    ZSonido.cierre(ya + Math.max(0, total - e), nodos);
  }

  function mantener() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (l) { bloqueo = l; }).catch(function () {});
  }
  function soltar() { if (bloqueo) { bloqueo.release().catch(function () {}); bloqueo = null; } }

  function bloquea(si) { for (var i = 0; i < ajustes.length; i++) ajustes[i].disabled = si; }

  function empieza() {
    total = elegido('minutos') * 60; hecho = 0; avisadas = 0; empezado = true;
    bloquea(true);
    ZSonido.campana();
    voz.textContent = 'Empieza. ' + minutos(total / 60) + '.';
    sigue();
  }
  function sigue() {
    desde = performance.now(); corriendo = true;
    programa(); mantener();
    reloj = setInterval(pinta, 250);
    btn.textContent = 'Pausa'; parar.hidden = false;
    pinta();
  }
  function pausa() {
    hecho = transcurrido(); corriendo = false;
    clearInterval(reloj); ZSonido.cancela(nodos); soltar();
    btn.textContent = 'Seguir'; sub.textContent = 'En pausa';
    voz.textContent = 'En pausa. Quedan ' + resta(total - hecho) + '.';
  }
  function reinicia(texto) {
    corriendo = false; empezado = false;
    clearInterval(reloj); soltar(); bloquea(false);
    btn.textContent = texto ? 'Otra vez' : 'Empezar'; parar.hidden = true;
    total = elegido('minutos') * 60; hecho = 0;
    tiempo.textContent = mmss(total); arco.style.strokeDashoffset = 0;
    sub.textContent = texto || 'Listo para empezar';
  }
  function fin() {
    // The closing bell is already scheduled: it plays out.
    nodos.length = 0;
    var n = total / 60;
    reinicia('Hecho: ' + minutos(n));
    voz.textContent = 'Terminado. ' + minutos(n) + '.';
  }

  btn.addEventListener('click', function () {
    if (!empezado) empieza(); else if (corriendo) pausa(); else sigue();
  });
  parar.addEventListener('click', function () {
    ZSonido.cancela(nodos);
    reinicia('');
    voz.textContent = 'Temporizador parado.';
    btn.focus();
  });
  probar.addEventListener('click', function () { ZSonido.campana(); });
  raiz.addEventListener('change', function (e) { if (!empezado && e.target.name === 'minutos') reinicia(''); });
  // Back to the page: the lock is released when it hides, and the audio clock may have stopped meanwhile.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && corriendo) { mantener(); programa(); pinta(); }
  });

  if (!ZSonido.disponible) { probar.hidden = true; nota.textContent = 'Tu navegador no puede hacer sonar las campanas: el reloj funciona igual, sin sonido.'; }
  else if ('wakeLock' in navigator) nota.textContent = 'Mientras dura, la pantalla no se apaga. Puedes dejar el móvil boca abajo.';
  else nota.textContent = 'Si tu móvil apaga la pantalla, las campanas pueden pararse: deja la pantalla encendida mientras meditas.';
  raiz.classList.add('tempo--listo');
  reinicia('');
})();
