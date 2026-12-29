import { cn } from '@/lib/utils'

type Tone = 'violet' | 'green' | 'amber' | 'rose' | 'slate' | 'cyan'
const tones: Record<Tone, string> = {
  violet: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
  green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  slate: 'bg-white/8 text-slate-300 border-white/10',
  cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25',
}

export function Badge({ children, tone = 'violet', className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border', tones[tone], className)}>
      {children}
    </span>
  )
}
