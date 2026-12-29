/* ============================================================================
   APP — Arranque, configuración en pantalla, modal de éxito y navegación
   ========================================================================== */

const App = (() => {
  'use strict';

  const $ = (sel, raiz) => (raiz || document).querySelector(sel);
  const $$ = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));

  let refs = {};
  let ultimoFoco = null;

  /* ------------------------------------------------------------- textos ----- */

  /** Resuelve marcadores {anio} y {anioActual} en cualquier texto de CONFIG. */
  function texto(clave) {
    const valor = CONFIG[clave];
    if (valor === undefined || valor === null) return '';
    return String(valor)
      .replace(/\{anio\}/gi, String(CONFIG.anio))
      .replace(/\{anioActual\}/gi, String(CONFIG.anioActual))
      .replace(/\{año\}/gi, String(CONFIG.anio));
  }

  /**
   * Pinta un texto largo como varios párrafos.
   * Separa por líneas en blanco y usa textContent (nunca innerHTML).
   */
  function pintarParrafos(contenedor, valor) {
    if (!contenedor) return;

    const limpio = String(valor || '').trim();
    if (!limpio) return;

    contenedor.textContent = '';
    const fragmento = document.createDocumentFragment();

    limpio.split(/\n\s*\n/).forEach((bloque) => {
      const parrafo = document.createElement('p');
      parrafo.textContent = bloque.replace(/\n/g, ' ').trim();
      fragmento.appendChild(parrafo);
    });

    contenedor.appendChild(fragmento);
  }

  function aplicarConfiguracion() {
    // Textos de una línea declarados con data-config="claveDeConfig"
    $$('[data-config]').forEach((elemento) => {
      const valor = texto(elemento.dataset.config);
      if (valor) elemento.textContent = valor;
    });

    // Textos de varios párrafos con data-config-parrafos="claveDeConfig"
    $$('[data-config-parrafos]').forEach((elemento) => {
      pintarParrafos(elemento, texto(elemento.dataset.configParrafos));
    });

    // Años
    $$('[data-anio]').forEach((elemento) => {
      elemento.textContent = String(CONFIG.anio);
    });
    $$('[data-anio-actual]').forEach((elemento) => {
      elemento.textContent = String(CONFIG.anioActual);
    });

    // Título del documento y metadatos
    document.title = texto('nombreSitio') + ' · ' + CONFIG.anio;

    const descripcion = texto('mensaje').split('\n')[0];
    const metaDescripcion = $('meta[name="description"]');
    if (metaDescripcion && descripcion) metaDescripcion.setAttribute('content', descripcion);

    const ogTitulo = $('meta[property="og:title"]');
    if (ogTitulo) ogTitulo.setAttribute('content', texto('nombreSitio'));

    const ogDescripcion = $('meta[property="og:description"]');
    if (ogDescripcion && descripcion) ogDescripcion.setAttribute('content', descripcion);

    const ogSitio = $('meta[property="og:site_name"]');
    if (ogSitio) ogSitio.setAttribute('content', texto('nombreSitio'));

    // Límite visible de caracteres
    const ayudaGeneral = $('#ayudaGeneral');
    if (ayudaGeneral) {
      ayudaGeneral.textContent =
        'Cada mensaje admite hasta ' +
        Number(CONFIG.maxCaracteres).toLocaleString('es-CO') +
        ' caracteres.';
    }

    refs.anioHero = $('#anioHero');
    if (refs.anioHero) refs.anioHero.textContent = String(CONFIG.anio);
  }

  /* ------------------------------------------------------- estado dinámica --- */

  function mostrarCerrada() {
    const formulario = $('#formulario');
    const tarjetaCerrada = $('#tarjetaCerrado');
    const cta = $('#btnEmpezar');
    const aviso = $('#avisoCerrado');

    if (formulario) formulario.hidden = true;
    if (tarjetaCerrada) tarjetaCerrada.hidden = false;
    if (cta) cta.hidden = true;
    if (aviso) aviso.hidden = false;
    document.body.classList.add('dinamica-cerrada');
  }

  async function verificarEstado() {
    // Estado declarado en config.js (se aplica al instante).
    if (CONFIG.dinamicaAbierta === false) {
      mostrarCerrada();
      return;
    }

    // Estado real del backend (tiene la última palabra).
    const estado = await Api.consultarEstado();
    if (estado.configurado && estado.abierto === false) {
      mostrarCerrada();
    }
  }

  /* ---------------------------------------------------------------- modal ---- */

  function abrirModal(detalle) {
    if (!refs.modal) return;

    ultimoFoco = document.activeElement;

    const codigo = $('#codigoRegistro');
    if (codigo) {
      const id = detalle && detalle.id ? String(detalle.id) : '';
      codigo.textContent = id ? 'Código de su huellita: ' + id : '';
      codigo.hidden = !id;
    }

    refs.modal.hidden = false;
    document.body.classList.add('sin-scroll');

    // Un tick para que el navegador pinte el estado inicial y la transición
    // de entrada se vea (con requestAnimationFrame a veces se salta).
    window.setTimeout(() => {
      refs.modal.classList.add('modal--visible');
      if (refs.btnOtro) refs.btnOtro.focus({ preventScroll: true });
    }, 20);

    Animaciones.celebrar();
  }

  function cerrarModal(devolverFoco) {
    if (!refs.modal || refs.modal.hidden) return;

    refs.modal.classList.remove('modal--visible');
    document.body.classList.remove('sin-scroll');

    window.setTimeout(() => {
      if (refs.modal) refs.modal.hidden = true;
      if (devolverFoco !== false && ultimoFoco && typeof ultimoFoco.focus === 'function') {
        ultimoFoco.focus({ preventScroll: true });
      }
    }, 260);
  }

  function atraparFoco(evento) {
    if (!refs.modal || refs.modal.hidden) return;

    const enfocables = $$(
      'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
      refs.modal
    ).filter((elemento) => !elemento.disabled && elemento.offsetParent !== null);

    if (!enfocables.length) return;

    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];

    if (evento.key === 'Escape') {
      evento.preventDefault();
      cerrarModal();
      return;
    }

    if (evento.key !== 'Tab') return;

    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }

  function prepararModal() {
    refs.modal = $('#modalExito');
    refs.btnOtro = $('#btnOtroDeseo');
    refs.btnCerrarModal = $('#btnCerrarModal');

    if (!refs.modal) return;

    if (refs.btnOtro) {
      refs.btnOtro.addEventListener('click', () => {
        cerrarModal(false);
        Formulario.reiniciar();
        irAlFormulario();
      });
    }

    if (refs.btnCerrarModal) {
      refs.btnCerrarModal.addEventListener('click', () => {
        cerrarModal(false);
        irAlInicio();
      });
    }

    $$('[data-cerrar-modal]', refs.modal).forEach((elemento) => {
      elemento.addEventListener('click', () => cerrarModal());
    });

    document.addEventListener('keydown', atraparFoco);
  }

  /* ------------------------------------------------------------ revelado --- */

  /**
   * Animación de entrada de las secciones al hacer scroll.
   * Es mejora progresiva: si no hay IntersectionObserver, no hay JavaScript o
   * el usuario pidió menos movimiento, el contenido simplemente se ve.
   * Un temporizador de seguridad garantiza que nada quede invisible.
   */
  function prepararRevelado() {
    const elementos = $$('.tarjeta, .pasos, .apartado');

    if (!elementos.length) return;
    if (!('IntersectionObserver' in window)) return;
    if (CONFIG.animaciones === false) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('revelar--visible');
          observador.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });

    elementos.forEach((elemento) => {
      const caja = elemento.getBoundingClientRect();
      // Solo se ocultan los que están claramente fuera de la vista inicial:
      // así no hay parpadeo en lo que el usuario ya está mirando.
      if (caja.top > window.innerHeight * 0.92) {
        elemento.classList.add('revelar');
        observador.observe(elemento);
      }
    });

    // Red de seguridad: pase lo que pase, todo visible a los 3 segundos.
    window.setTimeout(() => {
      elementos.forEach((elemento) => elemento.classList.add('revelar--visible'));
    }, 3000);
  }

  /* ------------------------------------------------------------ navegación --- */

  function irAlFormulario() {
    const destino = $('#formulario');
    if (!destino || destino.hidden) return;

    destino.scrollIntoView({ behavior: 'smooth', block: 'start' });

    window.setTimeout(() => {
      // El título tiene tabindex="-1": recibe el foco sin abrir el teclado.
      const foco = $('#formTitulo');
      if (foco && typeof foco.focus === 'function') foco.focus({ preventScroll: true });
    }, 520);
  }

  function irAlInicio() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const titulo = $('#tituloPrincipal');
    if (titulo) {
      window.setTimeout(() => {
        titulo.setAttribute('tabindex', '-1');
        titulo.focus({ preventScroll: true });
      }, 520);
    }
  }

  function prepararNavegacion() {
    const cta = $('#btnEmpezar');
    if (cta) {
      cta.addEventListener('click', (evento) => {
        evento.preventDefault();
        irAlFormulario();
      });
    }

    $$('[data-ir-a]').forEach((elemento) => {
      elemento.addEventListener('click', (evento) => {
        evento.preventDefault();
        const destino = document.getElementById(elemento.dataset.irA);
        if (destino) destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else irAlInicio();
      });
    });

    const volverArriba = $('#btnArriba');
    if (volverArriba) {
      const actualizar = () => {
        volverArriba.classList.toggle('visible', window.scrollY > 620);
      };
      window.addEventListener('scroll', actualizar, { passive: true });
      actualizar();

      volverArriba.addEventListener('click', (evento) => {
        evento.preventDefault();
        irAlInicio();
      });
    }
  }

  /* ------------------------------------------------------------------ init --- */

  function iniciar() {
    aplicarConfiguracion();
    Animaciones.iniciar();
    Formulario.iniciar();
    prepararModal();
    prepararRevelado();
    prepararNavegacion();
    verificarEstado();

    document.addEventListener('deseo:guardado', (evento) => {
      abrirModal(evento.detail || {});
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }

  return { irAlFormulario, irAlInicio, abrirModal, cerrarModal };
})();
