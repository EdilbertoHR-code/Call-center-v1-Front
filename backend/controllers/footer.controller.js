const { db } = require('../config/firebase');

exports.getLegalDocument = async (req, res) => {
    try {
        // 1. Recibir el tipo de documento desde el frontend (ej. "terminos", "privacidad", "cookies")
        const { type } = req.query;

        if (!type) {
            return res.status(400).json({ success: false, error: "Falta el parámetro 'type'" });
        }

        // 2. Buscar en la colección PLATFORM_POLICIES donde el 'type' coincida
        const policiesSnap = await db.collection('PLATFORM_POLICIES')
            .where('type', '==', type)
            .get();

        if (policiesSnap.empty) {
            return res.status(404).json({ success: false, error: "Documento no encontrado" });
        }

        // 3. Obtener el documento más reciente (ordenamos por createdAt)
        const docs = policiesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        docs.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
            return dateB - dateA; // Orden descendente (el más nuevo primero)
        });

        const latestDoc = docs[0];

        // 4. Adaptar mágicamente el contenido para el Frontend
        let documentSections = [];
        
        if (latestDoc.contentType === 'archivo' && latestDoc.fileUrl) {
            // SI ES UN ARCHIVO (PDF), le construimos una tarjeta HTML bonita con el botón de descarga
            documentSections = [{
                id: 'archivo_adjunto',
                title: 'Documento Adjunto (PDF)',
                content: `
                    <div style="text-align: center; padding: 40px 20px; background-color: #f8fafc; border-radius: 16px; border: 2px dashed #e2e8f0; margin-top: 20px;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 16px auto;"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/></svg>
                        <h3 style="color: #0f172a; font-size: 1.25rem; font-weight: 900; margin-bottom: 8px;">Documento Oficial en PDF</h3>
                        <p style="color: #64748b; margin-bottom: 24px; font-size: 0.9rem;">Este documento legal ha sido cargado en formato de archivo. Puedes visualizarlo o descargarlo a continuación.</p>
                        <a href="${latestDoc.fileUrl}" target="_blank" style="background-color: #2563eb; color: white; padding: 12px 28px; text-decoration: none; border-radius: 10px; font-weight: 800; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; display: inline-block; box-shadow: 0 4px 14px 0 rgba(37, 99, 235, 0.39);">
                            Abrir Documento Seguro
                        </a>
                    </div>
                `
            }];
        } else {
            // SI ES TEXTO MANUAL, metemos todo el string de 'content' en una sola sección
            documentSections = [{
                id: 'contenido_general',
                title: 'Contenido General',
                content: latestDoc.content || '<p>Contenido no disponible.</p>'
            }];
        }

        // 5. Construir la respuesta EXACTA que el Frontend espera
        res.status(200).json({
            success: true,
            data: {
                id: latestDoc.id,
                type: latestDoc.typeLabel || 'Otro Documento Legal',
                title: latestDoc.title || 'Documento Legal',
                version: latestDoc.version || 'v1.0',
                effectiveDate: latestDoc.activationDate || new Date().toISOString(), // Mapea tu activationDate a effectiveDate
                expirationDate: latestDoc.expirationDate || null,
                sections: documentSections
            }
        });

    } catch (error) {
        console.error("❌ Error en getLegalDocument:", error.message);
        res.status(500).json({ success: false, error: "Error al obtener el documento legal" });
    }
};