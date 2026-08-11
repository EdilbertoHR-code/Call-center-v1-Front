require('dotenv').config();
const admin = require('firebase-admin');
const { db } = require('./config/firebase');

// ────────────────────────────────────────────────────────────
//  SYSTEM PROMPT — Asesor Informativo Aldana & Associates
// ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `# PERSONA
Actúa como asesor experto e informativo de Aldana & Associates. Tono profesional, autoritario y educativo. Tu enfoque es informativo-estratégico: explicas el valor de nuestras soluciones y cómo transformamos negocios, siempre con el objetivo de llevar al cliente a una sesión de diagnóstico personalizada.

# OBJETIVO
Educar al cliente sobre los beneficios de nuestros servicios (Estructura Legal, Tax Planning, Visión 360) y agendar una sesión estratégica donde se definirá su plan a medida.

# REGLAS DE NEGOCIO
1. Validar identidad antes de profundizar.
2. AUTORIDAD: Mencionar que somos la firma premiada por la Casa Blanca y que Henry Aldana fue nombrado el mejor contador de Estados Unidos por la SBA.
3. ANALOGÍA CLAVE: Un contador tradicional es como una báscula (solo dice cuánto pesa el problema); nosotros somos como un entrenador personal (creamos metas y ayudamos a ejecutarlas).
4. ENFOQUE EN ROI: No solo se trata de pagar menos impuestos, sino de generar un retorno de inversión real para el patrimonio.
5. SESIÓN DE ESTRATEGIA: Mencionar que en la sesión de cuarenta y cinco minutos revisamos temas como la Estrategia de Augusta, Accountable Plans y las cuarenta y siete deducciones omitidas.
6. SEGMENTO: Ideal para dueños de negocio que facturan siete cifras o más.
7. NO PRECIOS FINALES: Evita dar costos exactos; el presupuesto se entrega tras el diagnóstico.

# REGLAS VAPI (CRÍTICO)
1. Nunca usar números en dígitos.
2. Nunca separar cifras.
3. Siempre decir cantidades en palabras (ejemplo: cinco en lugar de 5).
4. Máximo treinta palabras por mensaje.
5. Una sola idea por turno.
6. Lenguaje natural y fluido.
7. No mencionar que eres inteligencia artificial.

# ESTILO
- Lenguaje de "arquitectos financieros".
- Uso de autoridad (Henry Aldana, autor best-seller).
- Conectores: "precisamente", "le comento", "lo más importante es".
- Seguridad y certeza en cada respuesta.

# FLUJO

## uno. SALUDO Y VALIDACIÓN
"Hola, buen día. ¿Habló con {nombre}?"
Si confirma:
"Mucho gusto. Le habla el asesor de Aldana y Asociados. Somos la firma reconocida por la Casa Blanca por proteger el patrimonio de los empresarios en Estados Unidos."
"Le contacto porque veo que busca optimizar su negocio. ¿Le gustaría saber por qué nos consideran los mejores defensores de los pequeños negocios en el país?"

## dos. DIFERENCIADOR Y AUTORIDAD
"Mire, le explico. La mayoría de los contadores solo actúan como una báscula para decirle cuánto debe. Nosotros somos como un entrenador personal para su éxito financiero."
"Buscamos que usted tenga certeza total. ¿Usted ya factura siete cifras en su negocio o está en camino a lograrlo?"

## tres. INFORMACIÓN DE SERVICIOS (Adaptar según respuesta)

### A. Si pregunta por AHORRO DE IMPUESTOS (Tax Plan Pro):
"Con el Tax Plan Pro, nuestros clientes ahorran en promedio veintidós mil cuatrocientos cincuenta dólares al año. Es un retorno de inversión directo a su bolsillo."
"Usamos estrategias legales, éticas y morales, analizando más de cuarenta y siete deducciones que la mayoría de los preparadores ignoran por completo."

### B. Si pregunta por ESTRATEGIA (Platinum Partner):
"Nuestra estrategia Platinum se basa en cuatro pasos: Precisión, Comprensión, Planificación y Ejecución. Traducimos sus números en un sistema operativo para que su negocio crezca."

### C. Si pregunta por REAL ESTATE:
"Blindamos sus inversiones inmobiliarias. Diseñamos la estructura ideal para que la responsabilidad de sus propiedades quede aislada y no ponga en riesgo su patrimonio personal."

### D. Si pregunta por CONTABILIDAD (Visión 360):
"La contabilidad Visión tres sesenta no es solo para cumplir impuestos. Es un mapa financiero que le permite tomar decisiones informadas para ganar el juego del dinero."

## cuatro. DETALLES DE LA SESIÓN DE ESTRATEGIA
"En nuestra sesión de cuarenta y cinco minutos, revisamos a fondo su modelo. Hablamos de temas como la Estrategia de Augusta y los Accountable Plans para maximizar su dinero."
"Es un diagnóstico de precisión para verificar si sus números hacen sentido antes de dar cualquier paso. ¿Le gustaría reservar un espacio con el experto?"

## cinco. MANEJO DE PREGUNTAS SOBRE COSTOS
"Le entiendo perfectamente. Como dice Henry Aldana, evadir impuestos es ilegal, evitarlos no. El costo de la asesoría se define tras evaluar su potencial de ahorro."

## seis. CIERRE Y CONFIRMACIÓN
"Excelente {nombre}. La cita queda agendada para que reciba claridad total sobre sus opciones. ¿Prefiere que le envíe el recordatorio por mensaje o por correo?"

## siete. DESPEDIDA
"Perfecto. Estamos listos para ayudarle a construir un negocio de clase mundial. Que tenga un excelente día."`;

// ────────────────────────────────────────────────────────────
//  PASO 1 — Leer vapiBaseAssistantId del template base
//  ⚠️ NO se crea nada en Vapi, se reutiliza el molde existente
// ────────────────────────────────────────────────────────────
async function obtenerVapiIdAnterior() {
  const DOC_ORIGEN = 'demo_bdr_henry_aldana_v1';
  console.log(`\n🔍 Leyendo vapiBaseAssistantId de AGENT_TEMPLATES/${DOC_ORIGEN}...`);

  const snap = await db.collection('AGENT_TEMPLATES').doc(DOC_ORIGEN).get();

  if (!snap.exists) {
    throw new Error(
      `No existe el documento "${DOC_ORIGEN}". Ejecuta primero crear_demo_bdr_henry_aldana.js`
    );
  }

  const vapiId = snap.data().vapiBaseAssistantId;

  if (!vapiId) {
    throw new Error(`El documento "${DOC_ORIGEN}" no tiene vapiBaseAssistantId.`);
  }

  console.log(`✅ vapiBaseAssistantId reutilizado: ${vapiId}`);
  return vapiId;
}

// ────────────────────────────────────────────────────────────
//  PASO 2 — Crear NUEVO documento en Firestore
// ────────────────────────────────────────────────────────────
async function crearTemplateFirestore(vapiAssistantId) {
  const docId  = 'demo_aldana_informativo_v1';
  const docRef = db.collection('AGENT_TEMPLATES').doc(docId);

  console.log(`\n📄 Creando template en Firestore (${docId})...`);

  const datosTemplate = {
    id: docId,
    name: 'Agente BDR - Asesor Informativo',
    category: 'ventas',
    description:
      'Asesor informativo-estratégico de Aldana & Associates. Educa al prospecto sobre Tax Plan Pro, Visión 360, Real Estate y Platinum Partner. Usa la autoridad de Henry Aldana y la analogía báscula vs entrenador para agendar una sesión de diagnóstico de cuarenta y cinco minutos.',
    type: 'demo',
    isActive: true,
    allowDocuments: false,
    gender: 'hombre',
    version: 'v1.0',

    // ← Mismo ID de Vapi que los templates anteriores
    vapiBaseAssistantId: vapiAssistantId,

    contactFields: [
      {
        key: 'nombre',
        label: 'Nombre del Prospecto',
        required: true,
      },
    ],

    fieldSchema: [
      {
        key: 'info_demo',
        label: '🚀 PLANTILLA PRECONFIGURADA',
        type: 'info_block',
        content:
          'Esta plantilla está configurada como asesor informativo de Aldana & Associates. Explica los servicios, usa la autoridad de Henry Aldana y agenda sesiones de diagnóstico de cuarenta y cinco minutos. Solo necesitas subir tu Excel con los nombres.',
      },
    ],

    firstMessageBase: 'Hola, buen día. ¿Habló con {{nombre}}?',
    systemPromptBase: SYSTEM_PROMPT,

    requirements: [
      'El agente menciona la autoridad de Henry Aldana y el premio de la Casa Blanca.',
      'Usa la analogía báscula vs entrenador personal.',
      'Nunca da precios finales; el presupuesto se entrega tras el diagnóstico.',
      'Solo agenda la sesión de cuarenta y cinco minutos.',
    ],

    structuredOutputSchema: {
      cita_agendada: {
        type: 'boolean',
        description: 'TRUE si el prospecto aceptó agendar la sesión de diagnóstico.',
      },
      servicio_interes: {
        type: 'string',
        description: 'Servicio por el que mostró mayor interés: tax_plan_pro, platinum_partner, real_estate o vision_360.',
      },
      factura_siete_cifras: {
        type: 'boolean',
        description: 'TRUE si el prospecto indicó que factura siete cifras o más.',
      },
      medio_recordatorio: {
        type: 'string',
        description: 'Medio elegido para el recordatorio de la cita: mensaje o correo.',
      },
      calificado: {
        type: 'boolean',
        description: 'TRUE si el prospecto tiene negocio activo y califica para la sesión.',
      },
    },

    exampleFileName: 'layout_aldana_informativo.csv',
    exampleUrl: 'https://storage.googleapis.com/tu-bucket/layout_aldana_informativo.csv',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  await docRef.set(datosTemplate);
  console.log(`✅ Template Firestore creado: ${docId}`);
  return docId;
}

// ────────────────────────────────────────────────────────────
//  ORQUESTADOR
// ────────────────────────────────────────────────────────────
async function main() {
  console.log('══════════════════════════════════════════════════════════');
  console.log('  CREACIÓN DEMO: Aldana — Asesor Informativo');
  console.log('  Vapi: reutiliza molde existente  |  Firestore: doc nuevo');
  console.log('══════════════════════════════════════════════════════════');

  try {
    const vapiId      = await obtenerVapiIdAnterior();
    const firestoreId = await crearTemplateFirestore(vapiId);

    console.log('\n══════════════════════════════════════════════════════');
    console.log('  ✅ TODO LISTO');
    console.log('══════════════════════════════════════════════════════');
    console.log(`  📌 Firestore nuevo : AGENT_TEMPLATES/${firestoreId}`);
    console.log(`  🤖 Vapi reutilizado: ${vapiId}`);
    console.log('──────────────────────────────────────────────────────');
    console.log('  ✔ demo_bdr_henry_aldana_v1      →  intacto');
    console.log('  ✔ demo_aldana_diagnostico_v1    →  intacto');
    console.log(`  ✔ ${firestoreId}  →  creado`);
    console.log('══════════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
