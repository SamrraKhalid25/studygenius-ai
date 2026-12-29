import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard, FileText, BrainCircuit, Layers, MessageSquareText, BarChart3, User, LogOut,
  Menu, X, Sparkles, ChevronLeft, Search, Bell
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Brand } from './Brand'
import { getInitials } from '@/lib/utils'
import { cn } from '@/lib/utils'

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Documents', path: '/documents', icon: FileText },
  { label: 'Quizzes', path: '/quizzes', icon: BrainCircuit },
  { label: 'Flashcards', path: '/flashcards', icon: Layers },
  { label: 'AI Chat', path: '/chat', icon: MessageSquareText },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Profile', path: '/profile', icon: User },
]

export function AppShell() {
  const { profile, user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const name = profile?.name || user?.displayName || 'Student'
  const email = profile?.email || user?.email || ''
  const photo = profile?.photoURL || user?.photoURL || ''

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex flex-col h-full">
      <div className={cn('flex items-center justify-between px-5 py-5 border-b border-white/8', collapsed && !mobile && 'px-3 justify-center')}>
        <Brand showText={!collapsed || mobile} size="sm" />
        {mobile ? (
          <button onClick={() => setMobileOpen(false)} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg hidden lg:flex"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronLeft className={cn('w-4 h-4 transition-transform', collapsed && 'rotate-180')} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {(!collapsed || mobile) && <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>}
        {navItems.map((item) => {
          const Icon = item.icon
          const active = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path))
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative',
                active
                  ? 'text-white bg-violet-500/15 border border-violet-500/20 shadow-[0_0_0_1px_rgba(139,92,246,0.1),0_8px_20px_rgba(124,58,237,0.12)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent',
                collapsed && !mobile && 'justify-center px-2'
              )}
              title={collapsed && !mobile ? item.label : undefined}
            >
              {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-violet-400 to-fuchsia-400" />}
              <Icon className={cn('w-5 h-5 flex-shrink-0', active ? 'text-violet-300' : 'text-slate-400 group-hover:text-slate-200')} />
              {(!collapsed || mobile) && <span>{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      <div className="p-3 mt-auto border-t border-white/8 space-y-3">
        {(!collapsed || mobile) && (
          <div className="mx-1 p-4 rounded-xl bg-gradient-to-br from-violet-600/20 to-fuchsia-600/10 border border-violet-500/20">
            <div className="flex items-center gap-2 text-violet-200 font-medium text-sm mb-1">
              <Sparkles className="w-4 h-4" />
              AI-powered study
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">Turn your PDFs into summaries, quizzes, and flashcards.</p>
          </div>
        )}

        <div className={cn('flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors', collapsed && !mobile && 'justify-center')}>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0 overflow-hidden">
            {photo ? <img src={photo} alt={name} className="w-full h-full object-cover" /> : getInitials(name)}
          </div>
          {(!collapsed || mobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-100 truncate">{name}</p>
              <p className="text-xs text-slate-500 truncate">{email}</p>
            </div>
          )}
          {(!collapsed || mobile) && (
            <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors" title="Log out">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-slate-100 flex">
      {/* Desktop sidebar */}
      <aside className={cn('hidden lg:flex flex-col sticky top-0 h-screen border-r border-white/8 bg-[#0b1120]/80 backdrop-blur-xl transition-all duration-300', collapsed ? 'w-[84px]' : 'w-[280px]')}>
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 w-[290px] bg-[#0b1120]/95 backdrop-blur-xl border-r border-white/10 z-50 lg:hidden"
            >
              <SidebarContent mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-white/8 bg-[#0a0f1e]/70 backdrop-blur-xl flex items-center justify-between px-4 md:px-6 gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white hover:bg-white/5 rounded-lg">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/4 border border-white/8 text-slate-400 min-w-[240px]">
              <Search className="w-4 h-4" />
              <span className="text-sm">Search your workspace...</span>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <button
              onClick={() => navigate('/documents')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-violet-200 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>New study session</span>
            </button>
            <button className="relative p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors" onClick={() => navigate('/analytics')} title="View progress">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-violet-400" />
            </button>
            <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white text-sm font-semibold overflow-hidden border border-white/10">
              {photo ? <img src={photo} alt={name} className="w-full h-full object-cover" /> : getInitials(name)}
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="min-h-[calc(100vh-4rem)]"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
