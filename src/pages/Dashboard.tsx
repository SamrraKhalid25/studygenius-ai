import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, Clock, BrainCircuit, Target, TrendingUp, Plus, FileText, ArrowRight, Sparkles, Flame } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useAuth } from '@/contexts/AuthContext'
import { db } from '@/lib/firebase'
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore'
import type { DocumentItem, QuizAttempt, StudySession } from '@/types'
import { formatDate, getGreeting, getTodayKey } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function DashboardPage() {
  const { user, profile } = useAuth()
  const name = profile?.name?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'Student'
  const [docs, setDocs] = useState<DocumentItem[]>([])
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [sessions, setSessions] = useState<StudySession[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!db || !user) { setLoading(false); return }
      try {
        const [dSnap, aSnap, sSnap] = await Promise.all([
          getDocs(query(collection(db, 'documents'), where('userId', '==', user.uid), orderBy('uploadedAt', 'desc'), limit(6))),
          getDocs(query(collection(db, 'quizAttempts'), where('userId', '==', user.uid), orderBy('completedAt', 'desc'), limit(20))),
          getDocs(query(collection(db, 'studySessions'), where('userId', '==', user.uid), orderBy('endedAt', 'desc'), limit(30))),
        ])
        setDocs(dSnap.docs.map((d) => ({ id: d.id, ...d.data() } as DocumentItem)))
        setAttempts(aSnap.docs.map((d) => ({ id: d.id, ...d.data() } as QuizAttempt)))
        setSessions(sSnap.docs.map((d) => ({ id: d.id, ...d.data() } as StudySession)))
      } catch (e) {
        console.error('Dashboard load error', e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  const totalMinutes = useMemo(() => sessions.reduce((s, x) => s + (x.durationMinutes || 0), 0), [sessions])
  const avgScore = useMemo(() => attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0, [attempts])
  const todayKey = getTodayKey()
  const todayMinutes = useMemo(() => sessions.filter((s) => new Date(s.endedAt).toISOString().slice(0, 10) === todayKey).reduce((s, x) => s + x.durationMinutes, 0), [sessions, todayKey])
  const goal = profile?.dailyGoalMinutes || 60
  const goalPct = Math.min(100, Math.round((todayMinutes / goal) * 100))
  const streak = useMemo(() => {
    const days = new Set(sessions.map((s) => new Date(s.endedAt).toISOString().slice(0, 10)))
    let n = 0
    for (let i = 0; i < 60; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      if (days.has(d.toISOString().slice(0, 10))) n++
      else if (i > 0) break
    }
    return n
  }, [sessions])

  const weeklyData = useMemo(() => {
    const days: { name: string; minutes: number; key: string }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      days.push({ name: d.toLocaleDateString('en-US', { weekday: 'short' }), minutes: 0, key })
    }
    sessions.forEach((s) => {
      const k = new Date(s.endedAt).toISOString().slice(0, 10)
      const day = days.find((d) => d.key === k)
      if (day) day.minutes += s.durationMinutes || 0
    })
    return days
  }, [sessions])

  const stats = [
    { label: 'Study time', value: `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`, sub: 'Total tracked', icon: Clock, color: 'from-violet-500 to-purple-600' },
    { label: 'Documents', value: String(docs.length), sub: 'Uploaded PDFs', icon: BookOpen, color: 'from-fuchsia-500 to-pink-500' },
    { label: 'Quizzes done', value: String(attempts.length), sub: 'Attempts completed', icon: BrainCircuit, color: 'from-cyan-500 to-blue-500' },
    { label: 'Avg. score', value: attempts.length ? `${avgScore}%` : '—', sub: 'Quiz performance', icon: TrendingUp, color: 'from-emerald-500 to-teal-500' },
  ]

  return (
    <div className="page-container space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-violet-300 text-sm font-medium mb-1 flex items-center gap-2"><Sparkles className="w-4 h-4" /> {getGreeting()}</p>
          <h1 className="font-[Space_Grotesk] text-3xl md:text-4xl font-bold text-white">Welcome back, {name} <span className="inline-block">👋</span></h1>
          <p className="text-slate-400 mt-2">Here's what's happening with your learning today.</p>
        </div>
        <Link to="/documents" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl btn-primary self-start">
          <Plus className="w-4 h-4" /> Upload document
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s, i) => {
          const Icon = s.icon
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="p-5 glass-hover h-full">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-slate-400 text-sm mb-1">{s.label}</p>
                    <p className="text-2xl font-bold text-white font-[Space_Grotesk]">{loading ? '—' : s.value}</p>
                    <p className="text-xs text-slate-500 mt-2">{s.sub}</p>
                  </div>
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center shadow-lg`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2 p-5 md:p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Weekly study activity</h2>
              <p className="text-sm text-slate-400 mt-1">Minutes studied over the last 7 days</p>
            </div>
            <div className="text-sm text-slate-400 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-violet-400" />Minutes</div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="violetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#11182b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#f1f5f9' }} />
                <Area type="monotone" dataKey="minutes" stroke="#a78bfa" strokeWidth={2.5} fill="url(#violetGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 md:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Daily goal</h2>
              <p className="text-sm text-slate-400 mt-1">Today's study progress</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-4">
            <div className="relative w-40 h-40">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="url(#goalGrad)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 52}`} strokeDashoffset={`${2 * Math.PI * 52 * (1 - goalPct / 100)}`} />
                <defs>
                  <linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#e879f9" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-white font-[Space_Grotesk]">{goalPct}%</span>
                <span className="text-xs text-slate-400">completed</span>
              </div>
            </div>
            <p className="text-sm text-slate-300 mt-4"><span className="text-white font-semibold">{todayMinutes}</span> / {goal} min today</p>
            <p className="text-xs text-slate-500 mt-1">{goalPct >= 100 ? 'Goal reached — great work!' : `${Math.max(0, goal - todayMinutes)} min to reach your goal`}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="rounded-xl bg-white/4 border border-white/8 p-3">
              <div className="flex items-center gap-2 text-amber-300 text-xs mb-1"><Flame className="w-3.5 h-3.5" /> Streak</div>
              <p className="text-white font-semibold">{streak} day{streak === 1 ? '' : 's'}</p>
            </div>
            <div className="rounded-xl bg-white/4 border border-white/8 p-3">
              <div className="flex items-center gap-2 text-violet-300 text-xs mb-1"><TrendingUp className="w-3.5 h-3.5" /> This week</div>
              <p className="text-white font-semibold">{weeklyData.reduce((s, d) => s + d.minutes, 0)} min</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-5 md:p-6">
        <div className="flex items-center justify-between mb-5">
          <div><h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Recent study sessions</h2><p className="text-sm text-slate-400 mt-1">Your latest learning activity</p></div>
          <Link to="/analytics" className="text-sm text-violet-300 hover:text-violet-200">View analytics →</Link>
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">No study sessions yet. Generate a summary, take a quiz, or chat with a document to log your first session.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {sessions.slice(0, 4).map((s) => (
              <div key={s.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/8">
                <div className="flex items-center justify-between gap-2 mb-2"><Badge tone={s.type === 'quiz' ? 'cyan' : s.type === 'chat' ? 'green' : 'violet'}>{s.type}</Badge><span className="text-xs text-slate-500">{formatDate(s.endedAt)}</span></div>
                <p className="text-sm text-slate-200 truncate">{s.documentTitle || 'Study session'}</p>
                <p className="text-xs text-slate-500 mt-1">{s.durationMinutes} minutes</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Recent documents</h2>
              <p className="text-sm text-slate-400 mt-1">Pick up where you left off</p>
            </div>
            <Link to="/documents" className="text-sm text-violet-300 hover:text-violet-200 inline-flex items-center gap-1">View all <ArrowRight className="w-4 h-4" /></Link>
          </div>
          {loading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-16 w-full rounded-xl" />)}</div>
          ) : docs.length === 0 ? (
            <div className="text-center py-10 px-4">
              <div className="w-14 h-14 rounded-2xl bg-violet-500/10 text-violet-300 flex items-center justify-center mx-auto mb-4"><FileText className="w-7 h-7" /></div>
              <p className="text-white font-medium mb-1">No documents yet</p>
              <p className="text-sm text-slate-400 mb-4">Upload a PDF to start generating summaries, quizzes, and flashcards.</p>
              <Link to="/documents" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-primary text-sm"><Plus className="w-4 h-4" />Upload your first PDF</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {docs.slice(0, 4).map((doc) => (
                <Link key={doc.id} to={`/documents/${doc.id}`} className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/8 transition-all group">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border border-violet-500/20 flex items-center justify-center text-violet-300 flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-100 truncate group-hover:text-white">{doc.title}</p>
                    <p className="text-xs text-slate-500">{formatDate(doc.uploadedAt)}{doc.pageCount ? ` · ${doc.pageCount} pages` : ''}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-violet-300 transition-colors" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 md:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Quick actions</h2>
              <p className="text-sm text-slate-400 mt-1">Jump into a study tool</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: 'Upload & summarize', desc: 'Turn a PDF into notes', to: '/documents', icon: FileText, color: 'text-violet-300 bg-violet-500/10 border-violet-500/20' },
              { title: 'Take a quiz', desc: 'Test what you know', to: '/quizzes', icon: BrainCircuit, color: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/20' },
              { title: 'Review flashcards', desc: 'Memorize key concepts', to: '/flashcards', icon: BookOpen, color: 'text-fuchsia-300 bg-fuchsia-500/10 border-fuchsia-500/20' },
              { title: 'Chat with AI', desc: 'Ask about your material', to: '/chat', icon: Sparkles, color: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20' },
            ].map((a) => {
              const Icon = a.icon
              return (
                <Link key={a.title} to={a.to} className="p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/8 hover:border-white/15 transition-all group">
                  <div className={`w-10 h-10 rounded-lg border flex items-center justify-center mb-3 ${a.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-white mb-0.5">{a.title}</p>
                  <p className="text-xs text-slate-400">{a.desc}</p>
                </Link>
              )
            })}
          </div>
          {attempts.length > 0 && (
            <div className="mt-5 pt-5 border-t border-white/8">
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Recent quiz</p>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-slate-200 truncate">{attempts[0].quizTitle}</p>
                  <p className="text-xs text-slate-500">{formatDate(attempts[0].completedAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-white">{attempts[0].percentage}%</p>
                  <p className="text-xs text-slate-500">{attempts[0].score}/{attempts[0].total}</p>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
