const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const vapiController = require('../controllers/vapi.controller');


router.get('/voces', 
  ClerkExpressRequireAuth(), 
  vapiController.getVoces
);

router.get('/vocesDemo', 
  ClerkExpressRequireAuth(), 
  vapiController.getVocesDem
);


router.get('/vocesDemoP', 
  vapiController.getVocesDem
);


module.exports = router;