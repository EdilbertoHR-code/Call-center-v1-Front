require('dotenv').config();
const axios = require('axios');
const admin = require('firebase-admin');
const cloudinary = require('cloudinary').v2;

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


const deepgramVoices = [
  { id: "aura-asteria-en", nombre: "Asteria - Femenina (US)", genero: "female", locale: "en-US" },
  { id: "aura-luna-en", nombre: "Luna - Femenina (US)", genero: "female", locale: "en-US" },
  { id: "aura-stella-en", nombre: "Stella - Femenina (US)", genero: "female", locale: "en-US" },
  { id: "aura-athena-en", nombre: "Athena - Femenina (UK)", genero: "female", locale: "en-GB" },
  { id: "aura-hera-en", nombre: "Hera - Femenina (US)", genero: "female", locale: "en-US" },
  { id: "aura-orion-en", nombre: "Orion - Masculino (US)", genero: "male", locale: "en-US" },
  { id: "aura-arcas-en", nombre: "Arcas - Masculino (US)", genero: "male", locale: "en-US" },
  { id: "aura-perseus-en", nombre: "Perseus - Masculino (US)", genero: "male", locale: "en-US" },
  { id: "aura-angus-en", nombre: "Angus - Masculino (Irlanda)", genero: "male", locale: "en-IE" },
  { id: "aura-orpheus-en", nombre: "Orpheus - Masculino (US)", genero: "male", locale: "en-US" },
  { id: "aura-helios-en", nombre: "Helios - Masculino (UK)", genero: "male", locale: "en-GB" },
  { id: "aura-zeus-en", nombre: "Zeus - Masculino (US)", genero: "male", locale: "en-US" }
];

async function syncDeepgramVoices() {
  try {
    console.log("🚀 Inyectando voces de Deepgram Aura y generando audios...");

    for (const voz of deepgramVoices) {
      console.log(`📦 Procesando: ${voz.nombre}...`);
      const docId = `dg_${voz.id}`;
      const vozRef = await db.collection('catalogo_voces').doc(docId).get();

      const datosVoz = {
        nombre: voz.nombre,
        vapi_voiceId: voz.id,         
        vapi_provider: "deepgram",  
        idioma_base: "en", 
        locale: voz.locale,            
        acento: "native",
        genero: voz.genero,
        categoria: "deepgram_aura",
        fecha_actualizacion: new Date()
      };

      if (vozRef.exists) {
        console.log(`🔄 Actualizando datos de ${voz.nombre} (Saltando Cloudinary)...`);
        await db.collection('catalogo_voces').doc(docId).update(datosVoz);
        continue;
      }

      console.log(`🎙️ Generando audio en vivo con la API de Deepgram para ${voz.nombre}...`);
    
      const textoPrueba = `Hi, I am ${voz.nombre.split(' -')[0]}, a Deepgram voice powered by C. I am ready for your next call.`;
      
      const dgResponse = await axios.post(
        `https://api.deepgram.com/v1/speak?model=${voz.id}`,
        { text: textoPrueba },
        {
          headers: {
            'Authorization': `Token ${process.env.DEEPGRAM_API_KEY}`,
            'Content-Type': 'application/json'
          },
          responseType: 'arraybuffer'
        }
      );

      console.log(`☁️ Subiendo el audio generado a Cloudinary...`);
 
      const audioBase64 = Buffer.from(dgResponse.data).toString('base64');
      const dataUri = `data:audio/mp3;base64,${audioBase64}`;

      const uploadRes = await cloudinary.uploader.upload(dataUri, {
        resource_type: "video", 
        public_id: `voces/preview_${docId}`,
        folder: "Call_Center_previews",
        overwrite: true
      });

      datosVoz.preview_url = uploadRes.secure_url;

      await db.collection('catalogo_voces').doc(docId).set(datosVoz);
      console.log(`✅ ${voz.nombre} lista en tu base de datos.`);
    }

    console.log("🏁 ¡Todo listo! Tienes 12 voces hiper-rápidas en Inglés para AgentFlow.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error al inyectar voces:", error.response?.data || error.message);
    process.exit(1);
  }
}

syncDeepgramVoices();