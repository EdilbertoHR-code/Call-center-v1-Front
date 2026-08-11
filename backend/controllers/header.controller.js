const { db } = require('../config/firebase');

exports.getBrandingSettings = async (req, res) => {
    try {
     
        const docRef = await db.collection('PLATFORM_SETTINGS').doc('global').get();

     
        if (!docRef.exists) {
            return res.status(200).json({
                success: true,
                data: {
                    title: 'CALL CENTER IA',
                    logoUrl: null
                }
            });
        }

        const data = docRef.data();

        res.status(200).json({
            success: true,
            data: {
                title: data.platformName || 'CALL CENTER IA',
                logoUrl: data.logoUrl || null,
            }
        });

    } catch (error) {
        console.error("❌ Error en getBrandingSettings:", error.message);
        res.status(500).json({ success: false, error: "Error al obtener la configuración de la plataforma" });
    }
};

exports.getBrandingSettingsFooter = async (req, res) => {
    try {
        const docRef = await db.collection('PLATFORM_SETTINGS').doc('global').get();

        // Si por alguna razón el documento no existe, mandamos los valores por defecto
        if (!docRef.exists) {
            return res.status(200).json({
                success: true,
                data: {
                    title: 'CALL CENTER IA',
                    logoUrl: null,
                    supportEmail: null,
                    supportPhone: null,
                    address: null,
                    socialLinks: []
                }
            });
        }

        const data = docRef.data();

        // Mandamos TODO lo que el Header y el Footer necesitan
        res.status(200).json({
            success: true,
            data: {
                title: data.platformName || 'CALL CENTER IA',
                logoUrl: data.logoUrl || null,
                supportEmail: data.supportEmail || null,
                supportPhone: data.supportPhone || null,
                address: data.address || null,
                socialLinks: data.socialLinks || [] // Arreglo con los links de Facebook, Twitter, etc.
            }
        });

    } catch (error) {
        console.error("❌ Error en getBrandingSettings:", error.message);
        res.status(500).json({ success: false, error: "Error al obtener la configuración de la plataforma" });
    }
};