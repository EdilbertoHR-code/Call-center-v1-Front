const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const agentesController = require('../controllers/agentes.controller');
const multer = require('multer'); 
const os = require('os'); 

const upload = multer({ dest: os.tmpdir() });

router.post('/webhook/vapi', agentesController.vapiWebhook);
router.get('/stream-llamadas', agentesController.streamLlamadas);


router.post('/sandbox/llamar',
  ClerkExpressRequireAuth(),
  agentesController.llamadaRealSandbox
);


router.get('/stream',
  
  agentesController.streamLlamadas);



router.get('/sandbox/status',
  ClerkExpressRequireAuth(),
  agentesController.getSandboxStatus
);

router.post('/sandbox/crear',
  ClerkExpressRequireAuth(),
  agentesController.crearAgenteSandbox
);


router.post('/sandbox/llamar/publico', agentesController.llamadaRealSandboxPublico);

router.post('/crear',
  ClerkExpressRequireAuth(),
  upload.array('knowledgeFiles', 5),  
  agentesController.crearAgente
);

router.get('/check-phones',
  ClerkExpressRequireAuth(),
  agentesController.checkAvailablePhones
);

router.get('/company/dashboard',
  ClerkExpressRequireAuth(),
  agentesController.getCompanyDashboard
);


router.get('/company/dashboardTest',
  ClerkExpressRequireAuth(),
  agentesController.getCompanyDashboardTest
);




router.get('/company/dashboardBilling',
  ClerkExpressRequireAuth(),
  agentesController.getCompanyDashboardBillyng
);

router.get('/company/hourly',
  ClerkExpressRequireAuth(),
  agentesController.getCompanyHourly
);

router.get('/reportes/exportar',
  ClerkExpressRequireAuth(),
  agentesController.generarReporteExcel
);

router.get('/call-logs/:logId/detalle',
  ClerkExpressRequireAuth(),
  agentesController.getCallLogDetalle
);

router.delete('/contactos/:contactId',
  ClerkExpressRequireAuth(),
  agentesController.eliminarContacto
);

router.put('/contactos/:contactId',
  ClerkExpressRequireAuth(),
  agentesController.editarContacto
);



router.get('/',
  ClerkExpressRequireAuth(),
  agentesController.obtenerAgentes
);

router.get('/:agentId/dashboard/overview',
  ClerkExpressRequireAuth(),
  agentesController.getAgentDashboardOverview
);

router.get('/:agentId/call-logs',
  ClerkExpressRequireAuth(),
  agentesController.getCallLogsPaginados
);

router.get('/:agentId/contactos',
  ClerkExpressRequireAuth(),
  agentesController.getContactosPaginados
);

router.get('/:agentId/historial-completo',
  ClerkExpressRequireAuth(),
  agentesController.getHistorialCompleto
);

router.post('/:agentId/contactos',
  ClerkExpressRequireAuth(),
  agentesController.agregarContactos
);

router.patch('/:agentId/toggle-status',
  ClerkExpressRequireAuth(),
  agentesController.toggleAgentStatus
);

router.put('/:agentId',
  ClerkExpressRequireAuth(),
  upload.array('knowledgeFiles', 5),  // <-- AQUÍ TAMBIÉN
  agentesController.editarAgente
);

router.delete('/:agentId',
  ClerkExpressRequireAuth(),
  agentesController.eliminarAgente
);





module.exports = router;