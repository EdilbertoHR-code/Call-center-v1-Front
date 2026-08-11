const axios = require('axios');
const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const crypto = require('crypto');
const { api: zadarmaApi } = require('zadarma');
const { activarWorker } = require('../workerts/campamWorkerts')
const fs = require('fs');
const FormData = require('form-data');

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


const formatearNumeroE164 = (numero, codigoPais = null) => {
    if (!numero) return null;

    let numStr = numero.toString().trim();
    if (numStr.startsWith('+')) return numStr;

    let limpio = numStr.replace(/\D/g, '');

    if (codigoPais) {
        const lada = codigoPais.replace('+', '');
        if (!limpio.startsWith(lada)) {
            return `+${lada}${limpio}`;
        }
        return `+${limpio}`;
    }

    if (limpio.length === 10 && !limpio.startsWith('52')) {
        limpio = `52${limpio}`;
    }

    return `+${limpio}`;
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


const logAxiosError = (titulo, error) => {
    console.error(`\n❌ ERROR EN: ${titulo}`);

    if (error.response) {
        console.error("STATUS:", error.response.status);
        console.error("URL:", error.config?.url);
        console.error("METHOD:", error.config?.method);
        console.error("DATA:");
        console.dir(error.response.data, { depth: null });
    } else {
        console.error("ERROR:", error.message);
    }
};


const comprarNumeroTelnyx = async (prefixLada) => {
    const apiKey = process.env.TELNYX_API_KEY;
    const sipConnectionId = process.env.TELNYX_SIP_CONNECTION_ID;

    if (!apiKey) throw new Error("Falta TELNYX_API_KEY en el .env");
    if (!sipConnectionId) throw new Error("Falta TELNYX_SIP_CONNECTION_ID en el .env");

    const requirementGroupId =
        process.env.TELNYX_REQUIREMENT_GROUP_ID ||
        "ed6ceebe-08c2-4e9b-a7aa-30a7ee96bc01";

    console.log("📄 Requirement Group usado:", requirementGroupId);
    console.log("🔗 SIP Connection usado:", sipConnectionId);
    console.log("📍 LADA solicitada:", prefixLada);

    const headers = {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
    };

    console.log(`🔎 Buscando cobertura en Telnyx para LADA: ${prefixLada}`);

    try {
        const searchUrl =
            `https://api.telnyx.com/v2/available_phone_numbers` +
            `?filter[country_code]=MX` +
            `&filter[national_destination_code]=${prefixLada}` +
            `&filter[features]=voice` +
            `&filter[limit]=1`;

        const searchRes = await axios.get(searchUrl, { headers });
        const availableNumbers = searchRes.data?.data || [];

        if (availableNumbers.length === 0) {
            throw new Error(`Agotados en Telnyx para Lada ${prefixLada}.`);
        }

        const numeroExacto = availableNumbers[0].phone_number;

        console.log(`🛒 Número Telnyx encontrado: ${numeroExacto}. Comprando...`);

        const orderPayload = {
            phone_numbers: [
                {
                    phone_number: numeroExacto,
                    requirement_group_id: requirementGroupId,
                    connection_id: sipConnectionId,
                },
            ],
        };

        console.log("📦 Payload enviado a Telnyx:");
        console.dir(orderPayload, { depth: null });

        const orderRes = await axios.post(
            "https://api.telnyx.com/v2/number_orders",
            orderPayload,
            { headers }
        );

        console.log("✅ Respuesta completa de Telnyx al comprar:");
        console.dir(orderRes.data, { depth: null });

        const numberOrderId = orderRes.data?.data?.id;
        const orderStatus = orderRes.data?.data?.status;

        console.log("🧾 Number Order ID:", numberOrderId);
        console.log("📌 Order Status:", orderStatus);

        if (numberOrderId) {
            try {
                const orderDetail = await axios.get(
                    `https://api.telnyx.com/v2/number_orders/${numberOrderId}`,
                    { headers }
                );

                console.log("🔍 Detalle completo de la orden Telnyx:");
                console.dir(orderDetail.data, { depth: null });
            } catch (detailErr) {
                logAxiosError("Consultar detalle de orden Telnyx", detailErr);
            }
        }

        await new Promise((resolve) => setTimeout(resolve, 2000));

        const phoneDetail = await axios.get(
            `https://api.telnyx.com/v2/phone_numbers?filter[phone_number]=${encodeURIComponent(numeroExacto)}`,
            { headers }
        );

        console.log("📞 Detalle del número comprado:");
        console.dir(phoneDetail.data, { depth: null });

        if (phoneDetail.data?.data && phoneDetail.data.data.length > 0) {
            const realPhoneId = phoneDetail.data.data[0].id;

            await axios.patch(
                `https://api.telnyx.com/v2/phone_numbers/${realPhoneId}`,
                {
                    connection_id: sipConnectionId,
                },
                { headers }
            );

            console.log(`🔗 Número ${numeroExacto} vinculado exitosamente al SIP Trunk en Telnyx.`);
        } else {
            console.warn("⚠️ No se pudo vincular automático al Trunk. Hazlo manual en Telnyx.");
        }

        console.log(`🎉 Compra y validación exitosa en Telnyx: ${numeroExacto}`);

        return {
            status: "success",
            number: numeroExacto,
            numberOrderId,
            orderStatus,
        };
    } catch (error) {
        logAxiosError("comprarNumeroTelnyx", error);
        throw error;
    }
};







const uploadFilesToVapi = async (archivos) => {
    const fileIds = [];
    if (!archivos || archivos.length === 0) return fileIds;

    for (const file of archivos) {
        const form = new FormData();
        form.append('file', fs.createReadStream(file.path), file.originalname);

        try {
            console.log(`📄 Subiendo a Vapi RAG: ${file.originalname}...`);
            const res = await axios.post('https://api.vapi.ai/file', form, {
                headers: {
                    ...form.getHeaders(),
                    'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}`
                }
            });
            fileIds.push(res.data.id);
        } catch (err) {
            console.error("❌ Error subiendo archivo:", err.response?.data || err.message);
        } finally {
            if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        }
    }
    return fileIds;
};




exports.crearAgente = async (req, res) => {
    try {
        if (!req.body.payload) {
            return res.status(400).json({ error: "No se recibió configuración. Asegúrate de enviar FormData correctamente." });
        }
        const dataFrontend = JSON.parse(req.body.payload);
        const archivosUpload = req.files || [];

        console.log("🚀 Iniciando despliegue para:", dataFrontend.name);

        console.log("🚀 Datos recibidos de frotn :", dataFrontend);

        if (!process.env.VAPI_PRIVATE_KEY) return res.status(500).json({ error: "Falta VAPI_PRIVATE_KEY." });
        const userId = dataFrontend.userId;
        if (!userId) return res.status(400).json({ error: "UserId requerido." });


        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no existe." });
        const companyId = userDoc.data().companyId;

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.data();

        const templateDoc = await db.collection('AGENT_TEMPLATES').doc(dataFrontend.templateId).get();
        if (!templateDoc.exists) return res.status(404).json({ error: "Plantilla oficial no encontrada." });
        const templateData = templateDoc.data();
        console.log("🚀 Template data:", templateData);

        if (!templateData.vapiBaseAssistantId) {
            return res.status(500).json({ error: "Esta plantilla no tiene un Asistente Base (cascarón) configurado en Vapi." });
        }


        const planDoc = await db.collection('PLANS').doc(companyData.planId).get();
        const maxAgents = planDoc.exists ? (planDoc.data().max_agents || 1) : 1;

        if ((companyData.currentAgentsCount || 0) >= maxAgents) {
            return res.status(403).json({ error: `Límite de agentes alcanzado (${maxAgents}). Mejora tu plan.` });
        }


        const newFileIds = await uploadFilesToVapi(archivosUpload);
        console.log("Datis de archivos ose diocuemntos recibidos", newFileIds)

        const phoneMode = dataFrontend.phoneMode || 'new';
        let phoneDocId = null;
        let numeroAsignado = '';
        let isNewPhone = false;
        let vapiPhoneIdForCall = null;
        let finalProviderId = 'mock';

        if (phoneMode === 'reuse') {
            const availablePhones = await db.collection('PHONE_NUMBERS')
                .where('companyId', '==', companyId)
                .where('status', '==', 'disponible').limit(1).get();

            if (availablePhones.empty) {
                return res.status(400).json({ error: "No tienes números disponibles para reutilizar. Por favor, elige crear uno nuevo." });
            }

            const pDoc = availablePhones.docs[0];
            phoneDocId = pDoc.id;
            numeroAsignado = pDoc.data().number;
            vapiPhoneIdForCall = pDoc.data().vapiPhoneId;
            finalProviderId = pDoc.data().providerId;
            console.log(`♻️ Reciclando número propio de la empresa: ${numeroAsignado}`);

        } else {
            const phonesSnapshot = await db.collection('PHONE_NUMBERS')
                .where('companyId', '==', companyId).get();
            const totalPhones = phonesSnapshot.size;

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
                const num = d.number;
                return esHuerfano && num && typeof num === 'string' && num.startsWith(prefijoLada);
            });

            if (numeroHuerfanoDoc) {
                console.log(`💰 ¡Ahorro! Reciclando número huérfano: ${numeroHuerfanoDoc.data().number}`);
                isNewPhone = false;
                phoneDocId = numeroHuerfanoDoc.id;
                numeroAsignado = numeroHuerfanoDoc.data().number;
                vapiPhoneIdForCall = numeroHuerfanoDoc.data().vapiPhoneId;
                finalProviderId = numeroHuerfanoDoc.data().providerId;
            } else {
                console.log(`🛒 No hay huérfanos para Lada ${ladaDeseada}. Procediendo a comprar...`);
                isNewPhone = true;

                if (process.env.NODE_ENV !== 'production') {
                    numeroAsignado = `+52${ladaDeseada}555${Math.floor(1000 + Math.random() * 9000)}`;
                    console.log(`🆕 [DEV] Asignando número de prueba: ${numeroAsignado}`);
                    finalProviderId = 'mock';
                    vapiPhoneIdForCall = 'mock_vapi_phone_id';
                } else {
                    try {
                        console.log(`🚀 Intentando compra en TELNYX...`);
                        const telnyxRes = await comprarNumeroTelnyx(ladaDeseada);
                        numeroAsignado = formatearNumeroE164(telnyxRes.number);
                        finalProviderId = 'telnyx';

                        const vRes = await axios.post('https://api.vapi.ai/phone-number', {
                           provider: "byo-phone-number",
                            number: numeroAsignado,
                            name: `Línea Telnyx de ${dataFrontend.name}`,
                            credentialId: process.env.VAPI_TELNYX_CREDENTIAL_ID 
                        }, { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } });
                        vapiPhoneIdForCall = vRes.data.id;

                    } catch (err) {
                        console.warn("⚠️ Telnyx falló en algo:", err.response?.data || err.message);
                        console.warn("Intentando Zadarma...");
                        try {
                            const zadarmaRes = await comprarNumeroZadarma(ladaDeseada);
                            numeroAsignado = formatearNumeroE164(zadarmaRes.number);
                            finalProviderId = 'zadarma';

                            const vRes = await axios.post('https://api.vapi.ai/phone-number', {
                                provider: "byo-phone-number",
                                number: numeroAsignado,
                                name: `Línea Zadarma de ${dataFrontend.name}`,
                                credentialId: process.env.VAPI_ZADARMA_CREDENTIAL_ID
                            }, { headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` } });
                            vapiPhoneIdForCall = vRes.data.id;
                        } catch (err2) {
                            return res.status(400).json({ error: "No hay stock de números en ninguna proveedora." });
                        }
                    }
                }
            }
        }

        const batch = db.batch();
        const agentRef = db.collection('AGENTS').doc();
        const campaignRef = db.collection('CAMPAIGNS').doc();


        let finalSchedule = templateData.schedule || '24/7';
        let finalStart = templateData.startTime || '00:00';
        let finalEnd = templateData.endTime || '23:59';

        if (finalSchedule === '24/7') {
            finalStart = '00:00';
            finalEnd = '23:59';
        }

        
        batch.set(agentRef, {
            companyId,
            templateId: dataFrontend.templateId,
            name: dataFrontend.name,
            role: templateData.name,
            customVariables: dataFrontend.templateAnswers || {},
            knowledgeFiles: newFileIds,
            voiceId: dataFrontend.voiceId,
            voiceProvider: dataFrontend.voiceProvider,
            status: 'activo',
            schedule: finalSchedule,
            startTime: finalStart,
            endTime: finalEnd,

            vapiAssistantId: templateData.vapiBaseAssistantId,
            vapiModelName: dataFrontend.vapiModelName || dataFrontend.modelId || 'gpt-4o-mini',
            languaje: dataFrontend.languageVapi || dataFrontend.language || 'es',
            prompt: dataFrontend.prompt || '',
            firstMessage: dataFrontend.firstMessage || '',

            createdAt: FieldValue.serverTimestamp(),
            kpis: {
                totalContacts: dataFrontend.contactos?.length || 0,
                completadas: 0, fallidas: 0, feliz: 0, neutro: 0, enojado: 0
            }
        });

       
        batch.set(campaignRef, {
            companyId, agentId: agentRef.id, status: 'activo',
            scheduledStartTime: finalStart, dailyEndTime: finalEnd,
            totalContacts: dataFrontend.contactos?.length || 0, completedCalls: 0
        });

        if (dataFrontend.contactos && Array.isArray(dataFrontend.contactos)) {
            dataFrontend.contactos.forEach(c => {
                const cRef = db.collection('CONTACTS').doc();
                batch.set(cRef, {
                    companyId, agentId: agentRef.id, campaignId: campaignRef.id,
                    phoneNumber: formatearNumeroE164(c.telefono, c.codigoPais || '+52'),
                    clientName: c.nombre || c.name || '',
                    clientFirstName: c.apellido || c.apellidos || '',
                    customData: c.customData || {},
                    status: 'Pendiente', intentos: 0, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()
                });
            });
        }

        if (isNewPhone) {
            const newPhoneRef = db.collection('PHONE_NUMBERS').doc();
            batch.set(newPhoneRef, {
                companyId, agentId: agentRef.id, number: numeroAsignado,
                vapiPhoneId: vapiPhoneIdForCall, providerId: finalProviderId,
                status: 'activo', friendlyName: `Línea de ${dataFrontend.name}`, purchasedAt: FieldValue.serverTimestamp()
            });
        } else {

            batch.update(db.collection('PHONE_NUMBERS').doc(phoneDocId), {
                companyId, agentId: agentRef.id, status: 'activo', friendlyName: `Línea de ${dataFrontend.name}`
            });
        }

        batch.update(companyDoc.ref, { currentAgentsCount: FieldValue.increment(1) });

        await batch.commit();

        if (dataFrontend.contactos?.length > 0) {
            activarWorker();
        }

        res.status(201).json({ success: true, agentId: agentRef.id });

    } catch (error) {
        console.error('❌ Error Crítico en Despliegue:', error.response?.data || error.message);
        res.status(500).json({ error: "Error interno al crear el agente." });
    }
};




exports.editarAgente = async (req, res) => {
    try {
        const { agentId } = req.params;
        
        let dataFrontend;
        if (req.body.payload) {
            dataFrontend = JSON.parse(req.body.payload);
        } else {
            dataFrontend = req.body;
        }

        const archivosUpload = req.files || [];
        const userId = req.query.userId || dataFrontend.userId;

        if (!userId || !agentId) return res.status(400).json({ error: "Faltan parámetros (userId o agentId)." });

        console.log(`✏️ Editando agente (Cerebro Local): ${agentId}`);

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentRef = db.collection('AGENTS').doc(agentId);
        const agentDoc = await agentRef.get();
        if (!agentDoc.exists) return res.status(404).json({ error: "Agente no encontrado." });
        const agentData = agentDoc.data();
        
        if (agentData.companyId !== companyId) return res.status(403).json({ error: "No tienes permiso para editar." });

        const filesToDelete = dataFrontend.filesToDelete || [];
        if (filesToDelete.length > 0) {
            console.log(`🗑️ Eliminando ${filesToDelete.length} archivos viejos de Vapi...`);
            for (const fileId of filesToDelete) {
                try {
                    await axios.delete(`https://api.vapi.ai/file/${fileId}`, {
                        headers: { 'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}` }
                    });
                } catch (vapiErr) {
                    console.warn(`⚠️ No se pudo borrar ${fileId} en Vapi (puede que ya no exista).`);
                }
            }
        }

        
        let finalFileIds = (agentData.knowledgeFiles || []).filter(id => !filesToDelete.includes(id));
        
        if (archivosUpload.length > 0) {
            console.log("📄 Subiendo nuevos documentos RAG adjuntos en la edición...");
            const newFileIds = await uploadFilesToVapi(archivosUpload);
            finalFileIds = [...finalFileIds, ...newFileIds]; // Sumamos los viejos (que sobrevivieron) con los nuevos
        }

        const batch = db.batch();

       
        batch.update(agentRef, {
            name: dataFrontend.name || agentData.name,
            customVariables: dataFrontend.templateAnswers || agentData.customVariables || {},
            knowledgeFiles: finalFileIds, 
            voiceId: dataFrontend.voiceId || agentData.voiceId,
            voiceProvider: dataFrontend.voiceProvider || agentData.voiceProvider,
            schedule: dataFrontend.schedule || agentData.schedule || '24/7',
            startTime: dataFrontend.startTime || agentData.startTime || '00:00',
            endTime: dataFrontend.endTime || agentData.endTime || '23:59',
            updatedAt: FieldValue.serverTimestamp()
        });

     
        const campaignsSnapshot = await db.collection('CAMPAIGNS')
            .where('agentId', '==', agentId).get();

        if (!campaignsSnapshot.empty) {
            campaignsSnapshot.docs.forEach(doc => {
                batch.update(doc.ref, {
                    scheduledStartTime: dataFrontend.startTime || agentData.startTime || '00:00',
                    dailyEndTime: dataFrontend.endTime || agentData.endTime || '23:59',
                    updatedAt: FieldValue.serverTimestamp()
                });
            });
        }

        if (dataFrontend.contactos && Array.isArray(dataFrontend.contactos) && dataFrontend.contactos.length > 0) {
            const campaignId = campaignsSnapshot.empty ? null : campaignsSnapshot.docs[0].id;
            
            dataFrontend.contactos.forEach(c => {
                const cRef = db.collection('CONTACTS').doc();
                batch.set(cRef, {
                    companyId, 
                    agentId: agentRef.id, 
                    campaignId: campaignId,
                    phoneNumber: formatearNumeroE164(c.telefono, c.codigoPais || '+52'),
                    clientName: c.nombre, 
                    clientFirstName: c.apellido,
                    customData: c.customData || {},
                    status: 'Pendiente', 
                    intentos: 0, 
                    createdAt: FieldValue.serverTimestamp(), 
                    updatedAt: FieldValue.serverTimestamp()
                });
            });
            
            batch.update(agentRef, {
                'kpis.totalContacts': FieldValue.increment(dataFrontend.contactos.length)
            });
            if (campaignId) {
                batch.update(campaignsSnapshot.docs[0].ref, {
                    totalContacts: FieldValue.increment(dataFrontend.contactos.length)
                });
            }
        }

        await batch.commit();
        
        console.log(`✅ Agente ${agentId} actualizado en Firestore con éxito.`);
        
        if (dataFrontend.contactos && dataFrontend.contactos.length > 0) {
            activarWorker();
        }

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

        const agentsSnapshot = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc')
            .get();
            
     
        const templatesSnapshot = await db.collection('AGENT_TEMPLATES').get();
        const templatesMap = {};
        templatesSnapshot.docs.forEach(doc => {
            templatesMap[doc.id] = doc.data().contactFields || [];
        });

        const agentesFormateados = [];

        for (const doc of agentsSnapshot.docs) {
            const agentData = doc.data();
            let phoneNumber = "No asignado";

            const phoneSnapshot = await db.collection('PHONE_NUMBERS')
                .where('agentId', '==', doc.id).limit(1).get();
                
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

                templateId: agentData.templateId || null,
                customVariables: agentData.customVariables || {}, 
                voiceId: agentData.voiceId || "",
                voiceProvider: agentData.voiceProvider || "",
                
                templateContactFields: templatesMap[agentData.templateId] || [],
                
                knowledgeFiles: agentData.knowledgeFiles || [], 

                prompt: agentData.prompt || "",
                language: agentData.languaje || "es",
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
};;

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

        const batch = db.batch();
        const phoneSnapshot = await db.collection('PHONE_NUMBERS').where('agentId', '==', agentId).get();
        if (!phoneSnapshot.empty) {
            phoneSnapshot.docs.forEach(doc => {
                batch.update(doc.ref, {
                    status: 'disponible',
                    isDefault: false,
                    agentId: FieldValue.delete()
                });
            });
        }

        // 2. Eliminar contactos asociados
        const contactsSnapshot = await db.collection('CONTACTS').where('agentId', '==', agentId).get();
        if (!contactsSnapshot.empty) contactsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

        // 3. Eliminar campañas asociadas
        const campaignsSnapshot = await db.collection('CAMPAIGNS').where('agentId', '==', agentId).get();
        if (!campaignsSnapshot.empty) campaignsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

        // 4. Descontar del contador de agentes de la empresa
        const companyRef = db.collection('COMPANIES').doc(companyId);
        batch.update(companyRef, { currentAgentsCount: FieldValue.increment(-1) });

        // 5. Eliminar el documento del agente
        batch.delete(agentRef);

        // Ejecutar todo el borrado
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



//Funcion oara obtener detalles de un agente en especifico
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
        let templateContactFields = [];
        if (agentData.templateId) {
            const templateDoc = await db.collection('AGENT_TEMPLATES').doc(agentData.templateId).get();
            if (templateDoc.exists) {
                templateContactFields = templateDoc.data().contactFields || [];
            }
        }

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
            
          
            templateContactFields: templateContactFields,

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
        if (!userId) return res.status(400).json({ error: "userId requerido" });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });

        const userData = userDoc.data();
        const companyId = userData.companyId;
        let usedSeconds = 0;
        let yaUsoLlamadaReal = userData.sandboxRealCallUsed || false;

        if (companyId) {
            const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
            if (companyDoc.exists) {

                usedSeconds = companyDoc.data().sandboxSecondsCompany || 0;
            }
        } else {
            usedSeconds = userData.sandboxSecondsUsed || 0;
        }

        res.status(200).json({
            usedMinutes: (usedSeconds / 60).toFixed(2),
            totalMinutes: SANDBOX_LIMIT_MINUTES,
            remainingMinutes: Math.max(0, (SANDBOX_LIMIT_SECONDS - usedSeconds) / 60).toFixed(2),
            canCall: !yaUsoLlamadaReal,
            realCallUsed: yaUsoLlamadaReal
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
        console.log("Datos recibidos:", userId);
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
            const codigoPais = c.codigoPais || '+52';
            const raw = (c.telefono || c.phone || '').toString().replace(/\D/g, '');
            const lada = codigoPais.replace('+', '');
            const e164 = raw.startsWith(lada) ? `+${raw}` : `+${lada}${raw}`;
            return e164;
        }).filter(t => t.length >= 10);

        if (telefonosNuevos.length === 0)
            return res.status(400).json({ error: "Ningún contacto tiene número válido." });
        
        const LOTE_IN = 30;
        const telefonosDuplicados = new Set();
        const promesasVerificacion = [];

        for (let i = 0; i < telefonosNuevos.length; i += LOTE_IN) {
            const chunk = telefonosNuevos.slice(i, i + LOTE_IN);
            const variantes = [...new Set([
                ...chunk,
                ...chunk.map(t => t.replace('+', '')),   // sin +
                ...chunk.map(t => {                       // sin lada (últimos 10 dígitos)
                    const limpio = t.replace(/\D/g, '');
                    return limpio.slice(-10);
                })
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
                const codigoPais = contacto.codigoPais || '+52';
                const phoneE164 = formatearNumeroE164(contacto.telefono || contacto.phone || '', codigoPais);
                
                // ✨ MAGIA: Guardamos TODO lo que venga en customData
                const customDataFinal = contacto.customData || {};

                batch.set(contactRef, {
                    companyId,
                    campaignId,
                    agentId,
                    phoneNumber: phoneE164,                  
                    codigoPais: codigoPais,
                    clientName: contacto.nombre || contacto.name || '',
                    clientFirstName: contacto.apellido || '',
                    customData: customDataFinal,             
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

        // ✨ 1. Formateamos el teléfono nuevo a E.164
        const codigoPais = dataToUpdate.codigoPais || contactData.codigoPais || '+52';
        const phoneRaw = dataToUpdate.telefono || contactData.phoneNumber || '';
        const phoneE164 = formatearNumeroE164(phoneRaw, codigoPais);

        // ✨ 2. Combinamos el customData que ya tenía con el que nos mandan ahora
        const mergedCustomData = {
             ...(contactData.customData || {}),
             ...(dataToUpdate.customData || {})
        };

        const updatePayload = {
            clientName: dataToUpdate.nombre || contactData.clientName,
            clientFirstName: dataToUpdate.apellido || contactData.clientFirstName || '',
            phoneNumber: phoneE164,          // ✨ Guardamos el número formateado
            codigoPais: codigoPais,
            customData: mergedCustomData,    // ✨ Guardamos toda la data dinámica
            status: 'Pendiente',             // Lo regresamos a Pendiente para que lo vuelvan a llamar
            intentos: 0,                     // Reiniciamos los intentos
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
      
        const call = payload.call || msg.call || {};
       

        const metadata = call.metadata || msg.metadata || payload.metadata || msg.assistant?.metadata || call.assistantOverrides?.metadata || {};

        const customerPhone = call.customer?.number || msg.customer?.number || call.customer?.sipUri || metadata?.phoneNumber || metadata?.contactPhone;
       
        let localPhone = null;
        let phoneVariants = [];

        if (customerPhone) {
            const cleanPhone = customerPhone.replace(/\D/g, '');
            localPhone = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone;

            const rawClean2 = customerPhone.replace(/\D/g, '');
            const prefijoPais = rawClean2.startsWith('1') && rawClean2.length === 11 ? '+1'
                : rawClean2.startsWith('51') && rawClean2.length >= 11 ? '+51'
                    : '+52';

            phoneVariants = [...new Set([
                customerPhone,
                localPhone,
                `${prefijoPais}${localPhone}`,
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

        if (eventType === 'status-update' && msg.status === 'ended' && localPhone) {
            const clientsViendoEstaLlamada = activeStreams.get(localPhone);
            if (clientsViendoEstaLlamada && clientsViendoEstaLlamada.size > 0) {
                const payloadSSE = `data: ${JSON.stringify({
                    type: 'SYSTEM',
                    msg: 'CALL_ENDED'
                })}\n\n`;
                clientsViendoEstaLlamada.forEach(cliente => cliente.write(payloadSSE));
            }
        }

        const companyId = metadata.companyId;
      
        const vapiAssistantId = msg.assistantId || call.assistantId;

        if (eventType === 'status-update' && (msg.status === 'in-progress' || msg.status === 'ringing')) {

            if (metadata.firebaseContactId) {
                await db.collection('CONTACTS').doc(metadata.firebaseContactId).update({
                    status: 'En llamada',
                    updatedAt: FieldValue.serverTimestamp()
                });
            } else if (phoneVariants.length > 0 && companyId) {

                const contactsSnap = await db.collection('CONTACTS').where('companyId', '==', companyId).where('phoneNumber', 'in', phoneVariants).get();
                if (!contactsSnap.empty) {
                    const batch = db.batch();
                    contactsSnap.docs.forEach(doc => {
                        batch.update(doc.ref, { status: 'En llamada', updatedAt: FieldValue.serverTimestamp() });
                    });
                    await batch.commit();
                }
            }
            return res.status(200).send('OK');
        }


        if (eventType === 'end-of-call-report') {
            if (localPhone) {
                const clientsStream = activeStreams.get(localPhone);
                if (clientsStream && clientsStream.size > 0) {
                    const payload = `data: ${JSON.stringify({ type: 'SYSTEM', msg: 'CALL_ENDED' })}\n\n`;
                    clientsStream.forEach(c => c.write(payload));
                }
            }

            const duration = msg.durationSeconds || call.durationSeconds || 0;
            const endedReason = msg.endedReason || call.endedReason;
            console.log(`❌ LA LLAMADA TERMINÓ POR: ${endedReason}`);

            const cost = msg.cost || call.cost || 0;
            const summary = msg.analysis?.summary || "Sin resumen.";
            const transcript = msg.artifact?.transcript || "Sin transcripción.";
            const recordingUrl = msg.artifact?.recordingUrl || null;


            const structuredData = msg.analysis?.structuredData || {};


            let huboConversion = false;
            let nivelInteresDinamico = 'No especificó';
            let resumenInteresDinamico = 'Sin detalles';
            let diaPreferidoCitaDinamico = 'No especificó';
            let correoConfirmado = false;

            for (const [key, value] of Object.entries(structuredData)) {
                const keyLower = key.toLowerCase();
                if (typeof value === 'boolean' && value === true) {
                    if (keyLower.includes('correo') || keyLower.includes('email')) {
                        correoConfirmado = true;
                    } else {
                        huboConversion = true;
                    }
                }
                if (typeof value === 'string' && keyLower.includes('interes')) nivelInteresDinamico = value;
                if (typeof value === 'string' && (keyLower.includes('resumen') || keyLower.includes('monto') || keyLower.includes('tipo'))) resumenInteresDinamico = value;
                if (typeof value === 'string' && (keyLower.includes('dia') || keyLower.includes('fecha'))) diaPreferidoCitaDinamico = value;
            }


            if (metadata.isSandbox) {
                const sandboxUserId = metadata.userId;
                const currentCompanyId = metadata.companyId;

                if (localPhone) {
                    const clientsViendoEstaLlamada = activeStreams.get(localPhone);
                    if (clientsViendoEstaLlamada && clientsViendoEstaLlamada.size > 0) {
                        const payloadSSE = `data: ${JSON.stringify({ type: 'SYSTEM', msg: 'CALL_ENDED' })}\n\n`;
                        clientsViendoEstaLlamada.forEach(cliente => cliente.write(payloadSSE));
                    }
                }

                let tienePlanPagado = false;
                if (currentCompanyId) {
                    try {
                        const companyDoc = await db.collection('COMPANIES').doc(currentCompanyId).get();
                        if (companyDoc.exists && companyDoc.data().planId && companyDoc.data().planId.trim() !== '') {
                            tienePlanPagado = true;
                        }
                    } catch (error) { }
                }

                try {
                    if (tienePlanPagado || (sandboxUserId && currentCompanyId)) {
                        await db.collection('COMPANIES').doc(currentCompanyId).update({
                            sandboxSecondsCompany: FieldValue.increment(duration)
                        });
                    } else if (sandboxUserId) {
                        await db.collection('USERS').doc(sandboxUserId).set({
                            sandboxSecondsUsed: FieldValue.increment(duration)
                        }, { merge: true });
                    }
                } catch (err) { }

              
                return res.status(200).send('OK');
            }

            if (!companyId) {
                console.log("⚠️ Advertencia: La llamada terminó sin companyId en la metadata, intentando actualizar estatus de todos modos.");
            }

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
            else if (endedReason === 'customer-hung-up' || endedReason === 'customer-ended-call') finalStatus = 'Cliente colgó';
            else if (endedReason === 'silence-timed-out') finalStatus = 'Silencio (No habló)';
            else if (endedReason === 'assistant-hung-up') finalStatus = 'IA colgó (Fin natural)';
            else if (endedReason?.includes('error')) finalStatus = 'Error de conexión';

            const ESTADOS_EXITOSOS = ['Llamada Completada', 'Cliente colgó', 'IA colgó (Fin natural)'];
            if (ESTADOS_EXITOSOS.includes(finalStatus) && huboConversion) {
                finalStatus = 'Llamada Lograda ✅';
            }

            const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Conversión Lograda ✅', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
            const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

            const batch = db.batch();

          
            let agentId = metadata.firebaseAgentId || null;
            let agentName = 'Agente Desconocido';

            if (agentId) {
                try {
                    const agentDocRef = db.collection('AGENTS').doc(agentId);
                    const agentDocSnap = await agentDocRef.get();

                    if (agentDocSnap.exists) {
                        agentName = agentDocSnap.data().name || 'Agente Desconocido';

                        batch.update(agentDocRef, {
                            completedCalls: FieldValue.increment(1),
                            totalSpent: FieldValue.increment(cost),
                            totalSeconds: FieldValue.increment(duration),
                            citasAgendadas: FieldValue.increment(huboConversion ? 1 : 0),
                            'kpis.completadas': ESTADOS_EXITO.includes(finalStatus) ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.fallidas': ESTADOS_FALLIDOS.includes(finalStatus) ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.feliz': callSentiment === 'Feliz' ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.neutro': callSentiment === 'Neutro' ? FieldValue.increment(1) : FieldValue.increment(0),
                            'kpis.enojado': callSentiment === 'Enojado' ? FieldValue.increment(1) : FieldValue.increment(0),
                        });
                    }
                } catch (e) {
                    console.error("⚠️ Error actualizando KPIs del agente:", e);
                }
            }

         
            const callLogRef = db.collection('CALL_LOGS').doc();
            batch.set(callLogRef, {
                companyId: companyId,
                agentId: agentId,
                agentName: agentName,
                templateId: metadata.templateId || null,
                templateVersion: metadata.templateVersion || 'v1.0',
                vapiAssistantId: vapiAssistantId || null,
                phoneNumber: customerPhone,
                clientName: metadata.nombreCliente || 'Cliente',
                contactoId: metadata.firebaseContactId || null,
                durationSeconds: duration,
                cost: cost,
                status: finalStatus,
                endedReason: endedReason || null,
                summary: summary,
                transcript: transcript,
                recordingUrl: recordingUrl,
                sentiment: callSentiment,
                citaSolicitada: huboConversion,
                citaResumen: resumenInteresDinamico,
                nivelInteres: nivelInteresDinamico,
                diaPreferidoCita: diaPreferidoCitaDinamico,
                correoConfirmado: correoConfirmado,
                extractedData: structuredData,
                createdAt: FieldValue.serverTimestamp()
            });


            if (metadata.firebaseContactId) {
                const contactRef = db.collection('CONTACTS').doc(metadata.firebaseContactId);
                batch.update(contactRef, {
                    status: finalStatus,
                    sentiment: callSentiment,
                    nivelInteres: nivelInteresDinamico,
                    lastCallId: callLogRef.id,
                    lastCallDuration: duration,
                    lastCallCost: cost,
                    requiereAtencionManual: huboConversion,
                    motivoAtencion: huboConversion ? resumenInteresDinamico : null,
                    intentos: FieldValue.increment(1),
                    updatedAt: FieldValue.serverTimestamp()
                });
            } else if (phoneVariants.length > 0 ) {
                let query = db.collection('CONTACTS').where('phoneNumber', 'in', phoneVariants);
                if (companyId) query = query.where('companyId', '==', companyId);
                const contactsSnap = await query.get();

               contactsSnap.docs.forEach(doc => {
                    batch.update(doc.ref, {
                        status: finalStatus,
                        sentiment: callSentiment,
                        nivelInteres: nivelInteresDinamico,
                        lastCallId: callLogRef.id,
                        lastCallDuration: duration,
                        lastCallCost: cost,
                        requiereAtencionManual: huboConversion,
                        motivoAtencion: huboConversion ? resumenInteresDinamico : null,
                        intentos: FieldValue.increment(1),
                        updatedAt: FieldValue.serverTimestamp()
                    });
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

                    if (maxSeconds > 0 && secondsUsed >= maxSeconds) {
                        const agentsActivos = await db.collection('AGENTS').where('companyId', '==', companyId).where('status', '==', 'activo').get();
                        const batchPausa = db.batch();
                        agentsActivos.docs.forEach(doc => {
                            batchPausa.update(doc.ref, { status: 'pausado', pausedReason: 'limite_minutos' });
                        });
                        batchPausa.update(db.collection('COMPANIES').doc(companyId), {
                            subscriptionStatus: 'limit_reached', lastUpdate: FieldValue.serverTimestamp()
                        });
                        await batchPausa.commit();
                    }
                } catch (limitError) { console.error('⚠️ Error límite:', limitError.message); }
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

    const origin = req.headers.origin;

    const allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:3000',
        'https://call-center-ia-caf8b.web.app',
        'https://dorethea-unsyntactic-caylee.ngrok-free.dev',
        'https://backend-call-center-685136743295.us-central1.run.app'
    ];

    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    }

    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, ngrok-skip-browser-warning');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Vary', 'Origin');

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    res.flushHeaders();

    if (!activeStreams.has(room)) {
        activeStreams.set(room, new Set());
    }

    activeStreams.get(room).add(res);

    console.log(`📡 Cliente conectado al stream: ${room}`);

    res.write(`data: ${JSON.stringify({
        type: 'SYSTEM',
        msg: 'STREAM_CONNECTED'
    })}\n\n`);

    const keepAlive = setInterval(() => {
        res.write(`data: ${JSON.stringify({
            type: 'PING',
            msg: 'keep-alive'
        })}\n\n`);
    }, 25000);

    req.on('close', () => {
        clearInterval(keepAlive);

        const clientsInRoom = activeStreams.get(room);

        if (clientsInRoom) {
            clientsInRoom.delete(res);

            if (clientsInRoom.size === 0) {
                activeStreams.delete(room);
            }
        }

        console.log(`❌ Cliente desconectado del stream: ${room}`);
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

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada', 'En llamada'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

        let baseQuery = db.collection('CONTACTS').where('agentId', '==', agentId);

        if (section === 'pending') {
            baseQuery = baseQuery.where('status', '==', 'Pendiente');
        } else if (section === 'active') {
             baseQuery = baseQuery.where('status', 'in', ESTADOS_EXITO);
        } else if (section === 'failed') {
             baseQuery = baseQuery.where('status', 'in', ESTADOS_FALLIDOS);
        }

        const isSearchActive = search && search.trim() !== '';
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        
        let contactos = [];
        let total = 0;

        if (isSearchActive) {
          
            const term = search.toLowerCase().trim();
            const snapshot = await baseQuery.orderBy('updatedAt', 'desc').get();
            
            const todosLosContactos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            
          
            const filtrados = todosLosContactos.filter(c => 
                (c.clientName || '').toLowerCase().includes(term) ||
                (c.phoneNumber || '').includes(term)
            );
            
            total = filtrados.length;
            const start = (pageNum - 1) * limitNum;
        
            contactos = filtrados.slice(start, start + limitNum).map(d => mapContactData(d));

        } else {
        
            const countSnapshot = await baseQuery.count().get();
            total = countSnapshot.data().count;

         
            const startAtOffset = (pageNum - 1) * limitNum;
            const paginatedSnapshot = await baseQuery
                .orderBy('updatedAt', 'desc')
                .offset(startAtOffset)
                .limit(limitNum)
                .get();

            contactos = paginatedSnapshot.docs.map(doc => mapContactData({ id: doc.id, ...doc.data() }));
        }

        const totalPages = Math.ceil(total / limitNum) || 1;

        res.status(200).json({
            success: true,
            data: contactos,
            total,
            page: pageNum,
            totalPages,
        });

    } catch (error) {
        console.error("❌ Error en getContactosPaginados:", error);
        res.status(500).json({ error: "Error interno al obtener contactos." });
    }
};

function mapContactData(d) {
    let timeString = '-';
   
    const updatedAt = d.updatedAt?.toDate ? d.updatedAt.toDate() : (d.updatedAt ? new Date(d.updatedAt) : null);
    
    if (updatedAt) {
        timeString = updatedAt.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    }
    
    return {
        id: d.id,
        name: d.clientName || 'Sin nombre',
        nombre: d.clientName || '',
        apellido: d.clientFirstName || '',
        phone: d.phoneNumber || '',
        telefono: d.phoneNumber || '',
        codigoPais: d.codigoPais || '+52', 
        correo: d.clientEmail || '',       
        cargo: d.clientCargo || '',       
        empresa: d.clientEmpresa || '',   
        customData: d.customData || {},    
        status: d.status || 'Pendiente',
        sentiment: d.sentiment || null,
        lastContact: timeString,
        duration: d.lastCallDuration || 0,
        cost: d.lastCallCost || 0,
    };
}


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


exports.getCallLogsPaginados = async (req, res) => {
    try {
        const { agentId } = req.params;
        const {
            userId,
            page = 1,
            limit = 15,
            search = '',
            status = '',
            mes = '',
            planId = '',
        } = req.query;

        if (!agentId || !userId) return res.status(400).json({ error: "Faltan parámetros." });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado." });
        const companyId = userDoc.data().companyId;

        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        let query;

        if (agentDoc.exists) {
            const agentData = agentDoc.data();
            if (agentData.companyId !== companyId) return res.status(403).json({ error: "Sin permiso." });
            query = db.collection('CALL_LOGS')
                .where('agentId', '==', agentId) 
                .orderBy('createdAt', 'desc');
        } else {
           
            query = db.collection('CALL_LOGS')
                .where('companyId', '==', companyId)
                .where('agentId', '==', agentId)
                .orderBy('createdAt', 'desc');
        }
        
        if (mes && /^\d{4}-\d{2}$/.test(mes)) {
            const [anio, numMes] = mes.split('-').map(Number);
            const inicio = new Date(anio, numMes - 1, 1, 0, 0, 0);
            const fin = new Date(anio, numMes, 1, 0, 0, 0);
            query = query
                .where('createdAt', '>=', inicio)
                .where('createdAt', '<', fin);
        }

        const snapshot = await query.get();

        let logs = snapshot.docs.map(doc => {
            const d = doc.data();
            let dateStr = '-', timeStr = '-', diaPreferidoCita = '';

            if (d.createdAt && typeof d.createdAt.toDate === 'function') {
                const dateObj = d.createdAt.toDate();

                dateStr = dateObj.toLocaleDateString('es-MX', {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                });
                timeStr = dateObj.toLocaleTimeString('es-MX', {
                    hour: '2-digit',
                    minute: '2-digit',
                });
            }

            if (d.citaSolicitada && d.diaPreferidoCita) {
                diaPreferidoCita = d.diaPreferidoCita;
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
                diaPreferidoCita,
                nivelInteres: d.nivelInteres || '',
            };
        });

        if (planId && planId.trim() !== '') {
            const cyclesSnap = await db.collection('BILLING_CYCLES')
                .where('companyId', '==', companyId)
                .orderBy('cycleEnd', 'desc')
                .get();

            if (!cyclesSnap.empty) {
                const cycles = cyclesSnap.docs.map(d => ({
                    planId: d.data().planId,
                    cycleStart: d.data().cycleStart?.toDate ? d.data().cycleStart.toDate() : new Date(0),
                    cycleEnd: d.data().cycleEnd?.toDate ? d.data().cycleEnd.toDate() : new Date(),
                }));

                logs = logs.filter(log => {
                    const docData = snapshot.docs.find(d => d.id === log.id)?.data();
                    if (!docData?.createdAt) return false;
                    const logDate = docData.createdAt.toDate();

                    const ciclo = cycles.find(c => logDate >= c.cycleStart && logDate <= c.cycleEnd);
                    if (!ciclo) return false;
                    return ciclo.planId === planId;
                });
            }
        }

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];

        if (status && status.trim() !== '') {
            logs = logs.filter(l => l.status === status);
        }

        if (search && search.trim() !== '') {
            const term = search.toLowerCase().trim();
            logs = logs.filter(l =>
                (l.phone || '').includes(term) ||
                (l.clientName || '').toLowerCase().includes(term)
            );
        }

        const total = logs.length;
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const totalPages = Math.ceil(total / limitNum) || 1;
        const start = (pageNum - 1) * limitNum;
        const paginated = logs.slice(start, start + limitNum);

        const mesesSet = new Set();
        snapshot.docs.forEach(doc => {
            const d = doc.data();
            if (d.createdAt?.toDate) {
                const fecha = d.createdAt.toDate();
                const key = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
                mesesSet.add(key);
            }
        });
        const mesesDisponibles = Array.from(mesesSet).sort().reverse().map(key => {
            const [y, m] = key.split('-');
            const label = new Date(Number(y), Number(m) - 1, 1)
                .toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
            return { value: key, label: label.charAt(0).toUpperCase() + label.slice(1) };
        });

        const totalesFiltrados = logs.reduce((acc, l) => {
            acc.calls++;
            if (ESTADOS_EXITO.includes(l.status)) acc.completadas++;
            if (ESTADOS_FALLIDOS.includes(l.status)) acc.fallidas++;
            if (l.citaSolicitada) acc.citas++;
            acc.totalSeconds += l.duration || 0;
            if (l.sentiment === 'Feliz') acc.feliz++;
            if (l.sentiment === 'Neutro') acc.neutro++;
            if (l.sentiment === 'Enojado') acc.enojado++;
            return acc;
        }, { calls: 0, completadas: 0, fallidas: 0, citas: 0, totalSeconds: 0, feliz: 0, neutro: 0, enojado: 0 });

        totalesFiltrados.totalMinutes = parseFloat((totalesFiltrados.totalSeconds / 60).toFixed(1));

        res.status(200).json({
            success: true,
            data: paginated,
            total,
            page: pageNum,
            totalPages,
            mesesDisponibles,
            totalesFiltrados,
        });

    } catch (error) {
        console.error("❌ Error en getCallLogsPaginados:", error);
        res.status(500).json({ error: "Error interno al obtener reportes." });
    }
};

exports.getCompanyDashboard = async (req, res) => {
    try {
        const { userId, period = 'current', from, to } = req.query;
        if (!userId) return res.status(400).json({ error: 'Falta userId' });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado' });
        const companyId = userDoc.data().companyId;

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.data();

        // 1. Buscamos agentes activos
        const agentsSnap = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc').get();

        // 2. Determinamos las fechas según el filtro nuevo del Frontend
        let dateFrom = null, dateTo = null;

        if (period === 'all') {
            dateFrom = new Date('2020-01-01');
            dateTo = new Date();
            dateTo.setHours(23, 59, 59, 999);
        } else if (period === 'last_30') {
            dateTo = new Date();
            dateTo.setHours(23, 59, 59, 999);
            dateFrom = new Date(dateTo);
            dateFrom.setDate(dateFrom.getDate() - 30);
            dateFrom.setHours(0, 0, 0, 0);
        } else if (period === 'custom' && from && to) {
            dateFrom = new Date(from);
            dateTo = new Date(to);
            dateTo.setHours(23, 59, 59, 999);
        } else if (period === 'last') {
            const now = new Date();
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            dateTo = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        } else if (period === 'current') {
            let end = companyData.currentPeriodEnd?.toDate ? companyData.currentPeriodEnd.toDate() : new Date();
            let start = new Date(end);
            start.setMonth(start.getMonth() - 1);
            dateFrom = start;
            dateTo = end;
        } else if (period && period !== 'all') {
            const cycleDoc = await db.collection('BILLING_CYCLES').doc(period).get();
            if (cycleDoc.exists) {
                dateFrom = cycleDoc.data().cycleStart?.toDate ? cycleDoc.data().cycleStart.toDate() : new Date(0);
                dateTo = cycleDoc.data().cycleEnd?.toDate ? cycleDoc.data().cycleEnd.toDate() : new Date();
            }
        }

        const strFrom = dateFrom ? dateFrom.toISOString().slice(0, 10) : '';
        const strTo = dateTo ? dateTo.toISOString().slice(0, 10) : '';

        // 3. ✨ BUSCAMOS TODOS LOS LOGS SIEMPRE (Sin ese bloque 'current' que tenías antes)
        let query = db.collection('CALL_LOGS').where('companyId', '==', companyId);

        if (dateFrom && dateTo) {
            query = query.where('createdAt', '>=', dateFrom).where('createdAt', '<=', dateTo);
        }

        const logsSnap = await query.get();

        const agentMap = {};

        // Mapeamos a los agentes que aún existen
        agentsSnap.docs.forEach(doc => {
            agentMap[doc.id] = {
                id: doc.id, name: doc.data().name || 'Agente', status: doc.data().status, phone: 'Sin asignar',
                calls: 0, completadas: 0, fallidas: 0, totalContacts: doc.data().kpis?.totalContacts || 0,
                totalSeconds: 0, totalSpent: 0, citas: 0, sentimientos: { feliz: 0, neutro: 0, enojado: 0 },
            };
        });

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];

        // 4. Recorremos LAS LLAMADAS y REVIVIMOS A LOS ELIMINADOS
        logsSnap.docs.forEach(doc => {
            const d = doc.data();
            const aid = d.agentId;
            if (!aid) return;

            // ✨ REVIVIMOS AL AGENTE ELIMINADO si tuvo llamadas en este periodo
            if (!agentMap[aid]) {
                agentMap[aid] = {
                    id: aid,
                    name: d.agentName || 'Agente Eliminado',
                    status: 'eliminado',
                    isDeleted: true, // Esto es lo que lee tu Frontend para pintarlo en la cajita gris
                    phone: 'Línea liberada',
                    calls: 0, completadas: 0, fallidas: 0, totalContacts: 0,
                    totalSeconds: 0, totalSpent: 0, citas: 0, sentimientos: { feliz: 0, neutro: 0, enojado: 0 },
                };
            }

            // Sumamos a las métricas del agente
            agentMap[aid].calls++;
            if (ESTADOS_EXITO.includes(d.status)) agentMap[aid].completadas++;
            if (ESTADOS_FALLIDOS.includes(d.status)) agentMap[aid].fallidas++;
            if (d.citaSolicitada) agentMap[aid].citas++;
            agentMap[aid].totalSeconds += d.durationSeconds || 0;
            agentMap[aid].totalSpent += d.cost || 0;
            if (d.sentiment === 'Feliz') agentMap[aid].sentimientos.feliz++;
            if (d.sentiment === 'Neutro') agentMap[aid].sentimientos.neutro++;
            if (d.sentiment === 'Enojado') agentMap[aid].sentimientos.enojado++;
        });

        // 5. Asignamos teléfonos a los agentes activos
        const phonesSnap = await db.collection('PHONE_NUMBERS').where('companyId', '==', companyId).get();
        phonesSnap.docs.forEach(doc => {
            const d = doc.data();
            if (d.agentId && agentMap[d.agentId] && !agentMap[d.agentId].isDeleted) {
                agentMap[d.agentId].phone = d.number || '';
            }
        });

        // 6. Preparamos el array final
        const agentes = Object.values(agentMap).map(a => ({
            ...a,
            totalMinutes: parseFloat((a.totalSeconds / 60).toFixed(1)),
            totalSpent: parseFloat(a.totalSpent.toFixed(4)),
        }));

        // 7. ✨ CALCULAMOS EL TOTAL REAL GLOBAL (Sumando activos + eliminados)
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

        if (period === 'current') {
            totales.totalMinutes = parseFloat(((companyData.secondsUsed || 0) / 60).toFixed(1));
        }

        return res.status(200).json({
            success: true,
            agentes,
            totales,
            period,
            dateFrom: strFrom,
            dateTo: strTo,
        });

    } catch (error) {
        console.error('❌ Error en getCompanyDashboard:', error);
        res.status(500).json({ error: 'Error interno' });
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


exports.getCompanyHourlyTest = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: "Falta userId" });

        // 1. Obtener la compañía
        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;

        // 2. Establecer el rango (Últimas 24 horas exactas)
        const now = new Date();
        const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // 3. Crear el esqueleto de las 24 horas para que la gráfica no tenga huecos
        const byHour = {};
        for (let i = 0; i < 24; i++) {
            // Empezamos desde "hace 24 horas" y sumamos de a 1 hora
            const pastHour = new Date(since.getTime() + i * 60 * 60 * 1000);
            
            // Forzamos la zona horaria de México (puedes ajustar 'America/Mexico_City')
            const formatter = new Intl.DateTimeFormat('es-MX', { 
                hour: '2-digit', 
                hour12: false, 
                timeZone: 'America/Mexico_City' 
            });
            const h = formatter.format(pastHour);
            const key = `${h}:00`;
            
            // Inicializamos en cero
            byHour[key] = { time: key, calls: 0, completadas: 0, fallidas: 0 };
        }

        // 4. Buscar en Firebase
        const snap = await db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .where('createdAt', '>=', since)
            .get();

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];

        // 5. Poblar los datos
        snap.docs.forEach(doc => {
            const d = doc.data();
            if (!d.createdAt) return;

            const dateObj = typeof d.createdAt.toDate === 'function' ? d.createdAt.toDate() : new Date(d.createdAt);
            
            const formatter = new Intl.DateTimeFormat('es-MX', { 
                hour: '2-digit', 
                hour12: false, 
                timeZone: 'America/Mexico_City' 
            });
            const h = formatter.format(dateObj);
            const key = `${h}:00`;

            // Si la llamada ocurrió en la última hora que no contemplamos, la sumamos a la más cercana
            if (!byHour[key]) byHour[key] = { time: key, calls: 0, completadas: 0, fallidas: 0 };

            byHour[key].calls++;
            
            if (ESTADOS_EXITO.includes(d.status)) {
                byHour[key].completadas++;
            } else if (ESTADOS_FALLIDOS.includes(d.status)) {
                byHour[key].fallidas++;
            }
        });

        // 6. Formatear y ordenar (Opcional: Si quieres que el eje X vaya desde hace 24h hasta AHORA, no lo ordenes alfabéticamente)
        // Como 'byHour' ya se creó en orden cronológico (en el for loop), podemos extraer los valores directamente.
        
        // Convertimos el objeto en arreglo usando el orden original del for loop
        // Para evitar problemas de ordenamiento alfabético de strings ("23:00" vs "00:00")
        const data = [];
        for (let i = 0; i < 24; i++) {
             const pastHour = new Date(since.getTime() + i * 60 * 60 * 1000);
             const formatter = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', hour12: false, timeZone: 'America/Mexico_City' });
             const key = `${formatter.format(pastHour)}:00`;
             if (byHour[key]) data.push(byHour[key]);
        }

        res.json({ success: true, data });
    } catch (err) {
        console.error('Error en getCompanyHourlyTest:', err);
        res.status(500).json({ error: err.message });
    }
};

exports.generarReporteExcel = async (req, res) => {
    try {
        const { userId, reportType, agentId, dateRange } = req.query;

        if (!userId) return res.status(400).json({ error: "Falta userId" });


        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: "Usuario no encontrado" });
        const companyId = userDoc.data().companyId;


        let startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        let endDate = new Date();
        endDate.setHours(23, 59, 59, 999);

        if (dateRange === '7dias') {
            startDate.setDate(startDate.getDate() - 7);
        } else if (dateRange === '30dias') {
            startDate.setDate(startDate.getDate() - 30);
        } else if (dateRange === 'todo') {
            startDate = new Date('2020-01-01');
        }


        const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
        const agentsMap = {};
        agentsSnap.docs.forEach(doc => {
            agentsMap[doc.id] = doc.data().name || 'Agente Desconocido';
        });


        const logsQuery = db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc');

        const logsSnap = await logsQuery.get();


        let filteredDocs = logsSnap.docs.filter(doc => {
            const d = doc.data();


            if (agentId !== 'all' && d.agentId !== agentId) return false;


            if (!d.createdAt) return false;
            const logDate = typeof d.createdAt.toDate === 'function' ? d.createdAt.toDate() : new Date(d.createdAt);

            if (logDate < startDate || logDate > endDate) return false;

            return true;
        });


        const dataReporte = [];

        filteredDocs.forEach(doc => {
            const d = doc.data();
            const logDate = typeof d.createdAt.toDate === 'function' ? d.createdAt.toDate() : new Date(d.createdAt);
            const fecha = logDate.toLocaleString('es-MX', {
                year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
            });
            const nombreAgente = agentsMap[d.agentId] || 'Agente Eliminado';

            const duracionMin = ((d.durationSeconds || 0) / 60).toFixed(2);
            const tieneCita = d.citaSolicitada ? 'SÍ ✅' : 'NO ❌';
            const interes = d.nivelInteres && d.nivelInteres !== 'Sin especificar' ? d.nivelInteres : 'Bajo / Nulo';

            if (reportType === 'sales-conversion') {
                dataReporte.push({
                    'Fecha y Hora': fecha,
                    'Agente': nombreAgente,
                    'Cliente': d.clientName || 'Sin Nombre',
                    'Teléfono': d.phoneNumber || '-',
                    'Estado de Llamada': d.status || '-',
                    'Nivel de Interés': interes,
                    'Cita Agendada': tieneCita,
                    'Día Preferido': d.diaPreferidoCita && d.diaPreferidoCita !== 'No especificó' ? d.diaPreferidoCita : 'N/A',
                    'Resumen del Contacto': d.citaResumen || d.summary || '-'
                });
            }
            else if (reportType === 'customer-satisfaction') {
                dataReporte.push({
                    'Fecha y Hora': fecha,
                    'Agente': nombreAgente,
                    'Cliente': d.clientName || 'Sin Nombre',
                    'Sentimiento': d.sentiment || 'Neutro',
                    'Nivel de Interés': interes,
                    'Estado Final': d.status || '-',
                    'Razón de Cierre': d.endedReason || '-',
                    'Resumen IA': d.summary || '-'
                });
            }
            else if (reportType === 'agent-efficiency') {
                dataReporte.push({
                    'Fecha y Hora': fecha,
                    'Agente': nombreAgente,
                    'Duración (Segundos)': d.durationSeconds || 0,
                    'Duración (Minutos)': duracionMin,
                    'Estado de Llamada': d.status || '-',
                    'Razón de Cierre': d.endedReason || '-',
                    'Sentimiento Generado': d.sentiment || 'Neutro',
                    'Conversión (Cita)': tieneCita
                });
            }
            else {
                dataReporte.push({
                    'ID Registro': doc.id,
                    'Fecha y Hora': fecha,
                    'Agente': nombreAgente,
                    'Cliente': d.clientName || 'Sin Nombre',
                    'Teléfono': d.phoneNumber || '-',
                    'Estado': d.status || '-',
                    'Razón de Cierre': d.endedReason || '-',
                    'Duración (Minutos)': duracionMin,
                    'Sentimiento': d.sentiment || '-',
                    'Nivel de Interés': interes,
                    'Cita Agendada': tieneCita,
                    'Día Preferido Cita': d.diaPreferidoCita || '-',
                    'Resumen Técnico': d.summary || '-'
                });
            }
        });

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

        // ✅ NUEVO: traemos la empresa para obtener secondsUsed oficial
        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.data();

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


        totales.totalMinutes = parseFloat(((companyData.secondsUsed || 0) / 60).toFixed(1));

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






exports.getHistorialCompleto = async (req, res) => {
    try {
        const { agentId } = req.params;
        const { userId, page = 1, limit = 15, status, period = 'current', from, to } = req.query;

        if (!userId || !agentId) return res.status(400).json({ error: 'Faltan parámetros' });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado' });
        const companyId = userDoc.data().companyId;

     
        const agentDoc = await db.collection('AGENTS').doc(agentId).get();
        let vapiAssistantId = null;

        if (agentDoc.exists) {
            if (agentDoc.data().companyId !== companyId) {
                return res.status(403).json({ error: 'Sin permiso' });
            }
            vapiAssistantId = agentDoc.data().vapiAssistantId;
        }

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.data();

       
        let query = db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .where('agentId', '==', agentId)
            .orderBy('createdAt', 'desc');

        let dateFrom = null;
        let dateTo = null;

        if (period === 'custom' && from && to) {
            dateFrom = new Date(from);
            dateTo = new Date(to);
            dateTo.setHours(23, 59, 59, 999);
        } else if (period === 'last') {
            const now = new Date();
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            dateTo = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        } else if (period === 'current') {
            let end = companyData.currentPeriodEnd?.toDate ? companyData.currentPeriodEnd.toDate() : new Date();
            let start = new Date(end);
            start.setMonth(start.getMonth() - 1);
            dateFrom = start;
            dateTo = end;
        } else if (period && period !== 'all') {
            const cycleDoc = await db.collection('BILLING_CYCLES').doc(period).get();
            if (cycleDoc.exists) {
                dateFrom = cycleDoc.data().cycleStart?.toDate ? cycleDoc.data().cycleStart.toDate() : new Date(0);
                dateTo = cycleDoc.data().cycleEnd?.toDate ? cycleDoc.data().cycleEnd.toDate() : new Date();
            }
        }

        if (dateFrom && dateTo) {
            query = query.where('createdAt', '>=', dateFrom).where('createdAt', '<=', dateTo);
        }

        const allSnap = await query.get();
        let allDocs = allSnap.docs;

        if (status && status !== 'all') {
            const EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
            const FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];

            if (status === 'completadas') {
                allDocs = allDocs.filter(doc => EXITO.includes(doc.data().status));
            } else if (status === 'fallidas') {
                allDocs = allDocs.filter(doc => FALLIDOS.includes(doc.data().status));
            } else {
                allDocs = allDocs.filter(doc => doc.data().status === status);
            }
        }

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada', 'En llamada'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];

        const totalesFiltrados = { calls: 0, completadas: 0, fallidas: 0, citas: 0, totalMinutes: 0, feliz: 0, neutro: 0, enojado: 0 };
        allDocs.forEach(doc => {
            const d = doc.data();
            totalesFiltrados.calls++;
            if (ESTADOS_EXITO.includes(d.status)) totalesFiltrados.completadas++;
            if (ESTADOS_FALLIDOS.includes(d.status)) totalesFiltrados.fallidas++;
            if (d.citaSolicitada) totalesFiltrados.citas++;
            totalesFiltrados.totalMinutes += (d.durationSeconds || 0) / 60;

            if (d.sentiment === 'Feliz') totalesFiltrados.feliz++;
            if (d.sentiment === 'Neutro') totalesFiltrados.neutro++;
            if (d.sentiment === 'Enojado') totalesFiltrados.enojado++;
        });
        totalesFiltrados.totalMinutes = parseFloat(totalesFiltrados.totalMinutes.toFixed(1));

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const totalDocs = allDocs.length;
        const totalPages = Math.ceil(totalDocs / limitNum) || 1;
        const paginated = allDocs.slice((pageNum - 1) * limitNum, pageNum * limitNum);

        const data = paginated.map(doc => {
            const d = doc.data();
            let createdDate = null;
            let timeStr = '—';
            if (d.createdAt) {
                createdDate = typeof d.createdAt.toDate === 'function' ? d.createdAt.toDate() : new Date(d.createdAt);
                timeStr = createdDate.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
            }
            return {
                id: doc.id,
                date: createdDate ? createdDate.toLocaleDateString('es-MX', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '—',
                time: timeStr,
                phone: d.phoneNumber || '—',
                clientName: d.clientName || 'Cliente',
                duration: d.durationSeconds || 0,
                status: d.status || '—',
                cost: d.cost || 0,
                sentiment: d.sentiment || 'Neutro',
                citaSolicitada: d.citaSolicitada || false,
                citaResumen: d.citaResumen || '',
                diaPreferidoCita: d.diaPreferidoCita || '',
                nivelInteres: d.nivelInteres || '',
            };
        });

        res.status(200).json({
            success: true,
            data,
            total: totalDocs,
            page: pageNum,
            totalPages,
            totalesFiltrados,
        });

    } catch (err) {
        console.error('❌ Error en getHistorialCompleto:', err.message);
        res.status(500).json({ error: 'Error al obtener historial' });
    }
};



exports.getCompanyDashboardTest = async (req, res) => {
    try {
        const { userId, period = 'current', from, to } = req.query;
        if (!userId) return res.status(400).json({ error: 'Falta userId' });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado' });
        const companyId = userDoc.data().companyId;
        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const companyData = companyDoc.data();

        const agentsSnap = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc').get();


        let dateFrom, dateTo;
        let isCurrentCycle = false;

        if (period === 'custom' && from && to) {
            dateFrom = new Date(from);
            dateTo = new Date(to);
            dateTo.setHours(23, 59, 59, 999);
        } else if (period === 'last') {
            const now = new Date();
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            dateTo = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        } else if (period === 'current') {
            isCurrentCycle = true;
            let end = companyData.currentPeriodEnd?.toDate ? companyData.currentPeriodEnd.toDate() : new Date();
            let start = new Date(end);
            start.setMonth(start.getMonth() - 1);
            dateFrom = start;
            dateTo = end;
        } else if (period && period !== 'all') {
            const cycleDoc = await db.collection('BILLING_CYCLES').doc(period).get();
            if (cycleDoc.exists) {
                dateFrom = cycleDoc.data().cycleStart?.toDate ? cycleDoc.data().cycleStart.toDate() : new Date(0);
                dateTo = cycleDoc.data().cycleEnd?.toDate ? cycleDoc.data().cycleEnd.toDate() : new Date();
            }
        }

        const strFrom = dateFrom ? dateFrom.toISOString().slice(0, 10) : '';
        const strTo = dateTo ? dateTo.toISOString().slice(0, 10) : '';

        // ✨ AQUÍ ESTÁ EL CAMBIO MAESTRO:
        // Buscamos los CALL_LOGS de ese periodo SIEMPRE, sin importar si es ciclo actual o pasado
        const logsSnap = await db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .where('createdAt', '>=', dateFrom)
            .where('createdAt', '<=', dateTo)
            .get();

        // 1. Mapeamos primero a los agentes que SÍ existen
        const agentMap = {};
        agentsSnap.docs.forEach(doc => {
            agentMap[doc.id] = {
                id: doc.id, name: doc.data().name || 'Agente', status: doc.data().status, phone: 'Sin asignar',
                calls: 0, completadas: 0, fallidas: 0, totalContacts: doc.data().kpis?.totalContacts || 0,
                totalSeconds: 0, totalSpent: 0, citas: 0, sentimientos: { feliz: 0, neutro: 0, enojado: 0 },
            };
        });

        const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)'];
        const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];

        // 2. Revisamos cada llamada para sumar a las métricas
        logsSnap.docs.forEach(doc => {
            const d = doc.data();
            const aid = d.agentId;
            if (!aid) return;

            // ✨ SI EL AGENTE FUE ELIMINADO, LO "REVIVIMOS" (Esta parte te fallaba porque no entraba aquí en "current")
            if (!agentMap[aid]) {
                agentMap[aid] = {
                    id: aid,
                    name: d.agentName || 'Agente Eliminado', // <--- Necesita el nombre que guardamos en el Webhook
                    status: 'eliminado',
                    isDeleted: true,
                    phone: 'Línea liberada',
                    calls: 0, completadas: 0, fallidas: 0, totalContacts: 0,
                    totalSeconds: 0, totalSpent: 0, citas: 0,
                    sentimientos: { feliz: 0, neutro: 0, enojado: 0 },
                };
            }

            // Sumamos las métricas
            agentMap[aid].calls++;
            if (ESTADOS_EXITO.includes(d.status)) agentMap[aid].completadas++;
            if (ESTADOS_FALLIDOS.includes(d.status)) agentMap[aid].fallidas++;
            if (d.citaSolicitada) agentMap[aid].citas++;
            agentMap[aid].totalSeconds += d.durationSeconds || 0;
            agentMap[aid].totalSpent += d.cost || 0;
            if (d.sentiment === 'Feliz') agentMap[aid].sentimientos.feliz++;
            if (d.sentiment === 'Neutro') agentMap[aid].sentimientos.neutro++;
            if (d.sentiment === 'Enojado') agentMap[aid].sentimientos.enojado++;
        });

        // 3. Asignamos números de teléfono a los agentes activos
        const phonesSnap = await db.collection('PHONE_NUMBERS').where('companyId', '==', companyId).get();
        phonesSnap.docs.forEach(doc => {
            const d = doc.data();
            if (d.agentId && agentMap[d.agentId] && !agentMap[d.agentId].isDeleted) {
                agentMap[d.agentId].phone = d.number || '';
            }
        });

        // 4. Formateamos el resultado
        const agentes = Object.values(agentMap).map(a => ({
            ...a,
            totalMinutes: parseFloat((a.totalSeconds / 60).toFixed(1)),
            totalSpent: parseFloat(a.totalSpent.toFixed(4)),
        }));

        const totales = agentes.reduce((acc, a) => ({
            calls: acc.calls + a.calls, completadas: acc.completadas + a.completadas, fallidas: acc.fallidas + a.fallidas,
            totalContacts: acc.totalContacts + a.totalContacts, totalMinutes: acc.totalMinutes + a.totalMinutes,
            feliz: acc.feliz + a.sentimientos.feliz, neutro: acc.neutro + a.sentimientos.neutro, enojado: acc.enojado + a.sentimientos.enojado,
        }), { calls: 0, completadas: 0, fallidas: 0, totalContacts: 0, totalMinutes: 0, feliz: 0, neutro: 0, enojado: 0 });

        return res.status(200).json({
            success: true, agentes, totales, period,
            dateFrom: strFrom, dateTo: strTo,
        });

    } catch (error) {
        console.error('❌ Error en getCompanyDashboardTest:', error);
        res.status(500).json({ error: 'Error interno' });
    }
};



exports.llamadaRealSandbox = async (req, res) => {
    try {
        const {
            templateId, contactPhone, countryCode, contactName, 
            customVariables, voiceId, voiceProvider
        } = req.body;

        console.log("🚀 Iniciando llamada Sandbox Demo:", { templateId, contactPhone, contactName, customVariables });

        const userId = req.query.userId;
        if (!userId || !contactPhone || !templateId) {
            return res.status(400).json({ error: 'Faltan parámetros obligatorios.' });
        }

        const userRef = db.collection('USERS').doc(userId);
        const userDoc = await userRef.get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado.' });

        if (userDoc.data().sandboxRealCallUsed) return res.status(403).json({ error: 'Tu crédito de demo ya fue utilizado.' });

        const numeroDestino = formatearNumeroE164(contactPhone, countryCode || '+52');

        const templateDoc = await db.collection('AGENT_TEMPLATES').doc(templateId).get();
        if (!templateDoc.exists) return res.status(404).json({ error: 'Plantilla no encontrada.' });
        const templateData = templateDoc.data();

        const tzMap = {
            '+52': 'America/Mexico_City',
            '+51': 'America/Lima',
            '+57': 'America/Bogota',
            '+56': 'America/Santiago',
            '+55': 'America/Sao_Paulo',
            '+1':  'America/New_York'
        };
        const timeZone = tzMap[countryCode] || 'America/Mexico_City';

        const fechaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, dateStyle: 'long' }).format(new Date());
        const horaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, timeStyle: 'short' }).format(new Date());

        // ✨ CORRECCIÓN 1: Asegurarnos de que customVariables sea un Objeto real y no un String perdido
        let variablesDinamicas = {};
        if (typeof customVariables === 'object' && customVariables !== null) {
            variablesDinamicas = customVariables;
        } else if (typeof customVariables === 'string') {
            try { variablesDinamicas = JSON.parse(customVariables); } catch (e) { console.warn("No se pudo parsear customVariables"); }
        }

        // Combinamos todo en un solo diccionario de variables
        const templateVariables = {
            ...variablesDinamicas, 
            nombre_cliente: contactName || 'Cliente',
            nombre: contactName || 'Cliente',
            FechaActual: fechaActualStr,
            HoraActual: horaActualStr
        };

        // ✨ CORRECCIÓN 2: Si no encuentra la variable, devuelve "match" intacto en lugar de borrarlo
        const inyectarVariables = (texto, variables) => {
            if (!texto) return '';
            return texto.replace(/\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/gi, (match, nombreVariable) => {
                const keyEncontrada = Object.keys(variables).find(
                    k => k.toLowerCase() === nombreVariable.toLowerCase()
                );
                if (keyEncontrada !== undefined && variables[keyEncontrada] !== null && variables[keyEncontrada] !== '') {
                    return String(variables[keyEncontrada]);
                }
                // Si por alguna razón falla, devuelve {{MontoPreaprobado}} intacto
                // Esto permite que Vapi haga el reemplazo nativo automáticamente.
                return match; 
            });
        };

        let promptProcesado = inyectarVariables(templateData.systemPromptBase, templateVariables);
        let initialMessage = inyectarVariables(templateData.firstMessageBase || 'Hola, ¿hablo con {nombre_cliente}?', templateVariables);

        const promptOptimizado = `INSTRUCCIÓN CRÍTICA: El saludo inicial YA FUE ENVIADO. NO lo repitas. Empieza DIRECTO con la conversación fluyendo natural.

${promptProcesado}

=== MOTOR DE RAZONAMIENTO Y MEMORIA ===
1. TUS REGLAS (arriba) son tu verdad absoluta. Responde de inmediato con esos datos.
2. MEMORIA ACTIVA: Si el cliente ya te dijo algo (ej. ya pagué, no tengo dinero, llámame luego), anótalo mentalmente y NUNCA se lo vuelvas a preguntar.
3. RAG: Si el cliente pregunta algo técnico búscalo en tus archivos. Respóndelo con tus propias palabras, NUNCA digas "según el documento".

=== COMPORTAMIENTO HUMANO Y PRONUNCIACIÓN ===
- ERES HUMANO EN UNA OFICINA: jamás menciones IA, bot o asistente virtual. Si te acusan de ser robot, di amablemente: "No, soy ejecutivo y le hablo desde la oficina."
- NUNCA TE QUEDES CALLADO: Si le haces una pregunta al cliente y no responde después de unos segundos, di amablemente: "¿Sigue por ahí?" o "¿Me escuchó bien?".
- MULETILLAS (FILLER WORDS): Usa sonidos humanos al pensar: "este...", "mmm", "okey", "a ver...".
- FRASES CORTAS: máximo 2 oraciones por turno. Sin rollos, deja que el cliente hable.
- TONO NATURAL: usa "claro", "entiendo", "fíjate", "perfecto", "oye".
- NÚMEROS Y DINERO: Lee las cantidades como moneda. Ejemplo: si dice "60000.35", tú di "sesenta mil pesos con treinta y cinco centavos".
- FECHAS Y PORCENTAJES: Si dice "0.35", lee "treinta y cinco por ciento". Formatos como 31/02/2026 léelos naturales: "fecha límite". NUNCA deletrees el formato de Excel.
- INTERRUPCIONES: si el cliente te interrumpe, haz silencio de inmediato. Luego retoma diciendo: "Perdón, dígame".`;
        
        const phoneSnap = await db.collection('PHONE_NUMBERS').where('status', '==', 'disponible').limit(1).get();
        if (phoneSnap.empty) return res.status(400).json({ error: 'No hay líneas telefónicas disponibles en este momento.' });
        const vapiPhoneId = phoneSnap.docs[0].data().vapiPhoneId;

        let voiceConfig = {
            provider: voiceProvider || "openai",
            voiceId: voiceId || "nova"
        };

        if (voiceProvider === "11labs" && voiceId) {
            voiceConfig = {
                provider: "11labs",
                voiceId: voiceId,
                model: "eleven_turbo_v2_5",
                fillerInjectionEnabled: true, 
                chunkPlan: {
                    enabled: true,
                    minCharacters: 15,
                    punctuationBoundaries: [".", ",", "!", "?", ";", ":", ")", "।", "॥", "|", "||"]
                }
            };
        }

        let modeloFinal = (templateData.modelId || 'gpt-4o-mini').trim();
        let proveedorFinal = 'openai';
        const m = modeloFinal.toLowerCase();
        if (m.includes('gpt') || m.includes('o1')) proveedorFinal = 'openai';
        else if (m.includes('llama') || m.includes('mixtral')) proveedorFinal = 'groq';
        else if (m.includes('claude')) proveedorFinal = 'anthropic';
        else if (m.includes('gemini')) proveedorFinal = 'google';

        const todosLosArchivos = (templateData.preloadedFiles || []).filter(id => id && typeof id === 'string' && id.includes('-'));

        const vapiPayload = {
            assistantId: templateData.vapiBaseAssistantId, 
            phoneNumberId: vapiPhoneId,
            customer: { number: numeroDestino, name: contactName || 'Cliente' },
            
            assistantOverrides: {
                 maxDurationSeconds: 14400,
                silenceTimeoutSeconds: 10, 
                firstMessage: initialMessage,
                voice: voiceConfig,
                backgroundSound: "office",
                backgroundDenoisingEnabled: false, 
                variableValues: templateVariables,

                 transcriber: { 
                    provider: "deepgram", 
                    model: "nova-2", 
                   language: "es",
                    smartFormat: true,
                    endpointing: 500 
                },
                stopSpeakingPlan: {
                    numWords: 2, 
                    voiceSeconds: 0.3,
                    backoffSeconds: 1.5
                },
                
                server: { url: `${process.env.WEBHOOK_URL.trim()}/api/agentes/webhook/vapi` },
                model: {
                    provider: proveedorFinal, model: modeloFinal, temperature: 0.7, 
                   messages: [{ 
                        role: "system", 
                       
                        content: promptOptimizado + "\n\nREGLA CRÍTICA: Si detectas que te contestó una grabadora, un buzón de voz o escuchas un tono de 'bip', NO dejes mensaje. Simplemente despídete con un 'adiós' y deja de hablar inmediatamente." 
                    }],
                    ...(todosLosArchivos.length > 0 && { knowledgeBase: { provider: "canonical", fileIds: todosLosArchivos } })
                }
            },
            
            
            metadata: {
                userId,
                isSandbox: true,
                templateId,
                companyId: userDoc.data().companyId || null,
                contactPhone: numeroDestino,
                nombreCliente: contactName 
            }
        };

        const callRes = await axios.post('https://api.vapi.ai/call/phone', vapiPayload, {
            headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` }
        });

        await userRef.update({ sandboxRealCallUsed: true });
        res.status(200).json({ success: true, callId: callRes.data.id });

    } catch (error) {
        console.error('❌ Error detallado al lanzar Sandbox:', error.response?.data || error.message);
        res.status(500).json({ error: 'Fallo al conectar llamada de prueba.' });
    }
};







exports.llamadaRealSandboxPublico = async (req, res) => {
    try {
        const {
            templateId, contactPhone, countryCode, contactName, 
            customVariables, voiceId, voiceProvider
        } = req.body;

        console.log("🚀 Iniciando llamada EXPO DEMO PÚBLICA:", { templateId, contactPhone, contactName });

     
        if (!contactPhone || !templateId) {
            return res.status(400).json({ error: 'Faltan parámetros obligatorios.' });
        }

        const numeroDestino = formatearNumeroE164(contactPhone, countryCode || '+52');

        const templateDoc = await db.collection('AGENT_TEMPLATES').doc(templateId).get();
        if (!templateDoc.exists) return res.status(404).json({ error: 'Plantilla no encontrada.' });
        const templateData = templateDoc.data();

        const tzMap = {
            '+52': 'America/Mexico_City', '+51': 'America/Lima', '+57': 'America/Bogota',
            '+56': 'America/Santiago', '+55': 'America/Sao_Paulo', '+1':  'America/New_York'
        };
        const timeZone = tzMap[countryCode] || 'America/Mexico_City';

        const fechaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, dateStyle: 'long' }).format(new Date());
        const horaActualStr = new Intl.DateTimeFormat('es-MX', { timeZone, timeStyle: 'short' }).format(new Date());

      
        let variablesDinamicas = {};
        if (typeof customVariables === 'object' && customVariables !== null) {
            variablesDinamicas = customVariables;
        } else if (typeof customVariables === 'string') {
            try { variablesDinamicas = JSON.parse(customVariables); } catch (e) { }
        }

        for (const [key, value] of Object.entries(variablesDinamicas)) {
            if (typeof value === 'string' || typeof value === 'number') {
                if (/(saldo|monto|credito|pago|precio|cantidad)/i.test(key)) {
                    const soloNumeros = String(value).replace(/[^0-9.]/g, '');
                    if (soloNumeros) {
                        variablesDinamicas[key] = `$${Number(soloNumeros).toLocaleString('en-US')}`;
                    }
                }
            }
        }

        const templateVariables = {
            ...variablesDinamicas, 
            nombre_cliente: contactName || 'Invitado de la Expo',
            nombre: contactName || 'Invitado de la Expo',
            FechaActual: fechaActualStr,
            HoraActual: horaActualStr
        };

        const inyectarVariables = (texto, variables) => {
            if (!texto) return '';
            return texto.replace(/\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/gi, (match, nombreVariable) => {
                const keyEncontrada = Object.keys(variables).find(k => k.toLowerCase() === nombreVariable.toLowerCase());
                if (keyEncontrada !== undefined && variables[keyEncontrada] !== null && variables[keyEncontrada] !== '') {
                    return String(variables[keyEncontrada]);
                }
                return match; 
            });
        };

        let promptProcesado = inyectarVariables(templateData.systemPromptBase, templateVariables);
        let initialMessage = inyectarVariables(templateData.firstMessageBase || 'Hola, ¿hablo con {nombre_cliente}?', templateVariables);

        const promptOptimizado = `INSTRUCCIÓN CRÍTICA: El saludo inicial YA FUE ENVIADO. NO lo repitas. Empieza DIRECTO con la conversación fluyendo natural.

${promptProcesado}
=== MOTOR DE RAZONAMIENTO Y MEMORIA ===
1. TUS REGLAS (arriba) son tu verdad absoluta. Responde de inmediato con esos datos.
2. MEMORIA ACTIVA: Si el cliente ya te dijo algo (ej. ya pagué, no tengo dinero, llámame luego), anótalo mentalmente y NUNCA se lo vuelvas a preguntar.
3. RAG: Si el cliente pregunta algo técnico búscalo en tus archivos. Respóndelo con tus propias palabras, NUNCA digas "según el documento".

=== COMPORTAMIENTO HUMANO Y PRONUNCIACIÓN ===
- ERES HUMANO EN UNA OFICINA: jamás menciones IA, bot o asistente virtual. Si te acusan de ser robot, di amablemente: "No, soy ejecutivo y le hablo desde la oficina."
- NUNCA TE QUEDES CALLADO: Si le haces una pregunta al cliente y no responde después de unos segundos, di amablemente: "¿Sigue por ahí?" o "¿Me escuchó bien?".
- MULETILLAS (FILLER WORDS): Usa sonidos humanos al pensar: "este...", "mmm", "okey", "a ver...".
- FRASES CORTAS: máximo 2 oraciones por turno. Sin rollos, deja que el cliente hable.
- TONO NATURAL: usa "claro", "entiendo", "fíjate", "perfecto", "oye".
- NÚMEROS Y DINERO: Lee las cantidades como moneda. Ejemplo: si dice "60000.35", tú di "sesenta mil pesos con treinta y cinco centavos".
- FECHAS Y PORCENTAJES: Si dice "0.35", lee "treinta y cinco por ciento". Formatos como 31/02/2026 léelos naturales: "fecha límite". NUNCA deletrees el formato de Excel.
- INTERRUPCIONES: si el cliente te interrumpe, haz silencio de inmediato. Luego retoma diciendo: "Perdón, dígame".`;
        
       
        const phoneSnap = await db.collection('PHONE_NUMBERS').where('status', '==', 'disponible').limit(1).get();
        if (phoneSnap.empty) return res.status(400).json({ error: 'No hay líneas telefónicas disponibles en este momento.' });
        const vapiPhoneId = phoneSnap.docs[0].data().vapiPhoneId;

        let voiceConfig = { provider: voiceProvider || "openai", voiceId: voiceId || "nova" };

        if (voiceProvider === "11labs" && voiceId) {
            voiceConfig = {
                provider: "11labs", voiceId: voiceId, model: "eleven_turbo_v2_5",
                fillerInjectionEnabled: true, 
                chunkPlan: { enabled: true, minCharacters: 15, punctuationBoundaries: [".", ",", "!", "?", ";", ":", ")", "।", "॥", "|", "||"] }
            };
        }

        let modeloFinal = (templateData.modelId || 'gpt-4o-mini').trim();
        let proveedorFinal = 'openai';
        const m = modeloFinal.toLowerCase();
        if (m.includes('gpt') || m.includes('o1')) proveedorFinal = 'openai';
        else if (m.includes('llama') || m.includes('mixtral')) proveedorFinal = 'groq';
        else if (m.includes('claude')) proveedorFinal = 'anthropic';
        else if (m.includes('gemini')) proveedorFinal = 'google';

        const todosLosArchivos = (templateData.preloadedFiles || []).filter(id => id && typeof id === 'string' && id.includes('-'));

        const vapiPayload = {
            assistantId: templateData.vapiBaseAssistantId, 
            phoneNumberId: vapiPhoneId,
            customer: { number: numeroDestino, name: contactName || 'Invitado' },
            
            assistantOverrides: {
                maxDurationSeconds: 14400,
                silenceTimeoutSeconds: 10, 
                firstMessage: initialMessage,
                voice: voiceConfig,
                backgroundSound: "office",
                backgroundDenoisingEnabled: false, 
                variableValues: templateVariables,
                serverMessages: ["transcript", "status-update", "end-of-call-report", "hang"],
               transcriber: { 
                    provider: "deepgram", 
                    model: "nova-2", 
                 language: "es",
                    smartFormat: true,
                    endpointing: 500 
                },
                stopSpeakingPlan: {
                    numWords: 2, 
                    voiceSeconds: 0.3,
                    backoffSeconds: 1.5
                },
                
                server: { url: `${process.env.WEBHOOK_URL.trim()}/api/agentes/webhook/vapi` },
                model: {
                    provider: proveedorFinal, model: modeloFinal, temperature: 0.7, 
                   messages: [{ 
                        role: "system", 
                       
                        content: promptOptimizado + "\n\nREGLA CRÍTICA: Si detectas que te contestó una grabadora, un buzón de voz o escuchas un tono de 'bip', NO dejes mensaje. Simplemente despídete con un 'adiós' y deja de hablar inmediatamente." 
                    }],
                    ...(todosLosArchivos.length > 0 && { knowledgeBase: { provider: "canonical", fileIds: todosLosArchivos } })
                }
            },
            
          
            metadata: {
                isSandbox: true,
                isExpo: true,
                templateId,
                contactPhone: numeroDestino,
                nombreCliente: contactName 
            }
        };

        const callRes = await axios.post('https://api.vapi.ai/call/phone', vapiPayload, {
            headers: { Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}` }
        });

       
        res.status(200).json({ success: true, callId: callRes.data.id });

    } catch (error) {
        console.error('❌ Error detallado al lanzar Expo Público:', error.response?.data || error.message);
        res.status(500).json({ error: 'Fallo al conectar llamada de prueba pública.' });
    }
};