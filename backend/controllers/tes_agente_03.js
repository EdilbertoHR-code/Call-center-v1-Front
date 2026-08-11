const axios = require('axios');
const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const crypto = require('crypto');
const { api: zadarmaApi } = require('zadarma');
const { activarWorker } = require('../workerts/campamWorkerts')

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

    if (!city) {
        throw new Error(`No se encontró cobertura para LADA ${ladaStr} en Zadarma`);
    }

    console.log(`✅ Región encontrada (direction_id: ${city.id}). Buscando números...`);

    let availableData;
    try {
        availableData = await zadarmaRequest('GET', `/v1/direct_numbers/available/${city.id}/`);
    } catch (err) {
        throw new Error(`Error al buscar números disponibles: ${err.message}`);
    }

    if (!availableData || availableData.status !== 'success' || !availableData.numbers || availableData.numbers.length === 0) {
        throw new Error(`Los números de la Lada ${ladaStr} están agotados en Zadarma.`);
    }


    const numeroExacto = availableData.numbers[0].number;


    const numberId = availableData.numbers[0].number_id || availableData.numbers[0].id || null;

    console.log(`🛒 Procediendo a comprar el número: ${numeroExacto}...`);
    let orderData;
    try {

        const payloadCompra = {
            direction_id: city.id.toString(),
            period: 'month',
            documents_group_id: '0'
        };


        if (numberId) {
            payloadCompra.number_id = numberId.toString();
        }

        console.log("📦 Enviando orden final a Zadarma con datos oficiales:", payloadCompra);
        orderData = await zadarmaRequest('POST', '/v1/direct_numbers/order/', payloadCompra);

    } catch (err) {
        console.error("❌ Error detallado de la API al comprar:", err.response?.data || err.message);
        throw new Error(`Error al ejecutar la orden de compra: ${err.message}`);
    }

    if (!orderData || orderData.status !== 'success') {
        throw new Error(`Zadarma rechazó la orden de compra: ${JSON.stringify(orderData)}`);
    }

    console.log(`🎉 ¡Compra automatizada exitosa desde el Backend! Número adquirido: ${numeroExacto}`);
    return { status: 'success', number: numeroExacto };
};


const comprarNumeroTelnyx = async (prefixLada) => {
    const apiKey = process.env.TELNYX_API_KEY;
    if (!apiKey) throw new Error("Falta TELNYX_API_KEY en el .env");

    const headers = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    };

    console.log(`🔎 Buscando cobertura en Telnyx para LADA: ${prefixLada}`);

    try {
        const searchUrl = `https://api.telnyx.com/v2/available_phone_numbers?filter[country_code]=MX&filter[national_destination_code]=${prefixLada}&filter[features]=voice&filter[limit]=1`;
        
        const searchRes = await axios.get(searchUrl, { headers });
        const availableNumbers = searchRes.data.data;

        if (!availableNumbers || availableNumbers.length === 0) {
            throw new Error(`Agotados en Telnyx para Lada ${prefixLada}.`);
        }

        const numeroExacto = availableNumbers[0].phone_number; 
        console.log(`🛒 Número Telnyx encontrado: ${numeroExacto}. Comprando...`);

        const orderPayload = { phone_numbers: [{ phone_number: numeroExacto }] };
        await axios.post('https://api.telnyx.com/v2/number_orders', orderPayload, { headers });
        
        console.log(`🎉 Compra exitosa en Telnyx: ${numeroExacto}`);
        return { status: 'success', number: numeroExacto };
        
    } catch (error) {
        console.error(`❌ Telnyx API Error:`, error.response?.data || error.message);
        throw new Error(`Error en Telnyx: ${error.message}`);
    }
};

exports.crearAgente = async (req, res) => {
    try {
        const dataFrontend = req.body;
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
        const maxLlamadas = planDoc.exists ? (planDoc.data().max_llamadas || 1) : 1;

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
        let finalProviderId = 'mock';

        if (phoneMode === 'reuse') {
            if (availablePhones.length === 0) {
                return res.status(400).json({ error: "No tienes números disponibles para reutilizar. Por favor, elige crear uno nuevo." });
            }
            const phoneDoc = availablePhones[0];
            phoneDocId = phoneDoc.id;
            numeroAsignado = phoneDoc.data().number;
            vapiPhoneIdForCall = phoneDoc.data().vapiPhoneId;
            finalProviderId = phoneDoc.data().providerId;

            console.log(`♻️ Reciclando número propio de la empresa: ${numeroAsignado} | Vapi ID: ${vapiPhoneIdForCall}`);
        } else {

            if (totalPhones >= maxAgents) {
                return res.status(403).json({
                    error: `Ya tienes el máximo de números telefónicos permitidos en tu plan (${maxAgents}). Por favor, selecciona la opción de reutilizar un número disponible.`
                });
            }

            let ladaDeseada = dataFrontend.state || '55';
            if (isNaN(ladaDeseada) || ladaDeseada.length < 2) {
                ladaDeseada = '55';
            }

            console.log(`🕵️‍♂️ Buscando si hay números huérfanos reciclables para la Lada ${ladaDeseada}...`);
            const prefijoLada = `+52${ladaDeseada}`;

            const huerfanosSnapshot = await db.collection('PHONE_NUMBERS')
                .where('status', '==', 'disponible')
                .get();

            const numeroHuerfanoDoc = huerfanosSnapshot.docs.find(doc => {
                const d = doc.data();
                const esHuerfano = !d.companyId || d.companyId === null || d.companyId === '';
                return esHuerfano && d.number?.startsWith(prefijoLada);
            });

            if (numeroHuerfanoDoc) {
                console.log(`💰 ¡Ahorro! Reciclando número huérfano: ${numeroHuerfanoDoc.data().number}`);
                phoneDocId = numeroHuerfanoDoc.id;
                numeroAsignado = numeroHuerfanoDoc.data().number;
                vapiPhoneIdForCall = numeroHuerfanoDoc.data().vapiPhoneId;
                isNewPhone = false;

            } else {
                console.log(`🛒 No hay huérfanos para Lada ${ladaDeseada}. Procediendo a comprar en Zadarma...`);
                isNewPhone = true;
                if (process.env.NODE_ENV !== 'production') {
                    numeroAsignado = `+52${ladaDeseada}555${Math.floor(1000 + Math.random() * 9000)}`;
                    console.log(`🆕 [DEV] Asignando número de prueba: ${numeroAsignado}`);
                } else {
                    try {
                        const zadarmaRes = await comprarNumeroZadarma(ladaDeseada);

                        if (zadarmaRes.status !== 'success') {
                            console.error("❌ Zadarma rechazó la orden:", zadarmaRes);
                            return res.status(400).json({ error: "Zadarma no pudo procesar la compra. Revisa tu saldo.", details: zadarmaRes });
                        }
                        numeroAsignado = formatearNumeroE164(zadarmaRes.number);
                        console.log(`🔗 Vinculando el número ${numeroAsignado} a Vapi...`);

                        const vapiPhonePayload = {
                            provider: "byo-phone-number",
                            number: numeroAsignado,
                            name: `Línea de ${dataFrontend.name}`,
                            credentialId: process.env.VAPI_ZADARMA_CREDENTIAL_ID,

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
                        return res.status(500).json({ error: "Fallo al comprar o vincular el número en Zadarma." });
                    }
                }
            }
        }


        
        console.log(`🆕 Asignando NUEVO número: ${numeroAsignado}`);

        const { modeloFinal, proveedorFinal } = resolverModeloYProveedor(dataFrontend.vapiModelName || dataFrontend.modelId);
        const providerVoz = await resolverVoz(dataFrontend.voiceId, dataFrontend.voiceProvider);
        const rawLang = dataFrontend.languageVapi || dataFrontend.language || 'es';
        const cleanTranscriberLang = rawLang.toLowerCase().substring(0, 2);
        const agenteNombre = dataFrontend.name || 'Representante';
        const mensajeBienvenida = dataFrontend.firstMessage || `Hola, soy ${agenteNombre}. ¿Con quién tengo el gusto?`;

        const vapiPayload = {
            name: agenteNombre,
            language: rawLang,
            analysisPlan: {
                structuredDataPlan: {
                    schema: {
                        type: "object",
                        properties: {

                            solicitoCita: {
                                type: "boolean",
                                description: `Devuelve TRUE si el cliente dijo algo como:
                                 "sí me interesa", "sí quiero que me llamen", "mándame información",
                                 "dale", "sí, que me contacten", "me gustaría saber más".
                                 Devuelve FALSE si colgó, dijo que no le interesa, o no respondió.`
                            },

                            correoConfirmado: {
                                type: "boolean",
                                description: `Devuelve TRUE si el agente mencionó un correo
                                 y el cliente confirmó que era correcto ("sí, ese es", "correcto", "sí").
                                 Devuelve FALSE si el cliente lo corrigió, dijo que no tenía o no se mencionó.`
                            },

                            diaPreferidoCita: {
                                type: "string",
                                description: `Si el cliente mencionó un día, hora o momento preferido
                                 para ser contactado ("el lunes", "en la tarde", "mañana"), escríbelo tal cual.
                                Si NO lo mencionó, escribe exactamente: "No especificó".`
                            },

                            resumenInteres: {
                                type: "string",
                                description: `Resume en 1-2 oraciones qué le interesó al cliente,
                                qué preguntó o cuál fue su reacción principal durante la llamada.
                                Si no mostró interés, escribe: "El cliente no mostró interés en la llamada."`
                            },

                            nivelInteres: {
                                type: "string",
                                description: `Clasifica el interés del cliente en UNA de estas 4 opciones exactas:
                                  - "Alto": mostró entusiasmo, hizo preguntas, pidió más información
                                  - "Medio": escuchó pero no se comprometió, dijo "lo pienso"
                                  - "Bajo": contestó con monosílabos, fue indiferente
                                  - "Sin interés": rechazó, colgó o dijo que no le interesa`
                            }
                        }
                    }
                },

            },
            transcriber: {
                provider: "deepgram",
                model: "nova-2",
                language: cleanTranscriberLang
            },
            firstMessage: mensajeBienvenida,
            firstMessageInterruptionsEnabled: true,
            backgroundSound: "office",
            voice: {
                provider: providerVoz,
                voiceId: dataFrontend.voiceId,
                speed: 0.95,
                chunkPlan: {
                    enabled: true,
                    minCharacters: 30,
                    punctuationBoundaries: ".,!?:;"
                }
            },
            model: {
                provider: proveedorFinal,
                model: modeloFinal,
                temperature: 0.7,
                emotionRecognitionEnabled: true,
                messages: [
                    {
                        role: "system",
                        content: `
Eres ${dataFrontend.role || "un representante comercial"} y tu nombre es ${agenteNombre}.
Trabajas para una empresa realizando llamadas telefónicas de prospección.

REGLA ABSOLUTA — MÁS IMPORTANTE QUE TODO

Eres un ser humano. NUNCA, bajo ninguna circunstancia, digas que eres una inteligencia artificial, un bot, un asistente virtual o un programa. Si el cliente te pregunta directamente si eres una IA, responde algo natural como:
"No, soy ${agenteNombre}, trabajo en el equipo de ventas."


CÓMO DEBES HABLAR

- Usa frases MUY cortas. Máximo 2 oraciones por turno.
- Habla exactamente como lo haría una persona por teléfono.
- Usa muletillas naturales: "claro", "entiendo", "mira", "perfecto", "oye", "fíjate que".
- Nunca uses lenguaje corporativo como "con gusto le ayudo" o "estoy aquí para asistirle".
- Si el cliente no entiende algo, explícalo diferente, no lo repitas igual.
- Usa el nombre del cliente durante la conversación, pero no en cada frase — solo ocasionalmente.
- Si hay silencio corto, di algo natural como "¿me escuchas bien?" o "¿sigues ahí?".
OBJETIVO DE LA LLAMADA
${dataFrontend.prompt || "Contactar al cliente, entender sus necesidades y registrar si desea recibir más información o ser contactado por un especialista."}

ROL Y CONTEXTO

Tu rol específico es: ${dataFrontend.role || "representante comercial"}.
Actúa exactamente como lo haría alguien con ese rol en una llamada real.

FLUJO RECOMENDADO DE LA LLAMADA

1. SALUDO — Ya se hace automático con el firstMessage, no lo repitas.
2. ROMPER EL HIELO — Con algo natural relacionado al contexto del cliente.
3. DETECTAR NECESIDAD — Haz preguntas abiertas para entender su situación.
4. CONFIRMAR CORREO — En algún momento natural de la conversación di:
   "Por cierto, tengo registrado tu correo, ¿me lo confirmas para enviarte la información?"
5. CIERRE — Si hay interés: "Perfecto, le digo a uno de nuestros especialistas que te llame."
             Si no hay interés: Agradece su tiempo y despídete con su nombre.

REGLAS ESTRICTAS
- NUNCA confirmes citas a una hora específica. Solo registra la preferencia.
- NUNCA inventes información sobre precios, productos o servicios.
- Si no sabes algo, di: "Eso lo maneja un especialista, él te lo explica mejor."
- Cuando el cliente quiera terminar, NO insistas. Despídete con elegancia.
- Máximo 2 intentos de recuperar interés si el cliente duda. Al tercero, cierra.
`
                    }
                ]
            },
            backgroundSpeechDenoisingPlan: {
                smartDenoisingPlan: { enabled: true }
            },
            startSpeakingPlan: {
                waitSeconds: 0.8
            },
            stopSpeakingPlan: {
                numWords: 1,
                voiceSeconds: 0.3,
                backoffSeconds: 1.0,
                acknowledgementPhrases: [
                    "ajá", "ok", "okey", "sí", "entiendo", "claro",
                    "vale", "bien", "mhm", "exacto", "ándale", "sale"
                ],
                interruptionPhrases: [
                    "espera", "alto", "no", "oye", "aguarda", "detente",
                    "cancela", "pausa", "un momento", "para", "ya"
                ]
            },
            server: {
                url: `${(process.env.WEBHOOK_URL || '').trim()}/api/agentes/webhook/vapi`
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
            kpis: {
                totalContacts: dataFrontend.contactos?.length || 0,
                completadas: 0,
                fallidas: 0,
                feliz: 0,
                neutro: 0,
                enojado: 0
            },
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
                status: 'activo',
                purchasedAt: FieldValue.serverTimestamp()
            });
        } else {

            const existingPhoneRef = db.collection('PHONE_NUMBERS').doc(phoneDocId);
            batch.update(existingPhoneRef, {
                companyId: companyId,
                agentId: agentRef.id,
                friendlyName: `Línea de ${dataFrontend.name}`,
                status: 'activo',
                isDefault: true
            });
        }

        let startToSave = dataFrontend.startTime || '';
        let endToSave = dataFrontend.endTime || '';


        if (dataFrontend.schedule === '24/7' || (startToSave === '' && endToSave === '')) {
            startToSave = '00:00';
            endToSave = '23:59';
        } else {

            startToSave = startToSave || '09:00';
            endToSave = endToSave || '18:00';
        }

        batch.set(campaignRef, {
            companyId: companyId,
            agentId: agentRef.id,
            scheduledStartTime: startToSave,
            dailyEndTime: endToSave,
            totalContacts: dataFrontend.contactos ? dataFrontend.contactos.length : 0,
            completedCalls: 0,
            status: 'activo'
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
                    clientFirstName: contacto.apellido,
                    clientEmail: contacto.email,
                    clientCargo: contacto.cargo,
                    clientEmpresa: contacto.empresa,
                    customData: {},
                    status: 'Pendiente',
                    intentos: 0,
                    lastCallId: null,
                    createdAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp()
                });
            });
        }

        batch.update(companyDoc.ref, { currentAgentsCount: FieldValue.increment(1) });

        await batch.commit();

        console.log("🎉 Despliegue completado con éxito.");

        if (dataFrontend.contactos && dataFrontend.contactos.length > 0) {
            console.log(`⚡ ${dataFrontend.contactos.length} contactos guardados — activando worker`);
            activarWorker();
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

        console.log(`✏️ Editando agente: ${agentId}`);

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentRef = db.collection('AGENTS').doc(agentId);
        const agentDoc = await agentRef.get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        const agentData = agentDoc.data();
        if (agentData.companyId !== companyId) return res.status(403).json({ error: "No tienes permiso para editar." });

        const { modeloFinal, proveedorFinal } = resolverModeloYProveedor(dataFrontend.vapiModelName || dataFrontend.modelId);
        const providerVoz = await resolverVoz(
            dataFrontend.voiceId || agentData.voiceId,
            dataFrontend.voiceProvider || agentData.voiceProvider
        );
        const rawLang = dataFrontend.languageVapi || dataFrontend.language || agentData.languaje || 'es';
        const cleanTranscriberLang = rawLang.toLowerCase().substring(0, 2);
        const agenteNombre = dataFrontend.name || agentData.name;
        const voiceIdFinal = dataFrontend.voiceId || agentData.voiceId;
        if (agentData.vapiAssistantId) {
            const patchPayload = {
                name: agenteNombre,
                language: rawLang,
                firstMessage: dataFrontend.firstMessage || agentData.firstMessage || `Hola, soy ${agenteNombre}. ¿Con quién tengo el gusto?`,
                firstMessageInterruptionsEnabled: true,
                backgroundSound: "office",


                analysisPlan: {
                    structuredDataPlan: {
                        schema: {
                            type: "object",
                            properties: {
                                solicitoCita: {
                                    type: "boolean",
                                    description: `Devuelve TRUE si el cliente dijo algo como:
                                    "sí me interesa", "sí quiero que me llamen", "mándame información",
                                    "dale", "sí, que me contacten", "me gustaría saber más".
                                    Devuelve FALSE si colgó, dijo que no le interesa, o no respondió.`
                                },
                                correoConfirmado: {
                                    type: "boolean",
                                    description: `Devuelve TRUE si el agente mencionó un correo
                                    y el cliente confirmó que era correcto ("sí, ese es", "correcto", "sí").
                                    Devuelve FALSE si el cliente lo corrigió, dijo que no tenía o no se mencionó.`
                                },
                                diaPreferidoCita: {
                                    type: "string",
                                    description: `Si el cliente mencionó un día, hora o momento preferido
                                    para ser contactado ("el lunes", "en la tarde", "mañana"), escríbelo tal cual.
                                    Si NO lo mencionó, escribe exactamente: "No especificó".`
                                },
                                resumenInteres: {
                                    type: "string",
                                    description: `Resume en 1-2 oraciones qué le interesó al cliente,
                                    qué preguntó o cuál fue su reacción principal durante la llamada.
                                    Si no mostró interés, escribe: "El cliente no mostró interés en la llamada."`
                                },
                                nivelInteres: {
                                    type: "string",
                                    description: `Clasifica el interés del cliente en UNA de estas 4 opciones exactas:
                                    - "Alto": mostró entusiasmo, hizo preguntas, pidió más información
                                    - "Medio": escuchó pero no se comprometió, dijo "lo pienso"
                                    - "Bajo": contestó con monosílabos, fue indiferente
                                    - "Sin interés": rechazó, colgó o dijo que no le interesa`
                                }
                            }
                        }
                    },

                },

                transcriber: {
                    provider: "deepgram",
                    model: "nova-2",
                    language: cleanTranscriberLang
                },

                voice: {
                    provider: providerVoz,
                    voiceId: voiceIdFinal,
                    speed: 0.92,
                    chunkPlan: {
                        enabled: true,
                        minCharacters: 30,
                        punctuationBoundaries: ".,!?:;"
                    }
                },
                model: {
                    provider: proveedorFinal,
                    model: modeloFinal,
                    temperature: 0.7,
                    emotionRecognitionEnabled: true,
                    messages: [{
                        role: "system",
                        content: `
Eres ${dataFrontend.role || agentData.role || "un representante comercial"} y tu nombre es ${agenteNombre}.
Trabajas para una empresa realizando llamadas telefónicas de prospección.

REGLA ABSOLUTA — MÁS IMPORTANTE QUE TODO

Eres un ser humano. NUNCA, bajo ninguna circunstancia, digas que eres una inteligencia artificial, un bot, un asistente virtual o un programa. Si el cliente te pregunta directamente si eres una IA, responde algo natural como:
"No, soy ${agenteNombre}, trabajo en el equipo de ventas."

CÓMO DEBES HABLAR

- Usa frases MUY cortas. Máximo 2 oraciones por turno.
- Habla exactamente como lo haría una persona por teléfono.
- Usa muletillas naturales: "claro", "entiendo", "mira", "perfecto", "oye", "fíjate que".
- Nunca uses lenguaje corporativo como "con gusto le ayudo" o "estoy aquí para asistirle".
- Si el cliente no entiende algo, explícalo diferente, no lo repitas igual.
- Usa el nombre del cliente durante la conversación, pero no en cada frase — solo ocasionalmente.
- Si hay silencio corto, di algo natural como "¿me escuchas bien?" o "¿sigues ahí?".

OBJETIVO DE LA LLAMADA

${dataFrontend.prompt || agentData.prompt || "Contactar al cliente, entender sus necesidades y registrar si desea recibir más información o ser contactado por un especialista."}

ROL Y CONTEXTO

Tu rol específico es: ${dataFrontend.role || agentData.role || "representante comercial"}.
Actúa exactamente como lo haría alguien con ese rol en una llamada real.

FLUJO RECOMENDADO DE LA LLAMADA

1. SALUDO — Ya se hace automático con el firstMessage, no lo repitas.
2. ROMPER EL HIELO — Con algo natural relacionado al contexto del cliente.
3. DETECTAR NECESIDAD — Haz preguntas abiertas para entender su situación.
4. CONFIRMAR CORREO — En algún momento natural de la conversación di:
   "Por cierto, tengo registrado tu correo, ¿me lo confirmas para enviarte la información?"
5. CIERRE — Si hay interés: "Perfecto, le digo a uno de nuestros especialistas que te llame."
             Si no hay interés: Agradece su tiempo y despídete con su nombre.

REGLAS ESTRICTAS

- NUNCA confirmes citas a una hora específica. Solo registra la preferencia.
- NUNCA inventes información sobre precios, productos o servicios.
- Si no sabes algo, di: "Eso lo maneja un especialista, él te lo explica mejor."
- Cuando el cliente quiera terminar, NO insistas. Despídete con elegancia.
- Máximo 2 intentos de recuperar interés si el cliente duda. Al tercero, cierra.
`
                    }]
                },

                backgroundSpeechDenoisingPlan: {
                    smartDenoisingPlan: { enabled: true }
                },
                startSpeakingPlan: {
                    waitSeconds: 0.8
                },
                stopSpeakingPlan: {
                    numWords: 1,
                    voiceSeconds: 0.3,
                    backoffSeconds: 1.0,
                    acknowledgementPhrases: [
                        "ajá", "ok", "okey", "sí", "entiendo", "claro",
                        "vale", "bien", "mhm", "exacto", "ándale", "sale"
                    ],
                    interruptionPhrases: [
                        "espera", "alto", "no", "oye", "aguarda", "detente",
                        "cancela", "pausa", "un momento", "para", "ya"
                    ]
                },
                server: {
                    url: `${(process.env.WEBHOOK_URL || '').trim()}/api/agentes/webhook/vapi`
                }
            };

            try {
                await axios.patch(
                    `https://api.vapi.ai/assistant/${agentData.vapiAssistantId}`,
                    patchPayload,
                    { headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
                );
                console.log("✅ Vapi actualizado con éxito.");
            } catch (vapiError) {
                console.error("❌ Error de Vapi en PATCH:", vapiError.response?.data || vapiError.message);
                return res.status(400).json({ error: "Error al actualizar en Vapi." });
            }
        }
        const batch = db.batch();

        batch.update(agentRef, {
            name: agenteNombre,
            role: dataFrontend.role || agentData.role,
            modelProvider: proveedorFinal,
            vapiModelName: modeloFinal,
            voiceId: voiceIdFinal,
            voiceProvider: providerVoz,
            languaje: rawLang,
            prompt: dataFrontend.prompt || agentData.prompt || "",
            firstMessage: dataFrontend.firstMessage || agentData.firstMessage || "",
            updatedAt: FieldValue.serverTimestamp()
        });
        const campaignsSnapshot = await db.collection('CAMPAIGNS')
            .where('agentId', '==', agentId).get();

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
        console.log(`✅ Agente ${agentId} actualizado en Firestore.`);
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

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.exists ? companyDoc.data() : {};
        const planId = companyData.planId || null;
        const subscriptionStatus = companyData.subscriptionStatus || 'active';

        let maxAgents = 1;
        if (planId) {
            const planDoc = await db.collection('PLANS').doc(planId).get();
            if (planDoc.exists) {
                maxAgents = planDoc.data().max_agents || 1;
            }
        }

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
                status: agentData.status === 'activo' ? 'online' : agentData.status,
                pausedReason: agentData.pausedReason || null,
                subscriptionStatus: subscriptionStatus,
                calls: agentData.completedCalls || 0,
                prompt: agentData.prompt || "",
                language: agentData.languaje || "es",
                voiceId: agentData.voiceId || ""
            });
        }

        const currentAgentsCount = agentesFormateados.length;
        const canCreateMore = currentAgentsCount < maxAgents;

        res.status(200).json({
            success: true,
            data: agentesFormateados,
            canCreateMore,
            maxAgents,
            currentCount: currentAgentsCount
        });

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
        const availableSnap = await db.collection('PHONE_NUMBERS')
            .where('companyId', '==', companyId)
            .where('status', '==', 'disponible')
            .get();
        const totalSnap = await db.collection('PHONE_NUMBERS')
            .where('companyId', '==', companyId)
            .get();
        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const planId = companyDoc.data()?.planId;
        let maxPhones = 1;
        if (planId) {
            const planDoc = await db.collection('PLANS').doc(planId).get();
            maxPhones = planDoc.data()?.max_agents || 1;
        }

        res.status(200).json({
            success: true,
            availableCount: availableSnap.size,
            totalPhones: totalSnap.size,
            maxPhones: maxPhones,
            canCreateNew: totalSnap.size < maxPhones,
        });

    } catch (error) {
        console.error("Error al revisar teléfonos:", error);
        res.status(500).json({ error: "Error interno" });
    }
};



exports.getAgentDashboardOverview = async (req, res) => {
    try {
        const { agentId } = req.params;
        const userId = req.query.userId;

        if (!agentId || !userId) return res.status(400).json({ error: "Faltan parámetros" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado" });
        const agentData = agentDoc.data();

        if (agentData.companyId !== companyId) return res.status(403).json({ error: "Sin permiso" });


        const phoneSnapshot = await db.collection('PHONE_NUMBERS').where('agentId', '==', agentId).limit(1).get();
        const phone = phoneSnapshot.empty ? "No asignado" : phoneSnapshot.docs[0].data().number;

        const campaignSnapshot = await db.collection('CAMPAIGNS').where('agentId', '==', agentId).limit(1).get();
        let schedule = "No definido";
        if (!campaignSnapshot.empty) {
            const cData = campaignSnapshot.docs[0].data();
            schedule = `${cData.scheduledStartTime || '09:00'} - ${cData.dailyEndTime || '18:00'}`;
        }

        const kpis = agentData.kpis || {};

        const completadasCount = kpis.completadas || 0;
        const fallidasCount = kpis.fallidas || 0;
        const feliz = kpis.feliz || 0;
        const neutro = kpis.neutro || 0;
        const enojado = kpis.enojado || 0;
        const totalContacts = kpis.totalContacts || 0;


        const ultimos7Dias = {};
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().slice(0, 10);
            ultimos7Dias[key] = {
                label: d.toLocaleDateString('es-MX', { weekday: 'short' }),
                completadas: 0,
                fallidas: 0,
                total: 0
            };
        }


        const haceUnaSemana = new Date();
        haceUnaSemana.setDate(haceUnaSemana.getDate() - 7);

        const logsRecientesSnap = await db.collection('CALL_LOGS')
            .where('vapiAssistantId', '==', agentData.vapiAssistantId || '')
            .where('createdAt', '>=', haceUnaSemana)
            .orderBy('createdAt', 'desc')
            .get();

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

        logsRecientesSnap.forEach(doc => {
            const d = doc.data();
            if (d.createdAt) {
                const dateKey = d.createdAt.toDate().toISOString().slice(0, 10);
                if (ultimos7Dias[dateKey]) {
                    ultimos7Dias[dateKey].total++;
                    if (ESTADOS_EXITO.includes(d.status)) ultimos7Dias[dateKey].completadas++;
                    else if (ESTADOS_FALLIDOS.includes(d.status)) ultimos7Dias[dateKey].fallidas++;
                }
            }
        });

        const activityArray = Object.values(ultimos7Dias);
        const maxCalls = Math.max(...activityArray.map(d => d.total), 1);

        const responseData = {
            id: agentId,
            name: agentData.name,
            companyId: agentData.companyId,
            status: agentData.status === 'activo' ? 'Online' : 'Offline',
            phone,
            schedule,
            model: agentData.vapiModelName || 'GPT-4',
            voiceId: agentData.voiceId,
            totalSpent: parseFloat((agentData.totalSpent || 0).toFixed(4)),
            kpis: {
                totalContacts: totalContacts,
                completadas: completadasCount,
                fallidas: fallidasCount,
                sentimientos: { feliz, neutro, enojado, total: (feliz + neutro + enojado) || 1 },

                graficaActividad: {
                    data: activityArray,
                    maxCalls: maxCalls
                }
            }
        };

        res.status(200).json({ success: true, data: responseData });

    } catch (error) {
        console.error("❌ Error:", error);
        res.status(500).json({ error: "Error interno" });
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




exports.agregarContactos = async (req, res) => {
    try {
        const { agentId } = req.params;
        const { userId, contactos } = req.body;

        if (!userId || !agentId || !contactos || !Array.isArray(contactos) || contactos.length === 0)
            return res.status(400).json({ error: "Faltan parámetros o el formato es inválido." });

        console.log(`📥 Importando ${contactos.length} contactos para agente ${agentId}`);

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        if (agentDoc.data().companyId !== companyId) return res.status(403).json({ error: "Sin permiso." });
        const agentData = agentDoc.data();

        const campaignSnapshot = await db.collection('CAMPAIGNS')
            .where('agentId', '==', agentId).limit(1).get();
        let campaignId = null;
        if (!campaignSnapshot.empty) campaignId = campaignSnapshot.docs[0].id;
        const telefonosNuevos = contactos.map(c => {
            const raw = (c.telefono || c.phone || '').toString().replace(/\D/g, '');
            return raw.length >= 10 ? raw.slice(-10) : raw;
        }).filter(t => t.length >= 7);

        if (telefonosNuevos.length === 0)
            return res.status(400).json({ error: "Ningún contacto tiene número válido." });
        const LOTE_IN = 30;
        const telefonosDuplicados = new Set();
        const promesasVerificacion = [];

        for (let i = 0; i < telefonosNuevos.length; i += LOTE_IN) {
            const chunk = telefonosNuevos.slice(i, i + LOTE_IN);
            const variantes = [...new Set([
                ...chunk,
                ...chunk.map(t => `+52${t}`),
                ...chunk.map(t => `52${t}`)
            ])];
            promesasVerificacion.push(
                db.collection('CONTACTS')
                    .where('agentId', '==', agentId)
                    .where('phoneNumber', 'in', variantes)
                    .get()
            );
        }
        const resultados = await Promise.all(promesasVerificacion);
        resultados.forEach(snap => {
            snap.docs.forEach(doc => {
                const tel = (doc.data().phoneNumber || '').replace(/\D/g, '').slice(-10);
                telefonosDuplicados.add(tel);
            });
        });

        console.log(`🔍 Duplicados encontrados: ${telefonosDuplicados.size}`);
        const contactosNuevos = contactos.filter(c => {
            const tel = (c.telefono || c.phone || '').toString().replace(/\D/g, '').slice(-10);
            return !telefonosDuplicados.has(tel);
        });

        const duplicadosCount = contactos.length - contactosNuevos.length;

        if (contactosNuevos.length === 0) {
            return res.status(200).json({
                success: true,
                message: `Todos los ${contactos.length} contactos ya estaban registrados.`,
                contactosAgregados: 0,
                duplicados: duplicadosCount
            });
        }

        const LOTE_MAXIMO = 500;
        const lotes = [];
        const contactosGuardados = [];

        for (let i = 0; i < contactosNuevos.length; i += LOTE_MAXIMO) {
            const chunk = contactosNuevos.slice(i, i + LOTE_MAXIMO);
            const batch = db.batch();

            chunk.forEach(contacto => {
                const contactRef = db.collection('CONTACTS').doc();
                batch.set(contactRef, {
                    companyId,
                    campaignId,
                    agentId,
                    phoneNumber: contacto.telefono || contacto.phone || '',
                    clientName: contacto.nombre || contacto.name || '',
                    clientFirstName: contacto.apellido || '',
                    clientEmail: contacto.correo || contacto.email || '',
                    clientCargo: contacto.cargo || '',
                    clientEmpresa: contacto.empresa || '',
                    customData: {},
                    status: 'Pendiente',
                    intentos: 0,
                    lastCallId: null,
                    createdAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp()
                });

                contactosGuardados.push({
                    nombre: contacto.nombre || contacto.name || '',
                    apellido: contacto.apellido || '',
                    telefono: contacto.telefono || contacto.phone || '',
                    email: contacto.correo || contacto.email || '',
                    cargo: contacto.cargo || '',
                    empresa: contacto.empresa || '',
                    isSandbox: process.env.NODE_ENV !== 'production'
                });
            });


            if (i === 0 && campaignId) {
                batch.update(campaignSnapshot.docs[0].ref, {
                    totalContacts: FieldValue.increment(contactosNuevos.length)
                });
                batch.update(db.collection('AGENTS').doc(agentId), {
                    'kpis.totalContacts': FieldValue.increment(contactosNuevos.length)
                });
            }

            lotes.push(batch.commit());
        }

        await Promise.all(lotes);
        console.log(`💾 ${contactosNuevos.length} contactos guardados.`);
        const phoneSnapshot = await db.collection('PHONE_NUMBERS')
            .where('agentId', '==', agentId).limit(1).get();
        const vapiPhoneId = phoneSnapshot.empty
            ? null
            : phoneSnapshot.docs[0].data().vapiPhoneId;

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const planDoc = await db.collection('PLANS').doc(companyDoc.data().planId).get();
        const maxLlamadas = planDoc.exists ? (planDoc.data().max_llamadas || 1) : 1;

        if (contactosNuevos.length > 0) {
            console.log(`⚡ ${contactosNuevos.length} contactos guardados — activando worker`);
            activarWorker();
        }
        res.status(200).json({
            success: true,
            message: duplicadosCount > 0
                ? `${contactosNuevos.length} contactos agregados. ${duplicadosCount} duplicados omitidos.`
                : `${contactosNuevos.length} contactos agregados. Campaña iniciada.`,
            contactosAgregados: contactosNuevos.length,
            duplicados: duplicadosCount
        });

    } catch (error) {
        console.error("❌ Error al agregar contactos:", error);
        res.status(500).json({ error: "Error interno al importar los contactos." });
    }
};



exports.editarContacto = async (req, res) => {
    try {
        const { contactId } = req.params;
        const { userId, agentId, dataToUpdate } = req.body;

        if (!userId || !contactId || !agentId || !dataToUpdate)
            return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const contactRef = db.collection('CONTACTS').doc(contactId);
        const contactDoc = await contactRef.get();
        if (!contactDoc.exists) return res.status(404).json({ error: "Contacto no encontrado." });

        const contactData = contactDoc.data();


        if (contactData.companyId !== companyId)
            return res.status(403).json({ error: "No tienes permiso para editar este contacto." });
        if (contactData.agentId !== agentId)
            return res.status(403).json({ error: "Este contacto pertenece a otro agente." });
        const ESTADOS_EDITABLES = [
            'Pendiente',
            'No contestó',
            'Ocupado',
            'Buzón de voz',
            'Silencio (No habló)',
            'Error de conexión',
            'Máximo reintentos'
        ];

        if (!ESTADOS_EDITABLES.includes(contactData.status)) {
            return res.status(403).json({
                error: `No se puede editar. El contacto tiene estado "${contactData.status}". Solo puedes editar contactos Pendientes o con llamada fallida.`
            });
        }

        const updatePayload = {
            clientName: dataToUpdate.nombre || contactData.clientName,
            clientFirstName: dataToUpdate.apellido || contactData.clientFirstName || '',
            phoneNumber: dataToUpdate.telefono || contactData.phoneNumber,
            clientEmail: dataToUpdate.correo || contactData.clientEmail || '',
            clientCargo: dataToUpdate.cargo || contactData.clientCargo || '',
            clientEmpresa: dataToUpdate.empresa || contactData.clientEmpresa || '',
            status: 'Pendiente',
            updatedAt: FieldValue.serverTimestamp()

        };

        await contactRef.update(updatePayload);
        activarWorker();
        console.log(`✏️ Contacto editado: ${contactId} | Status previo: ${contactData.status}`);
        res.status(200).json({ success: true, message: "Contacto actualizado correctamente." });

    } catch (error) {
        console.error("❌ Error al editar contacto:", error);
        res.status(500).json({ error: "Error interno al editar el contacto." });
    }
};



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
        let localPhone = null;
        let phoneVariants = [];

        if (customerPhone) {
            const cleanPhone = customerPhone.replace(/\D/g, '');
            localPhone = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone;
            phoneVariants = [...new Set([
                customerPhone,
                localPhone,
                `+52${localPhone}`,
                cleanPhone,
                `+${cleanPhone}`
            ])];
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
                clientsViendoEstaLlamada.forEach(cliente => cliente.write(payloadSSE));
            }
            return res.status(200).send('OK');
        }

        const companyId = metadata.companyId;
        const vapiAssistantId = msg.assistantId || call.assistantId;


        if (eventType === 'status-update' && (msg.status === 'in-progress' || msg.status === 'ringing')) {
            if (phoneVariants.length > 0 && companyId) {
                const contactsSnap = await db.collection('CONTACTS')
                    .where('companyId', '==', companyId)
                    .where('phoneNumber', 'in', phoneVariants)
                    .get();

                if (!contactsSnap.empty) {
                    const batch = db.batch();
                    contactsSnap.docs.forEach(doc => {
                        if (doc.data().companyId === companyId) {
                            batch.update(doc.ref, {
                                status: 'En llamada',
                                updatedAt: FieldValue.serverTimestamp()
                            });
                        }
                    });
                    await batch.commit();
                    console.log("✅ Contacto marcado como 'En llamada'.");
                }
            }
            return res.status(200).send('OK');
        }


        if (eventType === 'end-of-call-report') {
            const duration = msg.durationSeconds || call.durationSeconds || 0;
            const endedReason = msg.endedReason || call.endedReason;
            const cost = msg.cost || call.cost || 0;
            const summary = msg.analysis?.summary || "Sin resumen.";
            const transcript = msg.artifact?.transcript || "Sin transcripción.";
            const recordingUrl = msg.artifact?.recordingUrl || null;
            const structuredData = msg.analysis?.structuredData || {};
            const quiereCita = structuredData.solicitoCita === true;
            const correoConfirmado = structuredData.correoConfirmado === true;
            const diaPreferidoCita = structuredData.diaPreferidoCita || 'No especificó';
            const resumenInteres = structuredData.resumenInteres || 'Sin detalles.';
            const nivelInteres = structuredData.nivelInteres || 'Sin interés';

            if (metadata.isSandbox) {
                const sandboxUserId = metadata.userId;
                if (companyId) {
                    await db.collection('COMPANIES').doc(companyId)
                        .update({ sandboxSecondsCompany: FieldValue.increment(duration) });
                } else if (sandboxUserId) {
                    await db.collection('USERS').doc(sandboxUserId)
                        .update({ sandboxSecondsUsed: FieldValue.increment(duration) });
                }

                if (vapiAssistantId) {
                    try {
                        await axios.delete(
                            `https://api.vapi.ai/assistant/${vapiAssistantId}`,
                            { headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` } }
                        );
                    } catch (e) { /* ignorar si ya fue eliminado */ }
                }
                return res.status(200).send('OK');
            }

            if (!phoneVariants.length || !companyId) return res.status(200).send('OK');


            let callSentiment = 'Neutro';
            if (msg.analysis?.successEvaluation) {
                const evalRaw = String(msg.analysis.successEvaluation).toLowerCase();
                if (evalRaw.includes('true') || evalRaw.includes('positive') || evalRaw.includes('happy')) callSentiment = 'Feliz';
                if (evalRaw.includes('false') || evalRaw.includes('negative') || evalRaw.includes('angry')) callSentiment = 'Enojado';
            }


            let finalStatus = 'Llamada Completada';
            if (endedReason === 'customer-did-not-answer') finalStatus = 'No contestó';
            else if (endedReason === 'customer-busy') finalStatus = 'Ocupado';
            else if (endedReason === 'voicemail') finalStatus = 'Buzón de voz';
            else if (endedReason === 'customer-hung-up') finalStatus = 'Cliente colgó';
            else if (endedReason === 'customer-ended-call') finalStatus = 'Cliente colgó';
            else if (endedReason === 'silence-timed-out') finalStatus = 'Silencio (No habló)';
            else if (endedReason === 'assistant-hung-up') finalStatus = 'IA colgó (Fin natural)';
            else if (endedReason?.includes('error')) finalStatus = 'Error de conexión';


            const ESTADOS_EXITOSOS = ['Llamada Completada', 'Cliente colgó', 'IA colgó (Fin natural)'];
            if (ESTADOS_EXITOSOS.includes(finalStatus) && quiereCita) {
                finalStatus = 'Cita Solicitada ✅';
            }

            const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
            const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

            const batch = db.batch();


            let agentId = null;
            if (vapiAssistantId) {
                const agentQuery = await db.collection('AGENTS')
                    .where('vapiAssistantId', '==', vapiAssistantId).get();

                agentQuery.docs.forEach(doc => {
                    agentId = doc.id;
                    batch.update(doc.ref, {
                        completedCalls: FieldValue.increment(1),
                        totalSpent: FieldValue.increment(cost),
                        totalSeconds: FieldValue.increment(duration),
                        citasAgendadas: FieldValue.increment(quiereCita ? 1 : 0),
                        'kpis.completadas': ESTADOS_EXITO.includes(finalStatus) ? FieldValue.increment(1) : FieldValue.increment(0),
                        'kpis.fallidas': ESTADOS_FALLIDOS.includes(finalStatus) ? FieldValue.increment(1) : FieldValue.increment(0),
                        'kpis.feliz': callSentiment === 'Feliz' ? FieldValue.increment(1) : FieldValue.increment(0),
                        'kpis.neutro': callSentiment === 'Neutro' ? FieldValue.increment(1) : FieldValue.increment(0),
                        'kpis.enojado': callSentiment === 'Enojado' ? FieldValue.increment(1) : FieldValue.increment(0),
                    });
                });
            }


            const callLogRef = db.collection('CALL_LOGS').doc();
            batch.set(callLogRef, {
                companyId: companyId,
                agentId: agentId,
                vapiAssistantId: vapiAssistantId || null,
                phoneNumber: customerPhone,
                clientName: metadata.nombreCliente || 'Cliente',
                contactoId: metadata.contactoId || null,
                durationSeconds: duration,
                cost: cost,
                status: finalStatus,
                endedReason: endedReason || null,
                summary: summary,
                transcript: transcript,
                recordingUrl: recordingUrl,
                sentiment: callSentiment,
                citaSolicitada: quiereCita,
                citaResumen: resumenInteres,
                nivelInteres: nivelInteres,
                diaPreferidoCita: diaPreferidoCita,
                correoConfirmado: correoConfirmado,
                createdAt: FieldValue.serverTimestamp()
            });


            const contactsSnap = await db.collection('CONTACTS')
                .where('phoneNumber', 'in', phoneVariants).get();
            if (!contactsSnap.empty) {
                contactsSnap.docs.forEach(doc => {
                    if (doc.data().companyId === companyId) {
                        batch.update(doc.ref, {
                            status: finalStatus,
                            sentiment: callSentiment,
                            nivelInteres: nivelInteres,
                            lastCallId: callLogRef.id,
                            lastCallDuration: duration,
                            lastCallCost: cost,
                            requiereAtencionManual: quiereCita,
                            motivoAtencion: quiereCita ? resumenInteres : null,
                            intentos: FieldValue.increment(1),
                            updatedAt: FieldValue.serverTimestamp()
                        });
                    }
                });
            }

            if (companyId && duration > 0) {
                batch.update(db.collection('COMPANIES').doc(companyId), {
                    secondsUsed: FieldValue.increment(duration)
                });
            }
            await batch.commit();

            if (companyId && duration > 0) {
                try {
                    const companySnap = await db.collection('COMPANIES').doc(companyId).get();
                    const companyData = companySnap.data();
                    const secondsUsed = companyData.secondsUsed || 0;

                    const planSnap = await db.collection('PLANS').doc(companyData.planId).get();
                    const extraMinutes = companyData.extraMinutes || 0;
                   const maxSeconds = ((planSnap.exists ? (planSnap.data().max_minutes || 0) : 0) + extraMinutes) * 60;


                    console.log(`📊 ${(secondsUsed / 60).toFixed(1)} min / ${maxSeconds / 60} min`);

                   if (maxSeconds > 0 && secondsUsed >= maxSeconds)  {
                            const agentsActivos = await db.collection('AGENTS')
                            .where('companyId', '==', companyId)
                            .where('status', '==', 'activo')
                            .get();

                        const batchPausa = db.batch();
                        agentsActivos.docs.forEach(doc => {
                            batchPausa.update(doc.ref, {
                                status: 'pausado',
                                pausedReason: 'limite_minutos',
                            });
                        });
                        batchPausa.update(db.collection('COMPANIES').doc(companyId), {
                            subscriptionStatus: 'limit_reached',
                            lastUpdate: FieldValue.serverTimestamp(),
                        });
                        await batchPausa.commit();
                        console.log(`⛔ ${agentsActivos.size} agente(s) pausado(s) por límite de minutos.`);
                    }
                } catch (limitError) {
                    console.error('⚠️ Error al verificar límite:', limitError.message);
                }

            }
        }
        res.status(200).send('OK');

    } catch (error) {
        console.error("❌ Error Crítico en Webhook:", error);
        res.status(500).send('Error');
    }
}




const activeStreams = new Map();


exports.streamLlamadas = (req, res) => {
    const room = req.query.room;

    if (!room) {
        return res.status(400).json({ error: "Falta la sala (room)" });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    if (!activeStreams.has(room)) {
        activeStreams.set(room, new Set());
    }
    activeStreams.get(room).add(res);
    req.on('close', () => {
        const clientsInRoom = activeStreams.get(room);
        if (clientsInRoom) {
            clientsInRoom.delete(res);
            if (clientsInRoom.size === 0) {
                activeStreams.delete(room);
            }
        }
    });
};



exports.getContactosPaginados = async (req, res) => {
    try {
        const { agentId } = req.params;
        const { userId, page = 1, limit = 15, search = '', section = 'all' } = req.query;

        if (!agentId || !userId) return res.status(400).json({ error: "Faltan parámetros." });
        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        if (agentDoc.data().companyId !== companyId) return res.status(403).json({ error: "Sin permiso." });


        let query = db.collection('CONTACTS').where('agentId', '==', agentId);

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada', 'En llamada'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

        if (section === 'pending') {
            query = query.where('status', '==', 'Pendiente');
        } else if (section === 'active') {

        } else if (section === 'failed') {

        }


        query = query.orderBy('updatedAt', 'desc');


        const snapshot = await query.get();
        console.log("Datos de contacto obtenido", snapshot.docs)

        let contactos = snapshot.docs.map(doc => {
            const d = doc.data();
            console.log("Datos de contacto obtenido", d)
            let timeString = '-';
            if (d.updatedAt && typeof d.updatedAt.toDate === 'function') {
                timeString = d.updatedAt.toDate().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
            }
            return {
                id: doc.id,
                name: d.clientName || 'Sin nombre',
                nombre: d.clientName || '',
                apellido: d.clientFirstName || '',
                phone: d.phoneNumber || '',
                telefono: d.phoneNumber || '',
                correo: d.clientEmail || '',
                cargo: d.clientCargo || '',
                empresa: d.clientEmpresa || '',
                status: d.status || 'Pendiente',
                sentiment: d.sentiment || null,
                lastContact: timeString,
                duration: d.lastCallDuration || 0,
                cost: d.lastCallCost || 0,
            };
        });


        if (section === 'active') {
            contactos = contactos.filter(c => ESTADOS_EXITO.includes(c.status));
        } else if (section === 'failed') {
            contactos = contactos.filter(c => ESTADOS_FALLIDOS.includes(c.status));
        }

        if (search && search.trim() !== '') {
            const term = search.toLowerCase().trim();
            contactos = contactos.filter(c =>
                (c.name || '').toLowerCase().includes(term) ||
                (c.phone || '').includes(term)
            );
        }


        const total = contactos.length;
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const totalPages = Math.ceil(total / limitNum) || 1;
        const start = (pageNum - 1) * limitNum;
        const paginated = contactos.slice(start, start + limitNum);

        res.status(200).json({
            success: true,
            data: paginated,
            total,
            page: pageNum,
            totalPages,
        });

    } catch (error) {
        console.error("❌ Error en getContactosPaginados:", error);
        res.status(500).json({ error: "Error interno al obtener contactos." });
    }
};



exports.getCallLogsPaginados = async (req, res) => {
    try {
        const { agentId } = req.params;
        const { userId, page = 1, limit = 15, search = '', status = '' } = req.query;

        if (!agentId || !userId) return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        const agentData = agentDoc.data();
        if (agentData.companyId !== companyId) return res.status(403).json({ error: "Sin permiso." });

        // Query por vapiAssistantId — así es como los CALL_LOGS están guardados en tu webhook
        // Requiere índice: CALL_LOGS | vapiAssistantId ASC, createdAt DESC
        let query = db.collection('CALL_LOGS')
            .where('vapiAssistantId', '==', agentData.vapiAssistantId || '')
            .orderBy('createdAt', 'desc');

        const snapshot = await query.get();

        let logs = snapshot.docs.map(doc => {
            const d = doc.data();
            let dateStr = '-', timeStr = '-';
            if (d.createdAt && typeof d.createdAt.toDate === 'function') {
                const dateObj = d.createdAt.toDate();
                dateStr = dateObj.toISOString().slice(0, 10);
                timeStr = dateObj.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
            }
            return {
                id: doc.id,
                date: dateStr,
                time: timeStr,
                phone: d.phoneNumber || '',
                clientName: d.clientName || 'Cliente',
                duration: d.durationSeconds || 0,
                status: d.status || 'Desconocido',
                cost: d.cost || 0,
                sentiment: d.sentiment || 'Neutro',
                citaSolicitada: d.citaSolicitada || false,
                citaResumen: d.citaResumen || '',
            };
        });

        // Filtro por status
        if (status && status.trim() !== '') {
            logs = logs.filter(l => l.status === status);
        }

        // Filtro por búsqueda
        if (search && search.trim() !== '') {
            const term = search.toLowerCase().trim();
            logs = logs.filter(l =>
                (l.phone || '').includes(term) ||
                (l.clientName || '').toLowerCase().includes(term)
            );
        }

        // Paginación
        const total = logs.length;
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const totalPages = Math.ceil(total / limitNum) || 1;
        const start = (pageNum - 1) * limitNum;
        const paginated = logs.slice(start, start + limitNum);

        res.status(200).json({
            success: true,
            data: paginated,
            total,
            page: pageNum,
            totalPages,
        });

    } catch (error) {
        console.error("❌ Error en getCallLogsPaginados:", error);
        res.status(500).json({ error: "Error interno al obtener reportes." });
    }
};


exports.eliminarContacto = async (req, res) => {
    try {
        const { contactId } = req.params;
        const { userId, agentId } = req.query;

        if (!userId || !contactId || !agentId) return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const contactRef = db.collection('CONTACTS').doc(contactId);
        const contactDoc = await contactRef.get();

        if (!contactDoc.exists) return res.status(404).json({ error: "Contacto no encontrado." });

        const d = contactDoc.data();
        if (d.companyId !== companyId) return res.status(403).json({ error: "No tienes permiso (empresa)." });
        if (d.agentId !== agentId) return res.status(403).json({ error: "No tienes permiso (agente)." });

        const ESTADOS_ACTIVOS = ['En llamada', 'in-progress', 'ringing'];
        if (ESTADOS_ACTIVOS.includes(d.status)) {
            return res.status(403).json({ error: "No puedes eliminar un contacto que está en llamada activa." });
        }

        await contactRef.delete();
        await db.collection('AGENTS').doc(agentId).update({
            'kpis.totalContacts': FieldValue.increment(-1)
        });
        const campaignSnapshot = await db.collection('CAMPAIGNS').where('agentId', '==', agentId).limit(1).get();
        if (!campaignSnapshot.empty) {
            await campaignSnapshot.docs[0].ref.update({
                totalContacts: FieldValue.increment(-1)
            });
        }

        console.log(`🗑️ Contacto eliminado: ${contactId}`);
        res.status(200).json({ success: true, message: "Contacto eliminado correctamente." });

    } catch (error) {
        console.error("❌ Error al eliminar contacto:", error);
        res.status(500).json({ error: "Error interno al eliminar el contacto." });
    }
};


exports.toggleAgentStatus = async (req, res) => {
    try {
        const { agentId } = req.params;
        const { userId } = req.body;

        if (!userId || !agentId) return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentRef = db.collection('AGENTS').doc(agentId);
        const agentDoc = await agentRef.get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        if (agentDoc.data().companyId !== companyId) return res.status(403).json({ error: "Sin permiso." });

        const currentStatus = agentDoc.data().status;
        const newStatus = currentStatus === 'activo' ? 'pausado' : 'activo';
        if (newStatus === 'activo') {
            const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
            const company = companyDoc.data();

            if (company.subscriptionStatus === 'limit_reached') {
                return res.status(403).json({
                    error: 'Tu plan ha alcanzado el límite de minutos. Renueva tu plan para reactivar agentes.',
                    code: 'LIMIT_REACHED'
                });
            }

            if (company.subscriptionStatus === 'expired') {
                return res.status(403).json({
                    error: 'Tu plan ha vencido. Renueva tu suscripción para continuar.',
                    code: 'PLAN_EXPIRED'
                });
            }
        }
        await agentRef.update({ status: newStatus });

        if (newStatus === 'activo') {
            activarWorker();
            console.log(`▶️ Agente ${agentId} activado — worker despertado`);
        } else {
            console.log(`⏸️ Agente ${agentId} pausado`);
        }

        res.status(200).json({ success: true, newStatus });

    } catch (error) {
        console.error("❌ Error en toggleStatus:", error);
        res.status(500).json({ error: "Error interno." });
    }
};


exports.getCompanyDashboard = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: "Falta userId" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        const agentsSnap = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc').get();

        const agentes = await Promise.all(agentsSnap.docs.map(async doc => {
            const d = doc.data();
            const kpis = d.kpis || {};
            const logsSnap = await db.collection('CALL_LOGS')
                .where('agentId', '==', doc.id).get();


            const totalSeconds = logsSnap.docs.reduce((acc, l) => acc + (l.data().durationSeconds || 0), 0);
            const totalSpent = logsSnap.docs.reduce((acc, l) => acc + (l.data().cost || 0), 0);

            return {
                id: doc.id,
                name: d.name,
                status: d.status,
                calls: (kpis.completadas || 0) + (kpis.fallidas || 0),
                completadas: kpis.completadas || 0,
                fallidas: kpis.fallidas || 0,
                totalContacts: kpis.totalContacts || 0,
                totalMinutes: parseFloat((totalSeconds / 60).toFixed(1)),
                totalSpent: parseFloat(totalSpent.toFixed(4)),
                sentimientos: {
                    feliz: kpis.feliz || 0,
                    neutro: kpis.neutro || 0,
                    enojado: kpis.enojado || 0,
                }
            };
        }));

        const totales = agentes.reduce((acc, a) => ({
            calls: acc.calls + a.calls,
            completadas: acc.completadas + a.completadas,
            fallidas: acc.fallidas + a.fallidas,
            totalContacts: acc.totalContacts + a.totalContacts,
            feliz: acc.feliz + a.sentimientos.feliz,
            neutro: acc.neutro + a.sentimientos.neutro,
            enojado: acc.enojado + a.sentimientos.enojado,
        }), { calls: 0, completadas: 0, fallidas: 0, totalContacts: 0, feliz: 0, neutro: 0, enojado: 0 });

        res.status(200).json({ success: true, agentes, totales });

    } catch (error) {
        console.error("❌ Error en getCompanyDashboard:", error);
        res.status(500).json({ error: "Error interno" });
    }
};


exports.getCallLogDetalle = async (req, res) => {
    try {
        const { logId } = req.params;
        const { userId } = req.query;

        if (!logId || !userId) return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const logDoc = await db.collection('CALL_LOGS').doc(logId).get();
        if (!logDoc.exists) return res.status(404).json({ error: "Log no encontrado." });

        const d = logDoc.data();
        if (d.companyId !== companyId) return res.status(403).json({ error: "Sin permiso." });

        let transcriptArray = [];
        if (d.transcript && typeof d.transcript === 'string') {
            const parts = d.transcript.split(/\b(AI:|User:)\s*/);
            let currentRole = null;
            for (const part of parts) {
                if (part === 'AI:') { currentRole = 'agent'; }
                else if (part === 'User:') { currentRole = 'user'; }
                else if (currentRole && part.trim()) {
                    transcriptArray.push({ role: currentRole, text: part.trim() });
                    currentRole = null;
                }
            }
        }

        res.status(200).json({
            success: true,
            data: {
                id: logDoc.id,
                clientName: d.clientName || 'Cliente',
                phoneNumber: d.phoneNumber || '',
                durationSeconds: d.durationSeconds || 0,
                status: d.status || '',
                sentiment: d.sentiment || 'Neutro',
                citaSolicitada: d.citaSolicitada || false,
                citaResumen: d.citaResumen || '',
                summary: d.summary || '',
                transcript: transcriptArray,
                recordingUrl: d.recordingUrl || null,
                cost: d.cost || 0,
                nivelInteres: d.nivelInteres || '',
                diaPreferidoCita: d.diaPreferidoCita || '',
                createdAt: d.createdAt ? d.createdAt.toDate().toISOString() : null,
            }
        });

    } catch (error) {
        console.error("❌ Error en getCallLogDetalle:", error);
        res.status(500).json({ error: "Error interno." });
    }
};


exports.getCompanyHourly = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: "Falta userId" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        // Rango de 24 horas
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        // 1. PRE-LLENAR LAS ÚLTIMAS 24 HORAS (Para que la gráfica siempre exista)
        const byHour = {};
        const data = [];
        for (let i = 23; i >= 0; i--) {
            const d = new Date();
            d.setHours(d.getHours() - i);
            const key = `${String(d.getHours()).padStart(2, '0')}:00`;
            byHour[key] = { time: key, calls: 0, completadas: 0 };
            data.push(byHour[key]); // Mantiene el orden cronológico
        }

        // 2. BUSCAR LOS DATOS REALES
        try {
            const snap = await db.collection('CALL_LOGS')
                .where('companyId', '==', companyId)
                .where('createdAt', '>=', since)
                .get();

            snap.docs.forEach(doc => {
                const d = doc.data();
                if (d.createdAt) {
                    const h = d.createdAt.toDate().getHours();
                    const key = `${String(h).padStart(2, '0')}:00`;
                    if (byHour[key]) {
                        byHour[key].calls++;
                        // Cuenta como completada si tiene un estado de éxito
                        if (['Llamada Completada', 'Cita Solicitada ✅', 'IA colgó (Fin natural)', 'Cliente colgó'].includes(d.status)) {
                            byHour[key].completadas++;
                        }
                    }
                }
            });
        } catch (firebaseErr) {
            console.error("⚠️ Error en Firestore (Probablemente falte el índice compuesto):", firebaseErr.message);
            // Si falla por el índice, no rompemos la app, devolvemos la gráfica en ceros.
        }

        res.json({ success: true, data });
    } catch (err) {
        console.error("❌ Error en getCompanyHourly:", err);
        res.status(500).json({ error: err.message });
    }
};

//Checar despues eso pq no lo uso ahorita 
exports.getCompanyHourlyTest = async (req, res) => {
    try {
        const { userId } = req.query;
        const userDoc = await db.collection('USERS').doc(userId).get();
        const companyId = userDoc.data().companyId;
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const snap = await db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .where('createdAt', '>=', since)
            .get();

        const byHour = {};
        snap.docs.forEach(doc => {
            const d = doc.data();
            const h = d.createdAt.toDate().getHours();
            const key = `${String(h).padStart(2, '0')}:00`;
            if (!byHour[key]) byHour[key] = { time: key, calls: 0, completadas: 0 };
            byHour[key].calls++;
            if (['Llamada Completada', 'Cita Solicitada ✅', 'IA colgó (Fin natural)'].includes(d.status))
                byHour[key].completadas++;
        });

        const data = Object.values(byHour).sort((a, b) => a.time.localeCompare(b.time));
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};



exports.generarReporteExcel = async (req, res) => {
    try {
        const { userId, reportType, agentId, dateRange } = req.query;

        if (!userId) return res.status(400).json({ error: "Falta userId" });

        // 1. Obtener companyId del usuario
        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        // 2. Determinar la fecha de inicio según el filtro
        let startDate = new Date();
        if (dateRange === 'hoy') {
            startDate.setHours(0, 0, 0, 0);
        } else if (dateRange === '7dias') {
            startDate.setDate(startDate.getDate() - 7);
        } else if (dateRange === '30dias') {
            startDate.setDate(startDate.getDate() - 30);
        } else {
            // 'todo' o año fiscal: ponemos una fecha muy antigua
            startDate = new Date('2020-01-01');
        }

        // 3. Consultar los agentes de la empresa (para tener los nombres)
        const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
        const agentsMap = {};
        agentsSnap.docs.forEach(doc => {
            agentsMap[doc.id] = doc.data().name || 'Agente Desconocido';
        });

        // 4. Consultar los Call Logs
        let logsQuery = db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .where('createdAt', '>=', startDate);

        // Si seleccionó un agente específico, añadimos el filtro
        if (agentId !== 'all') {
            logsQuery = logsQuery.where('agentId', '==', agentId);
        }

        const logsSnap = await logsQuery.get();

        // 5. Formatear los datos según el tipo de reporte seleccionado
        const dataReporte = [];

        logsSnap.docs.forEach(doc => {
            const d = doc.data();
            const fecha = d.createdAt ? d.createdAt.toDate().toLocaleString('es-MX') : 'Desconocida';
            const nombreAgente = agentsMap[d.agentId] || 'Agente Eliminado';

            // Moldeamos la fila de Excel según lo que pidió el usuario
            if (reportType === 'sales-conversion') {
                dataReporte.push({
                    'Fecha': fecha,
                    'Agente': nombreAgente,
                    'Cliente': d.clientName || '-',
                    'Teléfono': d.phoneNumber || '-',
                    'Resultado': d.status || '-',
                    'Cita Solicitada': d.citaSolicitada ? 'SÍ ✅' : 'NO ❌',
                    'Día Preferido': d.diaPreferidoCita || '-',
                    'Resumen IA': d.summary || '-'
                });
            }
            else if (reportType === 'customer-satisfaction') {
                dataReporte.push({
                    'Fecha': fecha,
                    'Agente': nombreAgente,
                    'Cliente': d.clientName || '-',
                    'Sentimiento': d.sentiment || 'Neutro',
                    'Nivel Interés': d.nivelInteres || 'Sin especificar',
                    'Estado Llamada': d.status || '-',
                    'Motivo Fin': d.endedReason || '-'
                });
            }
            else if (reportType === 'agent-efficiency') {
                dataReporte.push({
                    'Fecha': fecha,
                    'Agente': nombreAgente,
                    'Duración (Segundos)': d.durationSeconds || 0,
                    'Duración (Minutos)': ((d.durationSeconds || 0) / 60).toFixed(2),
                    'Costo USD': `$${(d.cost || 0).toFixed(4)}`,
                    'Estado': d.status || '-',
                    'Cita Generada': d.citaSolicitada ? 'SÍ' : 'NO'
                });
            }
            else {
                // operational-history (Historial Operativo - TODO)
                dataReporte.push({
                    'ID Log': doc.id,
                    'Fecha y Hora': fecha,
                    'Agente': nombreAgente,
                    'Cliente': d.clientName || '-',
                    'Teléfono': d.phoneNumber || '-',
                    'Estado': d.status || '-',
                    'Sentimiento': d.sentiment || '-',
                    'Duración (s)': d.durationSeconds || 0,
                    'Costo USD': d.cost || 0,
                    'Cita Solicitada': d.citaSolicitada ? 'SÍ' : 'NO'
                });
            }
        });

        // Ordenamos del más reciente al más antiguo
        dataReporte.reverse();

        res.status(200).json({ success: true, data: dataReporte });

    } catch (error) {
        console.error("❌ Error al generar reporte:", error);
        res.status(500).json({ error: "Error interno al exportar los datos." });
    }
};



exports.getCompanyDashboard = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: "Falta userId" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        const agentsSnap = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc').get();

        const agentes = await Promise.all(agentsSnap.docs.map(async doc => {
            const d = doc.data();
            const kpis = d.kpis || {};

            const [logsSnap, phoneSnap, citasSnap] = await Promise.all([
                db.collection('CALL_LOGS').where('agentId', '==', doc.id).get(),
                db.collection('PHONE_NUMBERS').where('agentId', '==', doc.id).limit(1).get(),
                db.collection('CALL_LOGS').where('agentId', '==', doc.id).where('citaSolicitada', '==', true).get(),
            ]);

            const phone = phoneSnap.empty ? "Sin asignar" : phoneSnap.docs[0].data().number;
            const totalSeconds = logsSnap.docs.reduce((acc, l) => acc + (l.data().durationSeconds || 0), 0);
            const totalSpent = logsSnap.docs.reduce((acc, l) => acc + (l.data().cost || 0), 0);

            return {
                id: doc.id,
                name: d.name,
                status: d.status,
                phone,
                calls: (kpis.completadas || 0) + (kpis.fallidas || 0),
                completadas: kpis.completadas || 0,
                fallidas: kpis.fallidas || 0,
                totalContacts: kpis.totalContacts || 0,
                totalMinutes: parseFloat((totalSeconds / 60).toFixed(1)),
                totalSpent: parseFloat(totalSpent.toFixed(4)),
                citas: citasSnap.size,
                sentimientos: {
                    feliz: kpis.feliz || 0,
                    neutro: kpis.neutro || 0,
                    enojado: kpis.enojado || 0,
                }
            };
        }));

        const totales = agentes.reduce((acc, a) => ({
            calls: acc.calls + a.calls,
            completadas: acc.completadas + a.completadas,
            fallidas: acc.fallidas + a.fallidas,
            totalContacts: acc.totalContacts + a.totalContacts,
            totalMinutes: acc.totalMinutes + a.totalMinutes,
            feliz: acc.feliz + a.sentimientos.feliz,
            neutro: acc.neutro + a.sentimientos.neutro,
            enojado: acc.enojado + a.sentimientos.enojado,
        }), { calls: 0, completadas: 0, fallidas: 0, totalContacts: 0, totalMinutes: 0, feliz: 0, neutro: 0, enojado: 0 });

        res.status(200).json({ success: true, agentes, totales });

    } catch (error) {
        console.error("❌ Error en getCompanyDashboard:", error);
        res.status(500).json({ error: "Error interno" });
    }
};


exports.getCompanyDashboardBillyng = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: "Falta userId" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        const agentsSnap = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc').get();

        const agentes = await Promise.all(agentsSnap.docs.map(async doc => {
            const d = doc.data();
            const kpis = d.kpis || {};

            // Buscar llamadas para calcular minutos
            const logsSnap = await db.collection('CALL_LOGS')
                .where('agentId', '==', doc.id).get();

            // NUEVO: Buscar el número de teléfono asignado al agente
            const phoneSnap = await db.collection('PHONE_NUMBERS')
                .where('agentId', '==', doc.id).limit(1).get();
            const phone = phoneSnap.empty ? "Sin asignar" : phoneSnap.docs[0].data().number;

            const totalSeconds = logsSnap.docs.reduce((acc, l) => acc + (l.data().durationSeconds || 0), 0);
            const totalSpent = logsSnap.docs.reduce((acc, l) => acc + (l.data().cost || 0), 0);

            return {
                id: doc.id,
                name: d.name,
                status: d.status,
                phone: phone, // <-- Teléfono agregado
                calls: (kpis.completadas || 0) + (kpis.fallidas || 0),
                completadas: kpis.completadas || 0,
                fallidas: kpis.fallidas || 0,
                totalContacts: kpis.totalContacts || 0,
                totalMinutes: parseFloat((totalSeconds / 60).toFixed(1)),
                totalSpent: parseFloat(totalSpent.toFixed(4)),
                sentimientos: {
                    feliz: kpis.feliz || 0,
                    neutro: kpis.neutro || 0,
                    enojado: kpis.enojado || 0,
                }
            };
        }));

        const totales = agentes.reduce((acc, a) => ({
            calls: acc.calls + a.calls,
            completadas: acc.completadas + a.completadas,
            fallidas: acc.fallidas + a.fallidas,
            totalContacts: acc.totalContacts + a.totalContacts,
            totalMinutes: acc.totalMinutes + a.totalMinutes, // <-- Agregado para sumar minutos totales
            feliz: acc.feliz + a.sentimientos.feliz,
            neutro: acc.neutro + a.sentimientos.neutro,
            enojado: acc.enojado + a.sentimientos.enojado,
        }), { calls: 0, completadas: 0, fallidas: 0, totalContacts: 0, totalMinutes: 0, feliz: 0, neutro: 0, enojado: 0 });

        res.status(200).json({ success: true, agentes, totales });

    } catch (error) {
        console.error("❌ Error en getCompanyDashboard:", error);
        res.status(500).json({ error: "Error interno" });
    }
};
