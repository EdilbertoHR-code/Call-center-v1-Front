require('dotenv').config();
const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');
const multer = require('multer');


const COLLECTION_NAME = 'AGENT_TEMPLATES';
const BUCKET_NAME = 'call-center-ia-caf8b.firebasestorage.app';



const VAPI_API_KEY = process.env.VAPI_PRIVATE_KEY;
const VOICE_PROVIDER = process.env.VAPI_VOICE_PROVIDER || '11labs';
const VOICE_ID = process.env.VAPI_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
const VAPI_BASE_URL = 'https://api.vapi.ai';



const upload = multer({ storage: multer.memoryStorage() });

exports.uploadMiddleware = upload.fields([
    { name: 'trainingFiles', maxCount: 10 },
    { name: 'exampleFile', maxCount: 1 }
]);

const uploadFileToStorage = async (file, folder) => {
    const bucket = admin.storage().bucket(BUCKET_NAME);
    const safeName = file.originalname.replace(/\s/g, '_');
    const uniquePath = `${folder}/${Date.now()}_${safeName}`;
    const fileRef = bucket.file(uniquePath);

    await fileRef.save(file.buffer, {
        metadata: { contentType: file.mimetype }
    });

    return {
        name: file.originalname,
        url: `https://firebasestorage.googleapis.com/v0/b/${BUCKET_NAME}/o/${encodeURIComponent(uniquePath)}?alt=media`
    };
};

const safeParseJSON = (value, fallback) => {
    if (!value) return fallback;
    if (typeof value !== 'string') return value;
    try {
        return JSON.parse(value);
    } catch (e) {
        console.warn('⚠️ safeParseJSON falló para el valor:', value);
        return fallback;
    }
};


const generateUniqueTemplateId = async (type, name) => {
    const typePrefix = type === 'produccion' ? 'prod' : 'demo';

    const nameSlug = name
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") 
        .replace(/[^a-z0-9]+/g, '_') 
        .replace(/(^_|_$)/g, ''); 

   
    let counter = 1;
   
    let uniqueId = `${typePrefix}_${nameSlug}`;

   
    while (true) {
        const docRef = await db.collection(COLLECTION_NAME).doc(uniqueId).get();
        if (!docRef.exists) {
            break;
        }
        
        counter++; 
        uniqueId = `${typePrefix}_${nameSlug}_${counter}`;
    }

    
    return { uniqueId, versionStr: `v1.0` };
};

// =========================================================
// ORQUESTADOR VAPI (Crea el cerebro del Agente)
// =========================================================
async function createVapiAssistant(name, systemPrompt, firstMessage, structuredSchema) {
    console.log('\n🤖 Orquestando nuevo asistente en Vapi...');

    if (!VAPI_API_KEY) throw new Error("Falta VAPI_PRIVATE_KEY en tu archivo .env");

    const properties = {};
    for (const [key, val] of Object.entries(structuredSchema || {})) {
        properties[key] = { type: val.type, description: val.description };
    }

    const payload = {
        name: `[MOLDE] ${name}`,
        model: {
            provider: 'openai',
            model: 'gpt-4o-mini',
            systemPrompt: systemPrompt,
            temperature: 0.7,
        },
        voice: {
            provider: VOICE_PROVIDER,
            voiceId: VOICE_ID,
        },
        firstMessage: firstMessage,
        transcriber: {
            provider: 'deepgram',
            model: 'nova-2',
            language: 'es',
        },
        silenceTimeoutSeconds: 30,
        maxDurationSeconds: 14400,
        backgroundDenoisingEnabled: true,
        responseDelaySeconds: 0.5,
        endCallMessage: 'Fue un placer hablar contigo. Que tengas un excelente día.',
        endCallPhrases: ['hasta luego', 'adiós', 'que tenga buen día', 'gracias hasta luego'],
        analysisPlan: {
            structuredDataPrompt: 'Analiza la transcripción de la llamada y extrae los siguientes datos en formato JSON.',
            structuredDataSchema: {
                type: 'object',
                properties: properties,
            },
            summaryPrompt: 'Resume en máximo tres oraciones qué pasó en la llamada.',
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
    console.log(`✅ Asistente Vapi creado con ID: ${vapiAssistant.id}`);
    return vapiAssistant.id;
}


// ─── GET ALL ────────────────────────────────────────────────────────────────────
exports.getTemplates = async (req, res) => {
    try {
        const snapshot = await db.collection(COLLECTION_NAME)
            .select('name', 'type', 'category', 'version', 'isActive', 'vapiBaseAssistantId', 'createdAt', 'updatedAt')
            .orderBy('createdAt', 'desc')
            .get();

        const templates = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : null,
                updatedAt: data.updatedAt ? data.updatedAt.toDate().toISOString() : null,
            };
        });

        res.status(200).json({ success: true, data: templates });
    } catch (error) {
        console.error('❌ Error al obtener plantillas:', error);
        res.status(500).json({ error: 'Error al obtener las plantillas de agentes.' });
    }
};

// ─── GET TEMPLATE ESPECÍFICO ────────────────────────────────────────────────────
exports.getTemplateById = async (req, res) => {
    try {
        const { id } = req.params;
        const docSnap = await db.collection(COLLECTION_NAME).doc(id).get();

        if (!docSnap.exists) {
            return res.status(404).json({ success: false, error: 'La plantilla no existe' });
        }

        const data = docSnap.data();
        const templaceFull = {
            id: docSnap.id,
            ...data,
            createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : null,
            updatedAt: data.updatedAt ? data.updatedAt.toDate().toISOString() : null,
        };

        res.status(200).json({ success: true, data: templaceFull });
    } catch (error) {
        console.error(`❌ Error al obtener plantilla ${req.params.id}:`, error);
        res.status(500).json({ error: 'Error al descargar los detalles de la plantilla.' });
    }
};

// ─── CREATE ─────────────────────────────────────────────────────────────────────
exports.createTemplate = async (req, res) => {
    try {
        if (!req.body) {
            return res.status(400).json({ error: 'El body llegó vacío. Verifica el uploadMiddleware.' });
        }

        const data = req.body;
        console.log("Datos obtenidos de template:", data.name);

        const requirements = safeParseJSON(data.requirements, []);
        const contactFields = safeParseJSON(data.contactFields, []);
        const structuredOutputSchema = safeParseJSON(data.structuredOutputSchema, {});
        const fieldSchema = safeParseJSON(data.fieldSchema, []);
        let preloadedFiles = safeParseJSON(data.preloadedFilesExisting, []);

        let exampleFileName = data.exampleFileName || '';
        let exampleUrl = data.exampleUrl || '';

        // 1. Subir Archivos de Entrenamiento (Base de conocimiento para Demo y Prod)
        if (req.files?.trainingFiles) {
            const promesasSubida = req.files.trainingFiles.map(file => uploadFileToStorage(file, 'template_training'));
            const archivosSubidos = await Promise.all(promesasSubida);
            preloadedFiles.push(...archivosSubidos);
        }

        // 2. Subir Archivo de Ejemplo (Reglas de negocio SOLO para Producción)
        if (data.type === 'produccion' && req.files?.exampleFile) {
            const file = req.files.exampleFile[0];
            const uploaded = await uploadFileToStorage(file, 'template_examples');
            exampleFileName = uploaded.name;
            exampleUrl = uploaded.url;
        }

        // 3. INTEGRAMOS VAPI AQUÍ
        let vapiBaseAssistantId = data.vapiBaseAssistantId || '';
        if (!vapiBaseAssistantId) {
            try {
                vapiBaseAssistantId = await createVapiAssistant(
                    data.name || 'Nuevo Agente',
                    data.systemPromptBase,
                    data.firstMessageBase,
                    structuredOutputSchema
                );
            } catch (vapiErr) {
                console.error("❌ Error creando en Vapi:", vapiErr);
                return res.status(500).json({ error: 'Error al generar el asistente en Vapi.ai' });
            }
        }

        // 🔥 4. GENERAMOS EL ID ÚNICO Y LA VERSIÓN PARA FIRESTORE
        const { uniqueId, versionStr } = await generateUniqueTemplateId(data.type || 'demo', data.name || 'nueva_plantilla');

        const isProduction = data.type === 'produccion';
        const allowDocuments = isProduction;
        const isActive = data.isActive === 'true';

        const newTemplate = {
            id: uniqueId, // Guardamos el ID dentro del doc también para referencia
            name: data.name || '',
            description: data.description || '',
            type: data.type || 'demo',
            category: data.category || 'general',
            version: versionStr, // Versión autocalculada (v1.0, v2.0...)
            isActive: isActive,
            allowDocuments: allowDocuments,
            gender: data.gender || 'hombre',
            firstMessageBase: data.firstMessageBase || '',
            systemPromptBase: data.systemPromptBase || '',
            vapiBaseAssistantId: vapiBaseAssistantId,
            requirements: requirements,
            contactFields: contactFields,
            structuredOutputSchema: structuredOutputSchema,
            fieldSchema: fieldSchema,
            preloadedFiles: preloadedFiles,
            exampleFileName: exampleFileName,
            exampleUrl: exampleUrl,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        };

        // Guardamos explícitamente en el doc con el ID generado (usamos .set() en lugar de .add())
        await db.collection(COLLECTION_NAME).doc(uniqueId).set(newTemplate);

        res.status(201).json({
            success: true,
            message: 'Plantilla creada exitosamente',
            id: uniqueId,
            vapiId: vapiBaseAssistantId,
            version: versionStr
        });
    } catch (error) {
        console.error('❌ Error al crear plantilla:', error);
        res.status(500).json({ error: 'Error interno al crear la plantilla.' });
    }
};


// ─── UPDATE ─────────────────────────────────────────────────────────────────────
exports.updateTemplate = async (req, res) => {
    try {
        if (!req.body) {
            return res.status(400).json({ error: 'El body llegó vacío. Verifica el uploadMiddleware.' });
        }

        const { id } = req.params;
        const data = req.body;

        const requirements = safeParseJSON(data.requirements, []);
        const contactFields = safeParseJSON(data.contactFields, []);
        const structuredOutputSchema = safeParseJSON(data.structuredOutputSchema, {});
        const fieldSchema = safeParseJSON(data.fieldSchema, []);
        let preloadedFiles = safeParseJSON(data.preloadedFilesExisting, []);

       
        if (data.type === 'produccion') {
            if (!fieldSchema || fieldSchema.length === 0) {
                return res.status(400).json({ error: 'Para Producción, es obligatorio configurar el Constructor de UI.' });
            }
        }

       
        const docRef = db.collection(COLLECTION_NAME).doc(id);
        const docSnap = await docRef.get();
        
        if (!docSnap.exists) {
            return res.status(404).json({ error: 'La plantilla no existe.' });
        }

      
        let currentVersion = docSnap.data().version || 'v1.0';
        
        
        let match = currentVersion.match(/v(\d+)\.(\d+)/);
        let major = match ? parseInt(match[1]) : 1;
        let minor = match ? parseInt(match[2]) : 0;

        minor++; 
        if (minor > 10) {
            minor = 0;
            major++; 
        }
        

        const newVersionStr = `v${major}.${minor}`;

        let exampleFileName = data.exampleFileName || '';
        let exampleUrl = data.exampleUrl || '';

        if (req.files?.trainingFiles) {
            const promesasSubida = req.files.trainingFiles.map(file => uploadFileToStorage(file, 'template_training'));
            const archivosSubidos = await Promise.all(promesasSubida);
            preloadedFiles.push(...archivosSubidos);
        }

        if (data.type === 'produccion' && req.files?.exampleFile) {
            const file = req.files.exampleFile[0];
            const uploaded = await uploadFileToStorage(file, 'template_examples');
            exampleFileName = uploaded.name;
            exampleUrl = uploaded.url;
        }

        const updateData = {
            name: data.name,
            description: data.description,
            type: data.type,
            category: data.category,
            version: newVersionStr, 
            isActive: data.isActive === 'true',
            allowDocuments: data.allowDocuments === 'true',
            gender: data.gender,
            firstMessageBase: data.firstMessageBase,
            systemPromptBase: data.systemPromptBase,
            vapiBaseAssistantId: data.vapiBaseAssistantId,
            requirements,
            contactFields,
            structuredOutputSchema,
            fieldSchema,
            preloadedFiles,
            exampleFileName,
            exampleUrl,
            updatedAt: FieldValue.serverTimestamp(),
        };

        await docRef.update(updateData);

        res.status(200).json({ success: true, message: 'Plantilla actualizada exitosamente', newVersion: newVersionStr });
    } catch (error) {
        console.error('❌ Error al actualizar plantilla:', error);
        res.status(500).json({ error: 'Error al actualizar la plantilla.' });
    }
};


// ─── DELETE ─────────────────────────────────────────────────────────────────────
exports.deleteTemplate = async (req, res) => {
    try {
        const { id } = req.params;

       
        const agentsSnapshot = await db.collection('AGENTS').where('templateId', '==', id).get();

        if (!agentsSnapshot.empty) {
            return res.status(409).json({
                success: false,
                error: `No se puede eliminar. Esta plantilla está en uso por ${agentsSnapshot.size} agente(s).`
            });
        }

        const docRef = db.collection(COLLECTION_NAME).doc(id);
        const docSnap = await docRef.get();

        if (!docSnap.exists) {
            return res.status(404).json({ error: 'La plantilla no existe' });
        }

        const templateData = docSnap.data();
        
       
        if (templateData.vapiBaseAssistantId) {
            const sharedVapiSnapshot = await db.collection(COLLECTION_NAME)
                .where('vapiBaseAssistantId', '==', templateData.vapiBaseAssistantId)
                .get();

           
            if (sharedVapiSnapshot.size <= 1) {
                try {
                    console.log(`🗑️ Solicitando eliminación a Vapi del ID: ${templateData.vapiBaseAssistantId}`);
                    const vapiResponse = await fetch(`${VAPI_BASE_URL}/assistant/${templateData.vapiBaseAssistantId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${VAPI_API_KEY}`
                        }
                    });

                    if (!vapiResponse.ok) {
                        console.warn(`⚠️ Vapi devolvió un error (Status: ${vapiResponse.status}). Puede que el asistente ya haya sido eliminado manualmente allá.`);
                    } else {
                        console.log(`✅ Cascarón Vapi eliminado correctamente.`);
                    }
                } catch (vapiError) {
                    console.error('❌ Error de red al intentar eliminar en Vapi:', vapiError);
                }
            } else {
                console.log(`🛡️ El cascarón Vapi ${templateData.vapiBaseAssistantId} está siendo compartido por otras ${sharedVapiSnapshot.size - 1} plantilla(s). Se mantendrá vivo en Vapi.ai.`);
            }
        }

        
        const bucket = admin.storage().bucket(BUCKET_NAME);
        const deletePromises = [];

        if (templateData.preloadedFiles && templateData.preloadedFiles.length > 0) {
            for (const file of templateData.preloadedFiles) {
                const decodedUrl = decodeURIComponent(file.url);
                const filePathMatch = decodedUrl.match(/\/o\/(.+?)\?alt=media/);
                if (filePathMatch && filePathMatch[1]) {
                    deletePromises.push(bucket.file(filePathMatch[1]).delete().catch(() => console.log('Archivo de entrenamiento no encontrado, omitiendo...')));
                }
            }
        }

        if (templateData.exampleUrl) {
            const decodedUrl = decodeURIComponent(templateData.exampleUrl);
            const filePathMatch = decodedUrl.match(/\/o\/(.+?)\?alt=media/);
            if (filePathMatch && filePathMatch[1]) {
                deletePromises.push(bucket.file(filePathMatch[1]).delete().catch(() => { }));
            }
        }

        await Promise.all(deletePromises);
    
       
        await docRef.delete();

        res.status(200).json({ success: true, message: 'Plantilla eliminada correctamente.' });

    } catch (error) {
        console.error('❌ Error al eliminar plantilla:', error);
        res.status(500).json({ error: 'Error al intentar eliminar la plantilla.' });
    }
};


// ─── GET VAPI IDs EXISTENTES (DIRECTO DESDE VAPI) ───────────────────────────────
exports.getExistingVapiIds = async (req, res) => {
    try {
        if (!VAPI_API_KEY) {
            return res.status(500).json({ error: "Falta VAPI_PRIVATE_KEY en el servidor." });
        }


        const response = await fetch(`${VAPI_BASE_URL}/assistant`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${VAPI_API_KEY}`
            }
        });

        if (!response.ok) {
            throw new Error(`Error de Vapi: ${response.statusText}`);
        }

        const vapiAssistants = await response.json();
        console.log("Dato obtenido de vapi asitentes", vapiAssistants)


        const vapiIdsArray = vapiAssistants.map(assistant => {
            return {
                id: assistant.id,
                name: assistant.name || 'Asistente sin nombre',
                category: 'vapi'
            };
        });


        vapiIdsArray.sort((a, b) => a.name.localeCompare(b.name));

        res.status(200).json({ success: true, data: vapiIdsArray });

    } catch (error) {
        console.error('❌ Error al obtener Vapi IDs directo de Vapi:', error);
        res.status(500).json({ error: 'Error al comunicarse con Vapi para obtener los IDs.' });
    }
};