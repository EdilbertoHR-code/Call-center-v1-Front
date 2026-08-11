const { Webhook } = require('svix');
const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const { clerkClient } = require('@clerk/clerk-sdk-node');

exports.webhookRegistro = async (req, res) => {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) {
    return res.status(500).json({ error: 'Error de configuración de servidor' });
  }
  const headers = {
    "svix-id": req.headers["svix-id"],
    "svix-timestamp": req.headers["svix-timestamp"],
    "svix-signature": req.headers["svix-signature"],
  };

  if (!headers["svix-id"] || !headers["svix-timestamp"] || !headers["svix-signature"]) {
    return res.status(400).json({ error: 'Faltan cabeceras de seguridad Svix' });
  }

  const payload = req.body.toString('utf8');
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt;
  try {
    evt = wh.verify(payload, headers);
  } catch (err) {
    console.error('🚨 Error verificando webhook de Clerk:', err.message);
    return res.status(400).json({ error: 'Firma de webhook inválida' });
  }

  const { id, email_addresses, first_name, last_name, image_url, primary_email_address_id } = evt.data;
  const eventType = evt.type;

  try {
    if (eventType === 'user.created') {
      const correo = email_addresses?.find(e => e.id === primary_email_address_id)?.email_address || email_addresses[0]?.email_address;

      if (!correo) return res.status(400).json({ error: 'Usuario sin correo' });

      const userQuery = await db.collection('USERS').where('email', '==', correo).limit(1).get();
      if (!userQuery.empty) {
        return res.status(200).json({ success: true, message: 'Usuario ya existe' });
      }

      const nuevoUsuario = {
        clerkId: id,
        email: correo,
        firstName: first_name || '',
        lastName: last_name || '',
        photoUrl: image_url || '',
        rol: 'cliente',
        status: 'activo',
        companyId: null,
        sandboxSecondsUsed: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('USERS').doc(id).set(nuevoUsuario);

      await clerkClient.users.updateUser(id, {
        publicMetadata: { rol: 'cliente' }
      });

      console.log(`✅ Nuevo usuario creado: ${correo} (publicMetadata.rol = cliente)`);
    }
    if (eventType === 'user.updated') {
      const correo = email_addresses?.find(e => e.id === primary_email_address_id)?.email_address;

      await db.collection('USERS').doc(id).set({
        firstName: first_name || '',
        lastName: last_name || '',
        email: correo || '',
        photoUrl: image_url || '',
        lastUpdate: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true }); 

      
    }
    if (eventType === 'user.deleted') {
      const userRef = db.collection('USERS').doc(id);
      const userDoc = await userRef.get();

      if (userDoc.exists) {
        const { companyId } = userDoc.data();
        if (companyId) {
          const batch = db.batch();

          const agentsSnap = await db.collection('AGENTS').where('companyId', '==', companyId).get();
          agentsSnap.docs.forEach(doc => batch.delete(doc.ref));
        
          const contactsSnap = await db.collection('CONTACTS').where('companyId', '==', companyId).get();
          contactsSnap.docs.forEach(doc => batch.delete(doc.ref));
        

          const campaignsSnap = await db.collection('CAMPAIGNS').where('companyId', '==', companyId).get();
          campaignsSnap.docs.forEach(doc => batch.delete(doc.ref));
         

          const phonesSnap = await db.collection('PHONE_NUMBERS').where('companyId', '==', companyId).get();
          phonesSnap.docs.forEach(doc => batch.update(doc.ref, {
            status: 'disponible',
            companyId: admin.firestore.FieldValue.delete(),
            agentId: admin.firestore.FieldValue.delete(),
            friendlyName: admin.firestore.FieldValue.delete(),
            isDefault: false
          }));
          batch.delete(db.collection('COMPANIES').doc(companyId));
        
          batch.delete(userRef);
        
          await batch.commit();
          await userRef.delete();
          console.log(`🗑️ Usuario ${id} eliminado (sin empresa)`);
        }
      }
    }

    res.status(200).json({ success: true });

  } catch (error) {
    console.error(`🚨 Error en evento ${eventType}:`, error);
    return res.status(500).json({ error: 'Error procesando datos en BD' });
  }
};


exports.validarSesion = async (req, res) => {
  try {
    const userId = req.auth.userId; 
    const userDoc = await db.collection('USERS').doc(userId).get();

    const clerkUser = await clerkClient.users.getUser(userId);

    if (!userDoc.exists) {
      const correo = clerkUser.emailAddresses?.[0]?.emailAddress || '';
      const nuevoUsuario = {
        clerkId: userId,
        email: correo,
        firstName: clerkUser.firstName || '',
        lastName: clerkUser.lastName || '',
        photoUrl: clerkUser.imageUrl || '',
        rol: 'cliente',
        status: 'activo',
        companyId: null,
        sandboxSecondsUsed: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      };
      await db.collection('USERS').doc(userId).set(nuevoUsuario);

      if (clerkUser.publicMetadata?.rol !== 'cliente') {
        await clerkClient.users.updateUser(userId, {
          publicMetadata: { ...clerkUser.publicMetadata, rol: 'cliente' }
        });
      }

      return res.status(200).json({
        rol: 'cliente',
        status: 'activo',
        companyId: null
      });
    }

    const userData = userDoc.data();
    const rolFirestore = userData.rol || 'cliente';

    if (clerkUser.publicMetadata?.rol !== rolFirestore) {
      await clerkClient.users.updateUser(userId, {
        publicMetadata: { ...clerkUser.publicMetadata, rol: rolFirestore }
      });
    }

    res.status(200).json({
      rol: rolFirestore,
      status: userData.status,
      companyId: userData.companyId ,
      assignedCompanies: userData.assignedCompanies || []

    });
  } catch (error) {
    console.error('🚨 Error al validar la sesión:', error);
    res.status(500).json({ error: 'Error verificando perfil' });
  }
};


exports.getFirebaseToken = async (req, res) => {
    try {
       
        const userId = req.auth.userId; 

        if (!userId) {
            return res.status(401).json({ error: "No autenticado en Clerk" });
        }

      
        const firebaseToken = await admin.auth().createCustomToken(userId);
        
        console.log(`🔐 Token de Firebase generado para el usuario: ${userId}`);
        
        res.status(200).json({ 
            success: true, 
            token: firebaseToken 
        });
    } catch (error) {
        console.error("❌ Error generando Custom Token de Firebase:", error);
        res.status(500).json({ error: "Error interno al generar token de acceso" });
    }
};