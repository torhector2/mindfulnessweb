// The breathing timer of /es/temporizador-de-respiracion/: the chips choose the rhythm and the minutes of the
// guide (respira.js, loaded after this file) between runs. A rhythm's data-max caps its cycles (4-7-8: 8, as Weil
// advises). Minutes become whole cycles, rounded up, so a run never ends in the middle of a breath.
(function () {
  document.querySelectorAll('.ritmos').forEach(function (f) {
    var g = document.getElementById(f.getAttribute('data-guia'));
    if (!g) return;
    function q(c) { return g.querySelector(c); }
    function pon() {
      var r = f.querySelector('input[name="ritmo"]:checked'), min = +f.querySelector('input[name="minutos"]:checked').value;
      var ritmo = r.value, ciclo = ritmo.split(',').reduce(function (a, x) { return a + +x.split(':')[1]; }, 0);
      var ciclos = Math.ceil(min * 60 / ciclo), max = +r.getAttribute('data-max') || 0;
      if (max && ciclos > max) ciclos = max;
      var s = ciclos * ciclo, dur = Math.floor(s / 60) ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + s % 60 + ' s' : '') : s + ' s';
      g.dispatchEvent(new Event('guia:para'));
      g.setAttribute('data-ritmo', ritmo);
      g.setAttribute('data-ciclos', ciclos);
      q('.guia__nombre').textContent = r.getAttribute('data-nombre');
      q('.guia__sub').textContent = r.getAttribute('data-sub');
      q('.guia__ciclo').textContent = ciclos + ' ciclos · ' + dur;
      q('.guia__boton').textContent = 'Empezar';
      var nota = f.querySelector('.ritmos__nota');
      if (nota) nota.hidden = !(max && Math.ceil(min * 60 / ciclo) > max);
    }
    f.addEventListener('change', pon);
    f.hidden = false;
    pon();
  });
})();
