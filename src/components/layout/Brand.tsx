import { Brain } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Brand({ size = 'md', showText = true, className }: { size?: 'sm' | 'md'; showText?: boolean; className?: string }) {
  const iconSize = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl'
  const iconInner = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className={cn('relative flex items-center justify-center bg-gradient-to-br from-violet-600 to-fuchsia-500 shadow-lg shadow-violet-500/30', iconSize)}>
        <div className="absolute inset-0 rounded-[inherit] bg-white/20 opacity-0 hover:opacity-100 transition-opacity" />
        <Brain className={cn('text-white', iconInner)} />
      </div>
      {showText && (
        <div className="leading-none">
          <div className="font-[Space_Grotesk] font-bold text-white tracking-tight text-lg">
            Study<span className="text-violet-300">Genius</span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-slate-400 mt-1">AI Study Assistant</div>
        </div>
      )}
    </div>
  )
}
