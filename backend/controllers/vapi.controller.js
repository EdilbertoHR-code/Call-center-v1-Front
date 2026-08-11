const { db } = require('../config/firebase');
const axios = require('axios');

let cachedVapiVoices = null;
let lastFetchTime = 0;
const CACHE_TTL = 24 * 60 * 60 * 1000;

const openAiPreviews = {
  "alloy": "https://cdn.openai.com/api/audio/tts/alloy.wav",
  "echo": "https://cdn.openai.com/api/audio/tts/echo.wav",
  "fable": "https://cdn.openai.com/api/audio/tts/fable.wav",
  "onyx": "https://cdn.openai.com/api/audio/tts/onyx.wav",
  "nova": "https://cdn.openai.com/api/audio/tts/nova.wav",
  "shimmer": "https://cdn.openai.com/api/audio/tts/shimmer.wav"
};



exports.getVoces = async (req, res) => {
  try {
    // Si el frontend no manda locale, asumimos es-mx por defecto
    const requestedLocale = (req.query.locale || 'es-mx').toLowerCase();
    const snapshot = await db.collection('catalogo_voces').get();
    let firebaseVoices = [];

    if (!snapshot.empty) {
      snapshot.forEach(doc => {
        const data = doc.data();
        
        const voiceId = data.vapi_voiceId || data.id || doc.id;
        if (!voiceId) return; 

        // 1. LEEMOS LOS CAMPOS EXACTOS DE TU BASE DE DATOS
        const idioma = String(data.idioma || '').toLowerCase().trim();
        const idiomaBase = String(data.idioma_base || '').toLowerCase().trim();
        const localeDb = String(data.locale || '').toLowerCase().trim();
        
        // ✨ EL FILTRO MAESTRO (A PRUEBA DE "ARG-EN-TINA") ✨
        // Validamos que sea ESPAÑOL REAL
        const esEspanol = idioma === 'es' || idiomaBase === 'es' || localeDb.startsWith('es');
        
        // Identificamos la basura (Inglés o Globales)
        const esIngles = idioma === 'en' || idiomaBase === 'en' || localeDb.startsWith('en');
        const esGlobal = localeDb === 'global' || localeDb === 'multi';

        // 🚫 Si NO es español, o si es inglés/global -> LO MATAMOS AQUÍ MISMO
        if (!esEspanol || esIngles || esGlobal) {
           return; 
        }

        const preview = data.preview_url || data.previewUrl || "";

        // 2. GÉNERO
        const generoDb = String(data.genero || data.type || data.gender || '').toLowerCase().trim();
        const esHombre = ['male', 'masculino', 'hombre', 'masc', 'm'].includes(generoDb);
        const typeValue = esHombre ? 'Masculina' : 'Femenina';

        // 3. LIMPIAR EL NOMBRE
        let rawName = String(data.nombre || data.name || "Voz IA").trim();
        let nombreLimpio = rawName.charAt(0).toUpperCase() + rawName.slice(1);

        firebaseVoices.push({
          id: voiceId,
          name: nombreLimpio,
          vapiProvider: data.vapi_provider || data.vapiProvider || "11labs", 
          previewUrl: preview,
          lang: 'ES', // Ya validamos que es 100% español (ya sea MX, AR, PE, etc)
          type: typeValue,
          mood: data.acento || data.categoria || 'Natural',
          locale: localeDb,
          idioma_base: 'es'
        });
      });
    }

    // ✨ ORDENAMIENTO (MÉXICO PRIMERO, LUEGO ARGENTINA/PERÚ/RESTO) ✨
    firebaseVoices.sort((a, b) => {
      // 1. Ponemos hasta arriba las que coincidan con la LADA/País del cliente (ej. es-mx)
      if (a.locale === requestedLocale && b.locale !== requestedLocale) return -1;
      if (a.locale !== requestedLocale && b.locale === requestedLocale) return 1;

      // 2. Las demás voces en español (como Tomas de Argentina) van después, ordenadas alfabéticamente
      return a.name.localeCompare(b.name);
    });

    res.status(200).json(firebaseVoices);

  } catch (error) {
    console.error("❌ Error en getVoces:", error);
    res.status(500).json({ error: "Error al cargar el catálogo de voces" });
  }
};



let cachedVoices = null;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const CARTESIA_VOICES = [
  // 🇲🇽 México
  { id: '15d0c2e2-8d29-44c3-be23-d585d5f154a1', name: 'Pedro',    type: 'Masculina', locale: 'es-MX' },
  { id: '5c5ad5e7-1020-476b-8b91-fdcbe9cc313c', name: 'Daniela',  type: 'Femenina',  locale: 'es-MX' },
  { id: '7b001dff-b8b2-4da7-92e4-5c794798effa', name: 'Jorge',    type: 'Masculina', locale: 'es-MX' },
  { id: 'bef2ba57-5c10-433b-b215-3bef35110a81', name: 'Camila',   type: 'Femenina',  locale: 'es-MX' },
  { id: '7c1ecd2d-1c83-4d5d-a25c-b3820a274a2e', name: 'Jerónimo', type: 'Masculina', locale: 'es-MX' },
  { id: 'ccfea4bf-b3f4-421e-87ed-dd05dae01431', name: 'Alondra',  type: 'Femenina',  locale: 'es-MX' },
  { id: 'c68a8bd0-f99e-4e7f-915d-a097da6d024c', name: 'Juanita',  type: 'Femenina',  locale: 'es-MX' },
  { id: 'b0689631-eee7-4a6c-bb86-195f1d267c2e', name: 'Emilio',   type: 'Masculina', locale: 'es-MX' },
  { id: 'ae823354-f9be-4aef-8543-f569644136b4', name: 'Mariana',  type: 'Femenina',  locale: 'es-MX' },
  { id: '02aeee94-c02b-456e-be7a-659672acf82d', name: 'Benito',   type: 'Masculina', locale: 'es-MX' },
  // 🇪🇸 España
  { id: '846fa30b-6e1a-49b9-b7df-6be47092a09a', name: 'Pablo',    type: 'Masculina', locale: 'es-ES' },
  { id: 'c0c374aa-09be-42d9-9828-4d2d7df86962', name: 'Isabel',   type: 'Femenina',  locale: 'es-ES' },
  { id: 'cefcb124-080b-4655-b31f-932f3ee743de', name: 'Elena',    type: 'Femenina',  locale: 'es-ES' },
  { id: 'b042270c-d46f-4d4f-8fb0-7dd7c5fe5615', name: 'Héctor',   type: 'Masculina', locale: 'es-ES' },
  { id: 'd4db5fb9-f44b-4bd1-85fa-192e0f0d75f9', name: 'Paloma',   type: 'Femenina',  locale: 'es-ES' },
];

const ELEVENLABS_VOICES = [
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni',  type: 'Masculina', locale: 'global' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella',   type: 'Femenina',  locale: 'global' },
  { id: 'MF3mGyEYCl7XYWbV9V6O', name: 'Elli',    type: 'Femenina',  locale: 'global' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh',    type: 'Masculina', locale: 'global' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam',    type: 'Masculina', locale: 'global' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel',  type: 'Masculina', locale: 'global' },
  { id: 'piTKgcLEGmPE4e6mEKli', name: 'Nicole',  type: 'Femenina',  locale: 'global' },
];


exports.getVocesDem = async (req, res) => {
  try {
    const snapshot = await db.collection('catalogo_voces').get();
    
    let hombres = [];
    let mujeres = [];

    const VOCES_HOMBRE_PERMITIDAS = [
      "htFfPSZGJwjBv1CL0aMD", 
      "2695b6b5-5543-4be1-96d9-3967fb5e7fec"
    ]; 

    snapshot.forEach(doc => {
      const data = doc.data();
      const idVoz = data.vapi_voiceId || data.id || doc.id; // Sacamos el ID primero

      const idioma = (data.idioma_base || data.locale || data.lang || 'es').toLowerCase();
      if (!idioma.includes('es')) return; 

      const preview = data.preview_url || data.previewUrl || "";
      const esHombrePermitido = VOCES_HOMBRE_PERMITIDAS.includes(idVoz);
      if (!preview || preview.trim() === "") {
        if (!esHombrePermitido) {
           return; 
        }
      }

      let providerRaw = (data.vapi_provider || data.vapiProvider || '11labs').toLowerCase().trim();
      let providerSeguro = '11labs'; 

      if (providerRaw.includes('openai')) providerSeguro = 'openai';
      else if (providerRaw.includes('cartesia')) providerSeguro = 'cartesia';
      else if (providerRaw.includes('11labs') || providerRaw.includes('eleven')) providerSeguro = '11labs';
      else if (providerRaw.includes('vapi')) providerSeguro = 'vapi';

      const generoRaw = (data.genero || data.type || 'male').toLowerCase();
      const esMujer = generoRaw.includes('fe') || generoRaw.includes('mu'); 
      const genderTag = esMujer ? 'mujer' : 'hombre';

      const vozFiltrada = {
        id: idVoz,
        name: (data.nombre || data.name || "Sin Nombre").trim(),
        vapiProvider: providerSeguro, 
        previewUrl: preview, // Pasará vacío, pero no importa
        gender: genderTag
      };

      if (genderTag === 'mujer' && mujeres.length < 5) {
        mujeres.push(vozFiltrada);
      } else if (
        genderTag === 'hombre' &&
        esHombrePermitido &&
        hombres.length < 5
      ) {
        hombres.push(vozFiltrada);
      }
    });

    const vocesFinales = [...mujeres, ...hombres];
    vocesFinales.sort((a, b) => a.name.localeCompare(b.name));

    res.status(200).json(vocesFinales);
    console.log("Voces a mostrar de vapi ", vocesFinales)

  } catch (error) {
    console.error('❌ Error en getVocesDem:', error);
    res.status(500).json({ error: "Error al cargar el catálogo de voces" });
  }
};