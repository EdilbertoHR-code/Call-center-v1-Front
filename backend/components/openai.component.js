const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const openai = require("../controllers/openai.controller");
const multer = require('multer'); 
const path = require('path');


const upload = multer({ 
    dest: path.join(__dirname, '../temp-uploads/'), 
    limits: { fileSize: 10 * 1024 * 1024 } 
});


router.post('/generate-prompt',
     ClerkExpressRequireAuth(), 
     openai.generateSystemPrompt);



router.post('/analizar-documento',
     ClerkExpressRequireAuth(), 
     upload.single('file'), 
     openai.analizarDocumento);


module.exports = router;