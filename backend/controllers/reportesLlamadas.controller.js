const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');

const formatMin = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0.0 min';
    return parseFloat((seconds / 60).toFixed(2)) + ' min';
};


// ─────────────────────────────────────────────
// 1. GET /api/reportes/companies (CORREGIDO Y SINCRONIZADO)
// ─────────────────────────────────────────────
exports.getReportCompanies = async (req, res) => {
    try {
        const { plan, meses } = req.query; 

        // Usamos .select() para que sea súper rápido
        const [companiesSnap, agentsSnap, callLogsSnap] = await Promise.all([
            db.collection('COMPANIES').get(),
            db.collection('AGENTS').get(),
            db.collection('CALL_LOGS').select('companyId', 'agentId', 'durationSeconds').get()
        ]);

        const agentCountMap = {};
        const existingAgentIds = new Set();
        
        agentsSnap.docs.forEach(doc => {
            existingAgentIds.add(doc.id); 
            const cId = doc.data().companyId;
            if (cId) agentCountMap[cId] = (agentCountMap[cId] || 0) + 1;
        });

        const callStatsMap = {};
        const deletedAgentCountMap = {};
        const processedDeletedAgents = new Set(); 

        callLogsSnap.docs.forEach(doc => {
            const data = doc.data();
            const cId = data.companyId;
            const aId = data.agentId;
            if (!cId) return;

            if (!callStatsMap[cId]) callStatsMap[cId] = { totalCalls: 0, totalSeconds: 0 };
            
            // ✨ CORRECCIÓN: Sumamos TODAS las llamadas sin importar su "estado",
            // para que cuadre exactamente con la suma de los agentes.
            callStatsMap[cId].totalCalls += 1;
            callStatsMap[cId].totalSeconds += (data.durationSeconds || 0);

            // Detectar Agente Eliminado
            if (aId && !existingAgentIds.has(aId) && !processedDeletedAgents.has(aId)) {
                processedDeletedAgents.add(aId);
                deletedAgentCountMap[cId] = (deletedAgentCountMap[cId] || 0) + 1;
            }
        });

        const ahora = new Date();
        let data = [];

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

            const stats = callStatsMap[cId] || { totalCalls: 0, totalSeconds: 0 };
            const calcMinutes = parseFloat((stats.totalSeconds / 60).toFixed(1));
            const docMinutes = parseFloat(((d.secondsUsed || 0) / 60).toFixed(1));

            const companyObj = {
                id: cId,
                name: d.commercialName || d.name || 'Empresa Sin Nombre',
                slug: (d.commercialName || d.name || 'XX').substring(0, 2).toUpperCase(),
                plan: d.planName || 'Sin Plan',
                mesesActivos: mesesActivos, 
                fechaRegistro: fechaRegistro, 
                totalAgents: agentCountMap[cId] || 0, 
                totalDeletedAgents: deletedAgentCountMap[cId] || 0, 
                totalCalls: stats.totalCalls, // ✨ Ahora este número será idéntico a la suma de agentes
                totalMinutes: Math.max(calcMinutes, docMinutes),
                status: d.subscriptionStatus || 'Desconocido'
            };

            data.push(companyObj);
        });

        if (plan && plan !== 'all') {
            data = data.filter(c => c.plan.toLowerCase() === plan.toLowerCase());
        }

        if (meses && !isNaN(meses)) {
            const minMeses = parseInt(meses);
            data = data.filter(c => c.mesesActivos >= minMeses); 
        }

        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("❌ Error en getReportCompanies:", error);
        res.status(500).json({ error: "Error al obtener las empresas." });
    }
};


exports.getReportAgents = async (req, res) => {
    try {
        const { companyId } = req.params;
        const { filter = 'all' } = req.query; 
        
        const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
        const agentMap = {};

        agentsSnap.docs.forEach(doc => {
            const d = doc.data();
            agentMap[doc.id] = {
                id: doc.id,
                companyId: d.companyId,
                name: d.name || 'Agente Sin Nombre',
                role: d.role || 'General',
                status: d.status || 'offline',
                isDeleted: false, 
                totalCalls: 0,
                totalSeconds: 0
            };
        });

      
        const logsSnap = await db.collection('CALL_LOGS')
            .where('companyId', '==', companyId)
            .select('agentId', 'agentName', 'durationSeconds') 
            .get();

        logsSnap.docs.forEach(doc => {
            const d = doc.data();
            const aid = d.agentId;
            if (!aid) return;

            if (!agentMap[aid]) {
                agentMap[aid] = {
                    id: aid,
                    companyId: companyId,
                    name: d.agentName || 'Agente Eliminado',
                    role: 'Historial',
                    status: 'eliminado',
                    isDeleted: true, 
                    totalCalls: 0,
                    totalSeconds: 0
                };
            }

            agentMap[aid].totalCalls++;
            agentMap[aid].totalSeconds += (d.durationSeconds || 0);
        });

        let data = Object.values(agentMap).map(agent => {
            const avgSeconds = agent.totalCalls > 0 ? (agent.totalSeconds / agent.totalCalls) : 0;
            return {
                id: agent.id,
                companyId: agent.companyId,
                name: agent.name,
                role: agent.role,
                status: agent.status,
                isDeleted: agent.isDeleted,
                totalCalls: agent.totalCalls,
                avgDuration: formatMin(avgSeconds)
            };
        });

      
        if (filter === 'active') data = data.filter(a => !a.isDeleted);
        else if (filter === 'deleted') data = data.filter(a => a.isDeleted);

        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("❌ Error en getReportAgents:", error);
        res.status(500).json({ error: "Error al obtener los agentes." });
    }
};


exports.getReportCalls = async (req, res) => {
    try {
        const { agentId } = req.params;
        
        const logsSnap = await db.collection('CALL_LOGS')
            .where('agentId', '==', agentId)
            .orderBy('createdAt', 'desc')
            .limit(100)
            .get();

        const data = logsSnap.docs.map(doc => {
            const d = doc.data();
            let dateStr = '-', timeStr = '-';
            
            if (d.createdAt && typeof d.createdAt.toDate === 'function') {
                const dateObj = d.createdAt.toDate();
                dateStr = dateObj.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
                timeStr = dateObj.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
            }

            return {
                id: doc.id,
                agentId: d.agentId,
                customerPhone: d.phoneNumber || 'Desconocido',
                date: dateStr,
                time: timeStr,
                duration: formatMin(d.durationSeconds || 0),
                status: d.status || 'Desconocido',
                sentiment: d.sentiment || 'Neutro'
            };
        });

        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("❌ Error en getReportCalls:", error);
        res.status(500).json({ error: "Error al obtener historial de llamadas." });
    }
};


exports.getReportCallDetail = async (req, res) => {
    try {
        const { callId } = req.params;
        
        const logDoc = await db.collection('CALL_LOGS').doc(callId).get();
        if (!logDoc.exists) return res.status(404).json({ error: "Llamada no encontrada" });

        const d = logDoc.data();
        let transcriptArray = [];

        if (typeof d.transcript === 'string') {
            const parts = d.transcript.split(/\b(AI:|User:)\s*/);
            let currentRole = null;
            for (const part of parts) {
                if (part === 'AI:') currentRole = 'agent';
                else if (part === 'User:') currentRole = 'user';
                else if (currentRole && part.trim()) {
                    transcriptArray.push({ role: currentRole, text: part.trim(), time: '' });
                    currentRole = null;
                }
            }
        } else if (Array.isArray(d.transcript)) {
            transcriptArray = d.transcript;
        }

        let dateStr = '-';
        if (d.createdAt && typeof d.createdAt.toDate === 'function') {
            dateStr = d.createdAt.toDate().toLocaleDateString('es-MX', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
        }

        const data = {
            id: logDoc.id,
            customerPhone: d.phoneNumber || 'Desconocido',
            date: dateStr,
            duration: formatMin(d.durationSeconds || 0),
            summary: d.summary || 'Sin resumen disponible.',
            status: d.status || '-',
            sentiment: d.sentiment || 'Neutro',
            recordingUrl: d.recordingUrl || null,
            transcript: transcriptArray
        };

        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("❌ Error en getReportCallDetail:", error);
        res.status(500).json({ error: "Error al obtener detalles." });
    }
};