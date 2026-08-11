const admin = require('firebase-admin');
const axios = require('axios');
const { db } = require('../config/firebase');


const validarConVapi = async (modelosDB) => {
  try {
    const vapiRes = await axios.get('https://api.vapi.ai/api-json');
    const schemas = vapiRes.data.components.schemas;

    const enumsVapi = {
      openai: schemas.CreateOpenAIModelDto.properties.model.enum,
      groq: schemas.CreateGroqModelDto.properties.model.enum,
      anthropic: schemas.CreateAnthropicModelDto.properties.model.enum,
      google: schemas.CreateGoogleModelDto.properties.model.enum
    };

    return modelosDB.map(modelo => {
      const provider = modelo.provider?.toLowerCase();
      const listaOficial = enumsVapi[provider] || [];
      const vapiName = modelo.vapiModelName;
      
      const esValido = listaOficial.includes(vapiName);

      return {
        ...modelo,
        configuracionValida: esValido,
        mensajeError: esValido ? null : `ID '${vapiName}' no reconocido por Vapi para ${provider}.`
      };
    });
  } catch (error) {
    return modelosDB;
  }
};

exports.obtenerModelos = async (req, res) => {
  try {
    const snapshot = await db.collection('ai_models').orderBy('order', 'asc').get();
    let modelos = [];
    snapshot.forEach((doc) => {
      modelos.push({ id: doc.id, ...doc.data() });
    });

    const modelosValidados = await validarConVapi(modelos);
    res.status(200).json(modelosValidados);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener modelos", error: error.message });
  }
};

exports.crearModelo = async (req, res) => {
  try {
    const { id, name, desc, speed, iconName, colorClass, order, provider, vapiModelName } = req.body;
    
    if (!id || !name || !provider || !vapiModelName) {
      return res.status(400).json({ message: "Campos técnicos (provider, vapiModelName) son obligatorios." });
    }

    const nuevoModelo = {
      id: id.trim(),
      name: name.trim(),
      provider: provider.trim().toLowerCase(),
      vapiModelName: vapiModelName.trim(),
      desc: desc?.trim() || "",
      speed: speed?.trim() || "Rápido",
      iconName: iconName?.trim() || "BrainCircuit",
      colorClass: colorClass?.trim() || "text-slate-500",
      order: Number(order) || 99,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastUpdate: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('ai_models').doc(nuevoModelo.id).set(nuevoModelo);
    res.status(201).json({ message: "Modelo creado exitosamente", modelo: nuevoModelo });
  } catch (error) {
    res.status(500).json({ message: "Error al guardar el modelo." });
  }
};

exports.editarModelo = async (req, res) => {
  try {
    const { id } = req.params;
    const incomingData = req.body;
    const docRef = db.collection('ai_models').doc(id);
    
    const updateData = {
      lastUpdate: admin.firestore.FieldValue.serverTimestamp()
    };

    const allowedFields = ['name', 'desc', 'speed', 'iconName', 'colorClass', 'order', 'provider', 'vapiModelName'];
    allowedFields.forEach(field => {
      if (incomingData[field] !== undefined) {
        updateData[field] = field === 'order' ? Number(incomingData[field]) : incomingData[field];
      }
    });

    await docRef.update(updateData);
    res.status(200).json({ message: "Modelo actualizado" });
  } catch (error) {
    res.status(500).json({ message: "Error al editar." });
  }
};



exports.eliminarModelo = async (req, res) => {
  try {
    const { id } = req.params;
    await db.collection('ai_models').doc(id).delete();
    res.status(200).json({ message: "Modelo eliminado exitosamente" });
  } catch (error) {
    res.status(500).json({ message: "Error al eliminar el modelo." });
  }
};