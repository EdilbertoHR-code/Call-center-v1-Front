const admin = require('firebase-admin');
const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');


// exports.getProfile = async (req, res) => {
//   try {
//     const clerkId = req.auth.userId; 
//     const userRef = db.collection('USERS').doc(clerkId);
//     const userSnap = await userRef.get();

//     if (!userSnap.exists) {
//       return res.status(200).json({ 
//         personal: null, 
//         company: null,
//         isNewUser: true 
//       });
//     }

//     const userData = userSnap.data();
//     let companyData = null;

   
//     if (userData.companyId) {
//       const companyRef = db.collection('COMPANIES').doc(userData.companyId);
//       const companySnap = await companyRef.get();
//       if (companySnap.exists) {
//         companyData = companySnap.data();
//       }
//     }

//     res.status(200).json({
//       personal: {
//         firstName: userData.firstName,
//         lastName: userData.lastName,
//         email: userData.email,
//         photoUrl: userData.photoUrl,
//         birthDate: userData.birthDate || '',
//         gender: userData.gender || '',
//         mobilePhone: userData.mobilePhone || '',
//         personalAddress: userData.personalAddress || '',
//       },
//       company: companyData,
//       rol: userData.rol || 'cliente',
//       status: userData.status || 'activo'
//     });

//   } catch (error) {
//     console.error("Error al obtener perfil completo:", error);
//     res.status(500).json({ message: "Error al conectar con la base de datos" });
//   }
// };


exports.getProfile = async (req, res) => {
  try {
    const clerkId = req.auth.userId; 
    const userRef = db.collection('USERS').doc(clerkId);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return res.status(200).json({ 
        personal: null, 
        company: null,
        isNewUser: true 
      });
    }

    const userData = userSnap.data();
    let companyData = null;

    if (userData.companyId) {
      const companyRef = db.collection('COMPANIES').doc(userData.companyId);
      const companySnap = await companyRef.get();
      
      if (companySnap.exists) {
        companyData = companySnap.data();
    
        if (companyData.planId) {
            const planSnap = await db.collection('PLANS').doc(companyData.planId).get();
            if (planSnap.exists) {
                const planInfo = planSnap.data();
                const baseMinutes = planInfo.max_minutes || 0;
                const extraMinutes = companyData.extraMinutes || 0;
                
                companyData.planName = planInfo.name || 'Desconocido';
                companyData.creditsLimit = baseMinutes + extraMinutes;
                companyData.creditsBalance = parseFloat(((companyData.secondsUsed || 0) / 60).toFixed(1));
            }
        }
      }
    }

    res.status(200).json({
      personal: {
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        photoUrl: userData.photoUrl,
        birthDate: userData.birthDate || '',
        gender: userData.gender || '',
        mobilePhone: userData.mobilePhone || '',
        personalAddress: userData.personalAddress || '',
      },
      company: companyData,
      rol: userData.rol || 'cliente',
      status: userData.status || 'activo'
    });

  } catch (error) {
    console.error("Error al obtener perfil completo:", error);
    res.status(500).json({ message: "Error al conectar con la base de datos" });
  }
};


exports.updatePersonalData = async (req, res) => {
  try {
    const clerkId = req.auth.userId;
    const incomingData = req.body;
    const userRef = db.collection('USERS').doc(clerkId);
    
    const updateData = {
      lastUpdate: admin.firestore.FieldValue.serverTimestamp()
    };

    const allowedFields = [
      'birthDate', 
      'gender', 
      'mobilePhone', 
      'personalAddress', 
      'emailNotifications'
    ];

    allowedFields.forEach(field => {
      if (incomingData[field] !== undefined) {
        updateData[field] = incomingData[field];
      }
    });
    if (updateData.mobilePhone && updateData.mobilePhone.length !== 10) {
      return res.status(400).json({ message: "El teléfono debe tener 10 dígitos." });
    }

    if (updateData.birthDate) {
      const year = new Date(updateData.birthDate).getFullYear();
      if (year < 1924 || year > new Date().getFullYear()) {
        return res.status(400).json({ message: "Fecha de nacimiento fuera de rango lógico." });
      }
    }
    await userRef.update(updateData);

    res.status(200).json({ 
      message: "Perfil actualizado correctamente",
      updatedFields: Object.keys(updateData).filter(k => k !== 'lastUpdate')
    });

  } catch (error) {
    console.error("Error al actualizar USERS:", error);
    res.status(500).json({ message: "Error interno al guardar cambios." });
  }
};


exports.updateCompanyData = async (req, res) => {
  try {
    const clerkId = req.auth.userId;
    const { legalName, commercialName, rfc, taxAddress, fiscalRegime, industry, size } = req.body;

    const userRef = db.collection('USERS').doc(clerkId);
    const companiesCol = db.collection('COMPANIES');

    const result = await db.runTransaction(async (t) => {
      const userDoc = await t.get(userRef);
      if (!userDoc.exists) throw new Error("El registro de usuario no existe en USERS.");

      let companyId = userDoc.data().companyId;
      let isNewAssignment = false;

      if (!companyId) {
        const newCompanyRef = companiesCol.doc();
        companyId = newCompanyRef.id;
        isNewAssignment = true;
        t.update(userRef, { companyId });
      }

      const companyRef = companiesCol.doc(companyId);
      t.set(companyRef, {
        legalName: legalName?.trim() || '',
        commercialName: commercialName?.trim() || '',
        rfc: rfc?.trim() || '',
        taxAddress: taxAddress?.trim() || '',
        fiscalRegime: fiscalRegime?.trim() || '',
        industry: industry || 'Tecnología',
        size: size || '1-10',
        lastUpdate: FieldValue.serverTimestamp(),
        ...(isNewAssignment && {
          companyId,
          planId: null,
          minutesUsed: 0,
          currentAgentsCount: 0,
          sandboxSecondsCompany: 0,
          subscriptionStatus: 'trial',
          creditsBalance: 0,
          createdAt: FieldValue.serverTimestamp(),
        })
      }, { merge: true });

      return { companyId, isNewAssignment };
    });

    res.status(200).json({
      message: result.isNewAssignment ? "Empresa creada y vinculada" : "Datos fiscales actualizados",
      companyId: result.companyId
    });

  } catch (error) {
    console.error("Error en transacción de empresa:", error);
    res.status(500).json({ message: error.message || "Error al procesar los datos de la empresa" });
  }
};


exports.obtenerPerfilUsuario = async (req, res) => {
    try {
        const userId = req.auth.userId;
        const queryCompanyId = req.query.companyId;

        const userDoc = await db.collection('USERS').doc(userId).get();
        const userData = userDoc.data();
        const esSoporte = userData.rol === 'atención al cliente' || userData.rol === 'Atención al cliente';
        const targetCompanyId = (esSoporte && queryCompanyId) 
            ? queryCompanyId 
            : userData.companyId;  

        let companyData = null;
        if (targetCompanyId) {
            const companyDoc = await db.collection('COMPANIES').doc(targetCompanyId).get();
            if (companyDoc.exists) {
                companyData = { id: companyDoc.id, ...companyDoc.data() };
            }
        }

        res.status(200).json({
            success: true,
            user: userData,
            company: companyData
        });

    } catch (error) {
        console.error("Error al obtener perfil:", error);
        res.status(500).json({ error: "Error del servidor" });
    }
};
