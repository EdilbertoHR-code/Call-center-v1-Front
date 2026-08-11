const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const legalesController = require('../controllers/oliticas.admin.controller');

/**
 * @route   GET /api/legales/politicas
 * @desc    Obtiene todas las políticas y términos
 * @access  Private (Admin)
 */
router.get(
    '/politicas', 
    ClerkExpressRequireAuth(), 
    legalesController.getPolicies
);

/**
 * @route   POST /api/legales/politicas
 * @desc    Crea un nuevo documento legal (acepta texto o archivo)
 * @access  Private (Admin)
 */
router.post(
    '/politicas', 
    ClerkExpressRequireAuth(), 
    legalesController.uploadMiddleware, // <--- Importante para procesar archivos
    legalesController.createPolicy
);

/**
 * @route   DELETE /api/legales/politicas/:id
 * @desc    Elimina un documento
 * @access  Private (Admin)
 */
router.delete(
    '/politicas/:id', 
    ClerkExpressRequireAuth(), 
    legalesController.deletePolicy
);

module.exports = router;