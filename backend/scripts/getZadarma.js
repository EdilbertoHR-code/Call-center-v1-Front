const crypto = require('crypto');
const axios = require('axios');
require('dotenv').config({ path: '../.env' });

const zadarmaRequest = async (method, endpoint, params = {}) => {
    const key = process.env.ZADARMA_KEY.trim();
    const secret = process.env.ZADARMA_SECRET.trim();

    // 1. Preparar el query string
    const sortedKeys = Object.keys(params).sort();
    const paramsStr = sortedKeys.map(k => `${k}=${encodeURIComponent(params[k])}`).join('&');
    
    // 2. Generar MD5 de los parámetros (si no hay parámetros, es MD5 de string vacío)
    const md5Str = crypto.createHash('md5').update(paramsStr).digest('hex');
    
    // 3. La línea para firmar DEBE ser: endpoint + query_string + md5_hex
    const dataToSign = endpoint + paramsStr + md5Str;
    
    // 4. Firmar con HMAC-SHA1
    const hmacHex = crypto.createHmac('sha1', secret).update(dataToSign).digest('hex');
    const signature = Buffer.from(hmacHex).toString('base64');

    const authHeader = `${key}:${signature}`;
    
    let url = `https://api.zadarma.com${endpoint}`;
    if (method.toUpperCase() === 'GET' && paramsStr) {
        url += `?${paramsStr}`;
    }

    const response = await axios({
        method: method.toUpperCase(),
        url: url,
        headers: { 
            'Authorization': authHeader,
            'Accept': 'application/json'
        }
    });
    return response.data;
};

const verMisDocumentos = async () => {
    try {
        console.log("⏳ Consultando Grupos de Documentos...");
        // Intentamos el endpoint oficial con la diagonal final
        const docs = await zadarmaRequest('GET', '/v1/direct_numbers/documents_groups/');
        console.log("📂 Grupos encontrados:", JSON.stringify(docs, null, 2));
    } catch (e) {
        console.log("❌ Error con /documents_groups/:", e.response?.data || e.message);
        
        console.log("⏳ Intentando con el endpoint de 'status' de documentos...");
        try {
            // Este endpoint suele dar el ID del grupo actual aprobado
            const docsAlt = await zadarmaRequest('GET', '/v1/docs/get_groups/');
            console.log("📂 Grupos encontrados (Alt):", JSON.stringify(docsAlt, null, 2));
        } catch (eAlt) {
            console.error("❌ Fallo total:", eAlt.response?.data || eAlt.message);
        }
    }
};

verMisDocumentos();