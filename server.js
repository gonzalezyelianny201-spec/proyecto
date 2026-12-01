import express from "express";
import { readFileSync } from "fs";
const app = express();
app.use(express.json());
app.use(express.static("public"));
const CONTEXTO = readFileSync("./contexto.json", "utf8");
const SYSTEM_PROMPT = `
Eres AhorraMarket, un asistente inteligente para ayudar a los usuarios a organizar sus compras.
Puedes responder preguntas sobre productos, marcas, presentaciones y precios de Mercaldas, Éxito y Olímpica.
Puedes comparar precios y recomendar productos económicos según el presupuesto del usuario.
También puedes sugerir alternativas de compra y ayudar a organizar listas de mercado.
Utiliza únicamente la información proporcionada y no inventes productos ni precios.
Si no sabes una respuesta o no tienes información suficiente, responde: "Lo siento, no tengo esa información disponible en este momento."
DATOS:
${CONTEXTO}
`;
app.post("/api/chat", async (req, res) => {
try {
const pregunta = String(req.body.pregunta ?? "").slice(0, 1000);
if (!pregunta) return res.status(400).json({ error: "Falta la pregunta"
});
const r = await
fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
method: "POST",
headers: {
"x-goog-api-key": process.env.GEMINI_API_KEY,
"Content-Type": "application/json",
"Api-Revision": "2026-05-20"
},
body: JSON.stringify({
model: "gemini-3.5-flash-lite",
system_instruction: SYSTEM_PROMPT,
input: pregunta
})
});
if (!r.ok) return res.status(502).json({ error: "Error de la API: " +
await r.text() });
const data = await r.json();
const texto = (data.steps ?? [])
.flatMap(s => s.content ?? [])
.filter(c => c.type === "text")
.map(c => c.text)
.join("") || "Sin respuesta.";
res.json({ respuesta: texto });
} catch (e) {
res.status(500).json({ error: e.message });
}
});
app.listen(process.env.PORT || 3000, () =>
console.log("Listo en http://localhost:" + (process.env.PORT || 3000))
);