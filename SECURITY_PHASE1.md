# GOCAC — Fase 1: Seguridad

## Estado
Primera pasada de endurecimiento aplicada sobre una copia del proyecto. No se modificaron ni se incluyeron valores reales de `.env`.

## Hallazgos críticos encontrados

1. **Rutas administrativas sin autenticación/autorización del servidor.**
   - Gestión de usuarios y roles.
   - Creación/edición de cursos.
   - Gestión de cupones.
   - Creación de quizzes.
   - Riesgo: escalación de privilegios y modificación completa de la plataforma.

2. **Inscripción a cursos manipulable desde el navegador.**
   - El endpoint recibía `usuarioId` y `cursoId` sin validar identidad ni pago.
   - Riesgo: un usuario podía inscribirse a sí mismo o a otro usuario sin pagar.

3. **Precio de Stripe controlado por el cliente.**
   - El frontend enviaba título y precio al backend.
   - Riesgo: modificación del precio antes de crear Checkout.

4. **No existía fulfillment seguro de Stripe mediante webhook.**
   - La inscripción no estaba ligada de forma confiable a un pago confirmado.

5. **Contenido del curso expuesto desde endpoints públicos.**
   - Los módulos incluían URLs de video sin comprobar compra/inscripción.

6. **Respuestas correctas de quizzes enviadas al navegador.**
   - `respuestaCorrectaIndex` se entregaba junto con las preguntas.
   - Riesgo: cualquier alumno podía inspeccionar la respuesta correcta antes de contestar.

7. **Autorización basada en `localStorage` en paneles de profesor/admin.**
   - El navegador decidía si alguien “era admin”, pero el servidor no lo verificaba.

8. **Clave JWT insegura de respaldo.**
   - Si `JWT_SECRET` faltaba, el código utilizaba una cadena fija conocida.

9. **El ZIP contenía un `.env` real dentro de `lms-backend/Archivo.zip`.**
   - El archivo no estaba trackeado en el Git interno revisado, pero sí estaba empaquetado.
   - Se recomienda rotar MongoDB, Stripe y Cloudinary porque esas credenciales ya salieron de su entorno original.

10. **Progreso y certificados controlados por `localStorage`.**
    - Un alumno puede modificar manualmente clases aprobadas.
    - Se deshabilitó la elegibilidad verificable del certificado hasta migrar progreso al servidor (Fase 4).

## Cambios aplicados

- Middleware JWT real en servidor.
- Verificación de roles `alumno`, `maestro`, `admin` en endpoints sensibles.
- Eliminación de fallback de JWT; `JWT_SECRET` pasa a ser obligatorio.
- Tokens reducidos de 7 días a 8 horas.
- Contraseñas con bcrypt cost 12 y mínimo de 10 caracteres.
- Roles con enum y registro siempre como `alumno`.
- Campo `cursosComprados` agregado al modelo `User`.
- Consulta de “mis cursos” ligada al usuario autenticado.
- Contenido completo de cursos disponible solo para usuarios inscritos o staff.
- Vista pública elimina URLs de video del temario.
- Stripe toma precio y nombre del curso desde MongoDB.
- Cupones se recalculan en servidor.
- Fulfillment mediante webhook firmado de Stripe.
- Registro idempotente básico de sesiones Stripe con modelo `Purchase`.
- El navegador ya no puede incrementar usos de cupones.
- Quizzes no exponen respuestas correctas antes de enviarse.
- Calificación de quiz movida al servidor.
- Foro toma nombre/rol desde la sesión, no desde datos enviados por el navegador.
- Upload limitado a una imagen de 5 MB y formatos permitidos.
- CORS restringido a GOCAC y localhost.
- Headers básicos de seguridad agregados.
- Rate limit básico para login/registro.
- URLs del frontend unificadas mediante `VITE_API_BASE_URL`.
- Se agregó `.env.example` sin secretos.

## Pendientes antes de desplegar esta versión

1. Rotar credenciales reales.
2. Añadir `JWT_SECRET` aleatorio de al menos 64 caracteres.
3. Crear el endpoint de webhook en Stripe y añadir `STRIPE_WEBHOOK_SECRET`.
4. Verificar que `VITE_API_BASE_URL` apunte al backend correcto en desarrollo/producción.
5. Probar login, registro, compra real/test, cupón 100%, inscripción y permisos por rol en staging.
6. Migrar autenticación de `localStorage` a cookies `HttpOnly; Secure; SameSite` (siguiente endurecimiento recomendado).
7. Migrar progreso/certificados al servidor (Fase 4).
8. Sustituir el rate limiter en memoria por Redis/servicio compartido si Render usa más de una instancia.

## Validación realizada

- Sintaxis de los archivos Node/CJS principales verificada con `node --check`.
- Se intentó reinstalar dependencias y compilar el frontend, pero el registro npm interno del entorno de auditoría devolvió 404 para dependencias presentes en el lockfile. Por ello la compilación completa debe ejecutarse localmente o en CI antes del despliegue.

