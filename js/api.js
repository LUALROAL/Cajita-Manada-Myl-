/* ============================================================================
   API — Comunicación con el Web App de Google Apps Script
   ----------------------------------------------------------------------------
   Notas técnicas importantes:
   - Se usa POST con Content-Type "text/plain;charset=utf-8" porque es una
     "simple request" para CORS: NO dispara preflight (OPTIONS), que Apps Script
     no sabe responder. Aun así la respuesta SÍ es legible, así que podemos
     confirmar que el registro quedó guardado de verdad.
   - NUNCA se usa mode:'no-cors' (impediría leer la respuesta y verificar).
   - Todo error se convierte en un ErrorApi con mensaje en español listo para UI.
   ========================================================================== */

const Api = (() => {
  'use strict';

  const TIEMPO_LIMITE_MS = 20000;

  class ErrorApi extends Error {
    constructor(mensaje, codigo) {
      super(mensaje);
      this.name = 'ErrorApi';
      this.codigo = codigo || 'ERROR';
    }
  }

  function endpoint() {
    return String(CONFIG.endpoint || '').trim();
  }

  /** ¿La URL del backend tiene forma válida de Web App publicado? */
  function configurado() {
    return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(endpoint());
  }

  /**
   * Petición con timeout y parseo JSON tolerante.
   * @returns {Promise<object>} objeto JSON del backend (siempre con .ok !== false)
   */
  async function solicitar(url, opciones) {
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), TIEMPO_LIMITE_MS);

    let respuesta;
    try {
      respuesta = await fetch(url, Object.assign({
        signal: controlador.signal,
        redirect: 'follow',
        cache: 'no-store',
        referrerPolicy: 'no-referrer'
      }, opciones || {}));
    } catch (error) {
      if (error && error.name === 'AbortError') {
        throw new ErrorApi(
          'La conexión está tardando demasiado. Revise su internet e intente de nuevo.',
          'TIEMPO_AGOTADO'
        );
      }
      throw new ErrorApi(
        'No pudimos conectar con el servidor. Revise su conexión a internet e intente nuevamente.',
        'SIN_CONEXION'
      );
    } finally {
      clearTimeout(temporizador);
    }

    let texto = '';
    try {
      texto = await respuesta.text();
    } catch (error) {
      texto = '';
    }

    let datos = null;
    try {
      datos = JSON.parse(texto);
    } catch (error) {
      datos = null;
    }

    if (!datos || typeof datos !== 'object') {
      throw new ErrorApi(
        'El servidor respondió algo inesperado. Verifique la URL del backend en js/config.js (debe terminar en /exec) y que el Web App esté publicado para "Cualquier persona".',
        'RESPUESTA_INVALIDA'
      );
    }

    if (datos.ok === false) {
      throw new ErrorApi(
        datos.mensaje || 'No pudimos completar la operación. Intente nuevamente.',
        datos.codigo || 'ERROR_SERVIDOR'
      );
    }

    return datos;
  }

  /**
   * Envía un deseo al backend.
   * @param {object} participacion
   * @returns {Promise<{id:string, mensaje:string}>}
   */
  async function enviarDeseo(participacion) {
    if (!configurado()) {
      throw new ErrorApi(
        'Falta configurar la URL del backend en js/config.js. Consulte el README.md (paso 6).',
        'SIN_CONFIGURAR'
      );
    }

    const datos = await solicitar(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(participacion || {})
    });

    return {
      id: String(datos.id || ''),
      mensaje: String(datos.mensaje || '')
    };
  }

  /**
   * Consulta el estado de la dinámica (abierta/cerrada) y el año configurado
   * en el backend. Nunca lanza: si falla, se asume el estado del frontend.
   * @returns {Promise<{configurado:boolean, abierto:boolean, anio:(number|null), error:(string|null)}>}
   */
  async function consultarEstado() {
    if (!configurado()) {
      return { configurado: false, abierto: CONFIG.dinamicaAbierta !== false, anio: CONFIG.anio, error: null };
    }

    try {
      const url = endpoint() + '?accion=estado&t=' + Date.now();
      const datos = await solicitar(url, { method: 'GET' });
      return {
        configurado: true,
        abierto: datos.abierto !== false,
        anio: Number(datos.anio) || CONFIG.anio,
        error: null
      };
    } catch (error) {
      return {
        configurado: true,
        abierto: CONFIG.dinamicaAbierta !== false,
        anio: CONFIG.anio,
        error: error && error.message ? error.message : 'No se pudo verificar el estado.'
      };
    }
  }

  return { enviarDeseo, consultarEstado, configurado, ErrorApi };
})();
