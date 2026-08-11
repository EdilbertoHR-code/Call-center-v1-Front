const express = require('express');
const router = express.Router();
const analisisController = require('../controllers/analisis.admin.controller');


router.get('/general', analisisController.getDashboardData);

module.exports = router;