const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const aiModelsController = require('../controllers/modelos.ia.controller');


router.get(
  '/', 
  ClerkExpressRequireAuth(), 
  aiModelsController.obtenerModelos
);


router.post(
  '/', 
  ClerkExpressRequireAuth(), 
  aiModelsController.crearModelo
);


router.put(
  '/:id', 
  ClerkExpressRequireAuth(), 
  aiModelsController.editarModelo
);


router.delete(
  '/:id', 
  ClerkExpressRequireAuth(), 
  aiModelsController.eliminarModelo
);

module.exports = router;