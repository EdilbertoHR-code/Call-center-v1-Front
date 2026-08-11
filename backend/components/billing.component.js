const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const billing = require("../controllers/billing.controller")




router.get('/status', 
  ClerkExpressRequireAuth(), 
  billing.getBillingStatus
);

router.get('/stripe-analytics', 
  ClerkExpressRequireAuth(), 
  billing.getStripeAnalytics
);




router.get('/planes', 
  ClerkExpressRequireAuth(), 
  billing.getPlans
);


router.post('/create-topup-session', 
  ClerkExpressRequireAuth(), 
  billing.createTopupSession
);

router.post('/create-plan-session', ClerkExpressRequireAuth(), billing.createPlanSession);


router.post('/toggle-auto-renew', 
  ClerkExpressRequireAuth(), 
  billing.toggleAutoRenew
);


router.get('/cycles', 
  ClerkExpressRequireAuth(), 
  billing.getBillingCycles
);





module.exports = router;