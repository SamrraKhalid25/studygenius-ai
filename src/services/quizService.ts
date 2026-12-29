import { collection, addDoc, getDocs, query, where, orderBy, doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Quiz, QuizAttempt } from '@/types'

export async function saveQuiz(quiz: Omit<Quiz, 'id'>): Promise<Quiz> {
  if (!db) throw new Error('Firebase is not configured')
  const ref = await addDoc(collection(db, 'quizzes'), quiz)
  return { id: ref.id, ...quiz }
}

export async function getQuiz(id: string): Promise<Quiz | null> {
  if (!db) return null
  const snap = await getDoc(doc(db, 'quizzes', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as Omit<Quiz, 'id'>) }
}

export async function listQuizzes(userId: string): Promise<Quiz[]> {
  if (!db) return []
  const snap = await getDocs(query(collection(db, 'quizzes'), where('userId', '==', userId), orderBy('createdAt', 'desc')))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Quiz, 'id'>) }))
}

export async function saveAttempt(attempt: Omit<QuizAttempt, 'id'>): Promise<QuizAttempt> {
  if (!db) throw new Error('Firebase is not configured')
  const ref = await addDoc(collection(db, 'quizAttempts'), attempt)
  return { id: ref.id, ...attempt }
}

export async function listAttempts(userId: string, quizId?: string): Promise<QuizAttempt[]> {
  if (!db) return []
  const q = quizId
    ? query(collection(db, 'quizAttempts'), where('userId', '==', userId), where('quizId', '==', quizId), orderBy('completedAt', 'desc'))
    : query(collection(db, 'quizAttempts'), where('userId', '==', userId), orderBy('completedAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizAttempt, 'id'>) }))
}
