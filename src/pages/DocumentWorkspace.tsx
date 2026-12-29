import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, FileText, Sparkles, BrainCircuit, Layers, MessageSquareText, Loader2, AlertCircle, Trash2
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { PdfViewer } from '@/components/documents/PdfViewer'
import { SummaryView } from '@/components/ai/SummaryView'
import { aiApi } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { getDocument, getDocumentPdfBlob } from '@/services/documentService'
import { saveSummary, listSummaries } from '@/services/summaryService'
import { saveQuiz } from '@/services/quizService'
import { saveDeck } from '@/services/flashcardService'
import { saveConversation } from '@/services/chatService'
import { logSession } from '@/services/studyService'
import { formatBytes, formatDate, uid } from '@/lib/utils'
import type { DocumentItem, Summary, SummaryType } from '@/types'
import { summaryTypeLabel } from '@/services/summaryService'

type Tab = 'overview' | 'summary' | 'quiz' | 'flashcards' | 'chat'

export function DocumentWorkspacePage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { showToast } = useToast()
  const [doc, setDoc] = useState<DocumentItem | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const d = await getDocument(id)
        setDoc(d)
        setBlob(await getDocumentPdfBlob(id))
      } catch (e) {
        showToast((e as Error).message || 'Failed to load document.', 'error')
      } finally { setLoading(false) }
    }
    load()
  }, [id])

  const text = doc?.extractedText || ''
  const textReady = doc?.extractionStatus === 'ready' && text.length > 20

  const callAI = async (key: string, fn: () => Promise<unknown>, success: string) => {
    if (!textReady) { showToast('This document has no extractable text. Try a different PDF.', 'error'); return }
    setBusy(key)
    try {
      const result = await fn()
      logSession(user!.uid, key === 'summary' ? 'summary' : key === 'quiz' ? 'quiz' : key === 'flashcards' ? 'flashcards' : 'chat', 5, doc!.id, doc!.title).catch(() => {})
      showToast(success, 'success')
      return result
    } catch (e) {
      showToast((e as Error).message || 'AI request failed.', 'error')
    } finally { setBusy('') }
  }

  if (loading) return <div className="page-container"><div className="skeleton h-96 rounded-2xl" /></div>
  if (!doc) return <div className="page-container"><Card className="p-10 text-center">Document not found. <Link to="/documents" className="text-violet-300">Back to documents</Link></Card></div>

  const tabs: { key: Tab; label: string; icon: typeof Sparkles }[] = [
    { key: 'overview', label: 'Reader', icon: FileText },
    { key: 'summary', label: 'AI Summary', icon: Sparkles },
    { key: 'quiz', label: 'Quiz', icon: BrainCircuit },
    { key: 'flashcards', label: 'Flashcards', icon: Layers },
    { key: 'chat', label: 'AI Chat', icon: MessageSquareText },
  ]

  return (
    <div className="page-container space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to="/documents" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-3"><ArrowLeft className="w-4 h-4" /> Documents</Link>
          <h1 className="font-[Space_Grotesk] text-2xl md:text-3xl font-bold text-white truncate">{doc.title}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-slate-400">
            <span>{formatDate(doc.uploadedAt)}</span><span>•</span><span>{formatBytes(doc.fileSize)}</span>
            {doc.pageCount ? <><span>•</span><span>{doc.pageCount} pages</span></> : null}
            {textReady ? <Badge tone="green">Text ready for AI</Badge> : <Badge tone="rose">No extractable text</Badge>}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Trash2 className="w-3.5 h-3.5" /> Preview stored locally in this browser
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.key} onClick={() => setTab(t.key)} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap border transition-all ${tab === t.key ? 'text-white bg-violet-500/15 border-violet-500/30' : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border-white/8'}`}>
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          )
        })}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tab === 'overview' && (
          <Card className="p-3 md:p-4"><div className="h-[calc(100vh-16rem)] min-h-[500px]"><PdfViewer blob={blob} /></div></Card>
        )}

        {tab === 'summary' && <SummaryPanel doc={doc} text={text} ready={textReady} busy={busy} onBusy={setBusy} callAI={callAI} />}
        {tab === 'quiz' && <QuizPanel doc={doc} text={text} ready={textReady} busy={busy} callAI={callAI} />}
        {tab === 'flashcards' && <FlashcardsPanel doc={doc} text={text} ready={textReady} busy={busy} callAI={callAI} />}
        {tab === 'chat' && <ChatPanel doc={doc} text={text} ready={textReady} busy={busy} callAI={callAI} />}
      </motion.div>
    </div>
  )
}

type PanelProps = {
  doc: DocumentItem; text: string; ready: boolean; busy: string
  onBusy?: (s: string) => void
  callAI: (key: string, fn: () => Promise<unknown>, success: string) => Promise<unknown>
}

function NoText({ ready }: { ready: boolean }) {
  if (ready) return null
  return (
    <Card className="p-6 flex items-start gap-3 border-amber-500/20 bg-amber-500/[0.05]">
      <AlertCircle className="w-5 h-5 text-amber-300 mt-0.5 flex-shrink-0" />
      <div><p className="text-amber-200 font-medium">No usable text found in this PDF</p><p className="text-sm text-slate-400 mt-1">AI features need extractable text. This often happens with scanned/image-only PDFs. Try a text-based PDF.</p></div>
    </Card>
  )
}

function SummaryPanel({ doc, text, ready, busy, callAI }: PanelProps) {
  const [type, setType] = useState<SummaryType>('short')
  const [summary, setSummary] = useState<Summary | null>(null)
  const { user } = useAuth()

  useEffect(() => {
    if (!user) return
    listSummaries(user.uid, doc.id).then((all) => { if (all.length) setSummary(all[0]) }).catch(() => {})
  }, [doc.id, user?.uid])

  const generate = async () => {
    const result = await callAI('summary', () => aiApi.summary({ documentId: doc.id, type, text, title: doc.title }), `${summaryTypeLabel[type]} generated.`) as Awaited<ReturnType<typeof aiApi.summary>> | undefined
    if (!result || !user) return
    const saved = await saveSummary({
      userId: user.uid, documentId: doc.id, documentTitle: doc.title, type,
      content: result as Summary['content'], createdAt: Date.now(),
    })
    setSummary(saved)
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-6">
      <Card className="p-5 h-fit">
        <h3 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Generate summary</h3>
        <p className="text-sm text-slate-400 mb-4">Choose what you want to focus on.</p>
        <NoText ready={ready} />
        <div className="space-y-2 mb-5">
          {(Object.keys(summaryTypeLabel) as SummaryType[]).map((t) => (
            <button key={t} onClick={() => setType(t)} className={`w-full text-left px-3 py-2.5 rounded-xl text-sm border transition-all ${type === t ? 'text-white bg-violet-500/15 border-violet-500/30' : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border-white/8'}`}>
              {summaryTypeLabel[t]}
            </button>
          ))}
        </div>
        <Button className="w-full" loading={busy === 'summary'} onClick={generate} disabled={!ready}><Sparkles className="w-4 h-4" /> Generate</Button>
      </Card>
      <Card className="p-5 md:p-6 min-h-[400px]">
        {summary ? <SummaryView content={summary.content} /> : (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-16">
            <Sparkles className="w-10 h-10 text-violet-300 mb-4" />
            <p className="text-white font-medium">No summary yet</p>
            <p className="text-sm mt-1 max-w-sm">Choose a summary type and click Generate to create study notes from this document.</p>
          </div>
        )}
      </Card>
    </div>
  )
}

function QuizPanel({ doc, text, ready, busy, callAI }: PanelProps) {
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [count, setCount] = useState(8)
  const [questions, setQuestions] = useState<(Awaited<ReturnType<typeof aiApi.quiz>>['questions'][number] & { id: string })[] | null>(null)
  const [title, setTitle] = useState('')
  const { user } = useAuth()
  const { showToast } = useToast()

  const generate = async () => {
    const result = await callAI('quiz', () => aiApi.quiz({ documentId: doc.id, difficulty, count, text, title: doc.title }), 'Quiz generated.') as Awaited<ReturnType<typeof aiApi.quiz>> | undefined
    if (!result || !user) return
    const qs = result.questions.map((q, i) => ({ ...q, id: uid() }))
    setQuestions(qs)
    setTitle(result.title || `${doc.title} Quiz`)
    try {
      await saveQuiz({ userId: user.uid, documentId: doc.id, documentTitle: doc.title, title: result.title || `${doc.title} Quiz`, difficulty, numQuestions: qs.length, questions: qs, createdAt: Date.now() })
      showToast('Quiz saved to your library.', 'success')
    } catch (e) { showToast((e as Error).message || 'Could not save quiz.', 'error') }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-6">
      <Card className="p-5 h-fit">
        <h3 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Generate quiz</h3>
        <p className="text-sm text-slate-400 mb-4">AI will create MCQs from this document.</p>
        <NoText ready={ready} />
        <label className="block text-sm text-slate-200 mb-2">Difficulty</label>
        <div className="flex gap-2 mb-5">
          {(['easy','medium','hard'] as const).map((d) => <button key={d} onClick={() => setDifficulty(d)} className={`flex-1 py-2 rounded-lg text-sm capitalize border ${difficulty === d ? 'text-white bg-violet-500/15 border-violet-500/30' : 'text-slate-400 border-white/8 hover:bg-white/5'}`}>{d}</button>)}
        </div>
        <label className="block text-sm text-slate-200 mb-2">Questions: {count}</label>
        <input type="range" min={3} max={20} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full accent-violet-500 mb-6" />
        <Button className="w-full" loading={busy === 'quiz'} onClick={generate} disabled={!ready}><BrainCircuit className="w-4 h-4" /> Generate quiz</Button>
      </Card>
      <Card className="p-5 md:p-6 min-h-[400px]">
        {questions ? (
          <div>
            <div className="flex items-center justify-between mb-5"><h3 className="font-[Space_Grotesk] text-lg font-semibold text-white">{title}</h3><Badge>{questions.length} questions</Badge></div>
            <div className="space-y-4">
              {questions.map((q, i) => (
                <div key={q.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/8">
                  <p className="text-sm font-medium text-white mb-2">{i + 1}. {q.question}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((o, j) => <div key={j} className={`text-sm px-3 py-2 rounded-lg border ${j === q.answerIndex ? 'text-emerald-200 bg-emerald-500/10 border-emerald-500/25' : 'text-slate-400 bg-white/3 border-white/8'}`}>{String.fromCharCode(65+j)}. {o}</div>)}
                  </div>
                  <p className="text-xs text-slate-500 mt-3"><span className="text-slate-300">Explanation:</span> {q.explanation}</p>
                </div>
              ))}
            </div>
            <Link to="/quizzes" className="inline-block mt-5 text-sm text-violet-300">Go to Quizzes →</Link>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-16">
            <BrainCircuit className="w-10 h-10 text-cyan-300 mb-4" />
            <p className="text-white font-medium">No quiz generated yet</p>
            <p className="text-sm mt-1 max-w-sm">Set difficulty and question count, then generate a practice quiz.</p>
          </div>
        )}
      </Card>
    </div>
  )
}

function FlashcardsPanel({ doc, text, ready, busy, callAI }: PanelProps) {
  const [count, setCount] = useState(12)
  const [cards, setCards] = useState<Awaited<ReturnType<typeof aiApi.flashcards>>['cards'] | null>(null)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const { user } = useAuth()
  const { showToast } = useToast()

  const generate = async () => {
    const result = await callAI('flashcards', () => aiApi.flashcards({ documentId: doc.id, count, text, title: doc.title }), 'Flashcards generated.') as Awaited<ReturnType<typeof aiApi.flashcards>> | undefined
    if (!result || !user) return
    setCards(result.cards)
    setIdx(0); setFlipped(false)
    await saveDeck({ userId: user.uid, documentId: doc.id, documentTitle: doc.title, title: result.title || `${doc.title} Deck`, cards: result.cards.map((c, i) => ({ id: uid(), front: c.front, back: c.back, status: 'new' })), createdAt: Date.now(), updatedAt: Date.now() })
    showToast('Deck saved.', 'success')
  }

  const current = cards?.[idx]
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-6">
      <Card className="p-5 h-fit">
        <h3 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Generate flashcards</h3>
        <p className="text-sm text-slate-400 mb-4">Key terms and answers from this PDF.</p>
        <NoText ready={ready} />
        <label className="block text-sm text-slate-200 mb-2">Cards: {count}</label>
        <input type="range" min={4} max={30} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full accent-violet-500 mb-6" />
        <Button className="w-full" loading={busy === 'flashcards'} onClick={generate} disabled={!ready}><Layers className="w-4 h-4" /> Generate deck</Button>
      </Card>
      <Card className="p-5 md:p-6 min-h-[400px]">
        {current ? (
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-4 text-sm text-slate-400"><span>Card {idx + 1} / {cards!.length}</span><Badge>{flipped ? 'Answer' : 'Question'}</Badge></div>
            <motion.button whileHover={{ scale: 1.01 }} onClick={() => setFlipped((f) => !f)} className="w-full min-h-[260px] p-8 rounded-2xl text-left bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 border border-violet-500/25 shadow-xl">
              <AnimateFlip flipped={flipped} front={current.front} back={current.back} />
            </motion.button>
            <p className="text-center text-xs text-slate-500 mt-3">Click card to flip</p>
            <div className="flex items-center justify-center gap-3 mt-5">
              <Button variant="secondary" onClick={() => { setIdx((i) => Math.max(0, i - 1)); setFlipped(false) }} disabled={idx === 0}>Previous</Button>
              <Button onClick={() => { setIdx((i) => Math.min(cards!.length - 1, i + 1)); setFlipped(false) }} disabled={idx === cards!.length - 1}>Next</Button>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-16">
            <Layers className="w-10 h-10 text-fuchsia-300 mb-4" />
            <p className="text-white font-medium">No flashcards yet</p>
            <p className="text-sm mt-1 max-w-sm">Generate a deck, then flip through cards to review.</p>
          </div>
        )}
      </Card>
    </div>
  )
}

function AnimateFlip({ flipped, front, back }: { flipped: boolean; front: string; back: string }) {
  return (
    <motion.div key={flipped ? 'back' : 'front'} initial={{ opacity: 0, rotateY: -90 }} animate={{ opacity: 1, rotateY: 0 }} transition={{ duration: 0.25 }}>
      <p className="text-xs uppercase tracking-wider text-violet-300 mb-3">{flipped ? 'Answer' : 'Question'}</p>
      <p className="text-xl font-medium text-white leading-relaxed">{flipped ? back : front}</p>
    </motion.div>
  )
}

function ChatPanel({ doc, text, ready, busy, callAI }: PanelProps) {
  const [messages, setMessages] = useState<{ role: 'user'|'assistant'; content: string; fromDocument?: boolean }[]>([])
  const [input, setInput] = useState('')
  const { user } = useAuth()
  const { showToast } = useToast()

  const send = async (question: string) => {
    if (!question.trim() || busy === 'chat' || !ready) return
    const userMsg = { role: 'user' as const, content: question.trim() }
    const next = [...messages, userMsg]
    setMessages(next)
    setInput('')
    const result = await callAI('chat', () => aiApi.chat({ documentId: doc.id, messages: next.map(({role,content}) => ({role,content})), textContext: text, title: doc.title }), '') as Awaited<ReturnType<typeof aiApi.chat>> | undefined
    if (!result) { setMessages(next.slice(0, -1)); return }
    const final = [...next, { role: 'assistant' as const, content: result.reply, fromDocument: result.fromDocument }]
    setMessages(final)
    if (user) {
      const convId = uid()
      saveConversation({ userId: user.uid, documentId: doc.id, documentTitle: doc.title, title: question.slice(0, 50), messages: final.map((m, i) => ({ id: uid(), role: m.role, content: m.content, createdAt: Date.now() + i })), createdAt: Date.now(), updatedAt: Date.now() }).catch(() => {})
    }
  }

  return (
    <Card className="p-0 overflow-hidden flex flex-col h-[calc(100vh-16rem)] min-h-[500px]">
      <div className="p-4 border-b border-white/8 flex items-center justify-between gap-3">
        <div><h3 className="font-semibold text-white">Ask about this document</h3><p className="text-xs text-slate-400 mt-0.5">Answers prioritized from: <span className="text-violet-300">{doc.title}</span></p></div>
        <Button variant="ghost" size="sm" onClick={() => setMessages([])}>Clear</Button>
      </div>
      <NoText ready={ready} />
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <MessageSquareText className="w-10 h-10 text-emerald-300 mb-4" />
            <p className="text-white font-medium mb-2">Ask anything about this PDF</p>
            <div className="flex flex-wrap justify-center gap-2 max-w-lg mt-2">
              {['What is the main idea?', 'List the key concepts', 'Summarize the conclusion'].map((q) => (
                <button key={q} onClick={() => send(q)} className="text-xs px-3 py-2 rounded-full bg-white/5 border border-white/10 text-slate-300 hover:border-violet-500/30 hover:text-white transition-colors">{q}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${m.role === 'user' ? 'bg-violet-600 text-white' : 'bg-white/6 border border-white/10 text-slate-200'}`}>
              {m.role === 'assistant' && m.fromDocument === false && <p className="text-xs text-amber-300 mb-1">Not found in document</p>}
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}
        {busy === 'chat' && <div className="flex justify-start"><div className="rounded-2xl bg-white/6 border border-white/10 px-4 py-3"><Loader2 className="w-4 h-4 animate-spin text-violet-300" /></div></div>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="p-4 border-t border-white/8 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about this document..." className="input-field flex-1" disabled={!ready || busy === 'chat'} />
        <Button type="submit" loading={busy === 'chat'} disabled={!input.trim() || !ready}>Send</Button>
      </form>
    </Card>
  )
}
