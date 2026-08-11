require('dotenv').config(); 
const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const admin = require('firebase-admin');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
});

if (!admin.apps.length) {
  const serviceAccount = require('../serviceAccountKey.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}
const db = admin.firestore();

async function syncVoices() {
  try {
    console.log("🚀 Consultando voces en ElevenLabs...");
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }
    });

    const voces = response.data.voices;
    console.log(`🔎 Se encontraron ${voces.length} voces aptas para CALL CENTER IA.`);

   
    const elevenLabsVoiceIds = voces.map(v => v.voice_id);

   
    for (const voz of voces) {
      if (!voz.preview_url) {
        console.log(`⚠️ Saltando ${voz.name} (sin audio de prueba).`);
        continue;
      }

      const datosVoz = {
        nombre: voz.name,
        vapi_voiceId: voz.voice_id,
        vapi_provider: "11labs", 
        idioma_base: voz.labels?.language || "multilingual", 
        locale: voz.labels?.locale || "global",  
        acento: voz.labels?.accent || "neutral", 
        genero: voz.labels?.gender || "unknown",
        categoria: voz.category,
        fecha_actualizacion: new Date()
      };

      const vozRef = await db.collection('catalogo_voces').doc(voz.voice_id).get();

      if (vozRef.exists) {
        console.log(`🔄 Actualizando datos de ${voz.name} (Agregando país y acento)...`);
        await db.collection('catalogo_voces').doc(voz.voice_id).update(datosVoz);
        continue; 
      }

      console.log(`📦 Descargando e insertando nueva voz: ${voz.name}...`);
      const uploadRes = await cloudinary.uploader.upload(voz.preview_url, {
        resource_type: "video", 
        public_id: `voces/preview_${voz.voice_id}`,
        folder: "Call_Center_previews",
        overwrite: true
      });

      datosVoz.preview_url = uploadRes.secure_url; 

      await db.collection('catalogo_voces').doc(voz.voice_id).set(datosVoz);
      console.log(`✅ ${voz.name} lista en base de datos.`);
    }

    
    console.log("🧹 Buscando voces 'fantasma' en tu base de datos...");
    
   
    const snapshot = await db.collection('catalogo_voces').where('vapi_provider', '==', '11labs').get();

    for (const doc of snapshot.docs) {
      const dbVoiceId = doc.id;
      const dbVoiceName = doc.data().nombre;

      
      if (!elevenLabsVoiceIds.includes(dbVoiceId)) {
        console.log(`🗑️ Detectada voz eliminada en ElevenLabs: ${dbVoiceName}. Borrando de tu sistema...`);
        
       
        const publicId = `Call_Center_previews/voces/preview_${dbVoiceId}`;
        await cloudinary.uploader.destroy(publicId, { resource_type: "video" });

       
        await db.collection('catalogo_voces').doc(dbVoiceId).delete();
        
        console.log(`💥 ${dbVoiceName} eliminada por completo de Firestore y Cloudinary.`);
      }
    }

    console.log("🏁 ¡Todo listo! Tu catálogo está perfectamente sincronizado y limpio.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.response?.data || error.message);
    process.exit(1);
  }
}

syncVoices();