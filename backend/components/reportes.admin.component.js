const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

const ReportesAdmin = require('../controllers/reportes.admin.controller'); 

router.get(
    '/companies', 
    ClerkExpressRequireAuth(), 
    ReportesAdmin.getReportCompanies
);

module.exports = router;