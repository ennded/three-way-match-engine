const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');
const { GEMINI_API_KEY, GEMINI_MODEL } = require('../config/env');
const { getPrompt } = require('./prompts');

let client = null;
function getClient() {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  }
  return client;
}

function extractJson(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  try {
    return JSON.parse(candidate.trim());
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return null;
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

async function callGemini(filePath, mimeType, documentType) {
  const ai = getClient();
  const data = fs.readFileSync(filePath).toString('base64');
  const prompt = getPrompt(documentType);

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ text: prompt }, { inlineData: { mimeType, data } }],
    config: { responseMimeType: 'application/json' },
  });

  return extractJson(response.text);
}

module.exports = { callGemini, extractJson };
