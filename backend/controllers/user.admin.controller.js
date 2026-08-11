const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const { clerkClient } = require('@clerk/clerk-sdk-node');


exports.crearUsuarioStaff = async (req, res) => {
  try {
    const { name, email, password, status } = req.body;
    const role = 'atención al cliente';

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Faltan datos obligatorios (nombre, email, password).' });
    }
    
  
    const partesNombre = name.trim().split(' ');
    const firstName = partesNombre[0];
    const lastNameClerk = partesNombre.length > 1 ? partesNombre.slice(1).join(' ') : '.';
    const lastNameDB = partesNombre.length > 1 ? partesNombre.slice(1).join(' ') : '';

    console.log(`🚀 Creando empleado en Clerk: ${email}...`);

    const newUser = await clerkClient.users.createUser({
      emailAddress: [email],
      password: password,
      firstName: firstName,
      lastName: lastNameClerk, 
      publicMetadata: { rol: role }
    });

    console.log(`✅ Usuario creado en Clerk con ID: ${newUser.id}`);

    const userData = {
      clerkId: newUser.id,
      email: email,
      firstName: firstName,
      lastName: lastNameDB,
      rol: role,
      status: status || 'activo',
      assignedCompanies: [], 
      companyId: null, 
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('USERS').doc(newUser.id).set(userData);
    console.log(`💾 Empleado guardado en Firestore exitosamente.`);

    res.status(201).json({ 
        success: true, 
        message: 'Usuario creado exitosamente', 
        user: { 
            id: newUser.id, 
            name: name, 
            email: email, 
            role: role, 
            status: status || 'activo', 
            assignedCompanies: [] 
        }
    });

  } catch (error) {
    console.error('❌ Error al crear usuario staff:', error);
    if (error.errors && error.errors.length > 0) {
        return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Error interno al crear el empleado.' });
  }
};



exports.obtenerUsuariosStaff = async (req, res) => {
  try {
    console.log("📥 Obteniendo lista de empleados (Staff)...");

    const snapshot = await db.collection('USERS')
      .where('rol', '==', 'atención al cliente')
      .get();

    const staffUsers = [];

    snapshot.docs.forEach(doc => {
      const d = doc.data();
      staffUsers.push({
        id: doc.id,
        name: `${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Sin Nombre',
        email: d.email || '',
        role: d.rol || 'atención al cliente',
        status: d.status || 'activo',
        assignedCompanies: d.assignedCompanies || []
      });
    });

    console.log(`✅ Se encontraron ${staffUsers.length} empleados.`);

    res.status(200).json({
      success: true,
      data: staffUsers
    });

  } catch (error) {
    console.error('❌ Error al obtener usuarios staff:', error);
    res.status(500).json({ error: 'Error interno al obtener la lista de empleados.' });
  }
};



exports.actualizarUsuarioStaff = async (req, res) => {
  try {
    const { id } = req.params; 
    const { name, password, status, assignedCompanies } = req.body;
    const role = 'atención al cliente';

    if (!id) return res.status(400).json({ error: 'Falta el ID del usuario.' });

    const userRef = db.collection('USERS').doc(id);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({ error: 'Usuario no encontrado en la base de datos.' });
    }

    const updateDataFirestore = {};
    const updateDataClerk = {};

    if (name) {
     
      const partesNombre = name.trim().split(' ');
      const firstName = partesNombre[0];
      const lastNameClerk = partesNombre.length > 1 ? partesNombre.slice(1).join(' ') : '.';
      const lastNameDB = partesNombre.length > 1 ? partesNombre.slice(1).join(' ') : '';
      
      updateDataFirestore.firstName = firstName;
      updateDataFirestore.lastName = lastNameDB;
      
      updateDataClerk.firstName = firstName;
      updateDataClerk.lastName = lastNameClerk;
    }
    
    if (status) updateDataFirestore.status = status;

    if (assignedCompanies !== undefined) {
      updateDataFirestore.assignedCompanies = assignedCompanies;
    }
    
    if (password && password.trim() !== '') {
      updateDataClerk.password = password;
    }

    updateDataFirestore.rol = role;
    updateDataClerk.publicMetadata = { rol: role };

    console.log(`🔄 Actualizando empleado ${id}...`);

    if (Object.keys(updateDataClerk).length > 0) {
      await clerkClient.users.updateUser(id, updateDataClerk);
    }

    updateDataFirestore.lastUpdate = admin.firestore.FieldValue.serverTimestamp();
    await userRef.update(updateDataFirestore);

    console.log(`✅ Empleado ${id} actualizado con éxito.`);

    res.status(200).json({ 
        success: true, 
        message: 'Usuario actualizado correctamente' 
    });

  } catch (error) {
    console.error('❌ Error al actualizar usuario staff:', error);
    if (error.errors && error.errors.length > 0) {
        return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Error interno al actualizar el empleado.' });
  }
};



exports.obtenerTodasLasEmpresas = async (req, res) => {
  try {
    const snapshot = await db.collection('COMPANIES').get();
    const empresas = [];

    snapshot.docs.forEach(doc => {
      const d = doc.data();
      empresas.push({
        id: doc.id,
        commercialName: d.commercialName || '',
        legalName: d.legalName || '',
        status: d.subscriptionStatus || 'unknown'
      });
    });

    res.status(200).json({ success: true, data: empresas });

  } catch (error) {
    console.error('❌ Error al obtener las empresas:', error);
    res.status(500).json({ error: 'Error interno al obtener la lista de empresas.' });
  }
};



exports.eliminarUsuarioStaff = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) return res.status(400).json({ error: 'Falta el ID del usuario.' });

    console.log(`🗑️ Eliminando usuario staff con ID: ${id}...`);
    try {
      await clerkClient.users.deleteUser(id);
      console.log(`✅ Usuario ${id} borrado de Clerk.`);
    } catch (clerkErr) {
      console.warn(`⚠️ Advertencia de Clerk: ${clerkErr.message}`);
    }
    await db.collection('USERS').doc(id).delete();
    console.log(`✅ Documento del usuario ${id} borrado de Firestore.`);

    res.status(200).json({ 
        success: true, 
        message: 'Usuario eliminado exitosamente del sistema' 
    });

  } catch (error) {
    console.error('❌ Error crítico al eliminar usuario staff:', error);
    res.status(500).json({ error: 'Error interno al eliminar el empleado.' });
  }
};



exports.seleccionarEmpresaSoporte = async (req, res) => {
  try {
    const userId = req.auth.userId; 
    console.log("Datos encontrados", userId)
    const { companyId } = req.body;

    if (!companyId) return res.status(400).json({ error: "Falta la empresa." });

    // Actualizamos el perfil del empleado en Firebase con la empresa que eligió
    await db.collection('USERS').doc(userId).update({
        companyId: companyId
    });

    res.status(200).json({ success: true, message: "Empresa asignada para esta sesión." });
  } catch (error) {
    console.error("❌ Error al seleccionar empresa:", error);
    res.status(500).json({ error: "Error al cambiar de empresa." });
  }
};