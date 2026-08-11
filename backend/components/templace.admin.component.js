const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const templatesController = require('../controllers/templace.admin.controller');

router.get('/', ClerkExpressRequireAuth(), templatesController.getTemplates);

// ✨ Mueve esta ruta AQUÍ ARRIBA (Antes del :id)
router.get('/vapi-ids', ClerkExpressRequireAuth(), templatesController.getExistingVapiIds);

// Y la del :id queda aquí abajo
router.get('/:id', ClerkExpressRequireAuth(), templatesController.getTemplateById);

router.post('/', ClerkExpressRequireAuth(), templatesController.uploadMiddleware, templatesController.createTemplate);

router.put('/:id', ClerkExpressRequireAuth(), templatesController.uploadMiddleware, templatesController.updateTemplate);

router.delete('/:id', ClerkExpressRequireAuth(), templatesController.deleteTemplate);

module.exports = router;