import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { useAuth } from './AuthContext'
import { db } from '@/lib/firebase'
import type { UserProfile } from '@/types'

type Theme = UserProfile['theme']

const ThemeContext = createContext<{ theme: Theme; setTheme: (t: Theme) => Promise<void> } | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile, user } = useAuth()
  const theme: Theme = profile?.theme || 'dark'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const setTheme = async (t: Theme) => {
    if (!user || !db) return
    await updateDoc(doc(db, 'users', user.uid), { theme: t, updatedAt: Date.now() })
  }

  const value = useMemo(() => ({ theme, setTheme }), [theme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
