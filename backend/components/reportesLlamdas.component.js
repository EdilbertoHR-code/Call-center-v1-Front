const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const reportesController = require('../controllers/reportesLlamadas.controller');


router.get(
  '/companies', 
  ClerkExpressRequireAuth(), 
  reportesController.getReportCompanies
);



router.get(
  '/companies/:companyId/agents', 
  ClerkExpressRequireAuth(), 
  reportesController.getReportAgents
);


router.get(
  '/agents/:agentId/calls', 
  ClerkExpressRequireAuth(), 
  reportesController.getReportCalls
);


router.get(
  '/calls/:callId/detail', 
  ClerkExpressRequireAuth(), 
  reportesController.getReportCallDetail
);

module.exports = router;