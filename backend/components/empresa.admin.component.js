const express = require('express');
const router = express.Router();
const {
  getAdminCompanies,
  getCompanyConsumption,
  updateAdminCompany,
  toggleCompanyStatus,
  createPlan,
  getPlans,
  updatePlan,
  deletePlan,
} = require('../controllers/empresas.admin.controller');
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');



router.get('/companies', ClerkExpressRequireAuth(),getAdminCompanies);
router.get('/companies/:id/consumption', ClerkExpressRequireAuth(),getCompanyConsumption);
router.put('/companies/:id',  ClerkExpressRequireAuth(),updateAdminCompany);
router.patch('/companies/:id/status',ClerkExpressRequireAuth(), toggleCompanyStatus);

// ── Planes ────────────────────────────────────
router.get('/planes', ClerkExpressRequireAuth(), getPlans);
router.post('/plans',ClerkExpressRequireAuth(),createPlan);
router.put('/plans/:id', ClerkExpressRequireAuth(),updatePlan);
router.delete('/plans/:id', ClerkExpressRequireAuth(), deletePlan);

module.exports = router;