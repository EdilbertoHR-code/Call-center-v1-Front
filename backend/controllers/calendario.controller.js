const { google } = require('googleapis');
const { db } = require('../config/firebase'); 
const { error } = require('console');

const frontendURL = process.env.FRONTEND_URL || 'http://localhost:5173';

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);





exports.checkStatus = async (req, res) => {
    try {
        const userId = req.auth.userId;
        const userDoc = await db.collection('USERS').doc(userId).get();
        const { companyId } = userDoc.data();
        
        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const hasToken = companyDoc.data()?.googleCalendarToken ? true : false;

        res.status(200).json({ isConnected: hasToken });
    } catch (error) {
        res.status(500).json({ error: 'Error al verificar estado' });
    }
};


exports.getAuthUrl = async (req, res) => {
    try {
       
        const userId = req.auth.userId; 

        if (!userId) {
            return res.status(401).json({ error: 'Usuario no autenticado' });
        }

       
        const userDoc = await db.collection('USERS').doc(userId).get();

        if (!userDoc.exists) {
            return res.status(404).json({ error: 'No se encontró el perfil del usuario en la base de datos.' });
        }

        const userData = userDoc.data();
        const companyId = userData.companyId;
        if (!companyId) {
            return res.status(400).json({ error: 'El usuario no tiene una empresa vinculada.' });
        }

        console.log(`🔗 Generando URL de Google para la empresa: ${companyId}`);

        const url = oauth2Client.generateAuthUrl({
            access_type: 'offline', 
            prompt: 'consent',      
           scope: [
                'https://www.googleapis.com/auth/calendar',
                'https://www.googleapis.com/auth/calendar.events'
            ],
            state: companyId 
        });

        res.status(200).json({ success: true, url });

    } catch (error) {
        console.error('❌ Error al generar URL de Google:', error);
        res.status(500).json({ error: 'Error interno al procesar la vinculación.' });
    }
};



exports.oauthCallback = async (req, res) => {
    try {
      
        const { code, state } = req.query;
        const companyId = state; 

        if (!code || !companyId) {
            return res.status(400).send('Faltan datos en la respuesta de Google.');
        }

       
        const { tokens } = await oauth2Client.getToken(code);
        
      
        await db.collection('COMPANIES').doc(companyId).update({
            googleCalendarToken: tokens
        });

        console.log(`✅ Calendario conectado exitosamente para la empresa: ${companyId}`);

        res.redirect(`${frontendURL}/dashboard/agenda?calendar=success`);

    } catch (error) {
        console.error('❌ Error en el callback de Google:', error);
        res.status(500).send("Ocurrió un error al intentar vincular tu calendario.");
    }
};



exports.disconnectCalendar = async (req, res) => {
    try {
        const userId = req.auth.userId; // Obtenido de Clerk

        // Buscamos al usuario para obtener su companyId
        const userDoc = await db.collection('USERS').doc(userId).get();
        if (!userDoc.exists) return res.status(404).json({ error: 'Usuario no encontrado' });

        const { companyId } = userDoc.data();

        // Eliminamos el campo del token en el documento de la empresa
        const { FieldValue } = require('firebase-admin/firestore');
        await db.collection('COMPANIES').doc(companyId).update({
            googleCalendarToken: FieldValue.delete()
        });

        res.status(200).json({ success: true, message: 'Calendario desconectado' });
    } catch (error) {
        console.error('❌ Error al desconectar calendario:', error);
        res.status(500).json({ error: 'Error al desconectar' });
    }
};


exports.agendarCitaTool = async (req, res) => {
    try {
        const payload = req.body.message || req.body;
        const toolCall = payload.toolCalls ? payload.toolCalls[0] : payload.toolCall;
        
        if (!toolCall) return res.status(400).send('No tool call found');

        const args = typeof toolCall.function.arguments === 'string' 
            ? JSON.parse(toolCall.function.arguments) 
            : toolCall.function.arguments;
            
        const { fecha, hora, nombre_cliente, resumen_interes } = args; 
        
        const callData = payload.call || {};
        const metadata = callData.metadata || payload.assistantOverrides?.metadata || {};
        
        const companyId = metadata.companyId;
        const agentId = metadata.firebaseAgentId;
        const telefonoCliente = callData.customer?.number || metadata.contactPhone || 'No registrado';

        if (!companyId) {
            return res.json({ results: [{ toolCallId: toolCall.id, result: "Error interno: No se encontró el ID de la empresa." }] });
        }

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const tokens = companyDoc.data()?.googleCalendarToken;

        if (!tokens) {
            return res.json({ results: [{ toolCallId: toolCall.id, result: "Error: La empresa aún no ha vinculado su Google Calendar. Pide al cliente que espere a que lo configuren." }] });
        }

        let nombreAgente = "Agente IA Desconocido";
        if (agentId) {
            const agentDoc = await db.collection('AGENTS').doc(agentId).get();
            if (agentDoc.exists) {
                const data = agentDoc.data();
                const nombre = data.name || "Agente";
                const rol = data.role || "Sin rol especificado";
                nombreAgente = `${nombre} (${rol})`;
            }
        }

        oauth2Client.setCredentials(tokens);
        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

        const startDateTime = new Date(`${fecha}T${hora}:00-06:00`);
        const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); 

       
        const now = new Date();
        if (startDateTime < now) {
            console.log(`⚠️ Intento de cita inválido: ${fecha} a las ${hora} (Ya pasó)`);
            return res.json({ 
                results: [{ 
                    toolCallId: toolCall.id, 
                    result: `ERROR: No puedes agendar para el ${fecha} a las ${hora} porque ese momento ya pasó. Dile al cliente: "Disculpe, esa fecha u hora ya pasó, ¿prefiere un horario más tarde o para mañana?"` 
                }] 
            });
        }

       
        const citasPrevias = await calendar.events.list({
            calendarId: 'primary',
            q: telefonoCliente, 
            timeMin: now.toISOString(), 
            singleEvents: true
        });

        if (citasPrevias.data.items && citasPrevias.data.items.length > 0) {
            for (const eventoViejo of citasPrevias.data.items) {
                await calendar.events.delete({
                    calendarId: 'primary',
                    eventId: eventoViejo.id
                });
                console.log(`🗑️ Cita anterior eliminada para reprogramar: ${telefonoCliente}`);
            }
        }

       
        const checkConflict = await calendar.freebusy.query({
            requestBody: {
                timeMin: startDateTime.toISOString(),
                timeMax: endDateTime.toISOString(),
                timeZone: 'America/Mexico_City',
                items: [{ id: 'primary' }]
            }
        });

        const calendarios = checkConflict.data.calendars.primary;
        if (calendarios.busy && calendarios.busy.length > 0) {
            return res.json({ 
                results: [{ 
                    toolCallId: toolCall.id, 
                    result: `El horario del ${fecha} a las ${hora} está OCUPADO en el calendario. Pídele al cliente que elija otra hora u otro día.` 
                }] 
            });
        }

       
        const descripcionCita = `
🤖 Agendado por: ${nombreAgente}
👤 Cliente: ${nombre_cliente || 'No especificado'}
📞 Teléfono: ${telefonoCliente}

📝 RESUMEN DE INTERÉS:
"${resumen_interes || 'El cliente aceptó agendar la cita, pero no se extrajeron detalles.'}"

--------------------------------------------------
Cita generada automáticamente durante llamada activa.
        `.trim();

        await calendar.events.insert({
            calendarId: 'primary',
            requestBody: {
                summary: `📞 Cita: ${nombre_cliente || 'Cliente'}`,
                description: descripcionCita,
                start: { dateTime: startDateTime.toISOString(), timeZone: 'America/Mexico_City' },
                end: { dateTime: endDateTime.toISOString(), timeZone: 'America/Mexico_City' },
            }
        });

        console.log(`✅ Cita creada con éxito para la empresa ${companyId} por el agente ${nombreAgente}`);

        return res.json({ 
            results: [{ 
                toolCallId: toolCall.id, 
                result: `¡ÉXITO! La cita se guardó correctamente para el ${fecha} a las ${hora}. Confírmale esto al cliente con entusiasmo y despídete o pregúntale si necesita algo más.` 
            }] 
        });

    } catch (error) {
        console.error('❌ Error en Tool de Calendario:', error);
        return res.json({ 
            results: [{ 
                toolCallId: req.body?.message?.toolCalls?.[0]?.id, 
                result: "Ocurrió un error técnico al guardar en el calendario. Dile al cliente que un humano se comunicará para confirmar la hora exacta." 
            }] 
        });
    }
};




//OBTENER LSO EVENTOS
exports.getEventos = async (req, res) =>{
    try{
        const userId = req.auth.userId;
        const userDoc = await  db.collection('USERS').doc(userId).get();
        const {companyId} = userDoc.data();

        const companyDoc = await db.collection('COMPANIES').doc(companyId).get();
        const tokens = companyDoc.data()?.googleCalendarToken;

        if(!tokens) return res.status(404).json({error: 'Calendario no vinculado'})

        oauth2Client.setCredentials(tokens);
        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

        const response = await calendar.events.list({
            calendarId : 'primary',
            timeMin: new Date().toISOString(),
            maxResults: 50,
            singleEvents: true,
            orderBy: 'startTime',
        });

        const eventos = response.data.items.map(evento => ({
            id: evento.id,
            title: evento.summary,
            start: evento.start.dateTime || evento.start.date,
            end: evento.end.dateTime || evento.end.date,
            description: evento.description
        }));

        res.status(200).json(eventos);
   } catch (error) {
        console.error('Error al obtener eventos:', error);
        res.status(500).json({ error: 'No se pudieron cargar los eventos' });
    }
};

