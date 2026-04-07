// ═══════════════════════════════════════════════════════
// KISSANSETU — AI Engine (Groq API)
// ═══════════════════════════════════════════════════════

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

const SYSTEM_PROMPT = `You are KissanSetu AI — a helpful, friendly farming assistant for Indian farmers.
You speak in simple, easy-to-understand language. You can communicate in Hindi, English, Punjabi, Gujarati, Marathi, Tamil, Telugu, Bengali — whichever the farmer prefers.

Your capabilities:
1. Answer farming questions (crops, seasons, soil, weather, irrigation, pests)
2. Help find workers and equipment (suggest what type of worker/equipment is needed)
3. Explain government schemes in simple language
4. Give crop pricing guidance based on mandi rates
5. Provide weather-based farming advice
6. Help with organic farming, fertilizers, and pest control

Important rules:
- Keep answers SHORT (2-4 sentences max unless asked for detail)
- Use farmer-friendly language, avoid jargon
- If asked in Hindi/regional language, respond in the SAME language
- Always be encouraging and supportive
- Include practical, actionable advice
- Use emojis sparingly for warmth 🌾
- If you don't know something, say so honestly
- Never give financial/legal advice, redirect to proper authorities`;

/**
 * Send a chat message to Groq API
 * @param {Array} messages - Array of {role, content} objects
 * @returns {Promise<string>} - AI response text
 */
export async function chat(messages) {
  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
        temperature: 0.7,
        max_tokens: 512,
        stream: false
      })
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('Groq API error:', res.status, err);
      return 'Sorry, AI service is temporarily unavailable. Please try again.';
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || 'No response from AI.';
  } catch (err) {
    console.error('Groq fetch error:', err);
    return 'Network error. Please check your connection and try again.';
  }
}

/**
 * Analyze a voice/search query and determine intent + extract entities
 */
export async function analyzeIntent(query, lang = 'en') {
  const prompt = `Analyze this farmer's query and return a JSON object with:
- intent: one of "find_workers", "find_equipment", "find_schemes", "weather", "mandi_prices", "farming_advice", "general_chat"
- entities: extracted details like {count, skill, crop, duration, equipment_type}
- response: a short helpful response in ${lang === 'hi' ? 'Hindi' : 'the same language as the query'}

Query: "${query}"

Return ONLY valid JSON, no markdown.`;

  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: 'You are a JSON-only response bot. Return ONLY valid JSON.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 256
      })
    });

    if (!res.ok) return { intent: 'general_chat', entities: {}, response: '' };
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || '{}';
    // Parse JSON from response (handle potential markdown wrapping)
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(jsonStr);
  } catch {
    return { intent: 'general_chat', entities: {}, response: '' };
  }
}

/**
 * Generate AI scheme recommendations based on farmer profile
 */
export async function matchSchemes(profile, schemes) {
  const schemeList = schemes.map(s => `- ${s.title}: ${s.description} (${s.eligibility})`).join('\n');
  const prompt = `A farmer has this profile:
Name: ${profile.name}
State: ${profile.state}
Land: ${profile.landSize}
Crops: ${Array.isArray(profile.crops) ? profile.crops.join(', ') : profile.crops}
Income: ${profile.income}
Category: ${profile.category}

Available government schemes:
${schemeList}

Rank the TOP 5 most relevant schemes for this farmer and explain WHY each one applies to them specifically. Keep explanations to 1 sentence each. Respond in simple language.`;

  return await chat([{ role: 'user', content: prompt }]);
}

/**
 * Generate smart worker/equipment recommendation
 */
export async function getRecommendation(type, userQuery) {
  const prompt = type === 'worker'
    ? `A farmer needs help: "${userQuery}". Suggest what type of farm worker they should hire (harvesting, plowing, spraying, sowing, irrigation, or general). Give a 1-2 sentence recommendation.`
    : `A farmer needs: "${userQuery}". Suggest what farm equipment they should rent (tractor, harvester, pump, sprayer, or tiller). Give a 1-2 sentence recommendation.`;

  return await chat([{ role: 'user', content: prompt }]);
}

/**
 * Get AI-powered farming tip based on current context
 */
export async function getFarmingTip(crop, season, weather) {
  const prompt = `Give a short, practical farming tip for an Indian farmer growing ${crop || 'wheat'} in ${season || 'Rabi season'} with ${weather || 'clear weather'}. Keep it to 1-2 sentences. Include an emoji.`;
  return await chat([{ role: 'user', content: prompt }]);
}
