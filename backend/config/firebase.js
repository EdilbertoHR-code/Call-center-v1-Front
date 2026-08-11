const admin = require('firebase-admin');
require('dotenv').config();

const initFirebase = () => {
  if (admin.apps.length > 0) {
    return admin.firestore();
  }

  if (process.env.K_SERVICE) {
    console.log("☁️ Modo Cloud Run: Iniciando Firebase.");
    admin.initializeApp({
      // ✨ En Cloud Run, es mejor leerlo de tus variables de entorno (.env)
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "TU_PROJECT_ID.appspot.com" 
    });
  } else {
    console.log("💻 Modo Local: Buscando serviceAccountKey.json.");
    try {
      const serviceAccount = require('../serviceAccountKey.json');
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
       storageBucket: `${serviceAccount.project_id}.firebasestorage.app`
      });
      console.log(`🔥 Credenciales y Storage cargados para: ${serviceAccount.project_id}`);
    } catch (error) {
      console.error("⚠️ ERROR CRÍTICO: No se encontró serviceAccountKey.json o el JSON es inválido.");
      process.exit(1); 
    }
  }

  const firestore = admin.firestore();
  
  firestore.settings({ 
    databaseId: '(default)',
    ignoreUndefinedProperties: true 
  });

  return firestore;
};

const db = initFirebase();

db.collection('_sistema_').doc('conexion_test').set({
  ultimo_arranque: new Date().toISOString(),
  estado: "ok"
})
.then(() => console.log("✅ Firestore: Conexión y escritura de prueba EXITOSA"))
.catch(err => {
  console.error("❌ Firestore: Fallo en prueba de escritura.");
  console.error("👉 Detalle del error:", err.message);
});

module.exports = { admin, db };


// const admin = require('firebase-admin');
// const path = require('path');
// require('dotenv').config();

// const initFirebase = () => {
//   if (admin.apps.length > 0) {
//     return admin.firestore();
//   }

//   console.log("🚀 Iniciando Firebase con serviceAccountKey.json...");
  
//   try {
//     // ✨ MAGIA ABSOLUTA: path.join calcula la ruta exacta basándose en dónde está la raíz de tu proyecto
//     // Esto funciona perfecto tanto en tu Windows local como en el servidor Linux de Google.
//     const rutaLlave = path.join(__dirname, '..', 'serviceAccountKey.json');
//     const serviceAccount = require(rutaLlave);
    
//     admin.initializeApp({
//       credential: admin.credential.cert(serviceAccount),
//       storageBucket: `${serviceAccount.project_id}.firebasestorage.app`
//     });
//     console.log(`🔥 Firebase conectado exitosamente a: ${serviceAccount.project_id}`);
//   } catch (error) {
//     console.error("⚠️ ERROR CRÍTICO: No se encontró serviceAccountKey.json o la ruta falló.");
//     console.error(error.message);
//     process.exit(1); 
//   }

//   const firestore = admin.firestore();
  
//   firestore.settings({ 
//     databaseId: '(default)',
//     ignoreUndefinedProperties: true 
//   });

//   return firestore;
// };

// const db = initFirebase();

// // Prueba de fuego
// db.collection('_sistema_').doc('conexion_test').set({
//   ultimo_arranque: new Date().toISOString(),
//   estado: "ok"
// })
// .then(() => console.log("✅ Firestore: Conexión y escritura de prueba EXITOSA"))
// .catch(err => {
//   console.error("❌ Firestore: Fallo en prueba de escritura.");
//   console.error("👉 Detalle del error:", err.message);
// });

// module.exports = { admin, db };