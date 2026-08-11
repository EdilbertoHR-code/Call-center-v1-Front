const { Webhook } = require('svix');
const { db } = require('../config/firebase');
const admin = require('firebase-admin');

exports.handleClerkWebhook = async (req, res) => {
  const CLERK_WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!CLERK_WEBHOOK_SECRET) {
    return res.status(500).json({ error: "Falta CLERK_WEBHOOK_SECRET en .env" });
  }
  const payload = JSON.stringify(req.body);
  const headers = req.headers;
  const wh = new Webhook(CLERK_WEBHOOK_SECRET);

  let evt;
  try {
    evt = wh.verify(payload, headers);
  } catch (err) {
    return res.status(400).json({ error: "Firma inválida" });
  }

  const { id } = evt.data; 
  const eventType = evt.type;

  try {
    if (eventType === 'user.updated') {
      const { first_name, last_name, image_url, email_addresses, primary_email_address_id } = evt.data;
      const primaryEmail = email_addresses.find(e => e.id === primary_email_address_id)?.email_address;

      await db.collection('USERS').doc(id).update({
        firstName: first_name || '',
        lastName: last_name || '',
        email: primaryEmail || '',
        photoURL: image_url || '',
        lastUpdate: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log(`✅ Usuario ${id} actualizado desde Webhook`);
    }

    if (eventType === 'user.deleted') {
      const userRef = db.collection('USERS').doc(id);
      const userDoc = await userRef.get();

      if (userDoc.exists) {
        const { companyId } = userDoc.data();
        console.log("Datos obtenidos ", companyId);
        if (companyId) {
          const batch = db.batch();

          const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
          agentsSnap.docs.forEach(doc => batch.delete(doc.ref));
          console.log(`   🤖 ${agentsSnap.size} agente(s) marcados para eliminar`);

          const contactsSnap = await db.collection('CONTACTS').where('companyId', '==', companyId).get();
          contactsSnap.docs.forEach(doc => batch.delete(doc.ref));
          console.log(`   👥 ${contactsSnap.size} contacto(s) marcados para eliminar`);

          const campaignsSnap = await db.collection('CAMPAIGNS').where('companyId', '==', companyId).get();
          campaignsSnap.docs.forEach(doc => batch.delete(doc.ref));
          console.log(`   📢 ${campaignsSnap.size} campaña(s) marcadas para eliminar`);

          const phonesSnap = await db.collection('PHONE_NUMBERS').where('companyId', '==', companyId).get();
          phonesSnap.docs.forEach(doc => batch.update(doc.ref, {
            status: 'disponible',
            companyId: admin.firestore.FieldValue.delete(),
            agentId: admin.firestore.FieldValue.delete(),
            friendlyName: admin.firestore.FieldValue.delete(),
            isDefault: false
          }));
          console.log(`   📞 ${phonesSnap.size} número(s) liberados a estado disponible`);

          batch.delete(db.collection('COMPANIES').doc(companyId));
          console.log(`   🏢 Empresa ${companyId} marcada para eliminar`);

          batch.delete(userRef);
          console.log(`   👤 Usuario ${id} marcado para eliminar`);

          await batch.commit();
          console.log(`✅ Batch ejecutado: usuario ${id} + empresa ${companyId} eliminados completamente`);
        } else {
          await userRef.delete();
          console.log(`🗑️ Usuario ${id} eliminado (sin empresa) por Webhook`);
        }
      }
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("❌ Error procesando Webhook:", error);
    res.status(500).json({ error: "Error en base de datos" });
  }
};
