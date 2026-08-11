require('dotenv').config(); 
const axios = require('axios');

async function sacarIdEscondido() {
    try {
        // Este endpoint es el que le pide a Vapi: "dame la lista de llaves que tengo guardadas"
        const res = await axios.get("https://api.vapi.ai/credential", {
            headers: { 
                "Authorization": `Bearer ${process.env.VAPI_PRIVATE_KEY.trim()}` 
            }
        });

        console.log("👇 ESTE ES EL ID QUE NECESITAS PARA TU .ENV 👇\n");
        
        res.data.forEach(cred => {
            // Aquí busca la credencial de Telnyx
            if(cred.provider === 'byo-sip-trunk' || cred.provider === 'telnyx') {
                console.log(`🏷️  Nombre: ${cred.name || 'Telnyx Trunk'} `);
                console.log(`🔑 ID (COPIA ESTE NÚMERO): ${cred.id}`);
                console.log("--------------------------------------------------");
            }
        });

    } catch (error) {
        console.error("❌ Error:", error.response?.data || error.message);
    }
}

sacarIdEscondido();