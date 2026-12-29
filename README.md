# 🎁 La última cajita del año — Manada Milú · 2027

Aplicación web para la última dinámica del año de la **Manada Milú**: cada persona
deja su **deseo para el 2027**, su **aprendizaje del 2026** y un **consejo para la
comunidad**. Todo queda guardado de forma centralizada y **privada** en Google
Sheets, dentro de una cajita que se abrirá el **1 de enero de 2027**.

- **Frontend:** HTML5 + CSS3 + JavaScript vanilla (sin frameworks, sin build, sin npm).
- **Backend:** Google Apps Script publicado como Web App.
- **Base de datos:** Google Sheets.
- **Hosting:** GitHub Pages.
- **Costo:** cero. Todo funciona con cuentas gratuitas de Google y GitHub.

---

## 1. Qué incluye

| Requisito | Estado |
|---|---|
| Pantalla de bienvenida con la imagen de Luni, el elefantico | ✅ |
| Formulario en **pasos tipo slider** (una tarjeta por paso) | ✅ |
| Tres mensajes obligatorios: deseo 2027, aprendizaje 2026 y consejo | ✅ |
| Cada mensaje con contador en vivo y máximo 2.000 caracteres | ✅ |
| Identificación: nombre/apodo, emoji (40 opciones) o anónimo | ✅ |
| Cada paso en su propia tarjeta con icono, título y pregunta | ✅ |
| No deja avanzar si el paso actual está vacío | ✅ |
| Botón "🎁 DEPOSITAR EN LA CAJITA" con bloqueo anti-doble-clic | ✅ |
| Confirmación con sobre entrando en la cajita, confeti y fuegos artificiales | ✅ (solo tras la confirmación real del backend) |
| Guardado centralizado en Google Sheets (zona `America/Bogota`) | ✅ |
| Tres columnas separadas: `Deseo2027`, `Aprendizaje2026`, `Consejo` | ✅ |
| ID y fecha/hora generados en el **servidor** | ✅ |
| Panel de administración (resumen, búsqueda, filtros, borrado, CSV) | ✅ vía menú en la hoja |
| Migración automática desde la estructura anterior (con respaldo) | ✅ |
| Validación y saneamiento en frontend **y** backend | ✅ |
| Protección contra inyección de fórmulas y XSS | ✅ |
| `LockService` para escrituras simultáneas | ✅ |
| Estado de la cajita (abierta/cerrada) validado en backend | ✅ |
| `config.js` centralizado y reutilizable para otros años | ✅ |
| Accesibilidad (teclado, foco visible, `prefers-reduced-motion`) | ✅ |
| Favicon, metadatos Open Graph e imagen de vista previa | ✅ |

---

## 2. Estructura del proyecto

```text
/
├── index.html                 → Página principal (única pantalla)
├── css/
│   ├── styles.css             → Base, tokens de color, tarjetas y apartados
│   ├── animations.css         → Keyframes, sobre → cajita, reduced motion
│   └── responsive.css         → Tablets, celulares (TikTok), táctil
├── js/
│   ├── config.js              → ⚙️ TODO lo configurable (editar aquí)
│   ├── emojis.js              → Utilidades del selector de emojis
│   ├── api.js                 → Comunicación con Apps Script (fetch)
│   ├── form.js                → Validaciones de los 3 mensajes y envío
│   ├── animations.js          → Canvas: estrellas, fuegos, confeti
│   └── app.js                 → Arranque, textos, modal, navegación
├── assets/
│   ├── icons/favicon.svg      → Favicon (cajita con lazo dorado)
│   └── images/
│       ├── hero-luni.jpg      → Imagen de presentación (Luni en el header)
│       ├── cajita.svg         → La cajita mágica (formulario y modal)
│       ├── luni.svg           → Luni, el elefantico de la manada
│       ├── og-image.svg       → Diseño vectorial de la vista previa
│       ├── og-image.jpg       → Vista previa lista (1200×630, 77 KB)
│       └── og-generator.html  → Herramienta para regenerarla
├── backend/
│   ├── Code.gs                → Backend completo + menú de administración
│   └── appsscript.json        → Manifiesto (zona horaria + Web App)
├── README.md
└── .gitignore
```

---

## 3. Cómo funciona (arquitectura)

```text
Navegador (GitHub Pages)                Google Apps Script            Google Sheets
┌───────────────────────┐   POST     ┌──────────────────────┐      ┌───────────────┐
│ index.html + js/*.js  │ ─────────► │ doPost(e)            │ ───► │ Deseos_2027   │
│ valida los 3 mensajes │ text/plain │ valida, LockService  │      │ (privada)     │
└───────────────────────┘ ◄───────── │ responde { ok, id }  │      └───────────────┘
                                    └──────────────────────┘
```

Decisiones técnicas importantes:

1. **`Content-Type: text/plain`** en el POST. Es una "simple request" para CORS, así
   que **no dispara preflight** (`OPTIONS`), que Apps Script no puede responder. Aun
   así la respuesta es legible, por lo que el frontend **verifica de verdad** que el
   registro se guardó antes de mostrar la celebración.
2. **Nunca se usa `mode: 'no-cors'`**: con ese modo la respuesta es opaca y no se
   podría confirmar nada.
3. El Web App se publica con acceso **"Cualquier persona"**. No requiere login.
4. El Web App **solo escribe** y responde el estado. **No existe ningún endpoint que
   devuelva las huellitas**: leerlas requiere acceso a la hoja de cálculo.
5. Los tres mensajes viajan y se guardan **por separado**, nunca concatenados.

---

## 4. Requisitos

- Cuenta de Google (gratuita).
- Cuenta de GitHub (gratuita).
- Un navegador moderno.
- No se necesita Node.js, ni servidor propio, ni tarjeta de crédito.

---

## 5. Configuración paso a paso

### Paso 1 · Crear la hoja de cálculo

1. Entre a <https://sheets.google.com> y cree una hoja en blanco.
2. Póngale un nombre, por ejemplo **Cajita Manada Milú 2027**.
3. No cree pestañas ni encabezados: el script lo hace solo.

> La pestaña de datos se llamará **`Deseos_2027`** y la crea el script en el paso 3.

### Paso 2 · Abrir el editor de Apps Script

1. En la hoja: menú **Extensiones → Apps Script**.
2. Borre el contenido de `Código.gs`.
3. Copie **todo** el contenido de `backend/Code.gs` y péguelo ahí.
4. Guarde con `Ctrl + S`. Ponga al proyecto el nombre `Cajita Manada Milú`.

### Paso 3 · Inicializar la hoja (primera ejecución)

1. En el editor, seleccione la función **`inicializarHoja`** y pulse **Ejecutar**.
2. Google pedirá autorización:
   - **Revisar permisos** → elija su cuenta.
   - Aparecerá "Google no ha verificado esta aplicación" → **Configuración
     avanzada** → **Ir a Cajita Manada Milú (no seguro)**.
     Es normal: es *su* script, no una app de terceros.
   - Acepte los permisos de Sheets y Drive (Drive solo se usa para exportar CSV).
3. Volverá a la hoja y verá:
   - La pestaña **`Deseos_2027`** con las **10 columnas** y formato dorado.
   - La pestaña **`LEEME`** con instrucciones.
   - El menú **Cajita 2027** en la barra superior (recargue con F5 si no aparece).

> ⚠️ **¿Ya tenía la hoja de la versión anterior?** (la que tenía `Categoria` y
> `Deseo`). No se pierde nada: `inicializarHoja` **migra automáticamente** a las 10
> columnas y antes crea una copia completa llamada
> `Deseos_2027_respaldo_AAAAMMDD_HHMMSS`. Mientras no lo haga, el formulario
> responderá "La cajita aún no está lista" y no guardará nada.

### Paso 4 · Publicar el Web App

1. En el editor de Apps Script: **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web**.
3. Configuración **exacta**:

   | Campo | Valor |
   |---|---|
   | Descripción | Cajita Manada Milú 2027 |
   | Ejecutar como | **Yo (su correo)** |
   | Quién tiene acceso | **Cualquier persona** |

   ⚠️ Si elige "Cualquier persona con cuenta de Google", el formulario fallará
   para visitantes sin sesión.
4. **Implementar** → copie la **URL del Web App**. Termina en `/exec`:

   ```
   https://script.google.com/macros/s/AKfycb..................../exec
   ```

> Cada vez que modifique `Code.gs` deberá crear **Nueva implementación** (o editar la
> existente y seleccionar **Versión: Nueva versión**).

### Paso 5 · Verificar el backend (1 minuto)

Pegue en el navegador:

```
SU_URL_EXEC?accion=estado
```

Debe responder algo como:

```json
{"ok":true,"abierto":true,"anio":2027,"anioAnterior":2026,"mensaje":"Cajita abierta"}
```

Si ve una página de login de Google, el acceso del despliegue quedó mal (repita el
paso 4 con **Cualquier persona**).

### Paso 6 · Configurar el frontend

Abra `js/config.js` y pegue la URL en `endpoint`:

```js
endpoint: 'https://script.google.com/macros/s/AKfycb..../exec',
```

Ajuste también, si lo desea: `anio`, `anioActual`, textos, emojis,
`maxCaracteres`, `animaciones` y `dinamicaAbierta`.

### Paso 7 · Imagen de vista previa (Open Graph)

El proyecto **ya incluye** `assets/images/og-image.jpg` (1200×630), lista para
usarse. WhatsApp **no** acepta SVG, por eso se entrega en JPG.

Si quiere cambiar el diseño o el año:

1. Abra `assets/images/og-generator.html` con doble clic.
2. Pulse **Descargar JPG**.
3. Guarde el archivo como `assets/images/og-image.jpg` (reemplace el existente).

### Paso 8 · Ajustar las URLs absolutas de Open Graph

En `index.html`, busque `https://TU-USUARIO.github.io/TU-REPO/` y reemplácelo por su
URL real de GitHub Pages, por ejemplo:

```html
<meta property="og:url" content="https://manada.github.io/cajita/">
<meta property="og:image" content="https://manada.github.io/cajita/assets/images/og-image.jpg">
<meta property="og:image:secure_url" content="https://manada.github.io/cajita/assets/images/og-image.jpg">
<meta name="twitter:image" content="https://manada.github.io/cajita/assets/images/og-image.jpg">
```

> Las etiquetas Open Graph **deben** tener URL absoluta: los rastreadores de
> WhatsApp/Facebook no resuelven rutas relativas.

### Paso 9 · Subir a GitHub y publicar con Pages

1. Cree un repositorio nuevo, por ejemplo `cajita`.
2. Suba todo el proyecto (menos lo que ignora `.gitignore`):

   ```bash
   git init
   git add .
   git commit -m "feat: la última cajita del año - manada milú"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/cajita.git
   git push -u origin main
   ```

   O arrastre los archivos desde la web de GitHub (**Add file → Upload files**).
3. En el repositorio: **Settings → Pages**.
4. **Source:** `Deploy from a branch` · **Branch:** `main` · **Folder:** `/ (root)`
   → **Save**.
5. Espere 1–2 minutos. La URL será:

   ```
   https://TU-USUARIO.github.io/cajita/
   ```

> Todas las rutas del proyecto son **relativas**, por eso funciona igual en la raíz
> que en la subruta `/cajita/`.

### Paso 10 · Probar el enlace público

1. Abra la URL de GitHub Pages.
2. Deje una huellita de prueba con las tres respuestas.
3. Debe aparecer el modal **"🎉 ¡Su huellita ya está guardada! 💙"**.
4. Revise la hoja `Deseos_2027`: los tres textos deben estar **en sus tres columnas**.
   (El formulario va por pasos: deseo → aprendizaje → consejo → identificación.)
5. Pruebe en el celular (y desde el navegador interno de TikTok).
6. Comparta el enlace por WhatsApp y verifique la vista previa.

### Paso 11 · Consultar y administrar las huellitas

Todo se hace desde la hoja, con el menú **Cajita 2027**:

| Opción | Qué hace |
|---|---|
| 📊 Ver resumen | Huellitas activas, eliminadas, con los 3 mensajes completos y por tipo de identificación |
| 🔍 Buscar en los tres mensajes | Busca en identificación, deseo, aprendizaje y consejo a la vez |
| 🎭 Filtrar por tipo | Nombre / Emoji / Anónimo |
| 📅 Filtrar por fecha | Fecha exacta `AAAA-MM-DD` |
| 🧹 Quitar todos los filtros | Vuelve a mostrar todo |
| 🗑️ Marcar filas seleccionadas como eliminadas | Borrado lógico: `Estado = Eliminado` y fila en rojo |
| 🔥 Eliminar definitivamente los marcados | Borrado físico (irreversible) |
| 📤 Exportar huellitas activas a CSV | Crea el CSV en su Drive con enlace de descarga |
| 🔓 Abrir / cerrar la cajita | Cierra el formulario de inmediato |
| ✅ Inicializar o reparar hoja | Crea/migra encabezados, formatos y filtros |
| ⚙️ Configurar propiedades | ID de hoja, año actual y año anterior |
| ❓ Ayuda y estado | Recordatorio de configuración y estado actual |

> Para leer durante el LIVE: las tres columnas de texto tienen ajuste automático y
> ancho amplio, así que cada mensaje se lee completo sin hacer clic.

### Paso 12 · Cerrar la cajita

Menú **Cajita 2027 → 🔓 Abrir / cerrar la cajita** → **SÍ**.

- El backend empieza a rechazar envíos con el mensaje "La cajita está cerrada".
- La página web, al cargarse, consulta el estado y reemplaza el formulario por el
  mensaje de cierre.

Puede volver a abrirla en cualquier momento con la misma opción.

---

## 6. Estructura de la hoja

| Columna | Información | Ejemplo |
|---|---|---|
| `ID` | Identificador único generado en el servidor | `H-M8X2K1-A1B2C3D4` |
| `Fecha` | Fecha del envío (America/Bogota) | `2026-12-29` |
| `Hora` | Hora del envío | `21:14:33` |
| `Año` | Año de la dinámica | `2027` |
| `TipoIdentificacion` | Nombre, Emoji o Anónimo | `Emoji` |
| `Identificacion` | Nombre/apodo, emoji o `Anónimo` | `🐘` |
| `Deseo2027` | Texto del deseo | `Tener salud y felicidad` |
| `Aprendizaje2026` | Texto del aprendizaje | `Aprendí a valorar a mi familia` |
| `Consejo` | Texto del consejo | `Disfrute cada momento` |
| `Estado` | Activo / Eliminado | `Activo` |

**Los tres mensajes nunca se concatenan**: cada uno vive en su columna, para poder
leerlos, filtrarlos y exportarlos por separado.

---

## 7. Reutilizar la aplicación el próximo año

Solo configuración, sin tocar código:

1. **Frontend** — en `js/config.js`:
   ```js
   anio: 2028,
   anioActual: 2027,
   titulo: '✨ La última cajita del año ✨',
   endpoint: 'https://script.google.com/macros/s/NUEVA_URL/exec',
   dinamicaAbierta: true
   ```
2. **Backend** — menú **Cajita 2027 → ⚙️ Configurar propiedades** y cambie el año
   (se ajusta también el año anterior). Para conservar el histórico, renombre la
   pestaña anterior y cambie `HOJA_DATOS` en `Code.gs`; luego ejecute
   `inicializarHoja`.
3. Actualice las URLs absolutas de Open Graph si cambia de repositorio y regenere
   `og-image.jpg` si corresponde.
4. Vuelva a desplegar el Web App (**Nueva implementación**) y suba los cambios.

> Los marcadores `{anio}` y `{anioActual}` se reemplazan automáticamente en todos
> los textos.

---

## 8. Seguridad implementada

| Riesgo | Medida |
|---|---|
| Datos públicos | El Web App no tiene endpoint de lectura. Solo escritura y estado |
| Inyección de fórmulas en Sheets | Toda la columna se formatea como texto (`setNumberFormat('@')`) antes de escribir |
| Inyección de fórmulas en el CSV exportado | Celdas que empiezan con `= + - @ tab CR` se prefijan con `'` |
| XSS | Los textos se insertan solo con `textContent`; nunca se usa `innerHTML` con datos del usuario |
| HTML malicioso | Se guarda como texto pero **nunca se interpreta**; el backend rechaza `< > { } \| \`` en el nombre |
| Validación débil | Se valida dos veces: en el navegador y en `Code.gs` (fuente de verdad) |
| Envíos duplicados por doble clic | Botón deshabilitado + bandera `enviando` + `claveIdempotencia` validada en servidor |
| Escrituras simultáneas | `LockService.getScriptLock()` con `tryLock(15000)` |
| Spam / abuso | Honeypot oculto, límite de 10 envíos/hora por huella de navegador, detección de texto repetitivo, límite de tamaño de payload |
| IPs / datos personales | No se almacenan IPs. La "huella" es un UUID aleatorio del navegador que vive en `sessionStorage` y solo se usa hasheada en caché temporal |
| Credenciales en el repo | No existe ninguna. El ID de la hoja vive en Script Properties |
| Acceso al panel | No se implementó login: el "panel" es la propia hoja de Google |
| Errores | Se registran en la pestaña `Errores` sin datos personales |
| Año incorrecto / cajita cerrada | Validado en backend, no solo en el frontend |
| Pérdida de datos al migrar | Copia de respaldo automática antes de cambiar la estructura |

> Si más adelante necesita un panel web, la vía correcta es **OAuth de Google con
> verificación del token en Apps Script**, nunca una contraseña en el frontend.

---

## 9. Pruebas recomendadas (con resultados esperados)

| # | Escenario | Cómo probarlo | Resultado esperado |
|---|---|---|---|
| 1 | Huellita con nombre | Complete los 3 mensajes y escriba "Luna" | Fila con `TipoIdentificacion = Nombre` |
| 2 | Huellita anónima | Elija 🎭 Anónimo | `Identificacion = Anónimo` |
| 3 | Huellita con emoji | Elija 🐘 | `TipoIdentificacion = Emoji`, `Identificacion = 🐘` |
| 4 | Los 3 mensajes son obligatorios | Deje el aprendizaje vacío y toque "Siguiente" | No avanza y muestra el error del paso |
| 5 | Solo espacios | Escriba `"     "` en el consejo | Se detecta como vacío (`trim` en ambos lados) |
| 6 | Superar 2.000 caracteres | Pegue un texto largo en un mensaje | El `maxlength` corta y el contador se pone rojo |
| 7 | Clics repetidos | Pulse 5 veces rápido | Una sola fila (botón bloqueado + idempotencia) |
| 8 | Pérdida de conexión | Modo avión y envíe | Mensaje claro; **no** aparece el modal |
| 9 | Columnas separadas | Revise la hoja | Deseo, aprendizaje y consejo en sus 3 columnas |
| 10 | Celular / TikTok | Abra desde el teléfono | Todo usable, sin zoom raro, texto de 16 px |
| 10b | Slider | Toque "Siguiente" y deslice con el dedo | Cambia de paso con animación suave |
| 11 | Simultaneidad | Dos personas a la vez | Dos filas distintas, sin perder ninguna |
| 12 | Privacidad | `SU_URL?accion=estado` y `?accion=listar` | Solo estado; `listar` responde `ACCION_INVALIDA` |
| 13 | Fórmulas y HTML | Deseo: `=1+1` y `<img src=x onerror=alert(1)>` | Se guarda como texto literal |
| 14 | Cajita cerrada | Cierre desde el menú y recargue | Se muestra "La cajita está cerrada" y el backend rechaza envíos |
| 15 | Migración | Hoja vieja con `Categoria`/`Deseo` + `inicializarHoja` | 10 columnas, datos intactos y pestaña de respaldo |

Prueba del backend (sin navegador, con `curl`):

```bash
curl -X POST "SU_URL_EXEC" \
  -H "Content-Type: text/plain;charset=utf-8" \
  -d '{"anio":2027,"tipoIdentificacion":"Emoji","identificacion":"🐘","deseo2027":"Tener salud","aprendizaje2026":"Valorar a mi familia","consejo":"Disfrute cada momento","claveIdempotencia":"prueba-1","sitioWeb":""}'
```

Debe responder `{"ok":true,"id":"H-...","mensaje":"¡Huellita guardada!"}`.
Repita el mismo comando: debe responder `"duplicado":true` con el mismo `id`.

---

## 10. Personalización rápida (`js/config.js`)

| Clave | Qué controla |
|---|---|
| `anio` | Año de los deseos (2027) |
| `anioActual` | Año que termina, usado en "Mi aprendizaje del 2026" |
| `nombreDinamica`, `comunidad`, `mascota` | Identidad de la dinámica |
| `tituloSuperior`, `titulo`, `mensaje` | Textos de bienvenida (`{anio}`, `{anioActual}`) |
| `mensaje` | Admite varios párrafos separados por línea en blanco |
| `textoBotonPrincipal`, `textoBotonEnviar`, `textoBotonOtro` | Botones |
| `notaHero` | Nota bajo los botones del inicio |
| `tituloExito`, `textoExito` | Mensaje del modal (admite párrafos) |
| `endpoint` | URL `/exec` del Web App |
| `dinamicaAbierta` | Interruptor visual (el backend manda) |
| `tituloCerrado`, `mensajeCerrado` | Pantalla de cajita cerrada |
| `maxCaracteres`, `minCaracteres`, `maxNombre` | Límites |
| `emojis` | Emojis del selector |
| `animaciones`, `intensidadParticulas`, `fuegosArtificialesAmbientales` | Efectos |
| `piePagina`, `nombreSitio` | Pie de página y metadatos |

⚠️ Si cambia `emojis`, actualice también `CFG.EMOJIS` en `backend/Code.gs`.

Para cambiar colores, edite los tokens de `:root` en `css/styles.css`
(`--oro`, `--morado`, `--negro`, radios, sombras).

---

## 11. Accesibilidad

- Estructura semántica (`header`, `main`, `footer`, títulos por apartado).
- Enlace "Saltar a la cajita" como primer elemento enfocable.
- Radios nativos (nombre, emoji): funcionan con teclado y lectores de pantalla.
- Foco visible con `:focus-visible` en todos los controles.
- `aria-live="polite"` en el estado de envío y `role="alert"` en los errores.
- Modal con `role="dialog"`, `aria-modal`, foco atrapado, cierre con `Esc`.
- Botones de 52 px mínimo y campos de 16 px (evita el zoom automático de iOS).
- `prefers-reduced-motion`: desactiva animaciones, confeti, fuegos y el sobre;
  el contenido se muestra completo.
- La animación de entrada es mejora progresiva: si falla, todo se ve igual.

---

## 12. Problemas frecuentes

**"El servidor respondió algo inesperado"**
La URL del `endpoint` no es válida o el despliegue no es "Cualquier persona".
Verifique que termine en `/exec` (no `/dev`) y pruebe `URL?accion=estado`.

**"La cajita aún no está lista" / no se guarda nada**
La hoja conserva la estructura anterior. Abra el menú **Cajita 2027 →
Inicializar o reparar hoja**. Se migra sola y crea un respaldo.

**Se guardó la huellita pero la hoja no cambió**
Está mirando una versión antigua del script. Cree **Nueva implementación** y use la
URL nueva.

**"Falta la propiedad SPREADSHEET_ID"**
El script es independiente (no vinculado). Ejecute `inicializarHoja` desde un script
vinculado a la hoja, o configure el ID con **Configurar propiedades**.

**La vista previa de WhatsApp no aparece**
1. `og-image.jpg` debe existir y ser de 1200×630.
2. Las URLs de `og:image` deben ser absolutas y accesibles públicamente.
3. WhatsApp cachea: pruebe en un chat nuevo o con
   [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/).

**El modal no aparece aunque la huellita se guardó**
Abra la consola (F12). Verifique que existan `<canvas id="cielo">` y
`<canvas id="confeti">` en `index.html`.

**"La cajita está ocupada"**
Alguien más está guardando en ese instante. Espere 2 segundos: es la protección de
concurrencia funcionando.

**"Ha dejado varias huellitas seguidas"**
Límite de 10 envíos por hora por navegador. Ajustable en
`CFG.MAX_ENVIOS_POR_HORA`.

**Los encabezados no coinciden**
Alguien editó la fila 1. Restaure las 10 columnas exactas o use una hoja nueva y
ejecute `inicializarHoja`.

---

## 13. Límites conocidos de Google Apps Script (gratuito)

- Latencia típica de 0,5–2 s por envío (el botón muestra "Guardando su huellita…").
- Límite de ejecuciones simultáneas por cuenta (~30). Con `LockService` es más que
  suficiente para un LIVE de la manada.
- Cuota diaria de tiempo de ejecución (90 min en cuentas gratuitas).
- La hoja admite ~10 millones de celdas: 10 columnas permiten ~1 M de huellitas.

---

## 14. Privacidad

- No se piden correo, teléfono, contraseña ni cuenta.
- No se guardan direcciones IP.
- Los mensajes son visibles únicamente para quien administra la hoja.
- Al terminar, puede borrar la pestaña `Deseos_2027` (y sus respaldos) o el archivo
  completo de Drive.

---

## 15. Checklist final antes de publicar

- [ ] `inicializarHoja` ejecutada y pestaña `Deseos_2027` con las 10 columnas.
- [ ] Web App publicado con acceso **Cualquier persona**.
- [ ] `endpoint` de `js/config.js` con la URL `/exec` correcta.
- [ ] `URL?accion=estado` devuelve JSON con `abierto` y `anioAnterior`.
- [ ] `assets/images/og-image.jpg` incluido (1200×630).
- [ ] URLs absolutas de Open Graph reemplazadas en `index.html`.
- [ ] Repositorio subido y GitHub Pages activo.
- [ ] Una huellita de prueba con los tres mensajes verificada en la hoja.
- [ ] Prueba hecha desde un celular real (y desde TikTok).
- [ ] Cajita cerrada al terminar el evento.

---

Hecho con cariño por la Manada Milú para recibir el 2027 🐘💙
