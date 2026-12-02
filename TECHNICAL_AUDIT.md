# GO CAC — Auditoría técnica inicial

**Fecha:** 1 de diciembre de 2026  
**Repositorio:** `LuisReyesMM/gocac-platform`  
**Rama auditada:** `feature/gocac-finalizacion`  
**Rama base:** `main`  
**Alcance:** revisión estática del código fuente y configuración versionada. No se ejecutaron la aplicación, la base de datos ni los servicios externos.

## Resumen ejecutivo

El repositorio contiene una base funcional de LMS construida con React 19, Vite 7, React Router 7, Express 5 y MongoDB/Mongoose. Incluye pantallas de catálogo, autenticación, aula, cursos del alumno, panel de instructores y panel administrativo, además de integraciones previstas con Stripe y Cloudinary.

**Estado para lanzamiento: NO APTO para producción hasta resolver los hallazgos críticos.**

La prioridad no es reconstruir el frontend: es cerrar las brechas de seguridad y consistencia del backend, centralizar la configuración de servicios y convertir el seguimiento académico en datos verificables del servidor.

## Hallazgos

### CRÍTICOS — bloquean el lanzamiento

#### C-01. Las rutas del backend no verifican identidad ni permisos
- **Evidencia:** `lms-backend/index.js`; rutas `POST /api/cursos`, `PUT /api/cursos/:id`, `POST /api/comprar`, `POST /api/quizzes`, `POST /api/cupones`, `GET /api/usuarios` y `PUT /api/usuarios/rol`.
- **Problema:** no se aplica middleware que valide el JWT ni middleware de autorización por rol. La protección de `ProtectedRoute.jsx`, `PanelAdmin.jsx` y `TeacherDashboard.jsx` depende de valores modificables en `localStorage`; eso solo controla la interfaz, no protege la API.
- **Riesgo:** escalamiento de privilegios, modificación de cursos y roles, consulta de datos de usuarios e inscripciones fraudulentas.
- **Corrección requerida:** middleware JWT con secreto obligatorio, validación de expiración y middleware de roles (`admin`, `maestro`, `alumno`). Aplicarlo en cada ruta privada y comprobar propiedad del recurso.

#### C-02. El flujo de pago confía en el importe enviado por el navegador
- **Evidencia:** `POST /api/create-checkout-session` en `lms-backend/index.js`; `src/pages/CourseDetail.jsx`.
- **Problema:** el servidor recibe `titulo` y `precio` del cliente y los utiliza para crear la sesión de Stripe. No recupera el curso ni su precio desde MongoDB. Tampoco se observa un webhook de Stripe que confirme el pago antes de otorgar acceso.
- **Riesgo:** alterar el importe, pagar menos, manipular el título o acceder a un curso sin un pago confirmado.
- **Corrección requerida:** el cliente envía únicamente el identificador del curso y el cupón; el servidor calcula el total con datos confiables, crea la sesión asociada a usuario/curso y concede la inscripción solo tras verificar la firma y el evento de pago de Stripe. Añadir idempotencia.

#### C-03. Inscripción gratuita manipulable
- **Evidencia:** `POST /api/comprar` en `lms-backend/index.js`; `src/pages/CourseDetail.jsx`.
- **Problema:** la API acepta `usuarioId` y `cursoId` enviados por el navegador y agrega el curso al usuario sin autenticar al solicitante ni verificar que el curso sea gratuito o que exista un cupón válido.
- **Riesgo:** inscripción no autorizada a cursos de pago.
- **Corrección requerida:** derivar el usuario del JWT, validar el curso y el cupón en el servidor, y crear la inscripción de forma transaccional/idempotente.

#### C-04. Los cuestionarios exponen las respuestas correctas
- **Evidencia:** modelo `lms-backend/models/Quiz.js`; `GET /api/quizzes/:cursoId/:claseTitulo` en `lms-backend/index.js`; `src/pages/Classroom.jsx`.
- **Problema:** la API devuelve `respuestaCorrectaIndex` al cliente y la evaluación se califica en el navegador.
- **Riesgo:** el alumno puede consultar las respuestas y manipular su resultado.
- **Corrección requerida:** separar el payload público de preguntas/opciones del modelo de respuestas; enviar las respuestas del alumno al servidor y calificar allí.

### ALTOS — necesarios antes de producción

#### A-01. Certificados sin verificación académica suficiente
- **Evidencia:** `GET /api/certificados/comprobar/:cursoId` en `lms-backend/index.js`; `src/pages/Classroom.jsx`; `src/components/Certificado.jsx`.
- **Problema:** la elegibilidad se determina comprobando si existe al menos un quiz en el curso. El PDF se genera en el navegador. No se valida identidad, inscripción, finalización de todas las clases ni calificación aprobatoria en el servidor.
- **Corrección requerida:** persistir progreso y evaluaciones; emitir un certificado desde el servidor solo cuando se cumplan reglas de finalización y aprobación. Generar un identificador verificable.

#### A-02. Progreso académico almacenado en el navegador
- **Evidencia:** `src/pages/Classroom.jsx` usa claves `aprobadas_${id}` de `localStorage`; `src/pages/MyClasses.jsx` muestra una barra fija de progreso.
- **Problema:** el avance puede borrarse o alterarse, no sincroniza entre dispositivos y la pantalla de mis cursos no refleja un porcentaje real.
- **Corrección requerida:** modelo de progreso/inscripción en MongoDB, endpoints autenticados para guardar avance y cálculo del porcentaje en servidor.

#### A-03. Gestión de roles sin control de acceso
- **Evidencia:** `PUT /api/usuarios/rol` en `lms-backend/index.js`; `src/components/PanelAdmin.jsx`.
- **Problema:** no se verifica que quien cambia roles sea administrador; tampoco se limita el conjunto de roles ni se protege contra cambios peligrosos del último administrador.
- **Corrección requerida:** autorización admin en backend, lista permitida de roles, auditoría de cambios y protección del último administrador.

#### A-04. Preguntas del foro y respuestas sin autenticación
- **Evidencia:** rutas `POST /api/preguntas`, `POST /api/preguntas/:preguntaId/responder` y lecturas del foro en `lms-backend/index.js).
- **Problema:** nombre, autor y rol se reciben del navegador; no se verifica inscripción ni que quien responde sea instructor del curso.
- **Corrección requerida:** identidad derivada del JWT, autorización por curso, validación de contenido y límites de carga/tamaño para archivos.

#### A-05. Validación de entradas y manejo de errores insuficientes
- **Evidencia:** controladores inline en `lms-backend/index.js`.
- **Problema:** faltan esquemas de validación consistentes para ObjectIds, correos, contraseñas, roles, precios, cupones y payloads; varios errores internos se responden como 500 genérico.
- **Corrección requerida:** validación de entrada, límites de tamaño, rate limiting para autenticación y respuestas de error uniformes sin filtrar detalles internos.

#### A-06. Configuración de API inconsistente
- **Evidencia:** frontend apunta a distintos hosts: `https://gocac.store`, `https://api-salud-backend.onrender.com`, `https://gocac-backend.onrender.com`.
- **Problema:** no existe una configuración centralizada de URL de API. Distintas pantallas podrían comunicarse con despliegues diferentes.
- **Corrección requerida:** variable `VITE_API_URL`, cliente HTTP común y configuración CORS por entorno. Confirmar cuál dominio es el backend productivo.

#### A-07. Secreto JWT con fallback inseguro
- **Evidencia:** generación de JWT en `lms-backend/index.js` usa `process.env.JWT_SECRET || 'secreto_temporal_gocac'`.
- **Problema:** el servicio puede arrancar con un secreto predecible si falta la variable de entorno.
- **Corrección requerida:** fallar al iniciar si faltan secretos requeridos; rotar el secreto en despliegues y revisar configuración/secretos del proveedor de hosting.

### MEDIOS — calidad, operación y producto

#### M-01. Datos de demostración ajenos al sector salud
- **Evidencia:** `src/pages/Home.jsx` y `lms-backend/seed.js`.
- **Problema:** aparecen cursos de Google/IBM/Meta, categorías tecnológicas, empresas de otros sectores y contenido de ejemplo que no corresponde al producto de educación en salud.
- **Corrección requerida:** catálogo de salud curado, categorías configurables y contenido con autoría/licencias verificadas.

#### M-02. Script de seed destructivo
- **Evidencia:** `lms-backend/seed.js` ejecuta `Course.deleteMany({})` antes de insertar cursos demo.
- **Problema:** si se ejecuta contra la base real, elimina todo el catálogo de cursos.
- **Corrección requerida:** eliminar la operación destructiva; usar upserts idempotentes en entorno de desarrollo o una base separada. No ejecutar este script en producción.

#### M-03. Falta de estrategia de pruebas
- **Evidencia:** `lms-backend/package.json` contiene un script test que solo imprime “no test specified” y termina con error; no se identificó suite de pruebas en el árbol revisado.
- **Corrección requerida:** pruebas unitarias e integración para autenticación, permisos, pagos/webhooks, inscripciones, cuestionarios, progreso y certificados.

#### M-04. Documentación y metadatos de producto incompletos
- **Evidencia:** `README.md` mantiene el texto base de Vite; `index.html` y `package.json` conservan metadatos genéricos.
- **Corrección requerida:** documentación de arquitectura, instalación, variables de entorno, despliegue, operación y recuperación; actualizar título, descripción y branding.

#### M-05. Backend sin comprobación de salud ni arranque robusto
- **Evidencia:** `lms-backend/index.js` usa puerto fijo 5000 y abre el listener sin esperar a que MongoDB conecte correctamente.
- **Corrección requerida:** usar `process.env.PORT`, endpoint de health/readiness y cerrar el proceso si faltan configuración o conexión esencial.

## Plan de remediación propuesto

1. **Fundación y configuración:** centralizar URL de API, validar variables obligatorias, manejo de errores, CORS por entorno y health checks.
2. **Seguridad:** middleware JWT/roles, validación de entradas, rate limiting y protección de todas las rutas privadas.
3. **Comercio:** precio/cupones calculados en servidor, Stripe Checkout seguro, webhook firmado e inscripción idempotente.
4. **Experiencia educativa:** persistencia de inscripciones y progreso, evaluaciones calificadas en backend y certificados verificables.
5. **Contenido y UX:** retirar demos no relacionados con salud, catálogo por especialidad, accesibilidad y responsive.
6. **Calidad y lanzamiento:** pruebas, documentación, revisión de variables del hosting, backups, monitoreo y checklist de producción.

## Límites de esta auditoría

Esta es una auditoría estática del código versionado. No se tuvo acceso a valores de variables de entorno, paneles de Render/hosting, Stripe, Cloudinary ni MongoDB; tampoco se ejecutaron build, lint, pruebas, pagos o flujos de usuario. Por ello, los hallazgos describen lo que el código revisado permite observar y deben complementarse con pruebas de integración y revisión de la configuración desplegada.

**Regla de seguridad:** no ejecutar `lms-backend/seed.js` contra datos reales. No publicar secretos en el repositorio ni en incidencias.
