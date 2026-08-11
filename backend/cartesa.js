require('dotenv').config({ path: '../.env' });
const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const admin = require('firebase-admin');

// 1. Configuración de Cloudinary (Asegúrate de que tu .env esté en la carpeta backend)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
});

// 2. Configuración de Firebase
if (!admin.apps.length) {
  const serviceAccount = require('../serviceAccountKey.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}
const db = admin.firestore();

async function syncCartesiaVoices() {
  try {
    console.log("🚀 Consultando voces en la API de Cartesia...");
    
    // LLAVE QUEMADA DIRECTO EN EL CÓDIGO (Imposible que sea undefined)
    const API_KEY = 'sk_car_NNT3FUknjXU4RJ5grrfJGv';

    const response = await axios.get('https://api.cartesia.ai/voices', {
      headers: {
        'X-API-Key': API_KEY,
        'Cartesia-Version': '2024-06-10'
      }
    });

    const todasLasVoces = Array.isArray(response.data) ? response.data : (response.data.voices || []);
    
    const voces = todasLasVoces.filter(v => 
        v.language === 'es' || 
        v.name?.toLowerCase().includes('spanish') ||
        v.description?.toLowerCase().includes('spanish') ||
        v.description?.toLowerCase().includes('español') ||
        v.language === 'es-MX'
    );

    console.log(`🔎 Se encontraron ${voces.length} voces en español en Cartesia.`);

    const cartesiaVoiceIds = voces.map(v => v.id);

    for (const voz of voces) {
      let secureUrl = "";

      if (voz.preview_url) {
        console.log(`📦 Subiendo preview a Cloudinary para: ${voz.name}...`);
        try {
            const uploadRes = await cloudinary.uploader.upload(voz.preview_url, {
              resource_type: "video", 
              public_id: `voces/cartesia_preview_${voz.id}`,
              folder: "Call_Center_previews",
              overwrite: true
            });
            secureUrl = uploadRes.secure_url; 
        } catch(e) {
            console.log(`⚠️ Error al subir preview de ${voz.name} a Cloudinary.`);
        }
      } else {
        console.log(`⚠️ ${voz.name} no tiene audio de prueba, se guardará sin preview.`);
      }

      let generoCalculado = "Masculina";
      if (voz.description && voz.description.toLowerCase().includes('female')) generoCalculado = "Femenina";
      if (voz.name && voz.name.toLowerCase().includes('woman')) generoCalculado = "Femenina";

      const datosVoz = {
        nombre: voz.name || "Voz Cartesia",
        vapi_voiceId: voz.id,
        vapi_provider: "cartesia", 
        idioma_base: "es", 
        locale: "es-MX", 
        acento: "neutral", 
        genero: generoCalculado, 
        categoria: "professional",
        fecha_actualizacion: new Date(),
        preview_url: secureUrl 
      };

      const vozRef = await db.collection('catalogo_voces').doc(voz.id).get();

      if (vozRef.exists) {
        console.log(`🔄 Actualizando: ${voz.name}...`);
        await db.collection('catalogo_voces').doc(voz.id).update(datosVoz);
      } else {
        console.log(`✅ Insertando nueva: ${voz.name}...`);
        await db.collection('catalogo_voces').doc(voz.id).set(datosVoz);
      }
    }

    console.log("🧹 Buscando voces 'fantasma' de Cartesia en tu base de datos...");
    const snapshot = await db.collection('catalogo_voces').where('vapi_provider', '==', 'cartesia').get();

    for (const doc of snapshot.docs) {
      const dbVoiceId = doc.id;
      const dbVoiceName = doc.data().nombre;

      if (!cartesiaVoiceIds.includes(dbVoiceId)) {
        console.log(`🗑️ Detectada voz eliminada: ${dbVoiceName}. Borrando...`);
        try {
            const publicId = `Call_Center_previews/voces/cartesia_preview_${dbVoiceId}`;
            await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
        } catch(e) {
            console.log(`No se pudo borrar de Cloudinary para ${dbVoiceName}`);
        }
        await db.collection('catalogo_voces').doc(dbVoiceId).delete();
        console.log(`💥 ${dbVoiceName} eliminada por completo.`);
      }
    }

    console.log("🏁 ¡Todo listo! Catálogo de Cartesia sincronizado al 100%.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error Crítico:", error.response?.data || error.message);
    process.exit(1);
  }
}

syncCartesiaVoices();