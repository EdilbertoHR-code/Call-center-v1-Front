const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const empresaPrincipalController = require('../controllers/empresaPrincipal.admin.controller');


router.get(
  '/empresaPrincipal', 
  ClerkExpressRequireAuth(), 
  empresaPrincipalController.getPlatformSettings
);

router.put(
  '/empresaPrincipal', 
  ClerkExpressRequireAuth(), 
  empresaPrincipalController.uploadMiddleware, 
  empresaPrincipalController.updatePlatformSettings
);

module.exports = router;