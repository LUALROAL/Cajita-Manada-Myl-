/* ============================================================================
   FORMULARIO — Tres mensajes en slider + identificación y depósito
   ----------------------------------------------------------------------------
   Responsabilidades:
   - Pintar emojis y los puntos del slider.
   - Navegar entre pasos (1..4) validando antes de avanzar.
   - Contadores y validaciones en tiempo real.
   - Envío con bloqueo anti-doble-clic, spinner y errores claros.
   - Emitir "deseo:guardado" SOLO cuando el backend confirmó el guardado.
   ========================================================================== */

const Formulario = (() => {
  'use strict';

  const $ = (sel, raiz) => (raiz || document).querySelector(sel);
  const $$ = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));

  // Caracteres que no se aceptan en el nombre (evita etiquetas y ruido).
  const CARACTERES_PROHIBIDOS = /[<>{}\\|`]/;

  /**
   * Los tres mensajes obligatorios, en el orden de los pasos.
   * Cada uno tiene su textarea, su contenedor de error y su contador.
   */
  const CAMPOS = [
    {
      clave: 'deseo2027',
      campo: 'deseo2027',
      error: 'errorDeseo',
      contador: 'contadorDeseo',
      vacio: 'Escriba su deseo para el 2027: es obligatorio.',
      corto: 'Cuente un poquito más: al menos {min} caracteres.'
    },
    {
      clave: 'aprendizaje2026',
      campo: 'aprendizaje2026',
      error: 'errorAprendizaje',
      contador: 'contadorAprendizaje',
      vacio: 'Cuente qué aprendió en el 2026: es obligatorio.',
      corto: 'Cuente un poquito más: al menos {min} caracteres.'
    },
    {
      clave: 'consejo',
      campo: 'consejo',
      error: 'errorConsejo',
      contador: 'contadorConsejo',
      vacio: 'Escriba su consejo para la comunidad: es obligatorio.',
      corto: 'Cuente un poquito más: al menos {min} caracteres.'
    }
  ];

  // Último paso = identificación
  const PASOS = CAMPOS.length + 1;

  let refs = {};
  let pasos = [];
  let paso = 0;
  let tipo = 'nombre';
  let emojiElegido = '';
  let enviando = false;
  let claveIdempotencia = '';
  let temporizadorAltura = null;

  /* ------------------------------------------------------------- helpers --- */

  function nuevoIdentificador() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'idem-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  /**
   * Huella anónima del dispositivo/navegador para limitar spam.
   * Vive SOLO en sessionStorage (se borra al cerrar la pestaña) y nunca se
   * muestra al usuario. No contiene datos personales.
   */
  function huellaEquipo() {
    try {
      const clave = 'cajita-manada-milu.huella';
      let valor = window.sessionStorage.getItem(clave);
      if (!valor) {
        valor = nuevoIdentificador();
        window.sessionStorage.setItem(clave, valor);
      }
      return valor;
    } catch (error) {
      return 'sin-almacenamiento';
    }
  }

  function maxCaracteres() {
    const valor = Number(CONFIG.maxCaracteres);
    return Number.isFinite(valor) && valor > 0 ? valor : 2000;
  }

  function minimoCaracteres() {
    const valor = Number(CONFIG.minCaracteres);
    return Number.isFinite(valor) && valor > 0 ? valor : 1;
  }

  function maxNombre() {
    const valor = Number(CONFIG.maxNombre);
    return Number.isFinite(valor) && valor > 0 ? valor : 40;
  }

  function limpiarEspacios(texto) {
    return String(texto || '').replace(/\s+/g, ' ').trim();
  }

  function formatearNumero(numero) {
    return Number(numero).toLocaleString('es-CO');
  }

  /* --------------------------------------------------------------- pintar --- */

  function pintarEmojis() {
    if (!refs.listaEmojis) return;
    refs.listaEmojis.textContent = '';

    const fragmento = document.createDocumentFragment();
    Emojis.lista().forEach((emoji) => {
      const etiqueta = document.createElement('label');
      etiqueta.className = 'emoji-opcion';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'identificacionEmoji';
      input.value = emoji;
      input.className = 'sr-only';

      const cara = document.createElement('span');
      cara.className = 'emoji-opcion__cara';
      cara.setAttribute('aria-hidden', 'true');
      cara.textContent = emoji;

      etiqueta.appendChild(input);
      etiqueta.appendChild(cara);
      fragmento.appendChild(etiqueta);
    });

    refs.listaEmojis.appendChild(fragmento);
  }

  function pintarPuntos() {
    if (!refs.puntos) return;
    refs.puntos.textContent = '';

    for (let i = 0; i < PASOS; i += 1) {
      const punto = document.createElement('button');
      punto.type = 'button';
      punto.className = 'punto';
      punto.setAttribute('aria-label', 'Ir al paso ' + (i + 1) + ' de ' + PASOS);
      punto.dataset.paso = String(i);
      punto.addEventListener('click', () => {
        irAlPaso(i, { validar: i > paso, sinFoco: true });
      });
      refs.puntos.appendChild(punto);
    }
  }

  /* ------------------------------------------------------- slider / pasos --- */

  function ajustarAltura() {
    if (!refs.slider) return;
    const activo = pasos[paso];
    if (!activo) return;
    refs.slider.style.height = activo.offsetHeight + 'px';
  }

  function actualizarBarra() {
    const esUltimo = paso === PASOS - 1;

    if (refs.barra) refs.barra.classList.toggle('es-ultimo', esUltimo);

    if (refs.pasoTexto) {
      refs.pasoTexto.textContent = 'Paso ' + (paso + 1) + ' de ' + PASOS;
    }

    if (refs.btnSiguiente) {
      refs.btnSiguiente.textContent = esUltimo
        ? (CONFIG.textoBotonEnviar || '🎁 DEPOSITAR EN LA CAJITA')
        : 'Siguiente →';
      refs.btnSiguiente.classList.toggle('btn--grande', esUltimo);
      refs.btnSiguiente.classList.toggle('btn--depositar', esUltimo);
    }

    if (refs.btnAtras) refs.btnAtras.disabled = paso === 0;

    if (refs.puntos) {
      Array.from(refs.puntos.children).forEach((punto, indice) => {
        punto.classList.toggle('punto--activo', indice === paso);
        punto.classList.toggle('punto--hecho', indice < paso);
        if (indice === paso) punto.setAttribute('aria-current', 'step');
        else punto.removeAttribute('aria-current');
      });
    }
  }

  function aplicarPaso(opciones) {
    const config = opciones || {};

    if (refs.pista) {
      refs.pista.style.transform = 'translateX(' + (-100 * paso) + '%)';
    }

    // Sacar el foco del paso anterior antes de ocultarlo.
    const activoActual = document.activeElement;
    if (activoActual && refs.slider && refs.slider.contains(activoActual)) {
      activoActual.blur();
    }

    pasos.forEach((slide, indice) => {
      const activo = indice === paso;
      slide.classList.toggle('slide--activo', activo);
      slide.setAttribute('aria-hidden', activo ? 'false' : 'true');
      if ('inert' in slide) slide.inert = !activo;
    });

    actualizarBarra();
    ajustarAltura();

    // Llevar el foco al primer control visible del paso.
    if (!config.sinFoco) {
      const slideAqui = pasos[paso];
      const foco = slideAqui ? primerControlDe(slideAqui) : null;
      if (foco && typeof foco.focus === 'function') {
        window.setTimeout(() => foco.focus({ preventScroll: true }), 60);
      }
    }
  }

  /** Primer control visible de un paso (para el foco al navegar). */
  function primerControlDe(slide) {
    const area = slide.querySelector('textarea');
    if (area) return area;

    if (tipo === 'emoji') {
      const emoji = slide.querySelector('#listaEmojis input');
      if (emoji) return emoji;
    }

    if (tipo === 'nombre') {
      const nombre = slide.querySelector('#inputNombre');
      if (nombre) return nombre;
    }

    return slide.querySelector('button');
  }

  /** Valida todos los pasos desde el actual hasta `destino` (sin incluirlo). */
  function validarHasta(destino) {
    for (let i = paso; i < destino; i += 1) {
      const errores = validarPaso(i);
      if (errores.length) {
        if (i !== paso) {
          paso = i;
          aplicarPaso({ sinFoco: false });
        }
        mostrarErrores(errores);
        return false;
      }
    }
    return true;
  }

  function irAlPaso(destino, opciones) {
    const config = opciones || {};
    const objetivo = Math.max(0, Math.min(PASOS - 1, Number(destino)));

    if (objetivo === paso && !config.forzar) return true;

    if (config.validar && objetivo > paso) {
      limpiarMensajes();
      if (!validarHasta(objetivo)) return false;
    }

    paso = objetivo;
    aplicarPaso(config);
    return true;
  }

  function siguiente() {
    if (paso >= PASOS - 1) {
      if (!refs.form) return;
      if (typeof refs.form.requestSubmit === 'function') {
        refs.form.requestSubmit();
      } else {
        refs.form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      }
      return;
    }
    irAlPaso(paso + 1, { validar: true });
  }

  function atras() {
    irAlPaso(paso - 1);
  }

  function conectarSwipe() {
    if (!refs.slider) return;

    let inicioX = 0;
    let inicioY = 0;
    let siguiendo = false;

    refs.slider.addEventListener('touchstart', (evento) => {
      if (!evento.touches || evento.touches.length !== 1) return;
      const destino = evento.target;
      // No interferir con el texto ni con el scroll del selector de emojis.
      if (destino && destino.closest && destino.closest('textarea, input, .emojis')) {
        siguiendo = false;
        return;
      }
      inicioX = evento.touches[0].clientX;
      inicioY = evento.touches[0].clientY;
      siguiendo = true;
    }, { passive: true });

    refs.slider.addEventListener('touchend', (evento) => {
      if (!siguiendo) return;
      siguiendo = false;

      const toque = evento.changedTouches && evento.changedTouches[0];
      if (!toque) return;

      const dx = toque.clientX - inicioX;
      const dy = toque.clientY - inicioY;

      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.6) return;

      if (dx < 0) siguiente();
      else atras();
    }, { passive: true });
  }

  /* ---------------------------------------------------------- interacción --- */

  function cambiarTipo(valor, moverFoco) {
    tipo = valor;

    if (refs.panelNombre) refs.panelNombre.hidden = valor !== 'nombre';
    if (refs.panelEmoji) refs.panelEmoji.hidden = valor !== 'emoji';
    if (refs.notaAnonimo) refs.notaAnonimo.hidden = valor !== 'anonimo';

    limpiarError(refs.errorNombre, refs.inputNombre);
    limpiarError(refs.errorEmoji);

    ajustarAltura();

    if (moverFoco !== false) {
      if (valor === 'nombre' && refs.inputNombre) {
        window.setTimeout(() => refs.inputNombre.focus({ preventScroll: true }), 80);
      } else if (valor === 'emoji' && refs.listaEmojis) {
        const primero = $('input', refs.listaEmojis);
        if (primero) window.setTimeout(() => primero.focus({ preventScroll: true }), 80);
      }
    }
  }

  function actualizarContador(campo, contador) {
    if (!campo || !contador) return;

    const total = campo.value.length;
    const limite = maxCaracteres();

    contador.textContent = formatearNumero(total) + ' / ' + formatearNumero(limite);
    contador.classList.toggle('contador--cerca', total >= limite * 0.9 && total < limite);
    contador.classList.toggle('contador--lleno', total >= limite);
  }

  /* ------------------------------------------------------------ validación --- */

  function limpiarError(contenedor, campo) {
    if (contenedor) contenedor.textContent = '';
    if (campo) campo.removeAttribute('aria-invalid');
  }

  function marcarError(contenedor, campo, mensaje) {
    if (contenedor) contenedor.textContent = mensaje;
    if (campo) campo.setAttribute('aria-invalid', 'true');
  }

  /** Valida un mensaje y, si está bien, lo deja en `mensajes`. */
  function validarTexto(definicion, errores, mensajes) {
    const campo = refs[definicion.campo];
    const contenedor = refs[definicion.error];
    if (!campo) return false;

    const minimo = minimoCaracteres();
    const valor = campo.value.trim();

    if (!valor) {
      errores.push({ campo: campo, contenedor: contenedor, mensaje: definicion.vacio });
      return false;
    }

    if (valor.length < minimo) {
      errores.push({
        campo: campo,
        contenedor: contenedor,
        mensaje: definicion.corto.replace('{min}', String(minimo))
      });
      return false;
    }

    if (valor.length > maxCaracteres()) {
      errores.push({
        campo: campo,
        contenedor: contenedor,
        mensaje: 'El texto supera el máximo de ' + formatearNumero(maxCaracteres()) + ' caracteres.'
      });
      return false;
    }

    if (mensajes) mensajes[definicion.clave] = valor;
    return true;
  }

  /** Valida la identificación. Devuelve el valor a guardar ('' si hay error). */
  function validarIdentificacion(errores) {
    if (tipo === 'nombre') {
      const valor = limpiarEspacios(refs.inputNombre ? refs.inputNombre.value : '');

      if (!valor) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'Escriba su nombre o apodo, o elija “Anónimo”.'
        });
        return '';
      }
      if (valor.length < 2) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'El nombre debe tener al menos 2 caracteres.'
        });
        return '';
      }
      if (valor.length > maxNombre()) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'El nombre no puede superar los ' + maxNombre() + ' caracteres.'
        });
        return '';
      }
      if (CARACTERES_PROHIBIDOS.test(valor)) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'El nombre contiene caracteres no permitidos (< > { } \\ | `).'
        });
        return '';
      }
      return valor;
    }

    if (tipo === 'emoji') {
      if (!emojiElegido) {
        errores.push({
          campo: null,
          contenedor: refs.errorEmoji,
          mensaje: 'Elija un emoji para identificarse.'
        });
        return '';
      }
      if (!Emojis.valido(emojiElegido)) {
        errores.push({
          campo: null,
          contenedor: refs.errorEmoji,
          mensaje: 'Ese emoji no está permitido. Elija uno de la lista.'
        });
        return '';
      }
      return emojiElegido;
    }

    return 'Anónimo';
  }

  /** Errores de un paso concreto (0..3). */
  function validarPaso(indice) {
    const errores = [];

    if (indice < CAMPOS.length) {
      validarTexto(CAMPOS[indice], errores, null);
    } else {
      validarIdentificacion(errores);
    }

    return errores;
  }

  /** Validación completa: devuelve errores y los datos listos para enviar. */
  function validar() {
    const errores = [];
    const mensajes = {};

    CAMPOS.forEach((definicion) => validarTexto(definicion, errores, mensajes));

    const identificacion = validarIdentificacion(errores);

    const datos = {
      anio: Number(CONFIG.anio),
      tipoIdentificacion: tipo === 'nombre' ? 'Nombre' : tipo === 'emoji' ? 'Emoji' : 'Anónimo',
      identificacion: identificacion,
      deseo2027: mensajes.deseo2027 || '',
      aprendizaje2026: mensajes.aprendizaje2026 || '',
      consejo: mensajes.consejo || '',
      claveIdempotencia: claveIdempotencia,
      huella: huellaEquipo(),
      // Honeypot: un humano nunca lo llena (está oculto).
      sitioWeb: refs.sitioWeb ? refs.sitioWeb.value : ''
    };

    return { errores, datos };
  }

  function mostrarErrores(errores) {
    limpiarMensajes();

    errores.forEach((error) => {
      marcarError(error.contenedor, error.campo, error.mensaje);
    });

    if (errores.length === 1) {
      mostrarEstado(errores[0].mensaje, 'error');
    } else {
      mostrarEstado('Revise los ' + errores.length + ' campos marcados antes de continuar.', 'error');
    }

    const primero = errores[0];
    if (primero && primero.campo && typeof primero.campo.focus === 'function') {
      primero.campo.focus({ preventScroll: false });
    } else if (primero && primero.contenedor) {
      primero.contenedor.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function mostrarEstado(mensaje, clase) {
    if (!refs.estado) return;
    refs.estado.textContent = mensaje || '';
    refs.estado.className = 'estado' + (clase ? ' estado--' + clase : '');
  }

  function limpiarMensajes() {
    CAMPOS.forEach((definicion) => {
      limpiarError(refs[definicion.error], refs[definicion.campo]);
    });
    limpiarError(refs.errorNombre, refs.inputNombre);
    limpiarError(refs.errorEmoji);

    if (refs.estado) {
      refs.estado.textContent = '';
      refs.estado.className = 'estado';
    }
  }

  function bloquear(activo) {
    enviando = activo;

    if (refs.btnSiguiente) {
      refs.btnSiguiente.disabled = activo;
      refs.btnSiguiente.setAttribute('aria-busy', activo ? 'true' : 'false');
      refs.btnSiguiente.classList.toggle('btn--cargando', activo);
      if (activo) refs.btnSiguiente.textContent = 'Guardando su huellita…';
      else actualizarBarra();
    }
    if (refs.form) refs.form.setAttribute('aria-busy', activo ? 'true' : 'false');
  }

  /* ---------------------------------------------------------------- envío --- */

  async function enviar(evento) {
    if (evento) evento.preventDefault();
    if (enviando) return; // corta múltiples clics / Enter repetido

    // Si todavía no está en el último paso, "enviar" significa avanzar.
    if (paso < PASOS - 1) {
      irAlPaso(paso + 1, { validar: true });
      return;
    }

    limpiarMensajes();

    const { errores, datos } = validar();
    if (errores.length) {
      mostrarErrores(errores);
      return;
    }

    bloquear(true);
    mostrarEstado('Depositando su huellita en la cajita…', 'info');

    try {
      const resultado = await Api.enviarDeseo(datos);
      const aviso = String(resultado.mensaje || '');

      // Solo aquí se celebra: el backend confirmó el guardado.
      document.dispatchEvent(new CustomEvent('deseo:guardado', {
        detail: { id: resultado.id, mensaje: aviso }
      }));

      reiniciar();
      mostrarEstado('', '');
    } catch (error) {
      const mensaje = (error && error.message)
        ? error.message
        : 'No pudimos guardar su huellita. Intente nuevamente en unos segundos.';
      mostrarEstado(mensaje, 'error');
    } finally {
      bloquear(false);
    }
  }

  /* -------------------------------------------------------------- reinicio --- */

  function reiniciar() {
    if (refs.form) refs.form.reset();

    tipo = 'nombre';
    emojiElegido = '';
    claveIdempotencia = nuevoIdentificador();

    if (refs.inputNombre) refs.inputNombre.value = '';
    cambiarTipo('nombre', false);
    CAMPOS.forEach((definicion) => {
      actualizarContador(refs[definicion.campo], refs[definicion.contador]);
    });
    limpiarMensajes();

    paso = 0;
    aplicarPaso({ sinFoco: true });
  }

  /* ------------------------------------------------------------------ init --- */

  function iniciar() {
    refs = {
      form: $('#formDeseo'),
      slider: $('#slider'),
      pista: $('#pista'),
      barra: $('#barraSlider'),
      puntos: $('#puntos'),
      pasoTexto: $('#pasoTexto'),
      btnSiguiente: $('#btnSiguiente'),
      btnAtras: $('#btnAtras'),
      radiosTipo: $$('input[name="tipoIdentificacion"]'),
      panelNombre: $('#panelNombre'),
      panelEmoji: $('#panelEmoji'),
      notaAnonimo: $('#notaAnonimo'),
      inputNombre: $('#inputNombre'),
      errorNombre: $('#errorNombre'),
      listaEmojis: $('#listaEmojis'),
      errorEmoji: $('#errorEmoji'),
      estado: $('#estadoEnvio'),
      sitioWeb: $('#campoSitioWeb')
    };

    // Referencias de los tres mensajes
    CAMPOS.forEach((definicion) => {
      refs[definicion.campo] = $('#' + definicion.campo);
      refs[definicion.error] = $('#' + definicion.error);
      refs[definicion.contador] = $('#' + definicion.contador);
    });

    if (!refs.form) return;

    pasos = $$('.slide', refs.slider || document);
    claveIdempotencia = nuevoIdentificador();

    pintarEmojis();
    pintarPuntos();

    if (refs.pasoTexto) refs.pasoTexto.setAttribute('aria-live', 'polite');

    if (refs.inputNombre) {
      refs.inputNombre.setAttribute('maxlength', String(maxNombre()));
    }

    CAMPOS.forEach((definicion) => {
      const campo = refs[definicion.campo];
      if (!campo) return;

      campo.setAttribute('maxlength', String(maxCaracteres()));

      campo.addEventListener('input', () => {
        actualizarContador(campo, refs[definicion.contador]);
        limpiarError(refs[definicion.error], campo);
      });

      actualizarContador(campo, refs[definicion.contador]);
    });

    refs.radiosTipo.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) cambiarTipo(radio.value, true);
      });
    });

    if (refs.inputNombre) {
      refs.inputNombre.addEventListener('input', () => {
        limpiarError(refs.errorNombre, refs.inputNombre);
      });
    }

    if (refs.listaEmojis) {
      refs.listaEmojis.addEventListener('change', (evento) => {
        const objetivo = evento.target;
        if (objetivo && objetivo.name === 'identificacionEmoji') {
          emojiElegido = objetivo.value;
          limpiarError(refs.errorEmoji);
        }
      });
    }

    if (refs.btnSiguiente) refs.btnSiguiente.addEventListener('click', siguiente);
    if (refs.btnAtras) refs.btnAtras.addEventListener('click', atras);

    refs.form.addEventListener('submit', enviar);
    conectarSwipe();

    window.addEventListener('resize', () => {
      window.clearTimeout(temporizadorAltura);
      temporizadorAltura = window.setTimeout(ajustarAltura, 150);
    }, { passive: true });

    // Estado inicial
    const seleccionado = refs.radiosTipo.find((radio) => radio.checked);
    cambiarTipo(seleccionado ? seleccionado.value : 'nombre', false);

    paso = 0;
    aplicarPaso({ sinFoco: true });
  }

  return { iniciar, reiniciar, enviar, irAlPaso, siguiente, atras };
})();
