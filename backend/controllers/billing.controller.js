const { db } = require('../config/firebase');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const stripe = require('stripe');
const { activarWorker } = require('../workerts/campamWorkerts');


exports.getPlans = async (req, res) => {
    try {
        const plansSnap = await db.collection('PLANS').where('isActive', '==', true).get();
        const plans = plansSnap.docs
            .map(doc => ({
                id: doc.id,
                name: doc.data().name,
                price: doc.data().price,
                currency: doc.data().currency || 'USD',
                maxAgents: doc.data().max_agents || 1,
                maxMinutes: doc.data().max_minutes || 0,
                maxLlamadas: doc.data().max_llamadas || 1,
                isActive: doc.data().isActive,
                pricePerExtraMinute: doc.data().price_per_extra_minute || 0,
                minTopupMinutes: doc.data().min_topup_minutes || 500,
            }))
            .sort((a, b) => a.price - b.price);

        res.status(200).json({ success: true, data: plans });
    } catch (err) {
        console.error('❌ Error en getPlans:', err.message);
        res.status(500).json({ error: 'Error interno al obtener los planes.' });
    }
};


exports.getBillingStatus = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'Falta userId' });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado' });

        const companyId = userDoc.data().companyId;

        if (!companyId) {
            return res.status(200).json({
                success: true,
                data: {
                    companyId: null, companyName: null, planId: null, planName: null,
                    planDetails: null, subscriptionStatus: null, nextBillingDate: null,
                    autoRenewActive: false, paymentProvider: null, limits: null,
                    usage: { totalMinutesUsed: 0, totalAgents: 0, totalPhoneNumbers: 0, sandboxMinutesUsed: 0, sandboxMinutesLimit: 10 },
                    agents: [], phoneNumbers: [], invoices: [], paymentMethod: null,
                    minutesUsed: 0, minutesLimit: 0, minutesRemaining: 0,
                },
            });
        }

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const company = companyDoc.exists ? companyDoc.data() : {};

        if (!company.planId) {
            return res.status(200).json({
                success: true,
                data: {
                    companyId, companyName: company.name || null,
                    planId: null, planName: null, planDetails: null,
                    subscriptionStatus: null, nextBillingDate: null,
                    autoRenewActive: false, paymentProvider: null, limits: null,
                    usage: { totalMinutesUsed: 0, totalAgents: 0, totalPhoneNumbers: 0, sandboxMinutesUsed: 0, sandboxMinutesLimit: 10 },
                    agents: [], phoneNumbers: [], invoices: [], paymentMethod: null,
                    minutesUsed: 0, minutesLimit: 0, minutesRemaining: 0,
                },
            });
        }

        let planData = {};
        let planDocId = company.planId;
        const planSnapDirect = await db.collection('PLANS').doc(company.planId).get();

        if (planSnapDirect.exists) {
            planData = planSnapDirect.data();
        } else {
            const allPlans = await db.collection('PLANS').where('isActive', '==', true).get();
            const match = allPlans.docs.find(d => d.id === company.planId);
            if (match) {
                planData = match.data();
                planDocId = match.id;
            } else if (allPlans.docs.length > 0) {
                planData = allPlans.docs[0].data();
                planDocId = allPlans.docs[0].id;
            }
        }

        const maxAgents = planData.max_agents || 1;
        const maxMinutesBase = planData.max_minutes || 0;
        const maxLlamadas = planData.max_llamadas || 1;
        const maxPhoneNumbers = planData.max_agents || 1;
        const maxConcurrentCalls = planData.max_llamadas || 1;

        const extraMinutes = company.extraMinutes || 0;
        const maxMinutes = maxMinutesBase + extraMinutes;
        const [agentsSnap, phonesSnap, paymentsSnap] = await Promise.all([
            db.collection('AGENTS').where('companyId', '==', companyId).get(),
            db.collection('PHONE_NUMBERS').where('companyId', '==', companyId).get(),
            db.collection('PAYMENTS')
                .where('companyId', '==', companyId)
                .where('status', '==', 'completed')
                .orderBy('completedAt', 'desc')
                .get(),
        ]);


        const phoneMap = {};
        const phoneNumbers = [];

        phonesSnap.docs.forEach(doc => {
            const d = doc.data();
            const phoneObj = {
                id: doc.id,
                number: d.number || '',
                status: d.status || 'disponible',
                agentId: d.agentId || null,
                agentName: 'Sin agente',
                purchasedAt: d.createdAt ? new Date(d.createdAt.toDate()).toLocaleDateString('es-MX') : null,
            };
            phoneNumbers.push(phoneObj);
            if (d.agentId) phoneMap[d.agentId] = d.number;
        });
        let totalMinutesUsed = 0;

        const agents = agentsSnap.docs.map(doc => {
            const d = doc.data();
            const kpis = d.kpis || {};
            const totalSeconds = d.totalSeconds || 0;
            const minutes = parseFloat((totalSeconds / 60).toFixed(1));
            totalMinutesUsed += minutes;

            const relatedPhone = phoneNumbers.find(p => p.agentId === doc.id);
            if (relatedPhone) relatedPhone.agentName = d.name || 'Agente';

            return {
                id: doc.id,
                name: d.name || 'Agente',
                phone: phoneMap[doc.id] || '',
                status: d.status || 'activo',
                minutesUsed: minutes,
                callsCompleted: kpis.completadas || 0,
                callsFailed: kpis.fallidas || 0,
                totalCalls: (kpis.completadas || 0) + (kpis.fallidas || 0),
                maxConcurrentCalls,
                sentimientos: { feliz: kpis.feliz || 0, neutro: kpis.neutro || 0, enojado: kpis.enojado || 0 },
            };
        });

        totalMinutesUsed = parseFloat(totalMinutesUsed.toFixed(1));
        const minutesUsed = company.secondsUsed ? parseFloat((company.secondsUsed / 60).toFixed(1)) : totalMinutesUsed;
        const minutesRemaining = parseFloat(Math.max(0, maxMinutes - minutesUsed).toFixed(1));


        let subStatus = company.subscriptionStatus || 'active';
        const now = new Date();

        let periodEnd = null;
        if (company.currentPeriodEnd) {
            if (typeof company.currentPeriodEnd.toDate === 'function') {
                periodEnd = company.currentPeriodEnd.toDate();
            } else {
                periodEnd = new Date(company.currentPeriodEnd);
            }
        }

        if (periodEnd && now > periodEnd) {
            subStatus = 'expired';
        }

        const nextBillingDate = periodEnd
            ? periodEnd.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
            : 'Renovación Manual';
        const invoices = paymentsSnap.docs.map(doc => {
            const d = doc.data();
            console.log("Datos obtenidos de planes", d)
            let date;
            if (d.completedAt) {
                date = typeof d.completedAt.toDate === 'function'
                    ? d.completedAt.toDate()
                    : new Date(d.completedAt);
            } else if (d.createdAt) {
                date = typeof d.createdAt.toDate === 'function'
                    ? d.createdAt.toDate()
                    : new Date(d.createdAt);
            } else {
                date = new Date();
            }

            return {
                id: doc.id,
                date: date.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
                dateISO: date.toISOString(),
                month: date.getMonth() + 1,
                year: date.getFullYear(),
                amount: d.amount || 0,
                currency: d.currency || 'USD',
                type: d.type || 'plan_purchase',
                planId: d.planId || null,
                minutes: d.minutes || null,
                stripeSessionId: d.stripeSessionId || null,
                status: d.status,
                description: d.type === 'topup_minutes'
                    ? `Recarga ${d.minutes || 0} min`
                    : `Plan ${d.planName || d.planId || ''}`,
                receiptUrl: d.receiptUrl || null,
            };
        });
        return res.status(200).json({
            success: true,
            data: {
                companyId,
                companyName: company.name || null,
                planId: planDocId,
                planName: planData.name || company.planName || null,
                planDetails: {
                    id: planDocId,
                    name: planData.name || '',
                    price: planData.price || 0,
                    currency: planData.currency || 'USD',
                    maxAgents, maxMinutes, maxLlamadas,
                    pricePerExtraMinute: planData.price_per_extra_minute || 0,
                    minTopupMinutes: planData.min_topup_minutes || 500,
                },
                subscriptionStatus: subStatus,
                nextBillingDate,
                autoRenewActive: company.autoRenewActive ?? true,
                limits: { maxAgents, maxMinutes, maxPhoneNumbers, maxConcurrentCalls, planPrice: planData.price || 0 },
                usage: {
                    totalMinutesUsed: minutesUsed,
                    totalAgents: agents.length,
                    totalPhoneNumbers: phoneNumbers.length,
                    sandboxMinutesUsed: 0,
                    sandboxMinutesLimit: 10,
                },
                agents,
                phoneNumbers,
                invoices,
                paymentMethod: null,
                minutesUsed,
                minutesLimit: maxMinutes,
                minutesRemaining,
            },
        });
    } catch (err) {
        console.error('❌ Error en getBillingStatus:', err.message);
        res.status(500).json({ error: 'Error interno al obtener estado de facturación.' });
    }
};



const resetCompanyAndAgentsCycle = async (
    companyId, planId, planName, stripePeriodEndSeconds, subId, isUpgrade = false
) => {
    const batch = db.batch();
    const companyRef = db.collection('COMPANIES').doc(companyId);

    let properPeriodEnd;
    if (stripePeriodEndSeconds) {
        properPeriodEnd = new Date(stripePeriodEndSeconds * 1000);
    } else {
        properPeriodEnd = new Date();
        properPeriodEnd.setMonth(properPeriodEnd.getMonth() + 1);
    }

    const companySnap = await db.collection('COMPANIES').doc(companyId).get();
    const companyData = companySnap.exists ? companySnap.data() : {};
    const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();

    const cycleEnd = new Date();

    let cycleStart;
    if (companyData.currentPeriodEnd) {
        const prevEnd = typeof companyData.currentPeriodEnd.toDate === 'function'
            ? companyData.currentPeriodEnd.toDate()
            : new Date(companyData.currentPeriodEnd);
        cycleStart = new Date(prevEnd);
        cycleStart.setMonth(cycleStart.getMonth() - 1);
    } else {
        cycleStart = new Date();
        cycleStart.setMonth(cycleStart.getMonth() - 1);
    }

    let isParcial = isUpgrade;
    if (!isParcial && companyData.currentPeriodEnd) {
        const prevEnd = typeof companyData.currentPeriodEnd.toDate === 'function'
            ? companyData.currentPeriodEnd.toDate()
            : new Date(companyData.currentPeriodEnd);
        const diasRestantes = (prevEnd - cycleEnd) / (1000 * 60 * 60 * 24);
        isParcial = diasRestantes > 2;
    }

    const mesLabel = cycleStart.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
    const label = isParcial ? `${mesLabel} (parcial)` : mesLabel;

    let totalCalls = 0, completadas = 0, fallidas = 0, feliz = 0, neutro = 0, enojado = 0;
    const agentSnapshots = [];

    agentsSnap.docs.forEach(doc => {
        const d = doc.data();
        const kpis = d.kpis || {};
        totalCalls += (kpis.completadas || 0) + (kpis.fallidas || 0);
        completadas += kpis.completadas || 0;
        fallidas += kpis.fallidas || 0;
        feliz += kpis.feliz || 0;
        neutro += kpis.neutro || 0;
        enojado += kpis.enojado || 0;
        agentSnapshots.push({
            agentId: doc.id,
            name: d.name || 'Agente',
            completadas: kpis.completadas || 0,
            fallidas: kpis.fallidas || 0,
            totalSeconds: d.totalSeconds || 0,
            totalSpent: d.totalSpent || 0,
            feliz: kpis.feliz || 0,
            neutro: kpis.neutro || 0,
            enojado: kpis.enojado || 0,
        });
    });

    const hayActividad = totalCalls > 0 || (companyData.secondsUsed || 0) > 0;

    if (hayActividad) {
        const cycleRef = db.collection('BILLING_CYCLES').doc();
        batch.set(cycleRef, {
            companyId,
            planId: companyData.planId || planId,
            planName: companyData.planName || planName,
            newPlanId: isParcial ? planId : null,
            newPlanName: isParcial ? planName : null,
            cycleStart,
            cycleEnd,
            label,
            isParcial,
            secondsUsed: companyData.secondsUsed || 0,
            extraMinutesUsed: companyData.extraMinutes || 0,
            totalCalls,
            completadas,
            fallidas,
            feliz,
            neutro,
            enojado,
            agentSnapshots,
            createdAt: FieldValue.serverTimestamp(),
        });
        console.log(`📸 Snapshot guardado: ${label} | Parcial: ${isParcial} | Llamadas: ${totalCalls}`);
    } else {
        console.log(`⏭️ Sin actividad en el ciclo anterior, snapshot omitido.`);
    }

    batch.update(companyRef, {
        planId,
        planName,
        subscriptionStatus: 'active',
        stripeSubscriptionId: subId,
        currentPeriodEnd: properPeriodEnd,
        secondsUsed: 0,
        minutesUsed: 0,
        extraMinutes: 0,
        autoRenewActive: true,
        lastUpdate: FieldValue.serverTimestamp(),
    });

    agentsSnap.docs.forEach(doc => {
        const agentData = doc.data();
        const wasManuallyPaused = agentData.pausedReason === 'manual';
        batch.update(doc.ref, {
            totalSeconds: 0,
            totalSpent: 0,
            completedCalls: 0,
            status: wasManuallyPaused ? 'pausado' : 'activo',
            pausedReason: wasManuallyPaused ? 'manual' : null,
            kpis: {
                completadas: 0,
                enojado: 0,
                fallidas: 0,
                feliz: 0,
                neutro: 0,
                totalContacts: agentData.kpis?.totalContacts || 0,
            },
        });
    });

    await batch.commit();
    activarWorker();
    console.log(`♻️ Ciclo reiniciado. Empresa: ${companyId} | Plan: ${planName} | Expira: ${properPeriodEnd}`);
};


exports.getBillingCycles = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'Falta userId' });

        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado' });
        const companyId = userDoc.data().companyId;

        const cyclesSnap = await db.collection('BILLING_CYCLES')
            .where('companyId', '==', companyId)
            .orderBy('cycleEnd', 'desc')
            .get();

        const cycles = cyclesSnap.docs.map(doc => {
            const d = doc.data();

            const cycleEnd = typeof d.cycleEnd?.toDate === 'function'
                ? d.cycleEnd.toDate()
                : new Date(d.cycleEnd);
            const cycleStart = typeof d.cycleStart?.toDate === 'function'
                ? d.cycleStart.toDate()
                : new Date(d.cycleStart);

            return {
                id: doc.id,
                planName: d.planName || '',
                cycleStart: cycleStart.toISOString(),
                cycleEnd: cycleEnd.toISOString(),
                label: d.label || cycleStart.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' }),
                isParcial: d.isParcial || false,
                newPlanName: d.newPlanName || null,
                secondsUsed: d.secondsUsed || 0,
                minutesUsed: parseFloat(((d.secondsUsed || 0) / 60).toFixed(1)),
                totalCalls: d.totalCalls || 0,
                completadas: d.completadas || 0,
                fallidas: d.fallidas || 0,
                feliz: d.feliz || 0,
                neutro: d.neutro || 0,
                enojado: d.enojado || 0,
                agentSnapshots: d.agentSnapshots || [],
            };
        });

        res.status(200).json({ success: true, data: cycles });
    } catch (err) {
        console.error('❌ Error en getBillingCycles:', err.message);
        res.status(500).json({ error: 'Error al obtener historial de ciclos.' });
    }
};



exports.createTopupSession = async (req, res) => {
    try {
        const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);
        const { companyId, minutes, amount } = req.body;

        if (!companyId || !minutes || !amount) return res.status(400).json({ error: 'Faltan parámetros' });

        const companySnap = await db.collection('COMPANIES').doc(companyId).get();
        if (!companySnap.exists) return res.status(404).json({ error: 'Empresa no encontrada' });
        const planSnap2 = await db.collection('PLANS').doc(companySnap.data().planId).get();
        const currency = planSnap2.exists ? (planSnap2.data().currency || 'USD') : 'USD';

        const paymentRef = db.collection('PAYMENTS').doc();
        await paymentRef.set({
            companyId, type: 'topup_minutes', minutes: parseInt(minutes),
            amount: parseFloat(amount), currency, status: 'pending', createdAt: FieldValue.serverTimestamp(),
        });

        const frontendUrl = process.env.FRONTEND_URL || 'https://call-center-ia-caf8b.web.app';

        const session = await stripeClient.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: currency.toLowerCase(),
                    product_data: { name: `Recarga: ${minutes} min llamada`, description: 'Acreditación inmediata' },
                    unit_amount: Math.round(amount * 100),
                },
                quantity: 1,
            }],
            mode: 'payment',
            success_url: `${frontendUrl}/dashboard/billing?success=true&type=minutes`,
            cancel_url: `${frontendUrl}/dashboard/billing?canceled=true`,
            metadata: { paymentId: paymentRef.id, companyId, type: 'topup_minutes', minutes: minutes.toString() },
        });

        res.status(200).json({ success: true, url: session.url });
    } catch (err) {
        console.error('❌ Error en createTopupSession:', err.message);
        res.status(500).json({ error: 'Error al crear sesión de minutos' });
    }
};



exports.createPlanSession = async (req, res) => {
    try {
        const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);
        const { companyId, planId } = req.body;

        if (!companyId || !planId) return res.status(400).json({ error: 'Faltan parámetros' });

        const [companySnap, planSnap] = await Promise.all([
            db.collection('COMPANIES').doc(companyId).get(),
            db.collection('PLANS').doc(planId).get(),
        ]);

        if (!companySnap.exists) return res.status(404).json({ error: 'Empresa no encontrada' });
        if (!planSnap.exists) return res.status(404).json({ error: 'Plan no encontrado' });

        const companyData = companySnap.data();
        const planData = planSnap.data();

        const agentsSnap = await db.collection('AGENTS')
            .where('companyId', '==', companyId)
            .get();
        const agentesActivosCount = agentsSnap.size;

        const nuevoMaxAgents = planData.max_agents || 1;

        if (agentesActivosCount > nuevoMaxAgents) {
            return res.status(400).json({
                error: `Tienes ${agentesActivosCount} agente(s) creados pero el nuevo plan solo permite ${nuevoMaxAgents}. Elimina ${agentesActivosCount - nuevoMaxAgents} agente(s) antes de cambiar de plan.`,
                code: 'TOO_MANY_AGENTS',
                agentesActivos: agentesActivosCount,
                nuevoLimite: nuevoMaxAgents,
                debeEliminar: agentesActivosCount - nuevoMaxAgents
            });
        }



        if (companyData.stripeSubscriptionId && companyData.subscriptionStatus === 'active') {
            try {
                await stripeClient.subscriptions.cancel(companyData.stripeSubscriptionId);
                console.log(`Suscripción anterior cancelada para Upgrade: ${companyId}`);
            } catch (error) {
                console.log("La suscripción vieja ya estaba cancelada o no existe en Stripe.");
            }
        }

        const paymentRef = db.collection('PAYMENTS').doc();
        await paymentRef.set({
            companyId, type: 'plan_purchase', planId,
            planName: planData.name,
            amount: planData.price, currency: planData.currency || 'USD',
            status: 'pending', createdAt: FieldValue.serverTimestamp(),
        });

        const frontendUrl = process.env.FRONTEND_URL || 'https://call-center-ia-caf8b.web.app';

        const session = await stripeClient.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: (planData.currency || 'USD').toLowerCase(),
                    product_data: {
                        name: `Plan ${planData.name}`,
                        description: `${planData.max_minutes} min / mes - ${planData.max_agents} agentes`,
                    },
                    unit_amount: Math.round(planData.price * 100),
                    recurring: { interval: 'month' },
                },
                quantity: 1,
            }],
            mode: 'subscription',
            success_url: `${frontendUrl}/dashboard/billing?success=true&type=plan`,
            cancel_url: `${frontendUrl}/dashboard/billing?canceled=true`,
            metadata: { paymentId: paymentRef.id, companyId, planId, type: 'plan_purchase', planName: planData.name },
        });

        res.status(200).json({ success: true, url: session.url });
    } catch (err) {
        console.error('❌ Error en createPlanSession:', err.message);
        res.status(500).json({ error: 'Error al iniciar la compra del plan' });
    }
};



exports.stripeWebhook = async (req, res) => {
    const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;
    try {
        event = stripeClient.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
        console.error(`⚠️ Error firma webhook: ${err.message}`);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    const session = event.data.object;

    try {

        if (event.type === 'checkout.session.completed') {
            const { paymentId, companyId, type } = session.metadata;

            const paymentRef = db.collection('PAYMENTS').doc(paymentId);
            const paymentSnap = await paymentRef.get();

            if (paymentSnap.exists && paymentSnap.data().status !== 'completed') {
                let realReceiptUrl = null;
                try {
                    if (session.invoice) {

                        const invoice = await stripeClient.invoices.retrieve(session.invoice);
                        realReceiptUrl = invoice.hosted_invoice_url;
                    } else if (session.payment_intent) {

                        const paymentIntent = await stripeClient.paymentIntents.retrieve(session.payment_intent);
                        if (paymentIntent.latest_charge) {
                            const charge = await stripeClient.charges.retrieve(paymentIntent.latest_charge);
                            realReceiptUrl = charge.receipt_url;
                        }
                    }
                } catch (stripeErr) {
                    console.error("Error obteniendo recibo de Stripe:", stripeErr.message);
                }

                await paymentRef.update({
                    status: 'completed',
                    stripeSessionId: session.id,
                    completedAt: FieldValue.serverTimestamp(),
                    receiptUrl: realReceiptUrl,
                });

                if (type === 'topup_minutes') {
                    const minutesToAdd = parseInt(session.metadata.minutes);
                    const companySnap = await db.collection('COMPANIES').doc(companyId).get();
                    const company = companySnap.data();

                    const updates = { extraMinutes: FieldValue.increment(minutesToAdd) };
                    if (company.subscriptionStatus === 'limit_reached') updates.subscriptionStatus = 'active';

                    await db.collection('COMPANIES').doc(companyId).update(updates);

                    const agentsToActivate = await db.collection('AGENTS')
                        .where('companyId', '==', companyId)
                        .where('pausedReason', '==', 'limite_minutos')
                        .get();

                    if (!agentsToActivate.empty) {
                        const b = db.batch();
                        agentsToActivate.docs.forEach(d => b.update(d.ref, { status: 'activo', pausedReason: null }));
                        await b.commit();
                        activarWorker();
                    }
                    console.log(`✅ Webhook: +${minutesToAdd} min a la empresa ${companyId}`);

                } else if (type === 'plan_purchase') {
                    const subscription = await stripeClient.subscriptions.retrieve(session.subscription);
                    await resetCompanyAndAgentsCycle(
                        companyId,
                        session.metadata.planId,
                        session.metadata.planName,
                        subscription.current_period_end,
                        session.subscription,
                    );
                }
            }
        }



        // B. Renovación mensual exitosa
        if (event.type === 'invoice.paid') {
            if (session.subscription) {
                const companySnap = await db.collection('COMPANIES')
                    .where('stripeSubscriptionId', '==', session.subscription)
                    .get();
                if (!companySnap.empty) {
                    const companyId = companySnap.docs[0].id;
                    const companyData = companySnap.docs[0].data();


                    const paymentSnap = await db.collection('PAYMENTS')
                        .where('companyId', '==', companyId)
                        .where('status', '==', 'completed')
                        .orderBy('completedAt', 'desc')
                        .limit(1)
                        .get();

                    if (!paymentSnap.empty) {
                        await paymentSnap.docs[0].ref.update({
                            receiptUrl: session.hosted_invoice_url || null,
                        });
                    }

                    await resetCompanyAndAgentsCycle(
                        companyId,
                        companyData.planId,
                        companyData.planName,
                        session.lines.data[0].period.end,
                        session.subscription,
                    );
                }
            }
        }


        if (event.type === 'customer.subscription.deleted' || event.type === 'invoice.payment_failed') {
            const subId = session.subscription || session.id;
            const companySnap = await db.collection('COMPANIES')
                .where('stripeSubscriptionId', '==', subId)
                .get();

            if (!companySnap.empty) {
                const companyId = companySnap.docs[0].id;
                const batch = db.batch();

                batch.update(companySnap.docs[0].ref, { subscriptionStatus: 'expired', autoRenewActive: false });

                const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
                agentsSnap.docs.forEach(doc => {
                    batch.update(doc.ref, { status: 'pausado', pausedReason: 'falta_pago' });
                });

                await batch.commit();
                console.log(`🚫 Bloqueado por falta de pago: ${companyId}`);
            }
        }

        res.status(200).json({ received: true });

    } catch (err) {
        console.error('❌ Error procesando BD en Webhook:', err);
        return res.status(500).end();
    }
};



exports.toggleAutoRenew = async (req, res) => {
    try {
        const { companyId, active } = req.body;
        const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);

        const companySnap = await db.collection('COMPANIES').doc(companyId).get();
        if (!companySnap.exists) return res.status(404).json({ error: "Empresa no encontrada." });

        const subId = companySnap.data().stripeSubscriptionId;
        if (!subId) return res.status(400).json({ error: "No hay una suscripción de Stripe activa." });

        await stripeClient.subscriptions.update(subId, { cancel_at_period_end: !active });
        await db.collection('COMPANIES').doc(companyId).update({ autoRenewActive: active });

        res.status(200).json({ success: true, autoRenewActive: active });
    } catch (err) {
        console.error("Error toggle AutoRenew:", err);
        res.status(500).json({ error: 'No se pudo cambiar el estado de la renovación' });
    }
};






exports.getStripeAnalytics = async (req, res) => {
    try {
        const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);

        const balance = await stripeClient.balance.retrieve();
        
        const availableUSD = balance.available.reduce((sum, bal) => sum + bal.amount, 0) / 100;
        const pendingUSD = balance.pending.reduce((sum, bal) => sum + bal.amount, 0) / 100;

        const payoutsData = await stripeClient.payouts.list({ limit: 4, expand: ['data.destination'] });
        
        const recentPayouts = payoutsData.data.map(p => ({
            id: p.id,
            amountMXN: p.amount / 100, 
            status: p.status, 
            arrivalDate: new Date(p.arrival_date * 1000).toISOString()
        }));

      
        let destinationBank = { bankName: 'Sin configurar', last4: '----', currency: 'MXN', routingNumber: '' };
        if (payoutsData.data.length > 0 && payoutsData.data[0].destination) {
            const dest = payoutsData.data[0].destination;
            destinationBank = {
                bankName: dest.bank_name || 'Cuenta Bancaria',
                last4: dest.last4 || '****',
                currency: dest.currency ? dest.currency.toUpperCase() : 'MXN',
                routingNumber: dest.routing_number || ''
            };
        }

       
        const paymentsSnap = await db.collection('PAYMENTS').where('status', '==', 'completed').get();
        
        let grossVolumeUSD = 0;
        const monthlyMap = {}; 
        const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

        paymentsSnap.docs.forEach(doc => {
            const data = doc.data();
            const amount = data.amount || 0;
            grossVolumeUSD += amount; 


            let date;
            if (data.completedAt) {
                date = typeof data.completedAt.toDate === 'function' ? data.completedAt.toDate() : new Date(data.completedAt);
            } else if (data.createdAt) {
                date = typeof data.createdAt.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt);
            } else {
                date = new Date();
            }

            const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
       
            if (!monthlyMap[yearMonth]) {
                monthlyMap[yearMonth] = {
                    month: monthNames[date.getMonth()],
                    ingresosUSD: 0,
                    rawDate: new Date(date.getFullYear(), date.getMonth(), 1) // Para ordenar después
                };
            }
            monthlyMap[yearMonth].ingresosUSD += amount;
        });

      
        const monthlyRevenue = Object.values(monthlyMap)
            .sort((a, b) => a.rawDate - b.rawDate)
            .map(item => ({
                month: item.month,
                ingresosUSD: parseFloat(item.ingresosUSD.toFixed(2))
            }))
            .slice(-6); 

      
        const stripeFeesUSD = parseFloat((grossVolumeUSD * 0.035).toFixed(2)); 
        const netVolumeUSD = parseFloat((grossVolumeUSD - stripeFeesUSD).toFixed(2));

      
        res.status(200).json({
            success: true,
            data: {
                balance: { availableUSD, pendingUSD },
                metrics: { grossVolumeUSD, stripeFeesUSD, netVolumeUSD },
                destinationBank,
                recentPayouts,
                monthlyRevenue
            }
        });
    } catch (error) {
        console.error("❌ Error en getStripeAnalytics:", error.message);
        res.status(500).json({ error: "Error al obtener datos financieros de Stripe" });
    }
};