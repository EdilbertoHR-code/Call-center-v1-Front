const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const calendarioController = require("../controllers/calendario.controller")


router.get('/status', ClerkExpressRequireAuth(), calendarioController.checkStatus);

router.get('/eventos', ClerkExpressRequireAuth(), calendarioController.getEventos);

router.get('/auth-url',ClerkExpressRequireAuth(), calendarioController.getAuthUrl);

router.get('/callback', calendarioController.oauthCallback);

router.post('/agendar', calendarioController.agendarCitaTool);


router.delete('/disconnect', ClerkExpressRequireAuth(), calendarioController.disconnectCalendar);

module.exports = router;