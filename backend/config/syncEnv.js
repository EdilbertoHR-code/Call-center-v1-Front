const { db } = require('../config/firebase');
require('dotenv').config(); 

const syncEnvFromFirestore = async () => {
    try {
        const docRef = db.collection('PLATFORM_SETTINGS').doc('integrations');
        const docSnap = await docRef.get();
        
        if (docSnap.exists) {
            const data = docSnap.data();
            
            process.env.VAPI_PRIVATE_KEY = (data.vapi?.apiKey && data.vapi.apiKey.trim() !== '') 
                ? data.vapi.apiKey 
                : process.env.VAPI_PRIVATE_KEY;

          
            
            process.env.ZADARMA_KEY = (data.zadarma?.key && data.zadarma.key.trim() !== '') 
                ? data.zadarma.key 
                : process.env.ZADARMA_KEY;

            process.env.ZADARMA_SECRET = (data.zadarma?.secret && data.zadarma.secret.trim() !== '') 
                ? data.zadarma.secret 
                : process.env.ZADARMA_SECRET;
            

            process.env.TELNYX_API_KEY = (data.telnyx?.apiKey && data.telnyx.apiKey.trim() !== '') 
                ? data.telnyx.apiKey 
                : process.env.TELNYX_API_KEY;
            
            console.log("⚡ [Sync] Variables de entorno (process.env) sincronizadas correctamente.");
        }
    } catch (error) {
        console.error("❌ Error sincronizando .env desde Firestore:", error);
        console.log("⚠️ [Sync] Usando valores de seguridad del archivo físico .env");
    }
};

module.exports = { syncEnvFromFirestore };