const isTestEnvironment = process.env.GOCAC_ENV === 'test';

const envResult = require('dotenv').config({
  path: isTestEnvironment ? '.env.test' : '.env',
  override: isTestEnvironment
});

if (isTestEnvironment) {
  if (envResult.error) {
    throw new Error('No se pudo cargar .env.test');
  }

  const config = envResult.parsed || {};
  const uri = new URL(config.MONGO_URI || '');

  if (
    uri.pathname !== '/gocac-test' ||
    uri.username !== 'gocac_test_app'
  ) {
    throw new Error('Base de datos de pruebas incorrecta');
  }

  if (
    config.STRIPE_SECRET_KEY &&
    !/^(sk|rk)_test_/.test(config.STRIPE_SECRET_KEY)
  ) {
    throw new Error('Solo se permiten claves Stripe de prueba');
  }

  for (const key of [
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET'
  ]) {
    process.env[key] = config[key] || '';
  }

  process.env.NODE_ENV = 'development';

  console.log('GO CAC: ENTORNO DE PRUEBAS ACTIVO');
}

const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken');

// Modelos
const Course = require('./models/Course');
const User = require('./models/User'); 
const Question = require('./models/Question');
const Quiz = require('./models/Quiz');
const Coupon = require('./models/Coupon'); // 🎟️ Modelo de cupones importado
const Payment = require('./models/Payment');
const StripeEvent = require('./models/StripeEvent');

// Herramientas
const upload = require('./middleware/upload');
const stripe = process.env.STRIPE_SECRET_KEY ? require('stripe')(process.env.STRIPE_SECRET_KEY) : null;
const demoMode = process.env.DEMO_MODE === 'true';
const limiterOptions = { windowMs: 15 * 60 * 1000, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Demasiadas solicitudes. Intenta nuevamente más tarde.' } };
const loginLimiter = rateLimit({ ...limiterOptions, limit: 10 });
const registerLimiter = rateLimit({ ...limiterOptions, limit: 5 });
const paymentLimiter = rateLimit({ ...limiterOptions, limit: 10 });
const couponLimiter = rateLimit({ ...limiterOptions, limit: 20 });
const forumLimiter = rateLimit({ ...limiterOptions, limit: 10 });
const quizLimiter = rateLimit({ ...limiterOptions, limit: 20 });
const progressLimiter = rateLimit({ ...limiterOptions, limit: 60 });
if (process.env.NODE_ENV === 'production' && demoMode) throw new Error('DEMO_MODE no puede habilitarse en producción');
if (process.env.NODE_ENV === 'production' && process.env.STRIPE_SECRET_KEY && !/^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY)) throw new Error('Producción requiere una clave secreta Stripe de modo live');
if (demoMode && process.env.STRIPE_SECRET_KEY && !/^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY)) throw new Error('La demostración requiere claves Stripe de prueba');

const { authenticate, allowRoles } = require('./middleware/auth');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
}
const app = express();
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// 👇 CONFIGURACIÓN DE CORS ACTUALIZADA 👇
app.use(cors({
  origin: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map(s => s.trim()), // Permite peticiones desde tu dominio y tu PC
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key']
}));

// Stripe exige el cuerpo original para verificar la firma.
async function grantPaidCourseAccess(payment) {
  if (payment.amountRefunded > 0 || ['refunded', 'partially_refunded', 'disputed', 'chargeback_lost'].includes(payment.status)) return;
  if (!await Course.exists({ _id: payment.courseId })) throw new Error('Curso de la orden no encontrado');
  const result = await User.updateOne(
    { _id: payment.userId },
    { $addToSet: { cursosComprados: payment.courseId } }
  );
  if (result.matchedCount !== 1) throw new Error('Usuario de la orden no encontrado');
}

async function revokePaidCourseAccess(payment) {
  await User.updateOne(
    { _id: payment.userId },
    { $pull: { cursosComprados: payment.courseId } }
  );
}

async function handleCheckoutSession(session) {
  if (session.payment_status !== 'paid') {
    if (session.status === 'expired') {
      await Payment.updateOne(
        { stripeCheckoutSessionId: session.id, status: 'pending' },
        { $set: { status: 'failed' } }
      );
    }
    return;
  }

  const metadata = session.metadata || {};
  let payment;
  if (mongoose.isValidObjectId(metadata.orderId)) {
    payment = await Payment.findById(metadata.orderId);
  } else {
    // Compatibilidad con sesiones creadas antes del libro de pagos.
    const expectedAmount = Number(metadata.expectedAmount);
    if (!mongoose.isValidObjectId(metadata.usuarioId) ||
        !mongoose.isValidObjectId(metadata.cursoId) ||
        !Number.isSafeInteger(expectedAmount) || expectedAmount <= 0) {
      throw new Error('Metadatos de Checkout inválidos');
    }
    payment = await Payment.findOneAndUpdate(
      { stripeCheckoutSessionId: session.id },
      {
        $setOnInsert: {
          userId: metadata.usuarioId,
          courseId: metadata.cursoId,
          amount: expectedAmount,
          currency: 'mxn',
          status: 'pending',
          idempotencyKey: `legacy:${session.id}`,
          couponCode: metadata.couponCode || ''
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  if (!payment ||
      String(payment.userId) !== String(metadata.usuarioId || payment.userId) ||
      String(payment.courseId) !== String(metadata.cursoId || payment.courseId) ||
      Number(metadata.expectedAmount) !== payment.amount ||
      session.mode !== 'payment' ||
      session.currency !== payment.currency ||
      session.amount_total !== payment.amount ||
      (payment.stripeCheckoutSessionId && payment.stripeCheckoutSessionId !== session.id)) {
    throw new Error('La sesión de Stripe no coincide con la orden');
  }
  if (['refunded', 'partially_refunded', 'disputed', 'chargeback_lost'].includes(payment.status) || payment.amountRefunded > 0) return;

  const paymentIntentId = typeof session.payment_intent === 'string'
    ? session.payment_intent
    : session.payment_intent?.id;
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'pending' },
    {
      $set: {
        status: 'paid',
        stripeCheckoutSessionId: session.id,
        ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
        paidAt: new Date()
      }
    },
    { new: true }
  );
  if (updated && payment.couponCode) {
    await Coupon.updateOne({ codigo: payment.couponCode }, { $inc: { usos: 1 } });
  }
  const confirmedPayment = updated || await Payment.findById(payment._id);
  if (!confirmedPayment || confirmedPayment.status !== 'paid') return;
  await grantPaidCourseAccess(confirmedPayment);
}

async function handleStripeEvent(event) {
  if (event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded' ||
      event.type === 'checkout.session.expired' ||
      event.type === 'checkout.session.async_payment_failed') {
    await handleCheckoutSession(event.data.object);
    if (event.type === 'checkout.session.async_payment_failed') {
      await Payment.updateOne(
        { stripeCheckoutSessionId: event.data.object.id, status: 'pending' },
        { $set: { status: 'failed' } }
      );
    }
    return;
  }

  if (event.type === 'charge.refunded') {
    await handleRefundedCharge(event.data.object);
    return;
  }

  if (event.type === 'refund.updated') {
    const refund = event.data.object;
    let paymentIntentId = typeof refund.payment_intent === 'string'
      ? refund.payment_intent
      : refund.payment_intent?.id;
    if (!paymentIntentId && refund.charge && stripe) {
      const charge = await stripe.charges.retrieve(typeof refund.charge === 'string' ? refund.charge : refund.charge.id);
      paymentIntentId = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
    }
    if (!paymentIntentId) return;
    const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });
    if (!payment) throw new Error('Orden asociada al reembolso no encontrada');
    await Payment.updateOne(
      { _id: payment._id, 'refunds.stripeRefundId': refund.id },
      { $set: { 'refunds.$.status': refund.status, 'refunds.$.amount': refund.amount } }
    );
    if (['failed', 'canceled'].includes(refund.status)) {
      await Payment.updateOne(
        { _id: payment._id, status: 'refund_pending' },
        { $set: { status: payment.amountRefunded > 0 ? 'partially_refunded' : 'paid' } }
      );
    } else if (refund.status === 'succeeded' && refund.charge && stripe) {
      const charge = await stripe.charges.retrieve(typeof refund.charge === 'string' ? refund.charge : refund.charge.id);
      await handleRefundedCharge(charge);
    }
    return;
  }

  if (event.type === 'charge.dispute.created' || event.type === 'charge.dispute.closed') {
    const dispute = event.data.object;
    const paymentIntentId = typeof dispute.payment_intent === 'string'
      ? dispute.payment_intent
      : dispute.payment_intent?.id;
    if (!paymentIntentId) return;
    const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });
    if (!payment) throw new Error('Orden asociada a la disputa no encontrada');
    if (event.type === 'charge.dispute.created') {
      await Payment.updateOne({ _id: payment._id }, { $set: { status: 'disputed', stripeDisputeId: dispute.id } });
    } else if (dispute.status === 'lost') {
      await Payment.updateOne({ _id: payment._id }, { $set: { status: 'chargeback_lost', stripeDisputeId: dispute.id } });
      await revokePaidCourseAccess(payment);
    } else if (dispute.status === 'won' && payment.amountRefunded === 0) {
      await Payment.updateOne({ _id: payment._id }, { $set: { status: 'paid', stripeDisputeId: dispute.id } });
      const restoredPayment = await Payment.findById(payment._id);
      await grantPaidCourseAccess(restoredPayment);
    }
  }
}

async function handleRefundedCharge(charge) {
  const paymentIntentId = typeof charge.payment_intent === 'string'
    ? charge.payment_intent
    : charge.payment_intent?.id;
  if (!paymentIntentId || !Number.isSafeInteger(charge.amount_refunded)) return;
  const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });
  if (!payment) throw new Error('Orden asociada al reembolso no encontrada');
  if (charge.amount_refunded > 0) {
    const updated = await Payment.findOneAndUpdate(
      { _id: payment._id, amountRefunded: { $lt: charge.amount_refunded } },
      {
        $set: {
          amountRefunded: charge.amount_refunded,
          status: charge.amount_refunded >= payment.amount ? 'refunded' : 'partially_refunded',
          refundedAt: new Date(),
          stripeChargeId: charge.id
        }
      },
      { new: true }
    );
    for (const refund of charge.refunds?.data || []) {
      const existing = await Payment.updateOne(
        { _id: payment._id, 'refunds.stripeRefundId': refund.id },
        { $set: { 'refunds.$.status': refund.status, 'refunds.$.amount': refund.amount } }
      );
      if (!existing.matchedCount) {
        await Payment.updateOne(
          { _id: payment._id },
          { $addToSet: { stripeRefundIds: refund.id }, $push: { refunds: {
            stripeRefundId: refund.id, amount: refund.amount, status: refund.status, reason: refund.reason || ''
          } } }
        );
      }
    }
    // Política GO CAC: cualquier reembolso confirmado retira el acceso inmediatamente.
    if (updated || payment.amountRefunded > 0) await revokePaidCourseAccess(payment);
  }
}

app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.sendStatus(503);
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch { return res.sendStatus(400); }
  if (event.livemode !== /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY)) return res.sendStatus(400);

  let eventRecord;
  try {
    eventRecord = await StripeEvent.create({
      stripeEventId: event.id,
      eventType: event.type,
      status: 'processing'
    });
  } catch (error) {
    if (error.code === 11000) {
      const existing = await StripeEvent.findOne({ stripeEventId: event.id }).select('status');
      return existing?.status === 'processed' ? res.json({ received: true, duplicate: true }) : res.sendStatus(500);
    }
    return res.sendStatus(500);
  }

  try {
    await handleStripeEvent(event);
    eventRecord.status = 'processed';
    eventRecord.processedAt = new Date();
    await eventRecord.save();
    return res.json({ received: true });
  } catch (error) {
    await StripeEvent.deleteOne({ _id: eventRecord._id });
    return res.sendStatus(500);
  }
});
app.use(express.json({ limit: '256kb' }));

function hasCourse(user, id) {
  return user.rol === 'admin' || (user.cursosComprados || []).some(c => String(c) === String(id));
}
function publicCourse(course) {
  const data = course.toObject ? course.toObject() : course;
  const safe = { ...data };
  safe.modulos = (data.modulos || []).map(m => ({ ...m, clases: (m.clases || []).map(lesson => {
    const visibleLesson = { ...lesson };
    delete visibleLesson.video;
    delete visibleLesson.videoId;
    return visibleLesson;
  }) }));
  return safe;
}
function titles(course) {
  return (course.modulos || []).flatMap(m => m.clases.map(c => c.titulo));
}
function completed(user, courseId) {
  return (user.progreso || []).filter(p => String(p.cursoId) === String(courseId)).map(p => p.claseTitulo);
}
async function recordCompletion(user, courseId, claseTitulo) {
  await User.updateOne({ _id: user._id }, { $addToSet: { progreso: { cursoId: courseId, claseTitulo } } });
  const fresh = await User.findById(user._id).select('progreso');
  return completed(fresh, courseId);
}

app.get('/api/config', (req, res) => res.json({ demoMode }));
app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
});

// ==========================================
// 1. RUTAS DE AUTENTICACIÓN (LOGIN Y REGISTRO)
// ==========================================

app.post('/api/auth/register', registerLimiter, async (req, res) => {
  try {
    const { nombre, email, password, cargo, empresa } = req.body || {};

    // Validar nombre
    if (typeof nombre !== 'string' || !nombre.trim()) {
      return res.status(400).json({
        error: 'Ingresa tu nombre completo'
      });
    }

    // Validar correo electrónico
    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        error: 'Ingresa un correo electrónico válido'
      });
    }

    // Validar contraseña
    if (
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: 'La contraseña debe tener al menos 8 caracteres'
      });
    }

    // Validar información profesional
    if (
      (cargo !== undefined && typeof cargo !== 'string') ||
      (empresa !== undefined && typeof empresa !== 'string')
    ) {
      return res.status(400).json({
        error: 'Los datos profesionales no son válidos'
      });
    }

    // Verificar límites de tamaño
    if (
      Buffer.byteLength(nombre) > 120 ||
      Buffer.byteLength(email) > 254 ||
      Buffer.byteLength(cargo || '') > 120 ||
      Buffer.byteLength(empresa || '') > 160 ||
      Buffer.byteLength(password) > 72
    ) {
      return res.status(400).json({
        error: 'Uno o más campos exceden el tamaño permitido'
      });
    }

    const emailNormalizado = email.trim().toLowerCase();

    const existente = await User.findOne({
      email: emailNormalizado
    });

    if (existente) {
      return res.status(409).json({
        error: 'Este correo ya se encuentra registrado en el sistema'
      });
    }

    // El registro público siempre crea estudiantes
    const user = new User({
      nombre: nombre.trim(),
      email: emailNormalizado,
      password,
      cargo: (cargo || '').trim(),
      empresa: (empresa || '').trim(),
      rol: 'alumno'
    });

    await user.save();

    const token = jwt.sign(
      {
        id: user._id,
        rol: user.rol
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '7d',
        algorithm: 'HS256'
      }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        cargo: user.cargo,
        empresa: user.empresa
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Este correo ya se encuentra registrado en el sistema'
      });
    }

    res.status(500).json({
      error: 'Error interno al procesar el registro'
    });
  }
});


app.post('/api/auth/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Datos inválidos' });
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(401).json({ error: 'Correo o contraseña incorrectos' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Correo o contraseña incorrectos' });

    const token = jwt.sign({ id: user._id, rol: user.rol }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, nombre: user.nombre, email: user.email, rol: user.rol } });
  } catch (error) {
    res.status(500).json({ error: 'Error interno al iniciar sesión' });
  }
});

// ==========================================
// 2. RUTAS DE CURSOS Y DASHBOARD
// ==========================================
app.get('/api/cursos', async (req, res) => {
  try {
    const cursos = await Course.find().limit(100);
    res.json(cursos.map(publicCourse));
  } catch (error) { res.status(500).json({ error: 'Error al obtener los cursos' }); }
});

app.post('/api/cursos', authenticate, allowRoles('admin', 'maestro'), async (req, res) => {
  try {
    const nuevoCurso = new Course({ ...req.body, instructorId: req.user._id });
    await nuevoCurso.save();
    res.status(201).json(nuevoCurso);
  } catch (error) { res.status(500).json({ error: 'Error interno al guardar el curso' }); }
});

app.get('/api/instructor/cursos', authenticate, allowRoles('admin', 'maestro'), async (req, res) => {
  res.json(await Course.find(req.user.rol === 'admin' ? {} : { instructorId: req.user._id }));
});
app.get('/api/cursos/:id', async (req, res) => {
  try {
    const curso = await Course.findById(req.params.id); 
    if (!curso) return res.status(404).json({ error: 'Curso no encontrado' });
    res.json(publicCourse(curso));
  } catch (error) { res.status(500).json({ error: 'Error al buscar el curso' }); }
});

app.get('/api/aula/:id', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Curso inválido' });
  if (!hasCourse(req.user, req.params.id)) return res.status(403).json({ error: 'Inscripción requerida' });
  const curso = await Course.findById(req.params.id);
  if (!curso) return res.sendStatus(404);
  res.json({ curso, completadas: completed(req.user, curso._id) });
});
app.post('/api/progreso/:cursoId', authenticate, progressLimiter, async (req, res) => {
  const { cursoId } = req.params;
  const { claseTitulo } = req.body;
  if (typeof claseTitulo !== 'string' || claseTitulo.length > 180) return res.status(400).json({ error: 'Clase inválida' });
  if (!mongoose.isValidObjectId(cursoId)) return res.status(400).json({ error: 'Curso inválido' });
  if (!hasCourse(req.user, cursoId)) return res.sendStatus(403);
  const curso = await Course.findById(cursoId);
  if (!curso || !titles(curso).includes(claseTitulo)) return res.sendStatus(404);
  if (await Quiz.exists({ cursoId, claseTitulo })) return res.status(403).json({ error: 'Debes aprobar la evaluación' });
  res.json({ completadas: await recordCompletion(req.user, cursoId, claseTitulo) });
});
app.put('/api/cursos/:id', authenticate, allowRoles('admin', 'maestro'), async (req, res) => {
  try {
    const changes = Object.fromEntries(['title','description','category','price','partnerName','partnerLogo','image','type','modulos'].filter(k => Object.hasOwn(req.body,k)).map(k => [k,req.body[k]]));
    const filter = { _id: req.params.id };
    if (req.user.rol !== 'admin') filter.instructorId = req.user._id;
    const cursoActualizado = await Course.findOneAndUpdate(filter, changes, { new: true, runValidators: true });
    if (!cursoActualizado) return res.status(404).json({ error: 'Curso no encontrado' });
    res.json(cursoActualizado);
  } catch (error) { res.status(500).json({ error: 'Error interno al actualizar el temario' }); }
});

// ==========================================
// 3. RUTAS DE INSCRIPCIÓN Y PAGOS (STRIPE)
// ==========================================
app.post('/api/create-checkout-session', authenticate, paymentLimiter, async (req, res) => {
  try {
    const { cursoId, codigo } = req.body || {};
    if (codigo !== undefined && (typeof codigo !== 'string' || !/^[A-Z0-9_-]{3,32}$/i.test(codigo.trim()))) return res.status(400).json({ error: 'Cupón inválido' });
    if (!mongoose.isValidObjectId(cursoId)) return res.status(400).json({ error: 'Curso inválido' });
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).json({ error: 'Pagos no configurados' });
    const curso = await Course.findById(cursoId);
    if (!curso) return res.status(404).json({ error: 'Curso no encontrado' });
    if (hasCourse(req.user, cursoId)) return res.status(409).json({ error: 'Ya tienes acceso a este curso' });
    if (!Number.isFinite(curso.price) || curso.price < 0) return res.status(400).json({ error: 'Precio no configurado' });
    const cupon = typeof codigo === 'string' && await Coupon.findOne({ codigo: codigo.trim().toUpperCase(), activo: true });
    if (codigo && !cupon) return res.status(400).json({ error: 'Cupón inválido' });
    const centavos = Math.round(curso.price * 100 * (1 - (cupon ? cupon.descuento : 0) / 100));
    if (centavos <= 0) return res.status(400).json({ error: 'Utiliza la inscripción gratuita' });
    const clientIdempotencyKey = req.get('Idempotency-Key');
    if (typeof clientIdempotencyKey !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(clientIdempotencyKey)) return res.status(400).json({ error: 'Falta una clave de operación válida; vuelve a intentar el pago' });
    const idempotencyKey = crypto.createHash('sha256').update(`${req.user._id}:${cursoId}:${clientIdempotencyKey}`).digest('hex');
    const payment = await Payment.findOneAndUpdate(
      { idempotencyKey },
      {
        $setOnInsert: {
          userId: req.user._id,
          courseId: curso._id,
          amount: centavos,
          currency: 'mxn',
          couponCode: cupon?.codigo || '',
          status: 'pending'
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (String(payment.userId) !== String(req.user._id) ||
        String(payment.courseId) !== String(curso._id) ||
        payment.amount !== centavos ||
        payment.status !== 'pending') {
      return res.status(409).json({ error: 'Esta operación de pago ya fue utilizada o cambió su importe' });
    }
    const frontend = process.env.FRONTEND_URL || 'http://localhost:5173';
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{ price_data: { currency: 'mxn', product_data: { name: curso.title }, unit_amount: centavos }, quantity: 1 }],
      mode: 'payment',
      metadata: {
        orderId: String(payment._id),
        usuarioId: String(req.user._id),
        cursoId: String(curso._id),
        expectedAmount: String(centavos),
        couponCode: cupon?.codigo || ''
      },
      success_url: `${frontend}/mis-clases?pago=pendiente`,
      cancel_url: `${frontend}/curso/${cursoId}`,
    }, { idempotencyKey });
    payment.stripeCheckoutSessionId = session.id;
    payment.checkoutUrl = session.url;
    await payment.save();
    res.json({ url: session.url });
  } catch (error) { res.status(500).json({ error: 'Error al procesar el pago' }); }
});

app.post('/api/comprar', authenticate, paymentLimiter, async (req, res) => {
  try {
    const { cursoId, codigo } = req.body || {};
    if (codigo !== undefined && (typeof codigo !== 'string' || !/^[A-Z0-9_-]{3,32}$/i.test(codigo.trim()))) return res.status(400).json({ error: 'Cupón inválido' });
    if (!mongoose.isValidObjectId(cursoId)) return res.status(400).json({ error: 'Curso inválido' });
    const curso = await Course.findById(cursoId);
    if (!curso) return res.status(404).json({ error: 'Curso no encontrado' });
    const cupon = typeof codigo === 'string' && await Coupon.findOne({ codigo: codigo.trim().toUpperCase(), activo: true });
    if (codigo && !cupon) return res.status(400).json({ error: 'Cupón inválido' });
    if (!demoMode && curso.price !== 0 && (!cupon || cupon.descuento !== 100)) {
      return res.status(403).json({ error: 'Se requiere un pago confirmado o cupón del 100%' });
    }
    const result = await User.updateOne({ _id: req.user._id }, { $addToSet: { cursosComprados: cursoId } });
    if (result.matchedCount !== 1) return res.status(404).json({ error: 'Usuario no encontrado' });
    if (result.modifiedCount === 1 && cupon?.descuento === 100) {
      await Coupon.updateOne({ _id: cupon._id }, { $inc: { usos: 1 } });
    }
    res.json({ mensaje: '¡Curso inscrito con éxito!' });
  } catch (error) { res.status(500).json({ error: 'Error al procesar la inscripción' }); }
});

app.get('/api/mis-cursos/:usuarioId', authenticate, async (req, res) => {
  try {
    if (String(req.user._id) !== req.params.usuarioId) return res.status(403).json({ error: 'Acceso denegado' });
    const usuario = await User.findById(req.user._id).populate('cursosComprados');
    res.json((usuario.cursosComprados || []).map(c => {
      const lessons = titles(c);
      const count = lessons.filter(t => completed(usuario, c._id).includes(t)).length;
      return { ...publicCourse(c), progreso: lessons.length ? Math.round(count * 100 / lessons.length) : 0 };
    }));
  } catch (error) { res.status(500).json({ error: 'Error al cargar tus clases' }); }
});

// ==========================================
// 4. RUTAS DEL FORO
// ==========================================
app.post('/api/preguntas', authenticate, forumLimiter, (req, res) => {
  const subirImagen = upload.single('imagen');
  subirImagen(req, res, async (err) => {
    if (err) return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : (err.status || 400)).json({ error: err.message || 'No se pudo procesar la imagen' });
    try {
      const { cursoId, texto } = req.body;
      if (!mongoose.isValidObjectId(cursoId) || typeof texto !== 'string' || !texto.trim() || texto.length > 2000) return res.status(400).json({ error: 'Datos de la pregunta inválidos' });
      if (!hasCourse(req.user, cursoId)) return res.sendStatus(403);
      const nombreAlumno = req.user.nombre;
      let imagenUrl = '';
      if (req.file) {
        try {
          const uploaded = await upload.uploadImage(req.file.buffer);
          imagenUrl = uploaded.path;
        } catch (error) {
          return res.status(error.status || 502).json({ error: 'No se pudo validar o guardar la imagen' });
        }
      }
      const nuevaPregunta = new Question({ cursoId, nombreAlumno, texto: texto.trim(), imagenUrl });
      await nuevaPregunta.save();
      res.status(201).json(nuevaPregunta);
    } catch (error) { res.status(500).json({ error: 'Error interno al guardar la pregunta' }); }
  });
});

app.get('/api/preguntas/curso/:cursoId', authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.cursoId)) return res.status(400).json({ error: 'Curso inválido' });
    if (!hasCourse(req.user, req.params.cursoId)) return res.sendStatus(403);
    const preguntas = await Question.find({ cursoId: req.params.cursoId }).sort({ fechaCreacion: -1 }).limit(100);
    res.json(preguntas);
  } catch (error) { res.status(500).json({ error: 'Error al obtener las preguntas del foro' }); }
});

app.post('/api/preguntas/:preguntaId/responder', authenticate, forumLimiter, async (req, res) => {
  try {
    const { textoRespuesta } = req.body || {};
    if (!mongoose.isValidObjectId(req.params.preguntaId)) return res.status(400).json({ error: 'Pregunta inválida' });
    if (typeof textoRespuesta !== 'string' || !textoRespuesta.trim() || textoRespuesta.length > 2000) return res.status(400).json({ error: 'Respuesta inválida' });
    const pregunta = await Question.findById(req.params.preguntaId);
    if (!pregunta) return res.status(404).json({ error: 'Pregunta no encontrada' });
    if (!hasCourse(req.user, pregunta.cursoId)) return res.sendStatus(403);
    pregunta.respuestas.push({ autor: req.user.nombre, rol: req.user.rol, textoRespuesta });
    await pregunta.save();
    res.json(pregunta);
  } catch (error) { res.status(500).json({ error: 'Error al guardar la respuesta' }); }
});

// ==========================================
// 5. RUTAS DE QUIZZES Y CERTIFICADOS
// ==========================================
app.post('/api/quizzes', authenticate, allowRoles('admin', 'maestro'), async (req, res) => {
  try {
    const { cursoId, claseTitulo, preguntas } = req.body || {};
    if (!mongoose.isValidObjectId(cursoId) || typeof claseTitulo !== 'string' || !claseTitulo.trim() || claseTitulo.length > 180 ||
        !Array.isArray(preguntas) || preguntas.length < 1 || preguntas.length > 50) return res.status(400).json({ error: 'Datos de evaluación inválidos' });
    const preguntasValidas = preguntas.every(p => p && typeof p.preguntaTexto === 'string' && p.preguntaTexto.trim() && p.preguntaTexto.length <= 500 &&
      Array.isArray(p.opciones) && p.opciones.length >= 2 && p.opciones.length <= 6 &&
      p.opciones.every(o => typeof o === 'string' && o.trim() && o.length <= 160) &&
      Number.isInteger(p.respuestaCorrectaIndex) && p.respuestaCorrectaIndex >= 0 && p.respuestaCorrectaIndex < p.opciones.length);
    if (!preguntasValidas) return res.status(400).json({ error: 'Una o más preguntas o respuestas son inválidas' });
    const curso = await Course.findById(cursoId);
    if (!curso || (req.user.rol !== 'admin' && String(curso.instructorId) !== String(req.user._id))) return res.sendStatus(403);
    const tituloNormalizado = claseTitulo.trim();
    if (!titles(curso).includes(tituloNormalizado)) return res.sendStatus(400);
    if (await Quiz.exists({ cursoId, claseTitulo: tituloNormalizado })) return res.status(409).json({ error: 'Esta clase ya tiene una evaluación' });
    const preguntasLimpias = preguntas.map(p => ({
      preguntaTexto: p.preguntaTexto.trim(),
      opciones: p.opciones.map(o => o.trim()),
      respuestaCorrectaIndex: p.respuestaCorrectaIndex
    }));
    const nuevoQuiz = new Quiz({ cursoId, claseTitulo: tituloNormalizado, preguntas: preguntasLimpias });
    await nuevoQuiz.save();
    res.status(201).json(nuevoQuiz);
  } catch (error) { res.status(500).json({ error: 'Error interno al crear la evaluación' }); }
});

app.get('/api/quizzes/:cursoId/:claseTitulo', authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.cursoId) || req.params.claseTitulo.length > 180) return res.status(400).json({ error: 'Evaluación inválida' });
    if (!hasCourse(req.user, req.params.cursoId)) return res.sendStatus(403);
    const quiz = await Quiz.findOne({ cursoId: req.params.cursoId, claseTitulo: req.params.claseTitulo });
    if (!quiz) return res.status(404).json({ message: 'No hay examen para esta clase' });
    res.json({ _id: quiz._id, preguntas: quiz.preguntas.map(p => ({ preguntaTexto: p.preguntaTexto, opciones: p.opciones })) });
  } catch (error) { res.status(500).json({ error: 'Error al buscar la evaluación' }); }
});

app.post('/api/quizzes/:id/calificar', authenticate, quizLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Evaluación inválida' });
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return res.sendStatus(404);
  if (!hasCourse(req.user, quiz.cursoId)) return res.sendStatus(403);
  const respuestas = req.body.respuestas;
  if (!Array.isArray(respuestas) || !quiz.preguntas.length || respuestas.length !== quiz.preguntas.length ||
      respuestas.some((r, i) => !Number.isInteger(r) || r < 0 || r >= quiz.preguntas[i].opciones.length)) return res.status(400).json({ error: 'Respuestas inválidas' });
  const correctas = quiz.preguntas.filter((p, i) => p.respuestaCorrectaIndex === respuestas[i]).length;
  const total = quiz.preguntas.length;
  const porcentaje = Math.round(correctas * 100 / total);
  const completadas = porcentaje >= 80 ? await recordCompletion(req.user, quiz.cursoId, quiz.claseTitulo) : completed(req.user, quiz.cursoId);
  res.json({ correctas, total, porcentaje, completadas });
});
app.get('/api/certificados/comprobar/:cursoId', authenticate, async (req, res) => {
  try {
    const cursoId = req.params.cursoId;
    if (!mongoose.isValidObjectId(cursoId)) return res.status(400).json({ error: 'Curso inválido' });
    const curso = await Course.findById(cursoId);
    if (!curso) return res.status(404).json({ error: 'Curso no encontrado' });
    if (!hasCourse(req.user, cursoId)) return res.sendStatus(403);
    const lessons = titles(curso);
    res.json({ elegible: lessons.length > 0 && lessons.every(t => completed(req.user, cursoId).includes(t)), nombre: req.user.nombre, curso: curso.title });
  } catch (error) { res.status(500).json({ error: 'Error interno del servidor' }); }
});

// ==========================================
// 6. RUTAS DE SISTEMA DE CUPONES 🎟️
// ==========================================
app.post('/api/cupones', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const { codigo, descuento } = req.body;
    if (typeof codigo !== 'string' || !/^[A-Z0-9_-]{3,32}$/i.test(codigo.trim()) || !Number.isInteger(descuento) || descuento < 1 || descuento > 100) return res.status(400).json({ error: 'Datos del cupón inválidos' });
    const nuevoCupon = new Coupon({ codigo: codigo.trim().toUpperCase(), descuento });
    await nuevoCupon.save();
    res.status(201).json(nuevoCupon);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear el cupón.' });
  }
});

app.get('/api/cupones', authenticate, allowRoles('admin', 'maestro'), async (req, res) => {
  try {
    const cupones = await Coupon.find().sort({ fechaCreacion: -1 });
    res.json(cupones);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener los cupones' });
  }
});

app.post('/api/cupones/validar', couponLimiter, async (req, res) => {
  try {
    const { codigo } = req.body;
    if (typeof codigo !== 'string' || !/^[A-Z0-9_-]{3,32}$/i.test(codigo.trim())) return res.status(400).json({ error: 'Código de cupón inválido' });
    const cupon = await Coupon.findOne({ codigo: codigo.trim().toUpperCase(), activo: true });
    if (!cupon) return res.status(404).json({ error: 'Cupón inválido o expirado' });
    res.json({ descuento: cupon.descuento, codigo: cupon.codigo });
  } catch (error) {
    res.status(500).json({ error: 'Error al validar cupón' });
  }
});

app.post('/api/cupones/registrar-uso', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const { codigo } = req.body;
    if (typeof codigo !== 'string' || !/^[A-Z0-9_-]{3,32}$/i.test(codigo.trim())) return res.status(400).json({ error: 'Código de cupón inválido' });
    const updated = await Coupon.findOneAndUpdate({ codigo: codigo.trim().toUpperCase() }, { $inc: { usos: 1 } });
    if (!updated) return res.status(404).json({ error: 'Cupón no encontrado' });
    res.json({ mensaje: 'Uso registrado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al registrar uso' });
  }
});

// Registro financiero y reembolsos: solo administradores.
app.get('/api/admin/pagos', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const payments = await Payment.find()
      .select('-checkoutUrl -__v')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const total = await Payment.countDocuments();
    res.json({ payments, page, limit, total, pages: Math.ceil(total / limit) });
  } catch {
    res.status(500).json({ error: 'No fue posible consultar el registro de pagos' });
  }
});

app.post('/api/admin/pagos/conciliar', authenticate, allowRoles('admin'), paymentLimiter, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Stripe no está configurado' });
  try {
    const pending = await Payment.find({
      status: { $in: ['pending', 'refund_pending'] }
    }).sort({ createdAt: 1 }).limit(50);
    const report = { checked: 0, paid: 0, refunded: 0, failed: 0, pending: 0, errors: 0 };
    for (const payment of pending) {
      report.checked += 1;
      try {
        if (payment.stripeCheckoutSessionId) {
          const session = await stripe.checkout.sessions.retrieve(payment.stripeCheckoutSessionId);
          await handleCheckoutSession(session);
          if (session.status === 'expired' || session.payment_status === 'unpaid' && session.status === 'complete') {
            await Payment.updateOne({ _id: payment._id, status: 'pending' }, { $set: { status: 'failed' } });
          }
        }
        const refreshed = await Payment.findById(payment._id);
        if (refreshed?.stripePaymentIntentId && refreshed.status === 'refund_pending') {
          const intent = await stripe.paymentIntents.retrieve(refreshed.stripePaymentIntentId, { expand: ['latest_charge'] });
          const charge = intent.latest_charge;
          if (charge && typeof charge === 'object' && charge.amount_refunded > 0) {
            await handleRefundedCharge(charge);
          }
        }
        const finalPayment = await Payment.findById(payment._id).select('status');
        if (finalPayment?.status === 'paid') report.paid += 1;
        else if (['refunded', 'partially_refunded'].includes(finalPayment?.status)) report.refunded += 1;
        else if (finalPayment?.status === 'failed') report.failed += 1;
        else report.pending += 1;
      } catch {
        report.errors += 1;
      }
    }
    res.json({ ...report, batchLimit: 50, message: 'Conciliación de órdenes pendientes completada' });
  } catch {
    res.status(500).json({ error: 'No fue posible conciliar los pagos' });
  }
});

app.post('/api/admin/pagos/:id/reembolso', authenticate, allowRoles('admin'), paymentLimiter, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Orden inválida' });
    if (!stripe) return res.status(503).json({ error: 'Stripe no está configurado' });
    const clientKey = req.get('Idempotency-Key');
    if (typeof clientKey !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(clientKey)) {
      return res.status(400).json({ error: 'Se requiere una clave de operación válida' });
    }
    const payment = await Payment.findById(req.params.id);
    if (!payment || !payment.stripePaymentIntentId) return res.status(404).json({ error: 'Pago no encontrado' });
    if (!['paid', 'partially_refunded'].includes(payment.status)) return res.status(409).json({ error: 'El pago no admite otro reembolso en su estado actual' });
    const { amount, reason } = req.body || {};
    if (amount !== undefined && (!Number.isSafeInteger(amount) || amount <= 0 || amount > payment.amount - payment.amountRefunded)) {
      return res.status(400).json({ error: 'Importe de reembolso inválido (debe expresarse en centavos)' });
    }
    if (reason !== undefined && !['duplicate', 'fraudulent', 'requested_by_customer'].includes(reason)) {
      return res.status(400).json({ error: 'Motivo de reembolso inválido' });
    }
    const refundKey = crypto.createHash('sha256').update(`refund:${payment._id}:${clientKey}`).digest('hex');
    const refund = await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      ...(amount !== undefined ? { amount } : {}),
      ...(reason ? { reason } : {})
    }, { idempotencyKey: refundKey });
    await Payment.updateOne(
      { _id: payment._id, 'refunds.stripeRefundId': { $ne: refund.id } },
      {
        $set: { status: 'refund_pending' },
        $addToSet: { stripeRefundIds: refund.id },
        $push: { refunds: {
          stripeRefundId: refund.id,
          amount: refund.amount,
          status: refund.status,
          reason: reason || '',
          requestedBy: req.user._id
        } }
      }
    );
    res.json({ mensaje: 'Solicitud de reembolso enviada a Stripe; el acceso se retirará al recibir la confirmación del webhook.', refundId: refund.id, status: refund.status });
  } catch {
    res.status(500).json({ error: 'No fue posible solicitar el reembolso' });
  }
});

// 👇 RUTAS NUEVAS DE GESTIÓN DE USUARIOS (ADMIN) 👇
// ==========================================
app.get('/api/usuarios', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const usuarios = await User.find().select('_id nombre email empresa rol fechaRegistro').sort({ fechaRegistro: -1 }).limit(100);
    res.json(usuarios);
  } catch (error) { 
    res.status(500).json({ error: 'Error al obtener la lista de usuarios' }); 
  }
});

app.put('/api/usuarios/rol', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const { usuarioId, nuevoRol } = req.body;
    if (!mongoose.isValidObjectId(usuarioId)) return res.status(400).json({ error: 'Identificador de usuario inválido' });
    if (!['alumno', 'maestro', 'admin'].includes(nuevoRol)) return res.status(400).json({ error: 'Rol inválido' });
    const targetId = new mongoose.Types.ObjectId(usuarioId);
    if (String(req.user._id) === targetId.toString()) return res.status(400).json({ error: 'No puedes cambiar tu propio rol' });
    if (nuevoRol !== 'admin') {
      const target = await User.findById(targetId).select('rol');
      if (target?.rol === 'admin' && await User.countDocuments({ rol: 'admin' }) <= 1) return res.status(409).json({ error: 'No se puede retirar el último administrador' });
    }
    const usuarioActualizado = await User.findByIdAndUpdate(
      targetId,
      { rol: nuevoRol },
      { new: true, runValidators: true }
    ).select('-password');

    if (!usuarioActualizado) return res.status(404).json({ error: 'Usuario no encontrado' });
    
    res.json({ mensaje: 'Rol actualizado exitosamente', usuario: usuarioActualizado });
  } catch (error) { 
    res.status(500).json({ error: 'Error interno al actualizar el rol' }); 
  }
});

// ==========================================
// INICIO DEL SERVIDOR (Siempre al final)
// ==========================================
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  mongoose.connect(process.env.MONGO_URI).then(() => {
    app.listen(PORT, () => console.log('GO CAC API en puerto ' + PORT));
  }).catch(() => { console.error('No fue posible conectar a MongoDB'); process.exit(1); });
}
module.exports = app;
