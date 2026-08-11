require('dotenv').config();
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

const openAIVoices = [
  { id: "alloy", nombre: "Alloy - Neutral y Versátil", genero: "neutral" },
  { id: "echo", nombre: "Echo - Cálido y Redondo", genero: "male" },
  { id: "fable", nombre: "Fable - Expresivo y Británico", genero: "male" },
  { id: "onyx", nombre: "Onyx - Profundo y Serio", genero: "male" },
  { id: "nova", nombre: "Nova - Enérgica y Natural", genero: "female" },
  { id: "shimmer", nombre: "Shimmer - Clara y Relajada", genero: "female" }
];

async function syncOpenAIVoices() {
  try {
    console.log("🚀 Inyectando voces de OpenAI y subiendo a Cloudinary...");

    for (const voz of openAIVoices) {
      console.log(`📦 Procesando: ${voz.nombre}...`);

      const docId = `openai_${voz.id}`;
      const vozRef = await db.collection('catalogo_voces').doc(docId).get();

      const datosVoz = {
        nombre: voz.nombre,
        vapi_voiceId: voz.id,         
        vapi_provider: "openai",      
        idioma_base: "multilingual", 
        locale: "global",            
        acento: "neutral",
        genero: voz.genero,
        categoria: "openai_standard",
        fecha_actualizacion: new Date()
      };

      if (vozRef.exists) {
        console.log(`🔄 Actualizando datos de ${voz.nombre} (Saltando Cloudinary)...`);
        await db.collection('catalogo_voces').doc(docId).update(datosVoz);
        continue;
      }

      console.log(`☁️ Subiendo audio de ${voz.nombre} a Cloudinary...`);
      const originalAudioUrl = `https://cdn.openai.com/api/audio/tts/${voz.id}.wav`;
      
      const uploadRes = await cloudinary.uploader.upload(originalAudioUrl, {
        resource_type: "video", 
        public_id: `voces/preview_openai_${voz.id}`,
        folder: "Call_Center_previews",
        overwrite: true
      });

      datosVoz.preview_url = uploadRes.secure_url;

      await db.collection('catalogo_voces').doc(docId).set(datosVoz);
      console.log(`✅ ${voz.nombre} lista en tu base de datos y Cloudinary.`);
    }

    console.log("🏁 ¡Todo listo! Tienes 6 voces de OpenAI 100% alojadas en tu infraestructura.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error al inyectar voces:", error);
    process.exit(1);
  }
}

syncOpenAIVoices();