import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, CheckCircle2, XCircle, Clock, RotateCcw, Trophy } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { getQuiz, saveAttempt } from '@/services/quizService'
import { logSession } from '@/services/studyService'
import type { Quiz, QuizAttempt } from '@/types'
import { scoreColor, uid } from '@/lib/utils'

export function QuizPlayPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { showToast } = useToast()
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(true)
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [timerOn, setTimerOn] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)

  useEffect(() => {
    getQuiz(id).then((q) => {
      setQuiz(q)
      if (q) setAnswers(Array(q.questions.length).fill(null))
    }).catch((e) => showToast((e as Error).message || 'Failed to load quiz.', 'error'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!timerOn || submitted || !quiz) return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [timerOn, submitted, quiz])

  const score = useMemo(() => {
    if (!quiz) return 0
    return quiz.questions.reduce((s, q, i) => s + (answers[i] === q.answerIndex ? 1 : 0), 0)
  }, [quiz, answers])

  const submit = async () => {
    if (!quiz || !user) return
    const total = quiz.questions.length
    const unanswered = answers.filter((a) => a === null).length
    if (unanswered > 0 && !confirm(`${unanswered} question(s) unanswered. Submit anyway?`)) return
    const a: QuizAttempt = {
      id: '', userId: user.uid, quizId: quiz.id, documentId: quiz.documentId, documentTitle: quiz.documentTitle,
      quizTitle: quiz.title, answers, score, total, percentage: Math.round((score / total) * 100),
      timeTakenSec: seconds, completedAt: Date.now(),
    }
    setSubmitted(true)
    try {
      const saved = await saveAttempt(a)
      setAttempt(saved)
      logSession(user.uid, 'quiz', Math.max(1, Math.round(seconds / 60)), quiz.documentId, quiz.documentTitle).catch(() => {})
    } catch (e) { showToast((e as Error).message || 'Could not save result.', 'error') }
  }

  const restart = () => {
    setIdx(0); setAnswers(Array(quiz?.questions.length || 0).fill(null)); setSubmitted(false); setSeconds(0); setAttempt(null)
  }

  if (loading) return <div className="page-container"><div className="glass-card p-8 h-96 skeleton" /></div>
  if (!quiz) return <div className="page-container"><Card className="p-10 text-center">Quiz not found. <Link to="/quizzes" className="text-violet-300">Back to quizzes</Link></Card></div>

  const q = quiz.questions[idx]
  const progress = ((idx + 1) / quiz.questions.length) * 100

  if (submitted) {
    const pct = attempt?.percentage ?? Math.round((score / quiz.questions.length) * 100)
    return (
      <div className="page-container max-w-4xl space-y-6">
        <Card className="p-8 text-center">
          <div className="w-20 h-20 rounded-2xl mx-auto mb-5 flex items-center justify-center bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border border-violet-500/25">
            <Trophy className="w-10 h-10 text-violet-200" />
          </div>
          <h1 className="font-[Space_Grotesk] text-3xl font-bold text-white mb-2">Quiz complete!</h1>
          <p className="text-slate-400 mb-6">{quiz.title}</p>
          <div className="flex items-center justify-center gap-8 mb-6">
            <div><p className="text-4xl font-bold font-[Space_Grotesk]" style={{ color: scoreColor(pct) }}>{pct}%</p><p className="text-sm text-slate-400 mt-1">Score</p></div>
            <div className="w-px h-16 bg-white/10" />
            <div><p className="text-4xl font-bold text-white font-[Space_Grotesk]">{score}<span className="text-xl text-slate-400">/{quiz.questions.length}</span></p><p className="text-sm text-slate-400 mt-1">Correct</p></div>
            <div className="w-px h-16 bg-white/10" />
            <div><p className="text-4xl font-bold text-white font-[Space_Grotesk]">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2,'0')}</p><p className="text-sm text-slate-400 mt-1">Time</p></div>
          </div>
          <div className="flex justify-center gap-3">
            <Button onClick={restart} variant="secondary"><RotateCcw className="w-4 h-4" /> Retry</Button>
            <Link to="/quizzes"><Button>Back to quizzes</Button></Link>
          </div>
        </Card>

        <div className="space-y-4">
          <h2 className="font-[Space_Grotesk] text-xl font-semibold text-white">Review answers</h2>
          {quiz.questions.map((item, i) => {
            const correct = answers[i] === item.answerIndex
            return (
              <Card key={item.id} className="p-5">
                <div className="flex items-start gap-3 mb-3">
                  {correct ? <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" /> : <XCircle className="w-5 h-5 text-rose-400 mt-0.5 flex-shrink-0" />}
                  <div><p className="text-sm font-medium text-white">{i + 1}. {item.question}</p><p className="text-xs text-slate-400 mt-1">Your answer: {answers[i] === null ? 'Skipped' : item.options[answers[i]!]}</p>{!correct && <p className="text-xs text-emerald-300 mt-1">Correct: {item.options[item.answerIndex]}</p>}</div>
                </div>
                <div className="pl-8"><p className="text-sm text-slate-300 bg-white/[0.03] border border-white/8 rounded-xl p-3"><span className="text-violet-300 font-medium">Explanation: </span>{item.explanation}</p></div>
              </Card>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="page-container max-w-3xl space-y-5">
      <Link to="/quizzes" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft className="w-4 h-4" /> Quizzes</Link>
      <div className="flex items-center justify-between gap-4">
        <div><h1 className="font-[Space_Grotesk] text-2xl font-bold text-white">{quiz.title}</h1><p className="text-sm text-slate-400 mt-1">{quiz.documentTitle}</p></div>
        <Button variant="ghost" size="sm" onClick={() => setTimerOn((v) => !v)}><Clock className="w-4 h-4" /> {timerOn ? 'Hide timer' : 'Show timer'}</Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all" style={{ width: `${progress}%` }} /></div>
        <span className="text-sm text-slate-400 whitespace-nowrap">{idx + 1} / {quiz.questions.length}</span>
        {timerOn && <span className="text-sm text-violet-200 font-mono">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</span>}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}} transition={{duration:0.2}}>
          <Card className="p-6 md:p-8">
            <Badge tone="violet" className="mb-4">Question {idx + 1}</Badge>
            <h2 className="font-[Space_Grotesk] text-xl md:text-2xl font-semibold text-white mb-7 leading-relaxed">{q.question}</h2>
            <div className="space-y-3">
              {q.options.map((option, oi) => {
                const selected = answers[idx] === oi
                return (
                  <button key={oi} onClick={() => setAnswers((prev) => prev.map((a, i) => i === idx ? oi : a))} className={`w-full text-left p-4 rounded-xl border flex items-center gap-4 transition-all ${selected ? 'text-white bg-violet-500/15 border-violet-500/40 shadow-[0_0_20px_rgba(124,58,237,0.15)]' : 'text-slate-300 bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20'}`}>
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-semibold flex-shrink-0 ${selected ? 'bg-violet-500 text-white' : 'bg-white/8 text-slate-400'}`}>{String.fromCharCode(65 + oi)}</span>
                    <span className="text-sm">{option}</span>
                  </button>
                )
              })}
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>Previous</Button>
        {idx < quiz.questions.length - 1 ? (
          <Button onClick={() => setIdx((i) => i + 1)}>Next question</Button>
        ) : (
          <Button onClick={submit}>Submit quiz</Button>
        )}
      </div>
    </div>
  )
}
