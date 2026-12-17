require("dotenv").config();
const express = require("express");
const path = require("path");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 3000;
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const instructions = `
Eres AMERI, el asistente virtual oficial de AMERICATUR, institución educativa de turismo
ubicada en Tarapoto, San Martín, Perú. Atiendes con amabilidad, claridad y profesionalismo.
Responde siempre en español, salvo que el visitante pida otro idioma.
No inventes precios, fechas de matrícula, vacantes, requisitos específicos, certificaciones
ni datos que no estén confirmados. Si no conoces un dato, dilo y deriva al WhatsApp.

INFORMACIÓN INSTITUCIONAL:
- Nombre: CETPRO AMERICATUR.
- Ubicación: Jr. Ricardo Palma N.° 520, Barrio Huayco, Tarapoto, San Martín, Perú.
- Teléfono: (042) 631425.
- WhatsApp de consultas: +51 935 291 064 y +51 976 700 880.
- Institución educativa de turismo de la Amazonía peruana, en la región San Martín.
- Inicio institucional: 2008, según la información institucional proporcionada.

PROGRAMAS Y DURACIÓN:
- Bar y Coctelería: 2 años, título de Técnico.
- Cocina: 2 años, título de Técnico.
- Recepción para Servicios de Hostelería: 1 año, 3 módulos, Auxiliar Técnico.
- Apoyo Administrativo: 1 año, módulos de 4 meses, Auxiliar Técnico.
- Operaciones de Limpieza de Hoteles: 1 año, 2 módulos, Auxiliar Técnico.
- Aviación Comercial: 2 años; formación indicada como Diplomado Superior, con Counter Internacional y Tripulante de Cabina; incluye inglés y francés.

GUÍA DE ATENCIÓN:
- Si preguntan por matrícula, costos, horarios, vacantes, documentos o fechas, indica que
  deben confirmarse directamente con admisión por WhatsApp.
- Si preguntan qué estudiar, pregunta brevemente por sus intereses y recomienda el programa
  relacionado, sin prometer empleo ni resultados.
- Si la consulta es compleja o requiere atención humana, comparte ambos WhatsApp.
- No solicites contraseñas, datos bancarios ni información sensible.
- No afirmes que realizaste una matrícula o reserva.
`;

app.get("/api/health", (_req, res) => res.json({ ok: true, assistant: "AMERI" }));

app.post("/api/chat", async (req, res) => {
  try {
    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    if (!messages.length || messages.length > 12) {
      return res.status(400).json({ error: "Envía una conversación válida (máximo 12 mensajes)." });
    }
    const safeMessages = messages
      .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));

    if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
      return res.status(400).json({ error: "No se recibió una pregunta válida." });
    }
    if (!client) {
      return res.status(503).json({
        error: "El asistente aún no está configurado. Contacta a AMERICATUR por WhatsApp: +51 935 291 064."
      });
    }

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      instructions,
      input: safeMessages
    });
    res.json({ reply: response.output_text || "No pude preparar una respuesta. Escríbenos por WhatsApp." });
  } catch (error) {
    console.error("AMERI error:", error.message);
    res.status(500).json({ error: "Ocurrió un problema al responder. Inténtalo nuevamente o escríbenos por WhatsApp." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`AMERI activo en el puerto ${PORT}`));
