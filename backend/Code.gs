/*******************************************************************************
 * LA ÚLTIMA CAJITA DEL AÑO — BACKEND (Google Apps Script)
 * Manada Milú · 2027
 * -----------------------------------------------------------------------------
 * Qué hace:
 *   1. Recibe las huellitas por POST (desde GitHub Pages): deseo 2027,
 *      aprendizaje 2026 y consejo.
 *   2. Valida TODO nuevamente del lado del servidor (el frontend no es confiable).
 *   3. Genera el ID y la fecha/hora en el servidor, con zona America/Bogota.
 *   4. Controla la concurrencia con LockService y evita duplicados con
 *      idempotencia + límite simple de envíos por navegador.
 *   5. Expone el estado de la cajita (abierta/cerrada) por GET.
 *   6. Agrega un menú de administración dentro de la hoja: resumen, búsqueda,
 *      filtros, eliminación, exportación CSV y cierre de la cajita.
 *   7. MIGRA la estructura anterior (9 columnas con Categoria/Deseo) a la nueva
 *      (10 columnas) sin perder datos: siempre crea una pestaña de respaldo.
 *
 * Privacidad:
 *   - No se almacenan IPs ni datos personales innecesarios.
 *   - Los registros NO son accesibles públicamente: solo quien tenga acceso a
 *     la hoja de cálculo puede leerlos.
 *   - El Web App solo acepta escrituras y consulta de estado; nunca devuelve
 *     los mensajes guardados.
 *
 * Configuración: ver README.md, pasos 3 a 6.
 ******************************************************************************/

/* =============================== CONFIGURACIÓN ============================= */

var CFG = {
  // Nombre de la pestaña donde se guardan las huellitas.
  HOJA_DATOS: 'Deseos_2027',

  // Pestaña técnica para registrar errores (sin datos personales).
  HOJA_ERRORES: 'Errores',

  // Columnas exactas de la hoja. No cambiar el orden sin migrar los datos.
  CABECERAS: [
    'ID',
    'Fecha',
    'Hora',
    'Año',
    'TipoIdentificacion',
    'Identificacion',
    'Deseo2027',
    'Aprendizaje2026',
    'Consejo',
    'Estado'
  ],

  // Estructura de la versión anterior (sirve para migrar sin perder datos).
  CABECERAS_ANTERIORES: [
    'ID',
    'Fecha',
    'Hora',
    'Año',
    'TipoIdentificacion',
    'Identificacion',
    'Categoria',
    'Deseo',
    'Estado'
  ],

  // Zona horaria oficial de la dinámica.
  TZ: 'America/Bogota',

  // Año por defecto (se puede sobreescribir con la propiedad ANIO).
  ANIO: 2027,

  // Límites de longitud (cada mensaje por separado).
  MAX_TEXTO: 2000,
  MAX_NOMBRE: 40,
  MAX_PETICION_BYTES: 20000,

  // Los tres mensajes obligatorios.
  CAMPOS_TEXTO: [
    { clave: 'deseo2027', etiqueta: 'El deseo para el 2027' },
    { clave: 'aprendizaje2026', etiqueta: 'El aprendizaje del 2026' },
    { clave: 'consejo', etiqueta: 'El consejo para la comunidad' }
  ],

  // Valores permitidos.
  TIPOS: ['Nombre', 'Emoji', 'Anónimo'],

  // Debe coincidir EXACTAMENTE con CONFIG.emojis de js/config.js.
  EMOJIS: [
    '❤️', '🦋', '🌻', '🌙', '⭐', '🐻', '🐼', '🦁', '🐘', '🦄',
    '🐱', '🐶', '🐸', '🐧', '🐢', '🦊', '🌈', '🔥', '🚀', '👑',
    '💎', '🌸', '🍀', '🎉', '✨', '🌟', '🎯', '🎈', '🕊️', '🌺',
    '🐬', '🦉', '🌞', '🍓', '🎸', '⚽', '📚', '🏆', '🧿', '🌊'
  ],

  // Protección básica anti-abuso.
  MAX_ENVIOS_POR_HORA: 10,     // por huella de navegador
  MINUTOS_LIMITE: 60,
  SEGUNDOS_IDEMPOTENCIA: 21600 // 6 horas
};

/* =========================== PROPIEDADES DEL SCRIPT ======================= */

/** Lee una Script Property con valor por defecto. */
function propiedad_(clave, porDefecto) {
  var valor = PropertiesService.getScriptProperties().getProperty(clave);
  if (valor === null || valor === undefined || valor === '') return porDefecto;
  return valor;
}

/** ¿La cajita está abierta para recibir huellitas? */
function dinamicaAbierta_() {
  var valor = String(propiedad_('DINAMICA_ABIERTA', 'true')).toLowerCase().trim();
  return valor === 'true' || valor === 'si' || valor === 'sí' || valor === '1';
}

/** Año de la dinámica, configurable por Script Property ANIO. */
function anioDinamica_() {
  var valor = Number(propiedad_('ANIO', CFG.ANIO));
  if (!isFinite(valor) || valor < 2000 || valor > 2100) return CFG.ANIO;
  return Math.floor(valor);
}

/** Año que se despide (solo informativo en el backend). */
function anioAnterior_() {
  var valor = Number(propiedad_('ANIO_ANTERIOR', anioDinamica_() - 1));
  if (!isFinite(valor) || valor < 2000 || valor > 2100) return anioDinamica_() - 1;
  return Math.floor(valor);
}

/** Abre el libro de cálculo: por SPREADSHEET_ID o el libro contenedor. */
function libroDatos_() {
  var id = String(propiedad_('SPREADSHEET_ID', '')).trim();

  if (id) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (error) {
      throw new Error(
        'No se pudo abrir la hoja de cálculo con el SPREADSHEET_ID configurado. ' +
        'Verifique el ID y los permisos de la cuenta.'
      );
    }
  }

  var activo = SpreadsheetApp.getActiveSpreadsheet();
  if (activo) return activo;

  throw new Error(
    'Falta la propiedad SPREADSHEET_ID y el script no está vinculado a una hoja ' +
    'de cálculo. Ejecute inicializarHoja() desde un script vinculado o configure ' +
    'la propiedad con el ID de la hoja.'
  );
}

/* ================================ WEB APP ================================= */

/**
 * GET: solo entrega estado público. Nunca devuelve las huellitas.
 * Ejemplos:
 *   .../exec?accion=estado
 */
function doGet(e) {
  var accion = e && e.parameter && e.parameter.accion ? String(e.parameter.accion) : 'estado';

  if (accion === 'estado' || accion === 'health') {
    return respuestaJson_({
      ok: true,
      abierto: dinamicaAbierta_(),
      anio: anioDinamica_(),
      anioAnterior: anioAnterior_(),
      mensaje: dinamicaAbierta_() ? 'Cajita abierta' : 'Cajita cerrada',
      hora: Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss')
    });
  }

  return respuestaJson_({
    ok: false,
    codigo: 'ACCION_INVALIDA',
    mensaje: 'Acción no reconocida.'
  });
}

/**
 * POST: recibe una huellita en JSON (enviado como text/plain para evitar preflight).
 * Respuesta: { ok: true, id, mensaje } ó { ok: false, codigo, mensaje }.
 */
function doPost(e) {
  try {
    if (!e || !e.postData || typeof e.postData.contents !== 'string' || !e.postData.contents) {
      return respuestaJson_({
        ok: false,
        codigo: 'SIN_DATOS',
        mensaje: 'No se recibieron datos para guardar.'
      });
    }

    var crudo = e.postData.contents;

    if (crudo.length > CFG.MAX_PETICION_BYTES) {
      return respuestaJson_({
        ok: false,
        codigo: 'PETICION_GRANDE',
        mensaje: 'La solicitud es demasiado grande.'
      });
    }

    var datos;
    try {
      datos = JSON.parse(crudo);
    } catch (error) {
      return respuestaJson_({
        ok: false,
        codigo: 'JSON_INVALIDO',
        mensaje: 'El formato de los datos no es válido.'
      });
    }

    return guardarDeseo_(datos);

  } catch (error) {
    registrarError_('doPost', error);
    return respuestaJson_({
      ok: false,
      codigo: 'ERROR_INTERNO',
      mensaje: 'Ocurrió un error al guardar su huellita. Intente de nuevo en un momento.'
    });
  }
}

/** Lógica central de guardado. */
function guardarDeseo_(datos) {
  if (!datos || typeof datos !== 'object') {
    return respuestaJson_({
      ok: false,
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Los datos enviados no son válidos.'
    });
  }

  // Honeypot: si el campo oculto viene con texto, es un bot.
  // Respondemos "ok" para no darle pistas, pero NO guardamos nada.
  if (String(datos.sitioWeb === undefined || datos.sitioWeb === null ? '' : datos.sitioWeb).trim() !== '') {
    return respuestaJson_({ ok: true, id: '', mensaje: 'Huellita recibida.' });
  }

  if (!dinamicaAbierta_()) {
    return respuestaJson_({
      ok: false,
      codigo: 'DINAMICA_CERRADA',
      mensaje: 'La cajita está cerrada: no se reciben más huellitas.'
    });
  }

  var anio = anioDinamica_();
  if (datos.anio !== undefined && datos.anio !== null && Number(datos.anio) !== anio) {
    return respuestaJson_({
      ok: false,
      codigo: 'ANIO_INVALIDO',
      mensaje: 'El año del mensaje no corresponde a la dinámica actual.'
    });
  }

  // Validación y saneamiento del servidor.
  var validacion = validarPayload_(datos);
  if (!validacion.ok) {
    return respuestaJson_({
      ok: false,
      codigo: validacion.codigo,
      mensaje: validacion.mensaje
    });
  }

  var cache = CacheService.getScriptCache();
  var claveIdem = normalizarClave_(datos.claveIdempotencia);

  // Idempotencia: si la misma clave ya se guardó, devolvemos el mismo ID.
  if (claveIdem) {
    var idPrevio = cache.get('idem_' + claveIdem);
    if (idPrevio) {
      return respuestaJson_({
        ok: true,
        id: idPrevio,
        duplicado: true,
        mensaje: 'Su huellita ya había sido guardada.'
      });
    }
  }

  // Límite simple de envíos por navegador (sin guardar IPs ni datos personales).
  if (!consumirLimite_(datos.huella)) {
    return respuestaJson_({
      ok: false,
      codigo: 'DEMASIADOS_ENVIOS',
      mensaje: 'Ha dejado varias huellitas seguidas. Espere unos minutos e intente de nuevo.'
    });
  }

  // Concurrencia: una sola escritura a la vez.
  // 15 s: menos que el timeout del frontend (20 s) para responder con un
  // mensaje claro antes de que el navegador aborte la petición.
  var bloqueo = LockService.getScriptLock();
  var obtuvoBloqueo = false;

  try {
    obtuvoBloqueo = bloqueo.tryLock(15000);
  } catch (error) {
    obtuvoBloqueo = false;
  }

  if (!obtuvoBloqueo) {
    return respuestaJson_({
      ok: false,
      codigo: 'OCUPADO',
      mensaje: 'La cajita está ocupada en este momento. Intente de nuevo en unos segundos.'
    });
  }

  try {
    var hoja = obtenerHojaDatos_();
    var ahora = new Date();
    var id = generarId_();

    var valores = [
      id,
      Utilities.formatDate(ahora, CFG.TZ, 'yyyy-MM-dd'),
      Utilities.formatDate(ahora, CFG.TZ, 'HH:mm:ss'),
      anio,
      validacion.tipo,
      validacion.identificacion,
      validacion.deseo2027,
      validacion.aprendizaje2026,
      validacion.consejo,
      'Activo'
    ];

    var fila = hoja.getLastRow() + 1;
    var rango = hoja.getRange(fila, 1, 1, CFG.CABECERAS.length);

    // Formato texto plano: evita que Sheets interprete =, +, -, @ como fórmula
    // (protección contra inyección de fórmulas).
    rango.setNumberFormat('@');
    rango.setValues([valores]);

    if (claveIdem) {
      cache.put('idem_' + claveIdem, id, CFG.SEGUNDOS_IDEMPOTENCIA);
    }

    return respuestaJson_({
      ok: true,
      id: id,
      mensaje: '¡Huellita guardada!'
    });

  } catch (error) {
    registrarError_('guardarDeseo_', error);

    var detalle = String(error && error.message ? error.message : '');
    var mensajeUsuario = /estructura anterior|encabezados/i.test(detalle)
      ? 'La cajita aún no está lista. Avisa a la administradora de la Manada, por favor.'
      : 'No pudimos guardar su huellita. Intente nuevamente en unos segundos.';

    return respuestaJson_({
      ok: false,
      codigo: 'ERROR_GUARDADO',
      mensaje: mensajeUsuario
    });
  } finally {
    try {
      bloqueo.releaseLock();
    } catch (error) {
      // Sin acción: el bloqueo se libera solo al terminar la ejecución.
    }
  }
}

/* ============================== VALIDACIONES ============================== */

/**
 * Normaliza el tipo de identificación. Acepta "emoji", "Emoji", "anónimo",
 * "Anonimo", etc., y devuelve la etiqueta oficial o cadena vacía.
 */
function normalizarTipo_(valor) {
  var texto = String(valor === undefined || valor === null ? '' : valor)
    .trim()
    .toLowerCase()
    .replace(/[áà]/g, 'a')
    .replace(/[éè]/g, 'e')
    .replace(/[íì]/g, 'i')
    .replace(/[óò]/g, 'o')
    .replace(/[úù]/g, 'u');

  if (texto === 'nombre') return 'Nombre';
  if (texto === 'emoji') return 'Emoji';
  if (texto === 'anonimo') return 'Anónimo';
  return '';
}

/**
 * Valida y normaliza el payload del participante.
 * @return {{ok:boolean, codigo:(string|undefined), mensaje:(string|undefined),
 *           tipo:(string|undefined), identificacion:(string|undefined),
 *           deseo2027:(string|undefined), aprendizaje2026:(string|undefined),
 *           consejo:(string|undefined)}}
 */
function validarPayload_(datos) {
  // --- Tipo de identificación ---
  var tipo = normalizarTipo_(datos.tipoIdentificacion);

  if (!tipo) {
    return { ok: false, codigo: 'TIPO_INVALIDO', mensaje: 'El tipo de identificación no es válido.' };
  }

  var identificacion = '';

  if (tipo === 'Nombre') {
    // Se normaliza SIN truncar: si excede el límite se rechaza.
    identificacion = normalizarTexto_(datos.identificacion);

    if (identificacion.length < 2) {
      return { ok: false, codigo: 'NOMBRE_CORTO', mensaje: 'Escriba un nombre de al menos 2 caracteres.' };
    }
    if (identificacion.length > CFG.MAX_NOMBRE) {
      return {
        ok: false,
        codigo: 'NOMBRE_LARGO',
        mensaje: 'El nombre no puede superar los ' + CFG.MAX_NOMBRE + ' caracteres.'
      };
    }
    if (/[<>{}|`\\]/.test(identificacion)) {
      return { ok: false, codigo: 'NOMBRE_INVALIDO', mensaje: 'El nombre contiene caracteres no permitidos.' };
    }
  } else if (tipo === 'Emoji') {
    identificacion = String(datos.identificacion === undefined ? '' : datos.identificacion).trim();

    if (CFG.EMOJIS.indexOf(identificacion) === -1) {
      return { ok: false, codigo: 'EMOJI_INVALIDO', mensaje: 'El emoji seleccionado no está permitido.' };
    }
  } else {
    identificacion = 'Anónimo';
  }

  // --- Los tres mensajes ---
  var mensajes = {};

  for (var i = 0; i < CFG.CAMPOS_TEXTO.length; i += 1) {
    var definicion = CFG.CAMPOS_TEXTO[i];
    var valor = String(datos[definicion.clave] === undefined || datos[definicion.clave] === null
      ? ''
      : datos[definicion.clave]);

    valor = normalizarTexto_(valor.replace(/\r\n/g, '\n').replace(/\r/g, '\n'));

    if (!valor) {
      return {
        ok: false,
        codigo: 'CAMPO_VACIO',
        mensaje: definicion.etiqueta + ' es obligatorio.'
      };
    }

    if (valor.length > CFG.MAX_TEXTO) {
      return {
        ok: false,
        codigo: 'TEXTO_LARGO',
        mensaje: definicion.etiqueta + ' supera el máximo de ' + CFG.MAX_TEXTO + ' caracteres.'
      };
    }

    if (esRepetitivo_(valor)) {
      return {
        ok: false,
        codigo: 'TEXTO_REPETITIVO',
        mensaje: 'Uno de sus mensajes parece repetitivo. Escríbalo con sus propias palabras.'
      };
    }

    mensajes[definicion.clave] = valor;
  }

  return {
    ok: true,
    tipo: tipo,
    identificacion: identificacion,
    deseo2027: mensajes.deseo2027,
    aprendizaje2026: mensajes.aprendizaje2026,
    consejo: mensajes.consejo
  };
}

/** Normaliza texto: quita caracteres de control, colapsa espacios, recorta. */
function normalizarTexto_(valor, maximo) {
  var texto = String(valor === undefined || valor === null ? '' : valor);

  texto = texto
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (maximo && texto.length > maximo) {
    texto = texto.slice(0, maximo).trim();
  }

  return texto;
}

/** Detecta textos con un mismo carácter repetido de forma excesiva. */
function esRepetitivo_(texto) {
  var limpio = String(texto).replace(/\s+/g, '');
  if (limpio.length < 24) return false;

  var conteo = {};
  var maximo = 0;

  for (var i = 0; i < limpio.length; i += 1) {
    var c = limpio.charAt(i);
    conteo[c] = (conteo[c] || 0) + 1;
    if (conteo[c] > maximo) maximo = conteo[c];
  }

  return maximo / limpio.length > 0.7;
}

/** Normaliza la clave de idempotencia a un valor seguro para CacheService. */
function normalizarClave_(valor) {
  var texto = String(valor === undefined || valor === null ? '' : valor).trim();
  if (!texto) return '';
  return texto.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
}

/* ============================ ANTI-SPAM BÁSICO ============================ */

/**
 * Cuenta envíos por huella de navegador. La huella es un identificador aleatorio
 * del frontend; no identifica personas ni guarda IPs.
 * @return {boolean} true si puede continuar.
 */
function consumirLimite_(huella) {
  try {
    var cache = CacheService.getScriptCache();
    var hash = hash_(String(huella === undefined || huella === null ? '' : huella) || 'anonimo');
    var clave = 'rl_' + hash;
    var segundos = CFG.MINUTOS_LIMITE * 60;
    var actual = Number(cache.get(clave) || 0);

    if (actual >= CFG.MAX_ENVIOS_POR_HORA) return false;

    cache.put(clave, String(actual + 1), segundos);
    return true;
  } catch (error) {
    // Si el caché falla, no bloqueamos a los participantes legítimos.
    return true;
  }
}

/** Hash corto (SHA-256 en hexadecimal, 24 caracteres). */
function hash_(texto) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(texto),
    Utilities.Charset.UTF_8
  );

  var hex = '';
  for (var i = 0; i < bytes.length; i += 1) {
    var valor = (bytes[i] + 256) % 256;
    hex += (valor < 16 ? '0' : '') + valor.toString(16);
  }

  return hex.slice(0, 24);
}

/* ============================== HOJA DE DATOS ============================= */

/** ID único generado en el servidor. */
function generarId_() {
  var marca = Date.now().toString(36).toUpperCase();
  var azar = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
  return 'H-' + marca + '-' + azar;
}

/** Devuelve la hoja de datos, creándola si hace falta. */
function obtenerHojaDatos_() {
  var libro = libroDatos_();
  var hoja = libro.getSheetByName(CFG.HOJA_DATOS);

  if (!hoja) {
    hoja = crearHojaDatos_(libro);
  } else {
    // Sin permiso de migración: si detecta la estructura antigua con datos,
    // avisa en lugar de tocar nada durante una participación.
    asegurarEstructura_(hoja, false);
  }

  return hoja;
}

/** Crea la pestaña de datos con encabezados, formatos y filtros. */
function crearHojaDatos_(libro) {
  var hoja = libro.insertSheet(CFG.HOJA_DATOS);

  escribirCabeceras_(hoja);
  formatearHojaDatos_(hoja);
  return hoja;
}

/** Escribe los encabezados de la estructura actual. */
function escribirCabeceras_(hoja) {
  hoja.getRange(1, 1, 1, CFG.CABECERAS.length)
    .setNumberFormat('@')
    .setValues([CFG.CABECERAS]);
}

/**
 * Estado de la estructura de una hoja:
 * 'vacia' | 'actual' | 'anterior' | 'desconocida'
 */
function estadoEstructura_(hoja) {
  var columnas = Math.max(hoja.getLastColumn(), CFG.CABECERAS.length);
  var fila1 = hoja.getRange(1, 1, 1, columnas).getValues()[0];
  var actuales = fila1.map(function (valor) { return String(valor).trim(); });

  while (actuales.length && actuales[actuales.length - 1] === '') actuales.pop();

  if (!actuales.length) return 'vacia';
  if (coincidenCabeceras_(actuales, CFG.CABECERAS)) return 'actual';
  if (coincidenCabeceras_(actuales, CFG.CABECERAS_ANTERIORES)) return 'anterior';
  return 'desconocida';
}

function coincidenCabeceras_(actuales, esperadas) {
  if (actuales.length !== esperadas.length) return false;
  for (var i = 0; i < esperadas.length; i += 1) {
    if (actuales[i] !== esperadas[i]) return false;
  }
  return true;
}

/**
 * Garantiza que la hoja tenga la estructura correcta.
 * @param {Sheet} hoja
 * @param {boolean} permitirMigracion si true, migra la estructura anterior
 *        (siempre creando antes una copia de respaldo).
 */
function asegurarEstructura_(hoja, permitirMigracion) {
  var estado = estadoEstructura_(hoja);

  if (estado === 'vacia') {
    escribirCabeceras_(hoja);
    formatearHojaDatos_(hoja);
    return { migrado: false };
  }

  if (estado === 'actual') return { migrado: false };

  if (estado === 'anterior') {
    if (!permitirMigracion) {
      throw new Error(
        'La hoja "' + CFG.HOJA_DATOS + '" todavía tiene la estructura anterior ' +
        '(Categoria/Deseo). Abra el menú "Cajita ' + anioDinamica_() + '" y ejecute ' +
        '"Inicializar o reparar hoja" para migrarla. Se creará un respaldo automático.'
      );
    }
    return migrarEstructura_(hoja);
  }

  throw new Error(
    'Los encabezados de la hoja "' + CFG.HOJA_DATOS + '" no coinciden con la ' +
    'estructura esperada. Revise la fila 1 o use una hoja nueva.'
  );
}

/**
 * Migra la estructura anterior (9 columnas) a la nueva (10 columnas):
 *  - Copia toda la hoja a una pestaña de respaldo con fecha y hora.
 *  - Mueve el antiguo "Deseo" a "Deseo2027".
 *  - Deja "Aprendizaje2026" y "Consejo" vacíos en los registros antiguos.
 *  - Conserva "Estado".
 * No se sobrescribe ni se elimina ningún dato.
 */
function migrarEstructura_(hoja) {
  var libro = hoja.getParent();
  var ultima = hoja.getLastRow();
  var datos = ultima > 1
    ? hoja.getRange(2, 1, ultima - 1, CFG.CABECERAS_ANTERIORES.length).getValues()
    : [];

  var marca = Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd_HHmmss');
  var respaldo = hoja.copyTo(libro);
  respaldo.setName(CFG.HOJA_DATOS + '_respaldo_' + marca);

  var nuevas = datos.map(function (fila) {
    return [
      fila[0],                            // ID
      fila[1],                            // Fecha
      fila[2],                            // Hora
      fila[3],                            // Año
      fila[4],                            // TipoIdentificacion
      fila[5],                            // Identificacion
      fila[7] === undefined ? '' : fila[7], // Deseo anterior → Deseo2027
      '',                                 // Aprendizaje2026 (no existía)
      '',                                 // Consejo (no existía)
      fila[8] === undefined || String(fila[8]).trim() === '' ? 'Activo' : fila[8]
    ];
  });

  hoja.clear();
  escribirCabeceras_(hoja);

  if (nuevas.length) {
    hoja.getRange(2, 1, nuevas.length, CFG.CABECERAS.length)
      .setNumberFormat('@')
      .setValues(nuevas);
  }

  formatearHojaDatos_(hoja);

  console.log('Migración completada. Respaldo: ' + respaldo.getName() +
    '. Filas migradas: ' + nuevas.length);

  return { migrado: true, filas: nuevas.length, respaldo: respaldo.getName() };
}

/** Formato visual de la hoja de datos (encabezado dorado, texto plano, filtros). */
function formatearHojaDatos_(hoja) {
  var libro = hoja.getParent();
  libro.setSpreadsheetTimeZone(CFG.TZ);

  var encabezado = hoja.getRange(1, 1, 1, CFG.CABECERAS.length);
  encabezado
    .setBackground('#1a1333')
    .setFontColor('#f3d38a')
    .setFontWeight('bold')
    .setVerticalAlignment('middle')
    .setHorizontalAlignment('center')
    .setWrap(false);

  hoja.setRowHeight(1, 34);
  hoja.setFrozenRows(1);

  // Todo el cuerpo como texto plano: evita que se evalúen fórmulas.
  var filas = Math.max(hoja.getMaxRows() - 1, 1);
  hoja.getRange(2, 1, filas, CFG.CABECERAS.length).setNumberFormat('@');

  // Anchos de columna legibles.
  var anchos = [190, 95, 85, 65, 150, 160, 420, 420, 420, 95];
  for (var i = 0; i < anchos.length; i += 1) {
    hoja.setColumnWidth(i + 1, anchos[i]);
  }

  // Los tres mensajes con ajuste de texto para leer cómodo.
  for (var columna = 7; columna <= 9; columna += 1) {
    hoja.getRange(2, columna, filas, 1).setWrap(true).setVerticalAlignment('top');
  }

  // Validación de datos en Estado.
  var validacionEstado = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Activo', 'Eliminado'], true)
    .setAllowInvalid(false)
    .build();
  hoja.getRange(2, 10, filas, 1).setDataValidation(validacionEstado);

  // Filtro nativo en la tabla.
  var rangoFiltro = hoja.getRange(1, 1, Math.max(hoja.getLastRow(), 2), CFG.CABECERAS.length);
  if (!rangoFiltro.getFilter()) {
    rangoFiltro.createFilter();
  }
}

/* =========================== RESPUESTAS Y ERRORES ======================== */

/** Respuesta JSON estándar del Web App. */
function respuestaJson_(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Registra errores técnicos en una pestaña aparte, sin datos personales.
 * Si algo falla al registrar, se usa console.error y se continúa.
 */
function registrarError_(contexto, error) {
  var mensaje = error && error.message ? String(error.message) : String(error);
  var traza = error && error.stack ? String(error.stack) : '';
  var momento = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss');

  try {
    var libro = libroDatos_();
    var hoja = libro.getSheetByName(CFG.HOJA_ERRORES);

    if (!hoja) {
      hoja = libro.insertSheet(CFG.HOJA_ERRORES);
      hoja.getRange(1, 1, 1, 4).setValues([['Fecha', 'Contexto', 'Mensaje', 'Traza']]);
      hoja.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#1a1333').setFontColor('#f3d38a');
      hoja.setFrozenRows(1);
      hoja.setColumnWidth(1, 160);
      hoja.setColumnWidth(2, 140);
      hoja.setColumnWidth(3, 420);
      hoja.setColumnWidth(4, 520);
    }

    hoja.appendRow([
      momento,
      String(contexto || ''),
      mensaje.slice(0, 500),
      traza.slice(0, 900)
    ]);

    // Mantener la pestaña pequeña: máximo 500 registros.
    var sobrantes = hoja.getLastRow() - 500;
    if (sobrantes > 1) {
      hoja.deleteRows(2, sobrantes - 1);
    }
  } catch (fallo) {
    console.error('Error en ' + contexto + ': ' + mensaje);
  }
}

/* ========================= MENÚ DE ADMINISTRACIÓN ======================== */

function onOpen() {
  var ui = SpreadsheetApp.getUi();

  ui.createMenu('Cajita ' + anioDinamica_())
    .addItem('📊 Ver resumen', 'mostrarResumen')
    .addSeparator()
    .addItem('🔍 Buscar en los tres mensajes', 'buscarTexto')
    .addItem('🎭 Filtrar por tipo de identificación', 'filtrarPorTipo')
    .addItem('📅 Filtrar por fecha', 'filtrarPorFecha')
    .addItem('🧹 Quitar todos los filtros', 'quitarFiltros')
    .addSeparator()
    .addItem('🗑️ Marcar filas seleccionadas como eliminadas', 'marcarEliminados')
    .addItem('🔥 Eliminar definitivamente los marcados', 'purgarEliminados')
    .addItem('📤 Exportar huellitas activas a CSV', 'exportarCSV')
    .addSeparator()
    .addItem('🔓 Abrir / cerrar la cajita', 'alternarDinamica')
    .addItem('✅ Inicializar o reparar hoja', 'inicializarHoja')
    .addItem('⚙️ Configurar propiedades', 'configurarPropiedades')
    .addItem('❓ Ayuda y estado', 'mostrarAyuda')
    .addToUi();
}

/**
 * Prepara (o repara) la hoja: encabezados, formatos, filtros y propiedades.
 * Si encuentra la estructura anterior, la migra creando antes un respaldo.
 * Ejecutar una vez después de pegar el código.
 */
function inicializarHoja() {
  var libro = libroDatos_();
  var propiedades = PropertiesService.getScriptProperties();
  var resultado = { migrado: false };

  propiedades.setProperty('SPREADSHEET_ID', libro.getId());

  if (!propiedades.getProperty('ANIO')) {
    propiedades.setProperty('ANIO', String(CFG.ANIO));
  }
  if (!propiedades.getProperty('ANIO_ANTERIOR')) {
    propiedades.setProperty('ANIO_ANTERIOR', String(anioDinamica_() - 1));
  }
  if (!propiedades.getProperty('DINAMICA_ABIERTA')) {
    propiedades.setProperty('DINAMICA_ABIERTA', 'true');
  }

  libro.setSpreadsheetTimeZone(CFG.TZ);

  var hoja = libro.getSheetByName(CFG.HOJA_DATOS);
  if (!hoja) {
    crearHojaDatos_(libro);
  } else {
    resultado = asegurarEstructura_(hoja, true);
    formatearHojaDatos_(hoja);
  }

  // Pestaña de instrucciones para quien administra.
  var guia = libro.getSheetByName('LEEME');
  if (!guia) {
    guia = libro.insertSheet('LEEME');
  }
  escribirGuia_(guia);

  SpreadsheetApp.flush();

  var mensaje =
    'Listo ✅\n\n' +
    'Hoja preparada correctamente.\n' +
    'Año: ' + anioDinamica_() + ' (aprendizajes de ' + anioAnterior_() + ')\n' +
    'Cajita: ' + (dinamicaAbierta_() ? 'ABIERTA' : 'CERRADA') + '\n\n';

  if (resultado && resultado.migrado) {
    mensaje +=
      'Se migraron ' + resultado.filas + ' registro(s) de la estructura anterior.\n' +
      'Respaldo completo en la pestaña: ' + resultado.respaldo + '\n\n';
  }

  mensaje +=
    'Ahora publique el Web App (Implementar > Nueva implementación) y copie ' +
    'la URL /exec en js/config.js.';

  try {
    SpreadsheetApp.getUi().alert(mensaje);
  } catch (error) {
    // Ejecución sin interfaz (por ejemplo desde el editor): no mostrar alerta.
    console.log(mensaje);
  }
}

/** Contenido de la pestaña LEEME. */
function escribirGuia_(guia) {
  var lineas = [
    ['LA ÚLTIMA CAJITA DEL AÑO · MANADA MILÚ ' + anioDinamica_()],
    [''],
    ['Esta hoja guarda las huellitas recibidas desde la página web.'],
    ['Los registros NO son públicos: solo quien tenga acceso a este archivo puede verlos.'],
    [''],
    ['COLUMNAS'],
    ['ID · Fecha · Hora · Año · TipoIdentificacion · Identificacion'],
    ['Deseo2027 · Aprendizaje2026 · Consejo · Estado'],
    ['Cada mensaje queda en su propia columna para leerlos cómodamente durante el LIVE.'],
    [''],
    ['CÓMO USARLA'],
    ['1. Use el menú "Cajita ' + anioDinamica_() + '" de la barra superior.'],
    ['2. "Ver resumen" muestra totales por tipo de identificación.'],
    ['3. Los filtros nativos de la fila 1 también funcionan.'],
    ['4. Para ocultar una huellita inapropiada: seleccione la fila y use'],
    ['   "Marcar filas seleccionadas como eliminadas" (Estado = Eliminado).'],
    ['5. "Exportar huellitas activas a CSV" crea un archivo en su Google Drive.'],
    [''],
    ['CERRAR LA CAJITA'],
    ['Use "Abrir / cerrar la cajita". Al cerrarla, el formulario deja de'],
    ['aceptar mensajes de inmediato, incluso si la página sigue publicada.'],
    [''],
    ['ESTRUCTURA ANTERIOR'],
    ['Si esta hoja venía de la versión con Categoria/Deseo, al ejecutar'],
    ['"Inicializar o reparar hoja" se migra sola y se crea una pestaña de'],
    ['respaldo con todos los datos originales. No se borra nada.'],
    [''],
    ['REUTILIZAR EL PRÓXIMO AÑO'],
    ['1. Cambie la propiedad ANIO (menú "Configurar propiedades").'],
    ['2. Renombre esta pestaña (o ajuste HOJA_DATOS en el código).'],
    ['3. Actualice js/config.js y vuelva a desplegar el Web App.']
  ];

  guia.getRange(1, 1, lineas.length, 1).setValues(lineas);
  guia.setColumnWidth(1, 780);
  guia.getRange(1, 1).setFontSize(16).setFontWeight('bold');
}

/** Resumen rápido de la cajita. */
function mostrarResumen() {
  var hoja = obtenerHojaDatos_();
  var ultima = hoja.getLastRow();

  if (ultima < 2) {
    SpreadsheetApp.getUi().alert('Todavía no hay huellitas registradas.');
    return;
  }

  var datos = hoja.getRange(2, 1, ultima - 1, CFG.CABECERAS.length).getValues();
  var activos = 0;
  var eliminados = 0;
  var anonimos = 0;
  var conNombre = 0;
  var conEmoji = 0;
  var completas = 0;
  var ultimaFecha = '';

  datos.forEach(function (fila) {
    var estado = String(fila[9] || 'Activo');
    if (estado === 'Eliminado') {
      eliminados += 1;
      return;
    }

    activos += 1;

    var tipo = String(fila[4] || '');
    if (tipo === 'Anónimo') anonimos += 1;
    else if (tipo === 'Emoji') conEmoji += 1;
    else conNombre += 1;

    if (String(fila[6] || '').trim() && String(fila[7] || '').trim() && String(fila[8] || '').trim()) {
      completas += 1;
    }

    var fecha = String(fila[1] || '');
    if (fecha > ultimaFecha) ultimaFecha = fecha;
  });

  SpreadsheetApp.getUi().alert(
    'Resumen de la cajita ' + anioDinamica_() + '\n\n' +
    'Huellitas activas: ' + activos + '\n' +
    'Eliminadas: ' + eliminados + '\n' +
    'Total de filas: ' + datos.length + '\n' +
    'Con los tres mensajes completos: ' + completas + '\n\n' +
    'Identificación:\n' +
    '• Nombre: ' + conNombre + '\n' +
    '• Anónimo: ' + anonimos + '\n' +
    '• Emoji: ' + conEmoji + '\n\n' +
    'Último registro: ' + (ultimaFecha || 'sin datos') + '\n' +
    'Estado: ' + (dinamicaAbierta_() ? 'ABIERTA' : 'CERRADA')
  );
}

/**
 * Busca un texto en la identificación y en los tres mensajes.
 * Oculta las filas que no coinciden (se restauran con "Quitar todos los filtros").
 */
function buscarTexto() {
  var ui = SpreadsheetApp.getUi();

  var respuesta = ui.prompt(
    'Buscar en las huellitas',
    'Escriba el texto a buscar (se revisan identificación, deseo, aprendizaje y consejo):',
    ui.ButtonSet.OK_CANCEL
  );

  if (respuesta.getSelectedButton() !== ui.Button.OK) return;

  var texto = respuesta.getResponseText().trim();
  if (!texto) {
    ui.alert('No escribió ningún texto.');
    return;
  }

  var hoja = obtenerHojaDatos_();
  var ultima = hoja.getLastRow();

  if (ultima < 2) {
    ui.alert('Todavía no hay huellitas para buscar.');
    return;
  }

  // Quitar filtros previos para no mezclar criterios.
  var filtro = hoja.getFilter();
  if (filtro) filtro.remove();
  hoja.showRows(2, Math.max(ultima - 1, 1));

  var datos = hoja.getRange(2, 1, ultima - 1, CFG.CABECERAS.length).getValues();
  var buscado = texto.toLowerCase();
  var aOcultar = [];
  var encontrados = 0;

  datos.forEach(function (fila, indice) {
    var campos = [
      String(fila[5] || ''), // Identificacion
      String(fila[6] || ''), // Deseo2027
      String(fila[7] || ''), // Aprendizaje2026
      String(fila[8] || '')  // Consejo
    ];

    var coincide = campos.some(function (valor) {
      return valor.toLowerCase().indexOf(buscado) !== -1;
    });

    if (coincide) encontrados += 1;
    else aOcultar.push(indice + 2);
  });

  aOcultar.forEach(function (numeroFila) {
    hoja.hideRow(hoja.getRange(numeroFila, 1));
  });

  ui.alert(
    'Búsqueda aplicada: "' + texto + '"\n' +
    'Coincidencias visibles: ' + encontrados + '\n\n' +
    'Para ver todo de nuevo: "Quitar todos los filtros".'
  );
}

/** Filtra por tipo de identificación. */
function filtrarPorTipo() {
  var ui = SpreadsheetApp.getUi();
  var respuesta = ui.prompt(
    'Filtrar por tipo de identificación',
    '1. Nombre\n2. Emoji\n3. Anónimo\n\nEscriba el número:',
    ui.ButtonSet.OK_CANCEL
  );

  if (respuesta.getSelectedButton() !== ui.Button.OK) return;

  var tipos = { 1: 'Nombre', 2: 'Emoji', 3: 'Anónimo' };
  var tipo = tipos[Number(respuesta.getResponseText().trim())];

  if (!tipo) {
    ui.alert('Opción no válida.');
    return;
  }

  var hoja = obtenerHojaDatos_();
  var filtro = obtenerFiltro_(hoja);

  filtro.setColumnFilterCriteria(
    5,
    SpreadsheetApp.newFilterCriteria().whenTextEqualTo(tipo).build()
  );

  ui.alert('Filtro aplicado: ' + tipo);
}

/** Filtra por fecha exacta (formato AAAA-MM-DD). */
function filtrarPorFecha() {
  var ui = SpreadsheetApp.getUi();
  var respuesta = ui.prompt(
    'Filtrar por fecha',
    'Escriba la fecha en formato AAAA-MM-DD (ejemplo: ' +
      Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd') + '):',
    ui.ButtonSet.OK_CANCEL
  );

  if (respuesta.getSelectedButton() !== ui.Button.OK) return;

  var fecha = respuesta.getResponseText().trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    ui.alert('Formato no válido. Use AAAA-MM-DD.');
    return;
  }

  var hoja = obtenerHojaDatos_();
  var filtro = obtenerFiltro_(hoja);

  filtro.setColumnFilterCriteria(
    2,
    SpreadsheetApp.newFilterCriteria().whenTextEqualTo(fecha).build()
  );

  ui.alert('Filtro aplicado: ' + fecha);
}

/** Devuelve (creando si hace falta) el filtro de la tabla. */
function obtenerFiltro_(hoja) {
  var filas = Math.max(hoja.getLastRow(), 2);
  var rango = hoja.getRange(1, 1, filas, CFG.CABECERAS.length);
  var filtro = rango.getFilter();

  if (!filtro) {
    filtro = rango.createFilter();
  }

  return filtro;
}

/** Quita todos los filtros y vuelve a mostrar todas las filas. */
function quitarFiltros() {
  var hoja = obtenerHojaDatos_();

  var filtro = hoja.getFilter();
  if (filtro) filtro.remove();

  var ultima = Math.max(hoja.getLastRow(), 2);
  hoja.showRows(2, ultima);

  try {
    obtenerFiltro_(hoja);
  } catch (error) {
    // Si no se puede recrear el filtro, no es crítico.
  }

  SpreadsheetApp.getUi().alert('Filtros eliminados.');
}

/** Marca como "Eliminado" las filas seleccionadas (borrado lógico). */
function marcarEliminados() {
  var ui = SpreadsheetApp.getUi();
  var hoja = obtenerHojaDatos_();
  var seleccion = hoja.getActiveRange();
  var filaInicio = seleccion.getRow();
  var cantidad = seleccion.getNumRows();

  if (filaInicio === 1) {
    filaInicio = 2;
    cantidad -= 1;
  }

  if (cantidad < 1) {
    ui.alert('Seleccione una o varias filas de datos (no la fila de encabezados).');
    return;
  }

  var confirmacion = ui.alert(
    'Marcar como eliminadas',
    'Se marcarán ' + cantidad + ' huellita(s) como "Eliminado".\n' +
    'Los datos se conservan, pero se excluyen del resumen y de la exportación.\n\n' +
    '¿Desea continuar?',
    ui.ButtonSet.YES_NO
  );

  if (confirmacion !== ui.Button.YES) return;

  var bloqueo = LockService.getScriptLock();
  try {
    bloqueo.waitLock(20000);

    var rangoEstado = hoja.getRange(filaInicio, 10, cantidad, 1);
    var valores = [];
    for (var i = 0; i < cantidad; i += 1) valores.push(['Eliminado']);

    rangoEstado.setNumberFormat('@').setValues(valores);
    rangoEstado.setBackground('#f4cccc');

    ui.alert('Listo: ' + cantidad + ' huellita(s) marcadas como eliminadas.');
  } finally {
    try {
      bloqueo.releaseLock();
    } catch (error) {
      // Sin acción.
    }
  }
}

/** Elimina definitivamente las filas marcadas como "Eliminado". */
function purgarEliminados() {
  var ui = SpreadsheetApp.getUi();
  var hoja = obtenerHojaDatos_();
  var ultima = hoja.getLastRow();

  if (ultima < 2) {
    ui.alert('No hay registros para purgar.');
    return;
  }

  var datos = hoja.getRange(2, 10, ultima - 1, 1).getValues();
  var filas = [];

  datos.forEach(function (fila, indice) {
    if (String(fila[0]).trim() === 'Eliminado') filas.push(indice + 2);
  });

  if (!filas.length) {
    ui.alert('No hay registros marcados como eliminados.');
    return;
  }

  var confirmacion = ui.alert(
    'Eliminar definitivamente',
    'Se borrarán ' + filas.length + ' fila(s) de la hoja de forma PERMANENTE.\n\n' +
    'Esta acción no se puede deshacer. ¿Desea continuar?',
    ui.ButtonSet.YES_NO
  );

  if (confirmacion !== ui.Button.YES) return;

  var bloqueo = LockService.getScriptLock();
  try {
    bloqueo.waitLock(20000);
    // Borrar de abajo hacia arriba para no desordenar los índices.
    for (var i = filas.length - 1; i >= 0; i -= 1) {
      hoja.deleteRow(filas[i]);
    }
    ui.alert('Se eliminaron ' + filas.length + ' fila(s).');
  } finally {
    try {
      bloqueo.releaseLock();
    } catch (error) {
      // Sin acción.
    }
  }
}

/** Exporta las huellitas activas a un CSV en Google Drive. */
function exportarCSV() {
  var ui = SpreadsheetApp.getUi();
  var hoja = obtenerHojaDatos_();
  var ultima = hoja.getLastRow();

  if (ultima < 2) {
    ui.alert('Todavía no hay huellitas para exportar.');
    return;
  }

  var datos = hoja.getRange(2, 1, ultima - 1, CFG.CABECERAS.length).getValues();
  var filas = [CFG.CABECERAS.join(',')];
  var incluidos = 0;

  datos.forEach(function (fila) {
    if (String(fila[9] || 'Activo').trim() === 'Eliminado') return;

    var celdas = fila.map(function (valor) {
      return celdaCSV_(valor);
    });

    filas.push(celdas.join(','));
    incluidos += 1;
  });

  if (!incluidos) {
    ui.alert('No hay huellitas activas para exportar.');
    return;
  }

  var contenido = '\uFEFF' + filas.join('\r\n'); // BOM para Excel
  var nombre = 'Cajita_' + anioDinamica_() + '_' +
    Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd_HHmm') + '.csv';

  var archivo = DriveApp.createFile(
    Utilities.newBlob(contenido, 'text/csv', nombre)
  );

  ui.alert(
    'Exportación lista ✅\n\n' +
    incluidos + ' huellita(s) exportadas.\n' +
    'Archivo: ' + nombre + '\n\n' +
    'Enlace: ' + archivo.getUrl()
  );
}

/**
 * Prepara una celda para CSV:
 * - Escapa comillas y encierra en comillas cuando hace falta.
 * - Neutraliza fórmulas (=, +, -, @, tab, CR) para evitar inyección en Excel.
 */
function celdaCSV_(valor) {
  var texto = valor === null || valor === undefined ? '' : String(valor);
  var teniaComillas = texto.indexOf('"') !== -1;

  // El apóstrofe inicial hace que Excel/Sheets traten el valor como texto.
  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = "'" + texto;
  }

  texto = texto.replace(/"/g, '""');

  if (teniaComillas || /[",\r\n;]/.test(texto) || texto !== texto.trim()) {
    return '"' + texto + '"';
  }

  return texto;
}

/** Abre o cierra la cajita (validado también en el backend). */
function alternarDinamica() {
  var ui = SpreadsheetApp.getUi();
  var propiedades = PropertiesService.getScriptProperties();
  var abierta = dinamicaAbierta_();

  var respuesta = ui.alert(
    'Estado de la cajita',
    'Actualmente está ' + (abierta ? 'ABIERTA' : 'CERRADA') + '.\n\n' +
    '¿Qué desea hacer?\n' +
    'SÍ = ' + (abierta ? 'Cerrarla (no se reciben más huellitas)' : 'Abrirla de nuevo'),
    ui.ButtonSet.YES_NO
  );

  if (respuesta !== ui.Button.YES) return;

  propiedades.setProperty('DINAMICA_ABIERTA', abierta ? 'false' : 'true');

  ui.alert(
    'Listo ✅\n\nLa cajita ahora está ' +
    (dinamicaAbierta_() ? 'ABIERTA' : 'CERRADA') + '.\n\n' +
    'Este cambio se aplica de inmediato en la página web.'
  );
}

/** Configura las Script Properties desde un menú guiado. */
function configurarPropiedades() {
  var ui = SpreadsheetApp.getUi();
  var propiedades = PropertiesService.getScriptProperties();

  var idActual = propiedades.getProperty('SPREADSHEET_ID') || '';

  var respuestaId = ui.prompt(
    'ID de la hoja de cálculo',
    'Pegue el ID del archivo de Google Sheets (deje vacío para usar este libro).\n' +
    'Actual: ' + (idActual || '(vinculado a este libro)'),
    ui.ButtonSet.OK_CANCEL
  );

  if (respuestaId.getSelectedButton() !== ui.Button.OK) return;

  var nuevoId = respuestaId.getResponseText().trim();
  if (nuevoId) {
    propiedades.setProperty('SPREADSHEET_ID', nuevoId);
  } else {
    var libro = SpreadsheetApp.getActiveSpreadsheet();
    if (libro) propiedades.setProperty('SPREADSHEET_ID', libro.getId());
  }

  var respuestaAnio = ui.prompt(
    'Año de la dinámica',
    'Escriba el año de los deseos (por ejemplo ' + anioDinamica_() + '):',
    ui.ButtonSet.OK_CANCEL
  );

  if (respuestaAnio.getSelectedButton() !== ui.Button.OK) return;

  var nuevoAnio = Number(respuestaAnio.getResponseText().trim());
  if (isFinite(nuevoAnio) && nuevoAnio >= 2000 && nuevoAnio <= 2100) {
    propiedades.setProperty('ANIO', String(Math.floor(nuevoAnio)));
    propiedades.setProperty('ANIO_ANTERIOR', String(Math.floor(nuevoAnio) - 1));
  }

  ui.alert(
    'Configuración guardada ✅\n\n' +
    'ID de hoja: ' + (propiedades.getProperty('SPREADSHEET_ID') || '(este libro)') + '\n' +
    'Año: ' + anioDinamica_() + '\n' +
    'Año anterior: ' + anioAnterior_() + '\n' +
    'Cajita: ' + (dinamicaAbierta_() ? 'ABIERTA' : 'CERRADA')
  );
}

/** Ayuda y estado técnico del backend. */
function mostrarAyuda() {
  var propiedades = PropertiesService.getScriptProperties();

  var mensaje =
    'LA ÚLTIMA CAJITA DEL AÑO · ' + anioDinamica_() + '\n\n' +
    'Estado: ' + (dinamicaAbierta_() ? 'ABIERTA' : 'CERRADA') + '\n' +
    'Año configurado: ' + anioDinamica_() + '\n' +
    'Año anterior: ' + anioAnterior_() + '\n' +
    'ID de hoja: ' + (propiedades.getProperty('SPREADSHEET_ID') || '(este libro)') + '\n\n' +
    'PUBLICACIÓN DEL WEB APP\n' +
    'Implementar > Nueva implementación > Aplicación web.\n' +
    '  • Ejecutar como: Yo (su cuenta)\n' +
    '  • Quién tiene acceso: Cualquier persona\n' +
    'Copie la URL que termina en /exec y péguela en js/config.js.\n\n' +
    'SEGURIDAD\n' +
    '• El Web App no devuelve las huellitas: solo acepta escrituras y estado.\n' +
    '• Los registros solo se ven desde esta hoja (privada).\n' +
    '• Si cierra la cajita aquí, el formulario deja de aceptar mensajes.\n\n' +
    'PRUEBA RÁPIDA\n' +
    'Abra en el navegador: URL_DEL_WEB_APP + "?accion=estado"\n' +
    'Debe responder un JSON con "abierto" y "anio".';

  SpreadsheetApp.getUi().alert(mensaje);
}
