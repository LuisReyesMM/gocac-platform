require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const Course = require('./models/Course');
const User = require('./models/User');
const Question = require('./models/Question');
const Quiz = require('./models/Quiz');
const Coupon = require('./models/Coupon');
const Purchase = require('./models/Purchase');

const {
  upload,
  uploadBufferToCloudinary,
} = require('./middleware/upload');

const {
  authenticate,
  requireRole,
} = require('./middleware/auth');

// ==========================================
// VARIABLES DE ENTORNO
// ==========================================

const REQUIRED_ENV = [
  'MONGO_URI',
  'JWT_SECRET',
  'STRIPE_SECRET_KEY',
];

const missingEnv = REQUIRED_ENV.filter(
  (key) => !process.env[key]
);

if (missingEnv.length) {
  console.error(
    `Faltan variables de entorno requeridas: ${missingEnv.join(', ')}`
  );

  process.exit(1);
}

// ==========================================
// CONFIGURACIÓN PRINCIPAL
// ==========================================

const stripe = require('stripe')(
  process.env.STRIPE_SECRET_KEY
);

const app = express();

app.disable('x-powered-by');

const allowedOrigins = new Set([
  'https://gocac.store',
  'https://www.gocac.store',
  'http://localhost:5173',
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error('Origen no permitido por CORS')
      );
    },

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
    ],

    allowedHeaders: [
      'Content-Type',
      'Stripe-Signature',
    ],

    credentials: true,
  })
);

app.use(cookieParser());

// ==========================================
// CABECERAS DE SEGURIDAD
// ==========================================

app.use((req, res, next) => {
  res.setHeader(
    'X-Content-Type-Options',
    'nosniff'
  );

  res.setHeader(
    'X-Frame-Options',
    'DENY'
  );

  res.setHeader(
    'Referrer-Policy',
    'strict-origin-when-cross-origin'
  );

  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );

  res.setHeader(
    'Cross-Origin-Resource-Policy',
    'same-site'
  );

  if (
    req.secure ||
    req.get('x-forwarded-proto') === 'https'
  ) {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  next();
});

// ==========================================
// RATE LIMIT DE LOGIN / REGISTRO
// ==========================================

// En producción multi-instancia se recomienda
// mover esto a Redis u otro almacenamiento compartido.
const loginBuckets = new Map();

function authRateLimit(req, res, next) {
  const key = `${req.ip}:${req.path}`;

  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const max = 10;

  const current = loginBuckets.get(key);

  if (
    !current ||
    now - current.startedAt > windowMs
  ) {
    loginBuckets.set(key, {
      startedAt: now,
      count: 1,
    });

    return next();
  }

  current.count += 1;

  if (current.count > max) {
    return res.status(429).json({
      error:
        'Demasiados intentos. Intenta nuevamente más tarde.',
    });
  }

  next();
}

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

async function canAccessCourse(user, courseId) {
  if (!user) {
    return false;
  }

  if (
    user.rol === 'admin' ||
    user.rol === 'maestro'
  ) {
    return true;
  }

  return user.cursosComprados?.some(
    (id) =>
      id.toString() === courseId.toString()
  );
}

async function validateCoupon(code) {
  if (!code) {
    return null;
  }

  return Coupon.findOne({
    codigo: String(code)
      .trim()
      .toUpperCase(),

    activo: true,
  });
}

function computeFinalPrice(
  basePrice,
  coupon
) {
  const base = Math.max(
    0,
    Number(basePrice) || 0
  );

  if (!coupon) {
    return base;
  }

  return Math.max(
    0,
    Math.round(
      (
        (base *
          (100 - coupon.descuento)) /
        100
      ) *
        100
    ) / 100
  );
}

// ==========================================
// COOKIE HTTPONLY
// ==========================================

const isProduction =
  process.env.NODE_ENV === 'production';

const authCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000,
};

function setAuthCookie(res, token) {
  res.cookie(
    'gocac_session',
    token,
    authCookieOptions
  );
}

function clearAuthCookie(res) {
  res.clearCookie(
    'gocac_session',
    {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
    }
  );
}

// ==========================================
// STRIPE WEBHOOK
// ==========================================

// Stripe necesita recibir el body RAW.
// Esta ruta debe estar antes de express.json().
app.post(
  '/api/stripe/webhook',
  express.raw({
    type: 'application/json',
    limit: '1mb',
  }),
  async (req, res) => {
    if (
      !process.env.STRIPE_WEBHOOK_SECRET
    ) {
      return res
        .status(503)
        .send(
          'Webhook no configurado'
        );
    }

    let event;

    try {
      event =
        stripe.webhooks.constructEvent(
          req.body,
          req.headers[
            'stripe-signature'
          ],
          process.env
            .STRIPE_WEBHOOK_SECRET
        );
    } catch {
      return res
        .status(400)
        .send(
          'Firma de webhook inválida'
        );
    }

    if (
      event.type ===
      'checkout.session.completed'
    ) {
      const session =
        event.data.object;

      if (
        session.payment_status ===
        'paid'
      ) {
        const {
          userId,
          courseId,
          couponCode = '',
        } =
          session.metadata || {};

        if (userId && courseId) {
          try {
            let purchase =
              await Purchase.findOne({
                stripeSessionId:
                  session.id,
              });

            if (!purchase) {
              purchase =
                await Purchase.create({
                  stripeSessionId:
                    session.id,

                  usuarioId: userId,

                  cursoId: courseId,

                  amountTotal:
                    session.amount_total ||
                    0,

                  couponCode,

                  status:
                    'processing',
                });
            }

            if (
              purchase.status !==
              'completed'
            ) {
              await User.findByIdAndUpdate(
                userId,
                {
                  $addToSet: {
                    cursosComprados:
                      courseId,
                  },
                }
              );

              if (couponCode) {
                await Coupon.findOneAndUpdate(
                  {
                    codigo:
                      couponCode,
                  },
                  {
                    $inc: {
                      usos: 1,
                    },
                  }
                );
              }

              purchase.status =
                'completed';

              purchase.fechaCompletado =
                new Date();

              await purchase.save();
            }
          } catch (error) {
            console.error(
              'Error procesando checkout completado:',
              error.message
            );

            return res
              .status(500)
              .send(
                'No se pudo procesar el evento'
              );
          }
        }
      }
    }

    return res.json({
      received: true,
    });
  }
);

// ==========================================
// PROTECCIÓN CSRF BÁSICA
// ==========================================

const SAFE_METHODS = new Set([
  'GET',
  'HEAD',
  'OPTIONS',
]);

app.use((req, res, next) => {
  if (
    SAFE_METHODS.has(req.method)
  ) {
    return next();
  }

  const origin =
    req.get('origin');

  if (
    origin &&
    allowedOrigins.has(origin)
  ) {
    return next();
  }

  const referer =
    req.get('referer');

  if (!origin && referer) {
    try {
      const refererOrigin =
        new URL(
          referer
        ).origin;

      if (
        allowedOrigins.has(
          refererOrigin
        )
      ) {
        return next();
      }
    } catch {
      // Referer inválido.
      // La solicitud será rechazada.
    }
  }

  return res
    .status(403)
    .json({
      error:
        'Origen de solicitud no permitido',
    });
});

// Body JSON general.
app.use(
  express.json({
    limit: '100kb',
  })
);

// ==========================================
// MONGODB
// ==========================================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log(
      'Conectado a MongoDB'
    );
  })
  .catch((err) => {
    console.error(
      'Error al conectar a MongoDB:',
      err.message
    );

    process.exit(1);
  });

// ==========================================
// 1. AUTENTICACIÓN
// ==========================================

app.post(
  '/api/auth/register',
  authRateLimit,
  async (req, res) => {
    try {
      const nombre = String(
        req.body.nombre || ''
      ).trim();

      const email = String(
        req.body.email || ''
      )
        .trim()
        .toLowerCase();

      const password = String(
        req.body.password || ''
      );

      const cargo = String(
        req.body.cargo || ''
      ).trim();

      const empresa = String(
        req.body.empresa || ''
      ).trim();

      if (
        !nombre ||
        !email ||
        !email.includes('@') ||
        password.length < 10
      ) {
        return res
          .status(400)
          .json({
            error:
              'Nombre, correo válido y contraseña de al menos 10 caracteres son obligatorios',
          });
      }

      const exists =
        await User.exists({
          email,
        });

      if (exists) {
        return res
          .status(400)
          .json({
            error:
              'Este correo ya se encuentra registrado en el sistema',
          });
      }

      const user =
        await User.create({
          nombre,
          email,
          password,
          cargo,
          empresa,
          rol: 'alumno',
        });

      const token = jwt.sign(
        {
          id: user._id.toString(),
        },
        process.env.JWT_SECRET,
        {
          expiresIn: '8h',
        }
      );

      setAuthCookie(
        res,
        token
      );

      return res
        .status(201)
        .json({
          user: {
            id: user._id,
            nombre:
              user.nombre,
            email:
              user.email,
            rol: user.rol,
            cargo:
              user.cargo,
            empresa:
              user.empresa,
          },
        });
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error interno al procesar el registro',
        });
    }
  }
);

app.post(
  '/api/auth/login',
  authRateLimit,
  async (req, res) => {
    try {
      const email = String(
        req.body.email || ''
      )
        .trim()
        .toLowerCase();

      const password = String(
        req.body.password || ''
      );

      const user =
        await User.findOne({
          email,
        }).select(
          '+password'
        );

      if (!user) {
        return res
          .status(400)
          .json({
            error:
              'Correo o contraseña incorrectos',
          });
      }

      const isMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!isMatch) {
        return res
          .status(400)
          .json({
            error:
              'Correo o contraseña incorrectos',
          });
      }

      const token =
        jwt.sign(
          {
            id:
              user._id.toString(),
          },
          process.env
            .JWT_SECRET,
          {
            expiresIn: '8h',
          }
        );

      setAuthCookie(
        res,
        token
      );

      return res.json({
        user: {
          id: user._id,
          nombre:
            user.nombre,
          email:
            user.email,
          rol: user.rol,
        },
      });
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error interno al iniciar sesión',
        });
    }
  }
);

app.post(
  '/api/auth/logout',
  (req, res) => {
    clearAuthCookie(res);

    return res.json({
      ok: true,
    });
  }
);

app.get(
  '/api/auth/me',
  authenticate,
  (req, res) => {
    return res.json({
      user: {
        id: req.user._id,
        nombre:
          req.user.nombre,
        email:
          req.user.email,
        rol:
          req.user.rol,
      },
    });
  }
);

// ==========================================
// 2. CURSOS
// ==========================================

app.get(
  '/api/cursos',
  async (req, res) => {
    try {
      const cursos =
        await Course.find()
          .select('-modulos')
          .lean();

      return res.json(
        cursos
      );
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error al obtener los cursos',
        });
    }
  }
);

app.get(
  '/api/cursos/gestion',
  authenticate,
  requireRole(
    'admin',
    'maestro'
  ),
  async (req, res) => {
    try {
      const cursos =
        await Course.find()
          .lean();

      return res.json(
        cursos
      );
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error al obtener los cursos',
        });
    }
  }
);

app.post(
  '/api/cursos',
  authenticate,
  requireRole(
    'admin',
    'maestro'
  ),
  async (req, res) => {
    try {
      const nuevoCurso =
        new Course(
          req.body
        );

      await nuevoCurso.save();

      return res
        .status(201)
        .json(
          nuevoCurso
        );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo guardar el curso',
        });
    }
  }
);

app.get(
  '/api/cursos/:id',
  async (req, res) => {
    try {
      const curso =
        await Course.findById(
          req.params.id
        ).lean();

      if (!curso) {
        return res
          .status(404)
          .json({
            error:
              'Curso no encontrado',
          });
      }

      // Vista pública:
      // mostramos temario sin URLs de video.
      curso.modulos =
        (
          curso.modulos ||
          []
        ).map(
          (modulo) => ({
            _id:
              modulo._id,

            titulo:
              modulo.titulo,

            clases:
              (
                modulo.clases ||
                []
              ).map(
                (clase) => ({
                  _id:
                    clase._id,

                  titulo:
                    clase.titulo,

                  duracion:
                    clase.duracion,
                })
              ),
          })
        );

      return res.json(
        curso
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'Curso inválido',
        });
    }
  }
);

app.get(
  '/api/cursos/:id/contenido',
  authenticate,
  async (req, res) => {
    try {
      const tieneAcceso =
        await canAccessCourse(
          req.user,
          req.params.id
        );

      if (!tieneAcceso) {
        return res
          .status(403)
          .json({
            error:
              'No tienes acceso a este curso',
          });
      }

      const curso =
        await Course.findById(
          req.params.id
        );

      if (!curso) {
        return res
          .status(404)
          .json({
            error:
              'Curso no encontrado',
          });
      }

      return res.json(
        curso
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'Curso inválido',
        });
    }
  }
);

app.put(
  '/api/cursos/:id',
  authenticate,
  requireRole(
    'admin',
    'maestro'
  ),
  async (req, res) => {
    try {
      const cursoActualizado =
        await Course.findByIdAndUpdate(
          req.params.id,
          req.body,
          {
            new: true,
            runValidators: true,
          }
        );

      if (
        !cursoActualizado
      ) {
        return res
          .status(404)
          .json({
            error:
              'Curso no encontrado',
          });
      }

      return res.json(
        cursoActualizado
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo actualizar el curso',
        });
    }
  }
);

// ==========================================
// 3. INSCRIPCIÓN Y PAGOS
// ==========================================

app.post(
  '/api/create-checkout-session',
  authenticate,
  async (req, res) => {
    try {
      const {
        cursoId,
        codigo,
      } = req.body;

      const curso =
        await Course.findById(
          cursoId
        );

      if (!curso) {
        return res
          .status(404)
          .json({
            error:
              'Curso no encontrado',
          });
      }

      const coupon =
        await validateCoupon(
          codigo
        );

      const finalPrice =
        computeFinalPrice(
          curso.price,
          coupon
        );

      if (
        finalPrice <= 0
      ) {
        return res
          .status(400)
          .json({
            error:
              'Este pedido no requiere pago. Usa la inscripción gratuita.',
          });
      }

      const session =
        await stripe.checkout.sessions.create(
          {
            payment_method_types: [
              'card',
            ],

            line_items: [
              {
                price_data: {
                  currency:
                    'mxn',

                  product_data:
                    {
                      name:
                        curso.title,
                    },

                  unit_amount:
                    Math.round(
                      finalPrice *
                        100
                    ),
                },

                quantity: 1,
              },
            ],

            mode: 'payment',

            client_reference_id:
              req.user._id.toString(),

            metadata: {
              userId:
                req.user._id.toString(),

              courseId:
                curso._id.toString(),

              couponCode:
                coupon?.codigo ||
                '',
            },

            success_url:
              'https://gocac.store/mis-clases?pago=exitoso',

            cancel_url:
              `https://gocac.store/curso/${curso._id}?pago=cancelado`,
          }
        );

      return res.json({
        url: session.url,
      });
    } catch (error) {
      console.error(
        'Error creando checkout:',
        error.message
      );

      return res
        .status(500)
        .json({
          error:
            'Error al procesar el pago',
        });
    }
  }
);

app.post(
  '/api/comprar',
  authenticate,
  async (req, res) => {
    try {
      const {
        cursoId,
        codigo,
      } = req.body;

      const curso =
        await Course.findById(
          cursoId
        );

      if (!curso) {
        return res
          .status(404)
          .json({
            error:
              'Curso no encontrado',
          });
      }

      const coupon =
        await validateCoupon(
          codigo
        );

      const finalPrice =
        computeFinalPrice(
          curso.price,
          coupon
        );

      if (
        finalPrice > 0
      ) {
        return res
          .status(400)
          .json({
            error:
              'Este curso requiere pago verificado por Stripe',
          });
      }

      await User.findByIdAndUpdate(
        req.user._id,
        {
          $addToSet: {
            cursosComprados:
              curso._id,
          },
        }
      );

      if (coupon) {
        await Coupon.findByIdAndUpdate(
          coupon._id,
          {
            $inc: {
              usos: 1,
            },
          }
        );
      }

      return res.json({
        mensaje:
          'Curso inscrito con éxito',
      });
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo completar la inscripción',
        });
    }
  }
);

app.get(
  '/api/mis-cursos',
  authenticate,
  async (req, res) => {
    try {
      const usuario =
        await User.findById(
          req.user._id
        ).populate(
          'cursosComprados'
        );

      return res.json(
        usuario?.cursosComprados ||
          []
      );
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error al cargar tus clases',
        });
    }
  }
);

app.get(
  '/api/mis-cursos/:usuarioId',
  authenticate,
  async (req, res) => {
    if (
      req.user.rol !==
        'admin' &&
      req.user._id.toString() !==
        req.params.usuarioId
    ) {
      return res
        .status(403)
        .json({
          error:
            'No puedes consultar cursos de otro usuario',
        });
    }

    try {
      const usuario =
        await User.findById(
          req.params.usuarioId
        ).populate(
          'cursosComprados'
        );

      if (!usuario) {
        return res
          .status(404)
          .json({
            error:
              'Usuario no encontrado',
          });
      }

      return res.json(
        usuario.cursosComprados ||
          []
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'Usuario inválido',
        });
    }
  }
);

// ==========================================
// 4. FORO
// ==========================================

app.post(
  '/api/preguntas',
  authenticate,
  (req, res) => {
    const subirImagen =
      upload.single(
        'imagen'
      );

    subirImagen(
      req,
      res,
      async (err) => {
        if (err) {
          return res
            .status(400)
            .json({
              error:
                'Imagen inválida o demasiado grande',
            });
        }

        try {
          const {
            cursoId,
            texto,
          } = req.body;

          const tieneAcceso =
            await canAccessCourse(
              req.user,
              cursoId
            );

          if (
            !tieneAcceso
          ) {
            return res
              .status(403)
              .json({
                error:
                  'No tienes acceso a este curso',
              });
          }

          if (
            !String(
              texto || ''
            ).trim()
          ) {
            return res
              .status(400)
              .json({
                error:
                  'La pregunta está vacía',
              });
          }

          let imagenUrl =
            '';

          if (req.file) {
            const resultadoCloudinary =
              await uploadBufferToCloudinary(
                req.file
                  .buffer
              );

            imagenUrl =
              resultadoCloudinary.secure_url;
          }

          const nuevaPregunta =
            new Question({
              cursoId,

              nombreAlumno:
                req.user
                  .nombre,

              texto: String(
                texto
              )
                .trim()
                .slice(
                  0,
                  5000
                ),

              imagenUrl,
            });

          await nuevaPregunta.save();

          return res
            .status(201)
            .json(
              nuevaPregunta
            );
        } catch (error) {
          console.error(
            'Error guardando pregunta:',
            error?.message ||
              error
          );

          return res
            .status(400)
            .json({
              error:
                'No se pudo guardar la pregunta',
            });
        }
      }
    );
  }
);

app.get(
  '/api/preguntas/curso/:cursoId',
  authenticate,
  async (req, res) => {
    try {
      const tieneAcceso =
        await canAccessCourse(
          req.user,
          req.params
            .cursoId
        );

      if (!tieneAcceso) {
        return res
          .status(403)
          .json({
            error:
              'No tienes acceso a este curso',
          });
      }

      const preguntas =
        await Question.find({
          cursoId:
            req.params
              .cursoId,
        }).sort({
          fechaCreacion:
            -1,
        });

      return res.json(
        preguntas
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudieron obtener las preguntas',
        });
    }
  }
);

app.post(
  '/api/preguntas/:preguntaId/responder',
  authenticate,
  async (req, res) => {
    try {
      const textoRespuesta =
        String(
          req.body
            .textoRespuesta ||
            ''
        ).trim();

      if (
        !textoRespuesta
      ) {
        return res
          .status(400)
          .json({
            error:
              'La respuesta está vacía',
          });
      }

      const pregunta =
        await Question.findById(
          req.params
            .preguntaId
        );

      if (!pregunta) {
        return res
          .status(404)
          .json({
            error:
              'Pregunta no encontrada',
          });
      }

      const tieneAcceso =
        await canAccessCourse(
          req.user,
          pregunta.cursoId
        );

      if (!tieneAcceso) {
        return res
          .status(403)
          .json({
            error:
              'No tienes acceso a este curso',
          });
      }

      pregunta.respuestas.push(
        {
          autor:
            req.user.nombre,

          rol:
            req.user.rol ===
              'admin' ||
            req.user.rol ===
              'maestro'
              ? 'maestro'
              : 'alumno',

          textoRespuesta:
            textoRespuesta.slice(
              0,
              5000
            ),
        }
      );

      await pregunta.save();

      return res.json(
        pregunta
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo guardar la respuesta',
        });
    }
  }
);

// ==========================================
// 5. QUIZZES Y CERTIFICADOS
// ==========================================

app.post(
  '/api/quizzes',
  authenticate,
  requireRole(
    'admin',
    'maestro'
  ),
  async (req, res) => {
    try {
      const nuevoQuiz =
        new Quiz(
          req.body
        );

      await nuevoQuiz.save();

      return res
        .status(201)
        .json(
          nuevoQuiz
        );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo crear la evaluación',
        });
    }
  }
);

app.get(
  '/api/quizzes/:cursoId/:claseTitulo',
  authenticate,
  async (req, res) => {
    try {
      const tieneAcceso =
        await canAccessCourse(
          req.user,
          req.params
            .cursoId
        );

      if (!tieneAcceso) {
        return res
          .status(403)
          .json({
            error:
              'No tienes acceso a este curso',
          });
      }

      const quiz =
        await Quiz.findOne({
          cursoId:
            req.params
              .cursoId,

          claseTitulo:
            req.params
              .claseTitulo,
        }).lean();

      if (!quiz) {
        return res
          .status(404)
          .json({
            message:
              'No hay examen para esta clase',
          });
      }

      // IMPORTANTE:
      // nunca enviamos las respuestas correctas al navegador.
      quiz.preguntas =
        quiz.preguntas.map(
          ({
            respuestaCorrectaIndex:
              _respuestaCorrectaIndex,
            ...pregunta
          }) =>
            pregunta
        );

      return res.json(
        quiz
      );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo buscar la evaluación',
        });
    }
  }
);

app.post(
  '/api/quizzes/:quizId/calificar',
  authenticate,
  async (req, res) => {
    try {
      const quiz =
        await Quiz.findById(
          req.params.quizId
        );

      if (!quiz) {
        return res
          .status(404)
          .json({
            error:
              'Evaluación no encontrada',
          });
      }

      const tieneAcceso =
        await canAccessCourse(
          req.user,
          quiz.cursoId
        );

      if (!tieneAcceso) {
        return res
          .status(403)
          .json({
            error:
              'No tienes acceso a este curso',
          });
      }

      const respuestas =
        req.body.respuestas ||
        {};

      let correctas = 0;

      const correctAnswers =
        [];

      quiz.preguntas.forEach(
        (
          pregunta,
          index
        ) => {
          correctAnswers.push(
            pregunta.respuestaCorrectaIndex
          );

          if (
            Number(
              respuestas[
                index
              ]
            ) ===
            pregunta.respuestaCorrectaIndex
          ) {
            correctas +=
              1;
          }
        }
      );

      const total =
        quiz.preguntas.length;

      const porcentaje =
        total
          ? Math.round(
              (correctas /
                total) *
                100
            )
          : 0;

      return res.json({
        correctas,
        total,
        porcentaje,
        aprobado:
          porcentaje >= 80,

        // Lo revisaremos después junto con Classroom.jsx.
        correctAnswers,
      });
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo calificar la evaluación',
        });
    }
  }
);

app.get(
  '/api/certificados/comprobar/:cursoId',
  authenticate,
  async (req, res) => {
    try {
      const tieneAcceso =
        await canAccessCourse(
          req.user,
          req.params
            .cursoId
        );

      if (!tieneAcceso) {
        return res
          .status(403)
          .json({
            error:
              'No tienes acceso a este curso',
          });
      }

      // El progreso aún vive en localStorage.
      // No emitimos un certificado verificable
      // hasta migrar el progreso al servidor.
      return res.json({
        elegible: false,

        mensaje:
          'La validación segura de progreso se habilitará al migrar el progreso al servidor.',
      });
    } catch {
      return res
        .status(400)
        .json({
          error:
            'Curso inválido',
        });
    }
  }
);

// ==========================================
// 6. CUPONES
// ==========================================

app.post(
  '/api/cupones',
  authenticate,
  requireRole(
    'admin',
    'maestro'
  ),
  async (req, res) => {
    try {
      const codigo =
        String(
          req.body.codigo ||
            ''
        )
          .trim()
          .toUpperCase();

      const descuento =
        Number(
          req.body
            .descuento
        );

      if (
        !codigo ||
        !Number.isFinite(
          descuento
        ) ||
        descuento < 1 ||
        descuento > 100
      ) {
        return res
          .status(400)
          .json({
            error:
              'Cupón inválido',
          });
      }

      const nuevoCupon =
        await Coupon.create({
          codigo,
          descuento,
        });

      return res
        .status(201)
        .json(
          nuevoCupon
        );
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo crear el cupón',
        });
    }
  }
);

app.get(
  '/api/cupones',
  authenticate,
  requireRole(
    'admin',
    'maestro'
  ),
  async (req, res) => {
    try {
      const cupones =
        await Coupon.find()
          .sort({
            fechaCreacion:
              -1,
          })
          .lean();

      return res.json(
        cupones
      );
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error al obtener los cupones',
        });
    }
  }
);

app.post(
  '/api/cupones/validar',
  async (req, res) => {
    try {
      const cupon =
        await validateCoupon(
          req.body.codigo
        );

      if (!cupon) {
        return res
          .status(404)
          .json({
            error:
              'Cupón inválido o expirado',
          });
      }

      return res.json({
        descuento:
          cupon.descuento,

        codigo:
          cupon.codigo,
      });
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo validar el cupón',
        });
    }
  }
);

// Ya no se permite incrementar usos
// directamente desde el navegador.
app.post(
  '/api/cupones/registrar-uso',
  (req, res) => {
    return res
      .status(410)
      .json({
        error:
          'El uso de cupones se registra automáticamente en el servidor',
      });
  }
);

// ==========================================
// 7. ADMINISTRACIÓN DE USUARIOS
// ==========================================

app.get(
  '/api/usuarios',
  authenticate,
  requireRole('admin'),
  async (req, res) => {
    try {
      const usuarios =
        await User.find()
          .select(
            '-password'
          )
          .sort({
            fechaRegistro:
              -1,
          })
          .lean();

      return res.json(
        usuarios
      );
    } catch {
      return res
        .status(500)
        .json({
          error:
            'Error al obtener la lista de usuarios',
        });
    }
  }
);

app.put(
  '/api/usuarios/rol',
  authenticate,
  requireRole('admin'),
  async (req, res) => {
    try {
      const {
        usuarioId,
        nuevoRol,
      } = req.body;

      if (
        ![
          'alumno',
          'maestro',
          'admin',
        ].includes(
          nuevoRol
        )
      ) {
        return res
          .status(400)
          .json({
            error:
              'Rol inválido',
          });
      }

      if (
        req.user._id.toString() ===
          usuarioId &&
        nuevoRol !==
          'admin'
      ) {
        return res
          .status(400)
          .json({
            error:
              'No puedes retirar tu propio rol de administrador desde esta pantalla',
          });
      }

      const usuarioActualizado =
        await User.findByIdAndUpdate(
          usuarioId,
          {
            rol:
              nuevoRol,
          },
          {
            new: true,
            runValidators:
              true,
          }
        ).select(
          '-password'
        );

      if (
        !usuarioActualizado
      ) {
        return res
          .status(404)
          .json({
            error:
              'Usuario no encontrado',
          });
      }

      return res.json({
        mensaje:
          'Rol actualizado exitosamente',

        usuario:
          usuarioActualizado,
      });
    } catch {
      return res
        .status(400)
        .json({
          error:
            'No se pudo actualizar el rol',
        });
    }
  }
);

// ==========================================
// MANEJO GLOBAL DE ERRORES
// ==========================================

app.use(
  (
    err,
    req,
    res,
    _next
  ) => {
    if (
      err?.message ===
      'Origen no permitido por CORS'
    ) {
      return res
        .status(403)
        .json({
          error:
            'Origen no permitido',
        });
    }

    console.error(
      'Error no controlado:',
      err?.message ||
        err
    );

    return res
      .status(500)
      .json({
        error:
          'Error interno del servidor',
      });
  }
);

// ==========================================
// SERVIDOR
// ==========================================

const PORT =
  Number(
    process.env.PORT
  ) || 5000;

app.listen(
  PORT,
  () => {
    console.log(
      `Servidor GOCAC escuchando en el puerto ${PORT}`
    );
  }
);