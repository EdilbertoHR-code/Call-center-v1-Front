const express = require('express');
const router = express.Router();
const FooterrController = require('../controllers/footer.controller');


router.get('/legal',  FooterrController.getLegalDocument);



module.exports = router;