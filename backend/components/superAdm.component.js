const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const superAdminController = require('../controllers/superAdmin.controller');





router.get('/superadmin/stats', ClerkExpressRequireAuth(), superAdminController.getSuperAdminStats);


module.exports = router;
