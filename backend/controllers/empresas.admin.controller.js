const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');

const toMinutes = (seconds = 0) => parseFloat((seconds / 60).toFixed(1));

const pauseAllAgents = async (batch, companyId, reason) => {
  const agentsSnap = await db.collection('AGENTS')
    .where('companyId', '==', companyId)
    .get();
  agentsSnap.docs.forEach(doc => {
    batch.update(doc.ref, { status: 'pausado', pausedReason: reason });
  });
  return agentsSnap.size;
};

// ─────────────────────────────────────────────
// ENDPOINT 1 — GET /empresaAdmin/companies
// ─────────────────────────────────────────────
exports.getAdminCompanies = async (req, res) => {
  try {
    const [companiesSnap, plansSnap, agentsSnap, staffSnap] = await Promise.all([
      db.collection('COMPANIES').get(),
      db.collection('PLANS').get(),
      
      db.collection('AGENTS').get(),
      db.collection('USERS').where('rol', '==', 'atención al cliente').get(),
    ]);

    const plansMap = {};
    plansSnap.docs.forEach(doc => { plansMap[doc.id] = { id: doc.id, ...doc.data() }; });

    
    const agentsCountMap = {};
    agentsSnap.docs.forEach(doc => {
      const agentData = doc.data();
      const companyId = agentData.companyId;
      
     
      if (companyId && agentData.status !== 'eliminado' && agentData.deleted !== true) {
        agentsCountMap[companyId] = (agentsCountMap[companyId] || 0) + 1;
      }
    });

    const staffByCompany = {};
    
   
    staffSnap.docs.forEach(doc => {
      const d = doc.data();
      const name = `${d.firstName || ''} ${d.lastName || ''}`.trim();
      
      if (!name) return; 

      if (d.assignedCompanies === 'all') {
        companiesSnap.docs.forEach(compDoc => {
          const cId = compDoc.id;
          if (!staffByCompany[cId]) staffByCompany[cId] = [];
          staffByCompany[cId].push(name);
        });
      } else if (Array.isArray(d.assignedCompanies)) {
        d.assignedCompanies.forEach(cId => {
          if (!staffByCompany[cId]) staffByCompany[cId] = [];
          staffByCompany[cId].push(name);
        });
      }
    });

    const companies = companiesSnap.docs.map(doc => {
      const d = doc.data();
      const plan = plansMap[d.planId] || null;
      let finalMinutesIncluded = d.minutesIncluded;
      if (finalMinutesIncluded === undefined) {
        finalMinutesIncluded = plan ? ((plan.max_minutes || 0) + (d.extraMinutes || 0)) : 0;
      }
      let finalRevenue = d.basePrice;
      if (finalRevenue === undefined || finalRevenue === null) {
        finalRevenue = plan ? (plan.price || 0) : 0;
      }
      return {
        id: doc.id,
        name: d.commercialName || d.name || 'Sin nombre',
        slug: (d.commercialName || d.name || 'XX').substring(0, 2).toUpperCase(),
        legalName: d.legalName || '',
        planId: d.planId || null,
        planName: plan ? plan.name : (d.planName || 'Sin plan'),
        status: d.subscriptionStatus || d.status || 'unknown',
     
        agentsCount: agentsCountMap[doc.id] || 0,
        agentsLimit: d.agentsLimit || (plan ? (plan.max_agents || 1) : 1),
        staffAssigned: staffByCompany[doc.id]?.join(', ') || 'Sin asignar',
        revenue: finalRevenue,
        minutesIncluded: finalMinutesIncluded,
        minutesUsed: toMinutes(d.secondsUsed || 0),
        currentPeriodEnd: d.currentPeriodEnd
          ? (typeof d.currentPeriodEnd.toDate === 'function'
            ? d.currentPeriodEnd.toDate().toISOString()
            : new Date(d.currentPeriodEnd).toISOString())
          : null,
        autoRenewActive: d.autoRenewActive ?? true,
      };
    });

    res.status(200).json({ success: true, data: companies });
  } catch (error) {
    console.error('❌ getAdminCompanies:', error);
    res.status(500).json({ error: 'Error interno al obtener empresas.' });
  }
};



// ─────────────────────────────────────────────
// ENDPOINT 2 — GET /empresaAdmin/companies/:id/consumption
// ─────────────────────────────────────────────
exports.getCompanyConsumption = async (req, res) => {
  try {
    const { id: companyId } = req.params;

    const [companyDoc, allAgentsSnap] = await Promise.all([
      db.collection('COMPANIES').doc(companyId).get(),
      // ✨ CAMBIO 1: Traemos TODOS los agentes de la compañía sin el filtro de 'deleted'
      db.collection('AGENTS')
        .where('companyId', '==', companyId)
        .get(),
    ]);

    if (!companyDoc.exists) return res.status(404).json({ error: 'Empresa no encontrada.' });

    const company = companyDoc.data();
    let planData = {};
    if (company.planId) {
      const planDoc = await db.collection('PLANS').doc(company.planId).get();
      if (planDoc.exists) planData = planDoc.data();
    }

    let totalMinutesIncluded = company.minutesIncluded;
    if (totalMinutesIncluded === undefined) {
      totalMinutesIncluded = (planData.max_minutes || 0) + (company.extraMinutes || 0);
    }

    const totalMinutesUsed = toMinutes(company.secondsUsed || 0);
    const totalExcess = parseFloat(Math.max(0, totalMinutesUsed - totalMinutesIncluded).toFixed(1));

    // ✨ CAMBIO 2: Filtramos los agentes válidos en memoria
    const validAgents = [];
    allAgentsSnap.docs.forEach(doc => {
        const d = doc.data();
        // Solo contamos los que NO están borrados ni tienen estatus de eliminado
        if (d.deleted !== true && d.status !== 'eliminado') {
            validAgents.push({ id: doc.id, ...d });
        }
    });

    const totalAgents = validAgents.length;
    const minutesPerAgent = totalAgents > 0
      ? parseFloat((totalMinutesIncluded / totalAgents).toFixed(1))
      : 0;

    // Construimos la lista de consumo basada solo en los agentes válidos
    const agents = validAgents.map(d => {
      const kpis = d.kpis || {};
      const minutesUsed = toMinutes(d.totalSeconds || d.secondsUsed || 0);
      const minutesIncluded = d.minutesLimit || minutesPerAgent;
      const excess = parseFloat(Math.max(0, minutesUsed - minutesIncluded).toFixed(1));
      return {
        id: d.id,
        name: d.name || 'Agente',
        status: d.status || 'activo',
        minutesUsed,
        minutesIncluded,
        excess,
        callsCompleted: kpis.completadas || 0,
        callsFailed: kpis.fallidas || 0,
        totalCalls: (kpis.completadas || 0) + (kpis.fallidas || 0),
      };
    });

    res.status(200).json({
      success: true,
      data: {
        companyId,
        companyName: company.commercialName || company.name || '',
        planName: planData.name || company.planName || 'Sin plan',
        totalMinutesIncluded,
        totalMinutesUsed,
        totalMinutesRemaining: parseFloat(Math.max(0, totalMinutesIncluded - totalMinutesUsed).toFixed(1)),
        totalExcess,
        agents,
      },
    });
  } catch (error) {
    console.error('❌ getCompanyConsumption:', error);
    res.status(500).json({ error: 'Error interno al obtener consumo.' });
  }
};


// ─────────────────────────────────────────────
// ENDPOINT 3 — PUT /empresaAdmin/companies/:id
// ─────────────────────────────────────────────
exports.updateAdminCompany = async (req, res) => {
  try {
    const { id: companyId } = req.params;
    const { name, planId, status, agentsLimit, minutesIncluded, basePrice, staffId } = req.body;

    const companyRef = db.collection('COMPANIES').doc(companyId);
    const companyDoc = await companyRef.get();
    if (!companyDoc.exists) return res.status(404).json({ error: 'Empresa no encontrada.' });

    const updates = { lastUpdate: FieldValue.serverTimestamp() };
    if (name !== undefined) updates.commercialName = name;
    if (status !== undefined) updates.subscriptionStatus = status;
    if (agentsLimit !== undefined) updates.agentsLimit = parseInt(agentsLimit);
    if (minutesIncluded !== undefined) updates.minutesIncluded = parseInt(minutesIncluded);
    if (basePrice !== undefined) updates.basePrice = parseFloat(basePrice);

    if (planId !== undefined && planId !== '') {
      const planDoc = await db.collection('PLANS').doc(planId).get();
      if (!planDoc.exists) return res.status(400).json({ error: 'Plan no existe.' });
      updates.planId = planId;
      updates.planName = planDoc.data().name || '';
      if (minutesIncluded === undefined) updates.minutesIncluded = FieldValue.delete();
      if (basePrice === undefined) updates.basePrice = FieldValue.delete();
      if (agentsLimit === undefined) updates.agentsLimit = FieldValue.delete();
    } else if (planId === '') {
      updates.planId = null;
      updates.planName = 'Sin plan';
    }

    await companyRef.update(updates);

    if (staffId) {
      const staffRef = db.colleaction('USERS').doc(staffId);
      const staffDoc = await staffRef.get();
      if (staffDoc.exists) {
        const current = staffDoc.data().assignedCompanies || [];
        if (!current.includes(companyId)) {
          await staffRef.update({ assignedCompanies: FieldValue.arrayUnion(companyId) });
        }
      }
    }

    res.status(200).json({ success: true, message: 'Empresa actualizada.' });
  } catch (error) {
    console.error('❌ updateAdminCompany:', error);
    res.status(500).json({ error: 'Error interno al actualizar empresa.' });
  }
};

// ─────────────────────────────────────────────
// ENDPOINT 4 — PATCH /empresaAdmin/companies/:id/status
// ─────────────────────────────────────────────
exports.toggleCompanyStatus = async (req, res) => {
  try {
    const { id: companyId } = req.params;
    const { status } = req.body;

    if (!['activo', 'suspendido', 'cancelado'].includes(status)) {
      return res.status(400).json({ error: 'Estado inválido.' });
    }

    const companyRef = db.collection('COMPANIES').doc(companyId);
    const companyDoc = await companyRef.get();
    if (!companyDoc.exists) return res.status(404).json({ error: 'Empresa no encontrada.' });

    const batch = db.batch();
    const statusMap = { activo: 'active', suspendido: 'suspended', cancelado: 'canceled' };
    batch.update(companyRef, { subscriptionStatus: statusMap[status], lastUpdate: FieldValue.serverTimestamp() });

    if (status === 'suspendido' || status === 'cancelado') {
      await pauseAllAgents(batch, companyId, `admin_${status}`);
    }

    if (status === 'activo') {
      const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
      agentsSnap.docs.forEach(doc => {
        const d = doc.data();
        if (d.pausedReason === 'admin_suspendido' || d.pausedReason === 'admin_cancelado') {
          batch.update(doc.ref, { status: 'activo', pausedReason: null });
        }
      });
    }

    await batch.commit();
    res.status(200).json({ success: true, message: `Empresa ${status}.`, status });
  } catch (error) {
    console.error('❌ toggleCompanyStatus:', error);
    res.status(500).json({ error: 'Error interno.' });
  }
};

// ─────────────────────────────────────────────
// ENDPOINT 5 — GET /empresaAdmin/planes
// ─────────────────────────────────────────────
exports.getPlans = async (req, res) => {
  try {
    const plansSnap = await db.collection('PLANS').get();
    const plans = plansSnap.docs.map(doc => {
      const d = doc.data();
      return {
        id: doc.id,
        name: d.name || 'Sin nombre',
        price: d.price || 0,
        currency: d.currency || 'USD',
        maxAgents: d.max_agents || 1,
        maxMinutes: d.max_minutes || 0,
        maxLlamadas: d.max_llamadas || 1,
        pricePerExtraMinute: d.price_per_extra_minute || 0,
        minTopupMinutes: d.min_topup_minutes || 0,
        modelType: d.model_type || 'gpt-4o-mini',
        features: d.features || [],
        isActive: d.isActive ?? true,
      };
    });
    res.status(200).json({ success: true, data: plans });
  } catch (error) {
    console.error('❌ getPlans:', error);
    res.status(500).json({ error: 'Error interno al obtener planes.' });
  }
};

// ─────────────────────────────────────────────
// ENDPOINT 6 — POST /empresaAdmin/plans
// ─────────────────────────────────────────────
exports.createPlan = async (req, res) => {
  try {
    const {
      name, price, currency = 'USD',
      maxAgents, maxMinutes, maxLlamadas = 1,
      pricePerExtraMinute = 0, minTopupMinutes = 500,
      modelType = 'gpt-4o-mini',
      features = [], isActive = true,
    } = req.body;

    if (!name || price === undefined || !maxAgents || !maxMinutes) {
      return res.status(400).json({ error: 'Faltan campos: name, price, maxAgents, maxMinutes.' });
    }

    const newPlan = {
      name,
      price: parseFloat(price),
      currency,
      max_agents: parseInt(maxAgents),
      max_minutes: parseInt(maxMinutes),
      max_llamadas: parseInt(maxLlamadas),
      price_per_extra_minute: parseFloat(pricePerExtraMinute),
      min_topup_minutes: parseInt(minTopupMinutes),
      model_type: modelType,
      features,
      isActive,
      createdAt: FieldValue.serverTimestamp(),
      lastUpdate: FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection('PLANS').add(newPlan);
    res.status(201).json({ success: true, message: 'Plan creado.', data: { id: docRef.id } });
  } catch (error) {
    console.error('❌ createPlan:', error);
    res.status(500).json({ error: 'Error interno al crear plan.' });
  }
};

// ─────────────────────────────────────────────
// ENDPOINT 7 — PUT /empresaAdmin/plans/:id
// ─────────────────────────────────────────────
exports.updatePlan = async (req, res) => {
  try {
    const { id: planId } = req.params;
    const {
      name, price, currency, maxAgents, maxMinutes,
      maxLlamadas, pricePerExtraMinute, minTopupMinutes,
      modelType, features, isActive,
    } = req.body;

    const planRef = db.collection('PLANS').doc(planId);
    const planDoc = await planRef.get();
    if (!planDoc.exists) return res.status(404).json({ error: 'Plan no encontrado.' });

    const updates = { lastUpdate: FieldValue.serverTimestamp() };
    if (name !== undefined)                updates.name = name;
    if (price !== undefined)               updates.price = parseFloat(price);
    if (currency !== undefined)            updates.currency = currency;
    if (maxAgents !== undefined)           updates.max_agents = parseInt(maxAgents);
    if (maxMinutes !== undefined)          updates.max_minutes = parseInt(maxMinutes);
    if (maxLlamadas !== undefined)         updates.max_llamadas = parseInt(maxLlamadas);
    if (pricePerExtraMinute !== undefined) updates.price_per_extra_minute = parseFloat(pricePerExtraMinute);
    if (minTopupMinutes !== undefined)     updates.min_topup_minutes = parseInt(minTopupMinutes);
    if (modelType !== undefined)           updates.model_type = modelType;
    if (features !== undefined)            updates.features = features;
    if (isActive !== undefined)            updates.isActive = isActive;

    await planRef.update(updates);
    res.status(200).json({ success: true, message: 'Plan actualizado.' });
  } catch (error) {
    console.error('❌ updatePlan:', error);
    res.status(500).json({ error: 'Error interno al actualizar plan.' });
  }
};

// ─────────────────────────────────────────────
// ENDPOINT 8 — DELETE /empresaAdmin/plans/:id
// Valida que no haya empresas activas usando ese plan
// ─────────────────────────────────────────────
exports.deletePlan = async (req, res) => {
  try {
    const { id: planId } = req.params;

    const planRef = db.collection('PLANS').doc(planId);
    const planDoc = await planRef.get();
    if (!planDoc.exists) return res.status(404).json({ error: 'Plan no encontrado.' });

    // Verificar empresas que actualmente usan este plan
    const companiesSnap = await db.collection('COMPANIES')
      .where('planId', '==', planId)
      .get();

    if (!companiesSnap.empty) {
      const names = companiesSnap.docs
        .map(doc => doc.data().commercialName || doc.data().name || doc.id)
        .join(', ');
      return res.status(409).json({
        error: `No se puede eliminar. ${companiesSnap.size} empresa(s) usan este plan actualmente.`,
        code: 'PLAN_IN_USE',
        count: companiesSnap.size,
        companies: names,
      });
    }

    await planRef.delete();
    res.status(200).json({ success: true, message: 'Plan eliminado.' });
  } catch (error) {
    console.error('❌ deletePlan:', error);
    res.status(500).json({ error: 'Error interno al eliminar plan.' });
  }
};