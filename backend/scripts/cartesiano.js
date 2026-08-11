require('dotenv').config(); 
const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const admin = require('firebase-admin');

// 1. Configuración de Cloudinary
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
    
    // Llamada a la API de Cartesia (Requiere la cabecera de versión)
    const response = await axios.get('https://api.cartesia.ai/voices', {
      headers: { 
        'X-API-Key': process.env.CARTESIA_API_KEY,
        'Cartesia-Version': '2024-06-10' 
      }
    });

    // Cartesia a veces devuelve el array directo o dentro de un objeto, lo aseguramos:
    const voces = Array.isArray(response.data) ? response.data : (response.data.voices || []);
    console.log(`🔎 Se encontraron ${voces.length} voces en total en Cartesia.`);

    const cartesiaVoiceIds = voces.map(v => v.id);

    for (const voz of voces) {
      // Opcional: Filtrar solo las voces en español para no saturar tu base de datos
      if (voz.language !== 'es') {
          continue; 
      }

      let secureUrl = "";

      // 🔥 ADVERTENCIA: La API de Cartesia no siempre expone un "preview_url" en su lista general.
      // Si existe el link de prueba, lo subimos a Cloudinary. Si no, lo guardamos sin audio por ahora.
      if (voz.preview_url) {
        console.log(`📦 Descargando e insertando preview en Cloudinary para: ${voz.name}...`);
        const uploadRes = await cloudinary.uploader.upload(voz.preview_url, {
          resource_type: "video", 
          public_id: `voces/cartesia_preview_${voz.id}`,
          folder: "Call_Center_previews",
          overwrite: true
        });
        secureUrl = uploadRes.secure_url; 
      } else {
        console.log(`⚠️ ${voz.name} no tiene audio de prueba en la API, se guardará sin preview.`);
      }

      // Mapeo de datos al estándar de tu base de datos
      const datosVoz = {
        nombre: voz.name,
        vapi_voiceId: voz.id,
        vapi_provider: "cartesia", // ¡Súper importante para que Vapi sepa qué motor usar!
        idioma_base: voz.language || "es", 
        locale: "es-MX", // Cartesia agrupa todo en 'es', forzamos el local para tu frontend
        acento: "neutral", 
        genero: "Masculina", // Puedes ajustar esto manual luego si Cartesia no lo expone en su JSON
        categoria: "professional",
        fecha_actualizacion: new Date(),
        preview_url: secureUrl 
      };

      const vozRef = await db.collection('catalogo_voces').doc(voz.id).get();

      if (vozRef.exists) {
        console.log(`🔄 Actualizando datos de la voz Cartesia: ${voz.name}...`);
        await db.collection('catalogo_voces').doc(voz.id).update(datosVoz);
      } else {
        console.log(`✅ Insertando nueva voz de Cartesia: ${voz.name}...`);
        await db.collection('catalogo_voces').doc(voz.id).set(datosVoz);
      }
    }

    // Limpieza de voces fantasma (Igual que en tu script de ElevenLabs)
    console.log("🧹 Buscando voces 'fantasma' de Cartesia en tu base de datos...");
    const snapshot = await db.collection('catalogo_voces').where('vapi_provider', '==', 'cartesia').get();

    for (const doc of snapshot.docs) {
      const dbVoiceId = doc.id;
      const dbVoiceName = doc.data().nombre;

      if (!cartesiaVoiceIds.includes(dbVoiceId)) {
        console.log(`🗑️ Detectada voz eliminada en Cartesia: ${dbVoiceName}. Borrando...`);
        
        try {
            const publicId = `Call_Center_previews/voces/cartesia_preview_${dbVoiceId}`;
            await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
        } catch(e) {
            console.log("No se pudo borrar de Cloudinary, omitiendo...");
        }

        await db.collection('catalogo_voces').doc(dbVoiceId).delete();
        console.log(`💥 ${dbVoiceName} eliminada por completo.`);
      }
    }

    console.log("🏁 ¡Todo listo! Tu catálogo de Cartesia está perfectamente sincronizado.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error en la sincronización:", error.response?.data || error.message);
    process.exit(1);
  }
}

syncCartesiaVoices();