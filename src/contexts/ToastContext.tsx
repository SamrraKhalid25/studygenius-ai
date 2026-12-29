import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info'
interface Toast { id: string; type: ToastType; message: string }

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  const remove = (id: string) => setToasts((t) => t.filter((x) => x.id !== id))
  const value = useMemo(() => ({ showToast }), [showToast])

  const icon = (type: ToastType) => {
    const cls = "w-5 h-5 flex-shrink-0"
    if (type === 'success') return <CheckCircle2 className={cls + ' text-emerald-400'} />
    if (type === 'error') return <AlertCircle className={cls + ' text-rose-400'} />
    return <Info className={cls + ' text-violet-400'} />
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))] pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              className="pointer-events-auto glass-card px-4 py-3 flex items-start gap-3 border border-white/10"
            >
              {icon(t.type)}
              <p className="text-sm text-slate-100 flex-1 leading-relaxed">{t.message}</p>
              <button onClick={() => remove(t.id)} className="text-slate-400 hover:text-white transition-colors mt-0.5">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
