require('dotenv').config();
const axios = require('axios');

/**
 * USO RECOMENDADO:
 *
 * node check-sip-link.js +525598164859 0fe4209e-3b98-42fd-b4fb-c43877fc0970
 *
 * También:
 * node check-sip-link.js --number +525598164859 --vapi-id 0fe4209e-3b98-42fd-b4fb-c43877fc0970
 * node check-sip-link.js --vapi-id 0fe4209e-3b98-42fd-b4fb-c43877fc0970
 * node check-sip-link.js --all
 */

const VAPI_BASE_URL = process.env.VAPI_API_BASE_URL || 'https://api.vapi.ai';
const TELNYX_BASE_URL = 'https://api.telnyx.com/v2';

const VAPI_PRIVATE_KEY = process.env.VAPI_PRIVATE_KEY;
const TELNYX_API_KEY = process.env.TELNYX_API_KEY;

const EXPECTED_VAPI_SIP_CREDENTIAL_ID = process.env.VAPI_SIP_CREDENTIAL_ID;
const EXPECTED_TELNYX_SIP_CONNECTION_ID = process.env.TELNYX_SIP_CONNECTION_ID;

const args = process.argv.slice(2);

function getArg(name) {
  const index = args.indexOf(name);
  if (index === -1) return null;
  return args[index + 1] || null;
}

function hasFlag(name) {
  return args.includes(name);
}

const positionalNumber = args.find((a) => a.startsWith('+') || /^\d{10,15}$/.test(a));
const positionalVapiId = args.find((a) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a)
);

const inputPhoneNumber =
  getArg('--number') ||
  getArg('-n') ||
  positionalNumber ||
  process.env.CHECK_PHONE_NUMBER ||
  null;

const inputVapiPhoneId =
  getArg('--vapi-id') ||
  getArg('--vapiPhoneId') ||
  getArg('-v') ||
  positionalVapiId ||
  process.env.CHECK_VAPI_PHONE_ID ||
  null;

const SHOULD_LIST_ALL = hasFlag('--all');

function printTitle(title) {
  console.log('\n' + '='.repeat(80));
  console.log(title);
  console.log('='.repeat(80));
}

function normalizePhone(phone) {
  if (!phone) return null;

  let raw = String(phone).trim();

  if (raw.startsWith('+')) {
    return '+' + raw.replace(/\D/g, '');
  }

  const digits = raw.replace(/\D/g, '');

  if (digits.length === 10) {
    return `+52${digits}`;
  }

  if (digits.startsWith('52')) {
    return `+${digits}`;
  }

  return `+${digits}`;
}

function last10(phone) {
  const clean = String(phone || '').replace(/\D/g, '');
  return clean.slice(-10);
}

function mask(value, visible = 4) {
  if (!value) return 'NO TIENE';
  const str = String(value);
  if (str.length <= visible) return `${str.slice(0, 1)}***`;
  return `${str.slice(0, visible)}***`;
}

function getAxiosError(error) {
  return {
    status: error.response?.status || null,
    data: error.response?.data || null,
    message: error.message,
    url: error.config?.url || null,
    method: error.config?.method || null,
  };
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestWithRetry(config, label, retries = 3) {
  let lastError;

  for (let i = 1; i <= retries; i++) {
    try {
      console.log(`🔁 ${label} intento ${i}/${retries}`);
      return await axios({
        timeout: 30000,
        ...config,
      });
    } catch (error) {
      lastError = error;

      const err = getAxiosError(error);
      console.warn(`⚠️ Falló ${label} intento ${i}/${retries}:`);
      console.warn(err);

      if (i < retries) {
        await sleep(1500);
      }
    }
  }

  throw lastError;
}

function vapiHeaders() {
  if (!VAPI_PRIVATE_KEY) {
    throw new Error('Falta VAPI_PRIVATE_KEY en tu .env');
  }

  return {
    Authorization: `Bearer ${VAPI_PRIVATE_KEY}`,
    Accept: 'application/json',
  };
}

function telnyxHeaders() {
  if (!TELNYX_API_KEY) {
    throw new Error('Falta TELNYX_API_KEY en tu .env');
  }

  return {
    Authorization: `Bearer ${TELNYX_API_KEY}`,
    Accept: 'application/json',
  };
}

async function getVapiPhoneById(vapiPhoneId) {
  const res = await requestWithRetry(
    {
      method: 'GET',
      url: `${VAPI_BASE_URL}/phone-number/${vapiPhoneId}`,
      headers: vapiHeaders(),
    },
    `Vapi GET phone-number/${vapiPhoneId}`
  );

  return res.data;
}

async function listVapiPhones() {
  const urlsToTry = [
    `${VAPI_BASE_URL}/phone-number?limit=1000&page=1`,
    `${VAPI_BASE_URL}/phone-number`,
  ];

  let lastError;

  for (const url of urlsToTry) {
    try {
      const res = await requestWithRetry(
        {
          method: 'GET',
          url,
          headers: vapiHeaders(),
        },
        `Vapi LIST ${url}`
      );

      const body = res.data;

      if (Array.isArray(body)) return body;
      if (Array.isArray(body?.data)) return body.data;
      if (Array.isArray(body?.results)) return body.results;
      if (Array.isArray(body?.items)) return body.items;

      console.warn('⚠️ Vapi respondió, pero no reconocí la forma del listado:');
      console.dir(body, { depth: 5 });

      return [];
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}

async function findVapiPhoneByNumber(phoneNumber) {
  const normalized = normalizePhone(phoneNumber);

  const phones = await listVapiPhones();

  return (
    phones.find((phone) => {
      const p1 = normalizePhone(phone.number || phone.phoneNumber);
      return p1 === normalized || last10(p1) === last10(normalized);
    }) || null
  );
}

async function getVapiCredential(credentialId) {
  if (!credentialId) return null;

  try {
    const res = await requestWithRetry(
      {
        method: 'GET',
        url: `${VAPI_BASE_URL}/credential/${credentialId}`,
        headers: vapiHeaders(),
      },
      `Vapi GET credential/${credentialId}`,
      2
    );

    return res.data;
  } catch (error) {
    console.warn('\n⚠️ No pude leer el detalle de la credential en Vapi.');
    console.warn('Pero el credentialId del número sí sirve para comparar.');
    console.warn(getAxiosError(error));
    return null;
  }
}

function detectCredentialProvider(credential) {
  if (!credential) return 'NO SE PUDO LEER';

  const name = String(credential.name || '').toLowerCase();
  const provider = String(credential.provider || '').toLowerCase();
  const gateways = Array.isArray(credential.gateways) ? credential.gateways : [];
  const gatewayText = gateways
    .map((g) => `${g.ip || ''} ${g.host || ''} ${g.address || ''}`)
    .join(' ')
    .toLowerCase();

  if (
    name.includes('zadarma') ||
    provider.includes('zadarma') ||
    gatewayText.includes('zadarma') ||
    gatewayText.includes('pbx.zadarma.com')
  ) {
    return 'ZADARMA';
  }

  if (
    name.includes('telnyx') ||
    provider.includes('telnyx') ||
    gatewayText.includes('telnyx') ||
    gatewayText.includes('sip.telnyx.com') ||
    gatewayText.includes('192.76.120.10') ||
    gatewayText.includes('64.16.250.10')
  ) {
    return 'TELNYX';
  }

  return 'DESCONOCIDO';
}

async function findTelnyxPhoneByNumber(phoneNumber) {
  if (!TELNYX_API_KEY) {
    console.log('⚠️ No tienes TELNYX_API_KEY en .env, salto revisión Telnyx.');
    return null;
  }

  const e164 = normalizePhone(phoneNumber);

  const urlsToTry = [
    `${TELNYX_BASE_URL}/phone_numbers?filter[phone_number]=${encodeURIComponent(e164)}`,
    `${TELNYX_BASE_URL}/phone_numbers?filter[phone_number]=${encodeURIComponent(e164.replace('+', ''))}`,
  ];

  for (const url of urlsToTry) {
    try {
      const res = await requestWithRetry(
        {
          method: 'GET',
          url,
          headers: telnyxHeaders(),
        },
        `Telnyx buscar número ${e164}`,
        2
      );

      const list = res.data?.data || [];

      if (list.length > 0) {
        return list[0];
      }
    } catch (error) {
      console.warn('⚠️ Error buscando en Telnyx:');
      console.warn(getAxiosError(error));
    }
  }

  return null;
}

async function getTelnyxPhoneById(phoneNumberId) {
  if (!phoneNumberId || !TELNYX_API_KEY) return null;

  try {
    const res = await requestWithRetry(
      {
        method: 'GET',
        url: `${TELNYX_BASE_URL}/phone_numbers/${phoneNumberId}`,
        headers: telnyxHeaders(),
      },
      `Telnyx GET phone_numbers/${phoneNumberId}`,
      2
    );

    return res.data?.data || null;
  } catch (error) {
    console.warn('⚠️ No pude leer detalle full de Telnyx.');
    console.warn(getAxiosError(error));
    return null;
  }
}

async function getTelnyxVoiceSettings(phoneNumberId) {
  if (!phoneNumberId || !TELNYX_API_KEY) return null;

  try {
    const res = await requestWithRetry(
      {
        method: 'GET',
        url: `${TELNYX_BASE_URL}/phone_numbers/${phoneNumberId}/voice`,
        headers: telnyxHeaders(),
      },
      `Telnyx GET phone_numbers/${phoneNumberId}/voice`,
      2
    );

    return res.data?.data || null;
  } catch (error) {
    console.warn('⚠️ No pude leer voice settings de Telnyx.');
    console.warn(getAxiosError(error));
    return null;
  }
}

function compare(label, actual, expected) {
  if (!expected) {
    console.log(`⚠️ ${label}: no tienes valor esperado en .env`);
    console.log(`   Actual: ${actual || 'NO TIENE'}`);
    return false;
  }

  if (!actual) {
    console.log(`❌ ${label}: no encontré valor actual`);
    console.log(`   Esperado: ${expected}`);
    return false;
  }

  if (String(actual) === String(expected)) {
    console.log(`✅ ${label}: COINCIDE`);
    console.log(`   Actual:   ${actual}`);
    console.log(`   Esperado: ${expected}`);
    return true;
  }

  console.log(`❌ ${label}: NO COINCIDE`);
  console.log(`   Actual:   ${actual}`);
  console.log(`   Esperado: ${expected}`);
  return false;
}

function printHelp() {
  printTitle('USO DEL SCRIPT');

  console.log(`
USO RECOMENDADO:
  node check-sip-link.js +525598164859 0fe4209e-3b98-42fd-b4fb-c43877fc0970

OTRAS FORMAS:
  node check-sip-link.js --number +525598164859 --vapi-id 0fe4209e-3b98-42fd-b4fb-c43877fc0970
  node check-sip-link.js --vapi-id 0fe4209e-3b98-42fd-b4fb-c43877fc0970
  node check-sip-link.js --all

NOTA:
  --all consulta la lista completa en Vapi. Si Vapi manda "upstream connect error",
  no es tu .env necesariamente; mejor usa el ID exacto del número.
`);
}

async function inspectOnePhone({ phoneNumber, vapiPhoneId }) {
  printTitle('CHECK SIP LINK - VAPI + TELNYX');

  const normalizedInputPhone = normalizePhone(phoneNumber);

  console.log('📞 Número enviado:', normalizedInputPhone || 'NO enviado');
  console.log('🆔 Vapi Phone ID enviado:', vapiPhoneId || 'NO enviado');
  console.log('🌎 Vapi Base URL:', VAPI_BASE_URL);

  let vapiPhone = null;

  printTitle('1) REVISANDO VAPI PHONE NUMBER');

  if (vapiPhoneId) {
    vapiPhone = await getVapiPhoneById(vapiPhoneId);
  } else if (normalizedInputPhone) {
    vapiPhone = await findVapiPhoneByNumber(normalizedInputPhone);
  } else {
    throw new Error('Necesito número o Vapi Phone ID.');
  }

  if (!vapiPhone) {
    console.log('❌ No encontré ese número en Vapi.');
    return;
  }

  const vapiNumber = normalizePhone(vapiPhone.number || vapiPhone.phoneNumber);
  const finalPhoneNumber = normalizedInputPhone || vapiNumber;
  const vapiCredentialId = vapiPhone.credentialId;

  console.log('✅ Número encontrado en Vapi:');
  console.dir(
    {
      id: vapiPhone.id,
      provider: vapiPhone.provider,
      number: vapiNumber,
      credentialId: vapiCredentialId,
      assistantId: vapiPhone.assistantId || null,
      name: vapiPhone.name || vapiPhone.label || null,
      serverUrl: vapiPhone.serverUrl || vapiPhone.server?.url || null,
    },
    { depth: 10 }
  );

  printTitle('2) REVISANDO VAPI CREDENTIAL');

  let credential = null;

  if (!vapiCredentialId) {
    console.log('❌ Este número de Vapi NO tiene credentialId.');
  } else {
    console.log('🔐 Credential ID del número:', vapiCredentialId);

    credential = await getVapiCredential(vapiCredentialId);

    if (credential) {
      const detected = detectCredentialProvider(credential);

      console.log('✅ Credential encontrada en Vapi:');
      console.dir(
        {
          id: credential.id,
          provider: credential.provider,
          name: credential.name,
          detectedProvider: detected,
          gateways: credential.gateways,
          outboundLeadingPlusEnabled: credential.outboundLeadingPlusEnabled,
          hasOutboundAuthenticationPlan: Boolean(credential.outboundAuthenticationPlan),
          outboundAuthUsername: credential.outboundAuthenticationPlan?.authUsername
            ? mask(credential.outboundAuthenticationPlan.authUsername)
            : 'NO TIENE',
          hasOutboundAuthPassword: Boolean(credential.outboundAuthenticationPlan?.authPassword),
        },
        { depth: 10 }
      );
    }
  }

  printTitle('3) REVISANDO TELNYX');

  let telnyxListItem = null;
  let telnyxPhone = null;
  let telnyxVoice = null;

  if (!finalPhoneNumber) {
    console.log('⚠️ No tengo número para buscar en Telnyx.');
  } else {
    telnyxListItem = await findTelnyxPhoneByNumber(finalPhoneNumber);

    if (!telnyxListItem) {
      console.log('❌ No encontré ese número en Telnyx.');
      console.log('Número buscado:', finalPhoneNumber);
    } else {
      console.log('✅ Número encontrado en Telnyx:');
      console.dir(
        {
          id: telnyxListItem.id,
          phone_number: telnyxListItem.phone_number,
          status: telnyxListItem.status,
          connection_id: telnyxListItem.connection_id,
          connection_name: telnyxListItem.connection_name,
        },
        { depth: 10 }
      );

      telnyxPhone = await getTelnyxPhoneById(telnyxListItem.id);
      telnyxVoice = await getTelnyxVoiceSettings(telnyxListItem.id);

      console.log('\n📦 Telnyx phone detail:');
      console.dir(
        {
          id: telnyxPhone?.id,
          phone_number: telnyxPhone?.phone_number,
          status: telnyxPhone?.status,
          connection_id: telnyxPhone?.connection_id,
          connection_name: telnyxPhone?.connection_name,
          customer_reference: telnyxPhone?.customer_reference,
        },
        { depth: 10 }
      );

      console.log('\n🎙️ Telnyx voice settings:');
      console.dir(
        {
          id: telnyxVoice?.id,
          record_type: telnyxVoice?.record_type,
          connection_id: telnyxVoice?.connection_id,
          customer_reference: telnyxVoice?.customer_reference,
          tech_prefix_enabled: telnyxVoice?.tech_prefix_enabled,
        },
        { depth: 10 }
      );
    }
  }

  printTitle('4) COMPARACIÓN CONTRA .ENV');

  const vapiCredentialOk = compare(
    'Vapi phone credentialId vs VAPI_SIP_CREDENTIAL_ID',
    vapiCredentialId,
    EXPECTED_VAPI_SIP_CREDENTIAL_ID
  );

  const telnyxConnectionId =
    telnyxVoice?.connection_id ||
    telnyxPhone?.connection_id ||
    telnyxListItem?.connection_id ||
    null;

  const telnyxConnectionOk = compare(
    'Telnyx number connection_id vs TELNYX_SIP_CONNECTION_ID',
    telnyxConnectionId,
    EXPECTED_TELNYX_SIP_CONNECTION_ID
  );

  printTitle('5) DIAGNÓSTICO FINAL');

  const detectedCredentialProvider = detectCredentialProvider(credential);

  console.log('📞 Número revisado:', finalPhoneNumber || 'NO DETECTADO');
  console.log('📦 Provider del phone number en Vapi:', vapiPhone.provider);
  console.log('🔐 Credential detectada como:', detectedCredentialProvider);

  if (detectedCredentialProvider === 'ZADARMA') {
    console.log('\n🟡 Este número en Vapi está saliendo por ZADARMA.');
    console.log('Si esperabas Telnyx, está cruzado: la credential del número no es Telnyx.');
  }

  if (detectedCredentialProvider === 'TELNYX') {
    console.log('\n🟢 Este número en Vapi parece estar saliendo por TELNYX.');
  }

  if (!telnyxListItem) {
    console.log('\n🟡 Telnyx no encontró el número.');
    console.log('Eso normalmente significa una de estas cosas:');
    console.log('  1) El número no pertenece a esa cuenta de Telnyx.');
    console.log('  2) El número es de Zadarma u otro proveedor.');
    console.log('  3) El número está escrito diferente, pero ya se intentó en E.164.');
  }

  if (vapiCredentialOk && telnyxConnectionOk) {
    console.log('\n✅ Vapi y Telnyx coinciden contra tu .env.');
    console.log('Si Vapi sigue tirando 407 Proxy Authentication Required, revisa username/password del SIP credential.');
  } else {
    if (!vapiCredentialOk) {
      console.log('\n❌ Vapi NO coincide con VAPI_SIP_CREDENTIAL_ID.');
      console.log('Tu número está asociado a otra credential en Vapi o tu .env tiene otro ID.');
    }

    if (!telnyxConnectionOk) {
      console.log('\n❌ Telnyx NO coincide con TELNYX_SIP_CONNECTION_ID o no encontró el número.');
      console.log('Si el número es Zadarma, esto es normal. Si esperabas Telnyx, está mal vinculado.');
    }
  }

  console.log('\n✅ Revisión terminada.');
}

async function inspectAllVapiPhones() {
  printTitle('LISTANDO TODOS LOS NÚMEROS DE VAPI');

  let phones = [];

  try {
    phones = await listVapiPhones();
  } catch (error) {
    console.error('\n❌ Vapi falló al listar todos los números.');
    console.error('Este fue justo tu error anterior. No significa que tu key esté mal.');
    console.error(getAxiosError(error));
    console.error('\nUsa mejor el modo seguro:');
    console.error('node check-sip-link.js +525598164859 0fe4209e-3b98-42fd-b4fb-c43877fc0970');
    return;
  }

  console.log(`✅ Números encontrados en Vapi: ${phones.length}`);

  for (const phone of phones) {
    const number = normalizePhone(phone.number || phone.phoneNumber);
    const id = phone.id;

    console.log('\n' + '-'.repeat(80));
    console.log(`📞 ${number || 'SIN NÚMERO'} | Vapi ID: ${id}`);

    try {
      await inspectOnePhone({
        phoneNumber: number,
        vapiPhoneId: id,
      });
    } catch (error) {
      console.error('❌ Error revisando este número:');
      console.error(getAxiosError(error));
    }
  }
}

async function main() {
  if (hasFlag('--help') || hasFlag('-h')) {
    printHelp();
    return;
  }

  if (SHOULD_LIST_ALL) {
    await inspectAllVapiPhones();
    return;
  }

  if (!inputPhoneNumber && !inputVapiPhoneId) {
    printHelp();
    return;
  }

  await inspectOnePhone({
    phoneNumber: inputPhoneNumber,
    vapiPhoneId: inputVapiPhoneId,
  });
}

main().catch((error) => {
  console.error('\n❌ ERROR EJECUTANDO SCRIPT');
  console.error(getAxiosError(error));
  process.exit(1);
});