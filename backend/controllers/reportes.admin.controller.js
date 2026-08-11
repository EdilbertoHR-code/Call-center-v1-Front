const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');


const formatMin = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0.0 min';
    return parseFloat((seconds / 60).toFixed(2)) + ' min';
};



exports.getReportCompanies = async (req, res) => {
    try {
        const { plan, meses } = req.query; 

        // 🚀 OPTIMIZACIÓN EXTREMA + NUEVAS CONSULTAS (Usuarios)
        const [companiesSnap, agentsSnap, callLogsSnap, usersSnap] = await Promise.all([
            db.collection('COMPANIES').get(),
            db.collection('AGENTS').get(),
            // Solo pedimos 4 campos de llamadas para no saturar la memoria
            db.collection('CALL_LOGS').select('companyId', 'agentId', 'durationSeconds', 'status').get(),
            db.collection('USERS').where('rol', '==', 'cliente').get() // Traemos a los dueños
        ]);

        // --- MAPEAR CLIENTES (Dueños de las empresas) ---
        const clientMap = {};
        usersSnap.docs.forEach(doc => {
            const d = doc.data();
            if (d.companyId) {
                clientMap[d.companyId] = {
                    name: `${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Sin Nombre',
                    email: d.email || 'Sin Correo'
                };
            }
        });

        // --- MAPEAR AGENTES Y PLANTILLAS ---
        const agentCountMap = {};
        const templateCountMap = {}; 
        const existingAgentIds = new Set();
        
        agentsSnap.docs.forEach(doc => {
            existingAgentIds.add(doc.id); 
            const data = doc.data();
            const cId = data.companyId;
            const tId = data.templateId || 'Sin_Plantilla';

            if (cId) {
                // Solo contamos si NO está eliminado
                const isDeleted = data.deleted === true || data.status === 'eliminado';
                if (!isDeleted) {
                    agentCountMap[cId] = (agentCountMap[cId] || 0) + 1;
                }
                
                // Contamos qué plantillas usan en esta empresa
                if (!templateCountMap[cId]) templateCountMap[cId] = {};
                templateCountMap[cId][tId] = (templateCountMap[cId][tId] || 0) + 1;
            }
        });

        // --- MAPEAR LLAMADAS Y FANTASMAS ---
        const callStatsMap = {};
        const deletedAgentCountMap = {};
        const processedDeletedAgents = new Set(); 

        callLogsSnap.docs.forEach(doc => {
            const data = doc.data();
            const cId = data.companyId;
            const aId = data.agentId;
            if (!cId) return;

            if (!callStatsMap[cId]) callStatsMap[cId] = { totalCalls: 0, totalSeconds: 0 };
            
            callStatsMap[cId].totalCalls += 1;
            callStatsMap[cId].totalSeconds += (data.durationSeconds || 0);

            // Detectar si el agente que hizo la llamada ya fue borrado de AGENTS
            if (aId && !existingAgentIds.has(aId) && !processedDeletedAgents.has(aId)) {
                processedDeletedAgents.add(aId);
                deletedAgentCountMap[cId] = (deletedAgentCountMap[cId] || 0) + 1;
            }
        });

        const ahora = new Date();
        let data = [];

        // --- ARMAR EL OBJETO FINAL ---
        companiesSnap.docs.forEach(doc => {
            const d = doc.data();
            const cId = doc.id;

            let mesesActivos = 0;
            let fechaRegistro = 'Desconocida';
            
            if (d.createdAt) {
                const createdDate = typeof d.createdAt.toDate === 'function' ? d.createdAt.toDate() : new Date(d.createdAt);
                fechaRegistro = createdDate.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
                mesesActivos = (ahora.getFullYear() - createdDate.getFullYear()) * 12 + (ahora.getMonth() - createdDate.getMonth());
            }

            // Calcular Plantilla Predominante
            let plantillaPredominante = "Ninguna";
            if (templateCountMap[cId]) {
                const templates = templateCountMap[cId];
                plantillaPredominante = Object.keys(templates).reduce((a, b) => templates[a] > templates[b] ? a : b);
            }

            const stats = callStatsMap[cId] || { totalCalls: 0, totalSeconds: 0 };
            const calcMinutes = parseFloat((stats.totalSeconds / 60).toFixed(1));
            const docMinutes = parseFloat(((d.secondsUsed || 0) / 60).toFixed(1));
            const cliente = clientMap[cId] || { name: 'No Asignado', email: 'N/A' };

            const companyObj = {
                id: cId,
                name: d.commercialName || d.name || 'Empresa Sin Nombre',
                slug: (d.commercialName || d.name || 'XX').substring(0, 2).toUpperCase(),
                plan: d.planName || 'Sin Plan',
                mesesActivos: mesesActivos, 
                fechaRegistro: fechaRegistro, 
                totalAgents: agentCountMap[cId] || 0, 
                totalDeletedAgents: deletedAgentCountMap[cId] || 0, 
                totalCalls: stats.totalCalls, 
                totalMinutes: Math.max(calcMinutes, docMinutes),
                status: d.subscriptionStatus || 'Desconocido',
                
                // ✨ DATOS PARA EXCEL DE REPORTES
                clienteNombre: cliente.name,
                clienteEmail: cliente.email,
                plantillaPredominante: plantillaPredominante
            };

            data.push(companyObj);
        });

        // Aplicar Filtros del Frontend
        if (plan && plan !== 'all') {
            data = data.filter(c => c.plan.toLowerCase() === plan.toLowerCase());
        }
        if (meses && !isNaN(meses)) {
            data = data.filter(c => c.mesesActivos >= parseInt(meses)); 
        }

        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("❌ Error en getReportCompanies:", error);
        res.status(500).json({ error: "Error al obtener las empresas." });
    }
};

