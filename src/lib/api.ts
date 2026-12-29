import { auth } from './firebase'

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''

async function getAuthHeader(): Promise<Record<string, string>> {
  const user = auth?.currentUser
  if (!user) return {}
  const token = await user.getIdToken()
  return { Authorization: `Bearer ${token}` }
}

async function postJSON<T>(path: string, body: unknown): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(await getAuthHeader()),
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = (data && (data.error || data.message)) || `Request failed (${res.status})`
    throw new Error(msg)
  }
  return data as T
}

export type SummaryResponse = {
  title: string
  overview?: string
  sections?: { heading: string; content: string | string[] }[]
  keyPoints?: string[]
  concepts?: { term: string; explanation: string }[]
  definitions?: { term: string; definition: string }[]
  raw?: string
}

export type QuizResponse = {
  title: string
  questions: {
    question: string
    options: string[]
    answerIndex: number
    explanation: string
  }[]
}

export type FlashcardsResponse = {
  title: string
  cards: { front: string; back: string }[]
}

export type ChatResponse = {
  reply: string
  fromDocument: boolean
}

export const aiApi = {
  summary(payload: { documentId: string; type: string; text: string; title?: string }) {
    return postJSON<SummaryResponse>('/api/ai/summary', payload)
  },
  quiz(payload: { documentId: string; difficulty: string; count: number; text: string; title?: string }) {
    return postJSON<QuizResponse>('/api/ai/quiz', payload)
  },
  flashcards(payload: { documentId: string; count: number; text: string; title?: string }) {
    return postJSON<FlashcardsResponse>('/api/ai/flashcards', payload)
  },
  chat(payload: {
    documentId: string
    messages: { role: 'user' | 'assistant'; content: string }[]
    textContext: string
    title?: string
  }) {
    return postJSON<ChatResponse>('/api/ai/chat', payload)
  },
}
