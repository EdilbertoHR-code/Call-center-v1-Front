const express = require('express');
const router = express.Router();

const routes = {
  auth: require('../components/auth.component'),
  users: require('../components/user.componet'),
  modelos: require('../components/modelos.ia.component') ,
  vapi: require('../components/vapi.component'),
  agentes: require('../components/agentes.component'),
  billing: require('../components/billing.component'),
  openai: require('../components/openai.component'),
  superAdm: require('../components/superAdm.component'),
  userAdmin: require('../components/user.admin.component'),
  empresaAdmin: require('../components/empresa.admin.component'),
  templace: require("../components/templace.component"),
  reporteLlamadas: require("../components/reportesLlamdas.component"),
  empresaPrincipal: require("../components/empresaPrincipla.admin.component"),
  historialPagos: require("../components/historialPagos.admin.component"),
  integraciones: require("../components/integraciones.admin.component"),
  politicas: require('../components/politicas.admin.component'),
  analisisAdmin: require('../components/analisis.admin.component'),
  templaceAdmin: require("../components/templace.admin.component"),
  calendario: require("../components/calendario.component"),
  reportes: require("../components/reportes.admin.component"),
  header: require("../components/header.component"),
  footer: require("../components/footer.component")
};



router.get('/', (req, res) => {
  res.send('✅ API Call Center IA: Funcionando correctamente.');
});



Object.entries(routes).forEach(([path, routeHandler]) => {
  if (path === 'email') {
    router.use('/emails', routeHandler); 
  } else {
    router.use(`/${path}`, routeHandler);
  }
});



router.use((req, res) => {
  res.status(404).json({ 
    error: 'Ruta no encontrada', 
    path: req.originalUrl 
  });
});



router.use((err, req, res, next) => {
  console.error(`⚠️ Error en ruta ${req.method} ${req.originalUrl}:`, err.stack);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    ...(process.env.NODE_ENV !== 'production' && { message: err.message })
  });
});


module.exports = router;