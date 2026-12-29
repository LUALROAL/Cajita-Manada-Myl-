# Proyecto: Muro de deseos y propósitos 2027

Actúa como un desarrollador senior especializado en HTML5, CSS3, JavaScript vanilla, diseño UX/UI e integraciones con Google Apps Script.

Necesito que desarrolles una aplicación web completa, funcional y lista para producción, sin utilizar frameworks ni dependencias innecesarias.

## 1. Objetivo de la aplicación

Crear una página web interactiva para una dinámica de fin de año en la que los participantes puedan ingresar mediante un enlace público, identificarse de forma opcional y escribir sus deseos, metas y propósitos para el próximo año.

Todos los registros deben almacenarse centralizadamente y estar disponibles únicamente para el administrador.

La aplicación será publicada mediante GitHub Pages.

## 2. Tecnologías

- HTML5.
- CSS3.
- JavaScript vanilla.
- Google Apps Script como backend.
- Google Sheets como base de datos.
- GitHub Pages para el alojamiento del frontend.
- Fetch API para la comunicación con el backend.

No utilizar Node.js como servidor ni tecnologías que requieran un servidor propio.

## 3. Diseño visual

Quiero una página moderna, atractiva, elegante, emotiva y con temática de Año Nuevo.

### Estilo visual

- Fondo oscuro con degradados azul, morado y negro.
- Detalles dorados y plateados.
- Estrellas animadas.
- Partículas flotantes.
- Efectos de brillo suaves.
- Fuegos artificiales animados.
- Tarjetas con efecto glassmorphism.
- Botones grandes y llamativos.
- Transiciones suaves.
- Diseño responsive para celulares, tablets y computadores.
- Excelente experiencia desde navegadores móviles.

La página debe transmitir ilusión, esperanza, felicidad y nuevos comienzos.

Evitar sobrecargar la interfaz con demasiadas animaciones.

## 4. Pantalla principal

Mostrar una bienvenida con el siguiente contenido:

**✨ Un nuevo año, nuevas metas ✨**

**Mis deseos para el 2027**

Texto introductorio:

«Cada nuevo año es una oportunidad para comenzar de nuevo. Escriba sus deseos, metas y propósitos para este 2027. Este espacio es para imaginar, soñar y compartir lo que espera alcanzar».

Agregar un botón principal:

**🌟 Escribir mi deseo**

Al presionarlo, mostrar el formulario mediante una transición suave o desplazamiento hacia la sección correspondiente.

## 5. Formulario de participación

### Campo 1: Identificación

El participante debe poder elegir cómo desea identificarse.

Mostrar tres opciones visuales:

- 👤 Mi nombre.
- 🎭 Anónimo.
- 😊 Un emoji.

Si selecciona «Mi nombre», mostrar un input para escribir su nombre.

Si selecciona «Anónimo», registrar automáticamente la identificación como «Anónimo».

Si selecciona «Un emoji», mostrar un selector visual de emojis.

Ejemplos:

❤️ 🦋 🌻 🌙 ⭐ 🐻 🐼 🦁 🐘 🦄 🐱 🐶 🐸 🐧 🐢 🦊 🌈 🔥 🚀 👑 💎 🌸 🍀 🎉

El participante podrá seleccionar un emoji como identificación.

No solicitar correo electrónico, teléfono, contraseña ni registro de usuario.

### Campo 2: Categoría del deseo

Permitir seleccionar opcionalmente una categoría mediante tarjetas o botones:

- ❤️ Amor.
- 👨‍👩‍👧‍👦 Familia.
- 💰 Finanzas.
- 💪 Salud.
- 🎓 Educación.
- 💼 Trabajo.
- ✈️ Viajes.
- 🌱 Crecimiento personal.
- 🙏 Espiritualidad.
- 🎯 Metas personales.
- ✨ Otros.

### Campo 3: Mi deseo para el próximo año

Crear un textarea amplio y cómodo para escribir.

Título:

**¿Qué desea alcanzar en el 2027?**

Placeholder:

«Escriba aquí sus deseos, sueños, metas y propósitos para el próximo año...»

Características:

- Campo obligatorio.
- Contador de caracteres en tiempo real.
- Máximo 2.000 caracteres.
- Permitir saltos de línea.
- Validar que no se envíen únicamente espacios.
- Diseño cómodo para escribir desde el celular.

### Botón de envío

**💌 Guardar mi deseo**

Mientras se procesa el envío:

- Deshabilitar el botón.
- Mostrar un indicador de carga.
- Evitar envíos duplicados por múltiples clics.
- Mostrar mensajes de error claros si falla la conexión.

## 6. Confirmación del registro

Cuando el deseo se haya guardado correctamente, mostrar una pantalla o modal de celebración.

Incluir:

- Animación de confeti.
- Estrellas.
- Fuegos artificiales.
- Mensaje de agradecimiento.

Texto:

**🎉 ¡Su deseo ha sido guardado!**

«Que este nuevo año esté lleno de oportunidades, felicidad y sueños cumplidos. Gracias por compartir sus propósitos».

Agregar un botón:

**✨ Escribir otro deseo**

No mostrar la confirmación hasta que el backend haya confirmado realmente el almacenamiento.

## 7. Almacenamiento centralizado

Crear un backend mediante Google Apps Script conectado a Google Sheets.

La hoja de cálculo debe llamarse:

**Deseos_2027**

Cada participación debe almacenarse como una fila independiente.

Estructura de columnas:

| Campo | Descripción |
|---|---|
| ID | Identificador único |
| Fecha | Fecha del registro |
| Hora | Hora del registro |
| Año | Año de la dinámica |
| TipoIdentificacion | Nombre, Anónimo o Emoji |
| Identificacion | Nombre, Anónimo o emoji seleccionado |
| Categoria | Categoría del deseo |
| Deseo | Texto completo del participante |
| Estado | Activo o Eliminado |

Utilizar la zona horaria America/Bogota.

Generar el identificador y la fecha desde el backend, no desde el navegador.

El almacenamiento debe funcionar para todos los participantes, independientemente del dispositivo o navegador utilizado.

No utilizar localStorage como base de datos principal.

## 8. Panel privado del administrador

Necesito poder consultar todos los deseos organizadamente.

Implementar una solución administrativa segura.

El administrador debe poder:

- Consultar todos los deseos.
- Ver el total de participantes o registros.
- Buscar por nombre o identificación.
- Buscar palabras dentro de los deseos.
- Filtrar por categoría.
- Filtrar por fecha.
- Filtrar por tipo de identificación.
- Ordenar del más reciente al más antiguo.
- Leer el contenido completo de cada deseo.
- Eliminar registros inapropiados.
- Exportar los registros a CSV o Excel.

La información privada no debe estar disponible públicamente.

El panel administrativo puede implementarse mediante la propia interfaz de Google Sheets, complementada con filtros y un menú personalizado de Google Apps Script.

Priorizar esta alternativa para evitar implementar un sistema de autenticación innecesariamente complejo.

Si se desarrolla un panel web independiente, debe tener autenticación real y autorización de administrador desde el backend.

No utilizar contraseñas escritas directamente en JavaScript.

## 9. Seguridad

Implementar las siguientes medidas:

- Validación de campos tanto en frontend como en backend.
- Sanitización de entradas.
- Protección contra inyección de fórmulas en Google Sheets.
- Protección contra XSS.
- No interpretar el texto del participante como HTML.
- Límites de longitud.
- Prevención de envíos duplicados.
- Protección básica contra spam y abuso.
- Manejo adecuado de solicitudes simultáneas mediante LockService.
- No exponer credenciales ni información sensible en el repositorio.
- No exponer públicamente los registros almacenados.
- No permitir que un participante consulte o elimine registros ajenos.
- No almacenar direcciones IP ni datos personales innecesarios.

Considerar las limitaciones de CORS y las redirecciones de Google Apps Script.

La integración debe funcionar realmente desde el dominio de GitHub Pages.

No utilizar mode: no-cors como solución para confirmar que un registro fue guardado, ya que impide verificar correctamente la respuesta.

## 10. Configuración centralizada

Crear un archivo config.js que permita modificar fácilmente:

- Año de la dinámica.
- Título principal.
- Mensaje de bienvenida.
- Mensaje de agradecimiento.
- URL del endpoint de Google Apps Script.
- Categorías disponibles.
- Emojis disponibles.
- Longitud máxima del deseo.
- Activación o desactivación de animaciones.
- Estado de la dinámica: abierta o cerrada.

Quiero poder reutilizar esta aplicación en próximos años cambiando únicamente su configuración.

El estado de apertura o cierre también debe validarse en el backend.

## 11. Accesibilidad

- Contraste adecuado.
- Navegación mediante teclado.
- Etiquetas accesibles en los campos.
- Indicadores de foco visibles.
- Compatibilidad con lectores de pantalla.
- Respetar prefers-reduced-motion.
- Botones suficientemente grandes para pantallas táctiles.
- Mensajes de validación comprensibles.

## 12. Estructura del proyecto

Organizar el proyecto de la siguiente manera:

```text
/
├── index.html
├── css/
│   ├── styles.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── config.js
│   ├── api.js
│   ├── form.js
│   ├── emojis.js
│   └── animations.js
├── assets/
│   ├── icons/
│   └── images/
├── backend/
│   └── Code.gs
├── README.md
└── .gitignore
```

Puedes ajustar la estructura si existe una alternativa más limpia, manteniendo el proyecto sencillo.

## 13. Integración con Google Apps Script

Desarrollar el código completo del backend.

Debe incluir:

- Función para inicializar la hoja de cálculo.
- Creación automática de encabezados.
- Recepción de registros.
- Validación de datos.
- Generación de identificadores únicos.
- Guardado de registros.
- Control de concurrencia.
- Manejo de excepciones.
- Respuestas JSON estructuradas.
- Validación del estado de la dinámica.
- Registro de errores sin almacenar innecesariamente información personal.

Configurar el identificador de la hoja de cálculo mediante Script Properties.

Documentar cómo implementar y publicar el Web App de Google Apps Script, incluyendo los permisos necesarios y las restricciones de acceso.

Si Google Apps Script presenta alguna limitación técnica para la comunicación directa con GitHub Pages, implementar una alternativa funcional y segura, explicando claramente la configuración necesaria.

## 14. Experiencia adicional

Agregar los siguientes detalles:

- Año destacado visualmente.
- Animaciones de entrada.
- Selector de emojis interactivo.
- Resaltado de la categoría seleccionada.
- Indicador de caracteres.
- Mensajes de validación junto a cada campo.
- Botón para volver al inicio.
- Mensaje de dinámica cerrada cuando no se permitan más registros.
- Favicon relacionado con Año Nuevo.
- Metadatos Open Graph para compartir el enlace por WhatsApp.

Cuando se comparta el enlace, debe aparecer una vista previa atractiva con el título «Mis deseos para el 2027».

## 15. Pruebas

Realizar pruebas funcionales de los siguientes escenarios:

1. Guardar un deseo con nombre.
2. Guardar un deseo anónimo.
3. Guardar un deseo identificado con emoji.
4. Intentar enviar el formulario vacío.
5. Intentar enviar únicamente espacios.
6. Superar el límite de caracteres.
7. Presionar varias veces el botón de guardar.
8. Simular una pérdida de conexión.
9. Verificar el almacenamiento real en Google Sheets.
10. Verificar el funcionamiento desde un celular.
11. Verificar que dos participantes puedan enviar simultáneamente.
12. Verificar que los registros no sean accesibles públicamente.
13. Verificar la protección contra fórmulas y código HTML malicioso.
14. Verificar el funcionamiento cuando la dinámica esté cerrada.

No utilizar datos simulados como sustituto del almacenamiento real.

## 16. Publicación en GitHub Pages

Preparar el proyecto para publicarse directamente desde un repositorio de GitHub.

Considerar que GitHub Pages puede publicar el proyecto dentro de una subruta correspondiente al nombre del repositorio.

Utilizar rutas relativas para los recursos.

Entregar instrucciones detalladas para:

1. Crear el repositorio.
2. Subir los archivos.
3. Configurar Google Sheets.
4. Configurar Google Apps Script.
5. Obtener la URL del backend.
6. Configurar la URL en el frontend.
7. Publicar mediante GitHub Pages.
8. Probar el enlace público.
9. Consultar los deseos recibidos.
10. Exportar los resultados.
11. Cerrar la dinámica.
12. Reutilizarla para otro año.

## 17. Entregables

Quiero que desarrolles la aplicación completa.

No entregues únicamente ejemplos, pseudocódigo, diseños ni explicaciones.

Genera todos los archivos necesarios con su código funcional.

Incluye un README.md detallado en español.

Antes de finalizar, revisa que:

- No existan archivos faltantes.
- No existan errores de JavaScript.
- Todos los botones funcionen.
- El formulario guarde realmente los datos.
- La aplicación funcione en GitHub Pages.
- Los deseos queden almacenados centralizadamente.
- El administrador pueda consultar los registros.
- Los datos privados no sean públicos.
- La interfaz sea visualmente atractiva.

Si necesitas que yo cree manualmente una hoja de Google Sheets o configure algún permiso, indícame exactamente cómo hacerlo, paso a paso.

**Prioridad: entregar una aplicación completa, funcional, segura, bonita, fácil de configurar y sin costos obligatorios para esta dinámica.**