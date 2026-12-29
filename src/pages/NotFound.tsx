import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'
import { Brand } from '@/components/layout/Brand'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0a0f1e] text-slate-100 flex flex-col items-center justify-center p-6">
      <Brand className="mb-10" />
      <div className="text-8xl font-bold font-[Space_Grotesk] text-gradient mb-4">404</div>
      <h1 className="text-2xl font-semibold text-white mb-2">Page not found</h1>
      <p className="text-slate-400 mb-8 text-center max-w-md">The page you're looking for doesn't exist or was moved.</p>
      <Link to="/dashboard" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl btn-primary">
        <Home className="w-4 h-4" /> Back to dashboard
      </Link>
    </div>
  )
}
