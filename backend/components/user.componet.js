const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const userController = require('../controllers/user.controller');


router.get('/profile', 
  ClerkExpressRequireAuth(), 
  userController.getProfile
);


router.put('/profile/personal', 
  ClerkExpressRequireAuth(), 
  userController.updatePersonalData
);


router.put('/profile/company', 
  ClerkExpressRequireAuth(), 
  userController.updateCompanyData
);

router.get('/profile/validar', 
  ClerkExpressRequireAuth(), 
  userController.obtenerPerfilUsuario
);


module.exports = router;