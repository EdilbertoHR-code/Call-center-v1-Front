const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { syncEnvFromFirestore } = require('../config/syncEnv'); 

const SETTINGS_COLLECTION = 'PLATFORM_SETTINGS';
const SETTINGS_DOC = 'integrations';


exports.getConfig = async (req, res) => {
    try {
        const docRef = db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC);
        const docSnap = await docRef.get();
        
        const dbData = docSnap.exists ? docSnap.data() : {};

      
        const config = {
            vapi: {
                apiKey: dbData.vapi?.apiKey || process.env.VAPI_PRIVATE_KEY || '',
                status: 'conectado'
            },
            zadarma: {
                key: dbData.zadarma?.key || process.env.ZADARMA_KEY || '',
                secret: dbData.zadarma?.secret || process.env.ZADARMA_SECRET || '',
                status: 'conectado'
            },
            telnyx: {
                apiKey: dbData.telnyx?.apiKey || process.env.TELNYX_API_KEY || '',
                status: 'conectado'
            }
        };

        res.status(200).json({ success: true, data: config });
    } catch (error) {
        console.error("❌ Error al obtener configuraciones:", error);
        res.status(500).json({ error: "Error al obtener configuraciones de integraciones." });
    }
};


exports.updateConfig = async (req, res) => {
    try {
        const { provider } = req.params; 
        const payload = req.body;

        const docRef = db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC);
        
     
        await docRef.set({
            [provider]: payload,
            updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });

      
        await syncEnvFromFirestore();

        res.status(200).json({ success: true, message: `Configuración de ${provider} actualizada.` });
    } catch (error) {
        console.error(`❌ Error al actualizar ${req.params.provider}:`, error);
        res.status(500).json({ error: "Error interno al actualizar la configuración." });
    }
};


exports.getNumeros = async (req, res) => {
    try {
      
        const [numbersSnap, companiesSnap] = await Promise.all([
            db.collection('PHONE_NUMBERS').get(),
            db.collection('COMPANIES').get()
        ]);

        
        const companyMap = {};
        companiesSnap.docs.forEach(doc => {
            companyMap[doc.id] = doc.data();
        });

      
        const formattedNumbers = numbersSnap.docs.map(doc => {
            const data = doc.data();
            
            const comp = companyMap[data.companyId];
            let assignedTo = null;
            let companySlug = null;
            
            if (comp) {
                assignedTo = comp.commercialName || comp.legalName || 'Empresa Desconocida';
                companySlug = assignedTo.substring(0, 2).toUpperCase();
            }

          
            let country = 'Global';
            if (data.number?.startsWith('+52')) country = 'MX';
            else if (data.number?.startsWith('+1')) country = 'US';
            else if (data.number?.startsWith('+34')) country = 'ES';

            return {
                id: doc.id,
                number: data.number || 'Sin Número',
                country: country,
                type: data.isDefault ? 'principal' : 'fijo',
                status: data.status || 'inactivo',
                sipId: data.vapiPhoneId || '-', 
                nextRenewal: data.purchasedAt ? 'Renovación Auto' : '-',
                assignedTo: assignedTo,
                companySlug: companySlug,
                provider: data.providerId || 'zadarma' 
            };
        });

        res.status(200).json({ success: true, data: formattedNumbers });
    } catch (error) {
        console.error("❌ Error al obtener números:", error);
        res.status(500).json({ error: "Error interno al obtener los números telefónicos." });
    }
};