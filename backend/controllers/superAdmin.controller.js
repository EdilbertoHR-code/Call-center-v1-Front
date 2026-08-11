    const { db } = require('../config/firebase');

    const ESTADOS_EXITO   = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)'];
    const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];

    const verificarSuperAdmin = async (userId) => {
        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return false;
        return userDoc.data().rol === 'superAdmin';
    };

    exports.getSuperAdminStats = async (req, res) => {
        try {
            const { userId, from, to, all } = req.query;

            if (!userId) return res.status(400).json({ error: 'Falta userId' });

            const esSuperAdmin = await verificarSuperAdmin(userId);
            if (!esSuperAdmin) return res.status(403).json({ error: 'Acceso denegado' });

            let dateFrom = null;
            let dateTo   = null;

            if (all === 'true') {
            
            } else if (from && to) {
                if (from > to) return res.status(400).json({ error: '"Desde" no puede ser mayor que "Hasta"' });
                const [fy, fm] = from.split('-').map(Number);
                const [ty, tm] = to.split('-').map(Number);
                dateFrom = new Date(fy, fm - 1, 1, 0, 0, 0);             
                dateTo   = new Date(ty, tm, 0, 23, 59, 59, 999);          
            } else {
            
                const now = new Date();
                dateFrom = new Date(now.getFullYear(), now.getMonth(), 1);
                dateTo   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
            }

            const [usersSnap, agentsSnap, companiesSnap, plansSnap] = await Promise.all([
                db.collection('USERS').get(),
                db.collection('AGENTS').get(),
                db.collection('COMPANIES').get(),
                db.collection('PLANS').get(),
            ]);

        
            const clientesReales = usersSnap.docs.filter(doc => doc.data().rol !== 'superAdmin' && doc.data().rol !== 'atención al cliente');
            const totalUsers = clientesReales.length;

        
            const empresasRealesIds = new Set(clientesReales.map(u => u.data().companyId).filter(Boolean));

            const plansMap = {};
            plansSnap.docs.forEach(d => { plansMap[d.id] = d.data(); });

            // Filtrar empresas para que solo queden las reales
            const companies = companiesSnap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(c => empresasRealesIds.has(c.id));

            // Filtrar agentes reales
            const agentesReales = agentsSnap.docs.filter(a => empresasRealesIds.has(a.data().companyId));
            const totalAgentes  = agentesReales.length;
            const activeAgents  = agentesReales.filter(d => d.data().status === 'activo').length;

            // Ingresos estimados (solo de empresas reales)
            let monthlyRevenue = 0;
            companies.forEach(c => {
                if (c.planId && (c.subscriptionStatus === 'active' || c.subscriptionStatus === 'trial')) {
                    const plan = plansMap[c.planId];
                    if (plan?.price) monthlyRevenue += plan.price;
                }
            });

            // ── 3. Call logs filtrados por rango Y POR EMPRESA REAL ──────────────
            let logsQuery = db.collection('CALL_LOGS').orderBy('createdAt', 'desc');
            if (dateFrom && dateTo) {
                logsQuery = logsQuery
                    .where('createdAt', '>=', dateFrom)
                    .where('createdAt', '<=', dateTo);
            }
            const logsSnapRaw = await logsQuery.get();

            // Aplicamos el filtro de empresa a las llamadas
            const logsReales = logsSnapRaw.docs.filter(doc => empresasRealesIds.has(doc.data().companyId));

            let totalCalls = 0, feliz = 0, neutro = 0, enojado = 0, completadas = 0, fallidas = 0;

            logsReales.forEach(doc => {
                const d = doc.data();
                totalCalls++;
                if (d.sentiment === 'Feliz')   feliz++;
                if (d.sentiment === 'Neutro')  neutro++;
                if (d.sentiment === 'Enojado') enojado++;
                if (ESTADOS_EXITO.includes(d.status))    completadas++;
                if (ESTADOS_FALLIDOS.includes(d.status)) fallidas++;
            });

            const totalSentiments = feliz + neutro + enojado || 1;

            // ── 4. Rendimiento de los últimos 7 días (Siempre fijo) ──────────────
            const ultimos7Dias = {};
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const key = d.toISOString().slice(0, 10);
                ultimos7Dias[key] = {
                    label: d.toLocaleDateString('es-MX', { weekday: 'short' }),
                    total: 0, completadas: 0, fallidas: 0
                };
            }

            const haceUnaSemana = new Date();
            haceUnaSemana.setDate(haceUnaSemana.getDate() - 7);

            const weekLogsRaw = (all === 'true' || !dateFrom || dateFrom <= haceUnaSemana)
                ? logsSnapRaw.docs
                : (await db.collection('CALL_LOGS').where('createdAt', '>=', haceUnaSemana).get()).docs;

            // Filtrar también los logs semanales
            const weekLogs = weekLogsRaw.filter(doc => empresasRealesIds.has(doc.data().companyId));

            weekLogs.forEach(doc => {
                const d = doc.data();
                if (d.createdAt) {
                    const dateKey = d.createdAt.toDate().toISOString().slice(0, 10);
                    if (ultimos7Dias[dateKey]) {
                        ultimos7Dias[dateKey].total++;
                        if (ESTADOS_EXITO.includes(d.status))    ultimos7Dias[dateKey].completadas++;
                        if (ESTADOS_FALLIDOS.includes(d.status)) ultimos7Dias[dateKey].fallidas++;
                    }
                }
            });

            // ── 5. Consumo por empresa (filtrada previamente) ────────────────────
            const companyConsumption = companies
                .filter(c => c.planId)
                .map(c => {
                    const plan = plansMap[c.planId];
                    const maxMin  = plan?.max_minutes || 0;
                    const usedMin = Math.round((c.secondsUsed || 0) / 60);
                    const pct     = maxMin > 0 ? Math.min(100, Math.round((usedMin / maxMin) * 100)) : 0;
                    return {
                        id:          c.id,
                        name:        c.commercialName || c.legalName || 'Sin nombre',
                        used:        usedMin,
                        total:       maxMin,
                        percentage:  pct,
                        status:      c.subscriptionStatus || 'unknown',
                        planName:    plan?.name || 'Sin plan',
                    };
                })
                .sort((a, b) => b.percentage - a.percentage)
                .slice(0, 6);

            // ── 6. Actividad reciente ────────────────────────────────────────────
            // Traemos más resultados (15) para tener margen después de filtrar los tuyos (superAdmin)
            const [recentLogsSnap, recentAgentsSnap, recentCompaniesSnap] = await Promise.all([
                db.collection('CALL_LOGS').orderBy('createdAt', 'desc').limit(15).get(),
                db.collection('AGENTS').orderBy('createdAt', 'desc').limit(15).get(),
                db.collection('COMPANIES').orderBy('createdAt', 'desc').limit(15).get(),
            ]);

            const recentActivity = [];

            recentLogsSnap.docs
                .filter(doc => empresasRealesIds.has(doc.data().companyId))
                .slice(0, 4) // Ahora sí nos quedamos con los 4 más recientes y reales
                .forEach(doc => {
                    const d = doc.data();
                    recentActivity.push({
                        id:     doc.id,
                        user:   d.clientName || 'Cliente',
                        action: `llamada finalizada — ${d.status || ''}`,
                        time:   d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
                        type:   'call'
                    });
                });

            recentAgentsSnap.docs
                .filter(doc => empresasRealesIds.has(doc.data().companyId))
                .slice(0, 3)
                .forEach(doc => {
                    const d = doc.data();
                    recentActivity.push({
                        id:     doc.id,
                        user:   d.name || 'Agente',
                        action: 'nuevo agente desplegado',
                        time:   d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
                        type:   'agent'
                    });
                });

            recentCompaniesSnap.docs
                .filter(doc => empresasRealesIds.has(doc.id))
                .slice(0, 3)
                .forEach(doc => {
                    const d = doc.data();
                    recentActivity.push({
                        id:     doc.id,
                        user:   d.commercialName || d.legalName || 'Empresa',
                        action: 'empresa registrada',
                        time:   d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
                        type:   'company'
                    });
                });

            recentActivity.sort((a, b) => new Date(b.time) - new Date(a.time));

            // ── 7. Fecha más antigua para validar el picker "desde" ─────────────
            let earliestDate = null;
            const sortedCompanies = [...companies].sort((a, b) => {
                const aDate = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
                const bDate = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
                return aDate - bDate;
            });
            if (sortedCompanies[0]?.createdAt) {
                const d = sortedCompanies[0].createdAt?.toDate
                    ? sortedCompanies[0].createdAt.toDate()
                    : new Date(sortedCompanies[0].createdAt);
                earliestDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            }

            const currentMonth = (() => {
                const n = new Date();
                return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
            })();

            // ── Respuesta ────────────────────────────────────────────────────────
            res.status(200).json({
                success: true,
                stats: {
                    totalUsers,
                    totalAgentes,
                    activeAgents,
                    totalCalls,
                    completadas,
                    fallidas,
                    monthlyRevenue,
                    tasaExito: totalCalls > 0 ? parseFloat(((completadas / totalCalls) * 100).toFixed(1)) : 0,
                },
                sentiments: {
                    feliz:   Math.round((feliz   / totalSentiments) * 100),
                    neutro:  Math.round((neutro  / totalSentiments) * 100),
                    enojado: Math.round((enojado / totalSentiments) * 100),
                    totalRegistros: feliz + neutro + enojado,
                },
                weeklyPerformance: Object.values(ultimos7Dias),
                companyConsumption,
                recentActivity: recentActivity.slice(0, 8),
                meta: {
                    dateFrom:     dateFrom ? `${dateFrom.getFullYear()}-${String(dateFrom.getMonth() + 1).padStart(2, '0')}` : null,
                    dateTo:       dateTo   ? `${dateTo.getFullYear()}-${String(dateTo.getMonth() + 1).padStart(2, '0')}`   : null,
                    earliestDate,
                    currentMonth,
                    isAllTime: all === 'true',
                }
            });

        } catch (error) {
            console.error('❌ Error en getSuperAdminStats:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    };