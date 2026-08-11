const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const integracionesController = require('../controllers/integraciones.admin.controller');


router.get(
    '/config', 
    ClerkExpressRequireAuth(), 
    integracionesController.getConfig
);


router.put(
    '/config/:provider', 
    ClerkExpressRequireAuth(), 
    integracionesController.updateConfig
);


router.get(
    '/numeros', 
    ClerkExpressRequireAuth(), 
    integracionesController.getNumeros
);

module.exports = router;