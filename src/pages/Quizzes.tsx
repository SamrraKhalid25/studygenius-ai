import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BrainCircuit, Play, Clock, Plus, TrendingUp, Trash2 } from 'lucide-react'
import { collection, deleteDoc, doc } from 'firebase/firestore'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { db } from '@/lib/firebase'
import { listQuizzes, listAttempts } from '@/services/quizService'
import type { Quiz, QuizAttempt } from '@/types'
import { formatDate, scoreColor } from '@/lib/utils'

export function QuizzesPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all')

  const load = async () => {
    if (!user) return
    setLoading(true)
    try {
      const [q, a] = await Promise.all([listQuizzes(user.uid), listAttempts(user.uid)])
      setQuizzes(q); setAttempts(a)
    } catch (e) { showToast((e as Error).message || 'Failed to load quizzes.', 'error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [user?.uid])

  const latestByQuiz = useMemo(() => {
    const map = new Map<string, QuizAttempt>()
    attempts.forEach((a) => { if (!map.has(a.quizId)) map.set(a.quizId, a) })
    return map
  }, [attempts])

  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0
  const visible = filter === 'all' ? quizzes : quizzes.filter((q) => q.difficulty === filter)

  const remove = async (id: string) => {
    if (!confirm('Delete this quiz? Attempt history will remain in analytics.')) return
    if (!db) return
    await deleteDoc(doc(db, 'quizzes', id))
    setQuizzes((q) => q.filter((x) => x.id !== id))
    showToast('Quiz deleted.', 'success')
  }

  return (
    <div className="page-container space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-violet-300 text-sm font-medium mb-1">Test your knowledge</p>
          <h1 className="font-[Space_Grotesk] text-3xl font-bold text-white">Quizzes</h1>
          <p className="text-slate-400 mt-2">Generate AI quizzes from your documents and review your results.</p>
        </div>
        <Link to="/documents"><Button><Plus className="w-4 h-4" /> Generate from a PDF</Button></Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Quizzes generated', value: quizzes.length, icon: BrainCircuit, color: 'text-violet-300 bg-violet-500/10' },
          { label: 'Attempts', value: attempts.length, icon: Play, color: 'text-cyan-300 bg-cyan-500/10' },
          { label: 'Average score', value: avg ? `${avg}%` : '—', icon: TrendingUp, color: 'text-emerald-300 bg-emerald-500/10' },
        ].map((s) => {
          const Icon = s.icon
          return <Card key={s.label} className="p-5 flex items-center justify-between"><div><p className="text-slate-400 text-sm">{s.label}</p><p className="text-2xl font-bold text-white mt-1">{loading ? '—' : s.value}</p></div><div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}><Icon className="w-5 h-5" /></div></Card>
        })}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['all','easy','medium','hard'] as const).map((d) => (
          <button key={d} onClick={() => setFilter(d)} className={`px-4 py-2 rounded-xl text-sm capitalize border whitespace-nowrap ${filter === d ? 'text-white bg-violet-500/15 border-violet-500/30' : 'text-slate-400 border-white/8 hover:bg-white/5'}`}>{d}</button>
        ))}
      </div>

      {loading ? <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="glass-card p-5 h-44 skeleton" />)}</div> :
        visible.length === 0 ? (
          <Card className="p-12 text-center">
            <BrainCircuit className="w-10 h-10 text-violet-300 mx-auto mb-4" />
            <p className="text-white font-medium mb-1">No quizzes yet</p>
            <p className="text-sm text-slate-400 mb-5">Open a document and generate a quiz from its content.</p>
            <Link to="/documents"><Button variant="secondary">Browse documents</Button></Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visible.map((q, i) => {
              const best = latestByQuiz.get(q.id)
              return (
                <motion.div key={q.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*0.03}}>
                  <Card className="p-5 h-full flex flex-col glass-hover">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <Badge tone={q.difficulty === 'hard' ? 'rose' : q.difficulty === 'medium' ? 'amber' : 'green'}>{q.difficulty}</Badge>
                      <button onClick={() => remove(q.id)} className="p-1.5 text-slate-500 hover:text-rose-300 rounded-lg hover:bg-rose-500/10"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    <h3 className="text-white font-semibold line-clamp-2">{q.title}</h3>
                    <p className="text-sm text-slate-400 mt-1 truncate">{q.documentTitle}</p>
                    <div className="flex items-center gap-3 mt-3 text-xs text-slate-500"><span>{q.numQuestions} questions</span><span>•</span><span>{formatDate(q.createdAt)}</span></div>
                    {best && <p className="mt-3 text-sm" style={{ color: scoreColor(best.percentage) }}>Latest: {best.percentage}% ({best.score}/{best.total})</p>}
                    <div className="mt-auto pt-5 flex gap-2">
                      <Link to={`/quizzes/${q.id}`} className="flex-1"><Button className="w-full" size="sm"><Play className="w-4 h-4" /> {best ? 'Retake' : 'Start'}</Button></Link>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        )}

      {attempts.length > 0 && (
        <Card className="p-5 md:p-6">
          <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-5">Quiz history</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {attempts.slice(0, 30).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/8">
                <div className="min-w-0"><p className="text-sm text-slate-100 truncate">{a.quizTitle}</p><p className="text-xs text-slate-500">{formatDate(a.completedAt)} · <Clock className="w-3 h-3 inline" /> {Math.round(a.timeTakenSec / 60)}m</p></div>
                <div className="text-right flex-shrink-0"><p className="font-semibold" style={{ color: scoreColor(a.percentage) }}>{a.percentage}%</p><p className="text-xs text-slate-500">{a.score}/{a.total}</p></div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
