const API_KEY = process.env.AI_API_KEY
const BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')
const MODEL = process.env.AI_MODEL || 'gpt-4o-mini'

export function isAiConfigured() {
  return Boolean(API_KEY)
}

function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  try { return JSON.parse(cleaned) } catch {}
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start !== -1 && end !== -1 && end > start) {
    try { return JSON.parse(cleaned.slice(start, end + 1)) } catch {}
  }
  throw new Error('The AI returned an invalid response. Please try again.')
}

export async function askAI(system: string, user: string, temperature = 0.3): Promise<unknown> {
  if (!API_KEY) throw new Error('AI is not configured on the server. Add AI_API_KEY to server/.env.')
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  })
  const data = await res.json()
  if (!res.ok) {
    const msg = data?.error?.message || `AI request failed (${res.status})`
    throw new Error(msg)
  }
  const content = data?.choices?.[0]?.message?.content
  if (!content) throw new Error('AI returned an empty response.')
  return extractJson(content)
}

export function cleanText(text: string, max = 48000): string {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, max)
}
