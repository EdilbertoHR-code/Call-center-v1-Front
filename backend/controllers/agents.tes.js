const axios = require('axios');
const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const crypto = require('crypto');
const { api: zadarmaApi } = require('zadarma');

const SANDBOX_LIMIT_MINUTES = 10;
const SANDBOX_LIMIT_SECONDS = SANDBOX_LIMIT_MINUTES * 60;




const resolverModeloYProveedor = (modelIdBase) => {
    let modelo = (modelIdBase || 'gpt-4o').trim();

    const FIX_MODELOS = {
        'llama-3-70b': 'llama3-70b-8192',
        'llama-3-8b': 'llama3-8b-8192',
        'llama-3.3-70b': 'llama-3.3-70b-versatile',
        'claude-3-5-sonnet': 'claude-3-5-sonnet-20241022',
        'gemini-1.5-flash': 'gemini-1.5-flash',
        'gemini-1.5-pro': 'gemini-1.5-pro'
    };

    let modeloFinal = FIX_MODELOS[modelo] || modelo;
    let proveedor = 'openai';
    const m = modeloFinal.toLowerCase();

    if (m.includes('gpt') || m.includes('o1')) proveedor = 'openai';
    else if (m.includes('llama') || m.includes('mixtral')) proveedor = 'groq';
    else if (m.includes('claude')) proveedor = 'anthropic';
    else if (m.includes('gemini')) {
        proveedor = 'google';
        // Vapi es estricto con Google. Forzamos un modelo válido si mandaron basura.
        if (!['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash'].includes(modeloFinal)) {
            modeloFinal = 'gemini-1.5-flash';
        }
    }

    return { modeloFinal, proveedorFinal: proveedor };
};


const formatearNumeroE164 = (numero) => {
    if (!numero) return null;

    let limpio = numero.toString().replace(/\D/g, '');

    if (limpio.length === 10) limpio = `52${limpio}`;

    return `+${limpio}`;
};



const lanzarCampanaLlamadas = async (assistantId, contactos, companyId, userId, vapiPhoneId) => {
    for (const contacto of contactos) {
        try {
            console.log(`📞 Iniciando llamada para: ${contacto.nombre} | Real: ${!contacto.isSandbox}`);
            const customerData = { name: contacto.nombre };

            if (contacto.telefono && contacto.telefono.includes('sip:')) {
                customerData.sipUri = contacto.telefono;
            } else {
             
                const telefonoFormateado = formatearNumeroE164(contacto.telefono);
                
                if (!telefonoFormateado) {
                    console.error(`❌ El número de ${contacto.nombre} no es válido.`);
                    continue; 
                }
                
                customerData.number = telefonoFormateado;
                console.log(`➡️  Número formateado a enviar a Vapi: ${telefonoFormateado}`);
            }

            const payloadLlamada = {
                phoneNumberId: vapiPhoneId,
                assistantId: assistantId,
                customer: customerData,
                metadata: {
                    isSandbox: contacto.isSandbox,
                    companyId: companyId,
                    userId: userId || "SISTEMA",
                    nombreCliente: contacto.nombre
                }
            };

            const response = await axios.post(
                'https://api.vapi.ai/call',
                payloadLlamada,
                { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
            );

            console.log(`✅ Llamada encolada exitosamente para ${contacto.nombre}. ID Vapi: ${response.data.id}`);
            await new Promise(resolve => setTimeout(resolve, 2000));

        } catch (error) {
            console.error(`❌ Error crítico llamando a ${contacto.nombre}:`, error.response?.data || error.message);
        }
    }
};


const resolverVoz = async (voiceId, frontendProvider) => {
    if (frontendProvider) return frontendProvider;
    if (!voiceId) return '11labs';

    const catalogSnapshot = await db.collection('catalogo_voces').where('vapi_voiceId', '==', voiceId).limit(1).get();
    if (!catalogSnapshot.empty) return catalogSnapshot.docs[0].data().vapi_provider;

    const openaiVoices = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'ash', 'coral', 'sage'];
    const vapiVoices = ['asteria', 'luna', 'stella', 'athena', 'hera', 'orion', 'arcas', 'perseus', 'angus', 'orpheus', 'helios', 'zeus', 'thalia', 'andromeda', 'helena', 'apollo', 'aries', 'amalthea', 'atlas', 'aurora', 'callista', 'cora', 'cordelia', 'delia', 'draco', 'electra', 'harmonia', 'hermes', 'hyperion', 'iris', 'janus', 'juno', 'jupiter', 'mars', 'minerva', 'neptune', 'odysseus', 'ophelia', 'pandora', 'phoebe', 'pluto', 'saturn', 'selene', 'theia', 'vesta', 'celeste', 'estrella', 'nestor', 'sirio', 'carina', 'alvaro', 'diana', 'aquila', 'selena', 'javier'];

    if (openaiVoices.includes(voiceId.toLowerCase())) return 'openai';
    if (vapiVoices.includes(voiceId.toLowerCase())) return 'vapi';
    return '11labs';
};


const zadarmaRequest = async (method, endpoint, params = {}) => {
    const key = process.env.ZADARMA_KEY.trim();
    const secret = process.env.ZADARMA_SECRET.trim();

    if (!key || !secret) {
        throw new Error("Faltan ZADARMA_KEY o ZADARMA_SECRET en el .env");
    }
    const sortedKeys = Object.keys(params).sort();
    const paramsList = sortedKeys.map(k => `${k}=${encodeURIComponent(params[k])}`);
    const paramsStr = paramsList.join('&');
    const md5Str = crypto.createHash('md5').update(paramsStr).digest('hex');

   
    const dataToSign = endpoint + paramsStr + md5Str;

   
    const hmacHex = crypto.createHmac('sha1', secret).update(dataToSign).digest('hex');


    const signature = Buffer.from(hmacHex).toString('base64');

    const authHeader = `${key}:${signature}`;
    let url = `https://api.zadarma.com${endpoint}`;

    const isGet = method.toUpperCase() === 'GET';
    if (isGet && paramsStr) {
        url += `?${paramsStr}`;
    }

    try {
        const response = await axios({
            method: method.toUpperCase(),
            url: url,
            headers: {
                'Authorization': authHeader,
                
                ...(isGet ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' })
            },
            data: isGet ? undefined : paramsStr
        });

        return response.data;
    } catch (error) {
        console.error(`❌ Zadarma API Error en ${endpoint}:`, error.response?.data || error.message);
        throw error;
    }
};



const comprarNumeroZadarma = async (prefixLada) => {
    const ladaStr = prefixLada.toString().trim();
    console.log(`🔎 Buscando cobertura Zadarma para LADA: ${ladaStr}`);

    let countryData;
    try {
        
        countryData = await zadarmaRequest('GET', '/v1/direct_numbers/country/', { country: 'mx' });
        console.log("[DEBUG] Países obtenidos con éxito");
    } catch (err) {
        console.error("[CRASH] Error HTTP en /country/:", err);
        throw err;
    }

    if (!countryData || countryData.status !== 'success') {
        throw new Error(`Zadarma error: ${JSON.stringify(countryData || "sin respuesta")}`);
    }

   
    const city = countryData.info?.find(c => {
        if (!c.areaCode) return false;
        const areaStr = String(c.areaCode);
        return areaStr === ladaStr || areaStr === `52${ladaStr}`; 
    });
    console.log("Datos city", city)

    if (!city) {
        throw new Error(`No se encontró cobertura para LADA ${ladaStr} en Zadarma`);
    }

    console.log(`✅ Región encontrada (ID: ${city.id}). Buscando un número disponible...`);

   
    let availableData;
    try {
        availableData = await zadarmaRequest('GET', `/v1/direct_numbers/available/${city.id}/`);
    } catch (err) {
        throw new Error(`Error al buscar números disponibles: ${err.message}`);
    }

    
    if (!availableData || availableData.status !== 'success' || !availableData.numbers || availableData.numbers.length === 0) {
        throw new Error(`Los números de la Lada ${ladaStr} están temporalmente agotados en Zadarma.`);
    }

    const numeroExacto = availableData.numbers[0].number;
    console.log(`🛒 Zadarma nos ofreció el número: ${numeroExacto}. Procediendo a comprarlo...`);

    
   let orderData;
    try {
       
        const payloadCompra = {
            number: numeroExacto,
            period: '3month',
            documents_group_id: '1',
            is_confirmed: 'true'    
        };

        console.log("📦 Enviando orden final con datos:", payloadCompra);

        orderData = await zadarmaRequest('POST', '/v1/direct_numbers/order/', payloadCompra);
    } catch (err) {
        // Esto nos dirá si el error es de Zadarma o de tu red
        console.error("❌ Error detallado de la API:", err.response?.data || err.message);
        throw new Error(`Error al ejecutar la orden de compra: ${err.message}`);
    }
    

    if (!orderData || orderData.status !== 'success') {
        throw new Error(`Zadarma rechazó la orden de compra: ${JSON.stringify(orderData)}`);
    }

    console.log(`🎉 ¡Compra exitosa! Número adquirido: ${numeroExacto}`);
    return { status: 'success', number: numeroExacto };
};



exports.crearAgente = async (req, res) => {
    try {
        const dataFrontend = req.body;
        console.log("🚀 Iniciando CREACIÓN de agente:", dataFrontend.name);

        console.log("🚀Datos recibidos:", dataFrontend);

        if (!process.env.VAPI_PRIVATE_KEY) return res.status(500).json({ error: "Falta VAPI_PRIVATE_KEY." });
        const userId = dataFrontend.userId;
        if (!userId) return res.status(400).json({ error: "Se requiere el userId desde el frontend." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado en Firebase." });

        const companyId = userDoc.data().companyId;
        if (!companyId) return res.status(400).json({ error: "Este usuario aún no tiene una empresa registrada." });

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.data();
        const currentAgentsCount = companyData.currentAgentsCount || 0;
        const planId = companyData.planId;

        const planDoc = await db.collection('PLANS').doc(planId).get();
        const maxAgents = planDoc.exists ? (planDoc.data().max_agents || 1) : 1;

        if (currentAgentsCount >= maxAgents) {
            return res.status(403).json({
                error: `Has alcanzado el límite de agentes activos de tu plan (${maxAgents}). Elimina uno existente para continuar.`
            });
        }


        const phoneMode = dataFrontend.phoneMode || 'new';
        const allPhonesSnapshot = await db.collection('PHONE_NUMBERS').where('companyId', '==', companyId).get();
        const totalPhones = allPhonesSnapshot.size;
        const availablePhones = allPhonesSnapshot.docs.filter(doc => doc.data().status === 'disponible');

        let phoneDocId = null;
        let numeroAsignado = '';
        let isNewPhone = false;
        let vapiPhoneIdForCall = null;

        if (phoneMode === 'reuse') {
            if (availablePhones.length === 0) {
                return res.status(400).json({ error: "No tienes números disponibles para reutilizar. Por favor, elige crear uno nuevo." });
            }
            const phoneDoc = availablePhones[0];
            phoneDocId = phoneDoc.id;
           numeroAsignado = phoneDoc.data().number;
            vapiPhoneIdForCall = phoneDoc.data().vapiPhoneId; 
            
            console.log(`♻️ Reciclando número: ${numeroAsignado} | Vapi ID: ${vapiPhoneIdForCall}`);
        } else {
            if (totalPhones >= maxAgents) {
                return res.status(403).json({
                    error: `Ya tienes el máximo de números telefónicos permitidos en tu plan (${maxAgents}). Por favor, selecciona la opción de reutilizar un número disponible.`
                });
            }
            isNewPhone = true;

            if (process.env.NODE_ENV !== 'production') {
                numeroAsignado = `+52${dataFrontend.state || '55'}555${Math.floor(1000 + Math.random() * 9000)}`;
                console.log(`🆕 [DEV] Asignando número de prueba: ${numeroAsignado}`);
            } else {
                console.log(`📞 Solicitando compra en Zadarma (Lada: ${dataFrontend.state || '55'})...`);
                try {
                    let ladaDeseada = dataFrontend.state || '55';

                
                    if (isNaN(ladaDeseada) || ladaDeseada.length < 2) {
                        ladaDeseada = '55';
                    }

                    const zadarmaRes = await comprarNumeroZadarma(ladaDeseada);

                    if (zadarmaRes.status !== 'success') {
                        console.error("❌ Zadarma rechazó la orden:", zadarmaRes);
                        return res.status(400).json({ error: "Zadarma no pudo procesar la compra. Revisa tu saldo.", details: zadarmaRes });
                    }
                    numeroAsignado = formatearNumeroE164(zadarmaRes.number);
                    console.log(`🔗 Vinculando el número ${numeroAsignado} a Vapi...`);

                    const vapiPhonePayload = {
                        provider: "sip",
                        number: numeroAsignado,
                        name: `Línea de ${dataFrontend.name}`,
                        credentialId: process.env.VAPI_ZADARMA_CREDENTIAL_ID
                    };

                    const vapiPhoneRes = await axios.post(
                        'https://api.vapi.ai/phone-number',
                        vapiPhonePayload,
                        { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
                    );
                    vapiPhoneIdForCall = vapiPhoneRes.data.id;
                    console.log(`✅ Número registrado en Vapi con ID: ${vapiPhoneIdForCall}`);

                } catch (error) {
                    console.error("❌ Error comprando/vinculando:", error.response?.data || error.message);
                    return res.status(500).json({ error: "Fallo al comprar o vincular el número." });
                }

            }
        }
        console.log(`🆕 Asignando NUEVO número: ${numeroAsignado}`);
       
       const { modeloFinal, proveedorFinal } = resolverModeloYProveedor(dataFrontend.vapiModelName || dataFrontend.modelId);
        const providerVoz = await resolverVoz(dataFrontend.voiceId, dataFrontend.voiceProvider);

        // 1️⃣ NUEVO: Extraemos las primeras 2 letras del idioma para que Deepgram no se rompa (ej. de "es-LATAM" saca "es")
        const rawLang = dataFrontend.languageVapi || dataFrontend.language || 'es';
        const cleanTranscriberLang = rawLang.toLowerCase().substring(0, 2);

        const vapiPayload = {
            name: dataFrontend.name || data.name,
            language: rawLang,
            
            // 2️⃣ NUEVO: Agregamos las "orejas" (Transcriber) forzándolo a usar el idioma limpio
            transcriber: {
                provider: "deepgram",
                model: "nova-2",
                language: cleanTranscriberLang
            },

            firstMessage: dataFrontend.firstMessage || `Hola, soy ${dataFrontend.name || data.name}.`,
            firstMessageInterruptionsEnabled: true,
            backgroundSound: "office",
            voice: {
                provider: dataFrontend.voiceProvider || data.voiceProvider,
                voiceId: dataFrontend.voiceId || data.voiceId,
                speed: 1,
                chunkPlan: {
                    enabled: true,
                    minCharacters: 30,
                    punctuationBoundaries: ".,!?:;"
                }
            },

            model: {
                provider: proveedorFinal,
                model: modeloFinal,
                temperature: 0.5,
                emotionRecognitionEnabled: true,
                messages: [{
                    role: "system",
                    content: `INSTRUCCIONES ESTRICTAS DE REALISMO:
- Eres ${dataFrontend.role || data.role}. Compórtate 100% como un experto humano. 
- NUNCA reveles que eres una inteligencia artificial. Si te preguntan, eres un representante humano de la empresa.
- Habla en párrafos MUY cortos (máximo 1 o 2 oraciones). Es una llamada telefónica, no un correo.
- JAMÁS uses listas (1., 2.), ni viñetas, ni negritas.
- Usa muletillas humanas ocasionales muy sutiles ("claro", "bueno", "mira", "te entiendo").
- Sé empático, cálido y sumamente profesional.
- Si te interrumpen, adáptate fluidamente sin pedir perdón de forma robótica.

Contexto del Agente: ${dataFrontend.prompt || data.prompt}`
                }]
            },

            backgroundSpeechDenoisingPlan: {
                smartDenoisingPlan: { enabled: true }
            },
            startSpeakingPlan: {
                waitSeconds: 0.7,
            },

            stopSpeakingPlan: {
                numWords: 1,
                voiceSeconds: 0.2,
                backoffSeconds: 1,
                acknowledgementPhrases: [
                    "ajá", "ok", "okey", "sí", "entiendo", "claro", "vale", "bien", "mhm", "exacto"
                ],
                interruptionPhrases: [
                    "espera", "alto", "no", "oye", "aguarda", "detente", "cancela", "pausa", "equivocado", "un momento"
                ]
            },

            server: {
                url: `${(process.env.WEBHOOK_URL || 'https://dorethea-unsyntactic-caylee.ngrok-free.dev').trim()}/api/agentes/webhook/vapi`
            }
        };


        if (dataFrontend.voiceId && providerVoz) {
            vapiPayload.voice = { provider: providerVoz, voiceId: dataFrontend.voiceId };
        }


        let vapiResponse;
        try {
            vapiResponse = await axios.post(
                'https://api.vapi.ai/assistant',
                vapiPayload,
                { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
            );
        } catch (vapiError) {
            console.error("❌ Error de Vapi en POST:", vapiError.response?.data || vapiError.message);
            return res.status(400).json({ error: "Error al crear en Vapi.", details: vapiError.response?.data || vapiError.message });
        }

        const vapiAssistantId = vapiResponse.data.id;
        console.log("✅ Instancia Vapi creada:", vapiAssistantId);


        if (vapiPhoneIdForCall) {
            console.log(`🔗 Vinculando el teléfono ${vapiPhoneIdForCall} al Agente ${vapiAssistantId} en Vapi...`);
            try {
                // PATCH al teléfono en Vapi para asignarle el assistantId recién creado
                await axios.patch(
                    `https://api.vapi.ai/phone-number/${vapiPhoneIdForCall}`,
                    { assistantId: vapiAssistantId },
                    { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
                );
                console.log("✅ Teléfono vinculado al agente exitosamente en Vapi.");
            } catch (linkError) {
                console.error("⚠️ Advertencia: No se pudo vincular el número al agente en Vapi:", linkError.response?.data || linkError.message);
            }
        }

        // 4️⃣ GUARDAR TODO EN FIREBASE (Batch)

        const batch = db.batch();
        const agentRef = db.collection('AGENTS').doc();
        const campaignRef = db.collection('CAMPAIGNS').doc();

        batch.set(agentRef, {
            companyId: companyId,
            name: dataFrontend.name,
            role: dataFrontend.role,
            modelProvider: proveedorFinal,
            vapiModelName: modeloFinal,
            vapiAssistantId: vapiAssistantId,
            voiceId: dataFrontend.voiceId,
            voiceProvider: providerVoz,
            languaje: dataFrontend.languageVapi,
            prompt: dataFrontend.prompt,
            status: 'activo',
            createdAt: FieldValue.serverTimestamp()
        });


        if (isNewPhone) {
            const newPhoneRef = db.collection('PHONE_NUMBERS').doc();
            phoneDocId = newPhoneRef.id;
            batch.set(newPhoneRef, {
                companyId: companyId,
                agentId: agentRef.id,
                number: numeroAsignado,
                vapiPhoneId: vapiPhoneIdForCall,
                providerId: process.env.NODE_ENV !== 'production' ? 'mock_zadarma' : 'zadarma',
                friendlyName: `Línea de ${dataFrontend.name}`,
                isDefault: true,
                status: 'active',
                purchasedAt: FieldValue.serverTimestamp()
            });
        } else {
            const existingPhoneRef = db.collection('PHONE_NUMBERS').doc(phoneDocId);
            batch.update(existingPhoneRef, {
                agentId: agentRef.id,
                friendlyName: `Línea de ${dataFrontend.name}`,
                status: 'active',
                isDefault: true
            });
        }

        batch.set(campaignRef, {
            companyId: companyId,
            agentId: agentRef.id,
            scheduledStartTime: dataFrontend.startTime || '09:00',
            dailyEndTime: dataFrontend.endTime || '18:00',
            totalContacts: dataFrontend.contactos ? dataFrontend.contactos.length : 0,
            completedCalls: 0,
            status: 'active'
        });

        if (dataFrontend.contactos && Array.isArray(dataFrontend.contactos)) {
            dataFrontend.contactos.forEach(contacto => {
                const contactRef = db.collection('CONTACTS').doc();
                batch.set(contactRef, {
                    companyId: companyId,
                    campaignId: campaignRef.id,
                    agentId: agentRef.id,
                    phoneNumber: contacto.telefono,
                    clientName: contacto.nombre,
                    customData: {},
                    status: 'pending',
                    lastCallId: null
                });
            });
        }

        batch.update(companyDoc.ref, { currentAgentsCount: FieldValue.increment(1) });

        await batch.commit();

        console.log("🎉 Despliegue completado con éxito.");

        const MODO_DEMO_SIP = process.env.NODE_ENV !== 'production';

        if (dataFrontend.contactos && dataFrontend.contactos.length > 0) {

            let contactosParaLlamar = [];

            if (MODO_DEMO_SIP) {
                console.log("⚠️ Ejecutando en MODO DEMO: Forzando desvío a SIP de Zadarma");

                contactosParaLlamar = dataFrontend.contactos.map(contacto => ({
                    ...contacto,
                    telefonoReal: contacto.telefono,
                    telefono: "sip:553110-100@pbx.zadarma.com",
                    isSandbox: true
                }));
            } else {
                console.log("🟢 Ejecutando en MODO PRODUCCIÓN: Llamadas a números reales");

                contactosParaLlamar = dataFrontend.contactos.map(contacto => ({
                    ...contacto,
                    isSandbox: false
                }));
            }


            lanzarCampanaLlamadas(vapiAssistantId, contactosParaLlamar, companyId, userId, vapiPhoneIdForCall);
        }

        res.status(201).json({ success: true, agentId: agentRef.id });

    } catch (error) {
        console.error('❌ Error en despliegue:', error.response?.data || error.message);
        res.status(500).json({ error: "Error interno" });
    }
};





exports.editarAgente = async (req, res) => {
    try {
        const { agentId } = req.params;
        const dataFrontend = req.body;
        const userId = req.query.userId || dataFrontend.userId;

        if (!userId || !agentId) return res.status(400).json({ error: "Faltan parámetros (userId o agentId)." });

        console.log(`✏️ Iniciando EDICIÓN de agente: ${agentId}`);

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });

        const companyId = userDoc.data().companyId;
        const agentRef = db.collection('AGENTS').doc(agentId);
        const agentDoc = await agentRef.get();

        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        const agentData = agentDoc.data();
        if (agentData.companyId !== companyId) return res.status(403).json({ error: "No tienes permiso para editar." });


        const { modeloFinal, proveedorFinal } = resolverModeloYProveedor(dataFrontend.vapiModelName || dataFrontend.modelId);
        const providerVoz = await resolverVoz(dataFrontend.voiceId || agentData.voiceId, dataFrontend.voiceProvider || agentData.voiceProvider);

        if (agentData.vapiAssistantId) {
            const patchPayload = {
                name: dataFrontend.name,
                firstMessage: dataFrontend.firstMessage || `Hola, soy ${dataFrontend.name}.`,
                language: dataFrontend.languageVapi || dataFrontend.language || 'es',
                model: {
                    provider: proveedorFinal,
                    model: modeloFinal,
                    messages: [{ role: "system", content: `Eres un experto en ${dataFrontend.role}. Instrucciones: ${dataFrontend.prompt}` }]
                }
            };

            if (dataFrontend.voiceId && providerVoz) {
                patchPayload.voice = { provider: providerVoz, voiceId: dataFrontend.voiceId };
            }

            try {
                await axios.patch(
                    `https://api.vapi.ai/assistant/${agentData.vapiAssistantId}`,
                    patchPayload,
                    { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
                );
                console.log("✅ Vapi actualizado con éxito.");
            } catch (vapiError) {
                console.error("❌ Error de Vapi en PATCH:", vapiError.response?.data || vapiError.message);
                return res.status(400).json({ error: "Error al actualizar en Vapi.", details: vapiError.response?.data || vapiError.message });
            }
        }

        const batch = db.batch();

        batch.update(agentRef, {
            name: dataFrontend.name,
            role: dataFrontend.role,
            modelProvider: proveedorFinal,
            vapiModelName: modeloFinal,
            voiceId: dataFrontend.voiceId || agentData.voiceId,
            voiceProvider: providerVoz,
            languaje: dataFrontend.languageVapi || dataFrontend.language,
            prompt: dataFrontend.prompt || "",
            firstMessage: dataFrontend.firstMessage || "",
            updatedAt: FieldValue.serverTimestamp()
        });

        const campaignsSnapshot = await db.collection('CAMPAIGNS').where('agentId', '==', agentId).get();
        if (!campaignsSnapshot.empty) {
            campaignsSnapshot.docs.forEach(doc => {
                batch.update(doc.ref, {
                    scheduledStartTime: dataFrontend.startTime || '09:00',
                    dailyEndTime: dataFrontend.endTime || '18:00',
                    updatedAt: FieldValue.serverTimestamp()
                });
            });
        }

        await batch.commit();
        res.status(200).json({ success: true, message: "Agente actualizado correctamente." });

    } catch (error) {
        console.error("❌ Error crítico en edición:", error.response?.data || error.message);
        res.status(500).json({ error: "Error interno al editar el agente." });
    }
};

exports.obtenerAgentes = async (req, res) => {
    try {
        const userId = req.query.userId;
        if (!userId) return res.status(400).json({ error: "Se requiere el userId para obtener los agentes." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });

        const companyId = userDoc.data().companyId;
        const agentsSnapshot = await db.collection('AGENTS').where('companyId', '==', companyId).orderBy('createdAt', 'desc').get();
        const agentesFormateados = [];

        for (const doc of agentsSnapshot.docs) {
            const agentData = doc.data();
            let phoneNumber = "No asignado";

            const phoneSnapshot = await db.collection('PHONE_NUMBERS').where('agentId', '==', doc.id).limit(1).get();
            if (!phoneSnapshot.empty) {
                phoneNumber = phoneSnapshot.docs[0].data().number;
            }

            agentesFormateados.push({
                id: doc.id,
                name: agentData.name || "Agente sin nombre",
                role: agentData.role || "General",
                model: agentData.vapiModelName || agentData.modelProvider || 'Desconocido',
                phone: phoneNumber,
                status: agentData.status === 'activo' ? 'online' : 'offline',
                calls: agentData.completedCalls || 0,
                prompt: agentData.prompt || "",
                language: agentData.languaje || "es",
                voiceId: agentData.voiceId || ""
            });
        }

        res.status(200).json({ success: true, data: agentesFormateados });

    } catch (error) {
        console.error("❌ Error al obtener agentes:", error);
        res.status(500).json({ error: "Error interno al obtener los agentes" });
    }
};

exports.eliminarAgente = async (req, res) => {
    try {
        const { agentId } = req.params;
        const userId = req.query.userId;

        if (!userId || !agentId) return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });

        const companyId = userDoc.data().companyId;
        const agentRef = db.collection('AGENTS').doc(agentId);
        const agentDoc = await agentRef.get();

        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        const agentData = agentDoc.data();
        if (agentData.companyId !== companyId) return res.status(403).json({ error: "No tienes permiso." });

        if (agentData.vapiAssistantId) {
            try {
                await axios.delete(`https://api.vapi.ai/assistant/${agentData.vapiAssistantId}`, {
                    headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` }
                });
            } catch (vapiError) {
                console.error("⚠️ Error borrando en Vapi (ignorado)");
            }
        }

        const batch = db.batch();
        const phoneSnapshot = await db.collection('PHONE_NUMBERS').where('agentId', '==', agentId).get();

        if (!phoneSnapshot.empty) {
            phoneSnapshot.docs.forEach(doc => {
                batch.update(doc.ref, { status: 'disponible', isDefault: false, agentId: FieldValue.delete() });
            });
        }

        const contactsSnapshot = await db.collection('CONTACTS').where('agentId', '==', agentId).get();
        if (!contactsSnapshot.empty) contactsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

        const campaignsSnapshot = await db.collection('CAMPAIGNS').where('agentId', '==', agentId).get();
        if (!campaignsSnapshot.empty) campaignsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

        const companyRef = db.collection('COMPANIES').doc(companyId);
        batch.update(companyRef, { currentAgentsCount: FieldValue.increment(-1) });

        batch.delete(agentRef);
        await batch.commit();

        res.status(200).json({ success: true, message: "Agente eliminado." });

    } catch (error) {
        console.error("❌ Error al eliminar agente:", error);
        res.status(500).json({ error: "Error interno al eliminar el agente." });
    }
};

exports.checkAvailablePhones = async (req, res) => {
    try {
        const userId = req.query.userId;
        if (!userId) return res.status(400).json({ error: "Se requiere userId." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });

        const companyId = userDoc.data().companyId;
        const phoneSnapshot = await db.collection('PHONE_NUMBERS')
            .where('companyId', '==', companyId)
            .where('status', '==', 'disponible')
            .get();

        res.status(200).json({ success: true, availableCount: phoneSnapshot.size });

    } catch (error) {
        console.error("Error al revisar teléfonos:", error);
        res.status(500).json({ error: "Error interno" });
    }
};






exports.getAgentDashboardOverview = async (req, res) => {
    try {
        const { agentId } = req.params;
        const userId = req.query.userId;

        if (!agentId || !userId) {
            return res.status(400).json({ error: "Faltan parámetros (userId o agentId)" });
        }

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado" });
        const agentData = agentDoc.data();

        if (agentData.companyId !== companyId) {
            return res.status(403).json({ error: "No tienes permiso para ver este agente" });
        }

        // Buscar el teléfono asignado al agente
        const phoneSnapshot = await db.collection('PHONE_NUMBERS').where('agentId', '==', agentId).limit(1).get();
        const phone = phoneSnapshot.empty ? "No asignado" : phoneSnapshot.docs[0].data().number;

        // Buscar la campaña principal para sacar el horario
        const campaignSnapshot = await db.collection('CAMPAIGNS').where('agentId', '==', agentId).limit(1).get();
        let schedule = "No definido";
        if (!campaignSnapshot.empty) {
            const campaignData = campaignSnapshot.docs[0].data();
            schedule = `${campaignData.scheduledStartTime || '09:00'} - ${campaignData.dailyEndTime || '18:00'}`;
        }

        // 🌟 NUEVO: Sacamos las estadísticas reales que el Webhook está inyectando en el Agente
        const totalCalls = agentData.completedCalls || 0;
        const totalSpent = agentData.totalSpent ? parseFloat(agentData.totalSpent.toFixed(4)) : 0;

        const responseData = {
            id: agentId,
            name: agentData.name || "Agente",
            role: agentData.role || "General",
            status: agentData.status === 'activo' ? 'Online' : 'Offline',
            phone: phone,
            calls: totalCalls,           // Tomamos el conteo real y exacto
            totalSpent: totalSpent,      // Mandamos el costo total consumido por este agente
            model: agentData.vapiModelName || agentData.modelProvider || 'Desconocido',
            voiceId: agentData.voiceId || "Por defecto",
            schedule: schedule,
        };

        res.status(200).json({ success: true, data: responseData });

    } catch (error) {
        console.error("❌ Error obteniendo overview del dashboard:", error);
        res.status(500).json({ error: "Error interno al cargar el dashboard." });
    }
};





exports.getSandboxStatus = async (req, res) => {
    try {
        const { userId } = req.query;
        console.log("Datos recibidos:", req.query);
        if (!userId) return res.status(400).json({ error: "userId requerido" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });

        const userData = userDoc.data();
        const companyId = userData.companyId;
        let usedSeconds = 0;

        if (companyId) {
            const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
            console.log("Datos obtenidos de compania", companyDoc)

            if (companyDoc.exists && companyDoc.data().planId !== null) {
                const companyData = companyDoc.data();
                usedSeconds = companyData.sandboxSecondsCompany || 0;
            } else if (companyDoc.exists && companyDoc.data().planId === null) {
                usedSeconds = userData.sandboxSecondsUsed || 0;
            } else {
                usedSeconds = 0;
            }
        } else {
            usedSeconds = userData.sandboxSecondsUsed || 0;
        }

        res.status(200).json({
            usedMinutes: (usedSeconds / 60).toFixed(2),
            totalMinutes: SANDBOX_LIMIT_MINUTES,
            remainingMinutes: Math.max(0, (SANDBOX_LIMIT_SECONDS - usedSeconds) / 60).toFixed(2),
            canCall: usedSeconds < SANDBOX_LIMIT_SECONDS
        });
    } catch (error) {
        console.error("❌ Error en getSandboxStatus:", error);
        res.status(500).json({ error: "Error interno" });
    }
};




exports.crearAgenteSandbox = async (req, res) => {
    try {
        const data = req.body;

        const userId = req.query.userId;
        if (!userId) return res.status(400).json({ error: "Falta userId" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        const { modeloFinal, proveedorFinal } = resolverModeloYProveedor(data.modelId);
        const baseLang = (data.language || 'es').toLowerCase().substring(0, 2);
        const greetings = {
            es: `Hola, soy ${data.name}. ¿En qué puedo ayudarte hoy?`,
            en: `Hi, I'm ${data.name}. How can I help you today?`,
            pt: `Olá, eu sou ${data.name}. Como posso ajudar hoje?`,
            fr: `Bonjour, je suis ${data.name}. Comment puis-je vous aider aujourd'hui ?`,
            de: `Hallo, ich bin ${data.name}. Wie kann ich heute helfen?`,
            it: `Ciao, sono ${data.name}. Come posso aiutarti oggi?`,
            ja: `こんにちは、${data.name}です。今日はどのようなご用件でしょうか？`
        };
        const firstMessageDynamic = greetings[baseLang] || greetings['en'];

        const vapiPayload = {
            name: data.name,
            language: baseLang,

            firstMessage: firstMessageDynamic,

            model: {
                provider: proveedorFinal,
                model: modeloFinal,
                messages: [
                    {
                        role: "system",
                        content: `You must respond ONLY in the language associated with this locale code: ${data.language}.\n\n${data.prompt}`,
                    },
                ],
            },

            voice: {
                provider: data.voiceProvider,
                voiceId: data.voiceId,
            },

            metadata: {
                companyId: companyId || null,
                userId: userId,
                isSandbox: true,
                language: data.language,
            },

            server: {
                url: `${process.env.WEBHOOK_URL.trim()}/api/agentes/webhook/vapi`,
            },
        };

        const vapiResponse = await axios.post(
            "https://api.vapi.ai/assistant",
            vapiPayload,
            {
                headers: {
                    Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}`,
                },
            }
        );

        res.status(200).json({
            success: true,
            assistantId: vapiResponse.data.id,
        });

    } catch (error) {
        console.error("❌ Error en creación del agente:", error.response?.data || error.message);
        res.status(500).json({ error: "Error al crear el agente" });
    }
};




// exports.vapiWebhook = async (req, res) => {
//     try {
//         const payload = req.body;
//         console.log('📨 WEBHOOK RAW:', JSON.stringify(payload, null, 2).slice(0, 2000));


//         if (!payload || (!payload.message && !payload.type)) {
//             console.log('⚠️ Webhook: payload vacío o sin estructura reconocida');
//             return res.status(200).send('OK');
//         }

//         const msg = payload.message || payload;
//         const eventType = msg.type;
//         const call = msg.call || {};
//         const metadata = call.metadata || call.assistantOverrides?.metadata || msg.assistant?.metadata || {};
//         const customerPhone = call.customer?.number;

//         console.log('📨 Webhook evento:', eventType);
//         console.log('📨 Webhook metadata:', JSON.stringify(metadata));
//         console.log('📨 Webhook isSandbox:', metadata.isSandbox);
//         console.log('📨 Webhook assistantId:', msg.assistantId || call.assistantId);
//         console.log('📨 Webhook duration:', msg.duration);


//         if (eventType === 'status-update' && msg.status === 'in-progress') {
//             if (!metadata.isSandbox && customerPhone) {
//                 const contactsRef = await db.collection('CONTACTS').where('phoneNumber', '==', customerPhone).get();
//                 if (!contactsRef.empty) {
//                     const batch = db.batch();
//                     contactsRef.docs.forEach(doc => batch.update(doc.ref, {
//                         status: 'En llamada',
//                         updatedAt: FieldValue.serverTimestamp()
//                     }));
//                     await batch.commit();
//                 }
//             }
//         }


//         if (eventType === 'end-of-call-report') {

//             const startedAt = call.startedAt ? new Date(call.startedAt).getTime() : null;
//             const endedAt = call.endedAt ? new Date(call.endedAt).getTime() : null;
//             const calcDuration = (startedAt && endedAt) ? Math.round((endedAt - startedAt) / 1000) : 0;
//             const duration = msg.durationSeconds || msg.duration || call.duration || call.durationSeconds || calcDuration || 0;
//             console.log('📨 Duration debug:', { 'msg.durationSeconds': msg.durationSeconds, 'msg.duration': msg.duration, 'call.duration': call.duration, 'call.durationSeconds': call.durationSeconds, calcDuration, finalDuration: duration });
//             const companyId = metadata.companyId;
//             const agentId = metadata.agentId;

//             if (metadata.isSandbox) {
//                 const sandboxUserId = metadata.userId;

//                 if (companyId) {
//                     console.log(`🧪 Sandbox: Empresa ${companyId} consumió ${duration}s.`);
//                     await db.collection('COMPANIES').doc(companyId).update({
//                         sandboxSecondsCompany: FieldValue.increment(duration)
//                     });
//                 } else if (sandboxUserId) {
//                     console.log(`🧪 Sandbox: Usuario ${sandboxUserId} (sin empresa) consumió ${duration}s.`);
//                     await db.collection('USERS').doc(sandboxUserId).update({
//                         sandboxSecondsUsed: FieldValue.increment(duration)
//                     });
//                 }

//                 const assistantIdToDelete = msg.assistantId || call.assistantId;
//                 if (assistantIdToDelete) {
//                     try {
//                         await axios.delete(`https://api.vapi.ai/assistant/${assistantIdToDelete}`, {
//                             headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` }
//                         });
//                         console.log(`🧹 Sandbox Limpio: Asistente efímero destruido.`);
//                     } catch (e) {
//                         console.error("⚠️ Error borrando asistente temporal:", e.response?.data || e.message);
//                     }
//                 }
//             }

//             // 2. 📞 LÓGICA DE PRODUCCIÓN (Registro en CRM real)
//             if (!metadata.isSandbox && customerPhone) {
//                 const endedReason = msg.endedReason;
//                 const cost = msg.cost || 0;

//                 let callSentiment = 'Neutro';
//                 if (msg.analysis && msg.analysis.successEvaluation) {
//                     const evalRaw = String(msg.analysis.successEvaluation).toLowerCase();
//                     if (evalRaw.includes('happy') || evalRaw.includes('positive') || evalRaw.includes('true')) {
//                         callSentiment = 'Feliz';
//                     } else if (evalRaw.includes('angry') || evalRaw.includes('negative') || evalRaw.includes('false')) {
//                         callSentiment = 'Enojado';
//                     }
//                 }

//                 let finalStatus = 'Cliente';
//                 if (endedReason === 'customer-did-not-answer') finalStatus = 'No contesta';
//                 if (endedReason === 'voicemail') finalStatus = 'Buzón';
//                 if (endedReason === 'customer-hung-up') finalStatus = 'Rechazo';

//                 const batch = db.batch();

//                 const contactsRef = await db.collection('CONTACTS')
//                     .where('phoneNumber', '==', customerPhone)
//                     .where('companyId', '==', companyId).get();

//                 if (!contactsRef.empty) {
//                     contactsRef.docs.forEach(doc => {
//                         batch.update(doc.ref, {
//                             status: finalStatus,
//                             lastCallDuration: duration,
//                             lastCallCost: cost,
//                             sentiment: callSentiment,
//                             updatedAt: FieldValue.serverTimestamp()
//                         });
//                     });
//                 }

//                 if (agentId) {
//                     const agentRef = db.collection('AGENTS').doc(agentId);
//                     batch.update(agentRef, {
//                         completedCalls: FieldValue.increment(1),
//                         totalSpent: FieldValue.increment(cost)
//                     });
//                 }

//                 await batch.commit();
//                 console.log(`✅ Prod: Llamada finalizada para ${customerPhone}. Estado: ${finalStatus}`);
//             }
//         }

//         res.status(200).send('OK');
//     } catch (error) {
//         console.error("❌ Error Crítico en Webhook:", error);
//         res.status(500).send('Error');
//     }
// };

exports.vapiWebhook = async (req, res) => {
    try {
        const payload = req.body;
        if (!payload || (!payload.message && !payload.type)) return res.status(200).send('OK');

        const msg = payload.message || payload;
        const eventType = msg.type;
        const call = msg.call || {};
        const metadata = call.metadata || call.assistantOverrides?.metadata || msg.assistant?.metadata || {};
        
        const customerPhone = call.customer?.number || msg.customer?.number || call.customer?.sipUri || metadata?.phoneNumber;
        console.log(`📨 Webhook: ${eventType} | Cliente: ${customerPhone} | Estado: ${msg.status}`);

        let phoneVariants = [];
        if (customerPhone) {
            const cleanPhone = customerPhone.replace(/\D/g, ''); 
            const localPhone = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone; 
            phoneVariants = [...new Set([customerPhone, localPhone, `+52${localPhone}`, cleanPhone, `+${cleanPhone}`])];
        }

        const companyId = metadata.companyId;
        const vapiAssistantId = msg.assistantId || call.assistantId; 

        // =======================================================
        // 1️⃣ EVENTOS EN TIEMPO REAL ("En llamada")
        // =======================================================
        if (eventType === 'status-update' && (msg.status === 'in-progress' || msg.status === 'ringing')) {
            if (phoneVariants.length > 0 && companyId) {
                // Buscamos por teléfono para que Firebase no crashee
                const contactsRef = await db.collection('CONTACTS').where('phoneNumber', 'in', phoneVariants).get();

                if (!contactsRef.empty) {
                    const batch = db.batch();
                    let updated = false;
                    
                    contactsRef.docs.forEach(doc => {
                        // 🚨 TU REGLA DE ORO: Validar que el contacto pertenezca a esta empresa
                        if (doc.data().companyId === companyId) {
                            batch.update(doc.ref, {
                                status: 'En llamada',
                                updatedAt: FieldValue.serverTimestamp()
                            });
                            updated = true;
                        }
                    });

                    if (updated) {
                        await batch.commit();
                        console.log("✅ CONTACTO ACTUALIZADO: Monitor 'En llamada' encendido en el Frontend.");
                    }
                }
            }
        }

        // =======================================================
        // 2️⃣ AL TERMINAR LA LLAMADA (GUARDAR HISTORIAL Y CERRAR)
        // =======================================================
        if (eventType === 'end-of-call-report') {
            const duration = msg.durationSeconds || call.durationSeconds || msg.duration || call.duration || 0;

            if (metadata.isSandbox) {
                const sandboxUserId = metadata.userId;
                if (companyId) await db.collection('COMPANIES').doc(companyId).update({ sandboxSecondsCompany: FieldValue.increment(duration) });
                else if (sandboxUserId) await db.collection('USERS').doc(sandboxUserId).update({ sandboxSecondsUsed: FieldValue.increment(duration) });
                
                if (vapiAssistantId) {
                    try { await axios.delete(`https://api.vapi.ai/assistant/${vapiAssistantId}`, { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }); } 
                    catch (e) {}
                }
            } 
            
            if (phoneVariants.length > 0 && companyId) {
                const endedReason = msg.endedReason || call.endedReason;
                const cost = msg.cost || call.cost || 0;
                const summary = msg.analysis?.summary || call.summary || "Sin resumen.";
                const transcript = msg.artifact?.transcript || call.transcript || "Sin transcripción.";
                const recordingUrl = msg.artifact?.recordingUrl || call.recordingUrl || null;

                let callSentiment = 'Neutro';
                if (msg.analysis?.successEvaluation) {
                    const evalRaw = String(msg.analysis.successEvaluation).toLowerCase();
                    if (evalRaw.includes('happy') || evalRaw.includes('positive') || evalRaw.includes('true')) callSentiment = 'Feliz';
                    else if (evalRaw.includes('angry') || evalRaw.includes('negative') || evalRaw.includes('false')) callSentiment = 'Enojado';
                }

                let finalStatus = 'Llamada Completada'; 
                if (endedReason === 'customer-did-not-answer') finalStatus = 'No contestó';
                else if (endedReason === 'customer-busy') finalStatus = 'Ocupado';
                else if (endedReason === 'voicemail') finalStatus = 'Buzón de voz';
                else if (endedReason === 'customer-hung-up') finalStatus = 'Cliente colgó';
                else if (endedReason === 'silence-timed-out') finalStatus = 'Silencio (No habló)'; 
                else if (endedReason === 'assistant-hung-up') finalStatus = 'IA colgó (Fin natural)';
                else if (endedReason && endedReason.includes('error')) finalStatus = 'Error de conexión';

                const batch = db.batch();

                const callLogRef = db.collection('CALL_LOGS').doc();
                batch.set(callLogRef, {
                    companyId: companyId,
                    vapiAssistantId: vapiAssistantId || null,
                    phoneNumber: customerPhone,
                    clientName: metadata.nombreCliente || "Cliente",
                    durationSeconds: duration,
                    cost: cost,
                    status: finalStatus,
                    endedReason: endedReason,
                    summary: summary,
                    transcript: transcript,
                    recordingUrl: recordingUrl,
                    sentiment: callSentiment,
                    createdAt: FieldValue.serverTimestamp()
                });

                // Apagar el monitor validando la empresa
                const contactsRef = await db.collection('CONTACTS').where('phoneNumber', 'in', phoneVariants).get();
                if (!contactsRef.empty) {
                    contactsRef.docs.forEach(doc => {
                        if (doc.data().companyId === companyId) {
                            batch.update(doc.ref, {
                                status: finalStatus,
                                lastCallDuration: duration,
                                lastCallCost: cost,
                                sentiment: callSentiment,
                                lastCallId: callLogRef.id,
                                updatedAt: FieldValue.serverTimestamp()
                            });
                        }
                    });
                }

                if (vapiAssistantId) {
                    const agentQuery = await db.collection('AGENTS').where('vapiAssistantId', '==', vapiAssistantId).get();
                    if (!agentQuery.empty) {
                        agentQuery.docs.forEach(doc => {
                            batch.update(doc.ref, {
                                completedCalls: FieldValue.increment(1),
                                totalSpent: FieldValue.increment(cost)
                            });
                        });
                    }
                }

                await batch.commit();
                console.log(`✅ Llamada finalizada y procesada. Estatus final: ${finalStatus}`);
            }
        }
        res.status(200).send('OK');
    } catch (error) {
        console.error("❌ Error Crítico en Webhook:", error);
        res.status(500).send('Error');
    }
};




























exports.vapiWebhook = async (req, res) => {
    try {
        const payload = req.body;
        console.log("Dato recibidos de vapi", payload)
        if (!payload || (!payload.message && !payload.type)) return res.status(200).send('OK');

        const msg = payload.message || payload;
        const eventType = msg.type;
        const call = msg.call || {};
        const metadata = call.metadata || call.assistantOverrides?.metadata || msg.assistant?.metadata || {};

        const customerPhone = call.customer?.number || msg.customer?.number || call.customer?.sipUri || metadata?.phoneNumber;
        console.log(`📨 Webhook: ${eventType} | Cliente: ${customerPhone} | Estado: ${msg.status}`);


        let localPhone = null;
        let phoneVariants = [];

        if (customerPhone) {
            const cleanPhone = customerPhone.replace(/\D/g, '');
            localPhone = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone;
            // Volvemos a generar el arreglo que Firebase necesita para buscar
            phoneVariants = [...new Set([customerPhone, localPhone, `+52${localPhone}`, cleanPhone, `+${cleanPhone}`])];
        }


        if (eventType === 'transcript' && localPhone) {
            const clientsViendoEstaLlamada = activeStreams.get(localPhone);
            if (clientsViendoEstaLlamada && clientsViendoEstaLlamada.size > 0) {
                const speaker = msg.role === 'user' ? 'CLIENTE' : 'IA';
                const payloadSSE = `data: ${JSON.stringify({
                    type: speaker,
                    msg: msg.transcript,
                    time: new Date().toLocaleTimeString('es-MX', { hour12: false })
                })}\n\n`;
                clientsViendoEstaLlamada.forEach(cliente => {
                    cliente.write(payloadSSE);
                });
            }

            return res.status(200).send('OK');
        }

        const companyId = metadata.companyId;
        const vapiAssistantId = msg.assistantId || call.assistantId;


        if (eventType === 'status-update' && (msg.status === 'in-progress' || msg.status === 'ringing')) {
            if (phoneVariants.length > 0 && companyId) {

                const contactsRef = await db.collection('CONTACTS')
                    .where('companyId', '==', companyId)
                    .where('phoneNumber', 'in', phoneVariants)
                    .get();
                if (!contactsRef.empty) {
                    const batch = db.batch();
                    let updated = false;

                    contactsRef.docs.forEach(doc => {

                        if (doc.data().companyId === companyId) {
                            batch.update(doc.ref, {
                                status: 'En llamada',
                                updatedAt: FieldValue.serverTimestamp()
                            });
                            updated = true;
                        }
                    });

                    if (updated) {
                        await batch.commit();
                        console.log("✅ CONTACTO ACTUALIZADO: Monitor 'En llamada' encendido en el Frontend.");
                    }
                }
            }
        }

        if (eventType === 'end-of-call-report') {
            const duration = msg.durationSeconds || call.durationSeconds || msg.duration || call.duration || 0;

            if (metadata.isSandbox) {
                const sandboxUserId = metadata.userId;
                if (companyId) await db.collection('COMPANIES').doc(companyId).update({ sandboxSecondsCompany: FieldValue.increment(duration) });
                else if (sandboxUserId) await db.collection('USERS').doc(sandboxUserId).update({ sandboxSecondsUsed: FieldValue.increment(duration) });

                if (vapiAssistantId) {
                    try { await axios.delete(`https://api.vapi.ai/assistant/${vapiAssistantId}`, { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }); }
                    catch (e) { }
                }
            }

            if (phoneVariants.length > 0 && companyId) {
                const endedReason = msg.endedReason || call.endedReason;
                const cost = msg.cost || call.cost || 0;
                const summary = msg.analysis?.summary || call.summary || "Sin resumen.";
                const transcript = msg.artifact?.transcript || call.transcript || "Sin transcripción.";
                const recordingUrl = msg.artifact?.recordingUrl || call.recordingUrl || null;


                const structuredData = msg.analysis?.structuredData || call.analysis?.structuredData || {};
                const quiereCita = structuredData.solicitoCita === true;
                const resumenCita = structuredData.resumenInteres || "Sin detalles específicos.";

                let callSentiment = 'Neutro';
                if (msg.analysis?.successEvaluation) {
                    const evalRaw = String(msg.analysis.successEvaluation).toLowerCase();
                    if (evalRaw.includes('happy') || evalRaw.includes('positive') || evalRaw.includes('true')) callSentiment = 'Feliz';
                    else if (evalRaw.includes('angry') || evalRaw.includes('negative') || evalRaw.includes('false')) callSentiment = 'Enojado';
                }

                let finalStatus = 'Llamada Completada';
                if (endedReason === 'customer-did-not-answer') finalStatus = 'No contestó';
                else if (endedReason === 'customer-busy') finalStatus = 'Ocupado';
                else if (endedReason === 'voicemail') finalStatus = 'Buzón de voz';
                else if (endedReason === 'customer-hung-up') finalStatus = 'Cliente colgó';
                else if (endedReason === 'silence-timed-out') finalStatus = 'Silencio (No habló)';
                else if (endedReason === 'assistant-hung-up') finalStatus = 'IA colgó (Fin natural)';
                else if (endedReason && endedReason.includes('error')) finalStatus = 'Error de conexión';
                else if (endedReason === 'customer-ended-call') finalStatus = 'Cliente colgó';


                const esLlamadaExitosa = ['Llamada Completada', 'Cliente colgó', 'IA colgó (Fin natural)'].includes(finalStatus);
                if (esLlamadaExitosa && quiereCita) {
                    finalStatus = 'Cita Solicitada ✅';
                }
                const batch = db.batch();

                const callLogRef = db.collection('CALL_LOGS').doc();
                batch.set(callLogRef, {
                    companyId: companyId,
                    vapiAssistantId: vapiAssistantId || null,
                    phoneNumber: customerPhone,
                    clientName: metadata.nombreCliente || "Cliente",
                    durationSeconds: duration,
                    cost: cost,
                    status: finalStatus,
                    endedReason: endedReason,
                    summary: summary,
                    transcript: transcript,
                    recordingUrl: recordingUrl,
                    sentiment: callSentiment,
                    citaSolicitada: quiereCita,
                    citaResumen: resumenCita,
                    createdAt: FieldValue.serverTimestamp()
                });


                const contactsRef = await db.collection('CONTACTS').where('phoneNumber', 'in', phoneVariants).get();
                if (!contactsRef.empty) {
                    contactsRef.docs.forEach(doc => {
                        if (doc.data().companyId === companyId) {
                            batch.update(doc.ref, {
                                status: finalStatus,
                                lastCallDuration: duration,
                                lastCallCost: cost,
                                sentiment: callSentiment,
                                lastCallId: callLogRef.id,
                                requiereAtencionManual: quiereCita,
                                motivoAtencion: quiereCita ? resumenCita : null,

                                updatedAt: FieldValue.serverTimestamp()
                            });
                        }
                    });
                }

                const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
                const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

                if (vapiAssistantId) {
                    const agentQuery = await db.collection('AGENTS').where('vapiAssistantId', '==', vapiAssistantId).get();

                    // Donde ya tienes esto:
                    agentQuery.docs.forEach(doc => {
                        batch.update(doc.ref, {
                            completedCalls: FieldValue.increment(1),
                            totalSpent: FieldValue.increment(cost),
                            citasAgendadas: quiereCita ? FieldValue.increment(1) : FieldValue.increment(0),

                            // ── AGREGA ESTO ──────────────────────────────────────────
                            // KPIs pre-calculados para no leer 1000 contactos en el dashboard
                            'kpis.completadas': ESTADOS_EXITO.includes(finalStatus) ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.fallidas': ESTADOS_FALLIDOS.includes(finalStatus) ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.feliz': callSentiment === 'Feliz' ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.neutro': callSentiment === 'Neutro' ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.enojado': callSentiment === 'Enojado' ? FieldValue.increment(1) : FieldValue.increment(0),
                            // ─────────────────────────────────────────────────────────
                        });
                    });

                }

                await batch.commit();
                console.log(`✅ Llamada finalizada y procesada. Estatus final: ${finalStatus}`);
                if (quiereCita) {
                    console.log(`🎉 ¡CITA ATRAPADA! Detalles: ${resumenCita}`);
                }
            }
        }
        res.status(200).send('OK');

    } catch (error) {
        console.error("❌ Error Crítico en Webhook:", error);
        res.status(500).send('Error');
    }
};
