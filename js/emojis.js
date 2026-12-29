/* ============================================================================
   EMOJIS — Utilidades del selector de identificación
   ----------------------------------------------------------------------------
   La lista configurable vive en js/config.js (CONFIG.emojis).
   Este archivo solo contiene ayudas para validar y pintar los emojis.
   ========================================================================== */

const Emojis = (() => {
  'use strict';

  // Lista de respaldo por si CONFIG.emojis no está definida o llega vacía.
  const POR_DEFECTO = [
    '❤️', '🦋', '🌻', '🌙', '⭐', '🐻', '🐼', '🦁', '🐘', '🦄',
    '🐱', '🐶', '🐸', '🐧', '🐢', '🦊', '🌈', '🔥', '🚀', '👑',
    '💎', '🌸', '🍀', '🎉', '✨', '🌟', '🎯', '🎈', '🕊️', '🌺'
  ];

  /** Devuelve la lista de emojis configurada, sin duplicados y limpia. */
  function lista() {
    const origen = Array.isArray(CONFIG.emojis) && CONFIG.emojis.length
      ? CONFIG.emojis
      : POR_DEFECTO;

    const vistos = new Set();
    const resultado = [];

    origen.forEach((emoji) => {
      const limpio = String(emoji || '').trim();
      if (!limpio || vistos.has(limpio)) return;
      vistos.add(limpio);
      resultado.push(limpio);
    });

    return resultado.length ? resultado : POR_DEFECTO.slice();
  }

  /** Indica si un valor corresponde a un emoji permitido por la configuración. */
  function valido(valor) {
    return lista().indexOf(String(valor || '').trim()) !== -1;
  }

  /** Devuelve un emoji aleatorio de la lista (útil para pruebas). */
  function aleatorio() {
    const opciones = lista();
    return opciones[Math.floor(Math.random() * opciones.length)];
  }

  return { lista, valido, aleatorio };
})();
