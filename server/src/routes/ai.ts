import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { askAI, cleanText, isAiConfigured } from '../ai.js'

export const aiRouter = Router()

function guard(_req: Request, res: Response, next: Function) {
  if (!isAiConfigured()) return res.status(503).json({ error: 'AI is not configured. Add AI_API_KEY to server/.env and restart the server.' })
  next()
}
aiRouter.use(guard)

const baseSchema = z.object({ text: z.string().min(20, 'There is not enough text in this document to generate content.'), title: z.string().optional() })

aiRouter.post('/summary', async (req, res) => {
  try {
    const body = baseSchema.extend({ type: z.enum(['short', 'detailed', 'chapter', 'concepts', 'keypoints', 'definitions']) }).parse(req.body)
    const instructions: Record<string, string> = {
      short: 'Write a concise overview summary with a title, overview, and 5 key points.',
      detailed: 'Write a thorough detailed summary broken into sections with headings.',
      chapter: 'Organize a chapter-wise / topic-wise summary with clear headings for each chapter or topic.',
      concepts: 'Identify the most important concepts and explain each briefly.',
      keypoints: 'Extract the most important key points as a list.',
      definitions: 'Extract important definitions/terms from the document.',
    }
    const result = await askAI(
      `You are an expert study assistant. Answer using ONLY the provided document text. If information is missing, say so rather than inventing. Return STRICT JSON: {"title":string,"overview"?:string,"sections"?:[{"heading":string,"content":string|string[]}],"keyPoints"?:string[],"concepts"?:[{"term":string,"explanation":string}],"definitions"?:[{"term":string,"definition":string}]}. ${instructions[body.type]}`,
      `Document: ${body.title || 'Untitled'}\n\n${cleanText(body.text)}`
    )
    res.json(result)
  } catch (e) { handleError(res, e) }
})

aiRouter.post('/quiz', async (req, res) => {
  try {
    const body = baseSchema.extend({
      difficulty: z.enum(['easy', 'medium', 'hard']),
      count: z.coerce.number().int().min(3).max(25),
    }).parse(req.body)
    const result = await askAI(
      `You are an exam question generator. Use ONLY the provided document text. Return STRICT JSON: {"title":string,"questions":[{"question":string,"options":[string,string,string,string],"answerIndex":number,"explanation":string}]}. Generate exactly ${body.count} multiple-choice questions at ${body.difficulty} difficulty. Each question must have 4 options, answerIndex 0-3, and a short explanation based on the document.`,
      `Document: ${body.title || 'Untitled'}\n\n${cleanText(body.text)}`
    )
    res.json(result)
  } catch (e) { handleError(res, e) }
})

aiRouter.post('/flashcards', async (req, res) => {
  try {
    const body = baseSchema.extend({ count: z.coerce.number().int().min(4).max(40) }).parse(req.body)
    const result = await askAI(
      `You create study flashcards. Use ONLY the provided document text. Return STRICT JSON: {"title":string,"cards":[{"front":string,"back":string}]}. Generate exactly ${body.count} concise question/answer flashcards. Front is a prompt or term, back is the answer or definition.`,
      `Document: ${body.title || 'Untitled'}\n\n${cleanText(body.text)}`
    )
    res.json(result)
  } catch (e) { handleError(res, e) }
})

aiRouter.post('/chat', async (req, res) => {
  try {
    const body = z.object({
      textContext: z.string().default(''),
      messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) })).min(1),
      title: z.string().optional(),
    }).parse(req.body)
    const history = body.messages.slice(-12).map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${m.content}`).join('\n')
    const result = await askAI(
      `You are a study tutor. Answer the student's question using ONLY the provided document context. If the answer is not present in the document, clearly say: "This information is not available in the selected document." Be clear, helpful and concise. Return STRICT JSON: {"reply":string,"fromDocument":boolean}. Set fromDocument true only when the answer came from the document. Do not invent facts.`,
      `Document: ${body.title || 'Untitled'}\n\nCONTEXT:\n${cleanText(body.textContext)}\n\nCONVERSATION:\n${history}`,
      0.2
    )
    res.json(result)
  } catch (e) { handleError(res, e) }
})

function handleError(res: Response, e: unknown) {
  if (e instanceof z.ZodError) {
    return res.status(400).json({ error: e.issues[0]?.message || 'Invalid request.' })
  }
  const msg = e instanceof Error ? e.message : 'Unexpected server error.'
  res.status(500).json({ error: msg })
}
