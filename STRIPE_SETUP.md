# GO CAC — configuración y pruebas de Stripe

## Seguridad y entorno

- Configura `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` únicamente como secretos del entorno del backend.
- No agregues claves reales o de prueba al repositorio, frontend, capturas ni logs.
- Usa claves de prueba para validar todo el flujo antes de activar el modo live.
- `STRIPE_WEBHOOK_SECRET` es el secreto de firma del endpoint webhook; no es la clave API.
- Mantén la moneda MXN: los importes del libro de pagos se guardan en centavos.

## Endpoint webhook

Configura en Stripe el endpoint:

`https://TU-DOMINIO-API/api/stripe/webhook`

Suscríbelo a estos eventos:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `charge.refunded`
- `refund.updated`
- `charge.dispute.created`
- `charge.dispute.closed`

El endpoint necesita el cuerpo HTTP original para verificar la firma. No coloques un proxy o middleware que transforme el cuerpo antes de que llegue a la ruta.

## Flujo esperado

1. El backend crea primero una orden local en estado `pending`.
2. El backend crea Checkout Session en Stripe y asocia el ID de orden, usuario, curso e importe esperado en metadata.
3. El navegador redirige al Checkout alojado por Stripe. La URL de éxito solo informa que el usuario regresó; no concede acceso.
4. Stripe envía el webhook firmado.
5. GO CAC registra el ID único del evento, verifica que la sesión corresponda a la orden y confirma importe, moneda, modo y referencias.
6. Solo entonces se marca la orden como pagada y se añade el curso al alumno.
7. Un reembolso se solicita desde la ruta administrativa. El acceso se retira al recibir la confirmación de Stripe, incluso si el reembolso es parcial, conforme a la política elegida.
8. Una disputa abierta queda registrada; la regla provisional actual revoca acceso si se pierde y lo restaura si se gana y no hubo reembolso.

## Prueba local con Stripe CLI

1. Instala e inicia sesión en Stripe CLI usando tu cuenta de pruebas.
2. Ejecuta:

```bash
stripe listen --forward-to localhost:5000/api/stripe/webhook
```

3. Copia el secreto `whsec_...` que muestra la CLI a `STRIPE_WEBHOOK_SECRET` del backend local.
4. Inicia backend y frontend con MongoDB de pruebas y claves `sk_test_...`.
5. Completa una compra real de prueba desde el flujo de GO CAC. Comprueba en MongoDB que se creó una orden, que el webhook la pasó a `paid` y que el alumno recibió acceso.
6. Desde una cuenta administradora, solicita un reembolso de prueba. Confirma en Stripe que el reembolso se completó, que GO CAC procesó `charge.refunded`/`refund.updated`, que el pago cambió de estado y que el alumno ya no puede abrir el aula.
7. Repite el envío de un evento desde Stripe CLI o Dashboard y verifica que el ID de evento duplicado no genere una segunda inscripción ni altere dos veces el libro de pagos.
8. Prueba un reembolso parcial: según la política aprobada, también debe retirar el acceso al curso.

## Comprobaciones antes de activar pagos reales

- Verificar eventos entregados y respuestas HTTP en el Dashboard de Stripe.
- Confirmar que la clave API y el secreto webhook pertenecen al mismo modo (test o live).
- Confirmar que el webhook live apunta al dominio HTTPS definitivo.
- Confirmar que el rol administrador está asignado solo a personas autorizadas.
- Probar conciliación manual en lotes y revisar las órdenes que queden pendientes o con errores.
- Confirmar la política comercial de disputas, reembolsos parciales y comunicación al alumno.
- Realizar una revisión de producción y una prueba controlada antes de aceptar pagos reales.

**No se han ejecutado todavía transacciones reales ni pruebas de extremo a extremo con credenciales de la cuenta GO CAC.**
