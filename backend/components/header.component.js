const express = require('express');
const router = express.Router();
const headerController = require('../controllers/header.controller');


router.get('/branding',  headerController.getBrandingSettings);

router.get('/brandingF',  headerController.getBrandingSettingsFooter);

module.exports = router;