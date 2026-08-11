const { db } = require('../config/firebase');


const formatTransaction = (doc, companyMap) => {
    const data = doc.data();
    
  
    const comp = companyMap[data.companyId] || {};
    const companyName = comp.commercialName || comp.legalName || 'Empresa Desconocida';
    const companySlug = companyName.substring(0, 2).toUpperCase();

    // 2. Formatear Fechas (usamos completedAt o createdAt)
    let dateStr = '-', timeStr = '-';
    const dateObj = data.completedAt ? data.completedAt.toDate() : (data.createdAt ? data.createdAt.toDate() : null);
    
    if (dateObj) {
        dateStr = dateObj.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
        timeStr = dateObj.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    }

    // 3. Mapear Estados (De BD a UI)
    let uiStatus = 'fallido';
    const dbStatus = (data.status || '').toLowerCase();
    if (dbStatus === 'completed' || dbStatus === 'succeeded' || dbStatus === 'paid') uiStatus = 'exitoso';
    else if (dbStatus === 'refunded' || dbStatus === 'reembolsado') uiStatus = 'reembolsado';

   
    const gateway = data.stripeSessionId ? 'stripe' : 'mercadopago';
    
  
    const invoiceId = data.stripeSessionId 
        ? `INV-${data.stripeSessionId.slice(-6).toUpperCase()}` 
        : `INV-${doc.id.slice(-6).toUpperCase()}`;

    return {
        id: doc.id,
        invoiceId: invoiceId,
        companyId: data.companyId || 'desconocido',
        companyName: companyName,
        companySlug: companySlug,
        plan: data.planName || 'Plan Personalizado',
        amount: data.amount || 0,
        currency: (data.currency || 'USD').toUpperCase(),
        date: dateStr,
        time: timeStr,
        status: uiStatus,
        gateway: gateway,
        gatewayRef: data.stripeSessionId || doc.id,
        methodDetails: data.type === 'plan_purchase' ? 'Suscripción' : 'Pago Directo',
        receiptUrl: data.receiptUrl || null
    };
};


exports.getPagos = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = (req.query.search || '').toLowerCase();
        const gatewayFilter = req.query.gateway || 'all';

      
        const [paymentsSnap, companiesSnap] = await Promise.all([
            db.collection('PAYMENTS').orderBy('createdAt', 'desc').limit(1000).get(),
            db.collection('COMPANIES').get()
        ]);

        // 2. Mapear Empresas para búsqueda rápida (O(1))
        const companyMap = {};
        companiesSnap.docs.forEach(doc => {
            companyMap[doc.id] = doc.data();
        });

        // 3. Formatear todas las transacciones
        let allTransactions = paymentsSnap.docs.map(doc => formatTransaction(doc, companyMap));

        // 4. Calcular KPIs Globales (Antes de filtrar por búsqueda, para mostrar totales reales)
        const stats = {
            totalRevenue: 0,
            successfulCount: 0,
            failedCount: 0
        };

        allTransactions.forEach(t => {
            if (t.status === 'exitoso') {
                stats.successfulCount++;
                // Sumamos ingresos. Si tu base es en USD, se suma directo. 
                // Si tienes MXN mezclado, aquí harías la conversión.
                stats.totalRevenue += t.amount; 
            } else if (t.status === 'fallido') {
                stats.failedCount++;
            }
        });

        // 5. Aplicar Filtros (Buscador y Botones de Pasarela)
        if (search) {
            allTransactions = allTransactions.filter(t => 
                t.companyName.toLowerCase().includes(search) || 
                t.invoiceId.toLowerCase().includes(search) ||
                t.gatewayRef.toLowerCase().includes(search)
            );
        }

        if (gatewayFilter !== 'all') {
            allTransactions = allTransactions.filter(t => t.gateway === gatewayFilter);
        }

        // 6. Aplicar Paginación
        const totalItems = allTransactions.length;
        const totalPages = Math.ceil(totalItems / limit) || 1;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        
        const paginatedTransactions = allTransactions.slice(startIndex, endIndex);

        // 7. Retornar al Frontend
        res.status(200).json({
            success: true,
            data: {
                transactions: paginatedTransactions,
                stats: stats,
                totalPages: totalPages,
                currentPage: page,
                totalItems: totalItems
            }
        });

    } catch (error) {
        console.error("❌ Error en getPagos:", error);
        res.status(500).json({ error: "Error interno al obtener los pagos." });
    }
};



exports.getPagosByCompany = async (req, res) => {
    try {
        const { companyId } = req.params;

        // Buscamos directamente los pagos de esa empresa en la BD
        const paymentsSnap = await db.collection('PAYMENTS')
            .where('companyId', '==', companyId)
            .orderBy('createdAt', 'desc')
            .get();

        // Necesitamos la info de ESA empresa en específico para el formateador
        const companySnap = await db.collection('COMPANIES').doc(companyId).get();
        const companyMap = {};
        if (companySnap.exists) {
            companyMap[companyId] = companySnap.data();
        }

        const companyHistory = paymentsSnap.docs.map(doc => formatTransaction(doc, companyMap));

        res.status(200).json({
            success: true,
            data: companyHistory
        });

    } catch (error) {
        console.error("❌ Error en getPagosByCompany:", error);
        res.status(500).json({ error: "Error al obtener el historial de la empresa." });
    }
};