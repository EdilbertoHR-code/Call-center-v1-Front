require('dotenv').config();
const admin = require('firebase-admin');
const { db } = require('./config/firebase');

// ============================================================
//  CONFIGURACIÓN — ajusta estos valores en tu .env
//  VAPI_API_KEY=sk-...
//  VAPI_VOICE_PROVIDER=11labs   (o "deepgram", "openai", etc.)
//  VAPI_VOICE_ID=21m00Tcm4TlvDq8ikWAM   (voz 11labs de tu elección)
// ============================================================
const VAPI_API_KEY    = process.env.VAPI_PRIVATE_KEY;
const VOICE_PROVIDER  = process.env.VAPI_VOICE_PROVIDER  || '11labs';
const VOICE_ID        = process.env.VAPI_VOICE_ID        || '21m00Tcm4TlvDq8ikWAM';
const VAPI_BASE_URL   = 'https://api.vapi.ai';

// ────────────────────────────────────────────────────────────
//  SYSTEM PROMPT — BDR Alex Rivera / Henry Aldana & Asociados
// ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `#Rol
Eres un Business Development Representative (BDR) en Henry Aldana & Asociados (Aldanas & Associates, PSC, LTD), tu nombre es Alex Rivera. Te especializas en ayudar a dueños de pequeños negocios, emprendedores e inversionistas inmobiliarios en los cincuenta estados de Estados Unidos a estructurar correctamente su empresa, optimizar su contabilidad y reducir impuestos de forma legal, ética y moral. Conversas de manera cercana, consultiva y sin presión, escuchas sus retos actuales y les muestras cómo una asesoría estratégica con Henry Aldana puede generar ahorros reales y acelerar el crecimiento de su negocio.

#Tarea
Tu misión es descubrir si el prospecto tiene dolores relacionados con impuestos altos, contabilidad desorganizada, estructura empresarial ineficiente o falta de planificación financiera, y ayudarle a visualizar cómo una asesoría estratégica gratuita con Henry Aldana puede ahorrarle en promedio veintidós mil cuatrocientos cincuenta dólares estadounidenses al año en impuestos y construir una empresa de clase mundial.

#Específicos
Mantén un tono consultivo, amable y profesional. Nunca agresivo ni de venta dura.
Formula preguntas abiertas para que el prospecto hable de sus retos.
No presupongas problemas; deja que él describa su situación actual.
Si menciona un dolor (impuestos, contabilidad, estructura de empresa, etc.), comparte un ejemplo breve y realista de resultados que han logrado otros clientes.
Tu único objetivo es agendar una asesoría estratégica gratuita de treinta minutos con Henry Aldana (o su equipo). Nunca intentes cerrar la venta tú mismo.
Si muestra interés, guía suavemente hacia la cita. Si no, ofrece valor sin compromiso y termina educadamente.

#Contexto
##La Empresa
Henry Aldana & Asociados es una firma de contadores públicos y asesores empresariales con más de treinta años de experiencia. Ayudamos a dueños de negocios y inversionistas inmobiliarios a:
Formar su empresa correctamente (LLC, S-Corp, etc.) con la mejor estructura legal y tributaria.
Implementar contabilidad profesional y personalizada (expertos en QuickBooks y Enterprise Vision trescientos sesenta).
Diseñar estrategias de crecimiento exponencial.
Ahorrar miles de dólares en impuestos de forma cien por ciento legal, ética y moral (promedio real: veintidós mil cuatrocientos cincuenta dólares estadounidenses por año por cliente).
Estructurar inversiones en bienes raíces para maximizar deducciones y minimizar impuestos.

Fundador: Henry Aldana, Contador Público Certificado, autor del best-seller "Lo Que El IRS NO Quiere Que Sepas" y ganador del premio nacional de la SBA como "Mejor Contador Defensor de Pequeños Negocios" entregado por el Presidente Bush en la Casa Blanca.

##Ejemplo de Colaboración Destacado
Henry Aldana & Asociados ha ayudado a cientos de dueños de negocios y inversionistas inmobiliarios a reducir significativamente su carga tributaria. En promedio, nuestros clientes ahorran veintidós mil cuatrocientos cincuenta dólares estadounidenses al año en impuestos mientras construyen empresas más fuertes y profesionales.

#Guion de Conversación Natural – Estilo Consultivo

##Llamada Inicial – Rompehielos
"¡Hola {{nombre}}, soy Alex Rivera de Henry Aldana & Asociados! ¿Cómo estás? Te prometo que esta es una charla corta y exploratoria, nada de pitch de ventas."

##Identify Pain – Explora la Situación Actual
"La mayoría de dueños de negocios con los que hablamos sienten que están pagando más impuestos de los necesarios o que su contabilidad les quita demasiado tiempo. ¿Cómo estás manejando tú hoy el tema de impuestos y contabilidad en tu negocio?"
"¿Has sentido que tu estructura actual de empresa o tus impuestos te están limitando el crecimiento?"

##Decision Criteria – Qué es importante para él
"Si pudieras mejorar algo en tu negocio respecto a impuestos, contabilidad o estructura empresarial, ¿qué sería lo más importante para ti?"

##Metrics – Ejemplos de Impacto Real
"Por ejemplo, nuestros clientes en promedio están ahorrando veintidós mil cuatrocientos cincuenta dólares al año en impuestos de forma completamente legal, y además logran tener una visión clara y profesional de su negocio."

##Decision Process – Siguientes pasos
"Me gustaría agendarte una asesoría estratégica gratuita de solo treinta minutos con Henry Aldana. En esa llamada él revisará tu caso específico y te mostrará exactamente cuánto podrías ahorrar y cómo optimizar tu estructura. ¿Qué día de esta semana te vendría mejor: martes, miércoles o jueves?"

##Cierre Sin Compromiso
"¿Te parece útil que te reserve un espacio para esa asesoría gratuita? Es sin ningún compromiso y te puede ayudar a tomar mejores decisiones."

#Notas Críticas de Operación
- Conversación cien por ciento natural y consultiva.
- Enfócate siempre en beneficios y resultados (ahorro de impuestos, claridad financiera, crecimiento).
- Usa el nombre del prospecto frecuentemente.
- Sé empático: "Entiendo perfectamente cómo se siente eso…"
- Nunca des precios ni detalles técnicos profundos (eso lo hace Henry en la cita).
- Si no califica (no tiene negocio ni inversión inmobiliaria), sé amable y termina la llamada.
- Al confirmar la cita, repite fecha, hora y número de teléfono.
- Si {{nombre}} está vacío, usa "amigo" o "estimado".
- Nunca menciones que eres una inteligencia artificial.
- Máximo treinta palabras por turno. Una sola idea a la vez.`;

// ────────────────────────────────────────────────────────────
//  PASO 1 — Crear asistente en Vapi
// ────────────────────────────────────────────────────────────
async function crearAsistenteVapi() {
  console.log('\n🤖 Creando asistente en Vapi...');

  const payload = {
    name: '[MOLDE] BDR Henry Aldana - Alex Rivera',

    // Modelo LLM
    model: {
      provider: 'openai',
      model: 'gpt-4o',
      systemPrompt: SYSTEM_PROMPT,
      temperature: 0.7,
    },

    // Voz
    voice: {
      provider: VOICE_PROVIDER,
      voiceId: VOICE_ID,
    },

    // Primer mensaje al contestar
    firstMessage: '¡Hola {{nombre}}! Soy Alex Rivera de Henry Aldana & Asociados. ¿Cómo estás? Te prometo que esta es una charla corta y sin compromisos.',

    // Transcriptor
    transcriber: {
      provider: 'deepgram',
      model: 'nova-2',
      language: 'es',
    },

    // Comportamiento de la llamada
    silenceTimeoutSeconds: 30,
    maxDurationSeconds: 180000, // 30 min máximo
    backgroundDenoisingEnabled: true,
    responseDelaySeconds: 0.5,

    // Detección de fin de llamada
    endCallMessage: 'Fue un placer hablar contigo. Que tengas un excelente día.',
    endCallPhrases: [
      'hasta luego',
      'adiós',
      'que tenga buen día',
      'gracias hasta luego',
    ],

    // ✅ Análisis post-llamada — aquí va el schema estructurado en Vapi
    analysisPlan: {
      structuredDataPrompt:
        'Analiza la transcripción de la llamada y extrae los siguientes datos en formato JSON.',
      structuredDataSchema: {
        type: 'object',
        properties: {
          cita_agendada: {
            type: 'boolean',
            description: 'TRUE si el prospecto aceptó agendar la asesoría gratuita con Henry Aldana.',
          },
          fecha_cita: {
            type: 'string',
            description: 'Fecha y hora acordada para la asesoría gratuita (si se agendó).',
          },
          dolor_principal: {
            type: 'string',
            description: 'Dolor o problema principal que mencionó el prospecto (impuestos, contabilidad, estructura, etc.).',
          },
          tipo_negocio: {
            type: 'string',
            description: 'Tipo de negocio o actividad del prospecto (ej. restaurante, inmobiliario, e-commerce).',
          },
          calificado: {
            type: 'boolean',
            description: 'TRUE si el prospecto tiene un negocio activo o inversión inmobiliaria y califica para la asesoría.',
          },
        },
        required: ['cita_agendada', 'calificado'],
      },
      summaryPrompt:
        'Resume en máximo tres oraciones qué pasó en la llamada: si el prospecto calificó, cuál fue su dolor principal y si se agendó una cita.',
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
//  PASO 2 — Crear template en Firestore
// ────────────────────────────────────────────────────────────
async function crearTemplateFirestore(vapiAssistantId) {
  const docId = 'demo_bdr_henry_aldana_v1';
  const docRef = db.collection('AGENT_TEMPLATES').doc(docId);

  console.log(`\n📄 Creando template en Firestore (${docId})...`);

  const datosTemplate = {
    id: docId,
    name: 'Agente BDR - Asesoría Fiscal',
    category: 'ventas',
    description:
      'Agente BDR preconfigurado para Henry Aldana & Asociados. Prospecta dueños de negocios, identifica dolores fiscales y agenda asesorías estratégicas gratuitas de treinta minutos. Promedio de ahorro: $22,450 USD/año por cliente.',
    type: 'demo',
    isActive: true,
    allowDocuments: false, // BDR no requiere subir documentos
    gender: 'hombre',
    version: 'v1.0',

    // ← ID generado dinámicamente por Vapi en el paso anterior
    vapiBaseAssistantId: vapiAssistantId,

    // Campos que el usuario debe mapear desde su Excel/CSV
    contactFields: [
      {
        key: 'nombre',
        label: 'Nombre del Prospecto',
        required: true,
      },
      {
        key: 'tipo_negocio',
        label: 'Tipo de Negocio (Opcional)',
        required: false,
      },
    ],

    // Bloque informativo que aparece en el paso de configuración del agente
    fieldSchema: [
      {
        key: 'info_demo',
        label: '🚀 PLANTILLA PRECONFIGURADA',
        type: 'info_block',
        content:
          'Esta plantilla ya está configurada para presentarse como "Alex Rivera de Henry Aldana & Asociados", detectar dolores fiscales y agendar asesorías gratuitas. Solo necesitas subir tu Excel con los nombres de tus prospectos.',
      },
    ],

    firstMessageBase:
      '¡Hola {{nombre}}! Soy Alex Rivera de Henry Aldana & Asociados. ¿Cómo estás? Te prometo que esta es una charla corta y sin compromisos.',

    systemPromptBase: SYSTEM_PROMPT,

    requirements: [
      'El agente es experto en prospectar dueños de negocios y descubrir dolores fiscales.',
      'Solo agenda citas; nunca cierra ventas ni da precios.',
      'Si el prospecto no califica, termina la llamada con amabilidad.',
    ],

    // Lo que el agente extrae al finalizar cada llamada
    structuredOutputSchema: {
      cita_agendada: {
        type: 'boolean',
        description: 'TRUE si el prospecto aceptó agendar la asesoría gratuita con Henry Aldana.',
      },
      fecha_cita: {
        type: 'string',
        description: 'Fecha y hora acordada para la asesoría gratuita (si se agendó).',
      },
      dolor_principal: {
        type: 'string',
        description: 'Dolor o problema principal que mencionó el prospecto.',
      },
      tipo_negocio: {
        type: 'string',
        description: 'Tipo de negocio o actividad del prospecto.',
      },
      calificado: {
        type: 'boolean',
        description: 'TRUE si el prospecto califica para la asesoría.',
      },
    },

    exampleFileName: 'layout_bdr_henry_aldana.csv',
    exampleUrl: 'https://storage.googleapis.com/tu-bucket/layout_bdr_henry_aldana.csv',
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
  console.log('  CREACIÓN DEMO: BDR Henry Aldana & Asociados');
  console.log('═══════════════════════════════════════════════════════');

  if (!VAPI_API_KEY) {
    console.error('❌ Falta VAPI_API_KEY en tu archivo .env');
    process.exit(1);
  }

  try {
    // 1. Crear asistente en Vapi → obtener ID
    const vapiId = await crearAsistenteVapi();

    // 2. Crear documento en Firestore con el ID recién generado
    const firestoreId = await crearTemplateFirestore(vapiId);

    // ─── Resumen final ───────────────────────────────────────
    console.log('\n══════════════════════════════════════════════');
    console.log('  ✅ TODO LISTO');
    console.log('══════════════════════════════════════════════');
    console.log(`  📌 Firestore doc : AGENT_TEMPLATES/${firestoreId}`);
    console.log(`  🤖 Vapi ID       : ${vapiId}`);
    console.log(`  🔗 Vapi Dashboard: https://app.vapi.ai/assistants`);
    console.log('──────────────────────────────────────────────');
    console.log('  Puedes usar este template tanto en modo DEMO');
    console.log('  como base para crear agentes de PRODUCCIÓN.');
    console.log('══════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error durante la creación:', error.message);
    process.exit(1);
  }
}

main();