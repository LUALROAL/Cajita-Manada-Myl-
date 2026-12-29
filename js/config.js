/* ============================================================================
   LA ÚLTIMA CAJITA DEL AÑO — CONFIGURACIÓN CENTRAL
   Manada Milú · Bienvenida al 2027
   ----------------------------------------------------------------------------
   Este es el ÚNICO archivo que debe editar para adaptar la dinámica a otro año.
   Todo lo que está aquí es público: no escriba contraseñas, tokens ni datos
   privados en este archivo.

   Marcadores disponibles dentro de los textos:
     {anio}       → año de los deseos (CONFIG.anio, por ejemplo 2027)
     {anioActual} → año que termina (CONFIG.anioActual, por ejemplo 2026)
   ========================================================================== */

const CONFIG = {
  /* ---------------------------------------------------------------- AÑOS --- */
  // Año de la dinámica: el año de los deseos. También se envía al backend.
  anio: 2027,

  // Año que estamos despidiendo (para los textos).
  anioActual: 2026,

  /* -------------------------------------------------------- IDENTIDAD --- */
  nombreDinamica: 'La última cajita del año',
  comunidad: 'Manada Milú',
  mascota: 'Luni, el elefantico',

  /* ------------------------------------------------------------- TEXTOS --- */
  // Subtítulo sobre el título principal.
  tituloSuperior: 'Manada Milú · Bienvenida al {anio}',

  // Título principal. El {anio} grande se muestra aparte (span .anio).
  titulo: '✨ La última cajita del año ✨',

  // Mensaje de bienvenida. Separe los párrafos con una línea en blanco (\n\n).
  mensaje:
    'Este año nos dejó historias, momentos inolvidables, aprendizajes y sueños por cumplir.\n\n' +
    'Queremos guardar un pedacito de todo lo que vivimos y recibir juntos un nuevo comienzo.\n\n' +
    'Te invitamos a dejar tus deseos, aprendizajes y consejos en nuestra última cajita del año.\n\n' +
    'Pero recuerda: permanecerá cerrada hasta el 1 de enero de {anio}.\n\n' +
    '¿Te animas a dejar tu huellita?',

  textoBotonPrincipal: '🎁 DEJAR MI HUELLA',
  textoBotonEnviar: '🎁 DEPOSITAR EN LA CAJITA',
  textoBotonOtro: '✨ DEJAR OTRA HUELLA',

  // Nota bajo los botones del inicio.
  notaHero: '🐘 La cajita se abrirá el 1 de enero de {anio}',

  // Mensaje de celebración (solo tras la confirmación real del servidor).
  tituloExito: '🎉 ¡Su huellita ya está guardada! 💙',
  textoExito:
    'Su mensaje descansará en nuestra cajita hasta el primero de enero.\n\n' +
    'Gracias por formar parte de esta historia.\n\n' +
    'Atentamente, Manada Milú. 🐘✨',

  /* -------------------------------------------------------------- BACKEND --- */
  // URL del Web App de Google Apps Script, terminada en /exec.
  // Ejemplo: 'https://script.google.com/macros/s/AKfycb.../exec'
  // Instrucciones completas en el README.md (paso 4).
  endpoint: 'https://script.google.com/macros/s/AKfycbx7nd6ZiWNcybDbvuv2BCBKJmCtmdsF4Wyq4KXVaO8O3Eu3xKrhIYw0eyl6Qa2laNvZ/exec',

  // Zona horaria usada por el backend para Fecha y Hora.
  zonaHoraria: 'America/Bogota',

  /* ------------------------------------------------------- ESTADO DINÁMICA --- */
  // true = se pueden depositar huellitas. false = la cajita no recibe más.
  // El backend valida este estado de forma independiente (es la autoridad final).
  dinamicaAbierta: true,

  tituloCerrado: '🌙 La cajita está cerrada por ahora',
  mensajeCerrado:
    'Gracias por querer dejar su huellita. En este momento no estamos recibiendo mensajes. ' +
    'La cajita se abrirá el 1 de enero de {anio}. 🐘✨',

  /* ----------------------------------------------------------- FORMULARIO --- */
  // Límite por cada uno de los tres mensajes.
  maxCaracteres: 2000,

  // Mínimo de caracteres útiles por mensaje (además de no estar vacío).
  minCaracteres: 1,

  // Máximo de caracteres para el nombre o apodo.
  maxNombre: 40,

  /* --------------------------------------------------------------- EMOJIS --- */
  // Emojis disponibles en el selector. La MISMA lista está en backend/Code.gs
  // (constante EMOJIS_PERMITIDOS). Si la cambia aquí, cámbiela también allá.
  emojis: [
    '❤️', '🦋', '🌻', '🌙', '⭐', '🐻', '🐼', '🦁', '🐘', '🦄',
    '🐱', '🐶', '🐸', '🐧', '🐢', '🦊', '🌈', '🔥', '🚀', '👑',
    '💎', '🌸', '🍀', '🎉', '✨', '🌟', '🎯', '🎈', '🕊️', '🌺',
    '🐬', '🦉', '🌞', '🍓', '🎸', '⚽', '📚', '🏆', '🧿', '🌊'
  ],

  /* ---------------------------------------------------------- ANIMACIONES --- */
  // false desactiva estrellas, partículas, fuegos artificiales y confeti.
  animaciones: true,

  // 0 a 1. Densidad de estrellas/partículas del fondo. 0.6 es un buen equilibrio.
  intensidadParticulas: 0.6,

  // Fuegos artificiales suaves de fondo cada cierto tiempo (además del de la
  // pantalla de agradecimiento). Recomendado: true con intensidad moderada.
  fuegosArtificialesAmbientales: true,

  /* --------------------------------------------------------------- EXTRAS --- */
  // Texto pequeño del pie de página.
  piePagina: 'Hecho con cariño por la Manada Milú para recibir el {anio} 🐘💙',

  // Nombre del sitio que aparece en la vista previa al compartir.
  nombreSitio: 'La última cajita del año · Manada Milú'
};
