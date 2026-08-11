const originalExit = process.exit;

process.exit = function (code) {
  console.error(`\n🚨 ¡TE ATRAPÉ! Alguien ejecutó process.exit(${code})`);
  console.error(new Error().stack);
  originalExit.apply(process, arguments);
};

process.on('uncaughtException', (err) => {
  console.error('\n🚨 ERROR NO ATRAPADO:');
  console.error(err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n🚨 PROMESA RECHAZADA NO ATRAPADA:');
  console.error(reason);
});

process.on('beforeExit', (code) => {
  console.error('\n🚨 BEFORE EXIT: Node se quiere apagar porque no hay tareas activas');
  console.error('Código:', code);
  console.error(new Error().stack);
});

process.on('exit', (code) => {
  console.error('\n🚨 EXIT FINAL: El proceso terminó');
  console.error('Código:', code);
});

require('dotenv').config();

const express = require('express');
const cors = require('cors');

require('./config/firebase');

const billingController = require('./controllers/billing.controller');
const authController = require('./controllers/auth.controller');
const appRoutes = require('./routers/app.routers');
const { syncEnvFromFirestore } = require('./config/syncEnv');

const app = express();

console.log('🧪 Iniciando index.js...');

// No lo dejes suelto sin try/catch
try {
  syncEnvFromFirestore();
  console.log('✅ syncEnvFromFirestore ejecutado');
} catch (error) {
  console.error('❌ Error en syncEnvFromFirestore:', error);
}

const corsOptions = {
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://call-center-ia-caf8b.web.app',
    'https://dorethea-unsyntactic-caylee.ngrok-free.dev',
    'https://backend-call-center-685136743295.us-central1.run.app',
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'ngrok-skip-browser-warning',
  ],
  credentials: true,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Ruta de prueba para saber si el backend está vivo
app.get('/health', (req, res) => {
  res.status(200).json({
    ok: true,
    message: 'Backend vivo',
    time: new Date().toISOString(),
  });
});

// Webhooks con raw body ANTES de express.json
app.use(
  '/api/auth/webhook',
  express.raw({ type: 'application/json' }),
  authController.webhookRegistro
);

app.use(
  '/api/billing/webhook',
  express.raw({ type: 'application/json' }),
  billingController.stripeWebhook
);

// JSON normal
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Rutas principales
app.use('/api', appRoutes);

// Middleware de errores
app.use((err, req, res, next) => {
  console.error('\n🚨 ERROR EN EXPRESS:');
  console.error(err);

  if (err.message === 'Unauthenticated') {
    return res.status(401).json({
      error: '⛔ Acceso Denegado',
      detalle: 'No has iniciado sesión o tu token es inválido.',
    });
  }

  return res.status(500).json({
    error: 'Error interno del servidor',
    detalle: err.message,
  });
});

const PORT = process.env.PORT || 8080;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor modular corriendo en puerto ${PORT}`);
  console.log(`🩺 Health check: http://localhost:${PORT}/health`);
});

server.on('error', (err) => {
  console.error('\n🚨 ERROR EN SERVER.LISTEN:');
  console.error(err);

  if (err.code === 'EADDRINUSE') {
    console.error(`❌ El puerto ${PORT} ya está ocupado`);
  }
});

server.on('close', () => {
  console.error('\n🚨 EL SERVIDOR EXPRESS SE CERRÓ');
});

// TEMPORAL: mantiene vivo el proceso y confirma que no se apague
setInterval(() => {
  console.log('💓 Backend vivo:', new Date().toLocaleTimeString());
}, 30000);