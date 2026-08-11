const axios = require('axios');
const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const crypto = require('crypto');



exports.obtenerTemplace = async (req, res) =>{
   try{
    console.log("DATOS SOLICITADOS CATALOGO DE AGENTES DEMO...")
    
    const snapshot = await db.collection('AGENT_TEMPLATES')
    .where('type','==','demo')
    .where('isActive','==',true)
    .get();

    if(snapshot.empty){
     return res.status(404).json({ error: 'No hay plantillas de demo activas.' });
    }

    const templates = snapshot.docs.map(doc=>{
        const data = doc.data();
        return{
            id: doc.id,
            title: data.name,
            desc: data.description,
            gender: data.gender || 'mujer',
            fieldSchema: data.fieldSchema || [],    
            contactFields: data.contactFields || []
        };

    });

    console.log(`✅ Se enviaron ${templates.length} agentes.`);
    return res.status(200).json(templates);
   }catch(error){
    console.error("Error al obtenerTemplace", error);
    res.status(500).json({ error: "Error al interno al cargar los templace" });
   }

}



exports.obtenerTemplatesOficiales = async (req, res) => {
    try {
        console.log("DATOS SOLICITADOS: CATÁLOGO DE AGENTES OFICIALES (SAAS)...");
        const snapshot = await db.collection('AGENT_TEMPLATES')
            .where('isActive', '==', true)
            .get();

        if (snapshot.empty) {
            return res.status(404).json({ error: 'No hay plantillas activas en el sistema.' });
        }

        const templatesOficiales = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            
            if (data.type !== 'demo') {
                templatesOficiales.push({
                    // 1. Datos base para pintar la Tarjeta en React
                    id: doc.id,
                    name: data.name || data.title,
                    desc: data.description || data.desc,          
                    category: data.category || 'ops', 
                    tag: data.tag || 'Especializado', 
                    tagColor: data.tagColor || 'blue',
                    
                  
                    placeholder: data.placeholder || 'Escribe las instrucciones detalladas aquí o sube un PDF...',
                    requirements: data.requirements || [],
                    exampleUrl: data.exampleUrl || null,

                 
                    contactFields: data.contactFields || [], 
                    fieldSchema: data.fieldSchema || []     
                    
                
                });
            }
        });

        if (templatesOficiales.length === 0) {
            return res.status(404).json({ error: 'No hay plantillas oficiales disponibles, solo demos.' });
        }

        console.log(`✅ Éxito: Se enviaron ${templatesOficiales.length} agentes oficiales al cliente de forma segura.`);
        return res.status(200).json(templatesOficiales);
        
    } catch (error) {
        console.error("❌ Error interno en obtenerTemplatesOficiales:", error);
        res.status(500).json({ error: "Error interno al cargar el catálogo de plantillas." });
    }
};