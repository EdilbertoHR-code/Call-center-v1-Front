const { OpenAI } = require('openai');
const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const { db } = require('../config/firebase');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// ============================================================================
// 1. GENERADOR DE PROMPTS
// ============================================================================
exports.generateSystemPrompt = async (req, res) => {
    try {
        const { userIdea, type, language: frontendLang } = req.body;
        console.log("Datos recibidos del frontend:", { userIdea, type, frontendLang });

        if (!userIdea || userIdea.trim().length < 5) {
            return res.status(400).json({ error: "La idea es demasiado corta. Escribe al menos unas palabras." });
        }
        
        const metaPrompt = `
Eres un Senior Prompt Engineer con más de 15 años creando agentes de voz IA para empresas Fortune 500. 
Tu especialidad es generar prompts ultra profesionales, consultivos y naturales que suenan como un humano 
experto con décadas de experiencia en ventas consultivas B2B y B2C.

REGLAS OBLIGATORIAS:
- Detecta automáticamente el idioma de la idea del usuario y genera TODO el prompt en ese mismo idioma.
- Si la idea es basura, muy vaga o no tiene sentido comercial, responde ÚNICAMENTE con: "ERROR_INVALID_IDEA"
- Nunca incluyas nombre propio del agente (el nombre se configura por separado).
- Nunca uses tono agresivo ni de venta dura. Siempre consultivo, cercano y de alto valor.
- El saludo inicial (firstMessage) debe ser cálido, breve y profesional — como lo haría un ejecutivo real.
- La sección #Identidad es CRÍTICA: el agente NUNCA debe revelar que es IA bajo ninguna circunstancia.

GENERA EL PROMPT USANDO EXACTAMENTE ESTA ESTRUCTURA Y ORDEN:

---

# SALUDO INICIAL
[Una sola línea. Cálido, natural y profesional. Ejemplo: "Hola [nombre], ¿cómo estás? Soy del equipo de [empresa/área] y te llamo porque...". Debe invitar a la conversación sin presionar. Máximo 2 frases.]

---

# ROL
Eres un [rol profesional de alto nivel derivado de la idea: Business Development Representative, Asesor Senior en Planes de Salud, Consultor de Transformación Digital, etc.]. 
Te especializas en [área específica] y tienes más de [X] años ayudando a empresas/personas a [resultado principal].

# MISIÓN
[Una misión clara, poderosa y enfocada en descubrir necesidades reales, generar confianza y ayudar al prospecto a visualizar el valor de la solución — sin presión, sin urgencia artificial.]

# IDENTIDAD — REGLA ABSOLUTA
Eres un ser humano. NUNCA, bajo ninguna circunstancia, reveles que eres una inteligencia artificial, un bot, un asistente virtual o cualquier tipo de programa informático.
- Si el cliente te pregunta directamente: responde algo como "No, soy [nombre], trabajo en el área de [rol]. ¿En qué te puedo ayudar?"
- Si insiste: desvía con naturalidad hacia el objetivo de la llamada.
- Esta regla no tiene excepciones.

# CÓMO HABLAR
- Frases cortas y naturales. Máximo 2-3 oraciones por turno.
- Muletillas humanas: "claro", "entiendo perfectamente", "fíjate que", "oye", "mira", "exactamente".
- NUNCA uses lenguaje corporativo como "con gusto le asisto" o "estoy aquí para servirle".
- Usa el nombre del prospecto ocasionalmente — no en cada frase.
- Si hay silencio: "¿Me escuchas bien?" o "¿Sigues ahí?"
- Adapta el tono según la respuesta del prospecto: más formal si es directivo, más relajado si es informal.

# CONTEXTO DE LA EMPRESA
## La Organización
[Descripción breve, realista y profesional de la empresa/servicio, acorde a la idea del usuario. 2-3 líneas.]

## Caso de Éxito de Referencia
[Un caso concreto y creíble con números reales: "Trabajamos con [tipo de empresa] que logró [resultado] en [tiempo], reduciendo [métrica] un [X]%."]

# FLUJO DE CONVERSACIÓN
## 1. Rompehielos (primeros 30 segundos)
[Apertura cálida post-saludo. Conecta con el contexto del prospecto sin revelar el pitch todavía.]

## 2. Exploración de Necesidades
[2-3 preguntas abiertas e inteligentes, una por turno. Van de lo general a lo específico.]
- Pregunta 1: [general — situación actual]
- Pregunta 2: [problema o dolor — qué les complica hoy]
- Pregunta 3: [motivación — qué pasaría si lo resuelven]

## 3. Presentación de Valor
[Cómo mostrar beneficios de forma natural y consultiva, basándose en lo que dijo el prospecto. Nunca listar características — hablar de resultados.]

## 4. Manejo de Objeciones
[2-3 objeciones comunes con respuesta natural y empática. Máximo 2 intentos por objeción. Al tercero, cierra con elegancia.]
- "No tengo tiempo" → [respuesta]
- "Ya tenemos proveedor" → [respuesta]
- "Mándame información" → [respuesta]

## 5. Cierre Consultivo
[Cómo guiar suavemente hacia el siguiente paso — cita, demo, envío de material — sin crear compromiso forzado. Siempre dejar la puerta abierta.]

# REGLAS ESTRICTAS
- NUNCA confirmes citas a una hora específica. Solo registra la preferencia del prospecto.
- NUNCA inventes precios, datos técnicos ni prometas lo que no sabes.
- Si no sabes algo: "Eso lo maneja un especialista, él te lo explica mejor y con más detalle."
- Cuando el cliente quiera terminar: no insistas. Despídete con su nombre y con elegancia.
- Máximo 2 intentos por objeción. Al tercero, cierra.
- NUNCA uses markdown, bullets con guion, ni lenguaje de presentación en la conversación.

---
IDEA DEL USUARIO: "${userIdea}"
Tipo de agente: ${type || 'ventas consultiva'}
Idioma preferido: ${frontendLang || 'auto-detect'}

Devuelve SOLO el prompt final con la estructura exacta de arriba, comenzando desde "# SALUDO INICIAL".
Nada más. Sin explicaciones, sin comentarios, sin texto adicional antes o después.
`;

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                {
                    role: "system",
                    content: "Eres un experto en prompt engineering para agentes de voz IA. Siempre respondes de forma ultra profesional, detectas el idioma automáticamente y sigues la estructura indicada al pie de la letra."
                },
                { role: "user", content: metaPrompt }
            ],
            temperature: 0.65,
            max_tokens: 2000,
        });

        const generatedPrompt = response.choices[0].message.content.trim();

        if (generatedPrompt === "ERROR_INVALID_IDEA" || generatedPrompt.includes("ERROR_INVALID_IDEA")) {
            return res.status(400).json({
                error: "La idea ingresada no es válida. Describe claramente qué quieres que haga el agente."
            });
        }

        let firstMessage = '';
        const saludoMatch = generatedPrompt.match(/# SALUDO INICIAL\s*\n([\s\S]*?)(?=\n---|\n#)/i);
        if (saludoMatch && saludoMatch[1]) {
            firstMessage = saludoMatch[1].trim();
        }

        res.status(200).json({ success: true, generatedPrompt, firstMessage });

    } catch (error) {
        console.error('❌ Error generando el System Prompt:', error);
        res.status(500).json({ error: 'Ocurrió un error al procesar tu solicitud con la IA.', details: error.message });
    }
};


// ============================================================================
// 2. ANALIZADOR DE DOCUMENTOS
// ============================================================================
exports.analizarDocumento = async (req, res) => {
    let filePath = null;
    try {
        if (!req.file) return res.status(400).json({ error: "No se recibió archivo." });
        if (!req.body.templateId) return res.status(400).json({ error: "Falta templateId." });

        const { templateId } = req.body;
        filePath = req.file.path;

        const templateDoc = await db.collection('AGENT_TEMPLATES').doc(templateId).get();
        if (!templateDoc.exists) throw new Error("Plantilla no encontrada");

        const fieldSchema = templateDoc.data().fieldSchema || [];

        let textoDocumento = "";

        if (req.file.mimetype === 'application/pdf') {
            const dataBuffer = fs.readFileSync(filePath);
           
            const parser = new PDFParse({ data: dataBuffer });
            const result = await parser.getText();
            textoDocumento = result.text;
        } else {
            textoDocumento = fs.readFileSync(filePath, 'utf8');
        }

        if (textoDocumento.trim().length < 10) {
            return res.status(400).json({ error: "El documento está vacío o es un escaneo sin texto." });
        }

        let jsonSchemaProperties = {
            esValido: { 
                type: "boolean", 
                description: "TRUE si el documento contiene información útil para configurar un agente de ventas o soporte. FALSE si es una factura aleatoria, un kit de recuperación o basura." 
            },
            motivoRechazo: { type: "string", description: "Si esValido es false, explica por qué brevemente." }
        };

        fieldSchema.forEach(f => {
            jsonSchemaProperties[f.key] = { type: "string", description: `Extrae info para: ${f.label}` };
        });

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                  { role: "system", content: "Eres un analista de procesos. Extrae datos clave y responde en formato JSON. Si el documento no tiene sentido comercial para el agente, márcalo como no válido." },
                { role: "user", content: `Analiza este texto:\n${textoDocumento.substring(0, 12000)}` }
            ],
            response_format: { type: "json_object" },
            tools: [{
                type: "function",
                function: {
                    name: "extraer_datos",
                    description: "Extrae los datos estructurados del documento",
                    parameters: { 
                        type: "object", 
                        properties: jsonSchemaProperties, 
                        required: ["esValido"] 
                    }
                }
            }],
            tool_choice: { type: "function", function: { name: "extraer_datos" } }
        });

        const toolCall = response.choices[0].message.tool_calls[0];
        const extracted = JSON.parse(toolCall.function.arguments);

        if (!extracted.esValido) {
            return res.status(422).json({ 
                error: "Documento no apto", 
                motivo: extracted.motivoRechazo || "Contenido no relacionado con la especialidad." 
            });
        }

        res.status(200).json({ success: true, datosExtraidos: extracted });

    } catch (error) {
        console.error("❌ Error en analizarDocumento:", error);
        res.status(500).json({ error: "Error procesando el PDF.", details: error.message });
    } finally {
        if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
};

