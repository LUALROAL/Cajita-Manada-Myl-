/* ============================================================================
   ANIMACIONES — Estrellas, partículas, fuegos artificiales y confeti (canvas)
   ----------------------------------------------------------------------------
   - Un solo requestAnimationFrame para todo.
   - Se pausa al ocultar la pestaña (ahorro de batería).
   - Respeta prefers-reduced-motion y CONFIG.animaciones === false:
     en ese caso dibuja un cielo estático, sin bucles de animación.
   - Densidad de partículas acotada para que funcione fluido en celulares.
   ========================================================================== */

const Animaciones = (() => {
  'use strict';

  const MENOS_MOVIMIENTO = window.matchMedia('(prefers-reduced-motion: reduce)');

  const COLORES = ['#f7d97a', '#e9b949', '#c4b5fd', '#a78bfa', '#bfe3ff', '#ffffff', '#f9a8d4'];

  let cielo = null;
  let ctx = null;
  let confetiCanvas = null;
  let cctx = null;

  let ancho = 0;
  let alto = 0;
  let dpr = 1;

  let estrellas = [];
  let cohetes = [];
  let chispas = [];
  let confetis = [];

  let raf = null;
  let ultimoTiempo = 0;
  let proximoFuego = 0;
  let finCelebracion = 0;
  let activo = false;

  /* ------------------------------------------------------------- utilidades -- */

  function configurado() {
    return typeof CONFIG === 'object' && CONFIG !== null;
  }

  function habilitadas() {
    if (!configurado()) return false;
    if (CONFIG.animaciones === false) return false;
    return !MENOS_MOVIMIENTO.matches;
  }

  function intensidad() {
    const valor = configurado() ? Number(CONFIG.intensidadParticulas) : 0.6;
    if (!Number.isFinite(valor)) return 0.6;
    return Math.min(1, Math.max(0.1, valor));
  }

  function alAzar(minimo, maximo) {
    return minimo + Math.random() * (maximo - minimo);
  }

  function colorAlAzar() {
    return COLORES[Math.floor(Math.random() * COLORES.length)];
  }

  /* ------------------------------------------------------------- dimensión -- */

  function redimensionar() {
    if (!cielo || !confetiCanvas) return;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = window.innerWidth;
    alto = window.innerHeight;

    [cielo, confetiCanvas].forEach((lienzo) => {
      lienzo.width = Math.floor(ancho * dpr);
      lienzo.height = Math.floor(alto * dpr);
      lienzo.style.width = ancho + 'px';
      lienzo.style.height = alto + 'px';
      const contexto = lienzo.getContext('2d');
      if (contexto) contexto.setTransform(dpr, 0, 0, dpr, 0, 0);
    });

    crearEstrellas();

    if (!habilitadas()) {
      limpiarTodo();
      dibujarEstrellasEstaticas();
    }
  }

  function limpiarTodo() {
    if (ctx) ctx.clearRect(0, 0, ancho, alto);
    if (cctx) cctx.clearRect(0, 0, ancho, alto);
  }

  /* ---------------------------------------------------------------- estrellas -- */

  function crearEstrellas() {
    const cantidad = Math.round(Math.min(150, (ancho * alto) / 14000) * intensidad());
    estrellas = [];

    for (let i = 0; i < cantidad; i += 1) {
      estrellas.push({
        x: Math.random() * ancho,
        y: Math.random() * alto,
        radio: alAzar(0.4, 1.7),
        alfa: alAzar(0.25, 0.9),
        velocidad: alAzar(0.0006, 0.0022),
        fase: Math.random() * Math.PI * 2,
        dorada: Math.random() > 0.72
      });
    }
  }

  function dibujarEstrellas(tiempo) {
    if (!ctx) return;

    estrellas.forEach((estrella) => {
      const parpadeo = activo
        ? 0.55 + 0.45 * Math.sin(tiempo * estrella.velocidad * 1000 + estrella.fase)
        : 0.8;

      ctx.beginPath();
      ctx.globalAlpha = Math.max(0.05, estrella.alfa * parpadeo);
      ctx.fillStyle = estrella.dorada ? '#f7d97a' : '#e8eeff';
      ctx.arc(estrella.x, estrella.y, estrella.radio, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalAlpha = 1;
  }

  function dibujarEstrellasEstaticas() {
    dibujarEstrellas(0);
  }

  /* ----------------------------------------------------- fuegos artificiales -- */

  function lanzarCohete() {
    cohetes.push({
      x: alAzar(ancho * 0.12, ancho * 0.88),
      y: alto + 10,
      objetivoY: alAzar(alto * 0.12, alto * 0.42),
      vy: alAzar(-6.4, -4.2),
      vx: alAzar(-0.5, 0.5),
      color: colorAlAzar(),
      vida: 0
    });
  }

  function estallar(cohete) {
    const cantidad = Math.round(alAzar(26, 46) * Math.max(0.5, intensidad()));
    const potencia = alAzar(1.6, 3.2);

    for (let i = 0; i < cantidad; i += 1) {
      const angulo = (Math.PI * 2 * i) / cantidad + alAzar(-0.09, 0.09);
      const velocidad = alAzar(0.5, 1) * potencia;
      chispas.push({
        x: cohete.x,
        y: cohete.objetivoY,
        vx: Math.cos(angulo) * velocidad,
        vy: Math.sin(angulo) * velocidad,
        vida: 1,
        decaimiento: alAzar(0.008, 0.016),
        color: Math.random() > 0.3 ? cohete.color : colorAlAzar(),
        tamano: alAzar(1, 2.2)
      });
    }
  }

  function actualizarFuegos(dt) {
    if (!ctx) return;

    // Cohetes
    for (let i = cohetes.length - 1; i >= 0; i -= 1) {
      const cohete = cohetes[i];
      cohete.x += cohete.vx;
      cohete.y += cohete.vy;
      cohete.vy += 0.035;
      cohete.vida += dt;

      ctx.globalAlpha = 0.9;
      ctx.fillStyle = cohete.color;
      ctx.beginPath();
      ctx.arc(cohete.x, cohete.y, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (cohete.y <= cohete.objetivoY || cohete.vy >= -0.4) {
        estallar(cohete);
        cohetes.splice(i, 1);
      }
    }

    // Chispas
    for (let i = chispas.length - 1; i >= 0; i -= 1) {
      const chispa = chispas[i];
      chispa.x += chispa.vx * (dt / 16);
      chispa.y += chispa.vy * (dt / 16);
      chispa.vy += 0.028;
      chispa.vx *= 0.985;
      chispa.vy *= 0.985;
      chispa.vida -= chispa.decaimiento * (dt / 16);

      if (chispa.vida <= 0) {
        chispas.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(0, chispa.vida);
      ctx.fillStyle = chispa.color;
      ctx.beginPath();
      ctx.arc(chispa.x, chispa.y, chispa.tamano, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------- confeti -- */

  function nuevoConfeti(desdeArriba) {
    return {
      x: desdeArriba ? alAzar(0, ancho) : alAzar(ancho * 0.3, ancho * 0.7),
      y: desdeArriba ? alAzar(-alto * 0.6, -10) : alto * 0.32,
      vx: alAzar(-1.6, 1.6),
      vy: desdeArriba ? alAzar(1.2, 3.4) : alAzar(-5.5, -1.6),
      ancho: alAzar(4, 9),
      altoPieza: alAzar(6, 14),
      rotacion: Math.random() * Math.PI,
      giro: alAzar(-0.14, 0.14),
      color: colorAlAzar(),
      vida: alAzar(0.7, 1),
      decaimiento: alAzar(0.0025, 0.006)
    };
  }

  function actualizarConfeti(dt) {
    if (!cctx) return;

    cctx.clearRect(0, 0, ancho, alto);

    for (let i = confetis.length - 1; i >= 0; i -= 1) {
      const pieza = confetis[i];
      pieza.x += pieza.vx * (dt / 16);
      pieza.y += pieza.vy * (dt / 16);
      pieza.vy += 0.05 * (dt / 16);
      pieza.rotacion += pieza.giro * (dt / 16);
      pieza.vida -= pieza.decaimiento * (dt / 16);

      if (pieza.vida <= 0 || pieza.y > alto + 40) {
        confetis.splice(i, 1);
        continue;
      }

      cctx.save();
      cctx.translate(pieza.x, pieza.y);
      cctx.rotate(pieza.rotacion);
      cctx.globalAlpha = Math.max(0, Math.min(1, pieza.vida));
      cctx.fillStyle = pieza.color;
      cctx.fillRect(-pieza.ancho / 2, -pieza.altoPieza / 2, pieza.ancho, pieza.altoPieza);
      cctx.restore();
    }

    if (!confetis.length) {
      cctx.clearRect(0, 0, ancho, alto);
    }
  }

  /* ----------------------------------------------------------------- bucle -- */

  function bucle(tiempo) {
    raf = window.requestAnimationFrame(bucle);

    if (!ultimoTiempo) ultimoTiempo = tiempo;
    const dt = Math.min(tiempo - ultimoTiempo, 64);
    ultimoTiempo = tiempo;

    if (!ctx) return;

    ctx.clearRect(0, 0, ancho, alto);
    dibujarEstrellas(tiempo);

    // Fuegos ambientales (con pausa larga para no distraer).
    if (configurado() && CONFIG.fuegosArtificialesAmbientales !== false) {
      proximoFuego -= dt;
      if (proximoFuego <= 0) {
        lanzarCohete();
        proximoFuego = alAzar(7000, 14000);
      }
    }

    actualizarFuegos(dt);

    const enCelebracion = confetis.length > 0 || (finCelebracion && tiempo < finCelebracion);
    if (enCelebracion) {
      if (finCelebracion && tiempo < finCelebracion && Math.random() < 0.06) {
        confetis.push(nuevoConfeti(true));
      }
      actualizarConfeti(dt);
    } else if (finCelebracion) {
      finCelebracion = 0;
    }
  }

  /* -------------------------------------------------------------- visibilidad -- */

  function manejarVisibilidad() {
    if (document.hidden) {
      if (raf) window.cancelAnimationFrame(raf);
      raf = null;
    } else if (activo && !raf) {
      ultimoTiempo = 0;
      raf = window.requestAnimationFrame(bucle);
    }
  }

  /* ------------------------------------------------------------------ API ---- */

  /** Celebración: confeti + ráfaga de fuegos artificiales. */
  function celebrar() {
    if (!habilitadas() || !confetiCanvas) return;

    confetis = [];
    for (let i = 0; i < 140; i += 1) {
      confetis.push(nuevoConfeti(true));
    }

    lanzarCohete();
    window.setTimeout(lanzarCohete, 260);
    window.setTimeout(lanzarCohete, 520);

    finCelebracion = (window.performance && window.performance.now
      ? window.performance.now()
      : Date.now()) + 5000;

    if (!raf) {
      ultimoTiempo = 0;
      raf = window.requestAnimationFrame(bucle);
    }
  }

  function iniciar() {
    cielo = document.getElementById('cielo');
    confetiCanvas = document.getElementById('confeti');

    if (!cielo || !confetiCanvas) return;

    ctx = cielo.getContext('2d');
    cctx = confetiCanvas.getContext('2d');

    redimensionar();
    window.addEventListener('resize', () => {
      window.clearTimeout(iniciar._temporizador);
      iniciar._temporizador = window.setTimeout(redimensionar, 180);
    }, { passive: true });

    if (!habilitadas()) {
      dibujarEstrellasEstaticas();
      return;
    }

    activo = true;
    proximoFuego = alAzar(3500, 6500);
    raf = window.requestAnimationFrame(bucle);
    document.addEventListener('visibilitychange', manejarVisibilidad);
  }

  return { iniciar, celebrar };
})();
