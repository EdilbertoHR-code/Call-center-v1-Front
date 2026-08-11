const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const templace = require("../controllers/templaceAgents.controller")




router.get('/obtenerTemplace', 
  ClerkExpressRequireAuth(), 
  templace.obtenerTemplace
);

router.get('/obtenerTemplaceP',  
  templace.obtenerTemplace
);


router.get('/obtenerTemplaceOficial', 
  ClerkExpressRequireAuth(), 
  templace.obtenerTemplatesOficiales
);





module.exports = router;
