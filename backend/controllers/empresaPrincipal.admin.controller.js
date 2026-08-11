const { db } = require('../config/firebase'); 
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');
const multer = require('multer');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }, 
});


exports.uploadMiddleware = upload.single('logoFile');

const COLLECTION_NAME = 'PLATFORM_SETTINGS';
const DOC_ID = 'global';


exports.getPlatformSettings = async (req, res) => {
    try {
        const docRef = db.collection(COLLECTION_NAME).doc(DOC_ID);
        const docSnap = await docRef.get();
        
        if (!docSnap.exists) {
            return res.status(200).json({
                success: true,
                data: {
                    platformName: '',
                    legalName: '', 
                    description: '',
                    supportEmail: '', supportPhone: '', websiteUrl: '', address: '',
                    socialLinks: [], logoUrl: ''
                }
            });
        }
        res.status(200).json({ success: true, data: docSnap.data() });
    } catch (error) {
        console.error("❌ Error en getPlatformSettings:", error);
        res.status(500).json({ error: "Error al obtener la configuración." });
    }
};



exports.updatePlatformSettings = async (req, res) => {
    try {
        // ✨ CORRECCIÓN AQUÍ: Agregamos legalName y description para que el backend los reciba
        const { 
            platformName, legalName, description, supportEmail, 
            supportPhone, websiteUrl, address, removeLogo 
        } = req.body;
        
        let { socialLinks } = req.body;

        const updatePayload = { updatedAt: FieldValue.serverTimestamp() };

        // ✨ CORRECCIÓN AQUÍ: Agregamos los ifs para guardarlos en Firebase
        if (platformName !== undefined) updatePayload.platformName = platformName;
        if (legalName !== undefined) updatePayload.legalName = legalName;
        if (description !== undefined) updatePayload.description = description;
        if (supportEmail !== undefined) updatePayload.supportEmail = supportEmail;
        if (supportPhone !== undefined) updatePayload.supportPhone = supportPhone;
        if (websiteUrl !== undefined) updatePayload.websiteUrl = websiteUrl;
        if (address !== undefined) updatePayload.address = address;

        // Convertir socialLinks de string a JSON
        if (socialLinks !== undefined) {
            try {
                updatePayload.socialLinks = typeof socialLinks === 'string' ? JSON.parse(socialLinks) : socialLinks;
            } catch (e) {
                return res.status(400).json({ error: "Formato de socialLinks inválido." });
            }
        }

        // --- LÓGICA DE SUBIDA DE IMAGEN ---
        if (req.file) {
            // Ponemos el nombre de tu bucket explícitamente para evitar el Error 500
            const bucketName = 'call-center-ia-caf8b.firebasestorage.app';
            const bucket =admin.storage().bucket(bucketName); 
            
            const fileName = `plataforma_logo/logo_${Date.now()}_${req.file.originalname.replace(/\s/g, '_')}`;
            const fileRef = bucket.file(fileName);

            // Subimos el archivo
            await fileRef.save(req.file.buffer, {
                metadata: { contentType: req.file.mimetype }
            });

            // Generamos la URL pública
            const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(fileName)}?alt=media`;
            updatePayload.logoUrl = publicUrl;

        } else if (removeLogo === 'true') {
            updatePayload.logoUrl = null;
        }

        // Guardamos en Firestore
        const docRef = db.collection(COLLECTION_NAME).doc(DOC_ID);
        await docRef.set(updatePayload, { merge: true });

        res.status(200).json({ 
            success: true, 
            message: "Configuración actualizada correctamente." 
        });
    } catch (error) {
        console.error("❌ Error en updatePlatformSettings:", error);
        res.status(500).json({ error: "Error interno al actualizar la configuración." });
    }
};