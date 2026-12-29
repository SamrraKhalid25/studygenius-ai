import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquareText, Plus, Trash2, Send, Copy, Sparkles, AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { listDocuments } from '@/services/documentService'
import { listConversations, appendMessage, deleteConversation, saveConversation } from '@/services/chatService'
import { logSession } from '@/services/studyService'
import { aiApi } from '@/lib/api'
import type { ChatConversation, ChatMessage, DocumentItem } from '@/types'
import { formatRelativeTime, uid } from '@/lib/utils'

type LocalMsg = { role: 'user' | 'assistant'; content: string; fromDocument?: boolean }

export function ChatPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [docs, setDocs] = useState<DocumentItem[]>([])
  const [convs, setConvs] = useState<ChatConversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [docId, setDocId] = useState('')
  const [messages, setMessages] = useState<LocalMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!user) return
      setLoading(true)
      try {
        const [d, c] = await Promise.all([listDocuments(user.uid), listConversations(user.uid)])
        setDocs(d.filter((x) => x.extractionStatus === 'ready'))
        setConvs(c)
        if (d.length) setDocId(d[0].id)
      } catch (e) { showToast((e as Error).message || 'Failed to load chats.', 'error') }
      finally { setLoading(false) }
    }
    load()
  }, [user?.uid])

  const doc = useMemo(() => docs.find((d) => d.id === docId) || null, [docs, docId])

  const startNew = () => { setActiveId(null); setMessages([]) }
  const openConv = (c: ChatConversation) => { setActiveId(c.id); setDocId(c.documentId); setMessages(c.messages.map((m) => ({ role: m.role, content: m.content }))) }

  const persist = async (next: LocalMsg[], firstQuestion: string) => {
    if (!user || !doc) return
    const msgs: ChatMessage[] = next.map((m, i) => ({ id: uid(), role: m.role, content: m.content, createdAt: Date.now() + i }))
    if (activeId) {
      await appendMessage(activeId, msgs)
    } else {
      const c = await saveConversation({ userId: user.uid, documentId: doc.id, documentTitle: doc.title, title: firstQuestion.slice(0, 50), messages: msgs, createdAt: Date.now(), updatedAt: Date.now() })
      setActiveId(c.id)
      setConvs((prev) => [c, ...prev])
    }
  }

  const send = async (question: string) => {
    if (!question.trim() || busy || !doc) return
    if (!doc.extractedText) { showToast('This document has no text to chat about.', 'error'); return }
    const nextUser = [...messages, { role: 'user' as const, content: question.trim() }]
    setMessages(nextUser); setInput(''); setBusy(true)
    try {
      const result = await aiApi.chat({ documentId: doc.id, title: doc.title, textContext: doc.extractedText, messages: nextUser.map(({ role, content }) => ({ role, content })) })
      const final = [...nextUser, { role: 'assistant' as const, content: result.reply, fromDocument: result.fromDocument }]
      setMessages(final)
      await persist(final, question.trim())
      if (user) logSession(user.uid, 'chat', 2, doc.id, doc.title).catch(() => {})
    } catch (e) {
      showToast((e as Error).message || 'Chat request failed.', 'error')
      setMessages(nextUser.slice(0, -1))
    } finally { setBusy(false) }
  }

  const clear = () => {
    if (activeId && confirm('Clear this conversation?')) {
      deleteConversation(activeId).catch(() => {})
      setConvs((prev) => prev.filter((c) => c.id !== activeId))
    }
    startNew()
    showToast('Conversation cleared.', 'info')
  }

  const copy = async (text: string) => { await navigator.clipboard.writeText(text); showToast('Copied.', 'success') }

  const suggestions = ['What is this document about?', 'List the key concepts', 'Explain the most important idea', 'What should I remember from this?']

  if (loading) return <div className="page-container"><div className="glass-card p-8 h-96 skeleton" /></div>

  return (
    <div className="page-container">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div><p className="text-violet-300 text-sm font-medium mb-1">Your AI tutor</p><h1 className="font-[Space_Grotesk] text-3xl font-bold text-white">AI Chat</h1><p className="text-slate-400 mt-2">Ask questions answered from your uploaded documents.</p></div>
        <Button onClick={startNew}><Plus className="w-4 h-4" /> New conversation</Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-6 xl:h-[calc(100vh-14rem)] min-h-[600px]">
        <Card className="p-4 flex flex-col min-h-[240px] xl:h-full">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Conversations</p>
          <div className="flex-1 space-y-2 overflow-y-auto max-h-64 xl:max-h-none">
            {convs.length === 0 && <p className="text-sm text-slate-500">No conversations yet.</p>}
            {convs.map((c) => (
              <div key={c.id} className={`group flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${activeId === c.id ? 'bg-violet-500/15 border-violet-500/25' : 'bg-white/[0.02] border-white/8 hover:bg-white/[0.06]'}`} onClick={() => openConv(c)}>
                <MessageSquareText className="w-4 h-4 text-violet-300 flex-shrink-0" />
                <div className="min-w-0 flex-1"><p className="text-sm text-slate-200 truncate">{c.title}</p><p className="text-xs text-slate-500 truncate">{c.documentTitle} · {formatRelativeTime(c.updatedAt)}</p></div>
                <button onClick={(e) => { e.stopPropagation(); deleteConversation(c.id); setConvs((prev) => prev.filter((x) => x.id !== c.id)); if (activeId === c.id) startNew() }} className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-300"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <div className="border-t border-white/8 pt-4 mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Selected document</p>
            {docs.length === 0 ? (
              <p className="text-sm text-slate-400">No processed documents. <Link to="/documents" className="text-violet-300">Upload one</Link></p>
            ) : (
              <select value={docId} onChange={(e) => { setDocId(e.target.value); startNew() }} className="input-field py-2 text-sm">
                {docs.map((d) => <option key={d.id} value={d.id} className="bg-[#111827]">{d.title}</option>)}
              </select>
            )}
          </div>
        </Card>

        <Card className="p-0 flex flex-col overflow-hidden min-h-[600px] xl:h-full">
          <div className="flex items-center justify-between gap-3 p-4 border-b border-white/8">
            <div className="min-w-0"><h2 className="font-semibold text-white truncate">{doc?.title || 'No document selected'}</h2><p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1"><Sparkles className="w-3 h-3 text-violet-300" /> Answers are prioritized from this document</p></div>
            <Button size="sm" variant="ghost" onClick={clear}>Clear</Button>
          </div>

          {!doc ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 p-6"><AlertCircle className="w-10 h-10 text-amber-300 mb-4" /><p className="text-white font-medium">Upload a PDF first</p><p className="text-sm mt-1 max-w-sm mb-5">Chat needs a document with extractable text.</p><Link to="/documents"><Button variant="secondary">Go to Documents</Button></Link></div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-300 flex items-center justify-center mb-4"><MessageSquareText className="w-7 h-7" /></div>
                    <p className="text-white font-medium mb-1">Ask anything about “{doc.title}”</p>
                    <p className="text-sm text-slate-400 mb-6 max-w-md">If the answer isn't in the document, the assistant will say so clearly.</p>
                    <div className="flex flex-wrap justify-center gap-2 max-w-lg">{suggestions.map((s) => <button key={s} onClick={() => send(s)} className="text-xs px-3 py-2 rounded-full bg-white/5 border border-white/10 text-slate-300 hover:border-violet-500/30 hover:text-white">{s}</button>)}</div>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} group`}>
                    <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 text-sm ${m.role === 'user' ? 'bg-violet-600 text-white' : 'bg-white/6 border border-white/10 text-slate-200'}`}>
                      {m.role === 'assistant' && m.fromDocument === false && <p className="text-xs text-amber-300 mb-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Not available in document</p>}
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                      {m.role === 'assistant' && <button onClick={() => copy(m.content)} className="mt-2 text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Copy className="w-3 h-3" /> Copy</button>}
                    </div>
                  </div>
                ))}
                {busy && <div className="flex justify-start"><div className="rounded-2xl bg-white/6 border border-white/10 px-4 py-3 flex gap-1.5">{[0,150,300].map(d => <span key={d} className="w-2 h-2 rounded-full bg-violet-300 animate-bounce" style={{animationDelay:`${d}ms`}} />)}</div></div>}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="p-4 border-t border-white/8 flex gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your document..." className="input-field flex-1" disabled={busy || !doc} />
                <Button type="submit" loading={busy} disabled={!input.trim()}><Send className="w-4 h-4" /> Send</Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
