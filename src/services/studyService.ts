import { collection, addDoc, getDocs, query, where, orderBy, doc, setDoc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { StudySession, StudyGoal } from '@/types'
import { getTodayKey } from '@/lib/utils'

export async function logSession(userId: string, type: StudySession['type'], minutes: number, documentId?: string, documentTitle?: string): Promise<void> {
  if (!db || minutes < 1) return
  const now = Date.now()
  await addDoc(collection(db, 'studySessions'), {
    userId, type, durationMinutes: minutes, documentId: documentId || null, documentTitle: documentTitle || null,
    startedAt: now - minutes * 60000, endedAt: now,
  })

  const date = getTodayKey()
  const goalRef = doc(db, 'studyGoals', `${userId}_${date}`)
  const snap = await getDoc(goalRef)
  if (snap.exists()) {
    await setDoc(goalRef, { completedMinutes: (snap.data().completedMinutes || 0) + minutes }, { merge: true })
  } else {
    await setDoc(goalRef, { id: `${userId}_${date}`, userId, date, targetMinutes: 60, completedMinutes: minutes, completed: false })
  }
}

export async function listSessions(userId: string): Promise<StudySession[]> {
  if (!db) return []
  const snap = await getDocs(query(collection(db, 'studySessions'), where('userId', '==', userId), orderBy('endedAt', 'desc')))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudySession, 'id'>) }))
}

export async function ensureTodayGoal(userId: string, targetMinutes: number): Promise<StudyGoal> {
  const date = getTodayKey()
  const id = `${userId}_${date}`
  if (!db) return { id, userId, date, targetMinutes, completedMinutes: 0, completed: false }
  const ref = doc(db, 'studyGoals', id)
  const snap = await getDoc(ref)
  if (snap.exists()) {
    const data = snap.data() as StudyGoal
    if (data.targetMinutes !== targetMinutes) {
      await setDoc(ref, { targetMinutes }, { merge: true })
      data.targetMinutes = targetMinutes
    }
    return data
  }
  const goal: StudyGoal = { id, userId, date, targetMinutes, completedMinutes: 0, completed: false }
  await setDoc(ref, goal)
  return goal
}

export async function listGoals(userId: string): Promise<StudyGoal[]> {
  if (!db) return []
  const snap = await getDocs(query(collection(db, 'studyGoals'), where('userId', '==', userId), orderBy('date', 'desc')))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyGoal, 'id'>) }))
}
