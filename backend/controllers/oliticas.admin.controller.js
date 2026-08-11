const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');
const multer = require('multer');


const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, 
});

exports.uploadMiddleware = upload.single('legalFile');


const COLLECTION_NAME = 'PLATFORM_POLICIES';


exports.getPolicies = async (req, res) => {
    try {
      
        const snapshot = await db.collection(COLLECTION_NAME)
            .orderBy('createdAt', 'desc')
            .get();

        const today = new Date().toISOString().split('T')[0];

        const policies = snapshot.docs.map(doc => {
            const data = doc.data();
            
            // 🔥 Lógica Inteligente: Calculamos el estado en tiempo real
            let currentStatus = 'activo';
            if (data.expirationDate && data.expirationDate < today) {
                currentStatus = 'vencido';
            } else if (data.activationDate && data.activationDate > today) {
                currentStatus = 'programado';
            }

            return {
                id: doc.id,
                title: data.title || 'Sin Título',
                type: data.type || 'otros',
                typeLabel: data.typeLabel || 'Documento Legal',
                version: data.version || 'v1.0',
                activationDate: data.activationDate || '-',
                expirationDate: data.expirationDate || '',
                status: currentStatus, // Estado dinámico
                contentType: data.contentType || 'manual',
                content: data.content || '',
                fileName: data.fileName || '',
                fileUrl: data.fileUrl || '',
                author: data.author || 'Super Admin',
                createdAt: data.createdAt ? data.createdAt.toDate().toLocaleDateString('es-MX') : '-'
            };
        });

        res.status(200).json({ success: true, data: policies });
    } catch (error) {
        console.error("❌ Error al obtener políticas legales:", error);
        res.status(500).json({ error: "Error al obtener los documentos legales." });
    }
};




// 2. CREAR UN NUEVO DOCUMENTO LEGAL (POST) - VERSIÓN ULTRA INTELIGENTE
// =========================================================
exports.createPolicy = async (req, res) => {
    try {
        const { title, type, typeLabel, contentType, activationDate, expirationDate, content } = req.body;
        
        let fileUrl = '';
        let fileName = '';

        // 1. Lógica de Subida de Archivo
        if (req.file) {
            const bucketName = 'call-center-ia-caf8b.firebasestorage.app'; // Asegúrate que sea el tuyo
            const bucket = admin.storage().bucket(bucketName); 
            
            fileName = req.file.originalname.replace(/\s/g, '_');
            const uniqueName = `legal_docs/${Date.now()}_${fileName}`;
            const fileRef = bucket.file(uniqueName);

            await fileRef.save(req.file.buffer, {
                metadata: { contentType: req.file.mimetype }
            });

            fileUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(uniqueName)}?alt=media`;
        }

        // 🔥 2. MAGIA LEGAL: Prevención de conflictos y gestión de históricos
        const today = new Date().toISOString().split('T')[0];
        
        // Verificamos si el nuevo documento que intentan subir YA está vencido (Es un registro histórico)
        const isHistoricalRecord = expirationDate && expirationDate < today;

        if (!isHistoricalRecord) {
            // Si NO es histórico, buscamos los documentos anteriores para actualizar sus fechas de cierre
            const previousDocs = await db.collection(COLLECTION_NAME).where('type', '==', type).get();
            
            if (!previousDocs.empty) {
                const batch = db.batch();
                
                // ¿Cuándo deben expirar los viejos documentos?
                let expirationForOld;
                if (activationDate <= today) {
                    // Si el nuevo entra en vigencia HOY (o en el pasado), los viejos deben expirar "ayer"
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    expirationForOld = yesterday.toISOString().split('T')[0];
                } else {
                    // Si el nuevo está PROGRAMADO (futuro), los viejos expiran el mismo día que entra el nuevo
                    expirationForOld = activationDate;
                }

                previousDocs.forEach(doc => {
                    const data = doc.data();
                    
                    // Solo "apagamos" los documentos viejos que seguirían activos chocando con el nuevo
                    if (!data.expirationDate || data.expirationDate >= activationDate) {
                        batch.update(doc.ref, { expirationDate: expirationForOld });
                    }
                });
                
                await batch.commit();
                console.log(`⚡ [Marco Legal] Versiones anteriores de '${type}' programadas para expirar el ${expirationForOld}.`);
            }
        } else {
            console.log(`📝 [Marco Legal] Se subió un documento histórico de '${type}'. Los documentos activos se mantienen intactos.`);
        }

        // 3. Armamos y guardamos el NUEVO documento
        const newPolicy = {
            title,
            type,
            typeLabel,
            contentType,
            activationDate,
            expirationDate: expirationDate || null,
            content: contentType === 'manual' ? content : '',
            fileName: contentType === 'archivo' ? fileName : '',
            fileUrl: contentType === 'archivo' ? fileUrl : '',
            version: 'v1.0', 
            author: 'Super Administrador', 
            createdAt: FieldValue.serverTimestamp()
        };

        const docRef = await db.collection(COLLECTION_NAME).add(newPolicy);

        res.status(201).json({ 
            success: true, 
            message: isHistoricalRecord ? 'Registro histórico guardado exitosamente.' : 'Documento publicado. Versiones anteriores ajustadas.', 
            id: docRef.id 
        });
    } catch (error) {
        console.error("❌ Error al crear política:", error);
        res.status(500).json({ error: "Error interno al crear el documento legal." });
    }
};

exports.deletePolicy = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Lo borramos de la base de datos
        await db.collection(COLLECTION_NAME).doc(id).delete();
        
        res.status(200).json({ success: true, message: 'Documento eliminado correctamente.' });
    } catch (error) {
        console.error("❌ Error al eliminar política:", error);
        res.status(500).json({ error: "Error al eliminar el documento legal." });
    }
};