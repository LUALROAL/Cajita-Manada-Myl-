/* ============================================================================
   FORMULARIO — Tres mensajes, identificación y depósito en la cajita
   ----------------------------------------------------------------------------
   Responsabilidades:
   - Pintar emojis desde CONFIG.
   - Alternar el tipo de identificación (nombre / emoji / anónimo).
   - Contadores y validaciones de los tres mensajes en tiempo real.
   - Envío con bloqueo anti-doble-clic, spinner y mensajes de error claros.
   - Emitir "deseo:guardado" SOLO cuando el backend confirmó el guardado.
   ========================================================================== */

const Formulario = (() => {
  'use strict';

  const $ = (sel, raiz) => (raiz || document).querySelector(sel);
  const $$ = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));

  // Caracteres que no se aceptan en el nombre (evita etiquetas y ruido).
  const CARACTERES_PROHIBIDOS = /[<>{}\\|`]/;

  /**
   * Los tres mensajes obligatorios.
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

  let refs = {};
  let tipo = 'nombre';
  let emojiElegido = '';
  let enviando = false;
  let claveIdempotencia = '';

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

  /* ---------------------------------------------------------- interacción --- */

  function cambiarTipo(valor, moverFoco) {
    tipo = valor;

    if (refs.panelNombre) refs.panelNombre.hidden = valor !== 'nombre';
    if (refs.panelEmoji) refs.panelEmoji.hidden = valor !== 'emoji';
    if (refs.notaAnonimo) refs.notaAnonimo.hidden = valor !== 'anonimo';

    limpiarError(refs.errorNombre, refs.inputNombre);
    limpiarError(refs.errorEmoji);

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

  function validar() {
    const errores = [];
    const mensajes = {};
    const minimo = minimoCaracteres();

    // --- Los tres mensajes ---
    CAMPOS.forEach((definicion) => {
      const campo = refs[definicion.campo];
      const contenedor = refs[definicion.error];
      if (!campo) return;

      const valor = campo.value.trim();

      if (!valor) {
        errores.push({ campo: campo, contenedor: contenedor, mensaje: definicion.vacio });
        return;
      }

      if (valor.length < minimo) {
        errores.push({
          campo: campo,
          contenedor: contenedor,
          mensaje: definicion.corto.replace('{min}', String(minimo))
        });
        return;
      }

      if (valor.length > maxCaracteres()) {
        errores.push({
          campo: campo,
          contenedor: contenedor,
          mensaje: 'El texto supera el máximo de ' + formatearNumero(maxCaracteres()) + ' caracteres.'
        });
        return;
      }

      mensajes[definicion.clave] = valor;
    });

    // --- Identificación ---
    let identificacion = '';

    if (tipo === 'nombre') {
      const valor = limpiarEspacios(refs.inputNombre ? refs.inputNombre.value : '');

      if (!valor) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'Escriba su nombre o apodo, o elija “Anónimo”.'
        });
      } else if (valor.length < 2) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'El nombre debe tener al menos 2 caracteres.'
        });
      } else if (valor.length > maxNombre()) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'El nombre no puede superar los ' + maxNombre() + ' caracteres.'
        });
      } else if (CARACTERES_PROHIBIDOS.test(valor)) {
        errores.push({
          campo: refs.inputNombre,
          contenedor: refs.errorNombre,
          mensaje: 'El nombre contiene caracteres no permitidos (< > { } \\ | `).'
        });
      } else {
        identificacion = valor;
      }
    } else if (tipo === 'emoji') {
      if (!emojiElegido) {
        errores.push({
          campo: null,
          contenedor: refs.errorEmoji,
          mensaje: 'Elija un emoji para identificarse.'
        });
      } else if (!Emojis.valido(emojiElegido)) {
        errores.push({
          campo: null,
          contenedor: refs.errorEmoji,
          mensaje: 'Ese emoji no está permitido. Elija uno de la lista.'
        });
      } else {
        identificacion = emojiElegido;
      }
    } else {
      identificacion = 'Anónimo';
    }

    const datos = {
      anio: Number(CONFIG.anio),
      tipoIdentificacion: tipo === 'nombre' ? 'Nombre' : tipo === 'emoji' ? 'Emoji' : 'Anónimo',
      identificacion: identificacion,
      deseo2027: mensajes.deseo2027 || '',
      aprendizaje2026: mensajes.aprendizaje2026 || '',
      consejo: mensajes.consejo || '',
      claveIdempotencia: claveIdempotencia,
      huella: huellaEquipo(),
      // Honeypot: un humano nunca lo llena (está oculto). Si llega con texto,
      // el backend responde "ok" sin guardar.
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

    if (refs.botonEnviar) {
      refs.botonEnviar.disabled = activo;
      refs.botonEnviar.setAttribute('aria-busy', activo ? 'true' : 'false');
      refs.botonEnviar.classList.toggle('btn--cargando', activo);
    }
    if (refs.form) refs.form.setAttribute('aria-busy', activo ? 'true' : 'false');
    if (refs.textoBoton) {
      refs.textoBoton.textContent = activo
        ? 'Guardando su huellita…'
        : (CONFIG.textoBotonEnviar || '🎁 DEPOSITAR EN LA CAJITA');
    }
  }

  /* ---------------------------------------------------------------- envío --- */

  async function enviar(evento) {
    if (evento) evento.preventDefault();
    if (enviando) return; // corta múltiples clics / Enter repetido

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
  }

  /* ------------------------------------------------------------------ init --- */

  function iniciar() {
    refs = {
      form: $('#formDeseo'),
      radiosTipo: $$('input[name="tipoIdentificacion"]'),
      panelNombre: $('#panelNombre'),
      panelEmoji: $('#panelEmoji'),
      notaAnonimo: $('#notaAnonimo'),
      inputNombre: $('#inputNombre'),
      errorNombre: $('#errorNombre'),
      listaEmojis: $('#listaEmojis'),
      errorEmoji: $('#errorEmoji'),
      botonEnviar: $('#btnEnviar'),
      textoBoton: $('#textoBotonEnviar'),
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

    claveIdempotencia = nuevoIdentificador();

    pintarEmojis();

    if (refs.inputNombre) {
      refs.inputNombre.setAttribute('maxlength', String(maxNombre()));
    }
    if (refs.textoBoton) {
      refs.textoBoton.textContent = CONFIG.textoBotonEnviar || '🎁 DEPOSITAR EN LA CAJITA';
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

    refs.form.addEventListener('submit', enviar);

    // Estado inicial según la configuración.
    const seleccionado = refs.radiosTipo.find((radio) => radio.checked);
    cambiarTipo(seleccionado ? seleccionado.value : 'nombre', false);
  }

  return { iniciar, reiniciar, enviar };
})();
