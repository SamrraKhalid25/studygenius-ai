import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  signInWithPopup,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  type User,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db, googleProvider, isFirebaseConfigured } from '@/lib/firebase'
import type { UserProfile } from '@/types'

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  configured: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  refreshProfile: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

async function ensureUserProfile(u: User): Promise<UserProfile> {
  if (!db) throw new Error('Firebase is not configured')
  const ref = doc(db, 'users', u.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) {
    return snap.data() as UserProfile
  }
  const profile: UserProfile = {
    uid: u.uid,
    name: u.displayName || u.email?.split('@')[0] || 'Student',
    email: u.email || '',
    photoURL: u.photoURL || '',
    bio: '',
    theme: 'dark',
    notifications: { studyReminders: true, quizResults: true, weeklyProgress: true },
    dailyGoalMinutes: 60,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await setDoc(ref, { ...profile, createdAtServer: serverTimestamp(), updatedAtServer: serverTimestamp() })
  // also create default goal doc for today will be handled lazily
  return profile
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = async () => {
    if (!user || !db) return
    const ref = doc(db, 'users', user.uid)
    const snap = await getDoc(ref)
    if (snap.exists()) setProfile(snap.data() as UserProfile)
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false)
      return
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        try {
          const p = await ensureUserProfile(u)
          setProfile(p)
        } catch (e) {
          console.error('Failed to load profile', e)
          setProfile(null)
        }
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const login = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured. Please add your Firebase keys to .env.')
    await signInWithEmailAndPassword(auth, email, password)
  }

  const register = async (name: string, email: string, password: string) => {
    if (!auth || !db) throw new Error('Firebase is not configured. Please add your Firebase keys to .env.')
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName: name })
    const ref = doc(db, 'users', cred.user.uid)
    const profile: UserProfile = {
      uid: cred.user.uid,
      name,
      email,
      photoURL: '',
      bio: '',
      theme: 'dark',
      notifications: { studyReminders: true, quizResults: true, weeklyProgress: true },
      dailyGoalMinutes: 60,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await setDoc(ref, { ...profile, createdAtServer: serverTimestamp(), updatedAtServer: serverTimestamp() }, { merge: true })
    setProfile(profile)
  }

  const loginWithGoogle = async () => {
    if (!auth || !googleProvider) throw new Error('Firebase is not configured. Please add your Firebase keys to .env.')
    const result = await signInWithPopup(auth, googleProvider)
    await ensureUserProfile(result.user)
  }

  const logout = async () => {
    if (!auth) return
    await signOut(auth)
  }

  const resetPassword = async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured. Please add your Firebase keys to .env.')
    await sendPasswordResetEmail(auth, email)
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!auth || !auth.currentUser || !auth.currentUser.email) throw new Error('Not authenticated')
    const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword)
    await reauthenticateWithCredential(auth.currentUser, credential)
    await updatePassword(auth.currentUser, newPassword)
  }

  const value = useMemo(
    () => ({ user, profile, loading, configured: isFirebaseConfigured, login, register, loginWithGoogle, logout, resetPassword, refreshProfile, changePassword }),
    [user, profile, loading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
