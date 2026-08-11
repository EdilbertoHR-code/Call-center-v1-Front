const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const pagosController = require('../controllers/historialPagos.admin.controller');


router.get(
  '/', 
  ClerkExpressRequireAuth(), 
  pagosController.getPagos
);


router.get(
  '/empresa/:companyId', 
  ClerkExpressRequireAuth(), 
  pagosController.getPagosByCompany
);

module.exports = router;