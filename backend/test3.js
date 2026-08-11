require('dotenv').config();
const { db } = require('./config/firebase');

async function ver() {
    const snap = await db.collection('PHONE_NUMBERS').get();
    snap.docs.forEach(doc => {
        const d = doc.data();
        console.log(`${d.number} | providerId: ${d.providerId} | status: ${d.status} | vapiPhoneId: ${d.vapiPhoneId}`);
    });
}
ver();