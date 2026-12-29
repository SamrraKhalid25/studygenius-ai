import { collection, addDoc, getDocs, query, where, orderBy, deleteDoc, doc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Summary, SummaryType } from '@/types'

const COL = 'summaries'

export async function saveSummary(summary: Omit<Summary, 'id'>): Promise<Summary> {
  if (!db) throw new Error('Firebase is not configured')
  const ref = await addDoc(collection(db, COL), summary)
  return { id: ref.id, ...summary }
}

export async function listSummaries(userId: string, documentId?: string): Promise<Summary[]> {
  if (!db) return []
  const q = documentId
    ? query(collection(db, COL), where('userId', '==', userId), where('documentId', '==', documentId), orderBy('createdAt', 'desc'))
    : query(collection(db, COL), where('userId', '==', userId), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Summary, 'id'>) }))
}

export async function deleteSummary(id: string) {
  if (!db) return
  await deleteDoc(doc(db, COL, id))
}

export const summaryTypeLabel: Record<SummaryType, string> = {
  short: 'Short summary',
  detailed: 'Detailed summary',
  chapter: 'Chapter-wise',
  concepts: 'Important concepts',
  keypoints: 'Key points',
  definitions: 'Important definitions',
}
