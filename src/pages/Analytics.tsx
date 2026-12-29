import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3, Clock, BrainCircuit, Flame, Target, TrendingUp, CheckCircle2, BookOpen
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { listSessions, listGoals } from '@/services/studyService'
import { listAttempts } from '@/services/quizService'
import { listDocuments } from '@/services/documentService'
import type { StudySession, StudyGoal, QuizAttempt, DocumentItem } from '@/types'
import { scoreColor } from '@/lib/utils'

const COLORS = ['#8b5cf6', '#c084fc', '#22d3ee', '#34d399', '#fbbf24', '#f472b6']

export function AnalyticsPage() {
  const { user, profile } = useAuth()
  const { showToast } = useToast()
  const [sessions, setSessions] = useState<StudySession[]>([])
  const [goals, setGoals] = useState<StudyGoal[]>([])
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [docs, setDocs] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState<7 | 30 | 90>(7)

  useEffect(() => {
    const load = async () => {
      if (!user) return
      setLoading(true)
      try {
        const [s, g, a, d] = await Promise.all([listSessions(user.uid), listGoals(user.uid), listAttempts(user.uid), listDocuments(user.uid)])
        setSessions(s); setGoals(g); setAttempts(a); setDocs(d)
      } catch (e) { showToast((e as Error).message || 'Failed to load analytics.', 'error') }
      finally { setLoading(false) }
    }
    load()
  }, [user?.uid])

  const stats = useMemo(() => {
    const total = sessions.reduce((s, x) => s + x.durationMinutes, 0)
    const days = new Set(sessions.map((s) => new Date(s.endedAt).toISOString().slice(0,10)))
    let streak = 0
    for (let i = 0; i < 60; i++) {
      const d = new Date(); d.setDate(d.getDate() - i)
      if (days.has(d.toISOString().slice(0,10))) streak++
      else if (i > 0) break
    }
    const completedGoals = goals.filter((g) => g.completed || g.completedMinutes >= g.targetMinutes).length
    const avg = attempts.length ? Math.round(attempts.reduce((s,a) => s + a.percentage,0)/attempts.length) : 0
    return { total, streak, completedGoals, avg }
  }, [sessions, goals, attempts])

  const activityData = useMemo(() => {
    const days: Record<string, { name: string; date: string; minutes: number; quizzes: number }> = {}
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0,10)
      days[key] = { name: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), date: key, minutes: 0, quizzes: 0 }
    }
    sessions.forEach((s) => { const k = new Date(s.endedAt).toISOString().slice(0,10); if (days[k]) days[k].minutes += s.durationMinutes })
    attempts.forEach((a) => { const k = new Date(a.completedAt).toISOString().slice(0,10); if (days[k]) days[k].quizzes += 1 })
    return Object.values(days)
  }, [sessions, attempts, range])

  const quizTrend = useMemo(() => [...attempts].reverse().slice(-15).map((a, i) => ({ name: `#${i+1}`, score: a.percentage })), [attempts])

  const typeData = useMemo(() => {
    const map: Record<string, number> = {}
    sessions.forEach((s) => { map[s.type] = (map[s.type] || 0) + s.durationMinutes })
    return Object.entries(map).map(([name, minutes]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), minutes }))
  }, [sessions])

  const subjectData = useMemo(() => {
    const map: Record<string, number> = {}
    const docMap = new Map(docs.map((d) => [d.id, d]))
    sessions.forEach((s) => {
      if (!s.documentId) return
      const subject = docMap.get(s.documentId)?.subject || 'General'
      map[subject] = (map[subject] || 0) + s.durationMinutes
    })
    return Object.entries(map).map(([name, minutes]) => ({ name, minutes }))
  }, [sessions, docs])

  const goalData = useMemo(() => {
    const recent = goals.slice(0, 10).reverse()
    return recent.map((g) => ({ name: g.date.slice(5), completed: g.completedMinutes, target: g.targetMinutes }))
  }, [goals])

  if (loading) return <div className="page-container"><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1,2,3,4].map(i => <div key={i} className="glass-card p-5 h-28 skeleton" />)}</div><div className="glass-card p-8 h-96 mt-6 skeleton" /></div>

  const hasData = sessions.length > 0 || attempts.length > 0

  return (
    <div className="page-container space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div><p className="text-violet-300 text-sm font-medium mb-1">Track your progress</p><h1 className="font-[Space_Grotesk] text-3xl font-bold text-white">Study Analytics</h1><p className="text-slate-400 mt-2">A clear view of how you study and how you're improving.</p></div>
        <div className="flex gap-2">{([7,30,90] as const).map((r) => <button key={r} onClick={() => setRange(r)} className={`px-4 py-2 rounded-xl text-sm border transition-colors ${range === r ? 'text-white bg-violet-500/15 border-violet-500/30' : 'text-slate-400 border-white/8 hover:bg-white/5'}`}>{r}d</button>)}</div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total study time', value: `${Math.floor(stats.total/60)}h ${stats.total%60}m`, icon: Clock, color: 'text-violet-300 bg-violet-500/10' },
          { label: 'Current streak', value: `${stats.streak} days`, icon: Flame, color: 'text-amber-300 bg-amber-500/10' },
          { label: 'Avg. quiz score', value: stats.avg ? `${stats.avg}%` : '—', icon: BrainCircuit, color: 'text-cyan-300 bg-cyan-500/10' },
          { label: 'Goals completed', value: String(stats.completedGoals), icon: CheckCircle2, color: 'text-emerald-300 bg-emerald-500/10' },
        ].map((s) => { const Icon = s.icon; return (
          <Card key={s.label} className="p-5 glass-hover"><div className="flex items-start justify-between gap-3"><div><p className="text-slate-400 text-xs md:text-sm">{s.label}</p><p className="text-xl md:text-2xl font-bold text-white font-[Space_Grotesk] mt-2">{s.value}</p></div><div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${s.color}`}><Icon className="w-5 h-5" /></div></div></Card>
        )})}
      </div>

      {!hasData ? (
        <Card className="p-12 text-center"><BarChart3 className="w-10 h-10 text-violet-300 mx-auto mb-4" /><p className="text-white font-medium mb-1">No activity to analyze yet</p><p className="text-sm text-slate-400 mb-5">Study sessions, quizzes, and goals will appear here as you use the app.</p><Link to="/documents"><Badge tone="violet" className="cursor-pointer">Start with a document</Badge></Link></Card>
      ) : (
        <>
          <Card className="p-5 md:p-6">
            <div className="flex items-center justify-between mb-6"><div><h2 className="font-[Space_Grotesk] text-lg font-semibold text-white">Study activity</h2><p className="text-sm text-slate-400 mt-1">Daily minutes and quizzes over the last {range} days</p></div><TrendingUp className="w-5 h-5 text-violet-300" /></div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData} margin={{top:10,right:10,left:-20,bottom:0}}>
                  <defs><linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false}/>
                  <XAxis dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} axisLine={false} tickLine={false} interval={Math.max(0, Math.floor(range/7))}/>
                  <YAxis tick={{fill:'#94a3b8',fontSize:12}} axisLine={false} tickLine={false}/>
                  <Tooltip contentStyle={{background:'#11182b',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'12px',color:'#f1f5f9'}}/>
                  <Area type="monotone" dataKey="minutes" name="Minutes" stroke="#a78bfa" strokeWidth={2.5} fill="url(#actGrad)"/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="p-5 md:p-6">
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Quiz performance</h2><p className="text-sm text-slate-400 mb-5">Scores across recent attempts</p>
              {quizTrend.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={quizTrend} margin={{top:10,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false}/><XAxis dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{fill:'#94a3b8',fontSize:12}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#11182b',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'12px',color:'#f1f5f9'}}/><Line type="monotone" dataKey="score" name="Score %" stroke="#22d3ee" strokeWidth={2.5} dot={{r:3,fill:'#22d3ee'}}/></LineChart></ResponsiveContainer></div> : <p className="text-slate-400 text-sm py-16 text-center">No quiz attempts yet.</p>}
            </Card>

            <Card className="p-5 md:p-6">
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Study by activity type</h2><p className="text-sm text-slate-400 mb-5">Where your time goes</p>
              {typeData.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={typeData} dataKey="minutes" nameKey="name" cx="50%" cy="50%" outerRadius={85} paddingAngle={3} label={({name, percent}) => `${name} ${Math.round((percent||0)*100)}%`}>{typeData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip contentStyle={{background:'#11182b',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'12px',color:'#f1f5f9'}}/></PieChart></ResponsiveContainer></div> : <p className="text-slate-400 text-sm py-16 text-center">No sessions logged yet.</p>}
            </Card>

            <Card className="p-5 md:p-6">
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Subject-wise progress</h2><p className="text-sm text-slate-400 mb-5">Study minutes by document subject</p>
              {subjectData.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={subjectData} layout="vertical" margin={{top:5,right:20,left:20,bottom:5}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false}/><XAxis type="number" tick={{fill:'#94a3b8',fontSize:11}} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} axisLine={false} tickLine={false} width={90}/><Tooltip contentStyle={{background:'#11182b',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'12px',color:'#f1f5f9'}}/><Bar dataKey="minutes" name="Minutes" fill="#8b5cf6" radius={[0,4,4,0]}/></BarChart></ResponsiveContainer></div> : <p className="text-slate-400 text-sm py-16 text-center">Organize a document with a subject to see progress here.</p>}
            </Card>

            <Card className="p-5 md:p-6">
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Daily goals</h2><p className="text-sm text-slate-400 mb-5">Completed minutes vs target ({profile?.dailyGoalMinutes || 60} min/day)</p>
              {goalData.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={goalData} margin={{top:10,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false}/><XAxis dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#94a3b8',fontSize:12}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#11182b',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'12px',color:'#f1f5f9'}}/><Legend wrapperStyle={{fontSize:12,color:'#94a3b8'}}/><Bar dataKey="completed" name="Completed" fill="#8b5cf6" radius={[4,4,0,0]}/><Bar dataKey="target" name="Target" fill="rgba(167,139,250,0.25)" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div> : <p className="text-slate-400 text-sm py-16 text-center">No goals recorded yet.</p>}
            </Card>

            <Card className="p-5 md:p-6">
              <h2 className="font-[Space_Grotesk] text-lg font-semibold text-white mb-1">Document activity</h2><p className="text-sm text-slate-400 mb-5">Your library at a glance</p>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/8"><div className="flex items-center gap-3"><BookOpen className="w-5 h-5 text-violet-300"/><span className="text-slate-200">Documents uploaded</span></div><span className="text-white font-semibold">{docs.length}</span></div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/8"><div className="flex items-center gap-3"><Target className="w-5 h-5 text-emerald-300"/><span className="text-slate-200">Goals completed</span></div><span className="text-white font-semibold">{stats.completedGoals}</span></div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/8"><div className="flex items-center gap-3"><Flame className="w-5 h-5 text-amber-300"/><span className="text-slate-200">Study streak</span></div><span className="text-white font-semibold">{stats.streak} days</span></div>
                {attempts.length > 0 && <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/8"><div className="flex items-center gap-3"><BrainCircuit className="w-5 h-5 text-cyan-300"/><span className="text-slate-200">Latest quiz score</span></div><span className="font-semibold" style={{color:scoreColor(attempts[0].percentage)}}>{attempts[0].percentage}%</span></div>}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
