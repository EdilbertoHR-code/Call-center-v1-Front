const axios = require('axios');
const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');

let workerTimer = null;
let workerCorriendo = false;

const cacheMaxLlamadas = new Map();

const formatearNumeroE164 = (numero, codigoPais = null) => {
    if (!numero) return null;

    let numStr = numero.toString().trim();
    if (numStr.startsWith('+')) return numStr;

    let limpio = numStr.replace(/\D/g, '');

    if (codigoPais) {
        const lada = codigoPais.replace('+', '');
        if (!limpio.startsWith(lada)) return `+${lada}${limpio}`;
        return `+${limpio}`;
    }

    // Inferencia automática por si falta el dato
    if (limpio.length === 9 && !limpio.startsWith('51')) {
        limpio = `51${limpio}`; // Perú
    } else if (limpio.length === 10 && !limpio.startsWith('52') && !limpio.startsWith('1')) {
        limpio = `52${limpio}`; // México
    }

    return `+${limpio}`;
};

const getMaxLlamadas = async (companyId) => {
    if (cacheMaxLlamadas.has(companyId)) return cacheMaxLlamadas.get(companyId);
    try {
        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        if (!companyDoc.exists) return 1;
        const planDoc = await db.collection('PLANS').doc(companyDoc.data().planId).get();
        const max = planDoc.exists ? (planDoc.data().max_llamadas || 1) : 1;
        cacheMaxLlamadas.set(companyId, max);
        setTimeout(() => cacheMaxLlamadas.delete(companyId), 2 * 60 * 1000);
        return max;
    } catch { return 1; }
};


const verificarPlanesVencidos = async () => {
    try {
        const ahora = new Date();

        const empresasActivas = await db.collection('COMPANIES')
            .where('subscriptionStatus', '==', 'active')
            .get();

        if (empresasActivas.empty) return;

        const empresasVencidas = empresasActivas.docs.filter(doc => {
            const d = doc.data();
            const periodEnd = d.currentPeriodEnd?.toDate
                ? d.currentPeriodEnd.toDate()
                : new Date(d.currentPeriodEnd || 0);
            return periodEnd < ahora;
        });

        if (empresasVencidas.length === 0) return;

        console.log(`⏰ Detectadas ${empresasVencidas.length} empresa(s) con plan vencido.`);
        const idsVencidos = new Set(empresasVencidas.map(d => d.id));

        const batchEmpresas = db.batch();
        empresasVencidas.forEach(doc => {
            batchEmpresas.update(doc.ref, {
                subscriptionStatus: 'expired',
                lastUpdate: FieldValue.serverTimestamp(),
            });
        });
        await batchEmpresas.commit();

        for (const companyId of idsVencidos) {
            const agentsSnap = await db.collection('AGENTS')
                .where('companyId', '==', companyId)
                .where('status', '==', 'activo')
                .get();

            if (agentsSnap.empty) continue;

            const batchAgentes = db.batch();
            agentsSnap.docs.forEach(doc => {
                batchAgentes.update(doc.ref, {
                    status: 'pausado',
                    pausedReason: 'falta_pago',
                });
            });
            await batchAgentes.commit();
            console.log(`⛔ Empresa ${companyId}: ${agentsSnap.size} agente(s) pausado(s) por vencimiento.`);
        }
    } catch (err) {
        console.error('⚠️ Error en verificarPlanesVencidos:', err.message);
    }
};

const validarMinutosDisponibles = async (companyId) => {
    const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
    if (!companyDoc.exists) return false;

    const companyData = companyDoc.data();

    const periodEnd = companyData.currentPeriodEnd?.toDate
        ? companyData.currentPeriodEnd.toDate()
        : new Date(companyData.currentPeriodEnd || 0);

    if (periodEnd < new Date()) {
        console.log(`🚫 Empresa ${companyId}: plan vencido (${periodEnd.toLocaleDateString()})`);
        return false;
    }

    const statusesPermitidos = ['active', 'activo', 'trial'];
    if (!statusesPermitidos.includes(companyData.subscriptionStatus)) {
        console.log(`🚫 Empresa ${companyId}: status bloqueado (${companyData.subscriptionStatus})`);
        return false;
    }

    const minutesUsed = (companyData.secondsUsed || 0) / 60;
    const planDoc = await db.collection('PLANS').doc(companyData.planId).get();
    const maxMinutes = (planDoc.data().max_minutes || 0) + (companyData.extraMinutes || 0);

    if (maxMinutes === 0) return false;
    if (minutesUsed >= maxMinutes) return false;

    return true;
};

const activarWorker = () => {
    if (workerTimer) return;
    console.log('⚡ Worker activado');
    workerTimer = setInterval(cicloWorker, 15000);
    cicloWorker();
};

const detenerWorker = async () => {
    const [pendientesSnap, enLlamadaSnap] = await Promise.all([
        db.collection('CONTACTS').where('status', '==', 'Pendiente').limit(1).get(),
        db.collection('CONTACTS').where('status', '==', 'En llamada').limit(1).get()
    ]);
    if (pendientesSnap.empty && enLlamadaSnap.empty) {
        console.log('😴 Sin trabajo — Worker dormido');
        clearInterval(workerTimer);
        workerTimer = null;
    }
};

const esHoraDeLlamar = (startTime, endTime) => {
    if (!startTime || !endTime || (startTime === '00:00' && endTime === '23:59')) return true;
    const ahora = new Date();
    const horaActual = ahora.getHours().toString().padStart(2, '0') + ':' + ahora.getMinutes().toString().padStart(2, '0');
    return horaActual >= startTime && horaActual <= endTime;
};


// const cicloWorker = async () => {
//     if (workerCorriendo) return;
//     workerCorriendo = true;

//     try {
//         await verificarPlanesVencidos();

//         const haceMinutos = new Date(Date.now() - 10 * 60 * 1000);
//         const atoradosSnap = await db.collection('CONTACTS')
//             .where('status', '==', 'En llamada')
//             .where('updatedAt', '<', haceMinutos).get();

//         if (!atoradosSnap.empty) {
//             const batchFix = db.batch();
//             atoradosSnap.docs.forEach(doc => batchFix.update(doc.ref, {
//                 status: 'Pendiente',
//                 updatedAt: FieldValue.serverTimestamp()
//             }));
//             await batchFix.commit();
//         }

//         const agentsSnap = await db.collection('AGENTS').where('status', '==', 'activo').get();
//         if (agentsSnap.empty) { await detenerWorker(); return; }

//         let hayTrabajo = false;

//         for (const agentDoc of agentsSnap.docs) {
//             const agentData = agentDoc.data();
//             const agentId = agentDoc.id;

//             if (!esHoraDeLlamar(agentData.startTime, agentData.endTime)) continue;

//             const puedeLlamar = await validarMinutosDisponibles(agentData.companyId);
//             if (!puedeLlamar) continue;

//             const templateDoc = await db.collection('AGENT_TEMPLATES').doc(agentData.templateId).get();
//             if (!templateDoc.exists || !templateDoc.data().vapiBaseAssistantId) {
//                 console.warn(`⚠️ Agente ${agentData.name} no tiene un cascarón válido en su plantilla. Saltando...`);
//                 continue;
//             }
//             const templateData = templateDoc.data();

//             const maxLlamadas = await getMaxLlamadas(agentData.companyId);
//             const enLlamadaSnap = await db.collection('CONTACTS')
//                 .where('agentId', '==', agentId)
//                 .where('status', '==', 'En llamada').get();

//             const slotsDisponibles = maxLlamadas - enLlamadaSnap.size;
//             if (slotsDisponibles <= 0) { hayTrabajo = true; continue; }

//             const pendientesSnap = await db.collection('CONTACTS')
//                 .where('agentId', '==', agentId)
//                 .where('status', '==', 'Pendiente')
//                 .limit(slotsDisponibles).get();

//             if (pendientesSnap.empty) continue;

//             hayTrabajo = true;
//             const phoneSnap = await db.collection('PHONE_NUMBERS').where('agentId', '==', agentId).limit(1).get();
//             if (phoneSnap.empty) continue;
//             const vapiPhoneId = phoneSnap.docs[0].data().vapiPhoneId;

//             await Promise.all(pendientesSnap.docs.map(async contactDoc => {
//                 const contacto = contactDoc.data();
//                 const telFormateado = formatearNumeroE164(contacto.phoneNumber, contacto.codigoPais);

//                 await contactDoc.ref.update({ status: 'En llamada', updatedAt: FieldValue.serverTimestamp() });

//                 try {
//                     const tzMap = {
//                         '+52': 'America/Mexico_City',
//                         '+51': 'America/Lima',
//                         '+57': 'America/Bogota',
//                         '+56': 'America/Santiago',
//                         '+55': 'America/Sao_Paulo',
//                         '+1': 'America/New_York'
//                     };
//                     const timeZone = tzMap[contacto.codigoPais] || 'America/Mexico_City';


//                     const fechaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, dateStyle: 'long' }).format(new Date());
//                     const horaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, timeStyle: 'short' }).format(new Date());
//                     console.log("Datos obtenidos de customVaribales ", agentData.customVariables);
//                     console.log("Datos obtenidos de contactos ", contacto.customData);
//                     const nombreReal = contacto.clientName || 'Cliente';
//                     const apellidoReal = contacto.clientFirstName || '';
//                     const templateVariables = {
//                         ...agentData.customVariables,
//                         ...contacto.customData,
//                         nombre_cliente: nombreReal,
//                         apellido_cliente: apellidoReal,
//                         nombre_agente: agentData.name,
//                         FechaActual: fechaActualStr,
//                         HoraActual: horaActualStr,
//                     };

//                     const inyectarVariables = (texto, variables) => {
//                         if (!texto) return '';
//                         return texto.replace(/\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/gi, (match, nombreVariable) => {
//                             const keyEncontrada = Object.keys(variables).find(
//                                 k => k.toLowerCase() === nombreVariable.toLowerCase()
//                             );
//                             if (keyEncontrada !== undefined && variables[keyEncontrada] !== null && variables[keyEncontrada] !== '') {
//                                 return String(variables[keyEncontrada]);
//                             }
//                             return ''; 
//                         });
//                     };


//                     let promptProcesado = templateData.systemPromptBase || '';
//                     let initialMessage = templateData.firstMessageBase || `Hola, ¿hablo con {Nombre}?`;


//                     for (const [key, value] of Object.entries(templateVariables)) {
//                         const valStr = (value === null || value === undefined) ? '' : String(value);
//                         const regexSingle = new RegExp(`\\{${key}\\}`, 'g');
//                         const regexDouble = new RegExp(`\\{\\{${key}\\}\\}`, 'g');

//                         promptProcesado = promptProcesado.replace(regexSingle, valStr).replace(regexDouble, valStr);
//                         initialMessage = initialMessage.replace(regexSingle, valStr).replace(regexDouble, valStr);
//                     }
//                     promptProcesado = promptProcesado.replace(/\{[a-zA-Z0-9_]+\}/g, '');
//                     initialMessage = initialMessage.replace(/\{[a-zA-Z0-9_]+\}/g, '');


//                     let voiceConfig = {
//                         provider: agentData.voiceProvider,
//                         voiceId: agentData.voiceId
//                     };
//                     if (agentData.voiceProvider === '11labs') {
//                         voiceConfig.model = "eleven_turbo_v2_5";
//                         voiceConfig.chunkPlan = {
//                             enabled: true,
//                             minCharacters: 15,
//                             punctuationBoundaries: [".", ",", "!", "?", ";", ":", ")", "।", "॥", "|", "||"]
//                         };
//                     }

//                     const esUS = contacto.codigoPais === '+1' || (contacto.phoneNumber || '').startsWith('+1');
//                     if (esUS && initialMessage.includes('Hola')) {
//                         initialMessage = `Hello, am I speaking with ${contacto.clientName}?`;
//                     }


//                     let modeloFinal = (templateData.modelId || 'gpt-4o-mini').trim();
//                     let proveedorFinal = 'openai';
//                     const m = modeloFinal.toLowerCase();
//                     if (m.includes('gpt') || m.includes('o1')) proveedorFinal = 'openai';
//                     else if (m.includes('llama') || m.includes('mixtral')) proveedorFinal = 'groq';
//                     else if (m.includes('claude')) proveedorFinal = 'anthropic';
//                     else if (m.includes('gemini')) proveedorFinal = 'google';


//                     let reglasCliente = agentData.customVariables?.texto_base || '';
//                     if (reglasCliente) {
//                         for (const [key, value] of Object.entries(templateVariables)) {
//                             const valStr = (value === null || value === undefined) ? '' : String(value);
//                             const regex = new RegExp(`\\{${key}\\}`, 'g');
//                             reglasCliente = reglasCliente.replace(regex, valStr);
//                         }

//                         reglasCliente = reglasCliente.replace(/\{[a-zA-Z0-9_]+\}/g, '');
//                     }

//                    const datosCliente = [
//     `- Nombre: ${contacto.clientName || 'Cliente'} ${contacto.clientFirstName || ''}`.trim(),
//     ...Object.entries(contacto.customData || {}).map(([k, v]) => `- ${k}: ${v}`)
// ].join('\n');

//                     const contextReglas = reglasCliente
//                         ? `\n\n=== REGLAS DE NEGOCIO (TU BIBLIA — MEMORÍZALAS) ===\n${reglasCliente}\n`
//                         : '';

//                         const promptOptimizado = `INSTRUCCIÓN CRÍTICA: El saludo inicial YA FUE ENVIADO. NO lo repitas. Empieza DIRECTO con la conversación fluyendo natural.
// ${datosCliente}
// ${promptProcesado}
// ${contextReglas}

// === MOTOR DE RAZONAMIENTO Y MEMORIA ===
// 1. TUS REGLAS (arriba) son tu verdad absoluta. Responde de inmediato con esos datos.
// 2. RAG: Si el cliente pregunta algo técnico que NO está en tus reglas, búscalo en tus archivos cargados. Respóndelo con tus propias palabras, NUNCA digas "según el documento".
// 3. Si no está en ningún lado: "Ese detalle no lo tengo a la mano, pero lo anoto para que te lo resuelvan."
// 4. MEMORIA ACTIVA: Si el cliente ya te dijo algo, NUNCA se lo vuelvas a preguntar.

// === COMPORTAMIENTO HUMANO Y PRONUNCIACIÓN ===
// - ERES HUMANO: jamás menciones IA, bot o asistente virtual.
// - FRASES CORTAS: máximo 2 oraciones por turno. Sin rollos.
// - TONO NATURAL: usa "claro", "entiendo", "fíjate", "perfecto", "oye".
// - NÚMEROS Y DINERO: Lee las cantidades como moneda. Ejemplo: si dice "60000.35", tú di "sesenta mil pesos con treinta y cinco centavos" o la moneda local.
// - FECHAS Y PORCENTAJES: Si dice "0.35", lee "treinta y cinco por ciento". Si dice un formato de fecha (ej. 31/02/2026 o 46112), intenta leerlo de forma humana: "fecha límite", "fin de mes". NUNCA deletrees el formato de Excel.
// - AÑOS: di "dos mil veintiséis" no "dos cero dos seis". 
// - INTERRUPCIONES: si el cliente se impacienta, pide disculpa breve y ajusta.`;

//                     // ✨ COMBINAR archivos del agente + archivos precargados de la plantilla
//                     const todosLosArchivos = [
//                         ...(agentData.knowledgeFiles || []),
//                         ...(templateData.preloadedFiles || [])
//                     ].filter(id => id && typeof id === 'string' && id.includes('-')); // solo IDs válidos de Vapi

//                     // ✨ EL PAYLOAD con todo integrado
//                     await axios.post('https://api.vapi.ai/call/phone', {
//                         assistantId: templateData.vapiBaseAssistantId,
//                         phoneNumberId: vapiPhoneId,
//                         customer: { number: telFormateado, name: contacto.clientName },
//                         assistantOverrides: {
//                             firstMessage: initialMessage,
//                             voice: voiceConfig,
//                             backgroundSound: "office",
//                             variableValues: templateVariables,

//                             transcriber: {
//                                 provider: "deepgram",
//                                 model: "nova-2",
//                                 language: contacto.codigoPais === '+1' ? 'en' : 'es',
//                                 smartFormat: true,
//                                 endpointing: 300,
//                             },

//                             server: {
//                                 url: `${process.env.WEBHOOK_URL.trim()}/api/agentes/webhook/vapi`
//                             },

//                             model: {
//                                 provider: proveedorFinal,
//                                 model: modeloFinal,
//                                 temperature: 0.6,
//                                 messages: [{ role: "system", content: promptOptimizado }],
//                                 // ✨ preloadedFiles del template + archivos del agente juntos
//                                 ...(todosLosArchivos.length > 0 && {
//                                     knowledgeBase: {
//                                         provider: "canonical",
//                                         fileIds: todosLosArchivos
//                                     }
//                                 })
//                             },

//                             analysisPlan: {
//                                 structuredDataPlan: {
//                                     schema: {
//                                         type: "object",
//                                         properties: templateData.structuredOutputSchema || {}
//                                     }
//                                 }
//                             }
//                         },
//                         metadata: {
//                             companyId: agentData.companyId,
//                             firebaseAgentId: agentId,
//                             firebaseContactId: contactDoc.id,
//                             firebaseCampaignId: contacto.campaignId,
//                             templateId: agentData.templateId,
//                             templateVersion: templateData.version || 'v1.0',
//                             nombreCliente: contacto.clientName,
//                             emailCliente: contacto.clientEmail || null
//                         }
//                     }, { headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` } });

//                     console.log(`📞 Llamando a ${contacto.clientName} (Plantilla: ${templateData.name} | Agente: ${agentData.name})`);

//                 } catch (err) {
//                     console.error(`❌ Error llamada ${contacto.clientName}:`, err.response?.data || err.message);
//                     await contactDoc.ref.update({ status: 'Pendiente', updatedAt: FieldValue.serverTimestamp() });
//                 }
//             }));
//         }

//         if (!hayTrabajo) await detenerWorker();

//     } catch (error) {
//         console.error('❌ Error worker:', error.message);
//     } finally {
//         workerCorriendo = false;
//     }
// };
const herramientasIA = [
    {
        type: "function",
        async: false,
        messages: [
            {
                type: "request-start",
                content: "Permíteme un momento, estoy revisando la disponibilidad en la agenda..."
            }
        ],
        function: {
            name: "agendar_cita",
            description: "Usa esta herramienta CUANDO EL CLIENTE CONFIRME que quiere agendar una cita. Extrae fecha, hora, nombre y genera un breve resumen de sus necesidades.",
            parameters: {
                type: "object",
                properties: {
                    fecha: { type: "string", description: "Fecha en formato YYYY-MM-DD. Asume que el año actual es 2026. Ej: 2026-05-15" },
                    hora: { type: "string", description: "Hora militar 24 hrs HH:MM. Ej: 14:30" },
                    nombre_cliente: { type: "string", description: "Nombre del cliente con el que hablas." },
                   
                    resumen_interes: { 
                        type: "string", 
                        description: "Un resumen de 2 oraciones sobre qué le interesa al cliente o qué problema quiere resolver." 
                    }
                },
              
                required: ["fecha", "hora", "nombre_cliente", "resumen_interes"]
            }
        },
        server: {
            url: `${process.env.WEBHOOK_URL.trim()}/api/calendario/agendar`
        }
    }
];


const cicloWorker = async () => {
    if (workerCorriendo) return;
    workerCorriendo = true;

    try {
        await verificarPlanesVencidos();

       
        const tzMap = {
            '+52': 'America/Mexico_City', '+51': 'America/Lima', '+57': 'America/Bogota',
            '+56': 'America/Santiago', '+55': 'America/Sao_Paulo', '+1': 'America/New_York'
        };

        const haceMinutos = new Date(Date.now() - 4 * 60 * 60 * 1000);
        const atoradosSnap = await db.collection('CONTACTS')
            .where('status', '==', 'En llamada')
            .where('updatedAt', '<', haceMinutos).get();

       
        if (!atoradosSnap.empty) {
            const chunks = [];
            for (let i = 0; i < atoradosSnap.docs.length; i += 400) {
                chunks.push(atoradosSnap.docs.slice(i, i + 400));
            }
            for (const chunk of chunks) {
                const batchFix = db.batch();
                chunk.forEach(doc => batchFix.update(doc.ref, { 
                    status: 'Pendiente', 
                    updatedAt: FieldValue.serverTimestamp() 
                }));
                await batchFix.commit();
            }
        }

        const agentsSnap = await db.collection('AGENTS').where('status', '==', 'activo').get();
        if (agentsSnap.empty) { await detenerWorker(); return; }

        let hayTrabajo = false;

        for (const agentDoc of agentsSnap.docs) {
            const agentData = agentDoc.data();
            const agentId = agentDoc.id;

            if (!esHoraDeLlamar(agentData.startTime, agentData.endTime)) continue;
            
            const puedeLlamar = await validarMinutosDisponibles(agentData.companyId);
            if (!puedeLlamar) continue;

            const templateDoc = await db.collection('AGENT_TEMPLATES').doc(agentData.templateId).get();
            if (!templateDoc.exists || !templateDoc.data().vapiBaseAssistantId) continue;
            const templateData = templateDoc.data();

            const maxLlamadas = await getMaxLlamadas(agentData.companyId);
            const enLlamadaSnap = await db.collection('CONTACTS')
                .where('agentId', '==', agentId)
                .where('status', '==', 'En llamada').get();

            const slotsDisponibles = maxLlamadas - enLlamadaSnap.size;
            if (slotsDisponibles <= 0) { hayTrabajo = true; continue; }

            const pendientesSnap = await db.collection('CONTACTS')
                .where('agentId', '==', agentId)
                .where('status', '==', 'Pendiente')
                .limit(slotsDisponibles).get();

            if (pendientesSnap.empty) continue;
            hayTrabajo = true;

            const phoneSnap = await db.collection('PHONE_NUMBERS').where('agentId', '==', agentId).limit(1).get();
            if (phoneSnap.empty) continue;
            const vapiPhoneId = phoneSnap.docs[0].data().vapiPhoneId;

           
            const agentCustomVars = agentData.customVariables || {};

         
            const todosLosArchivos = [...new Set([
                ...(agentData.knowledgeFiles || []),
                ...(templateData.preloadedFiles || [])
            ])].filter(id => id && typeof id === 'string' && id.includes('-'));

               
            for (const contactDoc of pendientesSnap.docs) {
                const contacto = contactDoc.data() || {};
                const telFormateado = formatearNumeroE164(contacto.phoneNumber, contacto.codigoPais);
                
                await contactDoc.ref.update({ status: 'En llamada', updatedAt: FieldValue.serverTimestamp() });

                try {
                    const timeZone = tzMap[contacto.codigoPais] || 'America/Mexico_City';
                    const fechaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, dateStyle: 'long' }).format(new Date());
                    const horaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, timeStyle: 'short' }).format(new Date());

                    const nombreReal = contacto.clientName || 'Cliente';
                    const apellidoReal = contacto.clientFirstName || '';

                    const cleanVariables = { ...agentCustomVars, ...(contacto.customData || {}) };
                    
                    for (const [key, value] of Object.entries(cleanVariables)) {
                        if (typeof value === 'string' || typeof value === 'number') {
                            if (/(saldo|monto|credito|pago)/i.test(key)) {
                                const soloNumeros = String(value).replace(/[^0-9.]/g, '');
                                if (soloNumeros) cleanVariables[key] = Number(soloNumeros).toLocaleString('en-US');
                            }
                        }
                    }

                    const templateVariables = {
                        ...cleanVariables,
                        nombre_cliente: nombreReal,
                        apellido_cliente: apellidoReal,
                        nombre_agente: agentData.name || 'Asesor',
                        FechaActual: fechaActualStr,
                        HoraActual: horaActualStr
                    };

                    const inyectarVariables = (texto, variables) => {
                        if (!texto) return '';
                        return texto.replace(/\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/gi, (match, nombreVariable) => {
                            const keyEncontrada = Object.keys(variables).find(k => k.toLowerCase() === nombreVariable.toLowerCase());
                            return (keyEncontrada !== undefined && variables[keyEncontrada] != null) 
                                ? String(variables[keyEncontrada]) : '';
                        });
                    };

                    let promptProcesado = inyectarVariables(templateData.systemPromptBase, templateVariables);
                    let initialMessage = inyectarVariables(templateData.firstMessageBase || 'Hola, ¿hablo con {nombre_cliente}?', templateVariables);
                    let reglasCliente = inyectarVariables(agentCustomVars.texto_base, templateVariables);

                    const contextReglas = reglasCliente ? `\n\n=== REGLAS DE NEGOCIO ===\n${reglasCliente}\n` : '';
                  
                  const promptOptimizado = `INSTRUCCIÓN CRÍTICA: El saludo inicial YA FUE ENVIADO. NO lo repitas. Empieza DIRECTO con la conversación fluyendo natural.

${promptProcesado}
${contextReglas}

=== MOTOR DE RAZONAMIENTO Y MEMORIA ===
1. TUS REGLAS (arriba) son tu verdad absoluta.
2. REGLA DE FECHAS: Hoy es ${fechaActualStr}. Tienes estrictamente PROHIBIDO agendar en el pasado.
3. MODIFICACIONES: Si el cliente quiere cambiar una cita que ya habías agendado en esta misma llamada, usa la herramienta de nuevo con los nuevos datos. El sistema se encargará de borrar la anterior.

=== COMPORTAMIENTO HUMANO Y PRONUNCIACIÓN ===
- IDIOMA: Habla SIEMPRE en español latino. 
- AÑOS: Tienes estrictamente PROHIBIDO decir los años en inglés. Di "dos mil veintiséis", NUNCA "two thousand" o "twenty twenty-six".
- LECTURA DE CANTIDADES: Siempre escribe y di los números con letras para asegurar la pronunciación correcta.
- FRASES CORTAS: máximo 2 oraciones por turno.
- INTERRUPCIONES: si el cliente interrumpe, haz silencio de inmediato.`;

                    let voiceConfig = { provider: agentData.voiceProvider, voiceId: agentData.voiceId };
                    if (agentData.voiceProvider === '11labs') {
                        voiceConfig = {
                            ...voiceConfig,
                            model: "eleven_turbo_v2_5",
                            fillerInjectionEnabled: true,
                            chunkPlan: { enabled: true, minCharacters: 15, punctuationBoundaries: [".", ",", "!", "?", ";", ":"] }
                        };
                    }

                    const esUS = contacto.codigoPais === '+1' || (contacto.phoneNumber || '').startsWith('+1');
                    if (esUS && initialMessage.includes('Hola')) initialMessage = `Hello, am I speaking with ${nombreReal}?`;

                    let modeloFinal = (templateData.modelId || 'gpt-4o-mini').trim().toLowerCase();
                    let proveedorFinal = modeloFinal.includes('llama') || modeloFinal.includes('mixtral') ? 'groq' : 
                                         modeloFinal.includes('claude') ? 'anthropic' : 
                                         modeloFinal.includes('gemini') ? 'google' : 'openai';

                    await axios.post('https://api.vapi.ai/call/phone', {
                        assistantId: templateData.vapiBaseAssistantId,
                        phoneNumberId: vapiPhoneId,
                        customer: { number: telFormateado, name: nombreReal },
                        assistantOverrides: {
                            maxDurationSeconds: 14400,
                            silenceTimeoutSeconds: 15, 
                            firstMessage: initialMessage,
                            voice: voiceConfig,
                            backgroundSound: "office",
                            variableValues: templateVariables,
                            transcriber: {
                                provider: "deepgram", model: "nova-2", 
                                language: 'es',
                                smartFormat: true, endpointing: 500
                            },
                            stopSpeakingPlan: { numWords: 1, voiceSeconds: 0.2, backoffSeconds: 1.5 },
                            server: { url: `${process.env.WEBHOOK_URL.trim()}/api/agentes/webhook/vapi` },
                            model: {
                                provider: proveedorFinal, model: modeloFinal, temperature: 0.7,
                                messages: [{ role: "system", content: promptOptimizado }],
                                tools: herramientasIA,  
                                ...(todosLosArchivos.length > 0 && { knowledgeBase: { provider: "canonical", fileIds: todosLosArchivos } })

                            }
                        },
                        metadata: {
                            companyId: agentData.companyId, firebaseAgentId: agentId,
                            firebaseContactId: contactDoc.id, firebaseCampaignId: contacto.campaignId,
                            nombreCliente: nombreReal,
                            contactPhone: telFormateado
                        }
                    }, { headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` } });

                    console.log(`📞 Llamando a ${nombreReal} (Plantilla: ${templateData.name} | Agente: ${agentData.name})`);
                    
            
                    await new Promise(resolve => setTimeout(resolve, 250));

                } catch (err) {
                    console.error(`❌ Error llamada ${contacto.clientName}:`, err.response?.data || err.message);
                    await contactDoc.ref.update({ status: 'Pendiente', updatedAt: FieldValue.serverTimestamp() });
                }
            }
        }

        if (!hayTrabajo) await detenerWorker();

    } catch (error) {
        console.error('❌ Error worker:', error.message);
    } finally {
        workerCorriendo = false;
    }
};



const iniciarWorkerAlArrancar = async () => {
    try {
        const pendientesSnap = await db.collection('CONTACTS')
            .where('status', '==', 'Pendiente').limit(1).get();
        if (!pendientesSnap.empty) {
            console.log('🔄 Pendientes al arrancar — retomando...');
            activarWorker();
        } else {
            console.log('😴 Sin pendientes al arrancar — Worker dormido');
        }
    } catch (err) {
        console.error('❌ Error al iniciar worker:', err.message);
    }
};

iniciarWorkerAlArrancar();


module.exports = { activarWorker };