require('dotenv').config();
const axios = require('axios');
const { db } = require('./config/firebase');

async function revertirAmbos() {
    const numeros = ['+525599629888', '+525594483857'];

    for (const numero of numeros) {
        const snap = await db.collection('PHONE_NUMBERS')
            .where('number', '==', numero).limit(1).get();
        if (snap.empty) { console.log(`❌ No encontrado: ${numero}`); continue; }

        const doc = snap.docs[0];
        const { vapiPhoneId } = doc.data();

        try {
            await axios.delete(`https://api.vapi.ai/phone-number/${vapiPhoneId}`, {
                headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` }
            });
            console.log(`🗑️ Eliminado: ${numero}`);
        } catch(e) { console.log(`⚠️ Ya no existía en Vapi`); }

        const res = await axios.post('https://api.vapi.ai/phone-number', {
            provider: "telnyx",
            number: numero,
            name: `Línea ${numero}`,
            credentialId: process.env.VAPI_TELNYX_CREDENTIAL_ID
        }, { headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` } });

        await doc.ref.update({ vapiPhoneId: res.data.id });
        console.log(`✅ Revertido: ${numero} → ${res.data.id}`);
    }
}

revertirAmbos().catch(console.error);