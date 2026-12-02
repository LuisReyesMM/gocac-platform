# GO CAC — auditoría de seguridad y estabilidad

**Fecha:** 2 de diciembre de 2026  
**Repositorio:** `LuisReyesMM/gocac-platform`  
**Rama revisada:** `feature/gocac-finalizacion`  
**Commit auditado:** `bc1f8b4f5ecb3bb22deebd25e51370b12cad5388`  
**Alcance:** inspección estática de código versionado y resultados de GitHub Actions. No se tuvo acceso a secretos, paneles de hosting, Stripe Dashboard ni datos de MongoDB.

## Resumen ejecutivo

Las auditorías de dependencias de frontend y backend reportaron cero vulnerabilidades en la última ejecución verificada. Las 17 pruebas backend pasaron en CI. Esto no equivale a una certificación de seguridad ni a una prueba integral de pagos/producción.

La aplicación ya tiene autenticación JWT en middleware, autorización por roles en rutas administrativas, verificación de firma en el webhook de Stripe, cálculo del precio en servidor, validación de inscripciones y calificación de quizzes en backend. Esta revisión se enfoca en riesgos que todavía requieren trabajo.

## Hallazgos y acciones

### 1. Pagos y Stripe
- **Corregido en esta revisión:** el modo demostración queda bloqueado al iniciar en `NODE_ENV=production`; el backend contrasta el importe cobrado en Checkout con el importe esperado incluido por el servidor en los metadatos firmados; valida el modo live/test; bloquea claves Stripe de prueba y modo demo en producción; la creación de Checkout usa una clave de idempotencia derivada del usuario, curso y clave de intento del cliente. El frontend permite el encabezado de idempotencia en CORS.
- **Corregido en esta revisión:** los cupones solo pueden ser creados por administradores; los canjes gratuitos con cupón activo actualizan el contador de usos cuando se añade una inscripción nueva.
- **Pendiente alto:** no existe un libro de pagos persistente que relacione orden, sesión, PaymentIntent, reembolsos, contracargos y estado de acceso. La inscripción con `$addToSet` evita duplicar el curso ante webhooks repetidos, pero no proporciona conciliación financiera ni revocación automática por reembolso.
- **Pendiente:** probar firmas válidas/ inválidas, eventos repetidos, pagos fallidos, pagos asíncronos y cambios de precio con Stripe CLI en modo de prueba. No se han probado credenciales reales.

### 2. Cuentas, contraseñas y permisos
- **Estado observado:** JWT HS256 verificado, usuario recuperado de MongoDB en cada petición, contraseñas con bcrypt y límites de intentos en login/registro.
- **Corregido en esta revisión:** el middleware de autenticación carga solo los campos necesarios para la autorización y el funcionamiento habitual, en lugar del documento completo del usuario.
- **Pendiente alto:** tokens de siete días guardados en localStorage; no hay revocación inmediata, rotación/refresh token, verificación de correo, recuperación de contraseña ni MFA. El riesgo de robo de token por XSS requiere CSP y una estrategia de sesión revisada.
- **Pendiente operativo:** confirmar configuración de proxy y almacén distribuido para rate limits en despliegues con varias instancias. El limitador en memoria no comparte contadores entre réplicas.

### 3. Cursos, certificados y evaluaciones
- **Estado observado:** el aula, foro y descarga de preguntas requieren autenticación e inscripción; las respuestas correctas no se envían en el endpoint público del quiz; la calificación ocurre en el backend.
- **Corregido en esta revisión:** la calificación de evaluaciones y la escritura de progreso tienen límites específicos de solicitudes.
- **Pendiente alto:** la finalización de clases sin quiz se puede registrar mediante una petición autenticada sin evidencia de reproducción o tiempo de estudio. La elegibilidad del certificado depende de ese progreso. El PDF actual se genera en el navegador y está rotulado como constancia de demostración sin acreditación oficial; no debe presentarse como certificado oficial verificable.
- **Pendiente:** almacenar intentos y calificaciones de forma persistente, definir reglas académicas por curso y emitir certificados verificables desde el servidor.

### 4. Datos personales
- **Corregido en esta revisión:** el listado administrativo de usuarios devuelve solo identificador, nombre, correo, empresa, rol y fecha de registro, con límite de 100 resultados; ya no serializa progreso ni cursos comprados en esa pantalla.
- **Pendiente:** política de privacidad, plazos de retención y eliminación, exportación de datos, auditoría de accesos administrativos, cifrado/backup y revisión de proveedores que procesan datos.
- **Pendiente:** revisar exposición de datos en respuestas de foro, errores, logs, respaldos y servicios externos. No se inspeccionaron datos reales ni configuración del proveedor.

### 5. Rendimiento y estabilidad
- **Corregido en esta revisión:** límite inicial de 100 cursos y 100 preguntas por consulta; índice compuesto en preguntas por curso y fecha.
- **Pendiente alto:** no hay paginación completa ni límites de resultados configurables para todos los listados; progreso y cursos comprados viven en arrays embebidos del usuario y pueden crecer sin límite; el middleware de autenticación aún necesita una estrategia de carga eficiente para cuentas con mucho historial.
- **Pendiente:** pruebas de carga con escenarios de alumnos simultáneos, pool de conexiones, Redis para rate limits y caché, colas para tareas pesadas, métricas, alertas, backups y recuperación ante fallos.
- **Observación:** la disponibilidad de MongoDB se consulta en `/api/health`, pero falta una estrategia completa de readiness/liveness y monitorización de dependencias externas.

## Validaciones automáticas

- Auditoría de dependencias frontend: 0 vulnerabilidades en la ejecución verificada.
- Auditoría de dependencias backend: 0 vulnerabilidades en la ejecución verificada.
- Pruebas backend: 22/22 aprobadas, incluyendo bloqueo de modo demo en producción, rechazo de claves Stripe de prueba y preflight CORS para idempotencia.
- Build y lint del frontend: correctos en la ejecución verificada.

## Siguiente secuencia recomendada

1. Completar conciliación de pagos y reembolsos con un modelo de órdenes/pagos persistente.
2. Añadir pruebas de integración Stripe CLI y MongoDB de prueba.
3. Definir sesiones seguras, revocación de tokens y recuperación de cuenta.
4. Convertir progreso, intentos y certificados en registros académicos verificables.
5. Completar paginación, índices, métricas y pruebas de carga.
6. Revisar la configuración real de Render/hosting, Stripe, MongoDB y Cloudinary antes de habilitar producción.

**Regla operativa:** no activar pagos reales ni presentar certificados como oficiales hasta completar las pruebas de integración, la conciliación y la revisión de configuración productiva.


## Etapa 1 — Registro financiero y Stripe (implementación inicial)

- Se agregaron modelos persistentes de órdenes/pagos y eventos Stripe con claves únicas para idempotencia.
- El backend crea la orden pendiente antes de generar Checkout y vincula la sesión mediante metadata de servidor.
- El webhook procesa confirmaciones, expiraciones, fallos, reembolsos y disputas; los eventos duplicados se reconocen mediante un identificador único.
- La política aprobada por GO CAC retira el curso del usuario al recibir la confirmación Stripe de cualquier importe reembolsado. El panel financiero y el endpoint de reembolso están restringidos a administradores.
- Los reembolsos se solicitan desde el backend; la solicitud no retira el acceso por sí sola. La revocación ocurre al recibir el evento confirmado de Stripe.
- Los eventos de disputa abierta quedan registrados como disputados; una disputa perdida revoca el acceso y una ganada lo restaura si no hubo reembolso. Esta regla es operativa provisional y debe confirmarse como política comercial.
- La reconciliación automática programada, los reportes de diferencias, la integración Stripe CLI y las pruebas con MongoDB real permanecen pendientes.


### Endpoints administrativos añadidos en la Etapa 1

- `GET /api/admin/pagos?page=1&limit=25`: consulta paginada del libro de pagos; requiere rol administrador.
- `POST /api/admin/pagos/conciliar`: vuelve a consultar hasta 50 órdenes pendientes en Stripe y sincroniza estados observables; requiere rol administrador.
- `POST /api/admin/pagos/:id/reembolso`: solicita reembolso total o parcial mediante Stripe, con clave de idempotencia; requiere rol administrador y encabezado `Idempotency-Key`.
- El acceso se revoca al procesar el evento confirmado `charge.refunded` o el evento de reembolso exitoso; una solicitud pendiente no retira acceso por sí sola.

**Límites actuales:** la conciliación es manual y por lotes de hasta 50 órdenes locales pendientes; no es una conciliación contable diaria automatizada ni una importación exhaustiva de todos los movimientos Stripe. La configuración del webhook, los secretos y el flujo real de pago/reembolso todavía deben verificarse en el entorno de pruebas de Stripe. No se han ejecutado cobros ni reembolsos reales.
