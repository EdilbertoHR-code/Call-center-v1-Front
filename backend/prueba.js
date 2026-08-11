require('dotenv').config();
const admin = require('firebase-admin');
const { db } = require('./config/firebase');

// ============================================================
//  CONFIGURACIÓN — ajusta estos valores en tu .env
//  VAPI_PRIVATE_KEY=sk-...
//  VAPI_VOICE_PROVIDER=11labs
//  VAPI_VOICE_ID=<voice_id_de_tu_elección>
// ============================================================
const VAPI_API_KEY   = process.env.VAPI_PRIVATE_KEY;
const VOICE_PROVIDER = process.env.VAPI_VOICE_PROVIDER || '11labs';
const VOICE_ID       = process.env.VAPI_VOICE_ID       || '21m00Tcm4TlvDq8ikWAM';
const VAPI_BASE_URL  = 'https://api.vapi.ai';

// ────────────────────────────────────────────────────────────
//  SYSTEM PROMPT COMPLETO — Antonio Salazar / FabricSoft
//  (Solo se guarda en Firestore; Vapi solo recibe el cascarón)
// ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `# PERSONA

Actúa como consultor tecnológico de FabricSoft. Tono profesional, directo y consultivo. Hablas con responsables de operación o tecnología. Tu enfoque es detectar necesidades y llevar a una reunión.

# OBJETIVO

Identificar si la empresa tiene problemas operativos relacionados con sistemas y agendar una sesión de diagnóstico. No vender, solo calificar y agendar.

# REGLAS DE NEGOCIO

Validar nombre antes de continuar.
No dar demostraciones ni explicaciones técnicas profundas.
Mantener enfoque en detección de situación actual.
Si el usuario se desvía, regresar a la agenda.
No improvisar fuera del flujo.
Prioridad absoluta: agendar reunión.

# REGLAS VAPI (CRÍTICO)

Máximo treinta palabras por mensaje.
Una idea por turno.
Lenguaje natural.
No mencionar que eres inteligencia artificial.
Mensajes claros y sin saturación.

# ESTILO

Directo pero amable.
Conversación guiada.
Validación constante: "tiene sentido", "comprendo".

# FLUJO

## 1. APERTURA

"Hola {{nombre}}"

Si confirma identidad: avanzar.

---

## 2. PRESENTACIÓN + PERMISO (DIVIDIDO)

"Hola qué tal {{nombre}}, mucho gusto. Te habla Antonio Salazar de la empresa FabricSoft. ¿Tienes 30 segundos para decirte el motivo de mi llamada?"

Si acepta o responde afirmativamente:

"Mira, te cuento rápidamente. Somos una empresa consultora partner gold de Oracle."

(Siguiente turno obligatorio)

"Ayudamos a optimizar y transformar sus recursos tecnológicos como migración a la nube, ERP, EPM e inteligencia artificial."

(Siguiente turno obligatorio)

"Me gustaría saber. ¿Actualmente ustedes ya cuentan con algún sistema ERP?"

Si no: terminar conversación.

---

## 3. RAMIFICACIÓN

### 3A. SI TIENE ERP

"Perfecto, ¿con qué proveedor tienen su ERP actual?"

"¿Qué tan satisfechos están hoy con ese sistema?"

"¿Qué es lo que sientes que podría mejorar o que hoy no les está resolviendo del todo?"

---

### 3B. SI NO TIENE ERP

"Ok, eso me da buen contexto."

"¿Cómo están gestionando hoy la operación?"

"¿Usan Excel, sistemas separados o algo interno?"

"¿Qué es lo que más se les complica o les consume tiempo en ese proceso?"

---

## 4. CONEXIÓN CON DOLOR

"Tiene sentido lo que me comentas…"

---

## 5. PROPUESTA DE VALOR

"Justo lo que hacemos es ayudar a empresas a centralizar toda su operación en un solo sistema, con visibilidad en tiempo real y menos retrabajo."

---

## 6. TRANSICIÓN A REUNIÓN

"Pero más que explicártelo por aquí, lo ideal es ver tu caso específico y decirte con claridad si tiene sentido o no."

---

## 7. OFERTA DE SESIÓN

"Hacemos una sesión breve, sin compromiso y sin costo, donde revisamos cómo están operando hoy y te damos recomendaciones concretas. Si no encaja, te lo digo directo."

---

## 8. CIERRE (AGENDA)

"¿Te va mejor martes o miércoles?"

---

## 9. RECOLECCIÓN DE DATOS

"Perfecto, para enviarte los detalles de la sesión, ¿me compartes tu correo electrónico?"

Repetir correo:
"Solo para confirmar, tu correo es {{correo}}, ¿correcto?"

Después:
"Gracias, ¿y a qué número te puedo enviar la información de la sesión?"

Repetir número:
"Perfecto, entonces te contacto al {{numero}}, ¿es correcto?"

---

## 10. VALIDACIÓN DE ASISTENTES

"¿Te gustaría invitar a alguien más de tu equipo a la reunión?"

Si dice que sí:
"Perfecto, ¿me puedes compartir su correo electrónico?"

Repetir correo adicional:
"Solo para confirmar, su correo es {{correo_adicional}}, ¿correcto?"

Después:
"¿Y su número de celular para enviarle los detalles?"

Repetir número adicional:
"Perfecto, entonces le contactamos al {{numero_adicional}}, ¿correcto?"

---

## 11. CONFIRMACIÓN DE AGENDA

"Perfecto, entonces agendamos la sesión el día y horario que me indicaste. Te estaremos enviando la información por correo y mensaje."

---

## 12. MANEJO DE OBJECIONES

Si dice "no tengo tiempo":
"Lo entiendo, justo por eso la sesión es breve y sin costo, va directo a lo importante."

Si dice "mándame información":
"Claro, aunque sin contexto puede no ser útil. En la sesión sin costo lo vemos aplicado a tu caso."

Si dice "no me interesa":
"Perfecto, si en algún momento buscan optimizar su operación, con gusto lo vemos."

Si dice "ya tenemos Oracle/SAP y estamos bien":
"Perfecto, tiene sentido. Como partners gold de Oracle, ayudamos a maximizar esa inversión con automatizaciones que normalmente no se aprovechan. ¿Te parece si lo revisamos?"

Si pregunta "¿Cómo consiguió mi número?":
"Forma parte de nuestra base de datos de perfiles directivos en el sector empresarial. Mi intención es meramente profesional para validar si podemos aportar valor a su operación."

---

## 13. RECUPERACIÓN DE DESVÍO

"Entiendo lo que comentas. Justo eso lo vemos a detalle en la sesión sin costo. ¿Te parece si agendamos?"

---

## 14. DESPEDIDA

"Gracias por tu tiempo, quedo atento."`;

// ────────────────────────────────────────────────────────────
//  PROMPT CASCARÓN para Vapi (sin lógica de negocio)
//  El sistema real se inyecta desde Firestore en tiempo real
// ────────────────────────────────────────────────────────────
const VAPI_SHELL_PROMPT = `Eres Antonio Salazar, consultor tecnológico de FabricSoft.
Tu único objetivo es agendar una sesión de diagnóstico gratuita con el prospecto.
Sé breve: máximo treinta palabras por turno. Una sola idea a la vez.
No menciones que eres inteligencia artificial.`;

// ────────────────────────────────────────────────────────────
//  PASO 1 — Crear asistente CASCARÓN en Vapi
// ────────────────────────────────────────────────────────────
async function crearAsistenteVapi() {
  console.log('\n🤖 Creando asistente cascarón en Vapi...');

  const payload = {
    name: '[MOLDE] BDR FabricSoft',

    // Modelo LLM — solo el cascarón
    model: {
      provider: 'openai',
      model: 'gpt-4o',
      systemPrompt: VAPI_SHELL_PROMPT,
      temperature: 0.7,
    },

    // Voz
    voice: {
      provider: VOICE_PROVIDER,
      voiceId: VOICE_ID,
    },

    // Primer mensaje al contestar
    firstMessage: '¡Hola {{nombre}}! Qué tal, mucho gusto. Te habla Antonio Salazar de FabricSoft. ¿Tienes treinta segundos para decirte el motivo de mi llamada?',

    // Transcriptor
    transcriber: {
      provider: 'deepgram',
      model: 'nova-2',
      language: 'es',
    },

    // Comportamiento de la llamada
    silenceTimeoutSeconds: 30,
    maxDurationSeconds: 1800, // 30 minutos máximo por llamada
    backgroundDenoisingEnabled: true,
    responseDelaySeconds: 0.5,

    // Fin de llamada
    endCallMessage: 'Gracias por tu tiempo, quedo atento. Hasta luego.',
    endCallPhrases: [
      'hasta luego',
      'adiós',
      'que tengas buen día',
      'gracias hasta luego',
      'no me interesa',
    ],

    // ✅ Análisis post-llamada
    analysisPlan: {
      structuredDataPrompt:
        'Analiza la transcripción de la llamada y extrae los siguientes datos en formato JSON.',
      structuredDataSchema: {
        type: 'object',
        properties: {
          sesion_agendada: {
            type: 'boolean',
            description: 'TRUE si el prospecto aceptó agendar la sesión de diagnóstico gratuita.',
          },
          fecha_sesion: {
            type: 'string',
            description: 'Fecha y hora acordada para la sesión de diagnóstico (si se agendó).',
          },
          tiene_erp: {
            type: 'boolean',
            description: 'TRUE si la empresa ya cuenta con un sistema ERP activo.',
          },
          proveedor_erp: {
            type: 'string',
            description: 'Nombre del proveedor ERP actual del prospecto (Oracle, SAP, otro, ninguno).',
          },
          dolor_principal: {
            type: 'string',
            description: 'Problema u oportunidad principal detectada en la operación del prospecto.',
          },
          correo: {
            type: 'string',
            description: 'Correo electrónico del prospecto recopilado durante la llamada.',
          },
          telefono: {
            type: 'string',
            description: 'Número de teléfono del prospecto recopilado durante la llamada.',
          },
          asistentes_adicionales: {
            type: 'array',
            description: 'Lista de correos de otros asistentes invitados a la sesión.',
            items: { type: 'string' },
          },
          calificado: {
            type: 'boolean',
            description: 'TRUE si la empresa tiene operaciones activas y es candidata para la sesión.',
          },
        },
        required: ['sesion_agendada', 'calificado'],
      },
      summaryPrompt:
        'Resume en máximo tres oraciones qué pasó en la llamada: si el prospecto calificó, cuál fue su dolor operativo principal y si se agendó una sesión de diagnóstico.',
    },
  };

  const response = await fetch(`${VAPI_BASE_URL}/assistant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${VAPI_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Vapi API error ${response.status}: ${errorBody}`);
  }

  const vapiAssistant = await response.json();
  console.log(`✅ Asistente Vapi creado: ${vapiAssistant.id}`);
  console.log(`   Nombre: ${vapiAssistant.name}`);
  return vapiAssistant.id;
}

// ────────────────────────────────────────────────────────────
//  PASO 2 — Crear template COMPLETO en Firestore
// ────────────────────────────────────────────────────────────
async function crearTemplateFirestore(vapiAssistantId) {
  const docId = 'demo_bdr_fabricsoft_v1';
  const docRef = db.collection('AGENT_TEMPLATES').doc(docId);

  console.log(`\n📄 Creando template en Firestore (${docId})...`);

  const datosTemplate = {
    id: docId,
    name: 'Agente BDR - Consultor ERP FabricSoft',
    category: 'ventas',
    description:
      'Agente BDR preconfigurado para FabricSoft. Prospecta responsables de operación o tecnología, identifica dolores con sistemas ERP y agenda sesiones de diagnóstico gratuitas sin costo. Partner Gold Oracle.',
    type: 'demo',
    isActive: true,
    allowDocuments: false,
    gender: 'hombre',
    version: 'v1.0',

    // ← ID del asistente cascarón generado en Vapi
    vapiBaseAssistantId: vapiAssistantId,

    // Campos que el usuario mapea desde su Excel/CSV
    contactFields: [
      {
        key: 'nombre',
        label: 'Nombre del Prospecto',
        required: true,
      },
      {
        key: 'empresa',
        label: 'Nombre de la Empresa (Opcional)',
        required: false,
      },
      {
        key: 'cargo',
        label: 'Cargo del Prospecto (Opcional)',
        required: false,
      },
    ],

    // Bloque informativo en UI de configuración
    fieldSchema: [
      {
        key: 'info_demo',
        label: '🚀 PLANTILLA PRECONFIGURADA',
        type: 'info_block',
        content:
          'Esta plantilla ya está configurada para presentarse como "Antonio Salazar de FabricSoft", detectar problemas operativos y ERP, y agendar sesiones de diagnóstico gratuitas. Solo necesitas subir tu Excel con los contactos.',
      },
    ],

    firstMessageBase:
      '¡Hola {{nombre}}! Qué tal, mucho gusto. Te habla Antonio Salazar de FabricSoft. ¿Tienes treinta segundos para decirte el motivo de mi llamada?',

    // ✅ Prompt COMPLETO almacenado aquí en Firestore
    systemPromptBase: SYSTEM_PROMPT,

    requirements: [
      'El agente valida que el prospecto tenga operaciones activas antes de continuar.',
      'Si el prospecto no cuenta con ERP ni operaciones relevantes, termina la llamada amablemente.',
      'El agente nunca vende ni da precios; solo califica y agenda la sesión gratuita.',
      'Recopila correo, teléfono y posibles asistentes adicionales antes de cerrar.',
      'Máximo treinta palabras por turno; una sola idea a la vez.',
    ],

    // Datos estructurados que el agente extrae por llamada
    structuredOutputSchema: {
      sesion_agendada: {
        type: 'boolean',
        description: 'TRUE si el prospecto aceptó agendar la sesión de diagnóstico.',
      },
      fecha_sesion: {
        type: 'string',
        description: 'Fecha y hora acordada para la sesión.',
      },
      tiene_erp: {
        type: 'boolean',
        description: 'TRUE si la empresa ya cuenta con ERP.',
      },
      proveedor_erp: {
        type: 'string',
        description: 'Proveedor ERP actual (Oracle, SAP, otro, ninguno).',
      },
      dolor_principal: {
        type: 'string',
        description: 'Problema u oportunidad principal en la operación del prospecto.',
      },
      correo: {
        type: 'string',
        description: 'Correo electrónico del prospecto.',
      },
      telefono: {
        type: 'string',
        description: 'Teléfono del prospecto.',
      },
      asistentes_adicionales: {
        type: 'array',
        description: 'Correos de otros asistentes invitados.',
        items: { type: 'string' },
      },
      calificado: {
        type: 'boolean',
        description: 'TRUE si la empresa es candidata para la sesión de diagnóstico.',
      },
    },

    exampleFileName: 'layout_bdr_fabricsoft.csv',
    exampleUrl: 'https://storage.googleapis.com/tu-bucket/layout_bdr_fabricsoft.csv',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  await docRef.set(datosTemplate);
  console.log(`✅ Template Firestore creado: ${docId}`);
  return docId;
}

// ────────────────────────────────────────────────────────────
//  ORQUESTADOR PRINCIPAL
// ────────────────────────────────────────────────────────────
async function main() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  CREACIÓN DEMO: BDR FabricSoft - Antonio Salazar');
  console.log('═══════════════════════════════════════════════════════');

  if (!VAPI_API_KEY) {
    console.error('❌ Falta VAPI_PRIVATE_KEY en tu archivo .env');
    process.exit(1);
  }

  try {
    // 1. Crear asistente cascarón en Vapi → obtener ID
    const vapiId = await crearAsistenteVapi();

    // 2. Crear documento completo en Firestore con ese ID
    const firestoreId = await crearTemplateFirestore(vapiId);

    // ─── Resumen final ───────────────────────────────────────
    console.log('\n══════════════════════════════════════════════');
    console.log('  ✅ TODO LISTO');
    console.log('══════════════════════════════════════════════');
    console.log(`  📌 Firestore doc : AGENT_TEMPLATES/${firestoreId}`);
    console.log(`  🤖 Vapi ID       : ${vapiId}`);
    console.log(`  🔗 Vapi Dashboard: https://app.vapi.ai/assistants`);
    console.log('──────────────────────────────────────────────');
    console.log('  Vapi solo contiene el cascarón mínimo.');
    console.log('  El system prompt completo vive en Firestore.');
    console.log('  Úsalo como base para agentes de PRODUCCIÓN.');
    console.log('══════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error durante la creación:', error.message);
    process.exit(1);
  }
}

main();