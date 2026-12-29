import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Layers, RotateCcw, Check, RefreshCw, Shuffle, Trash2, Sparkles, ArrowLeft, ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { listDecks, updateDeckCards, deleteDeck } from '@/services/flashcardService'
import { logSession } from '@/services/studyService'
import type { FlashcardDeck, Flashcard } from '@/types'
import { formatDate } from '@/lib/utils'

export function FlashcardsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [decks, setDecks] = useState<FlashcardDeck[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [revision, setRevision] = useState(false)

  const load = async () => {
    if (!user) return
    setLoading(true)
    try { setDecks(await listDecks(user.uid)) }
    catch (e) { showToast((e as Error).message || 'Failed to load decks.', 'error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [user?.uid])

  const deck = decks.find((d) => d.id === activeId) || null
  const cards = useMemo(() => {
    if (!deck) return []
    return revision ? deck.cards.filter((c) => c.status !== 'known') : deck.cards
  }, [deck, revision])
  const card = cards[idx]

  const open = (id: string) => { setActiveId(id); setIdx(0); setFlipped(false); setRevision(false) }
  const mark = async (status: Flashcard['status']) => {
    if (!deck || !card) return
    const updated = deck.cards.map((c) => c.id === card.id ? { ...c, status } : c)
    setDecks((prev) => prev.map((d) => d.id === deck.id ? { ...d, cards: updated } : d))
    await updateDeckCards(deck.id, updated).catch(() => showToast('Could not save card status.', 'error'))
    if (idx < cards.length - 1) { setIdx(idx + 1); setFlipped(false) }
    else showToast('Deck finished!', 'success')
  }

  const shuffleCards = () => {
    if (!deck) return
    const shuffled = [...deck.cards].sort(() => Math.random() - 0.5)
    const updated = { ...deck, cards: shuffled }
    setDecks((prev) => prev.map((d) => d.id === deck.id ? updated : d))
    setIdx(0); setFlipped(false)
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this flashcard deck?')) return
    await deleteDeck(id)
    setDecks((prev) => prev.filter((d) => d.id !== id))
    if (activeId === id) setActiveId(null)
    showToast('Deck deleted.', 'success')
  }

  if (loading) return <div className="page-container"><div className="glass-card p-8 h-96 skeleton" /></div>

  if (!deck) {
    return (
      <div className="page-container space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div><p className="text-violet-300 text-sm font-medium mb-1">Memorize faster</p><h1 className="font-[Space_Grotesk] text-3xl font-bold text-white">Flashcards</h1><p className="text-slate-400 mt-2">AI-generated decks with flip animation and revision mode.</p></div>
          <Link to="/documents"><Button><Sparkles className="w-4 h-4" /> Generate from a PDF</Button></Link>
        </div>
        {decks.length === 0 ? (
          <Card className="p-12 text-center"><Layers className="w-10 h-10 text-fuchsia-300 mx-auto mb-4" /><p className="text-white font-medium mb-1">No decks yet</p><p className="text-sm text-slate-400 mb-5">Generate flashcards from any uploaded document.</p><Link to="/documents"><Button variant="secondary">Browse documents</Button></Link></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {decks.map((d) => (
              <Card key={d.id} className="p-5 glass-hover flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-4"><div className="w-11 h-11 rounded-xl bg-fuchsia-500/10 text-fuchsia-300 flex items-center justify-center"><Layers className="w-5 h-5" /></div><button onClick={() => remove(d.id)} className="p-1.5 text-slate-500 hover:text-rose-300"><Trash2 className="w-4 h-4" /></button></div>
                <h3 className="text-white font-semibold">{d.title}</h3><p className="text-sm text-slate-400 mt-1 truncate">{d.documentTitle}</p>
                <div className="flex gap-2 mt-3 flex-wrap">{d.cards.filter(c=>c.status==='known').length > 0 && <Badge tone="green">{d.cards.filter(c=>c.status==='known').length} known</Badge>}{d.cards.filter(c=>c.status==='review').length > 0 && <Badge tone="amber">{d.cards.filter(c=>c.status==='review').length} to revise</Badge>}</div>
                <p className="text-xs text-slate-500 mt-3">{d.cards.length} cards · {formatDate(d.createdAt)}</p>
                <Button className="w-full mt-auto pt-5" onClick={() => open(d.id)}>Study deck</Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    )
  }

  const known = deck.cards.filter((c) => c.status === 'known').length
  const pct = Math.round((known / deck.cards.length) * 100)

  return (
    <div className="page-container max-w-3xl space-y-5">
      <button onClick={() => setActiveId(null)} className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft className="w-4 h-4" /> All decks</button>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="font-[Space_Grotesk] text-2xl font-bold text-white">{deck.title}</h1><p className="text-sm text-slate-400 mt-1">{deck.documentTitle}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={revision ? 'primary' : 'secondary'} onClick={() => { setRevision((v) => !v); setIdx(0); setFlipped(false) }}><RefreshCw className="w-4 h-4" /> Revision mode</Button>
          <Button size="sm" variant="ghost" onClick={shuffleCards}><Shuffle className="w-4 h-4" /> Shuffle</Button>
        </div>
      </div>

      <div className="flex items-center gap-4"><div className="flex-1 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full bg-gradient-to-r from-fuchsia-500 to-violet-400 transition-all" style={{ width: `${pct}%` }} /></div><span className="text-sm text-slate-400 whitespace-nowrap">{known}/{deck.cards.length} known</span></div>

      {cards.length === 0 ? (
        <Card className="p-10 text-center"><Check className="w-10 h-10 text-emerald-300 mx-auto mb-4" /><p className="text-white font-medium">All cards mastered!</p><p className="text-sm text-slate-400 mt-1">Turn off revision mode to review the full deck.</p><Button className="mt-5" variant="secondary" onClick={() => setRevision(false)}>Show all cards</Button></Card>
      ) : card ? (
        <>
          <AnimatePresence mode="wait">
            <motion.button key={card.id + String(flipped)} initial={{opacity:0, rotateY:-90}} animate={{opacity:1,rotateY:0}} exit={{opacity:0,rotateY:90}} transition={{duration:0.2}} onClick={() => setFlipped((f) => !f)} className="w-full min-h-[300px] p-8 rounded-2xl text-left bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 border border-violet-500/25 shadow-xl">
              <div className="flex items-center justify-between mb-5"><Badge>{revision ? 'Revision' : `Card ${idx + 1} / ${cards.length}`}</Badge><Badge tone={flipped ? 'green' : 'violet'}>{flipped ? 'Answer' : 'Question'}</Badge></div>
              <p className="text-xl md:text-2xl text-white leading-relaxed">{flipped ? card.back : card.front}</p>
            </motion.button>
          </AnimatePresence>
          <p className="text-center text-xs text-slate-500">Click the card to flip · {card.status !== 'new' && `Currently marked: ${card.status}`}</p>
          <div className="flex items-center justify-between gap-3">
            <Button variant="secondary" onClick={() => { setIdx((i) => Math.max(0, i - 1)); setFlipped(false) }} disabled={idx === 0}><ArrowLeft className="w-4 h-4" /> Previous</Button>
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => mark('review')}><RotateCcw className="w-4 h-4" /> Need revision</Button>
              <Button onClick={() => { mark('known'); if (user) logSession(user.uid, 'flashcards', 1, deck.documentId, deck.documentTitle).catch(() => {}) }}><Check className="w-4 h-4" /> I know it</Button>
            </div>
            <Button variant="secondary" onClick={() => { setIdx((i) => Math.min(cards.length - 1, i + 1)); setFlipped(false) }} disabled={idx === cards.length - 1}>Next <ArrowRight className="w-4 h-4" /></Button>
          </div>
        </>
      ) : null}
    </div>
  )
}
