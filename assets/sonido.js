// Soft sounds of the breathing guide and the meditation timer, made on the device with Web Audio: no
// files and nothing downloaded, so they work offline once the page is open. The bell follows the
// recipe of the app's «Cuenco suave» (mindfulness_ios, scripts/generar_campanas_app.py): a low bowl with
// inharmonic partials and a slow shimmer. Nothing sounds until a tap or a key starts it.
window.ZSonido = (function () {
  var AC = window.AudioContext || window.webkitAudioContext, ctx = null, salida = null;
  var CUENCO = [[1, 1, 2.2], [2.76, .45, 1.5], [5.4, .12, .8], [8.9, .03, .4]];  // ratio, amplitude, decay (s)
  var FASE = [[1, 1, .16], [2.76, .2, .08]];
  var NOTA = { in: 440, arriba: 392, out: 329.63, abajo: 392 };

  function abre() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      salida = ctx.createGain();
      salida.gain.value = .5;
      var limite = ctx.createDynamicsCompressor();
      salida.connect(limite);
      limite.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One strike at audio time t. `vaiven` detunes a twin of each partial (Hz) for the bowl's shimmer.
  function golpe(t, f0, parciales, ataque, vaiven, vol, nodos) {
    parciales.forEach(function (p) {
      var gemelos = vaiven ? [[0, 1], [vaiven * Math.sqrt(p[0]), .6]] : [[0, 1]];
      gemelos.forEach(function (g) {
        var o = ctx.createOscillator(), v = ctx.createGain();
        o.frequency.value = f0 * p[0] + g[0];
        v.gain.setValueAtTime(0, t);
        v.gain.linearRampToValueAtTime(p[1] * g[1] * vol, t + ataque);
        v.gain.setTargetAtTime(0, t + ataque, p[2]);
        o.connect(v);
        v.connect(salida);
        o.start(t);
        o.stop(t + ataque + p[2] * 7);
        if (nodos) nodos.push(o);
      });
    });
  }

  return {
    disponible: !!AC,
    abre: abre,
    ahora: function () { return ctx ? ctx.currentTime : 0; },
    // A bell at audio time t (now if left out). `nodos` collects what was scheduled, to cancel it.
    campana: function (t, nodos) { if (abre()) golpe(t || ctx.currentTime, 293.66, CUENCO, .03, 1.1, .22, nodos); },
    // The closing, as in the app: two strikes 2.5 s apart.
    cierre: function (t, nodos) {
      if (!abre()) return;
      t = t || ctx.currentTime;
      golpe(t, 293.66, CUENCO, .03, 1.1, .22, nodos);
      golpe(t + 2.5, 293.66, CUENCO, .03, 1.1, .22, nodos);
    },
    // A short note (under half a second) for a breathing phase: higher to breathe in, lower to let go.
    fase: function (k) { if (abre()) golpe(ctx.currentTime + .01, NOTA[k] || 392, FASE, .012, 0, .14); },
    cancela: function (nodos) {
      nodos.forEach(function (o) { try { o.stop(); } catch (e) {} });
      nodos.length = 0;
    }
  };
})();
