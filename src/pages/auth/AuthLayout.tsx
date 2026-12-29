import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Brain, BookOpen, Sparkles, MessageSquareText, BarChart3 } from 'lucide-react'
import { Brand } from '@/components/layout/Brand'

const features = [
  { icon: BookOpen, text: 'Summarize PDFs into clear study notes' },
  { icon: Brain, text: 'Generate quizzes and test your knowledge' },
  { icon: Sparkles, text: 'Create flashcards for fast revision' },
  { icon: MessageSquareText, text: 'Chat with your documents using AI' },
  { icon: BarChart3, text: 'Track progress with smart analytics' },
]

export function AuthLayout({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="min-h-screen flex bg-[#0a0f1e] text-slate-100">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[52%] relative overflow-hidden border-r border-white/8 p-10 xl:p-14 flex-col justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_30%_20%,rgba(124,58,237,0.35),transparent_60%),radial-gradient(ellipse_50%_40%_at_70%_70%,rgba(192,132,252,0.2),transparent_60%)]" />
        <div className="absolute top-20 right-16 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl float-anim" />
        <div className="absolute bottom-24 left-10 w-72 h-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.15) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />

        <div className="relative">
          <Link to="/"><Brand /></Link>
        </div>

        <div className="relative max-w-lg">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/25 text-violet-200 text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Your AI-powered study workspace
            </div>
            <h1 className="font-[Space_Grotesk] text-4xl xl:text-5xl font-bold leading-tight mb-5">
              Study smarter.
              <span className="block text-gradient">Not harder.</span>
            </h1>
            <p className="text-slate-300/90 text-lg leading-relaxed mb-10 max-w-md">
              Turn your course materials into summaries, quizzes, flashcards, and a personal AI tutor — all in one beautiful workspace.
            </p>
            <div className="space-y-4">
              {features.map((f, i) => {
                const Icon = f.icon
                return (
                  <motion.div
                    key={f.text}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-violet-300">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-slate-200 text-sm">{f.text}</span>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        </div>

        <div className="relative flex items-center gap-6 text-sm text-slate-400">
          <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400" />Secure & private</span>
          <span>Built for students</span>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="lg:hidden p-5 border-b border-white/8">
          <Link to="/"><Brand size="sm" /></Link>
        </div>
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full max-w-md"
          >
            <div className="mb-8">
              <h2 className="font-[Space_Grotesk] text-3xl font-bold text-white mb-2">{title}</h2>
              <p className="text-slate-400">{subtitle}</p>
            </div>
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
