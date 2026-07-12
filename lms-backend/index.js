require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken');

// Modelos
const Course = require('./models/Course');
const User = require('./models/User'); 
const Question = require('./models/Question');
const Quiz = require('./models/Quiz');
const Coupon = require('./models/Coupon'); // 🎟️ Modelo de cupones importado

// Herramientas
const upload = require('./middleware/upload');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();

// 👇 CONFIGURACIÓN DE CORS ACTUALIZADA 👇
app.use(cors({
  origin: ['https://gocac.store', 'http://localhost:5173'], // Permite peticiones desde tu dominio y tu PC
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Conexión a MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('¡Conectado exitosamente a MongoDB! 🎉'))
  .catch((err) => console.error('Error al conectar a MongoDB:', err));

// ==========================================
// 1. RUTAS DE AUTENTICACIÓN (LOGIN Y REGISTRO)
// ==========================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { nombre, email, password, cargo, empresa } = req.body;
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ error: 'Este correo ya se encuentra registrado en el sistema' });

    user = new User({ nombre, email, password, cargo, empresa });
    await user.save();

    const token = jwt.sign({ id: user._id, rol: user.rol }, process.env.JWT_SECRET || 'secreto_temporal_gocac', { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user._id, nombre: user.nombre, email: user.email, rol: user.rol, cargo: user.cargo, empresa: user.empresa } });
  } catch (error) {
    res.status(500).json({ error: 'Error interno al procesar el registro' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Correo o contraseña incorrectos' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Correo o contraseña incorrectos' });

    const token = jwt.sign({ id: user._id, rol: user.rol }, process.env.JWT_SECRET || 'secreto_temporal_gocac', { expiresIn: '7d' });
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
    const cursos = await Course.find();
    res.json(cursos);
  } catch (error) { res.status(500).json({ error: 'Error al obtener los cursos' }); }
});

app.post('/api/cursos', async (req, res) => {
  try {
    const nuevoCurso = new Course(req.body);
    await nuevoCurso.save();
    res.status(201).json(nuevoCurso);
  } catch (error) { res.status(500).json({ error: 'Error interno al guardar el curso' }); }
});

app.get('/api/cursos/:id', async (req, res) => {
  try {
    const curso = await Course.findById(req.params.id); 
    if (!curso) return res.status(404).json({ error: 'Curso no encontrado' });
    res.json(curso);
  } catch (error) { res.status(500).json({ error: 'Error al buscar el curso' }); }
});

app.put('/api/cursos/:id', async (req, res) => {
  try {
    const cursoActualizado = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!cursoActualizado) return res.status(404).json({ error: 'Curso no encontrado' });
    res.json(cursoActualizado);
  } catch (error) { res.status(500).json({ error: 'Error interno al actualizar el temario' }); }
});

// ==========================================
// 3. RUTAS DE INSCRIPCIÓN Y PAGOS (STRIPE)
// ==========================================
app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const { cursoId, titulo, precio } = req.body;
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{ price_data: { currency: 'mxn', product_data: { name: titulo }, unit_amount: precio * 100 }, quantity: 1 }],
      mode: 'payment',
      success_url: `https://gocac.store/clase/${cursoId}?pago=exitoso`,
      cancel_url: `https://gocac.store/curso/${cursoId}`,
    });
    res.json({ url: session.url });
  } catch (error) { res.status(500).json({ error: 'Error al procesar el pago' }); }
});

app.post('/api/comprar', async (req, res) => {
  try {
    const { usuarioId, cursoId } = req.body;
    await User.findByIdAndUpdate(usuarioId, { $addToSet: { cursosComprados: cursoId } });
    res.json({ mensaje: '¡Curso inscrito con éxito!' });
  } catch (error) { res.status(500).json({ error: 'Error al procesar la inscripción' }); }
});

app.get('/api/mis-cursos/:usuarioId', async (req, res) => {
  try {
    const usuario = await User.findById(req.params.usuarioId).populate('cursosComprados');
    res.json(usuario.cursosComprados);
  } catch (error) { res.status(500).json({ error: 'Error al cargar tus clases' }); }
});

// ==========================================
// 4. RUTAS DEL FORO
// ==========================================
app.post('/api/preguntas', (req, res) => {
  const subirImagen = upload.single('imagen');
  subirImagen(req, res, async (err) => {
    if (err) return res.status(500).json({ error: 'Error al subir la imagen a la nube' });
    try {
      const { cursoId, nombreAlumno, texto } = req.body;
      let imagenUrl = req.file ? req.file.path : '';
      const nuevaPregunta = new Question({ cursoId, nombreAlumno, texto, imagenUrl });
      await nuevaPregunta.save();
      res.status(201).json(nuevaPregunta);
    } catch (error) { res.status(500).json({ error: 'Error interno al guardar la pregunta' }); }
  });
});

app.get('/api/preguntas/curso/:cursoId', async (req, res) => {
  try {
    const preguntas = await Question.find({ cursoId: req.params.cursoId }).sort({ fechaCreacion: -1 });
    res.json(preguntas);
  } catch (error) { res.status(500).json({ error: 'Error al obtener las preguntas del foro' }); }
});

app.post('/api/preguntas/:preguntaId/responder', async (req, res) => {
  try {
    const { instructor, textoRespuesta } = req.body;
    const pregunta = await Question.findById(req.params.preguntaId);
    if (!pregunta) return res.status(404).json({ error: 'Pregunta no encontrada' });
    pregunta.respuestas.push({ instructor, textoRespuesta });
    await pregunta.save();
    res.json(pregunta);
  } catch (error) { res.status(500).json({ error: 'Error al guardar la respuesta' }); }
});

// ==========================================
// 5. RUTAS DE QUIZZES Y CERTIFICADOS
// ==========================================
app.post('/api/quizzes', async (req, res) => {
  try {
    const nuevoQuiz = new Quiz(req.body);
    await nuevoQuiz.save();
    res.status(201).json(nuevoQuiz);
  } catch (error) { res.status(500).json({ error: 'Error interno al crear la evaluación' }); }
});

app.get('/api/quizzes/:cursoId/:claseTitulo', async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ cursoId: req.params.cursoId, claseTitulo: req.params.claseTitulo });
    if (!quiz) return res.status(404).json({ message: 'No hay examen para esta clase' });
    res.json(quiz);
  } catch (error) { res.status(500).json({ error: 'Error al buscar la evaluación' }); }
});

app.get('/api/certificados/comprobar/:cursoId', async (req, res) => {
  try {
    const cursoId = req.params.cursoId;
    const curso = await Course.findById(cursoId);
    if (!curso) return res.status(404).json({ error: 'Curso no encontrado' });
    const quizCount = await Quiz.countDocuments({ cursoId });
    if (quizCount > 0) res.json({ elegible: true }); 
    else res.json({ elegible: false, mensaje: "Este curso no tiene evaluaciones aún." });
  } catch (error) { res.status(500).json({ error: 'Error interno del servidor' }); }
});

// ==========================================
// 6. RUTAS DE SISTEMA DE CUPONES 🎟️
// ==========================================
app.post('/api/cupones', async (req, res) => {
  try {
    const nuevoCupon = new Coupon(req.body);
    await nuevoCupon.save();
    res.status(201).json(nuevoCupon);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear el cupón.' });
  }
});

app.get('/api/cupones', async (req, res) => {
  try {
    const cupones = await Coupon.find().sort({ fechaCreacion: -1 });
    res.json(cupones);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener los cupones' });
  }
});

app.post('/api/cupones/validar', async (req, res) => {
  try {
    const { codigo } = req.body;
    const cupon = await Coupon.findOne({ codigo: codigo.toUpperCase(), activo: true });
    if (!cupon) return res.status(404).json({ error: 'Cupón inválido o expirado' });
    res.json({ descuento: cupon.descuento, codigo: cupon.codigo });
  } catch (error) {
    res.status(500).json({ error: 'Error al validar cupón' });
  }
});

app.post('/api/cupones/registrar-uso', async (req, res) => {
  try {
    const { codigo } = req.body;
    await Coupon.findOneAndUpdate({ codigo }, { $inc: { usos: 1 } });
    res.json({ mensaje: 'Uso registrado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al registrar uso' });
  }
});

// 👇 RUTAS NUEVAS DE GESTIÓN DE USUARIOS (ADMIN) 👇
// ==========================================
app.get('/api/usuarios', async (req, res) => {
  try {
    const usuarios = await User.find().select('-password').sort({ fechaCreacion: -1 });
    res.json(usuarios);
  } catch (error) { 
    res.status(500).json({ error: 'Error al obtener la lista de usuarios' }); 
  }
});

app.put('/api/usuarios/rol', async (req, res) => {
  try {
    const { usuarioId, nuevoRol } = req.body;
    const usuarioActualizado = await User.findByIdAndUpdate(
      usuarioId,
      { rol: nuevoRol },
      { new: true } 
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
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor backend blindado y corriendo en el puerto ${PORT}`);
});