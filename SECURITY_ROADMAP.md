# GO CAC — hoja de ruta de seguridad, integridad y escalabilidad

**Repositorio:** `LuisReyesMM/gocac-platform`  
**Rama de trabajo:** `feature/gocac-finalizacion`  
**Estado:** plan de ejecución; no implica cambios en producción.

## Principios de trabajo

1. Mantener cambios pequeños y revisables, una etapa por vez.
2. No almacenar secretos ni datos personales reales en el repositorio.
3. No activar cobros reales ni modificar producción sin pruebas de integración y aprobación.
4. Cada etapa debe incluir pruebas automatizadas, criterios de aceptación y actualización del informe técnico.
5. Mantener compatibilidad con compras existentes y migrar datos de forma reversible.

## Orden y entregables

### Etapa 1 — Registro financiero, conciliación y reembolsos Stripe
**Prioridad: crítica.**  
**Estado:** primera implementación backend guardada en la rama de trabajo; falta prueba de extremo a extremo con Stripe CLI, MongoDB de pruebas y cuenta Stripe test.

Entregables:
- Modelo persistente de orden/compra con usuario, curso, importe, moneda, cupón, estado y referencias de Stripe.
- Registro de Checkout Session y PaymentIntent, con índices únicos para impedir duplicados.
- Procesamiento idempotente de webhooks y almacenamiento de eventos procesados.
- Estados de pago explícitos: pendiente, pagado, fallido, reembolsado y en disputa.
- Flujo controlado de reembolso, con registro del motivo, actor, importe y resultado.
- Reconciliación entre órdenes locales y Stripe, con reporte de diferencias.
- Reglas de acceso al curso ligadas al estado de pago, con manejo de reembolso y disputa.

Criterios de aceptación:
- Un webhook repetido no crea dos compras ni dos registros financieros.
- Una sesión no concede acceso si el importe, moneda, modo o referencias no coinciden.
- La redirección del navegador no concede acceso; solo un evento válido del servidor.
- Reembolso y disputa quedan reflejados en el historial y aplican la política de acceso definida.
- Las pruebas cubren firmas inválidas, eventos repetidos, pago pendiente/fallido, pago confirmado y reembolso.
- La integración se valida en Stripe test mode antes de cualquier configuración live.

Decisiones de negocio requeridas antes de automatizar la revocación:
- ¿El reembolso es total, parcial o ambos?
- **Decisión confirmada:** al confirmarse cualquier reembolso en Stripe, GO CAC retira inmediatamente el acceso al curso correspondiente.
- **Regla técnica provisional para disputas:** mantener acceso mientras la disputa está abierta; retirar acceso si Stripe la resuelve como perdida; restaurarlo si se gana y no hubo reembolso. Confirmar esta política comercial antes de producción.
- ¿Los cupones tienen límite de usos o caducidad?

### Etapa 2 — Seguridad de sesiones y recuperación de cuentas
**Prioridad: alta.**

Entregables:
- Inventario de sesiones y estrategia de cookies HttpOnly, Secure y SameSite o alternativa documentada.
- Rotación y revocación de sesiones/tokens.
- Cierre de sesión en un dispositivo y en todos los dispositivos.
- Recuperación de contraseña mediante token de un solo uso, con expiración y límites.
- Verificación de correo y protección contra enumeración de cuentas.
- MFA para administradores y maestros, según evaluación.
- Políticas CSP y controles contra XSS/CSRF acordes con el mecanismo de sesión.

Criterios de aceptación:
- Una sesión revocada deja de autorizar peticiones.
- Los tokens de recuperación no son reutilizables y expiran.
- Los endpoints sensibles están limitados y auditados.
- Las pruebas cubren expiración, rotación, revocación y abuso de solicitudes.

### Etapa 3 — Progreso académico y certificados verificables
**Prioridad: alta.**

Entregables:
- Modelo independiente de progreso por alumno, curso y lección.
- Registro de intentos, respuestas, calificación, fecha y versión de evaluación.
- Reglas de aprobación configurables por curso.
- Emisión de certificados desde backend después de comprobar requisitos.
- Folio único, fecha de emisión y página de verificación pública que no exponga datos innecesarios.
- Política de revocación/corrección de certificados.

Criterios de aceptación:
- El cliente no puede marcar arbitrariamente un curso como aprobado.
- Las evaluaciones se califican en el servidor y conservan el historial.
- No se emite un certificado válido sin cumplir las reglas.
- El folio puede verificarse y una revocación se refleja en la consulta pública.

### Etapa 4 — Protección y administración de datos personales
**Prioridad: alta.**

Entregables:
- Inventario y clasificación de datos personales.
- Matriz de permisos por rol y finalidad.
- Minimización de datos en respuestas API, logs y paneles.
- Registro de acciones administrativas sensibles.
- Flujos de acceso, corrección, exportación y eliminación conforme a las obligaciones aplicables.
- Política de retención y eliminación de respaldos.
- Revisión de proveedores, transferencias y medidas de protección.

Criterios de aceptación:
- Cada endpoint devuelve solo los datos necesarios para su finalidad.
- Las acciones administrativas sensibles quedan auditadas.
- Los flujos de datos y retención están documentados.
- Las pruebas impiden que un alumno consulte información de otro.

### Etapa 5 — Rendimiento y escalabilidad MongoDB
**Prioridad: alta antes de escalar tráfico.**

Entregables:
- Línea base de latencia, throughput, errores y consumo de conexiones.
- Paginación en todos los listados relevantes.
- Revisión de índices con explain plans y métricas reales.
- Migración gradual de arrays de cursos/progreso si su crecimiento lo justifica.
- Pruebas de carga con perfiles de 100, 250 y 500 usuarios virtuales.
- Evaluación de Redis para rate limits compartidos y caché donde sea seguro.
- Readiness/liveness, observabilidad, alertas y procedimientos de recuperación.

Criterios de aceptación:
- Pruebas reproducibles con mezcla realista de login, catálogo, aula, progreso y evaluaciones.
- Umbrales de latencia y error acordados antes de ejecutar la prueba.
- Sin duplicación ni pérdida de escrituras académicas o financieras bajo concurrencia.
- Capacidad, límites y costos documentados; no se declara capacidad objetivo sin medición.

## Dependencias y orden

- La Etapa 1 establece la fuente confiable del estado de compra que consumirá el control de acceso.
- La Etapa 2 protege la identidad que vincula compras, progreso y datos.
- La Etapa 3 consume la identidad y la inscripción confiable para emitir credenciales.
- La Etapa 4 atraviesa todas las etapas y debe revisarse en cada entrega.
- La Etapa 5 se prepara desde el inicio (índices y métricas), pero la prueba de capacidad se ejecuta después de estabilizar los flujos críticos.

## Estado inicial

- La rama de trabajo ya contiene controles iniciales para Stripe, autenticación, roles, cursos y evaluaciones.
- CI reportó build, lint, pruebas backend y auditorías de dependencias aprobadas en el commit de código verificado.
- No se ha realizado una prueba real con Stripe, base de datos productiva, datos de alumnos o carga concurrente.
- No se debe considerar la plataforma certificada ni lista para producción por el solo resultado de CI.

## Próximo trabajo

Iniciar la Etapa 1 diseñando el modelo de órdenes y eventos Stripe, los índices únicos y la máquina de estados. Antes de implementar la revocación automática por reembolso, confirmar las decisiones de negocio indicadas arriba.
